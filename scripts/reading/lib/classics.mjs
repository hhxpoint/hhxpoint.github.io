import fs from 'node:fs'
import path from 'node:path'
import { t2s } from './sources.mjs'

export function parseTang300(sourcesRoot) {
  const raw = fs.readFileSync(path.join(sourcesRoot, 'pg-52323.txt'), 'utf8').replace(/\r/g, '')
  const s = raw.match(/\*\*\*\s*START OF[^\n]*\*\*\*/i), e = raw.match(/\*\*\*\s*END OF[^\n]*\*\*\*/i)
  const body = raw.slice(s.index + s[0].length, e.index)
  const matches = [...body.matchAll(/^(\d{3})\s*\n/gm)]
  if (matches.length < 310 || matches.length > 330) throw new Error('唐诗 poem count ' + matches.length)
  const poems = matches.map((m, k) => {
    const num = parseInt(m[1], 10)
    if (num !== k + 1) throw new Error('唐诗 sequence error at ' + k)
    const start = m.index + m[0].length
    const end = k + 1 < matches.length ? matches[k + 1].index : body.length
    const lines = body.slice(start, end).split('\n').map(l => l.trim()).filter(Boolean).map(l => t2s(l))
    const title = lines[0]
    const by = (lines[1] || '').replace(/^作者[:：]/, '').trim()
    const verse = lines.slice(2)
    if (!title || !by || !verse.length) throw new Error('唐诗 parse error #' + num)
    return { title, by, lines: verse }
  })
  const per = Math.floor(poems.length / 6)
  const sizes = [per, per, per, per, per, poems.length - per * 5]
  const labels = ['卷之一', '卷之二', '卷之三', '卷之四', '卷之五', '卷之六']
  const chapters = []
  let cursor = 0
  sizes.forEach((size, idx) => {
    const slice = poems.slice(cursor, cursor + size)
    cursor += size
    chapters.push({
      title: labels[idx],
      sub: `${slice.length} 首 · ${slice[0].by}《${slice[0].title}》起`,
      blocks: slice.map(p => ({ t: 'v', title: p.title, by: p.by, lines: p.lines })),
      tocChildren: slice.map(p => `${p.title}（${p.by}）`),
    })
  })
  return chapters
}

export function parseSong300(sourcesRoot) {
  const data = JSON.parse(fs.readFileSync(path.join(sourcesRoot, 'song300.json'), 'utf8'))
  const items = data.map(it => ({
    title: t2s(it.rhythmic).replace(/・/g, ' · '),
    by: t2s(it.author),
    lines: it.paragraphs.map(s => t2s(s.replace(/\s+/g, ''))),
  }))
  if (items.length !== 280) throw new Error('宋词 json count ' + items.length)
  const chapters = []
  const sizes = [47, 47, 47, 47, 46, 46]
  let cur = 0
  for (let k = 0; k < 6; k++) {
    const slice = items.slice(cur, cur + sizes[k])
    cur += sizes[k]
    chapters.push({
      title: `卷之${['一', '二', '三', '四', '五', '六'][k]}`,
      sub: `${slice.length} 阕 · ${slice[0].by}《${slice[0].title}》起`,
      blocks: slice.map(p => ({ t: 'v', title: p.title, by: p.by, lines: p.lines })),
      tocChildren: slice.map(p => `${p.title}（${p.by}）`),
    })
  }
  return chapters
}

function cnNum(s) {
  const d = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 零: 0 }
  let total = 0
  if (s.includes('百')) {
    const [l, r] = s.split('百')
    total += (l ? d[l] : 1) * 100
    s = r || ''
  }
  if (s.includes('十')) {
    const [l, r] = s.split('十')
    total += (l ? d[l] : 1) * 10 + (r ? d[r] || 0 : 0)
  } else if (s) {
    for (const ch of s) total += d[ch] || 0
  }
  return total
}

export function parseHongLouMeng(sourcesRoot) {
  const raw = fs.readFileSync(path.join(sourcesRoot, 'shu-hongloumeng.txt'), 'utf8').replace(/^﻿/, '').replace(/\r/g, '')
  const lines = raw.split('\n')
  const lineOffsets = []
  let pos = 0
  for (const l of lines) { lineOffsets.push(pos); pos += l.length + 1 }
  const markers = []
  let expected = 1
  for (let i = 0; i < lines.length && expected <= 120; i++) {
    const m = lines[i].match(/^第([一二三四五六七八九十百零]+)回[ 　]*(\S.*)?$/)
    if (!m) continue
    if (cnNum(m[1]) !== expected) continue
    const rest = m[2] || ''
    if (rest.length > 22 || rest.startsWith('中既')) continue
    markers.push({ offset: lineOffsets[i], header: lines[i].trim() })
    expected++
  }
  if (markers.length !== 120) throw new Error('红楼梦 chapter markers ' + markers.length)
  return markers.map((m, k) => {
    const end = k + 1 < markers.length ? markers[k + 1].offset : raw.length
    const bodyStart = raw.indexOf('\n', m.offset) + 1
    const fullTitle = m.header.replace(/[ 　]+/g, ' ')
    const numPart = fullTitle.match(/^第(.+?)回/)[1]
    const sub = fullTitle.slice(fullTitle.indexOf('回') + 1).trim()
    const paras = raw.slice(bodyStart, end).split(/\n\s*\n/)
      .map(p => p.split('\n').map(l => l.trim()).filter(Boolean).join('')).filter(Boolean)
    return { title: `第${numPart}回`, sub, blocks: paras.map(x => ({ t: 'p', x: x.replace(/[\uE000-\uF8FF]/g, '').replace(/ㄚ/g, '丫').replace(/ㄠ/g, '幺').replace(/\?/g, '□') })) }
  })
}
