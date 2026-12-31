import fs from 'node:fs'
import path from 'node:path'

// Project Gutenberg English public-domain classics.
// All texts stay in English (no t2s conversion). Source files are cached per absolute path.

export const PG_EN_BOOKS_META = {
  'sherlock-adventures': {
    pgId: 1661, title: 'The Adventures of Sherlock Holmes', subtitleZh: '福尔摩斯冒险史',
    author: 'Arthur Conan Doyle', translator: '', yearLabel: '1892',
    notes: 'Project Gutenberg #1661; Arthur Conan Doyle, original English text (1892); 12 stories with title page, contents and duplicate half-title numerals removed.',
  },
  walden: {
    pgId: 205, title: 'Walden', subtitleZh: '瓦尔登湖',
    author: 'Henry David Thoreau', translator: '', yearLabel: '1854',
    notes: 'Project Gutenberg #205; Henry David Thoreau, original English text (Walden first published 1854), no translator; includes On the Duty of Civil Disobedience as an appended 19th chapter.',
  },
  'jekyll-and-hyde': {
    pgId: 43, title: 'The Strange Case of Dr. Jekyll and Mr. Hyde', subtitleZh: '化身博士',
    author: 'Robert Louis Stevenson', translator: '', yearLabel: '1886',
    notes: 'Project Gutenberg #43; Robert Louis Stevenson, original English text (1886); 10 chapters with contents page removed.',
  },
  'emerson-essays-1': {
    pgId: 2944, title: 'Essays, First Series', subtitleZh: '爱默生散文集第一辑',
    author: 'Ralph Waldo Emerson', translator: '', yearLabel: '1841',
    notes: 'Project Gutenberg #2944; Ralph Waldo Emerson, original English text (1841); 12 essays with half-title epigraphs preserved as verse/quotes, duplicate headings, inline footnote and Next Volume links removed.',
  },
  meditations: {
    pgId: 2680, title: 'Meditations', subtitleZh: '沉思录',
    author: 'Marcus Aurelius', translator: 'George Long', yearLabel: '1862',
    notes: 'Project Gutenberg #2680; Marcus Aurelius, translated by George Long (English translation published 1862); 12 books only, excluding modern-style editor introduction, appendix, notes and glossary.',
  },
  'chekhov-stories': {
    pgId: 1732, title: 'The Schoolmistress, and Other Stories', subtitleZh: '契诃夫短篇小说选',
    author: 'Anton Chekhov', translator: 'Constance Garnett', yearLabel: '1919',
    notes: 'Project Gutenberg #1732; Anton Chekhov, translated by Constance Garnett (Tales of Chekhov vol. 9, public-domain edition c. 1919, within 1917-1923 US printings); 21 stories with contents removed.',
  },
  'grimm-fairy-tales': {
    pgId: 2591, title: 'Grimms’ Fairy Tales', subtitleZh: '格林童话',
    author: 'Jacob Grimm and Wilhelm Grimm', translator: 'Edgar Taylor and Marian Edwardes', yearLabel: '1823',
    notes: 'Project Gutenberg #2591; Jacob and Wilhelm Grimm, English translation by Edgar Taylor and Marian Edwardes (Taylor’s first English translation 1823, public domain); 62 tales with preparer’s note, contents and closing biographical blurb removed.',
  },
  'importance-of-being-earnest': {
    pgId: 844, title: 'The Importance of Being Earnest', subtitleZh: '不可儿戏',
    author: 'Oscar Wilde', translator: '', yearLabel: '1895',
    notes: 'Project Gutenberg #844; Oscar Wilde, original English play text (1895); 3-act edition split by act with persons/scenes front matter and italic markers removed.',
  },
  'lady-windermeres-fan': {
    pgId: 790, title: 'Lady Windermere’s Fan', subtitleZh: '温德米尔夫人的扇子',
    author: 'Oscar Wilde', translator: '', yearLabel: '1892',
    notes: 'Project Gutenberg #790; Oscar Wilde, original English play text (first performed 1892); 4 acts with edition history, dedication, cast lists and italic markers removed.',
  },
  'an-ideal-husband': {
    pgId: 885, title: 'An Ideal Husband', subtitleZh: '理想丈夫',
    author: 'Oscar Wilde', translator: '', yearLabel: '1895',
    notes: 'Project Gutenberg #885; Oscar Wilde, original English play text (first performed 1895); 4 acts with front matter, printer’s imprint and italic markers removed.',
  },
  'a-woman-of-no-importance': {
    pgId: 854, title: 'A Woman of No Importance', subtitleZh: '无足轻重的女人',
    author: 'Oscar Wilde', translator: '', yearLabel: '1893',
    notes: 'Project Gutenberg #854; Oscar Wilde, original English play text (first performed 1893); 4 acts with front matter, curtain tags and italic markers removed.',
  },
  'the-time-machine': {
    pgId: 35, title: 'The Time Machine', subtitleZh: '时间机器',
    author: 'H. G. Wells', translator: '', yearLabel: '1895',
    notes: 'Project Gutenberg #35; H. G. Wells, original English text (1895); 16 numbered chapters plus Epilogue with contents page removed.',
  },
  'the-war-of-the-worlds': {
    pgId: 36, title: 'The War of the Worlds', subtitleZh: '世界大战',
    author: 'H. G. Wells', translator: '', yearLabel: '1898',
    notes: 'Project Gutenberg #36; H. G. Wells, original English text (1898); organized into 2 book chapters containing all 27 sub-chapters (Book One 17, Book Two 10 including The Epilogue) with sub-navigation.',
  },
  'tom-sawyer': {
    pgId: 74, title: 'The Adventures of Tom Sawyer', subtitleZh: '汤姆·索亚历险记',
    author: 'Mark Twain', translator: '', yearLabel: '1876',
    notes: 'Project Gutenberg #74; Mark Twain, original English text (1876); 35 chapters with the short Conclusion appended inside Chapter XXXV, contents page removed.',
  },
  'huckleberry-finn': {
    pgId: 76, title: 'Adventures of Huckleberry Finn', subtitleZh: '哈克贝利·费恩历险记',
    author: 'Mark Twain', translator: '', yearLabel: '1884',
    notes: 'Project Gutenberg #76; Mark Twain, original English text (first published 1884); 43 chapters including Chapter the Last, contents and Explanatory note skipped by starting at Chapter I.',
  },
  frankenstein: {
    pgId: 84, title: 'Frankenstein', subtitleZh: '弗兰肯斯坦',
    author: 'Mary Shelley', translator: '', yearLabel: '1818',
    notes: 'Project Gutenberg #84; Mary Shelley, original English 1818-edition text (1818); Walton’s four opening letters grouped into the first chapter with sub-headings followed by Chapters I-XXIV, contents removed.',
  },
  'a-tale-of-two-cities': {
    pgId: 98, title: 'A Tale of Two Cities', subtitleZh: '双城记',
    author: 'Charles Dickens', translator: '', yearLabel: '1859',
    notes: 'Project Gutenberg #98; Charles Dickens, original English text (1859); all 45 chapters across the three books as individual chapters with chapter titles in sub, contents removed.',
  },
  persuasion: {
    pgId: 105, title: 'Persuasion', subtitleZh: '劝导',
    author: 'Jane Austen', translator: '', yearLabel: '1818',
    notes: 'Project Gutenberg #105; Jane Austen, original English text (1818); 24 chapters with contents and Finis end-tag removed.',
  },
  emma: {
    pgId: 158, title: 'Emma', subtitleZh: '爱玛',
    author: 'Jane Austen', translator: '', yearLabel: '1815',
    notes: 'Project Gutenberg #158; Jane Austen, original English text (1815); grouped by the original 3 volumes (18, 18 and 19 chapters) with sub-chapter headings and sub-navigation.',
  },
  'sense-and-sensibility': {
    pgId: 161, title: 'Sense and Sensibility', subtitleZh: '理智与情感',
    author: 'Jane Austen', translator: '', yearLabel: '1811',
    notes: 'Project Gutenberg #161; Jane Austen, original English text (1811); 50 continuously numbered chapters with contents and The End tag removed.',
  },
  'the-secret-garden': {
    pgId: 113, title: 'The Secret Garden', subtitleZh: '秘密花园',
    author: 'Frances Hodgson Burnett', translator: '', yearLabel: '1911',
    notes: 'Project Gutenberg #113; Frances Hodgson Burnett, original English text (1911); 27 chapters with Title Case titles in sub, front-matter author list/contents and The End tag removed.',
  },
  'treasure-island': {
    pgId: 120, title: 'Treasure Island', subtitleZh: '金银岛',
    author: 'Robert Louis Stevenson', translator: '', yearLabel: '1883',
    notes: 'Project Gutenberg #120; Robert Louis Stevenson, original English text (1883); 6 part chapters containing all 34 sub-chapters with sub-navigation; dedication, poem and contents removed.',
  },
  'the-call-of-the-wild': {
    pgId: 215, title: 'The Call of the Wild', subtitleZh: '野性的呼唤',
    author: 'Jack London', translator: '', yearLabel: '1903',
    notes: 'Project Gutenberg #215; Jack London, original English text (1903); 7 chapters with chapter titles in sub and contents removed.',
  },
  'white-fang': {
    pgId: 910, title: 'White Fang', subtitleZh: '白牙',
    author: 'Jack London', translator: '', yearLabel: '1906',
    notes: 'Project Gutenberg #910; Jack London, original English text (1906); 5 part chapters containing all 25 sub-chapters with sub-navigation and contents removed.',
  },
  'a-study-in-scarlet': {
    pgId: 244, title: 'A Study in Scarlet', subtitleZh: '血字的研究',
    author: 'Arthur Conan Doyle', translator: '', yearLabel: '1887',
    notes: 'Project Gutenberg #244; Arthur Conan Doyle, original English text (1887); 2 part chapters with all 14 sub-chapters (7 per part) under sub-headings, contents and title half-pages removed.',
  },
  'hound-of-the-baskervilles': {
    pgId: 2852, title: 'The Hound of the Baskervilles', subtitleZh: '巴斯克维尔的猎犬',
    author: 'Arthur Conan Doyle', translator: '', yearLabel: '1902',
    notes: 'Project Gutenberg #2852; Arthur Conan Doyle, original English text (1902); 15 chapters with chapter titles in sub, dedication and contents removed.',
  },
  dracula: {
    pgId: 345, title: 'Dracula', subtitleZh: '德古拉',
    author: 'Bram Stoker', translator: '', yearLabel: '1897',
    notes: 'Project Gutenberg #345; Bram Stoker, original English text (1897); 27 chapters with journal/letter subtitles in sub, front matter and trailing publisher advertisement pages cut at The End.',
  },
  'silas-marner': {
    pgId: 550, title: 'Silas Marner', subtitleZh: '织工马南传',
    author: 'George Eliot', translator: '', yearLabel: '1861',
    notes: 'Project Gutenberg #550; George Eliot, original English text (1861); 21 continuously numbered chapters plus the Conclusion as chapter 22, epigraph/dedication and part headers removed.',
  },
  utilitarianism: {
    pgId: 11224, title: 'Utilitarianism', subtitleZh: '功利主义',
    author: 'John Stuart Mill', translator: '', yearLabel: '1863',
    notes: 'Project Gutenberg #11224; John Stuart Mill, original English essay (book form 1863, PG base seventh edition 1879); 5 chapters with lettered end-of-chapter footnotes and inline note markers removed.',
  },
  'on-liberty': {
    pgId: 34901, title: 'On Liberty', subtitleZh: '论自由',
    author: 'John Stuart Mill', translator: '', yearLabel: '1859',
    notes: 'Project Gutenberg #34901; John Stuart Mill, original English text (1859); 5 chapters only, skipping W. L. Courtney’s editor introduction, contents and numbered footnote sections (inline note numbers removed).',
  },
  'the-republic': {
    pgId: 1497, title: 'The Republic', subtitleZh: '理想国',
    author: 'Plato', translator: 'Benjamin Jowett', yearLabel: '1871',
    notes: 'Project Gutenberg #1497; Plato, translated by Benjamin Jowett (public-domain English translation first published 1871); Books I-X only, excluding Jowett’s lengthy Introduction and Analysis and persons-of-dialogue front list.',
  },
  'crime-and-punishment': {
    pgId: 2554, title: 'Crime and Punishment', subtitleZh: '罪与罚',
    author: 'Fyodor Dostoevsky', translator: 'Constance Garnett', yearLabel: '1914',
    notes: 'Project Gutenberg #2554; Fyodor Dostoevsky, translated by Constance Garnett (English translation first published 1914); 6 parts plus Epilogue as 7 chapters with chapter sub-headings, translator’s preface and contents removed.',
  },
  'anna-karenina': {
    pgId: 1399, title: 'Anna Karenina', subtitleZh: '安娜·卡列尼娜',
    author: 'Leo Tolstoy', translator: 'Constance Garnett', yearLabel: '1901',
    notes: 'Project Gutenberg #1399; Leo Tolstoy, translated by Constance Garnett (English translation first published 1901); 8 part chapters with all 239 chapters as sub-headings (each part <= 35 headings) and contents removed.',
  },
  'around-the-world-in-80-days': {
    pgId: 103, title: 'Around the World in Eighty Days', subtitleZh: '八十天环游地球',
    author: 'Jules Verne', translator: 'George M. Towle', yearLabel: '1873',
    notes: 'Project Gutenberg #103; Jules Verne, translated by George M. Towle (public-domain first English translation published 1873); 37 chapters with chapter subtitles in sub and contents removed.',
  },
}

const ROMAN_NUM = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 }
function romanToInt(r) {
  let total = 0
  const s = r.toUpperCase()
  for (let i = 0; i < s.length; i++) {
    const cur = ROMAN_NUM[s[i]]
    if (!cur) return NaN
    const next = ROMAN_NUM[s[i + 1]]
    total += next && cur < next ? -cur : cur
  }
  return total
}

function intToRoman(n) {
  const map = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]
  let out = '', v = n
  for (const [val, sym] of map) while (v >= val) { out += sym; v -= val }
  return out
}

const fileCache = new Map()
function loadPgLines(sourcesRoot, id) {
  const file = path.join(sourcesRoot, `pg-${id}.txt`)
  if (fileCache.has(file)) return fileCache.get(file)
  const raw = fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, '').replace(/\r/g, '')
  const s = raw.match(/\*\*\*\s*START OF[^\n]*\*\*\*/i)
  const e = raw.match(/\*\*\*\s*END OF[^\n]*\*\*\*/i)
  const body = s ? raw.slice(s.index + s[0].length, e && e.index > s.index ? e.index : undefined) : raw
  const lines = body.split('\n')
  fileCache.set(file, lines)
  return lines
}

// ---------- Text helpers ----------

function cleanInline(s, opts = {}) {
  let t = String(s)
    .replace(/[\uE000-\uF8FF]/g, '')
    .replace(/_/g, '')
    .replace(/\s*-{2,}\s*/g, '—')
  if (opts.stripFootnoteNums !== false) t = t.replace(/\s*\[\d{1,3}\]/g, '')
  if (opts.stripLetterNotes) t = t.replace(/\s*\[[A-D]\]/g, '')
  t = t.replace(/\[\*\]/g, '').replace(/\*{1,2}(?=\s|$)/g, '')
  if (opts.stripAllBracketNums === false) { /* keep numeric brackets when explicitly requested */ }
  return t
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/[ \t]+/g, ' ')
    .trim()
}

const SMALL_WORDS = new Set(['a', 'an', 'the', 'and', 'or', 'nor', 'but', 'of', 'to', 'in', 'on', 'at', 'by', 'for', 'with', 'from', 'as'])

function capWord(w) {
  return w.replace(/^([^A-Za-z0-9]*)([A-Za-z])/, (_, pre, ch) => pre + ch.toUpperCase())
}

function toTitleCase(input) {
  let s = cleanInline(input, { stripFootnoteNums: false }).trim()
  const origTokens = s.split(' ')
  const lower = s.toLowerCase()
  const tokens = lower.split(' ')
  let out = tokens.map((tok, i) => {
    const orig = origTokens[i] || ''
    if (/^([A-Z]\.){2,}$/.test(orig)) return orig
    // preserve bracket-enclosed alt titles cleanly handled by caller
    const pieces = tok.split(/([-—])/)
    const res = pieces.map((piece, pi) => {
      if (piece === '-' || piece === '—') return piece
      if (!piece) return ''
      const isFirst = i === 0 && pi === 0
      const isLast = i === tokens.length - 1 && pi === pieces.length - 1
      if (!isFirst && !isLast && SMALL_WORDS.has(piece)) return piece
      return capWord(piece)
    }).join('')
    return res
  }).join(' ')
  // strip a trailing full stop except after standard abbreviations
  const lowLast = out.toLowerCase()
  if (out.endsWith('.') && !/(mr|mrs|dr|st|m\.d|d\.d|j\.p|etc)\.$/i.test(lowLast)) out = out.slice(0, -1)
  return out.trim()
}

function isAllCapsTitleLine(t) {
  return t.length >= 2 && t.length <= 110 && t === t.toUpperCase() && /[A-Z]{2}/.test(t)
}

const isPublisherLine = p => /PRINTED BY|CHANCERY LANE|Tavistock Street|CANDLESTICK|CURRIE STREET|SPOTTISWOODE|WATERLOW/i.test(p)
  || (/COVENT GARDEN|LIMITED/i.test(p) && p === p.toUpperCase())

function joinWrappedLines(trimmedLines) {
  let out = ''
  for (const l of trimmedLines) {
    if (!out) { out = l; continue }
    if (out.endsWith('-')) out += l
    else out += ' ' + l
  }
  return out
}

// General prose block builder. Skips [Illustration...] blocks/lines, rules, running front/back tags and publisher imprints.
function proseBlocks(rawLines, opts = {}) {
  const kept = []
  let inIll = false
  for (const raw of rawLines) {
    const t = raw.trim()
    if (inIll) { if (t.includes(']')) inIll = false; continue }
    if (/^\[Illustration/i.test(t)) { if (!t.includes(']')) inIll = true; continue }
    if (/^(\s*\*\s*){3,}$/.test(raw) || /^\s*-{4,}\s*$/.test(raw) || /^\s*={4,}\s*$/.test(raw)) continue
    if (opts.skipLine && opts.skipLine(t, raw)) continue
    kept.push(raw)
  }
  const chunks = []
  let cur = []
  for (const raw of kept) {
    if (!raw.trim()) { if (cur.length) { chunks.push(cur); cur = [] } }
    else cur.push(raw)
  }
  if (cur.length) chunks.push(cur)

  const blocks = []
  for (const c of chunks) {
    const trimmed = c.map(l => l.trim()).filter(Boolean)
    if (!trimmed.length) continue
    const rawJoined = joinWrappedLines(trimmed)
    if (rawJoined.startsWith('*') || rawJoined.startsWith('[*')) continue
    // Whole-paragraph cleanup checks before inline cleanup
    if (/^THE END[.!]?$/i.test(rawJoined) || /^THE END[.!]\s+YOURS TRULY/i.test(rawJoined)) continue
    if (/^finis\.?$/i.test(rawJoined)) continue
    if (/^Next Volume$/i.test(rawJoined)) continue
    if (opts.dropNoteDefs && /^\[\d{1,3}\]\s/.test(rawJoined)) continue
    const x = cleanInline(rawJoined, opts)
    if (!x) continue
    if (/^\[Illustration/i.test(x)) continue
    if (isPublisherLine(x) && x.length < 140) continue
    if (opts.skipBlock && opts.skipBlock(x)) continue
    let t = 'p'
    const firstRaw = trimmed[0]
    if (firstRaw.startsWith('_') && firstRaw.endsWith('_') && firstRaw.length > 2) t = 'q'
    if (opts.typeForBlock) t = opts.typeForBlock(x, c, t)
    blocks.push({ t, x })
  }
  return blocks
}


function makeChapter(title, sub, blocks, tocChildren) {
  const ch = { title, sub: sub || '', blocks }
  if (tocChildren && tocChildren.length) ch.tocChildren = tocChildren
  return ch
}

// Locate exact trimmed-line matches in order after a starting line index.
function sequentialExact(L, titles, startAfter, label) {
  const idxs = []
  let pos = startAfter
  for (const t of titles) {
    let found = -1
    for (let i = pos + 1; i < L.length; i++) {
      if (L[i].trim() === t) { found = i; break }
    }
    if (found < 0) throw new Error(`${label || 'book'}: heading not found after ${pos}: ${t}`)
    idxs.push(found)
    pos = found
  }
  return idxs
}

function findAllExact(L, pred, from = 0) {
  const out = []
  for (let i = from; i < L.length; i++) {
    const t = L[i].trim()
    if (typeof pred === 'string' ? t === pred : pred.test(t)) out.push(i)
  }
  return out
}

function nextNonEmpty(L, i, end = L.length) {
  for (let j = i + 1; j < end; j++) if (L[j].trim()) return j
  return -1
}

// ---------- A group ----------

function buildSherlock(load) {
  const L = load(1661)
  const toc = []
  for (let i = 10; i < 28; i++) {
    const m = L[i].trim().match(/^([IVX]+)\.\s+(.+)$/)
    if (m) toc.push({ rom: m[1], title: `${m[1]}. ${m[2].trim()}` })
  }
  if (toc.length !== 12) throw new Error('sherlock TOC count ' + toc.length)
  const heads = []
  L.forEach((l, i) => {
    const t = l.trim()
    if (i > 24 && /^[IVX]+\.\s+[A-Z][A-Z’' -]+$/.test(t) && t === t.toUpperCase()) heads.push(i)
  })
  if (heads.length !== 12) throw new Error('sherlock body heads ' + heads.length)
  return toc.map((t, k) => {
    const a = heads[k] + 1
    const b = k + 1 < 12 ? heads[k + 1] : L.length
    const blocks = proseBlocks(L.slice(a, b), {
      skipLine: s => /^[IVX]{1,5}\.?$/.test(s),
    })
    // Drop bare Roman page/chapter numeral only if it appears right at the start before prose
    while (blocks.length && blocks[0].t === 'p' && /^[IVXLCDM]+\.?$/.test(blocks[0].x)) blocks.shift()
    return makeChapter(t.title, '', blocks)
  })
}

function buildWalden(load) {
  const L = load(205)
  const names = [
    'Economy', 'Where I Lived, and What I Lived For', 'Reading', 'Sounds', 'Solitude', 'Visitors',
    'The Bean-Field', 'The Village', 'The Ponds', 'Baker Farm', 'Higher Laws', 'Brute Neighbors',
    'House-Warming', 'Former Inhabitants and Winter Visitors', 'Winter Animals', 'The Pond in Winter',
    'Spring', 'Conclusion',
  ]
  const starts = sequentialExact(L, names, 45, 'walden')
  const cdIdx = L.findIndex((l, i) => i > starts[17] && l.trim() === 'ON THE DUTY OF CIVIL DISOBEDIENCE')
  if (cdIdx < 0) throw new Error('walden civil disobedience heading missing')
  const allStarts = [...starts, cdIdx]
  const allEnds = [...starts.slice(1), cdIdx, L.length]

  const chapters = allStarts.map((sIdx, k) => {
    const slice = L.slice(sIdx + 1, allEnds[k])
    if (k !== 0) {
      return makeChapter(names[k] || 'On the Duty of Civil Disobedience', '', proseBlocks(slice, { skipLine: s => /^THE END\.?$/i.test(s) }))
    }
    // Chapter 1 Economy: include Thoreau's motto epigraph and keep Complemental Verses poem lines intact
    const mottoIdx = L.findIndex((l, i) => i < 50 && l.trim().startsWith('_"I do not propose'))
    const headQ = mottoIdx >= 0 ? [{ t: 'q', x: cleanInline(L.slice(mottoIdx, mottoIdx + 3).join(' ')) }] : []
    // Build blocks with verse handling for Complemental Verses
    const cvIdx = slice.findIndex(l => l.trim() === 'COMPLEMENTAL VERSES')
    const preBlocks = proseBlocks(cvIdx >= 0 ? slice.slice(0, cvIdx) : slice)
    const postBlocks = []
    let tocChildren
    if (cvIdx >= 0) {
      postBlocks.push({ t: 'h', x: 'Complemental Verses' })
      tocChildren = ['Complemental Verses']
      // Remaining blocks after COMPLEMENTAL VERSES: title line, verse paragraph(s), T. CAREW attribution
      const rest = slice.slice(cvIdx + 1)
      const chunks = []
      let cur = []
      for (const raw of rest) {
        if (!raw.trim()) { if (cur.length) { chunks.push(cur); cur = [] } } else cur.push(raw)
      }
      if (cur.length) chunks.push(cur)
      chunks.forEach((c, ci) => {
        const tr = c.map(l => l.trim()).filter(Boolean)
        if (!tr.length) return
        const joined = cleanInline(joinWrappedLines(tr))
        if (!joined) return
        const rawLines = c.filter(l => l.trim())
        if (rawLines.every(l => /^ {10,}/.test(l))) {
          postBlocks.push({ t: 'q', x: joined })
        } else if (rawLines.length >= 4 && rawLines.every(l => /^ {4,}/.test(l))) {
          const verseLines = rawLines.filter(l => !/^ {10,}/.test(l)).map(l => cleanInline(l))
          const attrLines = rawLines.filter(l => /^ {10,}/.test(l))
          if (verseLines.length) postBlocks.push({ t: 'v', lines: verseLines })
          if (attrLines.length) postBlocks.push({ t: 'q', x: toTitleCase(attrLines.map(l => l.trim()).join(' ')) })
        } else if (ci === 0 && joined.length < 60) {
          postBlocks.push({ t: 'q', x: joined })
        } else if (/^T\.\s*CAREW$/i.test(joined)) {
          postBlocks.push({ t: 'q', x: 'T. Carew' })
        } else {
          postBlocks.push(...proseBlocks(c))
        }
      })
    }
    return makeChapter(names[0], '', [...headQ, ...preBlocks, ...postBlocks], tocChildren)
  })
  return chapters
}

function buildJekyll(load) {
  const L = load(43)
  const tocTitles = L.slice(8, 30).map(l => l.trim()).filter(t => t && isAllCapsTitleLine(t))
  if (tocTitles.length !== 10) throw new Error('jekyll toc titles ' + tocTitles.length)
  const starts = sequentialExact(L, tocTitles, 29, 'jekyll')
  return tocTitles.map((t, k) => {
    const a = starts[k] + 1
    const b = k + 1 < starts.length ? starts[k + 1] : L.length
    return makeChapter(toTitleCase(t), '', proseBlocks(L.slice(a, b)))
  })
}

function buildEmerson(load) {
  const L = load(2944)
  const titles = [
    'HISTORY', 'SELF-RELIANCE', 'COMPENSATION', 'SPIRITUAL LAWS', 'LOVE', 'FRIENDSHIP',
    'PRUDENCE', 'HEROISM', 'THE OVER-SOUL', 'CIRCLES', 'INTELLECT', 'ART',
  ]
  const pairs = titles.map(t => {
    const hits = findAllExact(L, t).filter(i => i > 25)
    if (hits.length < 2) throw new Error('emerson pair missing for ' + t)
    return [hits[0], hits[1]]
  })
  const nextVolumeIdx = L.findIndex((l, i) => i > pairs[11][1] && /^Next Volume$/i.test(l.trim()))
  const endAll = nextVolumeIdx > 0 ? nextVolumeIdx : L.length

  return titles.map((t, k) => {
    const [h1, h2] = pairs[k]
    const bodyEnd = k + 1 < pairs.length ? pairs[k + 1][0] : endAll
    // Epigraph zone between half-title and main heading: preserve poems as v blocks and attributions as q
    const epiChunks = []
    let cur = []
    for (const raw of L.slice(h1 + 1, h2)) {
      if (!raw.trim()) { if (cur.length) { epiChunks.push(cur); cur = [] } } else cur.push(raw)
    }
    if (cur.length) epiChunks.push(cur)
    const blocks = []
    for (const c of epiChunks) {
      const tr = c.map(l => l.trim()).filter(Boolean)
      const joined = cleanInline(joinWrappedLines(tr))
      if (!joined || /^[IVX]+\.?$/i.test(joined)) continue
      if (tr.every(l => l.startsWith('_') && l.endsWith('_') && l.length > 2)) {
        blocks.push({ t: 'q', x: joined })
      } else if (tr.length >= 2) {
        blocks.push({ t: 'v', lines: tr.map(l => cleanInline(l)) })
      } else {
        blocks.push({ t: 'q', x: joined })
      }
    }
    blocks.push(...proseBlocks(L.slice(h2 + 1, bodyEnd), {
      skipLine: s => /^[IVX]+\.?$/i.test(s),
      dropNoteDefs: true,
      skipBlock: x => /^Next Volume$/i.test(x),
    }))
    return makeChapter(toTitleCase(t), '', blocks)
  })
}

function buildMeditations(load) {
  const L = load(2680)
  const re = /^THE (FIRST|SECOND|THIRD|FOURTH|FIFTH|SIXTH|SEVENTH|EIGHTH|NINTH|TENTH|ELEVENTH|TWELFTH) BOOK$/
  const starts = findAllExact(L, re).filter(i => i > 45)
  if (starts.length !== 12) throw new Error('meditations books ' + starts.length)
  const appIdx = L.findIndex((l, i) => i > starts[11] && l.trim() === 'APPENDIX')
  const endIdx = appIdx > 0 ? appIdx : L.length
  return starts.map((s, k) => {
    const a = s + 1
    const b = k + 1 < starts.length ? starts[k + 1] : endIdx
    return makeChapter(`Book ${intToRoman(k + 1)}`, '', proseBlocks(L.slice(a, b)))
  })
}

function buildChekhov(load) {
  const L = load(1732)
  const tocStart = L.findIndex(l => l.trim() === 'CONTENTS')
  const tocTitles = []
  for (let i = tocStart + 1; i < tocStart + 25; i++) {
    const t = L[i].trim()
    if (!t) continue
    if (!isAllCapsTitleLine(t)) break
    tocTitles.push(t)
  }
  if (tocTitles.length !== 21) throw new Error('chekhov toc ' + tocTitles.length)
  const starts = sequentialExact(L, tocTitles, tocStart + tocTitles.length, 'chekhov')
  // verify first body start is before any accidental non-chapter match and strictly increasing
  for (let k = 1; k < starts.length; k++) if (starts[k] - starts[k - 1] < 40) throw new Error('chekhov suspicious gap at ' + k)
  return tocTitles.map((t, k) => {
    const a = starts[k] + 1
    const b = k + 1 < starts.length ? starts[k + 1] : L.length
    const rawB = proseBlocks(L.slice(a, b), {
      skipLine: s => /^[IVX]{1,6}$/.test(s),
      typeForBlock: (x, rawChunk) => {
        const joined = rawChunk.map(l => l.trim()).join(' ')
        if (!/^[IVX\s]+$/.test(joined) && isAllCapsTitleLine(joined) && x.length < 80) return 'subh'
        return 'p'
      },
    })
    const blocks = rawB.map(b => b.t === 'subh' ? { t: 'h', x: toTitleCase(b.x) } : b)
    return makeChapter(toTitleCase(t), '', blocks)
  })
}

function buildGrimm(load) {
  const L = load(2591)
  const cIdx = L.findIndex(l => l.trim() === 'CONTENTS:')
  const endTocIdx = L.findIndex((l, i) => i > cIdx && l.trim() === 'THE BROTHERS GRIMM FAIRY TALES')
  const tocTitles = []
  for (let i = cIdx + 1; i < endTocIdx; i++) {
    const t = L[i].trim()
    if (!t || !isAllCapsTitleLine(t)) continue
    if (/^\d+\./.test(t) || /^(FIRST|SECOND) STORY$/.test(t)) continue
    tocTitles.push(t)
  }
  const starts = sequentialExact(L, tocTitles, endTocIdx, 'grimm')
  const starsIdx = L.findIndex((l, i) => i > starts[starts.length - 1] && /^\*{3,}$/.test(l.trim()))
  const lastEnd = starsIdx > 0 ? starsIdx : L.length

  return tocTitles.map((t, k) => {
    const a = starts[k] + 1
    const b = k + 1 < starts.length ? starts[k + 1] : lastEnd
    let title = toTitleCase(t), sub = ''
    if (t === 'LITTLE RED-CAP [LITTLE RED RIDING HOOD]') { title = 'Little Red-Cap'; sub = 'Little Red Riding Hood' }
    const rawB = proseBlocks(L.slice(a, b), {
      typeForBlock: (x, rawChunk) => {
        const joined = rawChunk.map(l => l.trim()).join(' ')
        if (isAllCapsTitleLine(joined) && x.length < 110) return 'subh'
        return 'p'
      },
    })
    const blocks = rawB.map(b => b.t === 'subh' ? { t: 'h', x: toTitleCase(b.x) } : b)
    return makeChapter(title, sub, blocks)
  })
}

// ---------- B group: Wilde plays ----------

function playSpeakerName(rawName) {
  return toTitleCase(rawName).replace(/\s+/g, ' ').trim()
}

function cleanPlayText(s) {
  return cleanInline(s, { stripFootnoteNums: false })
}

function parsePlayBlocks(rawLines) {
  // filter scene labels, dividers and pure stage-curtain tags, then group by blank lines
  const kept = []
  for (const raw of rawLines) {
    const t = raw.trim()
    if (/^SCENE$/i.test(t)) continue
    if (/^ACT DROP\.?$/i.test(t) || /^CURTAIN\.?$/i.test(t) || /^TABLEAU$/i.test(t)) continue
    if (/^(\s*\*\s*){3,}$/.test(raw)) continue
    if (/^\[Illustration/i.test(t)) continue
    kept.push(raw)
  }
  const chunks = []
  let cur = []
  for (const raw of kept) {
    if (!raw.trim()) { if (cur.length) { chunks.push(cur); cur = [] } } else cur.push(raw)
  }
  if (cur.length) chunks.push(cur)
  const texts = chunks.map(c => cleanPlayText(joinWrappedLines(c.map(l => l.trim()).filter(Boolean)))).filter(Boolean)

  const blocks = []
  const speakerOnlyRe = /^([A-Z][A-Z’'\-\. ]{0,44})\.$/
  const capTokenRe = /^[A-Z][A-Z’'\-]*\.?$/

  function splitSpeaker(text) {
    if (!text.startsWith('[') && capTokenRe.test(text.split(' ')[0] || '')) {
      const tokens = text.split(' ')
      let runLen = 0
      while (runLen < tokens.length && runLen < 7 && (capTokenRe.test(tokens[runLen]) || (tokens[runLen] === 'and' && runLen > 0 && capTokenRe.test(tokens[runLen + 1] || '')))) runLen++
      for (let len = runLen; len >= 1; len--) {
        if (tokens[len - 1] === 'and') continue
        const name = tokens.slice(0, len).join(' ').replace(/\.$/, '')
        const rest = tokens.slice(len).join(' ').trim()
        if (!rest) continue
        if (tokens[len - 1].endsWith('.') || rest.startsWith('[')) {
          return { s: playSpeakerName(name), x: cleanPlayText(rest) }
        }
      }
    }
    const only = text.match(speakerOnlyRe)
    if (only && !text.startsWith('[')) return { only: playSpeakerName(only[1]) }
    return null
  }

  for (let i = 0; i < texts.length; i++) {
    const text = texts[i]
    const parsed = splitSpeaker(text)
    if (parsed && parsed.x) {
      blocks.push({ t: 'd', s: parsed.s, x: parsed.x })
      continue
    }
    if (parsed && parsed.only) {
      const next = texts[i + 1]
      if (next && !(splitSpeaker(next) || {}).only && !(splitSpeaker(next) || {}).x) {
        blocks.push({ t: 'd', s: parsed.only, x: cleanPlayText(next) })
        i++
        continue
      }
    }
    blocks.push({ t: 'q', x: text })
  }
  return blocks.filter(b => b.t !== 'd' || (b.x && b.x.length > 0))
}

function buildWildePlay(load, pgId, actCount) {
  const L = load(pgId)
  const acts = ['FIRST ACT', 'SECOND ACT', 'THIRD ACT', 'FOURTH ACT']
  const starts = acts.map(a => L.findIndex((l, i) => i > 40 && l.trim() === a)).filter(i => i >= 0)
  if (starts.length !== actCount) throw new Error(`PG ${pgId} expected ${actCount} acts, found ${starts.length}`)
  const romans = ['I', 'II', 'III', 'IV']
  return starts.map((s, k) => {
    let end = k + 1 < starts.length ? starts[k + 1] : L.length
    if (k + 1 === starts.length) {
      // Cut before trailing publisher imprint after final curtain/tableau
      for (let i = end - 1; i > s; i--) {
        const t = L[i].trim()
        if (/^(CURTAIN|TABLEAU|ACT DROP)\.?$/i.test(t)) { end = i; break }
      }
    }
    const blocks = parsePlayBlocks(L.slice(s + 1, end))
    return makeChapter(`Act ${romans[k]}`, '', blocks)
  })
}

// ---------- C group helpers ----------

function verifyRomanSequence(romans, startAt = 1, label = 'roman chain') {
  for (let k = 0; k < romans.length; k++) {
    if (romanToInt(romans[k]) !== startAt + k) throw new Error(`${label} broken at ${k}: ${romans[k]}`)
  }
}

// ---------- C group builders ----------

function buildTimeMachine(load) {
  const L = load(35)
  const starts = findAllExact(L, /^[IVX]+\.$/)
  if (starts.length !== 16) throw new Error('time machine roman count ' + starts.length)
  const romans = starts.map(i => L[i].trim().slice(0, -1))
  verifyRomanSequence(romans, 1, 'time machine')
  const epiIdx = L.findIndex((l, i) => i > starts[15] && l.trim() === 'Epilogue')
  if (epiIdx < 0) throw new Error('time machine epilogue missing')

  const chapters = starts.map((s, k) => {
    const tIdx = nextNonEmpty(L, s)
    const titleText = cleanInline(L[tIdx].trim())
    const end = k + 1 < starts.length ? starts[k + 1] : epiIdx
    return makeChapter(`Chapter ${romans[k]}`, titleText, proseBlocks(L.slice(tIdx + 1, end)))
  })
  chapters.push(makeChapter('Epilogue', '', proseBlocks(L.slice(epiIdx + 1))))
  return chapters
}

function buildWarOfWorlds(load) {
  const L = load(36)
  const b1 = L.findIndex(l => l.trim() === 'BOOK ONE')
  const b2 = L.findIndex((l, i) => i > b1 && l.trim() === 'BOOK TWO')
  const bookSpecs = [
    { s: b1, e: b2, n: 17, title: 'Book One' },
    { s: b2, e: L.length, n: 10, title: 'Book Two' },
  ]
  return bookSpecs.map(spec => {
    const subStarts = []
    for (let i = spec.s + 1; i < spec.e; i++) if (/^[IVX]+\.$/.test(L[i].trim())) subStarts.push(i)
    if (subStarts.length !== spec.n) throw new Error(`${spec.title} subchapters ${subStarts.length}`)
    const romans = subStarts.map(i => L[i].trim().slice(0, -1))
    verifyRomanSequence(romans, 1, spec.title)
    const tocChildren = []
    const blocks = []
    subStarts.forEach((s, k) => {
      const tIdx = nextNonEmpty(L, s, spec.e)
      const titleText = toTitleCase(cleanInline(L[tIdx].trim()))
      const h = `${romans[k]}. ${titleText}`
      tocChildren.push(h)
      blocks.push({ t: 'h', x: h })
      const end = k + 1 < subStarts.length ? subStarts[k + 1] : spec.e
      blocks.push(...proseBlocks(L.slice(tIdx + 1, end)))
    })
    const subLine = cleanInline(toTitleCase(L[nextNonEmpty(L, spec.s)].trim()))
    return makeChapter(spec.title, subLine, blocks, tocChildren)
  })
}

function buildTomSawyer(load) {
  const L = load(74)
  const starts = findAllExact(L, /^CHAPTER [IVX]+$/).filter(i => i > 60)
  if (starts.length !== 35) throw new Error('tom sawyer chapters ' + starts.length)
  const romans = starts.map(i => L[i].trim().split(/\s+/)[1])
  verifyRomanSequence(romans, 1, 'tom sawyer')
  const conclIdx = L.findIndex((l, i) => i > starts[34] && l.trim() === 'CONCLUSION')
  return starts.map((s, k) => {
    const end = k + 1 < starts.length ? starts[k + 1] : conclIdx
    const blocks = proseBlocks(L.slice(s + 1, end))
    let tocChildren
    if (k === starts.length - 1 && conclIdx > 0) {
      blocks.push({ t: 'h', x: 'Conclusion' })
      blocks.push(...proseBlocks(L.slice(conclIdx + 1)))
      tocChildren = ['Conclusion']
    }
    return makeChapter(`Chapter ${romans[k]}`, '', blocks, tocChildren)
  })
}

function buildHuckleberryFinn(load) {
  const L = load(76)
  const numbered = findAllExact(L, /^CHAPTER [IVXLCDM]+\.$/).filter(i => i > 300)
  if (numbered.length !== 42) throw new Error('huck numbered chapters ' + numbered.length)
  const romans = numbered.map(i => L[i].trim().split(/\s+/)[1].replace(/\.$/, ''))
  verifyRomanSequence(romans, 1, 'huck')
  const lastIdx = L.findIndex((l, i) => i > numbered[41] && l.trim().replace(/\.$/, '') === 'CHAPTER THE LAST')
  if (lastIdx < 0) throw new Error('huck CHAPTER THE LAST missing')
  const starts = [...numbered, lastIdx]
  return starts.map((s, k) => {
    const end = k + 1 < starts.length ? starts[k + 1] : L.length
    const title = k < 42 ? `Chapter ${romans[k]}` : 'Chapter XLIII'
    const sub = k < 42 ? '' : 'Chapter the Last'
    return makeChapter(title, sub, proseBlocks(L.slice(s + 1, end)))
  })
}

function buildFrankenstein(load) {
  const L = load(84)
  const letterStarts = findAllExact(L, /^Letter [1-4]$/).filter(i => i > 40)
  if (letterStarts.length !== 4) throw new Error('frankenstein letters ' + letterStarts.length)
  const chStarts = findAllExact(L, /^Chapter \d+$/).filter(i => i > 40)
  if (chStarts.length !== 24) throw new Error('frankenstein chapters ' + chStarts.length)

  const ch1Blocks = []
  const tocChildren = []
  const romans = ['I', 'II', 'III', 'IV']
  letterStarts.forEach((s, k) => {
    const end = k + 1 < 4 ? letterStarts[k + 1] : chStarts[0]
    tocChildren.push(`Letter ${romans[k]}.`)
    ch1Blocks.push({ t: 'h', x: `Letter ${romans[k]}.` })
    ch1Blocks.push(...proseBlocks(L.slice(s + 1, end)))
  })
  const chapters = [makeChapter('Letters I–IV', 'Letters from Robert Walton to Mrs. Saville', ch1Blocks, tocChildren)]
  chStarts.forEach((s, k) => {
    const end = k + 1 < chStarts.length ? chStarts[k + 1] : L.length
    chapters.push(makeChapter(`Chapter ${intToRoman(k + 1)}`, '', proseBlocks(L.slice(s + 1, end))))
  })
  return chapters
}

function buildTaleOfTwoCities(load) {
  const L = load(98)
  const starts = findAllExact(L, /^CHAPTER [IVX]+\.$/).filter(i => i > 60)
  if (starts.length !== 45) throw new Error('tale chapters ' + starts.length)
  return starts.map((s, k) => {
    const tIdx = nextNonEmpty(L, s)
    const sub = cleanInline(L[tIdx].trim())
    const end = k + 1 < starts.length ? starts[k + 1] : L.length
    const blocks = proseBlocks(L.slice(tIdx + 1, end), {
      skipLine: t => /^Book the (First|Second|Third)/i.test(t),
    })
    return makeChapter(`Chapter ${intToRoman(k + 1)}`, sub, blocks)
  })
}

function buildPersuasion(load) {
  const L = load(105)
  const all = findAllExact(L, /^CHAPTER [IVX]+\.$/)
  const starts = all.slice(-24)
  if (starts.length !== 24 || starts[0] < 40) throw new Error('persuasion chapters ' + all.length)
  const romans = starts.map(i => L[i].trim().split(/\s+/)[1].replace(/\.$/, ''))
  verifyRomanSequence(romans, 1, 'persuasion')
  return starts.map((s, k) => {
    const end = k + 1 < starts.length ? starts[k + 1] : L.length
    return makeChapter(`Chapter ${romans[k]}`, '', proseBlocks(L.slice(s + 1, end)))
  })
}

function buildEmma(load) {
  const L = load(158)
  const vols = findAllExact(L, /^VOLUME (I|II|III)$/).filter(i => i > 70)
  if (vols.length !== 3) throw new Error('emma volumes ' + vols.length)
  return vols.map((v, k) => {
    const vEnd = k + 1 < vols.length ? vols[k + 1] : L.length
    const chs = []
    for (let i = v + 1; i < vEnd; i++) if (/^CHAPTER [IVX]+$/.test(L[i].trim())) chs.push(i)
    const romans = chs.map(i => L[i].trim().split(/\s+/)[1])
    verifyRomanSequence(romans, 1, `emma vol ${k + 1}`)
    const tocChildren = []
    const blocks = []
    chs.forEach((s, j) => {
      const h = `Chapter ${romans[j]}.`
      tocChildren.push(h)
      blocks.push({ t: 'h', x: h })
      const end = j + 1 < chs.length ? chs[j + 1] : vEnd
      blocks.push(...proseBlocks(L.slice(s + 1, end), { skipLine: t => /^VOLUME\s+[IVX]+\.?$/i.test(t) }))
    })
    return makeChapter(`Volume ${intToRoman(k + 1)}`, '', blocks, tocChildren)
  })
}

function buildSenseAndSensibility(load) {
  const L = load(161)
  const starts = findAllExact(L, /^CHAPTER [IVXLCDM]+\.$/).filter(i => i > 70)
  if (starts.length !== 50) throw new Error('s&s chapters ' + starts.length)
  const romans = starts.map(i => L[i].trim().split(/\s+/)[1].replace(/\.$/, ''))
  verifyRomanSequence(romans, 1, 's&s')
  return starts.map((s, k) => {
    const end = k + 1 < starts.length ? starts[k + 1] : L.length
    return makeChapter(`Chapter ${romans[k]}`, '', proseBlocks(L.slice(s + 1, end)))
  })
}

function buildSecretGarden(load) {
  const L = load(113)
  const starts = findAllExact(L, /^CHAPTER [IVX]+\.?$/).filter(i => i > 44)
  if (starts.length !== 27) throw new Error('secret garden chapters ' + starts.length)
  const romans = starts.map(i => L[i].trim().split(/\s+/)[1].replace(/\.$/, ''))
  verifyRomanSequence(romans, 1, 'secret garden')
  return starts.map((s, k) => {
    const tIdx = nextNonEmpty(L, s)
    const sub = toTitleCase(cleanInline(L[tIdx].trim()))
    const end = k + 1 < starts.length ? starts[k + 1] : L.length
    return makeChapter(`Chapter ${romans[k]}`, sub, proseBlocks(L.slice(tIdx + 1, end)))
  })
}

function buildTreasureIsland(load) {
  const L = load(120)
  const partStarts = findAllExact(L, /^PART (ONE|TWO|THREE|FOUR|FIVE|SIX)--/).filter(i => i > 100)
  if (partStarts.length !== 6) throw new Error('treasure parts ' + partStarts.length)
  const expectedCounts = [6, 6, 3, 6, 6, 7]
  return partStarts.map((p, k) => {
    const pEnd = k + 1 < partStarts.length ? partStarts[k + 1] : L.length
    const subChs = []
    for (let i = p + 1; i < pEnd - 1; i++) {
      const t = L[i].trim()
      if (/^[IVX]+$/.test(t) && L[i + 1].trim() && L[i + 1].trim().length < 100 && !L[i + 1].trim().endsWith('.') && !L[i + 2].trim()) {
        subChs.push({ i, titleLine: i + 1 })
      }
    }
    if (subChs.length !== expectedCounts[k]) throw new Error(`treasure part ${k + 1} subchs ${subChs.length} expected ${expectedCounts[k]}`)
    const tocChildren = []
    const blocks = []
    subChs.forEach((sc, j) => {
      const h = `${intToRoman(j + 1)}. ${toTitleCase(cleanInline(L[sc.titleLine].trim()))}`
      tocChildren.push(h)
      blocks.push({ t: 'h', x: h })
      const end = j + 1 < subChs.length ? subChs[j + 1].i : pEnd
      blocks.push(...proseBlocks(L.slice(sc.titleLine + 1, end)))
    })
    const partLine = L[p].trim()
    const subPart = toTitleCase(cleanInline(partLine.split('--').slice(1).join('--')))
    return makeChapter(`Part ${intToRoman(k + 1)}`, subPart, blocks, tocChildren)
  })
}

function buildCallOfTheWild(load) {
  const L = load(215)
  const tocTitles = []
  for (let i = 17; i < 28; i++) {
    const t = L[i].trim()
    if (/^Chapter [IVX]+\./.test(t)) tocTitles.push(t)
  }
  if (tocTitles.length !== 7) throw new Error('call toc ' + tocTitles.length)
  const starts = sequentialExact(L, tocTitles, 27, 'call of the wild')
  return tocTitles.map((t, k) => {
    const end = k + 1 < starts.length ? starts[k + 1] : L.length
    const sub = cleanInline(t.replace(/^Chapter [IVX]+\.\s*/, ''))
    const title = `Chapter ${intToRoman(k + 1)}`
    return makeChapter(title, sub, proseBlocks(L.slice(starts[k] + 1, end)))
  })
}

function buildWhiteFang(load) {
  const L = load(910)
  const partStarts = findAllExact(L, /^PART [IVX]+$/).filter(i => i > 45)
  if (partStarts.length !== 5) throw new Error('white fang parts ' + partStarts.length)
  return partStarts.map((p, k) => {
    const pEnd = k + 1 < partStarts.length ? partStarts[k + 1] : L.length
    const chs = []
    for (let i = p + 1; i < pEnd; i++) {
      if (/^CHAPTER [IVX]+$/.test(L[i].trim())) chs.push({ i, rom: L[i].trim().split(/\s+/)[1] })
    }
    const tocChildren = []
    const blocks = []
    chs.forEach((c, j) => {
      const tIdx = nextNonEmpty(L, c.i, pEnd)
      const h = `Chapter ${c.rom}. ${toTitleCase(cleanInline(L[tIdx].trim()))}`
      tocChildren.push(h)
      blocks.push({ t: 'h', x: h })
      const end = j + 1 < chs.length ? chs[j + 1].i : pEnd
      blocks.push(...proseBlocks(L.slice(tIdx + 1, end)))
    })
    return makeChapter(`Part ${intToRoman(k + 1)}`, '', blocks, tocChildren)
  })
}

function buildStudyInScarlet(load) {
  const L = load(244)
  const parts = findAllExact(L, /^PART [IVX]+\.$/).filter(i => i > 36)
  if (parts.length !== 2) throw new Error('study parts ' + parts.length)
  return parts.map((p, k) => {
    const pEnd = k + 1 < parts.length ? parts[k + 1] : L.length
    const chs = []
    for (let i = p + 1; i < pEnd; i++) {
      if (/^CHAPTER [IVX]+\.$/.test(L[i].trim())) chs.push({ i, rom: L[i].trim().split(/\s+/)[1].replace(/\.$/, '') })
    }
    if (chs.length !== 7) throw new Error('study part chapters ' + chs.length)
    const blocks = []
    // Any italic preface between PART heading and first CHAPTER becomes q blocks
    if (chs[0].i > p + 1) blocks.push(...proseBlocks(L.slice(p + 1, chs[0].i), { skipBlock: x => /^The Country of the Saints\.?$/i.test(x) }))
    const tocChildren = []
    chs.forEach((c, j) => {
      const tIdx = nextNonEmpty(L, c.i, pEnd)
      const h = `Chapter ${c.rom}. ${toTitleCase(cleanInline(L[tIdx].trim()))}`
      tocChildren.push(h)
      blocks.push({ t: 'h', x: h })
      const end = j + 1 < chs.length ? chs[j + 1].i : pEnd
      blocks.push(...proseBlocks(L.slice(tIdx + 1, end)))
    })
    return makeChapter(`Part ${intToRoman(k + 1)}`, k === 1 ? 'The Country of the Saints' : '', blocks, tocChildren)
  })
}

function buildHound(load) {
  const L = load(2852)
  const starts = findAllExact(L, /^Chapter \d+\.$/).filter(i => i > 52)
  if (starts.length !== 15) throw new Error('hound chapters ' + starts.length)
  return starts.map((s, k) => {
    const tIdx = nextNonEmpty(L, s)
    const sub = cleanInline(L[tIdx].trim())
    const end = k + 1 < starts.length ? starts[k + 1] : L.length
    return makeChapter(`Chapter ${intToRoman(k + 1)}`, sub, proseBlocks(L.slice(tIdx + 1, end)))
  })
}

function buildDracula(load) {
  const L = load(345)
  const starts = findAllExact(L, /^CHAPTER [IVX]+$/).filter(i => i > 60)
  if (starts.length !== 27) throw new Error('dracula chapters ' + starts.length)
  const romans = starts.map(i => L[i].trim().split(/\s+/)[1])
  verifyRomanSequence(romans, 1, 'dracula')
  const theEndIdx = L.findIndex((l, i) => i > starts[26] && l.trim() === 'THE END')
  const lastEnd = theEndIdx > 0 ? theEndIdx : L.length
  return starts.map((s, k) => {
    const tIdx = nextNonEmpty(L, s)
    const sub = toTitleCase(cleanInline(L[tIdx].trim()))
    const end = k + 1 < starts.length ? starts[k + 1] : lastEnd
    return makeChapter(`Chapter ${romans[k]}`, sub, proseBlocks(L.slice(tIdx + 1, end)))
  })
}

function buildSilasMarner(load) {
  const L = load(550)
  const starts = findAllExact(L, /^CHAPTER [IVX]+\.$/).filter(i => i > 50)
  if (starts.length !== 21) throw new Error('silas chapters ' + starts.length)
  const romans = starts.map(i => L[i].trim().split(/\s+/)[1].replace(/\.$/, ''))
  verifyRomanSequence(romans, 1, 'silas')
  const conclIdx = L.findIndex((l, i) => i > starts[20] && l.trim() === 'CONCLUSION')
  if (conclIdx < 0) throw new Error('silas conclusion missing')
  const chapters = starts.map((s, k) => {
    const end = k + 1 < starts.length ? starts[k + 1] : conclIdx
    return makeChapter(`Chapter ${romans[k]}`, '', proseBlocks(L.slice(s + 1, end), { skipLine: t => /^PART\s+[IVX]+\.?$/i.test(t) }))
  })
  chapters.push(makeChapter('Conclusion', '', proseBlocks(L.slice(conclIdx + 1))))
  return chapters
}

function buildUtilitarianism(load) {
  const L = load(11224)
  const starts = findAllExact(L, /^CHAPTER [IVX]+\.$/).filter(i => i > 44)
  if (starts.length !== 5) throw new Error('util chapters ' + starts.length)
  const romans = starts.map(i => L[i].trim().split(/\s+/)[1].replace(/\.$/, ''))
  verifyRomanSequence(romans, 1, 'util')
  return starts.map((s, k) => {
    const tIdx = nextNonEmpty(L, s)
    const sub = toTitleCase(cleanInline(L[tIdx].trim()))
    let end = k + 1 < starts.length ? starts[k + 1] : L.length
    for (let i = tIdx + 1; i < end; i++) {
      const t = L[i].trim()
      if (/^FOOTNOTES?:\s*$/i.test(t) || /^THE END\.?$/i.test(t)) { end = i; break }
    }
    return makeChapter(`Chapter ${romans[k]}`, sub, proseBlocks(L.slice(tIdx + 1, end), { stripLetterNotes: true }))
  })
}

function buildOnLiberty(load) {
  const L = load(34901)
  const starts = findAllExact(L, /^CHAPTER [IVX]+\.$/).filter(i => i > 445)
  if (starts.length !== 5) throw new Error('liberty chapters ' + starts.length)
  const romans = starts.map(i => L[i].trim().split(/\s+/)[1].replace(/\.$/, ''))
  verifyRomanSequence(romans, 1, 'liberty')
  return starts.map((s, k) => {
    const tIdx = nextNonEmpty(L, s)
    const sub = toTitleCase(cleanInline(L[tIdx].trim()))
    let end = k + 1 < starts.length ? starts[k + 1] : L.length
    for (let i = tIdx + 1; i < end; i++) {
      if (/^FOOTNOTES?:\s*$/i.test(L[i].trim())) { end = i; break }
    }
    return makeChapter(`Chapter ${romans[k]}`, sub, proseBlocks(L.slice(tIdx + 1, end)))
  })
}

function buildRepublic(load) {
  const L = load(1497)
  const starts = findAllExact(L, /^BOOK [IVX]+\.$/).filter(i => i > 100)
  if (starts.length !== 10) throw new Error('republic books ' + starts.length)
  const romans = starts.map(i => L[i].trim().split(/\s+/)[1].replace(/\.$/, ''))
  verifyRomanSequence(romans, 1, 'republic')
  return starts.map((s, k) => {
    const end = k + 1 < starts.length ? starts[k + 1] : L.length
    return makeChapter(`Book ${romans[k]}`, '', proseBlocks(L.slice(s + 1, end)))
  })
}

function buildCrimeAndPunishment(load) {
  const L = load(2554)
  const partStarts = findAllExact(L, /^PART [IVX]+$/).filter(i => i > 100)
  if (partStarts.length !== 6) throw new Error('cp parts ' + partStarts.length)
  const epiIdx = L.findIndex((l, i) => i > partStarts[5] && l.trim() === 'EPILOGUE')
  if (epiIdx < 0) throw new Error('cp epilogue missing')
  const boundaries = [...partStarts, epiIdx, L.length]
  const chapters = []
  for (let k = 0; k < 6; k++) {
    const p = partStarts[k], pEnd = boundaries[k + 1]
    const chs = []
    for (let i = p + 1; i < pEnd; i++) {
      if (/^CHAPTER [IVXLCDM]+$/.test(L[i].trim())) chs.push({ i, rom: L[i].trim().split(/\s+/)[1] })
    }
    const tocChildren = []
    const blocks = []
    chs.forEach((c, j) => {
      const h = `Chapter ${c.rom}.`
      tocChildren.push(h)
      blocks.push({ t: 'h', x: h })
      const end = j + 1 < chs.length ? chs[j + 1].i : pEnd
      blocks.push(...proseBlocks(L.slice(c.i + 1, end)))
    })
    chapters.push(makeChapter(`Part ${intToRoman(k + 1)}`, '', blocks, tocChildren))
  }
  // Epilogue with two bare roman section numerals I and II
  const epiBlocks = []
  let secNums = []
  const rawEpi = L.slice(epiIdx + 1)
  // Build epilogue preserving bare Roman section markers as h headings
  const positions = []
  for (let i = 0; i < rawEpi.length; i++) if (/^[IVX]+$/.test(rawEpi[i].trim())) positions.push(i)
  let cursor = 0
  positions.forEach((pos, idx) => {
    epiBlocks.push(...proseBlocks(rawEpi.slice(cursor, pos)))
    const h = `${rawEpi[pos].trim()}.`
    secNums.push(h)
    epiBlocks.push({ t: 'h', x: h })
    cursor = pos + 1
  })
  epiBlocks.push(...proseBlocks(rawEpi.slice(cursor)))
  chapters.push(makeChapter('Epilogue', '', epiBlocks, secNums))
  return chapters
}

function buildAnnaKarenina(load) {
  const L = load(1399)
  const partStarts = findAllExact(L, /^PART (ONE|TWO|THREE|FOUR|FIVE|SIX|SEVEN|EIGHT)$/).filter(i => i > 25)
  if (partStarts.length !== 8) throw new Error('ak parts ' + partStarts.length)
  return partStarts.map((p, k) => {
    const pEnd = k + 1 < partStarts.length ? partStarts[k + 1] : L.length
    const chs = []
    for (let i = p + 1; i < pEnd; i++) {
      if (/^Chapter \d+$/.test(L[i].trim())) chs.push({ i, num: Number(L[i].trim().split(/\s+/)[1]) })
    }
    chs.forEach((c, j) => { if (c.num !== j + 1) throw new Error(`ak part ${k + 1} chapter seq at ${j}`) })
    const tocChildren = []
    const blocks = []
    chs.forEach((c, j) => {
      const h = `Chapter ${c.num}.`
      tocChildren.push(h)
      blocks.push({ t: 'h', x: h })
      const end = j + 1 < chs.length ? chs[j + 1].i : pEnd
      blocks.push(...proseBlocks(L.slice(c.i + 1, end)))
    })
    return makeChapter(`Part ${intToRoman(k + 1)}`, '', blocks, tocChildren)
  })
}

function buildAroundTheWorld(load) {
  const L = load(103)
  const starts = findAllExact(L, /^CHAPTER [IVX]+\.$/)
  if (starts.length !== 37) throw new Error('around world chapters ' + starts.length)
  const romans = starts.map(i => L[i].trim().split(/\s+/)[1].replace(/\.$/, ''))
  verifyRomanSequence(romans, 1, 'around world')
  return starts.map((s, k) => {
    const titleLines = []
    let j = s + 1
    while (j < L.length && L[j].trim()) { titleLines.push(L[j].trim()); j++ }
    const sub = toTitleCase(cleanInline(joinWrappedLines(titleLines)))
    const end = k + 1 < starts.length ? starts[k + 1] : L.length
    return makeChapter(`Chapter ${romans[k]}`, sub, proseBlocks(L.slice(j, end)))
  })
}

// ---------- Registry & self-validation ----------

const BUILDERS = {
  'sherlock-adventures': buildSherlock,
  walden: buildWalden,
  'jekyll-and-hyde': buildJekyll,
  'emerson-essays-1': buildEmerson,
  meditations: buildMeditations,
  'chekhov-stories': buildChekhov,
  'grimm-fairy-tales': buildGrimm,
  'importance-of-being-earnest': load => buildWildePlay(load, 844, 3),
  'lady-windermeres-fan': load => buildWildePlay(load, 790, 4),
  'an-ideal-husband': load => buildWildePlay(load, 885, 4),
  'a-woman-of-no-importance': load => buildWildePlay(load, 854, 4),
  'the-time-machine': buildTimeMachine,
  'the-war-of-the-worlds': buildWarOfWorlds,
  'tom-sawyer': buildTomSawyer,
  'huckleberry-finn': buildHuckleberryFinn,
  frankenstein: buildFrankenstein,
  'a-tale-of-two-cities': buildTaleOfTwoCities,
  persuasion: buildPersuasion,
  emma: buildEmma,
  'sense-and-sensibility': buildSenseAndSensibility,
  'the-secret-garden': buildSecretGarden,
  'treasure-island': buildTreasureIsland,
  'the-call-of-the-wild': buildCallOfTheWild,
  'white-fang': buildWhiteFang,
  'a-study-in-scarlet': buildStudyInScarlet,
  'hound-of-the-baskervilles': buildHound,
  dracula: buildDracula,
  'silas-marner': buildSilasMarner,
  utilitarianism: buildUtilitarianism,
  'on-liberty': buildOnLiberty,
  'the-republic': buildRepublic,
  'crime-and-punishment': buildCrimeAndPunishment,
  'anna-karenina': buildAnnaKarenina,
  'around-the-world-in-80-days': buildAroundTheWorld,
}

const FORBIDDEN_RES = [
  /[ぁ-ん]/, /[\uE000-\uF8FF]/, /xiaoshuo/i, /`/, /\*\*\*\s*START OF/i, /\*\*\*\s*END OF/i,
  /Project Gutenberg/i, /\[Illustration/i, /www\.gutenberg\.org/i, /https?:\/\//i, /_/,
]

function countWords(s) {
  return (s.match(/[A-Za-z’']+/g) || []).length
}

function internalValidate(chapters) {
  if (!Array.isArray(chapters) || !chapters.length) return 'empty chapters'
  let totalWords = 0
  for (const ch of chapters) {
    const cname = ch && ch.title
    if (!ch || typeof ch.title !== 'string' || !ch.title.trim()) return 'bad chapter title'
    if (ch.sub !== undefined && typeof ch.sub !== 'string') return 'bad sub: ' + cname
    if (!Array.isArray(ch.blocks) || !ch.blocks.length) return 'no blocks: ' + cname
    if (ch.tocChildren !== undefined) {
      const tc = ch.tocChildren
      if (!Array.isArray(tc) || !tc.length || tc.length > 120) return 'bad tc len: ' + cname
      if (new Set(tc).size !== tc.length) return 'dup tc: ' + cname
      const hCount = ch.blocks.filter(b => b.t === 'h').length
      if (hCount !== tc.length) return 'tc/h mismatch: ' + cname
      for (let i = 0; i < tc.length; i++) {
        for (let j = 0; j < tc.length; j++) {
          if (i !== j && tc[j].startsWith(tc[i])) return 'tc prefix collision ' + tc[i] + ' / ' + tc[j] + ' in ' + cname
        }
      }
      const children = []
      ch.blocks.forEach(b => {
        const key = b.t === 'h' ? b.x : null
        if (key && tc.some(t => t.startsWith(key) || key === t)) children.push(key)
      })
      if (children.length !== tc.length || children.some((v, i) => v !== tc[i])) return 'tc sim mismatch: ' + cname
    }
    let chWords = 0
    for (const b of ch.blocks) {
      if (!['h', 'p', 'q', 'd', 'v'].includes(b.t)) return 'bad block t ' + b.t + ' in ' + cname
      if (b.t === 'v') {
        if (!Array.isArray(b.lines) || !b.lines.length) return 'bad v lines: ' + cname
        for (const ln of b.lines) {
          if (typeof ln !== 'string' || ln.includes('\n')) return 'bad v line in ' + cname
          const hit = FORBIDDEN_RES.find(r => r.test(ln))
          if (hit) return 'forbidden v ' + hit + ' : ' + ln.slice(0, 80)
        }
        chWords += countWords(b.lines.join(' '))
      } else {
        if (typeof b.x !== 'string' || !b.x || b.x.includes('\n')) return 'bad x in ' + cname
        if (/-{2,}/.test(b.x)) return 'double hyphen: ' + b.x.slice(0, 80)
        const hit = FORBIDDEN_RES.find(r => r.test(b.x)) || (/^Produced by /i.test(b.x) ? /^Produced by /i : null)
        if (hit) return 'forbidden x ' + hit + ' in ' + cname + ': ' + b.x.slice(0, 90)
        if (b.t === 'd') {
          if (typeof b.s !== 'string' || !b.s || b.s.includes('\n')) return 'bad speaker in ' + cname
          const sh = FORBIDDEN_RES.find(r => r.test(b.s))
          if (sh) return 'forbidden s ' + sh + ' ' + b.s
        }
        chWords += countWords(b.x)
      }
    }
    if (chWords < 80) return 'low words ' + chWords + ' in ' + cname
    totalWords += chWords
    if (Buffer.byteLength(JSON.stringify(ch), 'utf8') > 1.5 * 1024 * 1024) return 'ch too big: ' + cname
  }
  if (totalWords < 8000) return 'total words low: ' + totalWords
  if (Buffer.byteLength(JSON.stringify(chapters), 'utf8') > 5 * 1024 * 1024) return 'book too big'
  return null
}

export function parsePgEnBooks(sourcesRoot) {
  const result = {}
  const load = id => loadPgLines(sourcesRoot, id)
  for (const slug of Object.keys(BUILDERS)) {
    try {
      const chapters = BUILDERS[slug](load)
      const errReason = internalValidate(chapters)
      if (!errReason) result[slug] = chapters
      else console.warn(`[pg-en-books] internal validation rejected ${slug}: ${errReason}`)
    } catch (err) {
      console.warn(`[pg-en-books] skipped ${slug}: ${err && err.message}`)
    }
  }
  return result
}
