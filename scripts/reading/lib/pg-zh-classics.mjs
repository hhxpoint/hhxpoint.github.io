import fs from 'node:fs'
import path from 'node:path'
import { t2s } from './sources.mjs'

const JUAN_TITLES = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十',
  '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十',
  '二十一', '二十二', '二十三', '二十四', '二十五', '二十六']

const SHISHUO_TITLES = [
  '德行第一', '言语第二', '政事第三', '文学第四', '方正第五', '雅量第六',
  '识鉴第七', '赏誉第八', '品藻第九', '规箴第十', '捷悟第十一', '夙惠第十二',
  '豪爽第十三', '容止第十四', '自新第十五', '企羡第十六', '伤逝第十七', '栖逸第十八',
  '贤媛第十九', '术解第二十', '巧艺第二十一', '宠礼第二十二', '任诞第二十三', '简傲第二十四',
  '排调第二十五', '轻诋第二十六', '假谲第二十七', '黜免第二十八', '俭啬第二十九', '汰侈第三十',
  '忿狷第三十一', '谗险第三十二', '尤悔第三十三', '纰漏第三十四', '惑溺第三十五', '仇隙第三十六',
]

const WENXIN_NAMES = [
  '原道', '征圣', '宗经', '正纬', '辨骚', '明诗', '乐府', '诠赋', '颂赞', '祝盟',
  '铭箴', '诔碑', '哀吊', '杂文', '谐隐', '史传', '诸子', '论说', '诏策', '檄移',
  '封禅', '章表', '奏启', '议对', '书记', '神思', '体性', '风骨', '通变', '定势',
  '情采', '镕裁', '声律', '章句', '丽辞', '比兴', '夸饰', '事类', '练字', '隐秀',
  '指瑕', '养气', '附会', '总术', '时序', '物色', '才略', '知音', '程器', '序志',
]

const TIAN_GONG_TITLES = [
  '乃粒第一', '乃服第二', '彰施第三', '粹精第四', '作咸第五', '甘嗜第六',
  '陶埏第七', '冶铸第八', '舟车第九', '锤锻第十', '燔石第十一', '膏液第十二',
  '杀青第十三', '五金第十四', '佳兵第十五', '丹青第十六', '曲蘖第十七', '珠玉第十八',
]

const FUSHENG_SUBS = ['闺房记乐', '闲情记趣', '坎坷记愁', '浪游记快']
const JI_TITLES = ['第一辑', '第二辑', '第三辑', '第四辑', '第五辑', '第六辑', '第七辑', '第八辑']

const CN_DIGITS = { 一: 1, 二: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9 }

function toCnNum(n) {
  if (n < 1 || n > 99) throw new Error('toCnNum out of range: ' + n)
  const chars = ['', '一', '二', '三', '四', '五', '六', '七', '八', '九']
  if (n < 10) return chars[n]
  if (n === 10) return '十'
  if (n < 20) return '十' + chars[n % 10]
  const tens = Math.floor(n / 10), ones = n % 10
  return chars[tens] + '十' + (ones ? chars[ones] : '')
}

function cnToNum(s) {
  if (s === '十') return 10
  if (!s.includes('十')) {
    if (s.length === 1 && CN_DIGITS[s]) return CN_DIGITS[s]
    if (s.length === 2 && CN_DIGITS[s[0]] && CN_DIGITS[s[1]]) return CN_DIGITS[s[0]] * 10 + CN_DIGITS[s[1]]
    return NaN
  }
  const [a, b] = s.split('十')
  const tens = a ? CN_DIGITS[a] : 1
  const ones = b ? CN_DIGITS[b] : 0
  if (!tens || ones === undefined) return NaN
  return tens * 10 + ones
}

function toHalfAlnum(s) {
  return s.replace(/[０-９Ａ-Ｚａ-ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
}

function pairedQuotes(s) {
  let out = '', cornerDepth = 0, doubleCornerDepth = 0
  for (const ch of s) {
    if (ch === '「') { out += '“'; cornerDepth++; continue }
    if (ch === '」') { out += '”'; if (cornerDepth > 0) cornerDepth--; continue }
    if (ch === '『') { out += '‘'; doubleCornerDepth++; continue }
    if (ch === '』') { out += '’'; if (doubleCornerDepth > 0) doubleCornerDepth--; continue }
    out += ch
  }
  return out
}

function cleanText(s, { qMissing = false, qMark = false, removeAllSpaces = false } = {}) {
  let out = String(s || '')
  out = out.replace(/[\uE000-\uF8FF]/g, '').replace(/囗/g, '□')
  out = out.replace(/〔注[^〕]*〕/g, '')
  out = toHalfAlnum(out)
  out = pairedQuotes(out)
  out = out.replace(/﹔/g, '；').replace(/[︰﹕]/g, '：').replace(/‧/g, '·')
  out = out.replace(/`/g, '').replace(/[\u3105-\u312f]/g, '').replace(/[@\\^_{}|~]/g, '')
  out = out.replace(/\[\*5\]/g, '').replace(/\*5/g, '').replace(/(?<=[一-龥]),(?=[一-龥])/g, '，')
  if (qMissing) out = out.replace(/\?/g, '□')
  if (qMark) out = out.replace(/\?/g, '？')
  if (removeAllSpaces) out = out.replace(/\s+/g, '')
  else out = out.replace(/[ \t　]+/g, ' ').trim()
  return out
}

function isNoiseLine(t) {
  const s = t.trim()
  if (!s) return true
  if (/produced by|gutenberg|https?:\/\/|www\.|end of project/i.test(s)) return true
  if (/^-{3,}$/.test(s) || /^[─—═]{3,}$/.test(s)) return true
  return false
}

function readPgLines(sourcesRoot, id, cache) {
  const key = sourcesRoot + '|' + id
  if (cache.has(key)) return cache.get(key)
  const raw = fs.readFileSync(path.join(sourcesRoot, `pg-${id}.txt`), 'utf8')
    .replace(/^\uFEFF/, '').replace(/\r/g, '')
  const s = raw.match(/\*\*\*\s*START OF[^\n]*\*\*\*/i)
  const e = raw.match(/\*\*\*\s*END OF[^\n]*\*\*\*/i)
  if (!s || !e || e.index <= s.index) throw new Error(`PG markers missing for ${id}`)
  const lines = t2s(raw.slice(s.index + s[0].length, e.index)).split('\n')
  cache.set(key, lines)
  return lines
}

function blankParas(lines, opts = {}) {
  const out = []
  let buf = ''
  const flush = () => {
    const x = cleanText(buf, opts)
    buf = ''
    if (x) out.push(x)
  }
  for (const raw of lines) {
    const t = raw.trim()
    if (!t || isNoiseLine(t)) { flush(); continue }
    buf += t
  }
  flush()
  return out
}

function indentParas(lines, opts = {}) {
  const out = []
  let buf = ''
  const flush = () => {
    const x = cleanText(buf, opts)
    buf = ''
    if (x) out.push(x)
  }
  for (const raw of lines) {
    const t = raw.trim()
    if (!t) { if (opts.flushOnBlank) flush(); continue }
    if (isNoiseLine(t)) continue
    if (/^[　 ]/.test(raw)) { flush(); buf = t }
    else buf += t
  }
  flush()
  return out
}

function dedupeTitles(titles) {
  const seen = new Map()
  return titles.map(t => {
    const n = (seen.get(t) || 0) + 1
    seen.set(t, n)
    return n === 1 ? t : `${t}（${toCnNum(n)}）`
  })
}

function assertSeq(nums, expectedLen, label) {
  if (nums.length !== expectedLen) throw new Error(`${label}: expected ${expectedLen} headers, got ${nums.length}`)
  nums.forEach((n, i) => {
    if (n !== i + 1) throw new Error(`${label}: sequence error at ${i}: got ${n}`)
  })
}

function sliceByIndices(lines, starts, capEnd = lines.length) {
  return starts.map((st, i) => ({
    header: lines[st],
    lines: lines.slice(st + 1, i + 1 < starts.length ? starts[i + 1] : capEnd),
  }))
}

// 1. 列子 7341
function parseLiezi(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const m = l.trim().match(/^卷第([一二三四五六七八九十]+)[\s　]+(\S{2,8})$/)
    if (m && l.trim().length < 20) heads.push({ i, n: cnToNum(m[1]), sub: m[2] })
  })
  assertSeq(heads.map(h => h.n), 8, '列子')
  return heads.map((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
    const bodyLines = lines.slice(h.i + 1, end).map(l => l.replace(/．/g, '。').replace(/[\[\]]/g, '').replace(/[0-9０-９]/g, ''))
    return {
      title: `卷${JUAN_TITLES[k]}`,
      sub: h.sub,
      blocks: blankParas(bodyLines).map(x => ({ t: 'p', x })),
    }
  })
}

// 2. 梦溪笔谈 27292
function parseMengxi(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const t = l.trim()
    const m = t.match(/^卷([一二三四五六七八九十]+)[\s　]+(\S{2,8})$/)
    if (m && t.length < 25 && !/[，。、；：？！]/.test(t)) {
      heads.push({ i, n: cnToNum(m[1]), sub: m[2] })
    }
  })
  assertSeq(heads.map(h => h.n), 26, '梦溪笔谈')
  return heads.map((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
    return {
      title: `卷${toCnNum(k + 1)}`,
      sub: h.sub,
      blocks: indentParas(lines.slice(h.i + 1, end)).map(x => ({ t: 'p', x })),
    }
  })
}

// 3. 古文观止 25225（正集十二卷 222 篇，附录 A/B 不录）
function parseGuwen(lines) {
  const re = /^卷([一二三四五六七八九十]+)‧(\S+?)(?:[　\s]+(.*))?$/
  const heads = []
  lines.forEach((l, i) => {
    const m = l.trim().match(re)
    if (m) {
      const n = cnToNum(m[1])
      if (n >= 1 && n <= 12) {
        heads.push({
          i, v: n,
          name: m[2].replace(/[０-９0-9]/g, '').trim(),
          src: (m[3] || '').trim(),
        })
      }
    }
  })
  if (heads.length !== 222) throw new Error('古文观止篇数异常: ' + heads.length)
  const appendixIdx = lines.findIndex(l => l.trim().startsWith('附录A'))
  if (appendixIdx < 0) throw new Error('古文观止未找到附录分界')
  const chapters = []
  for (let v = 1; v <= 12; v++) {
    const inVol = heads.filter(h => h.v === v)
    if (!inVol.length) throw new Error('古文观止空卷: ' + v)
    const volEnd = v < 12 ? heads.find(h => h.v === v + 1).i : appendixIdx
    const blocks = []
    const rawTitles = []
    inVol.forEach(h => {
      const globalIdx = heads.indexOf(h)
      const nextI = globalIdx + 1 < heads.length ? heads[globalIdx + 1].i : volEnd
      blocks.push({ t: 'h', x: h.name })
      rawTitles.push(h.name)
      if (h.src) blocks.push({ t: 'q', x: cleanText(h.src) })
      const paras = blankParas(lines.slice(h.i + 1, Math.min(nextI, volEnd)))
        .map(x => cleanText(x.replace(/[０-９0-9]+/g, '')))
        .filter(Boolean)
      paras.forEach(x => blocks.push({ t: 'p', x }))
    })
    // 同步去除因剥除注码后可能产生的重复篇名
    const fixedTitles = dedupeTitles(rawTitles)
    let hi = 0
    for (const b of blocks) if (b.t === 'h') b.x = fixedTitles[hi++]
    chapters.push({
      title: `卷${toCnNum(v)}`,
      sub: inVol[0].name,
      blocks,
      tocChildren: fixedTitles,
    })
  }
  return chapters
}

// 4. 菜根谭 24050
function parseCaigentan(lines) {
  // blankParas 已滤去 Produced by 块，原始 230 块去制作信息后为 229 块
  const paras = blankParas(lines)
  if (paras.length !== 229 || paras[0] !== '菜根谭' || !/洪自诚/.test(paras[1])) {
    throw new Error('菜根谭卷首块边界异常: ' + paras.length)
  }
  const body = paras.slice(2)
  if (body.length !== 227) throw new Error('菜根谭则数异常: ' + body.length)
  const sizes = [57, 57, 57, 56]
  const chapters = []
  let pos = 0
  for (let k = 0; k < 4; k++) {
    const slice = body.slice(pos, pos + sizes[k])
    pos += sizes[k]
    chapters.push({
      title: JI_TITLES[k],
      sub: `${slice.length} 则`,
      blocks: slice.map(x => ({ t: 'p', x: cleanText(x) })),
    })
  }
  return chapters
}

// 5. 围炉夜话 25421
function parseWeilu(lines) {
  // blankParas 已滤去 Produced by 块，原始 226 块去制作信息后为 225 块，首块为书名作者
  const paras = blankParas(lines)
  if (paras.length !== 225 || !paras[0].includes('围炉夜话') || !/桥西馆之一经堂/.test(paras[2])) {
    throw new Error('围炉夜话卷首块边界异常: ' + paras.length)
  }
  const preface = paras.slice(1, 3)
  const body = paras.slice(3)
  if (body.length !== 222) throw new Error('围炉夜话正条数异常: ' + body.length)
  const chapters = [{
    title: '自序',
    sub: '王永彬',
    blocks: preface.map(x => ({ t: 'p', x: cleanText(x) })),
  }]
  const sizes = [56, 56, 55, 55]
  let pos = 0
  for (let k = 0; k < 4; k++) {
    const slice = body.slice(pos, pos + sizes[k])
    pos += sizes[k]
    chapters.push({
      title: JI_TITLES[k],
      sub: `${slice.length} 则`,
      blocks: slice.map(x => ({ t: 'p', x: cleanText(x) })),
    })
  }
  return chapters
}

function isEssayTitleLine(lines, i, allowDashTitle = false) {
  const raw = lines[i]
  const t = raw.replace(/\s+/g, '')
  if (t.length < 2 || t.length > 14) return null
  if (/[，。、；：？！“”《》〈〉（）()「」【】〔〕‧·]/.test(t)) return null
  if (/—/.test(t)) return allowDashTitle ? t : null
  let j = i + 1
  while (j < lines.length && !lines[j].trim()) j++
  if (j < lines.length && /^[　 ]/.test(lines[j])) return t
  return null
}

function buildIndentPieces(lines, titles) {
  return titles.map((t, k) => {
    const end = k + 1 < titles.length ? titles[k + 1][0] : lines.length
    const paras = indentParas(lines.slice(titles[k][0] + 1, end))
    return { name: t[1], paras }
  })
}

// 6. 陶庵梦忆 25401
function parseTaoan(lines) {
  // 第 37 行附近“葑门荷宕”篇名被录入者并入了上篇末行，按空格与下接正文特征拆开
  const vl = []
  lines.forEach(l => {
    const marker = l.indexOf(' 葑门荷宕')
    if (marker > 0 && l.includes('葑门外之荷花宕')) {
      vl.push(l.slice(0, marker))
      vl.push('葑门荷宕')
      vl.push('　　' + l.slice(marker + ' 葑门荷宕'.length).trim())
    } else vl.push(l)
  })
  const found = []
  vl.forEach((l, i) => {
    const t = isEssayTitleLine(vl, i)
    if (t) found.push([i, t])
  })
  if (found.length !== 108 || found[0][1] !== '自序' || found[found.length - 1][1] !== '琅嬛福地') {
    throw new Error('陶庵梦忆篇目识别异常: ' + found.length)
  }
  const pieces = buildIndentPieces(vl, found).map(p => ({
    name: p.name,
    paras: p.paras.map(x => cleanText(x)).filter(Boolean),
  }))
  const sizes = [14, 14, 14, 14, 13, 13, 13, 13]
  const chapters = []
  let pos = 0
  for (let k = 0; k < 8; k++) {
    const slice = pieces.slice(pos, pos + sizes[k])
    pos += sizes[k]
    const titles = dedupeTitles(slice.map(p => p.name))
    const blocks = []
    slice.forEach((p, idx) => {
      blocks.push({ t: 'h', x: titles[idx] })
      p.paras.forEach(x => blocks.push({ t: 'p', x }))
    })
    chapters.push({
      title: JI_TITLES[k],
      sub: titles.slice(0, 3).join(' · '),
      blocks,
      tocChildren: titles,
    })
  }
  return chapters
}

// 7. 西湖梦寻 27165
function parseXihu(lines) {
  const cleanLines = lines.map(l => l.replace(/[０-９]{3}　西湖外景·紫阳庵/g, ''))
  const found = []
  cleanLines.forEach((l, i) => {
    const t = isEssayTitleLine(cleanLines, i, true)
    if (!t) return
    if (t.includes('—') && t !== '西湖总记——明圣二湖') return
    found.push([i, t])
  })
  if (found.length !== 72 || found[0][1] !== '自序' || found[found.length - 1][1] !== '紫阳庵') {
    throw new Error('西湖梦寻篇目识别异常: ' + found.length)
  }
  const pieces = buildIndentPieces(cleanLines, found).map(p => ({
    name: p.name,
    paras: p.paras.map(x => cleanText(x, { qMissing: true })).filter(Boolean),
  }))
  const sizes = [15, 15, 14, 14, 14]
  const chapters = []
  let pos = 0
  for (let k = 0; k < 5; k++) {
    const slice = pieces.slice(pos, pos + sizes[k])
    pos += sizes[k]
    const titles = dedupeTitles(slice.map(p => p.name))
    const blocks = []
    slice.forEach((p, idx) => {
      blocks.push({ t: 'h', x: titles[idx] })
      p.paras.forEach(x => blocks.push({ t: 'p', x }))
    })
    chapters.push({
      title: JI_TITLES[k],
      sub: titles.slice(0, 3).join(' · '),
      blocks,
      tocChildren: titles,
    })
  }
  return chapters
}

// 8. 琵琶记 25246
function parsePipaji(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const m = l.trim().match(/^第([一二三四五六七八九十]+)出[ \t　]+(\S.*)$/)
    if (m) heads.push({ i, n: cnToNum(m[1]), sub: m[2].trim() })
  })
  assertSeq(heads.map(h => h.n), 42, '琵琶记')
  return heads.map((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
    return {
      title: `第${toCnNum(k + 1)}出`,
      sub: cleanText(h.sub),
      blocks: indentParas(lines.slice(h.i + 1, end)).map(x => ({ t: 'p', x })),
    }
  })
}

// 9. 牡丹亭 23849
function cleanMudanBody(s) {
  let out = s.replace(/[（〔]\s*[0-9０-９]{1,3}\s*[）〕]/g, '')
  out = out.replace(/9(?=[一-龥]{1,6}）)/g, '（')
  out = out.replace(/[0-9０-９]+/g, '')
  out = out.replace(/[（〔]\s*[）〕]/g, '')
  return cleanText(out, { qMissing: true })
}

function parseMudanting(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const m = l.trim().match(/^第(\d{2})出[ \t　]+(\S.*)$/)
    if (m) heads.push({ i, n: parseInt(m[1], 10), sub: m[2].trim() })
  })
  if (heads.length !== 55) throw new Error('牡丹亭出数异常: ' + heads.length)
  // 底本物理行序把第40出排在第39出之前，先按物理区间切出正文再按出号 1..55 排序复原
  const chapters = heads.map((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
    let sub = h.sub === '?' || h.sub.includes('?') ? '诇药' : cleanText(h.sub)
    if (h.n === 52 && sub === '榜下') sub = '索元'
    const rawParas = indentParas(lines.slice(h.i + 1, end))
    const blocks = rawParas.map(p => ({ t: 'p', x: cleanMudanBody(p) })).filter(b => b.x)
    return {
      n: h.n,
      title: `第${toCnNum(h.n)}出`,
      sub,
      blocks,
    }
  }).sort((a, b) => a.n - b.n)
  assertSeq(chapters.map(c => c.n), 55, '牡丹亭')
  chapters.forEach(c => delete c.n)
  return chapters
}

// 10. 窦娥冤 52276
function parseDoueyuan(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const t = l.trim()
    if (t === '楔子' || /^第[一二三四]折$/.test(t)) {
      const n = t === '楔子' ? 0 : cnToNum(t.slice(1, 2))
      heads.push({ i, n, title: t })
    }
  })
  if (heads.length !== 5 || heads.some((h, i) => h.n !== i)) {
    throw new Error('窦娥冤折次顺序异常: ' + heads.map(h => h.title).join(','))
  }
  return heads.map((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
    const blocks = []
    let buf = ''
    const flush = () => {
      const x = cleanText(buf)
      buf = ''
      if (x) blocks.push({ t: 'p', x })
    }
    for (const raw of lines.slice(h.i + 1, end)) {
      const t = raw.trim()
      if (!t || isNoiseLine(t)) continue
      if (/^〔[^〔〕]+〕$/.test(t)) {
        flush()
        blocks.push({ t: 'q', x: cleanText(t) })
      } else if (/^[〔【]/.test(t)) {
        flush()
        buf = t
      } else {
        buf += t
      }
    }
    flush()
    return { title: h.title, sub: '关汉卿', blocks }
  })
}

// 11. 道德经 7337
function parseDaodejing(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const m = l.trim().match(/^第([一二三四五六七八九十]+)章$/)
    if (m) heads.push({ i, n: cnToNum(m[1]), label: `第${m[1]}章` })
  })
  assertSeq(heads.map(h => h.n), 81, '道德经')
  const buildRange = (a, b) => {
    const blocks = []
    const titles = []
    for (let k = a - 1; k < b; k++) {
      const h = heads[k]
      const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
      blocks.push({ t: 'h', x: h.label })
      titles.push(h.label)
      const paras = blankParas(lines.slice(h.i + 1, end))
        .filter(x => !/^老子/.test(x) && !/道德经/.test(x))
      paras.forEach(x => blocks.push({ t: 'p', x: cleanText(x) }))
    }
    return { blocks, titles }
  }
  const dao = buildRange(1, 37)
  const de = buildRange(38, 81)
  return [
    { title: '道经', sub: '第一章 – 第三十七章', blocks: dao.blocks, tocChildren: dao.titles },
    { title: '德经', sub: '第三十八章 – 第八十一章', blocks: de.blocks, tocChildren: de.titles },
  ]
}

// 12. 世说新语 24047
function parseShishuo(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const t = l.trim()
    if (!/^[一-龥]{2,4}第[一二三四五六七八九十]{1,3}$/.test(t)) return
    const suffix = t.slice(t.indexOf('第'))
    const n = cnToNum(suffix.slice(1))
    if (n >= 1 && n <= 36) heads.push({ i, n, suffix })
  })
  assertSeq(heads.map(h => h.n), 36, '世说新语')
  heads.forEach((h, k) => {
    const expectSuffix = SHISHUO_TITLES[k].slice(SHISHUO_TITLES[k].indexOf('第'))
    if (h.suffix !== expectSuffix) throw new Error(`世说新语门次不符: ${h.suffix} != ${expectSuffix}`)
  })
  return heads.map((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
    const rawParas = blankParas(lines.slice(h.i + 1, end))
      .filter(x => !/^[0-9０-９]+[.、]?$/.test(x))
    const cut = rawParas.findIndex(x => x.startsWith('世说旧题'))
    const body = cut >= 0 ? rawParas.slice(0, cut) : rawParas
    const merged = []
    for (const p of body) {
      if (/^[0-9０-９]+[.、]/.test(p) || merged.length === 0) merged.push(p)
      else merged[merged.length - 1] += p
    }
    return {
      title: SHISHUO_TITLES[k],
      blocks: merged.map(x => ({ t: 'p', x: cleanText(x.replace(/^[0-9０-９]+[.、]\s*/, '')) })),
    }
  })
}

// 13. 文心雕龙 23822
function parseWenxin(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const t = l.trim()
    const m = t.match(/^[一-龥]{1,5}第([一二三四五六七八九十]{1,3})$/)
    if (!m) return
    const n = cnToNum(m[1])
    if (n >= 1 && n <= 50) heads.push({ i, n, suffix: `第${m[1]}` })
  })
  assertSeq(heads.map(h => h.n), 50, '文心雕龙')
  return heads.map((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
    const title = WENXIN_NAMES[k] + h.suffix
    const paras = blankParas(lines.slice(h.i + 1, end))
      .filter(x => x !== title && !x.startsWith('文心雕龙'))
    return {
      title,
      blocks: paras.map(x => ({ t: 'p', x: cleanText(x) })),
    }
  })
}

// 14. 浮生六记 25192（无空行分段、每行约 30 字硬折行且无缩进）
function parseFusheng(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const m = l.trim().match(/^第([一二三四])卷[\s　]+(\S.*)$/)
    if (m && l.trim().length < 25) heads.push({ i, n: cnToNum(m[1]), sub: m[2].trim() })
  })
  assertSeq(heads.map(h => h.n), 4, '浮生六记')
  return heads.map((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
    const paras = []
    let buf = ''
    const flush = () => {
      const x = cleanText(buf)
      buf = ''
      if (x) paras.push(x)
    }
    for (const raw of lines.slice(h.i + 1, end)) {
      const t = raw.trim()
      if (!t) { flush(); continue }
      if (isNoiseLine(t)) continue
      buf += t
      if (t.length < 28) flush()
    }
    flush()
    return {
      title: `第${toCnNum(k + 1)}卷`,
      sub: FUSHENG_SUBS[k] || cleanText(h.sub),
      blocks: paras.map(x => ({ t: 'p', x })),
    }
  })
}

// 15. 人间词话 24112
function parseRenjian(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const t = l.trim()
    if (!/^[一二三四五六七八九十]{1,3}$/.test(t)) return
    heads.push({ i, n: cnToNum(t) })
  })
  assertSeq(heads.map(h => h.n), 64, '人间词话')
  const items = heads.map((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
    const paras = blankParas(lines.slice(h.i + 1, end))
      .filter(x => !/gutenberg|end of project/i.test(x))
    const firstNote = paras.findIndex(x => /^（[０-９0-9]+）/.test(x))
    const main = firstNote >= 0 ? paras.slice(0, firstNote) : paras
    return main
      .map(x => cleanText(x.replace(/（[０-９0-9]+）/g, '')))
      .filter(Boolean)
  })
  const chapters = []
  for (let k = 0; k < 4; k++) {
    const slice = items.slice(k * 16, (k + 1) * 16)
    const blocks = []
    slice.forEach((paras, idx) => {
      blocks.push({ t: 'n', x: toCnNum(k * 16 + idx + 1) })
      paras.forEach(x => blocks.push({ t: 'p', x }))
    })
    chapters.push({
      title: JI_TITLES[k],
      sub: `第${k * 16 + 1}–${(k + 1) * 16}则`,
      blocks,
    })
  }
  return chapters
}

// 16. 商君书（备选）23833
function parseShangjunshu(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const m = l.trim().match(/^〈([^〈〉]+)〉$/)
    if (m) heads.push({ i, name: m[1] })
  })
  const kept = []
  for (let k = 0; k < heads.length; k++) {
    const h = heads[k]
    const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
    const paras = blankParas(lines.slice(h.i + 1, end))
    const text = paras.join('')
    // 《刑约》《御盗》底本仅存“佚。”二字，不作独立残章收录
    if (/^佚。?$/.test(text)) continue
    kept.push({ name: h.name, paras })
  }
  if (kept.length !== 24) throw new Error('商君书实收篇数异常: ' + kept.length)
  return kept.map(p => ({
    title: p.name,
    blocks: p.paras.map(x => ({ t: 'p', x })),
  }))
}

// 17. 天工开物（备选）25273
function parseTiangong(lines) {
  const heads = []
  lines.forEach((l, i) => {
    const t = l.trim()
    if (t === '自序') { heads.push({ i, title: '自序', sub: '' }); return }
    const m = t.match(/^([一-龥]{2})第([一二三四五六七八九十]+)$/)
    if (m) heads.push({ i, title: `${m[1]}第${m[2]}`, sub: m[1] })
  })
  // 第六篇底本仅题“甘嗜”二字而未标篇次
  const idx5 = heads.findIndex(h => h.title === '作咸第五')
  const idx7 = heads.findIndex(h => h.title === '陶埏第七')
  if (idx5 < 0 || idx7 < 0 || idx7 - idx5 !== 1) throw new Error('天工开物五六篇定位失败')
  let ganIdx = -1
  for (let i = heads[idx5].i + 1; i < heads[idx7].i; i++) {
    if (lines[i].trim() === '甘嗜') { ganIdx = i; break }
  }
  if (ganIdx < 0) throw new Error('天工开物甘嗜标题未找到')
  heads.splice(idx5 + 1, 0, { i: ganIdx, title: '甘嗜第六', sub: '甘嗜' })
  if (heads.length !== 19) throw new Error('天工开物标题数异常: ' + heads.length)
  for (let k = 0; k < 18; k++) {
    if (heads[k + 1].title !== TIAN_GONG_TITLES[k]) {
      throw new Error('天工开物篇序不符: ' + heads[k + 1].title)
    }
  }
  return heads.map((h, k) => {
    const end = k + 1 < heads.length ? heads[k + 1].i : lines.length
    const paras = blankParas(lines.slice(h.i + 1, end), { qMark: true, removeAllSpaces: true })
      .filter(x => x !== h.title)
    const blocks = paras.map(x =>
      /^[一-龥]{1,8}$/.test(x) && !x.startsWith('凡') ? { t: 'h', x } : { t: 'p', x })
    return {
      title: h.title,
      ...(h.sub ? { sub: h.sub } : {}),
      blocks,
    }
  })
}

export function parsePgZhClassics(sourcesRoot) {
  if (parsePgZhClassics._cache.has(sourcesRoot)) {
    return parsePgZhClassics._cache.get(sourcesRoot)
  }
  const lineCache = new Map()
  const result = {
    liezi: parseLiezi(readPgLines(sourcesRoot, 7341, lineCache)),
    'mengxi-bitan': parseMengxi(readPgLines(sourcesRoot, 27292, lineCache)),
    'guwen-guanzhi': parseGuwen(readPgLines(sourcesRoot, 25225, lineCache)),
    caigentan: parseCaigentan(readPgLines(sourcesRoot, 24050, lineCache)),
    'weilu-yehua': parseWeilu(readPgLines(sourcesRoot, 25421, lineCache)),
    'taoan-mengyi': parseTaoan(readPgLines(sourcesRoot, 25401, lineCache)),
    'xihu-mengxun': parseXihu(readPgLines(sourcesRoot, 27165, lineCache)),
    pipaji: parsePipaji(readPgLines(sourcesRoot, 25246, lineCache)),
    mudanting: parseMudanting(readPgLines(sourcesRoot, 23849, lineCache)),
    doueyuan: parseDoueyuan(readPgLines(sourcesRoot, 52276, lineCache)),
    daodejing: parseDaodejing(readPgLines(sourcesRoot, 7337, lineCache)),
    'shishuo-xinyu': parseShishuo(readPgLines(sourcesRoot, 24047, lineCache)),
    'wenxin-diaolong': parseWenxin(readPgLines(sourcesRoot, 23822, lineCache)),
    'fusheng-liuji': parseFusheng(readPgLines(sourcesRoot, 25192, lineCache)),
    'renjian-cihua': parseRenjian(readPgLines(sourcesRoot, 24112, lineCache)),
    shangjunshu: parseShangjunshu(readPgLines(sourcesRoot, 23833, lineCache)),
    'tiangong-kaiwu': parseTiangong(readPgLines(sourcesRoot, 25273, lineCache)),
  }
  parsePgZhClassics._cache.set(sourcesRoot, result)
  return result
}
parsePgZhClassics._cache = new Map()
