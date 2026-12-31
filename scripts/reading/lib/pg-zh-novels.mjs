import fs from 'node:fs'
import path from 'node:path'
import { t2s } from './sources.mjs'

const NUM_CLASS = '0-9０-９一二三四五六七八九十百千万零〇○两'
const CN_DIGIT = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 零: 0, 〇: 0, '○': 0 }
const UNIT = { 十: 10, 百: 100, 千: 1000 }

const toHalfAlnum = s => s.replace(/[０-９Ａ-Ｚａ-ｚ]/g, ch => String.fromCharCode(ch.charCodeAt(0) - 0xFEE0))
const digitVal = ch => (ch >= '0' && ch <= '9') ? Number(ch) : CN_DIGIT[ch]

// 支持十/百/千中文数字、逐位数字写法（如一○六、一七 -> 106/17）及半角全角数字混排。
export function pgCnNum(input) {
  const s = toHalfAlnum(String(input ?? '')).replace(/\s+/g, '')
  if (!s) return NaN
  if (/^\d+$/.test(s)) return Number(s)
  const arr = [...s]
  if (!/[十百千]/.test(s) && arr.every(c => digitVal(c) !== undefined)) {
    return Number(arr.map(c => digitVal(c)).join(''))
  }
  let total = 0, cur = 0, seen = false
  for (const ch of arr) {
    if (UNIT[ch]) {
      total += (cur || 1) * UNIT[ch]
      cur = 0
      seen = true
    } else {
      const dv = digitVal(ch)
      if (dv === undefined) return NaN
      if (dv > 0) { cur = dv; seen = true }
    }
  }
  return seen ? total + cur : NaN
}

export function numToCn(n) {
  const d = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九']
  if (n < 0 || !Number.isInteger(n)) return String(n)
  if (n < 10) return d[n]
  if (n < 20) return '十' + (n % 10 ? d[n % 10] : '')
  if (n < 100) return d[Math.floor(n / 10)] + '十' + (n % 10 ? d[n % 10] : '')
  const h = Math.floor(n / 100), r = n % 100
  return d[h] + '百' + (r === 0 ? '' : r < 10 ? '零' + d[r] : numToCn(r))
}

const huiRe = new RegExp(String.raw`^第\s*([${NUM_CLASS}]+)\s*回(?:[\s　]+|[:：])([\s\S]*)$`)
const huiOnlyRe = new RegExp(String.raw`^第\s*([${NUM_CLASS}]+)\s*回$`)
const juanOnlyRe = new RegExp(String.raw`^第\s*([${NUM_CLASS}]+)\s*卷$`)
const juanSubRe = new RegExp(String.raw`^第\s*([${NUM_CLASS}]+)\s*卷(?:[\s　]+(.*))?$`)

function makeHeaderParser(kind) {
  return t => {
    if (t.length > 90) return null
    if (kind === 'hui-yuanqi' && t.startsWith('缘起首回')) {
      return { special: true, num: 0, sub: t.slice(4).trim() }
    }
    if (kind === 'hui-xiezi' && /^楔子[\s　]+\S/.test(t)) {
      return { special: true, num: 0, sub: t.replace(/^楔子/, '').trim() }
    }
    if (kind === 'juan-exact') {
      const m = t.match(juanOnlyRe)
      if (!m) return null
      const num = pgCnNum(m[1])
      return Number.isFinite(num) ? { special: false, num, sub: '' } : null
    }
    if (kind === 'juan-sub') {
      const m = t.match(juanSubRe)
      if (!m) return null
      const num = pgCnNum(m[1])
      return Number.isFinite(num) ? { special: false, num, sub: (m[2] || '').trim() } : null
    }
    const m = t.match(huiRe)
    if (m) {
      const num = pgCnNum(m[1])
      return Number.isFinite(num) ? { special: false, num, sub: m[2].trim() } : null
    }
    const b = t.match(huiOnlyRe)
    if (b) {
      const num = pgCnNum(b[1])
      return Number.isFinite(num) ? { special: false, num, sub: '' } : null
    }
    return null
  }
}

function cleanSub(s) {
  return toHalfAlnum(String(s || ''))
    .replace(/[\uE000-\uF8FF]/g, '')
    .replace(/^[\s　:：]+/, '')
    .replace(/[\s　]+/g, ' ')
    .trim()
}

const isSepLine = half => /^[-‐‑‒–—―─━_=＝]{4,}$/u.test(half) || /^[-‐‑‒–—―─━_=＝]{4,}\s*本书完$/u.test(half)
function isJunkLine(raw) {
  const t = raw.trim()
  if (!t) return false
  const half = toHalfAlnum(t)
  if (isSepLine(half)) return true
  if (/produced\s+by|project\s+gutenberg|end\s+of\s+project/i.test(half)) return true
  if (/xiaoshuo/i.test(half)) return true
  if (/^https?:\/\//i.test(half) || /^www\./i.test(half)) return true
  if (/^(?:Language|Title|Author)\s*:/i.test(half)) return true
  return false
}

function stepOk(c, step) {
  return step === 'special' ? c.special : !c.special && c.num === step
}

function chapterChars(lines, startIdx, endIdx) {
  let n = 0
  for (let i = startIdx + 1; i < endIdx; i++) {
    if (isJunkLine(lines[i])) continue
    n += lines[i].replace(/\s+/g, '').length
  }
  return n
}

// 严格连续数值链匹配，并按正文章节体量择优排除目录或重名回目。
function selectHeaderChain(lines, spec) {
  const parse = makeHeaderParser(spec.kind)
  const cands = []
  lines.forEach((l, i) => {
    const t = l.trim()
    if (!t || t.length > 90) return
    const h = parse(t)
    if (!h) return
    if (h.special) {
      if (spec.hasSpecial) cands.push({ line: i, ...h })
      return
    }
    if (h.num >= 1 && h.num <= spec.maxNum) cands.push({ line: i, ...h })
  })
  const steps = spec.hasSpecial
    ? ['special', ...Array.from({ length: spec.maxNum }, (_, k) => k + 1)]
    : Array.from({ length: spec.maxNum }, (_, k) => k + 1)

  let best = null
  for (let s = 0; s < cands.length; s++) {
    if (!stepOk(cands[s], steps[0])) continue
    const seq = [cands[s]]
    for (let j = s + 1; j < cands.length && seq.length < steps.length; j++) {
      if (stepOk(cands[j], steps[seq.length])) seq.push(cands[j])
    }
    if (seq.length !== steps.length) continue
    const sizes = seq.map((c, k) => chapterChars(lines, c.line, k + 1 < seq.length ? seq[k + 1].line : lines.length))
    const minSz = Math.min(...sizes)
    const avgSz = sizes.reduce((a, b) => a + b, 0) / sizes.length
    const score = minSz * 10 + avgSz
    if (!best || score > best.score) best = { seq, minSz, score }
  }
  if (!best || best.minSz < (spec.minChapterChars || 800)) {
    throw new Error('未找到连续完整正文章回链 ' + spec.slug + ' minChars=' + (best ? best.minSz : 0))
  }
  return best.seq
}

function cleanBlockText(raw, spec) {
  let s = toHalfAlnum(raw)
  s = s.replace(/[\uE000-\uF8FF]/g, '')
  if (spec.stripInlineZhu) s = s.replace(/（注：[^（）]*）/g, '').replace(/\(注:[^()]*\)/g, '')
  // 西游记末处「勾当?何为稀罕」系句内半角问号而非缺字，规范为全角问号；其余 ? 均为缺字
  s = s.replace(/勾当\?何为/g, '勾当？何为')
  s = s.replace(/囗/g, '□').replace(/\?/g, '□')
  return s.replace(/[\n\r]+/g, '').trim()
}

function buildBlocks(sliceLines, spec) {
  const parse = makeHeaderParser(spec.kind)
  const lines = []
  for (const raw of sliceLines) {
    const t = raw.trim()
    if (isJunkLine(raw)) continue
    if (t && spec.dropEmbeddedHeaders && parse(t)) continue
    if (t && t === spec.zhTitle) continue
    lines.push(raw)
  }

  // 先按空行（含全角空格空行）分段，再对无底空行分隔的底本按缩进或折行宽度细分。
  const groups = []
  let cur = []
  for (const l of lines) {
    if (!l.trim()) {
      if (cur.length) { groups.push(cur); cur = [] }
    } else cur.push(l)
  }
  if (cur.length) groups.push(cur)

  const blocks = []
  for (const g of groups) {
    let buf = []
    const flush = () => {
      if (!buf.length) return
      const x = cleanBlockText(buf.join(''), spec)
      buf = []
      if (x) blocks.push({ t: 'p', x })
    }
    for (const raw of g) {
      const t = raw.trim()
      if (!t) continue
      if (buf.length) {
        const prev = buf[buf.length - 1]
        if (spec.blockMode === 'width36') {
          if (prev.length > 36 || (prev.length < 36 && (prev.length < 30 || /[。！？!?…」』”）)]$/.test(prev)))) flush()
        } else if (spec.blockMode === 'width38') {
          if (prev.length > 38 || prev.length < 31 || (prev.length < 38 && /[。！？!?…]$/.test(prev))) flush()
        } else if (spec.blockMode === 'indent' && /^[ \t　]/.test(raw)) {
          flush()
        }
      }
      buf.push(t)
    }
    flush()
  }
  return blocks
}

export const PG_ZH_BOOK_INFO = [
  { slug: 'suitang-yanyi', id: 23835, zhTitle: '隋唐演义', kind: 'hui', hasSpecial: false, maxNum: 100, blockMode: null, dropEmbeddedHeaders: true, titleUnit: '回',
    notes: '底本一百回本，正文第一回至第一百回连续完整（100回，严格连续数值1至100，剔除越界回目候选）；底本囗缺字90处已转为□，无半角问号缺字。' },
  { slug: 'ernu-yingxiongzhuan', id: 25327, zhTitle: '儿女英雄传', kind: 'hui-yuanqi', hasSpecial: true, maxNum: 40, blockMode: 'width36', dropEmbeddedHeaders: true, titleUnit: '回',
    notes: '底本含缘起首回与第一回至第四十回，共41章连续完整；首章title为缘起首回。正文半角问号缺字4处经上下文核对均为缺字，已替换为□。' },
  { slug: 'laocan-youji', id: 25124, zhTitle: '老残游记', kind: 'hui', hasSpecial: false, maxNum: 20, blockMode: null, dropEmbeddedHeaders: true, titleUnit: '回',
    notes: '底本正集第一回至第二十回，连续20回（续集未含）；原囗81处与半角问号缺字2处均已转为□（共83处□），另剔除PUA私有区字符1个。' },
  { slug: 'niehaihua', id: 25128, zhTitle: '孽海花', kind: 'hui', hasSpecial: false, maxNum: 35, blockMode: 'indent', dropEmbeddedHeaders: true, titleUnit: '回',
    notes: '初刊三十五回本（第一回至第三十五回严格连续35回）；半角问号缺字68处（含连续双缺按1:1逐字对应）均已转为□，连同底本原有10处□，正文共78处□标缺。' },
  { slug: 'guai-xianzhuang', id: 24099, zhTitle: '二十年目睹之怪现状', kind: 'hui', hasSpecial: false, maxNum: 108, blockMode: 'indent', dropEmbeddedHeaders: true, titleUnit: '回',
    notes: '底本一百零八回本，第一回至第一百零八回连续完整108回（回号含逐位数字写法如第一○六回，已解析数值并统一规范title汉字数字）；第一回回目后“楔子”字样置于sub。底本原有□2处照录，无问号或囗缺字。' },
  { slug: 'zibuyu', id: 25245, zhTitle: '子不语', kind: 'juan-exact', hasSpecial: false, maxNum: 24, blockMode: 'indent', dropEmbeddedHeaders: true, titleUnit: '卷', subFromFirstStory: true,
    notes: '正集二十四卷（续集未收）：第一卷至第二十四卷严格连续24卷，每卷含若干故事条目；卷前自序与分隔横线未并入，sub取该卷首则故事短篇名。无问号或囗缺字。' },
  { slug: 'soushenji', id: 25362, zhTitle: '搜神记', kind: 'juan-exact', hasSpecial: false, maxNum: 20, blockMode: 'width38', dropEmbeddedHeaders: true, titleUnit: '卷', stripInlineZhu: true,
    notes: '底本二十卷本，第一卷至第二十卷严格连续20卷，每卷包含若干故事条目（条末古书出处括号属底本原有辑校内容照录）。已找到并删除唯一一处条内括号注文（注：中平当为中元……，系年号考订注），无独立注释段或注码残留；卷前自序未并入，无问号或囗缺字。' },
  { slug: 'yuewei', id: 23817, zhTitle: '阅微草堂笔记', kind: 'juan-sub', hasSpecial: false, maxNum: 24, blockMode: 'indent', dropEmbeddedHeaders: true, titleUnit: '卷',
    notes: '底本二十四卷（滦阳消夏录、如是我闻、槐西杂志、姑妄听之、滦阳续录五集），第一卷至第二十四卷严格连续24卷；title为规范卷号，sub为卷号后的子集名（如滦阳消夏录一）。卷前诸序未混入，无问号或囗缺字；第九卷照录底本行内小注1处（原注：客问镇肉事…出《梦溪笔谈》）。' },
  { slug: 'shuihuzhuan', id: 23863, zhTitle: '水浒传', kind: 'hui-xiezi', hasSpecial: true, maxNum: 70, blockMode: 'indent', dropEmbeddedHeaders: true, titleUnit: '回',
    notes: '七十回本（金圣叹评点本系统的正文，不含评语；楔子加第一回至第七十回共71章连续，70回为卢俊义惊恶梦结局）。抽查第1回、第10回及全书括号文本：第1、10回括号均为0处，全书仅5处普通叙事小括号（如交代地名或前情复述），无（妙）类金圣叹短评夹注；底本原有PUA私有区排版字符12个已按规则剔除（位于折行处，剔除后文句连贯），无问号或囗缺字。' },
  { slug: 'sanguo-yanyi', id: 23950, zhTitle: '三国演义', kind: 'hui', hasSpecial: false, maxNum: 120, blockMode: 'indent', dropEmbeddedHeaders: true, titleUnit: '回',
    notes: '底本一百二十回本，正文第一回至第一百二十回严格连续120回（源文含逐位数字回号如第一二○回，已解析数值并规范title），冒号后回目对句置sub。无问号或囗缺字；8个混于字间的PUA排版空格类私有区字符已剔除，文句连贯。' },
  { slug: 'xiyouji', id: 23962, zhTitle: '西游记', kind: 'hui', hasSpecial: false, maxNum: 100, blockMode: 'indent', dropEmbeddedHeaders: true, titleUnit: '回',
    notes: '底本一百回本，第一回至第一百回严格连续100回（原书混用第一〇回、第一七回、第一〇〇回等逐位数字回号，已统一规范title为第一回至第一百回），对句置sub。正文72处半角问号已逐一核查上下文（前后12字以上）：71处为古籍缺字（如木筏、崔珏、𫖯首等），均1:1替换为□（共71处□）；另1处在「勾当?何为稀罕」中系句内半角问号而非缺字或英文夹注，已规范为全角「？」。全文无英文句内问号或成段乱码，无囗或PUA残留。' },
]

const lineCache = new Map()
function getBodyLines(sourcesRoot, id) {
  const key = path.resolve(sourcesRoot) + '::' + id
  if (lineCache.has(key)) return lineCache.get(key)
  const raw = fs.readFileSync(path.join(sourcesRoot, 'pg-' + id + '.txt'), 'utf8')
    .replace(/^\uFEFF/, '').replace(/\r/g, '')
  const sm = raw.match(/\*\*\*\s*START OF[^\n]*\*\*\*/i)
  const em = raw.match(/\*\*\*\s*END\s+OF[^\n]*\*\*\*/i)
  const start = sm ? sm.index + sm[0].length : 0
  const end = em ? em.index : raw.length
  const lines = t2s(raw.slice(start, end)).split('\n')
  lineCache.set(key, lines)
  return lines
}

const bookCache = new Map()
function parseOneBook(sourcesRoot, spec) {
  const cacheKey = path.resolve(sourcesRoot) + '::' + spec.slug
  if (bookCache.has(cacheKey)) return bookCache.get(cacheKey)
  const lines = getBodyLines(sourcesRoot, spec.id)
  const seq = selectHeaderChain(lines, spec)
  const chapters = seq.map((h, idx) => {
    const end = idx + 1 < seq.length ? seq[idx + 1].line : lines.length
    const blocks = buildBlocks(lines.slice(h.line + 1, end), spec)
    const title = spec.hasSpecial && idx === 0
      ? (spec.kind === 'hui-xiezi' ? '楔子' : '缘起首回')
      : ('第' + numToCn(h.num) + spec.titleUnit)
    let sub = ''
    if (spec.subFromFirstStory) {
      if (blocks.length) {
        const cand = cleanSub(blocks[0].x)
        if (cand && cand.length <= 20 && !/[。！？；]/.test(cand)) sub = cand
      }
    } else if (spec.kind !== 'juan-exact') {
      sub = cleanSub(h.sub)
    }
    return { title, sub, blocks }
  })
  bookCache.set(cacheKey, chapters)
  return chapters
}

const rootCache = new Map()
export function parsePgZhNovels(sourcesRoot) {
  const key = path.resolve(sourcesRoot)
  if (rootCache.has(key)) return rootCache.get(key)
  const out = {}
  for (const spec of PG_ZH_BOOK_INFO) out[spec.slug] = parseOneBook(sourcesRoot, spec)
  rootCache.set(key, out)
  return out
}

export const parseSuitangYanyi = s => parseOneBook(s, PG_ZH_BOOK_INFO[0])
export const parseErnuYingxiongzhuan = s => parseOneBook(s, PG_ZH_BOOK_INFO[1])
export const parseLaocanYouji = s => parseOneBook(s, PG_ZH_BOOK_INFO[2])
export const parseNiehaihua = s => parseOneBook(s, PG_ZH_BOOK_INFO[3])
export const parseGuaiXianzhuang = s => parseOneBook(s, PG_ZH_BOOK_INFO[4])
export const parseZibuyu = s => parseOneBook(s, PG_ZH_BOOK_INFO[5])
export const parseSoushenji = s => parseOneBook(s, PG_ZH_BOOK_INFO[6])
export const parseYuewei = s => parseOneBook(s, PG_ZH_BOOK_INFO[7])
export const parseShuihuzhuan = s => parseOneBook(s, PG_ZH_BOOK_INFO[8])
export const parseSanguoYanyi = s => parseOneBook(s, PG_ZH_BOOK_INFO[9])
export const parseXiyouji = s => parseOneBook(s, PG_ZH_BOOK_INFO[10])
