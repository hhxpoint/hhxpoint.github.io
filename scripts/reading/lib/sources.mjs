import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function loadOpenCC() {
  const candidates = [
    process.env.OPENCC_PACKAGE_JSON,
    path.resolve(__dirname, '../../../package.json'),
    path.resolve(__dirname, '../../../../tools/package.json'),
  ].filter(Boolean)
  for (const p of candidates) {
    if (p.includes('package.json') && !fs.existsSync(p)) continue
    try {
      const req = createRequire(p)
      const mod = req('opencc-js')
      return mod.Converter({ from: 'tw', to: 'cn' })
    } catch {}
  }
  throw new Error('opencc-js not found. Set OPENCC_PACKAGE_JSON or run `npm i --no-save opencc-js`.')
}

export const t2s = loadOpenCC()

const toHalf = s => s.replace(/[０-９Ａ-Ｚａ-ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
const LUXUN_DIR = 'luxun'

function getRawLines(file) {
  let raw = fs.readFileSync(file, 'utf8').replace(/\r/g, '')
  raw = raw.replace(/^```[^\n]*\n/, '').replace(/\n```\s*$/, '')
  return raw.split('\n')
}

function normTitle(s) {
  return s.replace(/[\s〔〕【】()（）《》〈〉·—\-─]/g, '')
    .replace(/[Ａ-Ｚａ-ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/[0-9０-９]/g, '').toLowerCase()
}

function bodyStartIndex(lines, titleKey) {
  let best = 0
  const tk = normTitle(titleKey)
  for (let i = 0; i < Math.min(90, lines.length); i++) {
    const l = lines[i].trim()
    if (!l) continue
    if (/^·鲁迅·$/.test(l) || /^鲁迅《/.test(l)) { best = i + 1; continue }
    if (normTitle(l) === tk || (tk === '题辞' && normTitle(l) === '野草题辞')) { best = i + 1; continue }
    if (/目录[：:]$/.test(l)) {
      let j = i + 1
      while (j < lines.length) {
        const tl = lines[j]
        if (!tl.trim()) { j++; continue }
        if (!/^[　 ]/.test(tl) && tl.trim().length <= 16) j++
        else break
      }
      best = Math.max(best, j)
    }
  }
  return best
}

function findNotesCut(lines, startIdx) {
  for (let i = startIdx; i < lines.length; i++) {
    const l = lines[i]
    if (/^[　 ]*〔[0-9０-９]+〕[　\s]/.test(l) || l.includes('作者原注') || /^\s*□?注释[:：]?\s*$/.test(l)) return i
    if (i > startIdx + 40 && /^\s*①/.test(l)) return i
  }
  return lines.length
}

function cleanLuxunPara(s) {
  return s
    .replace(/〔[0-9０-９]+〕/g, '')
    .replace(/[\u2460-\u2473\u2474-\u2487]/g, '')
    .replace(/[０-９Ａ-Ｚａ-ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
    .replace(/[-]/g, '')
    .replace(/[　 ]+/g, ' ')
    .replace(/(?<=[一-龥。！？，；：、“”]) +(?=[一-龥“])/g, '')
    .replace(/\s*□?\s*注释.*$/, '')
    .replace(/〔选自[^〕]*〕/g, '')
    .replace(/〔《[^》]+》〕/g, '')
    .replace(/（《[^》]+》）/g, '')
    .replace(/（原刊[^）]*）/g, '')
    .trim()
}

function joinWrapLines(prev, next) {
  if (!prev) return next
  const sep = /[A-Za-z0-9]$/.test(prev) && /^[A-Za-z0-9]/.test(next) ? ' ' : ''
  return prev + sep + next
}

const isSigLine = p => p.length <= 44 && (
  (/一九[一二三四五六七八九十○〇零]{2}年/.test(p) && !/发表|当为|写作时间|刊物|按[:：]/.test(p)) ||
  /^[一二三四五六七八九十]+月[一二三四五六七八九十]+日[。]?$/.test(p) ||
  /^三月十日[。]?$/.test(p) || /鲁迅记于/.test(p) || /写完于广州/.test(p)
)

export function readLuxunProse(sourcesRoot, relPath, titleKey) {
  const allLines = getRawLines(path.join(sourcesRoot, LUXUN_DIR, relPath))
  const start = bodyStartIndex(allLines, titleKey)
  const end = findNotesCut(allLines, start)
  let sub = ''
  const paras = []
  let cur = ''
  const flush = () => { if (cur.trim()) paras.push(cleanLuxunPara(cur)); cur = '' }
  for (let i = start; i < end; i++) {
    const line = allLines[i]
    if (!line.trim()) { flush(); continue }
    const t = line.trim()
    if (/^（(?:原刊|选自)/.test(t)) { flush(); continue }
    if (t.startsWith('〖') || /^鲁迅《/.test(t) || /^·鲁迅·$/.test(t)) { flush(); continue }
    const forceNew = /^[　 ]{2,}/.test(line) || /^〔一九[一二三四五六七八九十]+〕/.test(t) || /^一九[一二三四五六七八九十○〇零]{2}年/.test(t) || /^[一二三四五六七八九十]{1,3}$/.test(t)
    if (forceNew || !cur) { flush(); cur = t }
    else cur = joinWrapLines(cur, t)
  }
  flush()
  const kept = []
  for (const p of paras) {
    if (!p || /^·鲁迅·$/.test(p) || /^鲁迅《/.test(p)) continue
    if (!sub && /^—{1,2}/.test(p) && p.length < 20) { sub = p.replace(/^—+/, '——'); continue }
    if (p === '涓生的手记') { sub = '——涓生的手记'; continue }
    kept.push(p)
  }
  while (kept.length && !isSigLine(kept[kept.length - 1])) kept.pop()
  if (!kept.length || !isSigLine(kept[kept.length - 1])) throw new Error('Bad signature ending: ' + relPath)
  return { sub, blocks: proseToBlocks(kept) }
}

export function readLuxunDrama(sourcesRoot, relPath) {
  const allLines = getRawLines(path.join(sourcesRoot, LUXUN_DIR, relPath))
  const start = bodyStartIndex(allLines, path.basename(relPath, '.md'))
  const end = findNotesCut(allLines, start)
  const raw = []
  let cur = null
  const flush = () => { if (cur && cur.text.trim()) raw.push(cur); cur = null }
  for (let i = start; i < end; i++) {
    const line = allLines[i]
    if (!line.trim()) { if (cur && cur.kind === 'q') flush(); continue }
    const spk = line.match(/^\s*([\u4e00-\u9fa5]{1,4})(?:〔[0-9０-９]+〕)?——/)
    const isIntro = raw.length < 6 && /^[\u4e00-\u9fa5]{1,4}(?:〔[0-9０-９]+〕)?——约/.test(line)
    if (/^\s*（/.test(line) || isIntro) {
      flush()
      cur = { kind: 'q', text: line.trim() }
    } else if (spk) {
      flush()
      const map = { 翁: '老翁', 孩: '女孩', 客: '过客' }
      cur = { kind: 'd', name: map[spk[1]] || spk[1], text: line.replace(/^\s*[\u4e00-\u9fa5]{1,4}(?:〔[0-9０-９]+〕)?——/, '') }
    } else if (!cur) {
      cur = { kind: 'q', text: line.trim() }
    } else {
      cur.text = joinWrapLines(cur.text, line.trim())
    }
  }
  flush()
  const out = []
  for (const b of raw) {
    const t = cleanLuxunPara(b.text)
    if (!t) continue
    if (b.kind === 'd' && /一九[一二三四五六七八九十○〇零]{2}年/.test(t.slice(-25))) {
      const m = t.match(/^(.*?)((?:〔)?一九[一二三四五六七八九十○〇零]{2}年[^〕]{0,12}(?:〕)?)$/)
      if (m) {
        if (m[1]) out.push({ t: 'p', x: m[1] })
        out.push({ t: 'q', x: m[2].replace(/^[〔〕]/g, '') })
        continue
      }
    }
    if (b.kind === 'q' && t.includes('地：')) {
      for (const seg of t.split(/(?=[时地人]：)/).map(s => s.trim()).filter(Boolean)) out.push({ t: 'q', x: seg })
    } else if (b.kind === 'd') {
      out.push({ t: 'd', s: b.name, x: t })
    } else {
      out.push({ t: b.kind === 'q' || t.startsWith('（') || t.startsWith('〔') ? 'q' : 'p', x: t.replace(/^[〔〕]/g, '') })
    }
  }
  return { sub: '', blocks: out }
}

function proseToBlocks(paras) {
  const cn = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10, 十一: 11, 十二: 12, 十三: 13, 十四: 14, 十五: 15 }
  const nums = paras.map(p => cn[p] || 0).filter(v => v > 0)
  const asc = nums.length >= 2 && nums[0] === 1 && nums.every((v, i) => i === 0 || v === nums[i - 1] + 1)
  return paras.map(p => {
    if (/^第[一二三四五六七八九十]+章/.test(p) && p.length <= 20) return { t: 'h', x: p.replace(/^(第[一二三四五六七八九十]+章)\s*/, '$1 ') }
    if (asc && cn[p] && p.length <= 3) return { t: 'n', x: p }
    return { t: 'p', x: p }
  })
}

// Gutenberg PG blank-line separated paragraphs (soft wraps inside a block use single \n)
export function pgBlankParas(sourcesRoot, file, { convert = true } = {}) {
  const txt = fs.readFileSync(path.join(sourcesRoot, file), 'utf8').replace(/\r/g, '')
  const s = txt.match(/\*\*\*\s*START OF[^\n]*\*\*\*/i)
  const e = txt.match(/\*\*\*\s*END OF[^\n]*\*\*\*/i)
  const body = txt.slice(s.index + s[0].length, e.index)
  return body.split(/\n[ \t　]*\n/)
    .map(block => {
      const lines = block.split('\n').map(l => l.trim()).filter(Boolean)
      if (lines.length > 1 && lines.every(l => /^[A-Za-z'’,.!?;—\-]+$/.test(l) && l.length < 42)) return lines.join('\n')
      return lines.join('')
    })
    .map(p => convert ? t2s(p) : p)
    .map(p => toHalf(p)
      .replace(/[\uE000-\uF8FF]/g, '')
      .replace(/[ぁ-ん]/g, '')
      .replace(/[﹔︰]/g, ch => ch === '︰' ? '：' : '；')
      .replace(/「/g, '“').replace(/」/g, '”')
      .replace(/([一-龥])”(?=[一-龥])/g, '$1“')
      .replace(/【[0-9０-９]+】/g, '')
      .replace(/[ \t　]+/g, ' ')
      .trim())
    .filter(Boolean)
}

export function extractPgRange(paras, startRe, endTitle) {
  const start = paras.findIndex(p => new RegExp(startRe).test(p))
  if (start < 0) throw new Error('PG start not found: ' + startRe)
  const end = endTitle ? paras.findIndex((p, i) => i > start && p === endTitle) : paras.length
  return paras.slice(start + 1, end > 0 ? end : paras.length)
    .filter(p => !/^(?:□\s*)?注释/.test(p))
}

export function parseCamel(sourcesRoot) {
  const raw = fs.readFileSync(path.join(sourcesRoot, 'camel.txt'), 'utf8').replace(/\r/g, '')
  const lines = raw.split('\n')
  // chapter markers: lines with <=2 leading spaces that are Chinese numerals 一..二十四 or 《骆驼祥子》序
  const chMarkers = []
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim()
    if (t === '《骆驼祥子》序' || /^[一二三四五六七八九十]{1,3}$/.test(t)) {
      chMarkers.push({ i, t })
    }
  }
  // verify 24 sequential chapter numerals
  const cn = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '二十一', '二十二', '二十三', '二十四']
  const chaptersFound = chMarkers.filter(m => cn.includes(m.t))
  if (chaptersFound.length !== 24 || chaptersFound.some((m, k) => m.t !== cn[k])) {
    throw new Error('Camel chapter sequence mismatch: ' + chaptersFound.map(m => m.t).join(','))
  }
  const ordered = [{ i: chMarkers[0].i, title: '序' }, ...chaptersFound.map(m => ({ i: m.i, title: m.t }))]
  return ordered.map((c, k) => {
    const end = k + 1 < ordered.length ? ordered[k + 1].i : lines.length
    const paras = []
    let cur = []
    const flush = () => {
      if (!cur.length) return
      const text = cur.join("")
        .replace(/&lt;strike&gt;[\s\S]*?&lt;\/strike&gt;/gi, "")
        .replace(/&lt;\/?[a-zA-Z]+&gt;/g, "")
        .replace(/[①-⑳]/g, "")
        .replace(/\s+/g, "")
      if (text && !/^载一九/.test(text) && !/^[①-⑳]/.test(text) && !/^注[：:]/.test(text)) paras.push(text)
      cur = []
    }
    for (let j = c.i + 1; j < end; j++) {
      const rawL = lines[j]
      if (!rawL.trim()) { flush(); continue }
      if (/^[①-⑳]/.test(rawL.trim())) continue
      cur.push(rawL.trim())
    }
    flush()
    const cleaned = paras.map(p => {
      let out = "", open = true
      for (const ch of p) {
        if (ch === '"') { out += open ? '“' : '”'; open = !open }
        else out += ch
      }
      return out.trim()
    }).filter(p => p.length > 1)
    return { title: c.title, sub: c.title === "序" ? "老舍 · 一九五○年四月" : "", blocks: cleaned.map(x => ({ t: "p", x })) }
  })
}

export function parseOuYou(sourcesRoot) {
  const paras = pgBlankParas(sourcesRoot, 'pg-24110.txt')
  const names = ['威尼斯', '佛罗伦司', '滂卑故城', '罗马', '瑞士', '荷兰', '柏林', '德瑞司登', '莱茵河', '巴黎']
  const starts = names.map(n => paras.findIndex(p => p === n))
  if (starts.some(i => i < 0)) throw new Error('OuYou missing chapter')
  return names.map((n, k) => {
    const body = paras.slice(starts[k] + 1, k + 1 < names.length ? starts[k + 1] : paras.length)
      .filter(p => !/^[一-龥]{1,6}注释/.test(p))
    const blocks = []
    let verseGroup = []
    const flushVerse = () => {
      if (verseGroup.length >= 2) blocks.push({ t: 'q', x: verseGroup.join('\n') })
      else if (verseGroup.length === 1) blocks.push({ t: 'p', x: verseGroup[0] })
      verseGroup = []
    }
    for (const p of body) {
      if (p.length <= 32 && /[，,]/.test(p) && /[。.！!]$/.test(p) && !/^[“「]/.test(p) && !/年.*作/.test(p)) {
        verseGroup.push(p)
      } else {
        flushVerse()
        blocks.push({ t: 'p', x: p })
      }
    }
    flushVerse()
    return { title: n, sub: '', blocks }
  })
}

export function parseChenLun(sourcesRoot) {
  const paras = pgBlankParas(sourcesRoot, 'pg-27636.txt')
  const start = paras.findIndex(p => p.startsWith('他近来觉得孤冷'))
  const sigIdx = paras.findIndex((p, i) => i > start && p.includes('一九二一年五月九日'))
  if (start < 0 || sigIdx < 0) throw new Error('ChenLun boundaries not found')
  const body = paras.slice(start, sigIdx + 1).filter(p => !/^Title|^Author|^书名|^著$/.test(p))
  const markers = ['二', '三', '四', '五', '六', '七', '八'].map(n => body.findIndex(p => p === n))
  if (markers.some(i => i < 0)) throw new Error('ChenLun section markers missing')
  const names = ['一', '二', '三', '四', '五', '六', '七', '八']
  const bounds = [0, ...markers, body.length]
  return names.map((n, k) => {
    const chunk = body.slice(bounds[k] + (k === 0 ? 0 : 1), bounds[k + 1])
    return { title: n, sub: '', blocks: chunk.map(x => ({ t: 'p', x })) }
  })
}

export function parseMengHuji(sourcesRoot) {
  const txt = fs.readFileSync(path.join(sourcesRoot, 'meng.huji.txt'), 'utf8').replace(/^﻿/, '').replace(/\r/g, '')
  const blocks = txt.split(/\n\s*\n\s*\n/).map(b => b.split('\n').map(x => x.trim()).filter(Boolean)).filter(b => b.length)
  if (blocks.length !== 43) throw new Error('猛虎集 block count ' + blocks.length)
  const preface = { title: '序文', sub: '', blocks: blocks[1].slice(1).map(x => ({ t: 'p', x })) }
  const poems = blocks.slice(2).map(b => ({
    title: b[0],
    blocks: [{ t: 'v', title: b[0], lines: b.slice(1) }],
  }))
  // 4 volumes grouping poems
  const vols = [
    { title: '第一辑', from: 0, to: 11 },
    { title: '第二辑', from: 11, to: 21 },
    { title: '第三辑', from: 21, to: 31 },
    { title: '第四辑', from: 31, to: poems.length },
  ]
  const chapters = [preface, ...vols.map(v => ({
    title: v.title,
    sub: poems.slice(v.from, v.to).map(p => p.title).join(' · ').slice(0, 40),
    poemList: poems.slice(v.from, v.to).map(p => p.title),
    blocks: poems.slice(v.from, v.to).flatMap(p => p.blocks),
  }))]
  return chapters
}

function toAsciiFull(s) {
  return s.replace(/[Ａ-Ｚａ-ｚ０-９]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
}
function isAdLine(l) {
  const n = toAsciiFull(l).replace(/[。．\s]/g, '').toLowerCase()
  return n.includes('xiaoshuotxt') || (n.includes('xiaoshuo') && (n.includes('txt') || n.includes('com'))) || n === ''
}
const cleanShakeLine = s => toAsciiFull(s).trim().replace(/[\u2460-\u2473]/g, '').replace(/\s+/g, ' ').trim()

function isStageDir(l) {
  if (/^（/.test(l) && l.length < 60 && /）$/.test(l)) return true
  if (/[，。]?(?:众|同|各)?[上下]。|同下。|各下。|同下|众下|内鸣炮。?$/.test(l) && l.length < 60 && !/“/.test(l)) return true
  if (/.+(?:上|下|退|入场|出场)[。.]$/.test(l) && l.length < 40 && !/“/.test(l)) return true
  return false
}

const fmtScene = s => s.replace(/^(第[一二三四五六七八九十]+场)\s*/, '$1 ').replace(/[.．](?=[一-龥])/g, ' · ')

export function parseShakeSameLine(sourcesRoot, file, isHamlet) {
  const rawLines = fs.readFileSync(path.join(sourcesRoot, file), 'utf8').split(/\r?\n/).map(l => l.trim()).filter(l => l && !isAdLine(l))
  let end = rawLines.length
  const noteIdx = rawLines.findIndex((l, i) => i > rawLines.length * 0.7 && (/^\d+\.\s/.test(l.trim()) || /注释\s*$/.test(l.trim())))
  if (noteIdx > 0) end = noteIdx
  const lines = rawLines.slice(0, end).map(cleanShakeLine)
  const freq = {}
  for (const l of lines) {
    const m = l.match(/^([一-龥]{2,6})(?:（[^）]*）)?\s+(\S.*)$/)
    if (m && !/^第/.test(m[1])) freq[m[1]] = (freq[m[1]] || 0) + 1
  }
  const speakers = new Set(Object.entries(freq).filter(([k, v]) => v >= 4).map(([k]) => k))
  const chapters = []
  const cn = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }
  let cur = null, lastSceneNum = 0
  const newCh = title => { cur = { title, sub: '', lines: [] }; chapters.push(cur) }
  const actNames = ['第一幕', '第二幕', '第三幕', '第四幕', '第五幕']

  for (let i = 0; i < lines.length; i++) {
    const l = lines[i]
    const actM = l.match(/^(第[一二三四五六七八九十]+幕)\s*(.*)$/)
    const sceneM = l.match(/^(第[一二三四五六七八九十]+场)\s*(.*)$/)
    if (actM) {
      if (actM[2]) {
        newCh(actM[1])
        cur.lines.push({ t: 'h', x: fmtScene(actM[2]) })
      }
      continue
    }
    if (sceneM) {
      if (isHamlet) {
        const sn = cn[sceneM[1].slice(1, -1)] || 0
        if (sn <= lastSceneNum || !cur) newCh(actNames[chapters.length])
        lastSceneNum = sn
      }
      if (!cur) newCh('正文')
      cur.lines.push({ t: 'h', x: fmtScene(l) })
      continue
    }
    if (!cur) continue
    const m = l.match(/^([一-龥]{2,6})(?:（([^）]*)）)?\s+(\S.*)$/) || l.match(/^([一-龥]{2,6})（([^）]*)）(.*)$/)
    if (m && speakers.has(m[1])) {
      const prefix = m[2] ? `（${m[2]}）` : ''
      cur.lines.push({ t: 'd', s: m[1], x: cleanShakeLine(prefix + (m[3] || '')) })
      continue
    }
    if (isStageDir(l)) {
      cur.lines.push({ t: 'q', x: l })
      continue
    }
    const prevD = [...cur.lines].reverse().find(b => b.t === 'd')
    if (prevD) prevD.x += '\n' + l
    else cur.lines.push({ t: 'q', x: l })
  }
  return chapters.map(c => ({ title: c.title, sub: '', blocks: c.lines }))
}

export function parseRomeo(sourcesRoot) {
  const rawLines = fs.readFileSync(path.join(sourcesRoot, 'br-romeo.txt'), 'utf8').split(/\r?\n/)
    .map(l => l.trim()).filter(l => l && !isAdLine(l)).map(cleanShakeLine)
    .map(l => l.replace(/^正文\s+/, ''))
  const noteIdx = rawLines.findIndex(l => l === '注释')
  const lines = noteIdx > 0 ? rawLines.slice(0, noteIdx) : rawLines
  const bStart = lines.indexOf('第一幕')
  const castSlice = lines.slice(lines.indexOf('剧中人物') + 1, bStart).filter(l => /^[一-龥]{2,7}$/.test(l))
  const freq = {}
  for (const l of lines.slice(bStart)) if (/^[一-龥]{2,7}$/.test(l)) freq[l] = (freq[l] || 0) + 1
  const cast = new Set(castSlice.filter(n => (freq[n] || 0) >= 1))
  for (const [n, c] of Object.entries(freq)) if (c >= 6 && n.length <= 4 && !/^第/.test(n)) cast.add(n)
  for (const extra of ['众市民', '仆甲', '仆乙', '仆人乙', '侍从甲']) if ((freq[extra] || 0) >= 1) cast.add(extra)

  const isHeader = l => /^第[一二三四五六七八九十]+[幕场]/.test(l)
  const chapters = []
  let cur = null
  for (let i = bStart; i < lines.length; i++) {
    const l = lines[i]
    if (/^第[一二三四五六七八九十]+幕$/.test(l)) { cur = { title: l, sub: '', lines: [] }; chapters.push(cur); continue }
    if (!cur) continue
    if (isHeader(l)) {
      cur.lines.push({ t: 'h', x: fmtScene(l) })
      continue
    }
    const dynName = l.length <= 6 && /^[一-龥]+$/.test(l) && i + 1 < lines.length && !isHeader(lines[i + 1]) && !isStageDir(lines[i + 1]) && (freq[l] || 0) >= 2
    if ((cast.has(l) || (dynName && (freq[l] || 0) >= 2)) && i + 1 < lines.length && !cast.has(lines[i + 1]) && !isHeader(lines[i + 1])) {
      cur.lines.push({ t: 'd', s: l, x: cleanShakeLine(lines[i + 1]) })
      i++
      while (i + 1 < lines.length && !cast.has(lines[i + 1]) && !isHeader(lines[i + 1]) && !isStageDir(lines[i + 1])) {
        const nxt = lines[i + 1]
        if (nxt.length <= 5 && !/[。，！？]/.test(nxt) && (freq[nxt] || 0) >= 2) break
        cur.lines[cur.lines.length - 1].x += '\n' + cleanShakeLine(nxt)
        i++
      }
      continue
    }
    if (isStageDir(l)) {
      cur.lines.push({ t: 'q', x: l })
    } else {
      const prevD = [...cur.lines].reverse().find(b => b.t === 'd')
      if (prevD) prevD.x += '\n' + l
      else cur.lines.push({ t: 'q', x: l })
    }
  }
  return chapters.map(c => ({ title: c.title, sub: '', blocks: c.lines }))
}

function romanToInt(s) {
  const m = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }
  let total = 0
  for (let i = 0; i < s.length; i++) {
    const cur = m[s[i]], next = m[s[i + 1]]
    if (!cur) return NaN
    total += next && cur < next ? -cur : cur
  }
  return total
}

function romanLabel(n) {
  const map = [[50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
  let out = '', v = n
  for (const [val, sym] of map) while (v >= val) { out += sym; v -= val }
  return out
}

function pgBodyText(sourcesRoot, file) {
  const txt = fs.readFileSync(path.join(sourcesRoot, file), 'utf8').replace(/\r/g, '')
  const s = txt.match(/\*\*\*\s*START OF[^\n]*\*\*\*/i), e = txt.match(/\*\*\*\s*END OF[^\n]*\*\*\*/i)
  return txt.slice(s.index + s[0].length, e.index)
}

const isPublisherLine = p => /PRINTED BY|CHANCERY LANE|Tavistock Street|COVENT GARDEN|LIMITED|CANDLESTICK|CURRIE STREET|SPOTTISWOODE|WATERLOW/i.test(p) && p.length < 140

export function parseEnglishBook(sourcesRoot, spec) {
  const body = pgBodyText(sourcesRoot, spec.file)
  const lines = body.split('\n')

  if (spec.slug === 'happy-prince') {
    const compact = lines.map(l => l.trim())
    const titles = ['The Happy Prince.', 'The Nightingale and the Rose.', 'The Selfish Giant.', 'The Devoted Friend.', 'The Remarkable Rocket.']
    const nice = ['The Happy Prince', 'The Nightingale and the Rose', 'The Selfish Giant', 'The Devoted Friend', 'The Remarkable Rocket']
    const idxs = titles.map(t => {
      const hits = compact.map((l, i) => [i, l]).filter(([, l]) => l === t || l === t.slice(0, -1))
      return hits[hits.length - 1][0]
    })
    return titles.map((_, k) => {
      const end = k + 1 < titles.length ? idxs[k + 1] : lines.length
      let paras = lines.slice(idxs[k] + 1, end).join('\n').split(/\n\s*\n/)
        .map(p => p.split('\n').map(x => x.trim()).filter(Boolean).join(' ').replace(/-{-4,}/g, " ").replace(/_([^_]+)_/g, "$1").replace(/\s+/g, ' ').trim())
        .filter(p => p && !/^\[.*\]$/.test(p))
      paras = paras.filter(p => !isPublisherLine(p))
      while (paras.length && paras[paras.length - 1].length < 25 && !/[.””!?]$/.test(paras[paras.length - 1])) paras.pop()
      return { title: nice[k], sub: '', blocks: paras.map(x => ({ t: 'p', x })) }
    })
  }

  const cands = []
  lines.forEach((l, i) => {
    const t = l.trim()
    let m
    if (spec.kind === 'stave') {
      m = t.match(/^STAVE\s+([IVX]+):\s*(.*)$/)
      if (m) cands.push({ i, num: romanToInt(m[1]), rest: m[2] || '' })
    } else if (spec.kind === 'bareRoman') {
      if (/^[IVX]{1,4}$/.test(t)) cands.push({ i, num: romanToInt(t), rest: '' })
    } else {
      m = t.match(/^CHAPTER\s+([IVXLCDM]+)\.?\]?\s*(.*)$/i)
      if (m) cands.push({ i, num: romanToInt(m[1].toUpperCase()), rest: m[2] || '' })
    }
  })
  let chain = null
  for (let s = cands.length - 1; s >= 0; s--) {
    if (cands[s].num !== 1) continue
    const ch = [cands[s]]
    for (let j = s + 1; j < cands.length && ch.length < spec.expected; j++) {
      if (cands[j].num === ch[ch.length - 1].num + 1) ch.push(cands[j])
    }
    if (ch.length === spec.expected) { chain = ch; break }
  }
  if (!chain) throw new Error('English chapter chain missing: ' + spec.slug)

  return chain.map((c, k) => {
    const endIdx = k + 1 < chain.length ? chain[k + 1].i : lines.length
    let paras = lines.slice(c.i + 1, endIdx).join('\n').split(/\n\s*\n/)
      .map(p => p.split('\n').map(x => x.trim()).filter(Boolean).join(' ').replace(/-{-4,}/g, " ").replace(/_([^_]+)_/g, "$1").replace(/\s+/g, ' ').trim())
      .filter(p => p && !/^\[.*\]$/.test(p) && !isPublisherLine(p) && p !== 'THE END' && !/^CHAPTER\s+[IVX]+$/i.test(p))

    let sub = ''
    if (spec.kind === 'stave') {
      sub = c.rest ? toTitleCase(c.rest) : ''
      const label = `Stave ${romanLabel(k + 1)}`
      return { title: label, sub, blocks: paras.map(x => ({ t: 'p', x })) }
    }
    if (c.rest) sub = c.rest
    if (!sub && paras.length && paras[0].length < 50 && !/[.!?]$/.test(paras[0])) {
      sub = paras[0]
      paras = paras.slice(1)
    }
    const title = spec.slug === 'great-gatsby' || spec.slug === 'pride-and-prejudice' || spec.slug === 'jane-eyre' || spec.slug === 'wuthering-heights' || spec.slug === 'dorian-gray'
      ? `Chapter ${romanLabel(k + 1)}`
      : `Chapter ${romanLabel(k + 1)}`
    return { title, sub, blocks: paras.map(x => ({ t: 'p', x })) }
  })
}

function toTitleCase(s) {
  return s.toLowerCase().replace(/(^|[\s(])([a-z])/g, (m, a, ch) => a + ch.toUpperCase())
}

