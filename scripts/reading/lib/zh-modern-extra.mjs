import fs from 'node:fs'
import path from 'node:path'

// 鲁迅杂文集 7 部 + 柔石《二月》+ 许地山《空山灵雨》《落花生》解析模块。
// 底本均为简体中文，直接读 UTF-8 文本；所有块 x 均不含换行。

const LUXUN_SPECS = [
  ['refeng', '热风', '热风'],
  ['fen', '坟', '坟'],
  ['huagaiji', '华盖集', '华盖集'],
  ['huagaiji-xubian', '华盖集续编', '华盖集续编'],
  ['eryiji', '而已集', '而已集'],
  ['sanxianji', '三闲集', '三闲集'],
  ['erxinji', '二心集', '二心集'],
]

// 正文自身存在成段录入乱码、夹页眉或夹行内注文的篇目，按文本质量整篇剔除。
const LUXUN_QUALITY_EXCLUDE = {
  eryiji: {
    略谈香港: '正文粤语引文多处成段乱码（如“傥迨…”“bbb”等）',
  },
  sanxianji: {
    '《小彼得》译本序': '正文末段夹有乱码片段（如“心谌荨”及杂入星号）',
  },
  erxinji: {
    '《艺术论》译本序': '正文外文注音处夹杂大段乱码字符',
    上海文艺之一瞥: '正文关键引语句存在乱码残缺',
    '现代电影与有产阶级（译文，并附记）': '底本正文夹入页眉页码（如“204鲁迅全集·二心集”）、行内译者注段落且多处乱码',
  },
}

const FORBIDDEN_RESIDUE_RE = /〔[0-9０-９]+〕|作者原注|（原刊|xiaoshuo|[ぁ-ん]|[\uE000-\uF8FF]|［[0-9０-９]+］|本篇最初发表|参看本卷|文后注|注释：|[①-⑳]|[\u2460-\u2473]|`|<\/?[a-zA-Z][^>]*>|https?:\/\/|www\.|github/i

const toHalf = s => s.replace(/[０-９Ａ-Ｚａ-ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))

const dirReadCache = new Map()
function listMdFiles(dir) {
  if (!dirReadCache.has(dir)) {
    dirReadCache.set(dir, fs.readdirSync(dir).filter(f => f.endsWith('.md') && !f.startsWith('附录')).sort())
  }
  return dirReadCache.get(dir)
}

function getRawLines(file) {
  let raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r/g, '')
  const lines = raw.split('\n')
  while (lines.length && !lines[0].trim()) lines.shift()
  if (lines[0] && lines[0].trim().startsWith('```')) lines.shift()
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop()
  if (lines[lines.length - 1] && lines[lines.length - 1].trim() === '```') lines.pop()
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop()
  return lines
}

function normTitle(s) {
  return toHalf(s)
    .replace(/〔[0-9０-９]+〕|\[[0-9０-９]+\]|［[0-9０-９]+］|[①-⑳]/g, '')
    .replace(/[\s〔〕\[\]【】()（）《》〈〉·—\-─“”‘’"']/g, '')
    .replace(/[0-9]/g, '')
    .toLowerCase()
}

// 匹配行首注码（〔1〕/［1］/[1]/①/⑴ 等），返回注号数字与去号后文本。
function noteMarker(line) {
  const m = line.match(/^[ 　]*(?:〔\s*([0-9０-９]{1,2})\s*〕|［\s*([0-9０-９]{1,2})\s*］|\[\s*([0-9０-９]{1,2})\s*\]|([①-⑳])|([⑴-⒇]))/)
  if (!m) return null
  let num = 0
  if (m[1] || m[2] || m[3]) num = Number(toHalf(m[1] || m[2] || m[3]))
  else if (m[4]) num = m[4].charCodeAt(0) - 0x2460 + 1
  else if (m[5]) num = m[5].charCodeAt(0) - 0x2474 + 1
  return { num, rest: line.slice(m[0].length).replace(/^[ 　]+/, '') }
}

function validNote(m) {
  return !!m && !!m.rest && !/^[。，、；：？！’”）】》]/.test(m.rest)
}

// 注释切点：独立“注释/注”行，或注号 1 起头且后续非空行出现注号 2（或该行本身含发表说明）的连续注文区。
// 回退切点跳过紧邻前面的空行与 ※ 分隔线。
function findNotesCut(lines, start) {
  const nonBlank = []
  for (let i = start; i < lines.length; i++) if (lines[i].trim()) nonBlank.push(i)
  for (let idx = 0; idx < nonBlank.length; idx++) {
    const i = nonBlank[idx]
    if (i <= start + 3) continue
    const t = lines[i].trim()
    if (/^(?:注释|注)\s*[:：]?\s*$/.test(t)) return i
    const m = noteMarker(lines[i])
    if (!validNote(m) || m.num !== 1) continue
    let hasTwo = false
    for (let j = idx + 1; j < Math.min(nonBlank.length, idx + 35); j++) {
      const nm = noteMarker(lines[nonBlank[j]])
      if (validNote(nm) && nm.num === 2) { hasTwo = true; break }
    }
    const pub1 = /^(?:本篇|本片|本文|此文)|发表|收入本书/.test(m.rest)
    if (hasTwo || pub1) {
      let c = i
      while (c > start && (!lines[c - 1].trim() || /^[ 　]*(?:※[ 　]*)+$/.test(lines[c - 1]))) c--
      return c
    }
  }
  return lines.length
}

function isBookBlurb(t) {
  return t.length < 220 && (
    (/^(?:本书|本篇收|文三十七篇|附录一九)/.test(t) && /初版|出版/.test(t)) ||
    /^鲁迅《/.test(t) || t === '·鲁迅·'
  )
}

// 正文起点：规范化匹配文件名主标题所在行（去注码后相等），跳过其后紧邻的书介按语与重复标题行。
function findBodyStart(lines, fileKey, dir) {
  const nk = normTitle(fileKey)
  const matchLine = l => {
    const nt = normTitle(l)
    return nt && (nt === nk || (dir === '坟' && fileKey === '杂亿' && nt === '杂忆'))
  }
  let ti = -1
  for (let i = 0; i < Math.min(40, lines.length); i++) {
    if (matchLine(lines[i])) { ti = i; break }
  }
  let start = ti >= 0 ? ti + 1 : 0
  for (let guard = 0; guard < 8; guard++) {
    let j = start
    while (j < lines.length && !lines[j].trim()) j++
    if (j >= lines.length) break
    const t = lines[j].trim()
    if (matchLine(lines[j]) || isBookBlurb(t)) { start = j + 1; continue }
    break
  }
  return start
}

function cleanPara(s) {
  return toHalf(s)
    .replace(/[\uE000-\uF8FF]/g, '')
    .replace(/〔[0-9０-９]+〕/g, '')
    .replace(/［[0-9０-９]+］/g, '')
    .replace(/\[[0-9０-９]+\]/g, '')
    .replace(/[\u2460-\u2473\u2474-\u2487]/g, '')
    .replace(/（原刊[^）]*）/g, '')
    .replace(/（选自[^）]*）/g, '')
    .replace(/〔原刊[^〕]*〕/g, '')
    // 零星方括号构形缺字符改为圆括号保留信息，避免方括号残缺样式残留
    .replace(/\[([一-龥]{1,3})\]/g, '（$1）')
    .replace(/［([一-龥]{1,3})］/g, '（$1）')
    .replace(/[`＊*]/g, '')
    .replace(/[ 　]+/g, ' ')
    .replace(/(?<=[一-龥。！？，；：、“”]) +(?=[一-龥“《])/g, '')
    .replace(/--/g, '——')
    .trim()
}

const CN_D = { '零': 0, '〇': 0, '○': 0, '一': 1, '二': 2, '两': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 }
function cnInt(s) {
  s = toHalf(String(s)).trim()
  if (/^\d+$/.test(s)) return parseInt(s, 10)
  if (s.includes('十')) {
    const [a, b] = s.split('十')
    return (a ? (CN_D[a] || 1) : 1) * 10 + (b ? (CN_D[b] || 0) : 0)
  }
  if ([...s].every(ch => CN_D[ch] !== undefined)) return parseInt([...s].map(ch => CN_D[ch]).join(''), 10)
  return 0
}

function makeDateObj(y, mo, d) {
  if (y < 1900 || y > 1950) return null
  if (mo && (mo < 1 || mo > 12)) return null
  if (d && (d < 1 || d > 31)) return null
  return {
    y, mo, d,
    key: y * 10000 + (mo || 1) * 100 + (d || 1),
    label: mo ? `${y}年${mo}月${d ? `${d}日` : ''}` : `${y}年`,
  }
}

function extractDate(text) {
  const num = '(?:[0-9０-９]{1,3}|[一二三四五六七八九十]{1,3})'
  const list = `(?:${num}[、，,]\\s*)*${num}`
  const firstTok = s => s.split(/[、，,]/)[0].trim()

  const reStd = new RegExp(`([0-9０-９]{4}|[一二三四五六七八九○〇零]{4})\\s*年\\s*(?:(${list})\\s*月)?\\s*(?:(${list})\\s*[日号])?`, 'g')
  let best = null
  let m
  while ((m = reStd.exec(text))) {
    const y = cnInt(m[1])
    const mo = m[2] ? cnInt(firstTok(m[2])) : 0
    const d = m[3] ? cnInt(firstTok(m[3])) : 0
    const obj = makeDateObj(y, mo, d)
    if (obj) { best = { ...obj, idx: m.index }; break }
  }
  const reComma = /([一二三四五六七八九○〇零]{4})\s*[,，、]\s*([0-9０-９一二三四五六七八九十]{1,3})\s*[,，、]\s*([0-9０-９一二三四五六七八九十]{1,3})/g
  while ((m = reComma.exec(text))) {
    const obj = makeDateObj(cnInt(m[1]), cnInt(m[2]), cnInt(m[3]))
    if (obj && (!best || m.index < best.idx)) { best = { ...obj, idx: m.index }; break }
  }
  return best
}

function findPubDate(lines, cut) {
  for (let i = cut; i < Math.min(lines.length, cut + 40); i++) {
    const t = lines[i]
    if (!t.includes('本篇') && !t.includes('本片')) continue
    const sent = lines.slice(i, i + 4).join('').split('。')[0]
    if (!/发表|印入|刊于|登于/.test(sent)) continue
    const m = sent.match(/(?:发表|印入|刊于|登于)(?:于|下)?/)
    if (m) {
      const after = sent.slice(m.index + m[0].length)
      const d = extractDate(after)
      if (d) return d
    }
    const d2 = extractDate(sent)
    if (d2) return d2
  }
  return null
}

const CN_DIGITS = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五']

function makeLuxunTitle(fileKey, dir) {
  const orig = toHalf(fileKey.trim())
  const dm = orig.match(/^(.*?)(\d+)$/)
  let t
  if (dm && !/^[一二三四五六七八九十百\d]+$/.test(orig)) {
    const n = Number(dm[2])
    t = dm[1].replace(/[〔［]([^〕］]{1,6})[〕］]/g, '（$1）') + `（${CN_DIGITS[n - 1] || dm[2]}）`
  } else {
    t = orig.replace(/[〔［]([^〕］]{1,6})[〕］]/g, '（$1）')
  }
  if (dir === '热风') {
    if (/^[一二三四五六七八九十]{1,4}$/.test(t)) return `随感录${t}`
    const m = t.match(/^([一二三四五六七八九十]{2,4})(.+)$/)
    if (m && !t.startsWith('随感录')) return `随感录${m[1]}·${m[2]}`
  }
  return t
}

function parseLuxunPiece(file, dir, slug, origIdx) {
  const fileKey = path.basename(file, '.md')
  const lines = getRawLines(file)
  const start = findBodyStart(lines, fileKey, dir)
  const cut = findNotesCut(lines, start)

  const nonEmptyBody = lines.slice(start, cut).filter(l => l.trim())
  const indCount = nonEmptyBody.filter(l => /^[ 　]{2,}/.test(l)).length
  // 若正文各行均缩进（华盖集等），只按空行分段；否则首行缩进/节序号也触发新段
  const allInd = nonEmptyBody.length > 0 && indCount / nonEmptyBody.length >= 0.95

  const rawParas = []
  let cur = ''
  const flush = () => { if (cur.trim()) rawParas.push(cur.trim()); cur = '' }
  for (let i = start; i < cut; i++) {
    const line = lines[i]
    const t = line.trim()
    if (!t) { flush(); continue }
    if (/^·鲁迅·$/.test(t) || /^鲁迅《/.test(t)) { flush(); continue }
    if (/^[ 　]*(?:※[ 　]*)+$/.test(line)) { flush(); continue }
    if (/^(?:注释|注)\s*[:：]?\s*$/.test(t)) { flush(); continue }
    const forceNew = !allInd && (/^[ 　]{2,}/.test(line) || /^[一二三四五六七八九十]{1,3}$/.test(t))
    if (!cur || forceNew) {
      flush()
      cur = t
    } else {
      const sep = /[A-Za-z0-9]$/.test(cur) && /^[A-Za-z0-9]/.test(t) ? ' ' : ''
      cur += sep + t
    }
  }
  flush()

  const cleaned = []
  for (const p of rawParas) {
    const c = cleanPara(p)
    if (!c || /^(?:AA|ＡＡ)$/.test(c)) continue
    if (/^·鲁迅·$|^鲁迅《/.test(c)) continue
    const prev = cleaned[cleaned.length - 1]
    if (cleaned.length && (
      /^[，。；：、？！）”’】》]/.test(c) ||
      (c.length <= 4 && !/[。！？]$/.test(prev) && !/^[一二三四五六七八九十]{1,3}$/.test(c))
    )) cleaned[cleaned.length - 1] = prev + c
    else cleaned.push(c)
  }

  const rawJoined = rawParas.join('\n')
  const brMatches = rawJoined.match(/\[[一-龥]{1,3}\]/g) || []
  const puaCount = (rawJoined.match(/[\uE000-\uF8FF]/g) || []).length

  let dateInfo = findPubDate(lines, cut)
  if (!dateInfo) {
    for (let i = cleaned.length - 1; i >= Math.max(0, cleaned.length - 5); i--) {
      const s = cleaned[i]
      if (s.length < 80 || /记|校|写/.test(s)) {
        const d = extractDate(s)
        if (d) { dateInfo = d; break }
      }
    }
  }

  const blocks = []
  for (const x of cleaned) {
    if (/^[一二三四五六七八九十]{1,3}$/.test(x)) blocks.push({ t: 'n', x })
    else if (x.length < 28 && (/^一九[一二三四五六七八九十○〇零]{2}年.*$/.test(x) || /^[一二三四五六七八九十]+月[一二三四五六七八九十]+[日夜]?[。]?$/.test(x) || (/校讫记|校毕记|校竟/.test(x) && x.length < 20))) blocks.push({ t: 'q', x })
    else blocks.push({ t: 'p', x })
  }

  return {
    title: makeLuxunTitle(fileKey, dir),
    sub: dateInfo ? dateInfo.label : '',
    blocks,
    sortKey: dateInfo ? dateInfo.key : 99999999,
    origIdx,
    brCount: brMatches.length,
    brList: [...new Set(brMatches)],
    puaCount,
  }
}

function buildLuxunBook(sourcesRoot, slug, dir, zhTitle) {
  const dirPath = path.join(sourcesRoot, 'luxun', dir)
  const files = listMdFiles(dirPath)
  const excludedPieces = []
  const exclusionReasons = []
  const kept = []
  const seenFingerprint = new Map()

  for (let idx = 0; idx < files.length; idx++) {
    const f = files[idx]
    const item = parseLuxunPiece(path.join(dirPath, f), dir, slug, idx)
    const reasonMap = LUXUN_QUALITY_EXCLUDE[slug] || {}
    if (reasonMap[item.title]) {
      excludedPieces.push(item.title)
      exclusionReasons.push(`《${item.title}》：${reasonMap[item.title]}`)
      continue
    }
    if (item.brCount >= 3) {
      excludedPieces.push(item.title)
      exclusionReasons.push(`《${item.title}》：录入残缺方括号构形达 ${item.brCount} 处（≥3）`)
      continue
    }
    if (!item.blocks.length) {
      excludedPieces.push(item.title)
      exclusionReasons.push(`《${item.title}》：清洗后正文为空`)
      continue
    }
    const textAll = item.blocks.map(b => b.x).join('')
    const fp = textAll.slice(0, 200)
    if (fp.length >= 50 && seenFingerprint.has(fp)) {
      excludedPieces.push(item.title)
      exclusionReasons.push(`《${item.title}》：与《${seenFingerprint.get(fp)}》正文重复`)
      continue
    }
    seenFingerprint.set(fp, item.title)
    if (item.blocks.some(b => FORBIDDEN_RESIDUE_RE.test(b.x) || /\[[一-龥]{1,3}\]/.test(b.x) || /^※/.test(b.x))) {
      excludedPieces.push(item.title)
      exclusionReasons.push(`《${item.title}》：清洗后仍残留禁项`)
      continue
    }
    kept.push(item)
  }

  // 篇名唯一保障
  const usedTitles = new Set()
  for (const k of kept) {
    if (usedTitles.has(k.title)) {
      let n = 2
      while (usedTitles.has(`${k.title}（${CN_DIGITS[n - 1] || n}）`)) n++
      k.title = `${k.title}（${CN_DIGITS[n - 1] || n}）`
    }
    usedTitles.add(k.title)
  }

  const isFront = k => /^(?:题记|序言|题辞|自序|小引|序)$/.test(k.title)
  kept.sort((a, b) => {
    const fa = isFront(a) ? 0 : 1
    const fb = isFront(b) ? 0 : 1
    if (fa !== fb) return fa - fb
    if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey
    if (slug === 'refeng') {
      const ma = a.title.match(/随感录([一二三四五六七八九十]+)/)
      const mb = b.title.match(/随感录([一二三四五六七八九十]+)/)
      const na = ma ? cnInt(ma[1]) : 0
      const nb = mb ? cnInt(mb[1]) : 0
      if (na !== nb) return na - nb
    }
    return a.origIdx - b.origIdx
  })

  const chapters = kept.map(k => ({ title: k.title, sub: k.sub || '', blocks: k.blocks }))
  const brSmall = kept.filter(k => k.brCount > 0).map(k => `《${k.title}》${k.brCount}处`)
  const puaKept = kept.filter(k => k.puaCount > 0)
  const notes = `底本 sources/raw/luxun/${dir} 非附录 md 共 ${files.length} 篇；实际收录 ${chapters.length} 篇，剔除 ${excludedPieces.length} 篇。` +
    (exclusionReasons.length ? `剔除原因：${exclusionReasons.join('；')}。` : '无整篇剔除。') +
    `正文按空行与首行缩进（全缩进底本仅按空行）拼装硬折行，剔除文后注区（※ 分隔线一并去除），去行内数字/圈码注号、PUA 字符与原刊括注，跳过题下书介按语。` +
    `零星 1–2 处方括号构形缺字符保留并改圆括号标示：共 ${kept.reduce((s, k) => s + k.brCount, 0)} 处（${brSmall.join('、') || '无'}）；华盖集等底本原有〔艹陈〕类古字构形括注照原样保留。` +
    `${puaKept.length ? `${puaKept.length} 篇正文有零星缺字 PUA 字形（已去 PUA 字符，见元数据记录）。` : ''}` +
    `排序：自序/题记/题辞/小引类置前，其余按首条发表注发表日期（无则正文落款日期）升序，无完整日期者排末，sub 为发表/落款日期。`

  return { chapters, meta: { zhTitle, excludedPieces, notes, pieceCount: chapters.length } }
}

function parseEryue(sourcesRoot) {
  const raw = fs.readFileSync(path.join(sourcesRoot, 'shu-二月.txt'), 'utf8').replace(/^\uFEFF/, '').replace(/\r/g, '')
  const lines = raw.split('\n')
  const expected = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二', '十三', '十四', '十五', '十六', '十七', '十八', '十九', '二十', '二十一', '二十二', '二十三', '二十四']
  const heads = []
  for (let i = 0; i < lines.length; i++) {
    const t = lines[i].trim()
    if (/^[一二三四五六七八九十]{1,3}$/.test(t) && t === expected[heads.length]) heads.push({ i, title: t })
  }
  if (heads.length !== 24) throw new Error(`二月章节数异常: ${heads.length}`)
  const chapters = []
  for (let k = 0; k < 24; k++) {
    const from = heads[k].i + 1
    const to = k + 1 < 24 ? heads[k + 1].i : lines.length
    const chunk = lines.slice(from, to).join('\n')
    const paras = chunk.split(/\n[ \t　]*\n(?:[ \t　]*\n)*/)
      .map(seg => seg.split('\n').map(s => s.trim()).filter(Boolean).join(''))
      .filter(Boolean)
    chapters.push({ title: heads[k].title, sub: '', blocks: paras.map(x => ({ t: 'p', x })) })
  }
  const wordCount = chapters.reduce((sum, c) => sum + c.blocks.reduce((s, b) => s + b.x.replace(/\s/g, '').length, 0), 0)
  if (wordCount <= 60000) throw new Error(`二月总字数异常: ${wordCount}`)
  for (const c of chapters) {
    const n = c.blocks.reduce((s, b) => s + b.x.replace(/\s/g, '').length, 0)
    if (n <= 1000) throw new Error(`二月章节字数过少: ${c.title} ${n}`)
  }
  const lastX = chapters[23].blocks[chapters[23].blocks.length - 1].x
  if (lastX !== '“妹妹，最好你同我到上海去。”') throw new Error(`二月结尾异常: ${lastX}`)

  return {
    chapters,
    meta: {
      zhTitle: '二月',
      excludedPieces: [],
      notes: `底本 sources/raw/shu-二月.txt，去 BOM 与 CR 后按严格连续独立成行的汉字数字“一”至“二十四”切为 24 章，空行分段、段内硬折行去空白拼接。全书 ${wordCount} 字（含标点），末段完整收于“妹妹，最好你同我到上海去。”，无尾部广告残留。`,
      pieceCount: 24,
    },
  }
}

function parsePieceBlock(block) {
  const lines = block.split('\n')
  const title = lines[0].trim()
  let idx = 1
  let displayTitle = title
  // 下一非空行为短括号副题（<20 字）则并入篇名 h
  while (idx < lines.length && !lines[idx].trim()) idx++
  if (idx < lines.length) {
    const cand = lines[idx].trim()
    if (/^（[^）]+）$/.test(cand) && cand.length < 20) {
      displayTitle = `${title}${cand}`
      idx++
    }
  }
  const paras = []
  let cur = ''
  const flush = () => {
    const t = cur
      .replace(/\[([一-龥])\]/g, '$1')
      .replace(/[\u2460-\u2473\u2474-\u2487]/g, '')
      .replace(/[\uE000-\uF8FF]/g, '')
      .replace(/[ 　]+/g, '')
      .trim()
    if (t) paras.push(t)
    cur = ''
  }
  for (; idx < lines.length; idx++) {
    const t = lines[idx].trim()
    if (!t) { flush(); continue }
    cur += t
  }
  flush()
  return { title: displayTitle, paras }
}

function groupPiecesIntoJi(pieces, groupSizes, titlePrefixCn) {
  const chapters = []
  let cursor = 0
  groupSizes.forEach((size, i) => {
    const part = pieces.slice(cursor, cursor + size)
    cursor += size
    const blocks = []
    for (const p of part) {
      blocks.push({ t: 'h', x: p.title })
      for (const x of p.paras) blocks.push({ t: 'p', x })
    }
    chapters.push({
      title: `第${titlePrefixCn[i]}辑`,
      sub: part.slice(0, 2).map(p => p.title).join(' · '),
      tocChildren: part.map(p => p.title),
      blocks,
    })
  })
  return chapters
}

function parseKongshanlingyu(sourcesRoot) {
  const raw = fs.readFileSync(path.join(sourcesRoot, 'shu-空山灵雨.txt'), 'utf8').replace(/^\uFEFF/, '').replace(/\r/g, '')
  const blocks = raw.split(/\n[ \t　]*\n[ \t　]*\n(?:[ \t　]*\n)*/).map(b => b.trim()).filter(Boolean)
  if (blocks.length !== 58) throw new Error(`空山灵雨块数异常: ${blocks.length}`)
  if (blocks[0].trim() !== '《空山灵雨》') throw new Error(`空山灵雨首块异常: ${blocks[0].slice(0, 20)}`)
  const pieces = blocks.slice(1).map(parsePieceBlock)
  if (pieces.length !== 57 || pieces.some(p => !p.title || !p.paras.length)) {
    throw new Error('空山灵雨 57 篇解析失败')
  }
  const titles = pieces.map(p => p.title)
  if (new Set(titles).size !== 57) throw new Error('空山灵雨篇名不唯一')

  const sizes = [12, 12, 11, 11, 11]
  const chapters = groupPiecesIntoJi(pieces, sizes, ['一', '二', '三', '四', '五'])
  return {
    chapters,
    meta: {
      zhTitle: '空山灵雨',
      excludedPieces: [],
      notes: `底本 sources/raw/shu-空山灵雨.txt，按 2 个以上连续空行切得 58 块，丢弃块 0 书名《空山灵雨》，实收 57 篇全收、无篇目剔除。57 篇按原顺序分 5 辑（12/12/11/11/11），各辑含篇名 h 块与 tocChildren（均唯一），sub 为本辑前 2 篇名。心有事副题（开卷底歌声）并入篇名 h；心有事等短句诗行按底本一空行一句保留为独立 p 段，长段落内硬折行拼接；清理了“[人]/[见]/[支]”多余方括号与“拉夫斯偏①”注码。注：底本末尾附有《民国一世》《礼俗与民生》《国粹与国学》等后作长文，字数高于 4–5 万的初步估计，均按底本 57 块全收。`,
      pieceCount: 57,
    },
  }
}

function parseLuohuasheng(sourcesRoot) {
  const filePath = path.join(sourcesRoot, 'shu-落花生.txt')
  if (!fs.existsSync(filePath)) return null
  const raw = fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, '').replace(/\r/g, '')
  const blocks = raw.split(/\n[ \t　]*\n[ \t　]*\n(?:[ \t　]*\n)*/).map(b => b.trim()).filter(Boolean)
  if (blocks.length < 2 || blocks[0].trim() !== '《落花生》') return null
  const pieces = blocks.slice(1).map(parsePieceBlock)
  const titles = pieces.map(p => p.title)
  const cleanOk = pieces.every(p => p.title && p.title.length <= 30 && p.paras.length > 0 &&
    !FORBIDDEN_RESIDUE_RE.test(p.paras.join('')) && !/\[[一-龥]{1,3}\]/.test(p.paras.join('')))
  if (!cleanOk || new Set(titles).size !== titles.length) return null

  // 70 篇分为 7 辑，每辑 10 篇；若篇数变化则均衡分组
  const n = pieces.length
  const groupCount = n === 70 ? 7 : 5
  const base = Math.floor(n / groupCount)
  const rem = n % groupCount
  const sizes = Array.from({ length: groupCount }, (_, i) => base + (i < rem ? 1 : 0))
  const cnNums = ['一', '二', '三', '四', '五', '六', '七', '八', '九']
  const chapters = groupPiecesIntoJi(pieces, sizes, cnNums.slice(0, groupCount))
  return {
    chapters,
    meta: {
      zhTitle: '落花生',
      excludedPieces: [],
      notes: `底本 sources/raw/shu-落花生.txt 存在且文本干净（未见网址、注码、圈码、PUA 或禁项残留），按 2 个以上连续空行切得 ${blocks.length} 块，去首块书名后实收 ${n} 篇，篇名均唯一，按顺序分 ${groupCount} 辑（每辑 ${sizes[0]} 篇左右）并配篇名 h 与 tocChildren。底本为许地山散文选集编排，前部含《笑》《香》等与《空山灵雨》重叠的篇目（文字版本略有差异），均按底本原序保留。`,
      pieceCount: n,
    },
  }
}

function buildAll(sourcesRoot) {
  const chaptersMap = {}
  const metaMap = {}
  for (const [slug, dir, zhTitle] of LUXUN_SPECS) {
    const { chapters, meta } = buildLuxunBook(sourcesRoot, slug, dir, zhTitle)
    chaptersMap[slug] = chapters
    metaMap[slug] = meta
  }
  const ey = parseEryue(sourcesRoot)
  chaptersMap.eryue = ey.chapters
  metaMap.eryue = ey.meta

  const ksly = parseKongshanlingyu(sourcesRoot)
  chaptersMap.kongshanlingyu = ksly.chapters
  metaMap.kongshanlingyu = ksly.meta

  const lhs = parseLuohuasheng(sourcesRoot)
  if (lhs) {
    chaptersMap.luohuasheng = lhs.chapters
    metaMap.luohuasheng = lhs.meta
  }
  return { chaptersMap, metaMap }
}

const allCache = new Map()
function ensureBuilt(sourcesRoot) {
  if (!allCache.has(sourcesRoot)) allCache.set(sourcesRoot, buildAll(sourcesRoot))
  return allCache.get(sourcesRoot)
}

export function parseZhModernExtra(sourcesRoot) {
  return ensureBuilt(sourcesRoot).chaptersMap
}

export function getZhModernExtraMeta(sourcesRoot) {
  return ensureBuilt(sourcesRoot).metaMap
}
