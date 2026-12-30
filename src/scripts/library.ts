export {}

interface VenueMetaGlobal {
  abbr: string
  ccf: string
  full: string
  count: number
  years: Record<string, unknown> | string[] | number[]
}
interface LibManifestGlobal {
  stats: { shardCount: number; totalPapers: number; citedPaperCount: number; citationDate: string }
  source: {
    indexBaseCdn?: string
    indexBaseRaw?: string
    shardBaseCdn?: string
    shardBaseRaw?: string
    blogsCdn?: string
    blogsRaw?: string
    apiBase?: string
  }
  venues: Record<string, VenueMetaGlobal>
}
interface LibTaxGlobal {
  leaves: { id: string; zh: string; g: string; gzh: string }[]
  groups: { id: string; zh: string }[]
}

declare global {
  interface Window {
    __LIB_MANIFEST__?: LibManifestGlobal
    __LIB_TAX__?: LibTaxGlobal
  }
}

interface Card {
  docIdx: number
  shardIdx: number
  row: number
  kind: number
  i: string
  t: string
  a: string
  y: number
  year: number
  v: string
  abbr: string
  ccf: string
  p: string
  tr: string
  aw: string[]
  pdf: string
  url: string
  ax: string | null
  c: number | null
  f: string[]
  s: number
  abSnippet?: string
  lab: string
  date: string
}

interface SearchFilters {
  kind?: string
  leafIds?: string[]
  groupIds?: string[]
  primaryOnly?: boolean
  venues?: string[]
  years?: number[]
  yearMin?: number
  yearMax?: number
  awardMask?: number
  mainOnly?: boolean
  requireAx?: boolean
  hasCit?: boolean
  sort?: string
}

interface LocalDigest {
  sampleN: number
  leafTop: { id: string; zh: string; n: number }[]
  venueTop: { v: string; n: number }[]
  yearMin: number
  yearMax: number
  avgCit: number | null
  citCoverage: number
}

interface DigestRef {
  ref: number
  i: number
  docIdx?: number
  id?: string | null
  title: string
  year: number
  venue: string
  kind: number
  ax: string | null
  url: string | null
  cit: number | null
  snippet?: string
}

interface StarEntry {
  k: string
  t: string
  a?: string
  v?: string
  abbr?: string
  ccf?: string
  y?: number
  pdf?: string
  ax?: string | null
  url?: string
  aw?: string[]
  p?: string
  f?: string[]
  c?: number | null
  kind?: number
  lab?: string
  date?: string
}

interface BlogItem {
  i: string
  src?: string
  lab?: string
  kind?: string
  t: string
  url: string
  d?: string
  ab?: string
  f?: string[]
  ax?: string | null
}

const MANIFEST = window.__LIB_MANIFEST__ || {
  stats: { shardCount: 0, totalPapers: 0, citedPaperCount: 0, citationDate: '' },
  source: {},
  venues: {},
}
const SOURCE = MANIFEST.source || {}
const API_BASE = (SOURCE.apiBase || 'https://biblio-api.hhxpoint.me').replace(/\/$/, '')
const TAX: LibTaxGlobal = window.__LIB_TAX__ || { leaves: [], groups: [] }
const VENUES_META = MANIFEST.venues || {}
const VENUE_KEYS = Object.keys(VENUES_META)
const VENUE_LOWER_MAP = new Map<string, string>()
for (const k of VENUE_KEYS) {
  VENUE_LOWER_MAP.set(k.toLowerCase(), k)
  const ab = (VENUES_META[k].abbr || '').toLowerCase()
  if (ab) VENUE_LOWER_MAP.set(ab, k)
}
const LEAF_ZH = new Map<string, string>()
const LEAF_G = new Map<string, string>()
for (const l of TAX.leaves) {
  LEAF_ZH.set(l.id, l.zh)
  LEAF_G.set(l.id, l.g)
}
const GROUP_ZH = new Map<string, string>(TAX.groups.map((g) => [g.id, g.zh]))

const ALL_YEARS: number[] = (() => {
  const s = new Set<number>()
  for (const v of Object.values(VENUES_META)) {
    const ys = v.years
    if (Array.isArray(ys)) ys.forEach((y) => s.add(Number(y)))
    else if (ys && typeof ys === 'object') Object.keys(ys).forEach((y) => s.add(Number(y)))
  }
  if (!s.size) for (let y = 2017; y <= 2026; y++) s.add(y)
  return [...s].filter((y) => y >= 1900 && y <= 2100).sort((a, b) => a - b)
})()
const MAX_YEAR = ALL_YEARS.length ? ALL_YEARS[ALL_YEARS.length - 1] : new Date().getFullYear()
const NOW_YEAR = Math.max(new Date().getFullYear(), MAX_YEAR)

const STAR_KEY = 'bibliotheca:stars:v1'
const AW_OPTIONS = [
  { mask: 1, label: 'Best / Outstanding', short: '最佳 / 杰出' },
  { mask: 2, label: 'Oral', short: 'Oral 口头报告' },
  { mask: 4, label: 'Spotlight / Highlight', short: 'Spotlight / 亮点' },
  { mask: 8, label: '任意奖项', short: '任意奖项' },
]

function byId<T extends HTMLElement = HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null
}
function mk<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  cls?: string,
  text?: string
): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (text !== undefined) el.textContent = text
  return el
}
function safeUrl(u: unknown): string | undefined {
  if (typeof u !== 'string' || !u) return undefined
  try {
    const parsed = new URL(u)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') return u
  } catch {
    return undefined
  }
  return undefined
}
function arxivPdfOf(ax?: string | null): string | undefined {
  return ax && String(ax).trim() ? `https://arxiv.org/pdf/${String(ax).trim()}` : undefined
}
function arxivAbsOf(ax?: string | null): string | undefined {
  return ax && String(ax).trim() ? `https://arxiv.org/abs/${String(ax).trim()}` : undefined
}
function arxivSearchOf(t: string): string {
  return `https://arxiv.org/search/?query=${encodeURIComponent(t)}&searchtype=title`
}
function fmtInt(n: number | null | undefined): string {
  return (n ?? 0).toLocaleString('zh-CN')
}
function leafLabel(id: string): string {
  return LEAF_ZH.get(id) || id
}

let toastTimer: number | undefined
function showToast(msg: string) {
  const t = byId('lib-toast')
  if (!t) return
  t.textContent = msg
  t.hidden = false
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => {
    t.hidden = true
  }, 3200)
}

function timeoutFetch(url: string, init: RequestInit = {}, ms = 12000): Promise<Response> {
  const ctrl = new AbortController()
  const timer = window.setTimeout(() => ctrl.abort(), ms)
  return fetch(url, { ...init, signal: ctrl.signal }).finally(() => window.clearTimeout(timer))
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime })
  const u = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = u
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  window.setTimeout(() => URL.revokeObjectURL(u), 3000)
}

/* ---------------- BibTeX ---------------- */
const BIB_STOP = new Set([
  'the', 'a', 'an', 'on', 'in', 'of', 'for', 'and', 'to', 'with', 'via', 'from', 'by', 'towards', 'toward', 'using',
])
function bibEscape(s: string): string {
  return s
    .replace(/[{}]/g, '')
    .replace(/\\/g, ' ')
    .replace(/%/g, '\\%')
    .replace(/&/g, '\\&')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
}
function bibKeyFor(t: string, a: string | undefined, y: number | undefined, seed: string): string {
  const firstAuthor = (a || '').split(';')[0].trim()
  const lastPart = firstAuthor.split(/\s+/).pop() || ''
  const surname = lastPart.replace(/[^A-Za-z]/g, '').toLowerCase() || 'anon'
  const words = t.toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter((w) => w && !BIB_STOP.has(w))
  const w0 = words[0] || seed.replace(/[^a-z0-9]/gi, '').slice(0, 8).toLowerCase() || 'work'
  return `${surname}${y || ''}${w0}`
}
function toBibtex(c: {
  t: string
  a?: string
  abbr?: string
  y?: number | string
  url?: string
  ax?: string | null
  pdf?: string
  kind?: number
  lab?: string
  date?: string
  p?: string
  i?: string
}): string {
  const kind = c.kind ?? 0
  const title = bibEscape(c.t || '')
  if (kind !== 0) {
    const key = bibKeyFor(c.t || '', c.lab || c.abbr || 'lab', Number(c.y) || undefined, c.i || '')
    const lines = [
      '@misc{' + key + ',',
      `  author = {${bibEscape(c.lab || c.abbr || 'Lab')}}`,
      `  title = {${title}}`,
      `  year = {${c.y || ''}}`,
    ]
    const u = safeUrl(c.url) || (arxivAbsOf(c.ax) || '')
    if (u) lines.push(`  url = {${u}}`)
    const note = `${c.lab || ''} ${kind === 2 ? 'Technical Report' : 'Blog'}${c.date ? ', ' + c.date : ''}`.trim()
    if (note) lines.push(`  note = {${bibEscape(note)}}`)
    lines.push('}')
    return lines.join(',\n').replace(',\n}', '\n}').replace(/,\n}/g, '\n}')
  }
  const key = bibKeyFor(c.t || '', c.a, Number(c.y) || undefined, c.i || '')
  const authors = (c.a || '').split(';').map((x) => x.trim()).filter(Boolean).map(bibEscape).join(' and ')
  const lines = ['@inproceedings{' + key + ',', `  title = {${title}}`]
  if (authors) lines.push(`  author = {${authors}}`)
  if (c.abbr) lines.push(`  booktitle = {${bibEscape(c.abbr)}}`)
  if (c.y) lines.push(`  year = {${c.y}}`)
  if (c.p && /^\d+[-–]\d+$/.test(c.p)) lines.push(`  pages = {${c.p}}`)
  const u = arxivAbsOf(c.ax) || safeUrl(c.url) || safeUrl(c.pdf)
  if (u) lines.push(`  url = {${u}}`)
  lines.push('}')
  return lines.join(',\n').replace(/,\n}/g, '\n}')
}

let currentBibText = ''
let currentBibName = 'bibliotheca.bib'
function openBibModal(bib: string, title: string, filename: string) {
  currentBibText = bib
  currentBibName = filename
  const modal = byId('lib-bib-modal')
  const pre = byId('lib-bib-modal-pre')
  const mt = byId('lib-bib-modal-title')
  if (pre) pre.textContent = bib
  if (mt) mt.textContent = title.length > 56 ? `BibTeX 引用 · ${title.slice(0, 56)}…` : `BibTeX 引用 · ${title}`
  if (modal) modal.hidden = false
}
function closeBibModal() {
  const modal = byId('lib-bib-modal')
  if (modal) modal.hidden = true
}

/* ---------------- Stars ---------------- */
type StarMap = Record<string, StarEntry>
function loadStars(): StarMap {
  try {
    const raw = localStorage.getItem(STAR_KEY)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    if (Array.isArray(parsed)) {
      const out: StarMap = {}
      for (const item of parsed) {
        if (item && typeof item === 'object') {
          const k = String(item.i || item.k || '')
          if (k) out[k] = { k, ...item } as StarEntry
        }
      }
      return out
    }
    if (parsed && typeof parsed === 'object') {
      const out: StarMap = {}
      for (const [k, v] of Object.entries(parsed as Record<string, Partial<StarEntry>>)) {
        if (v && typeof v === 'object') out[k] = { k, ...v } as StarEntry
      }
      return out
    }
  } catch {
    /* ignore corrupt storage */
  }
  return {}
}
let stars: StarMap = loadStars()
function saveStars() {
  try {
    localStorage.setItem(STAR_KEY, JSON.stringify(stars))
  } catch {
    showToast('星标保存失败：浏览器存储已满或被禁用')
  }
  const cnt = byId('lib-star-count')
  if (cnt) cnt.textContent = String(Object.keys(stars).length)
}
function starKeyOfCard(c: Card): string {
  return c.i || `doc-${c.docIdx}`
}
function cardToStar(c: Card): StarEntry {
  return {
    k: starKeyOfCard(c), t: c.t, a: c.a, v: c.v, abbr: c.abbr, ccf: c.ccf, y: c.y || c.year,
    pdf: c.pdf, ax: c.ax, url: c.url, aw: c.aw, p: c.p, f: c.f, c: c.c,
    kind: c.kind, lab: c.lab, date: c.date,
  }
}
function starToCard(e: StarEntry): Card {
  return {
    docIdx: -1, shardIdx: -1, row: -1, kind: e.kind ?? 0, i: e.k, t: e.t || '',
    a: e.a || '', y: e.y || 0, year: e.y || 0, v: e.v || '', abbr: e.abbr || (e.lab || 'STAR'),
    ccf: e.ccf || '', p: e.p || '', tr: '', aw: Array.isArray(e.aw) ? e.aw : [],
    pdf: e.pdf || '', url: e.url || '', ax: e.ax || null, c: typeof e.c === 'number' ? e.c : null,
    f: Array.isArray(e.f) ? e.f : [], s: 1, lab: e.lab || '', date: e.date || '',
  }
}
function toggleStarByKey(k: string, snapshot?: StarEntry) {
  if (stars[k]) {
    delete stars[k]
    showToast('已取消星标')
  } else {
    stars[k] = snapshot || { k, t: k }
    showToast('已加入星标收藏')
  }
  saveStars()
  syncStarButtons(k)
  if (state.onlyStar) renderStarResults()
}
function syncStarButtons(onlyKey?: string) {
  document.querySelectorAll<HTMLElement>('[data-star-toggle]').forEach((btn) => {
    const k = btn.getAttribute('data-star-toggle') || ''
    if (onlyKey !== undefined && k !== onlyKey) return
    const on = !!stars[k]
    btn.classList.toggle('is-starred', on)
    btn.setAttribute('aria-pressed', on ? 'true' : 'false')
    btn.title = on ? '取消星标' : '加入星标'
  })
}

/* ---------------- State ---------------- */
const state = {
  q: '',
  kind: 'all',
  leaves: new Set<string>(),
  primaryOnly: false,
  venues: new Set<string>(),
  years: new Set<number>(),
  ccf: 'all',
  awardMask: 0,
  mainOnly: false,
  requireAx: false,
  hasCit: false,
  onlyStar: false,
  sort: 'rel',
  pageSize: 20,
  page: 1,
}

const bench = {
  worker: null as Worker | null,
  localReady: false,
  vecReady: false,
  bundleFailed: false,
  cloudState: 'checking' as 'checking' | 'up' | 'down',
  gen: 0,
  cloudRenderedGen: -1,
  currentHasMore: false,
  currentCountApprox: null as number | null,
  currentCards: [] as Card[],
  renderedMode: 'local' as 'local' | 'cloud' | 'star' | 'ssr',
  hasRenderedOnce: false,
  nextHydReq: 1,
  nextDigestReq: 1,
  nextAbsReq: 1,
  nextRagSeq: 1,
  nextSearchId: 1,
  lastSearchFilters: {} as SearchFilters,
  lastSearchQ: '',
}
const pendingLocalSearch = new Map<number, { gen: number }>()
const pendingHydrate = new Map<number, { gen: number; tookMs?: number; embedMs?: number; cached?: boolean; hasMore: boolean }>()
const pendingDigest = new Map<number, { ragSeq: number; qLabel: string; localLabel?: string }>()
const pendingAbs = new Map<number, { holder: HTMLElement; fallback?: string }>()
const cardRegistry = new Map<string, Card>()

function leafIdsOfGroup(gid: string): string[] {
  return TAX.leaves.filter((l) => l.g === gid).map((l) => l.id)
}

function isTrivialFilter(f: SearchFilters, q: string): boolean {
  return (
    !q.trim() &&
    !(f.venues && f.venues.length) &&
    !(f.years && f.years.length) &&
    !f.yearMin &&
    !f.awardMask &&
    !(f.leafIds && f.leafIds.length) &&
    !(f.groupIds && f.groupIds.length) &&
    (!f.kind || f.kind === 'all') &&
    !f.mainOnly && !f.requireAx && !f.hasCit
  )
}

function buildFilters(): SearchFilters {
  const f: SearchFilters = { sort: state.sort }
  if (state.kind !== 'all') f.kind = state.kind
  if (state.leaves.size) f.leafIds = [...state.leaves]
  if (state.primaryOnly) f.primaryOnly = true
  if (state.venues.size) {
    f.venues = [...state.venues]
  } else if (state.ccf !== 'all') {
    f.venues = VENUE_KEYS.filter((k) => (VENUES_META[k].ccf || '') === state.ccf)
  }
  if (state.years.size) f.years = [...state.years]
  if (state.awardMask) f.awardMask = state.awardMask
  if (state.mainOnly) f.mainOnly = true
  if (state.requireAx) f.requireAx = true
  if (state.hasCit) f.hasCit = true
  if (isTrivialFilter(f, state.q)) f.yearMin = 1900
  return f
}

function syncUrl() {
  try {
    const u = new URL(location.href)
    const p = u.searchParams
    const setOrDel = (k: string, v: string | null | undefined) => {
      if (v) p.set(k, v)
      else p.delete(k)
    }
    setOrDel('q', state.q)
    setOrDel('kind', state.kind !== 'all' ? state.kind : '')
    setOrDel('leaf', [...state.leaves].join(','))
    setOrDel('v', [...state.venues].join(','))
    setOrDel('y', [...state.years].sort((a, b) => a - b).join(','))
    setOrDel('aw', state.awardMask ? String(state.awardMask) : '')
    setOrDel('sort', state.sort !== 'rel' ? state.sort : '')
    setOrDel('page', state.page > 1 ? String(state.page) : '')
    setOrDel('po', state.primaryOnly ? '1' : '')
    setOrDel('main', state.mainOnly ? '1' : '')
    setOrDel('ax', state.requireAx ? '1' : '')
    setOrDel('cit', state.hasCit ? '1' : '')
    history.replaceState(null, '', u.toString())
  } catch {
    /* ignore history errors */
  }
}

function restoreUrl() {
  try {
    const p = new URL(location.href).searchParams
    state.q = p.get('q') || ''
    const kind = p.get('kind') || 'all'
    if (['all', 'paper', 'frontier', 'blog', 'report'].includes(kind)) state.kind = kind
    for (const l of (p.get('leaf') || '').split(',').filter(Boolean)) {
      if (LEAF_ZH.has(l)) state.leaves.add(l)
    }
    for (const v of (p.get('v') || '').split(',').filter(Boolean)) {
      const k = VENUE_LOWER_MAP.get(v.toLowerCase())
      if (k) state.venues.add(k)
    }
    for (const y of (p.get('y') || '').split(',').filter(Boolean)) {
      const n = Number(y)
      if (n >= 1900 && n <= 2100) state.years.add(n)
    }
    state.awardMask = Math.max(0, Math.min(15, Number(p.get('aw')) || 0))
    const sort = p.get('sort') || 'rel'
    if (['rel', 'cit', 'citYear', 'date'].includes(sort)) state.sort = sort
    state.page = Math.max(1, Number(p.get('page')) || 1)
    state.primaryOnly = p.get('po') === '1'
    state.mainOnly = p.get('main') === '1'
    state.requireAx = p.get('ax') === '1'
    state.hasCit = p.get('cit') === '1'
  } catch {
    /* ignore */
  }
}

/* ---------------- Filter UI ---------------- */
const venuePillBtns = new Map<string, HTMLButtonElement>()
const yearPillBtns = new Map<number, HTMLButtonElement>()
const awPillBtns = new Map<number, HTMLButtonElement>()

function buildFilterPills() {
  const vWrap = byId('lib-venue-pills')
  if (vWrap) {
    vWrap.textContent = ''
    for (const k of VENUE_KEYS) {
      const vm = VENUES_META[k]
      const b = mk('button', 'lib-pill-btn', `${vm.abbr || k.toUpperCase()} `)
      b.type = 'button'
      b.setAttribute('aria-pressed', 'false')
      const sm = mk('small', '', fmtInt(vm.count))
      b.appendChild(sm)
      b.dataset.venueKey = k
      b.addEventListener('click', () => {
        if (state.venues.has(k)) state.venues.delete(k)
        else state.venues.add(k)
        state.page = 1
        syncFilterUi()
        runSearch()
      })
      venuePillBtns.set(k, b)
      vWrap.appendChild(b)
    }
  }

  const yWrap = byId('lib-year-chips')
  if (yWrap) {
    yWrap.textContent = ''
    for (const y of [...ALL_YEARS].reverse()) {
      const b = mk('button', 'lib-pill-btn', String(y))
      b.type = 'button'
      b.setAttribute('aria-pressed', 'false')
      b.dataset.year = String(y)
      b.addEventListener('click', () => {
        if (state.years.has(y)) state.years.delete(y)
        else state.years.add(y)
        state.page = 1
        syncFilterUi()
        runSearch()
      })
      yearPillBtns.set(y, b)
      yWrap.appendChild(b)
    }
  }

  const aWrap = byId('lib-aw-pills')
  if (aWrap) {
    aWrap.textContent = ''
    for (const o of AW_OPTIONS) {
      const b = mk('button', 'lib-pill-btn lib-pill-btn--aw', o.short)
      b.type = 'button'
      b.setAttribute('aria-pressed', 'false')
      b.addEventListener('click', () => {
        state.awardMask ^= o.mask
        state.page = 1
        syncFilterUi()
        runSearch()
      })
      awPillBtns.set(o.mask, b)
      aWrap.appendChild(b)
    }
  }
}

function syncFilterUi() {
  const qInput = byId<HTMLInputElement>('lib-q')
  if (qInput && qInput.value !== state.q) qInput.value = state.q
  const kindSel = byId<HTMLSelectElement>('lib-kind')
  if (kindSel && kindSel.value !== state.kind) kindSel.value = state.kind
  const ccfSel = byId<HTMLSelectElement>('lib-ccf')
  if (ccfSel) ccfSel.value = state.ccf
  const sortSel = byId<HTMLSelectElement>('lib-sort')
  if (sortSel) sortSel.value = state.sort
  const sizeSel = byId<HTMLSelectElement>('lib-page-size')
  if (sizeSel) sizeSel.value = String(state.pageSize)

  const setCheck = (id: string, val: boolean) => {
    const el = byId<HTMLInputElement>(id)
    if (el) el.checked = val
  }
  setCheck('lib-primary-only', state.primaryOnly)
  setCheck('lib-main-only', state.mainOnly)
  setCheck('lib-only-ax', state.requireAx)
  setCheck('lib-has-cit', state.hasCit)
  setCheck('lib-only-star', state.onlyStar)

  for (const [k, btn] of venuePillBtns) {
    const on = state.venues.has(k)
    btn.setAttribute('aria-pressed', on ? 'true' : 'false')
    btn.classList.toggle('is-active', on)
    const vm = VENUES_META[k]
    const dimByCcf = state.ccf !== 'all' && (vm.ccf || '') !== state.ccf
    btn.style.opacity = dimByCcf ? '0.45' : ''
  }
  for (const [y, btn] of yearPillBtns) {
    const on = state.years.has(y)
    btn.setAttribute('aria-pressed', on ? 'true' : 'false')
    btn.classList.toggle('is-active', on)
  }
  for (const [m, btn] of awPillBtns) {
    const on = !!(state.awardMask & m)
    btn.setAttribute('aria-pressed', on ? 'true' : 'false')
    btn.classList.toggle('is-active', on)
  }

  document.querySelectorAll<HTMLInputElement>('.lib-leaf-check').forEach((cb) => {
    cb.checked = state.leaves.has(cb.value)
  })
  document.querySelectorAll<HTMLElement>('[data-leaf-card]').forEach((cardEl) => {
    cardEl.classList.toggle('is-selected', state.leaves.has(cardEl.getAttribute('data-leaf-card') || ''))
  })

  const leafCnt = byId('lib-leaf-sel-count')
  if (leafCnt) leafCnt.textContent = state.leaves.size ? `已选 ${state.leaves.size} 个方向` : '未限定方向'
  const vCnt = byId('lib-venue-count')
  if (vCnt) {
    vCnt.textContent = state.venues.size
      ? `已选 ${state.venues.size}/${VENUE_KEYS.length}`
      : state.ccf !== 'all'
        ? `CCF-${state.ccf} 全部`
        : '全部'
  }
  renderActiveChips()
}

function renderActiveChips() {
  const wrap = byId('lib-active-filters')
  if (!wrap) return
  wrap.textContent = ''
  const addChip = (label: string, onRemove: () => void) => {
    const b = mk('button', 'lib-active-chip', `${label} ×`)
    b.type = 'button'
    b.addEventListener('click', () => {
      onRemove()
      state.page = 1
      syncFilterUi()
      runSearch()
    })
    wrap.appendChild(b)
  }
  if (state.q) addChip(`关键词：${state.q.slice(0, 24)}`, () => { state.q = '' })
  for (const l of state.leaves) addChip(leafLabel(l), () => { state.leaves.delete(l) })
  for (const v of state.venues) addChip(`会议 ${VENUES_META[v]?.abbr || v}`, () => { state.venues.delete(v) })
  for (const y of state.years) addChip(`年份 ${y}`, () => { state.years.delete(y) })
  for (const o of AW_OPTIONS) {
    if (state.awardMask & o.mask) addChip(o.short, () => { state.awardMask &= ~o.mask })
  }
  if (state.kind !== 'all') {
    const kl: Record<string, string> = { paper: '仅正式论文', frontier: '仅前沿内容', blog: '仅技术博客', report: '仅技术报告' }
    addChip(kl[state.kind] || state.kind, () => { state.kind = 'all' })
  }
  if (state.primaryOnly) addChip('仅主方向标签', () => { state.primaryOnly = false })
  if (state.mainOnly) addChip('仅主轨道', () => { state.mainOnly = false })
  if (state.requireAx) addChip('仅 arXiv 直读', () => { state.requireAx = false })
  if (state.hasCit) addChip('仅已收录引用', () => { state.hasCit = false })
  if (state.onlyStar) addChip('仅星标收藏', () => { state.onlyStar = false })
}

/* ---------------- Card rendering ---------------- */
function citYears(y: number): number {
  return Math.max(1, NOW_YEAR - (y || NOW_YEAR) + 1)
}

function starSvg(): SVGSVGElement {
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('fill', 'none')
  svg.setAttribute('stroke', 'currentColor')
  svg.setAttribute('stroke-width', '1.6')
  const p = document.createElementNS(ns, 'path')
  p.setAttribute('d', 'M12 3.2l2.7 5.5 6.1.9-4.4 4.3 1 6.1L12 17.1 6.6 20l1-6.1-4.4-4.3 6.1-.9L12 3.2z')
  svg.appendChild(p)
  return svg
}

function makeMiniLink(label: string, href: string, primary = false, download = false): HTMLAnchorElement {
  const a = mk('a', primary ? 'lib-mini-btn is-primary' : 'lib-mini-btn', label)
  a.href = href
  a.target = '_blank'
  a.rel = 'noopener noreferrer'
  if (download) a.download = ''
  return a
}
function makeMiniBtn(label: string, cls = ''): HTMLButtonElement {
  const b = mk('button', `lib-mini-btn${cls ? ' ' + cls : ''}`, label)
  b.type = 'button'
  return b
}

function renderCard(c: Card, highlight = false): HTMLElement {
  const art = mk('article', `lib-pcard${c.kind !== 0 ? ' lib-pcard--blog' : ''}${highlight ? ' is-highlight' : ''}`)
  const regKey = `${c.kind}-${c.i}-${c.docIdx}`
  cardRegistry.set(regKey, c)
  art.dataset.regKey = regKey
  art.dataset.docIdx = String(c.docIdx)

  const metaCol = mk('div', 'lib-pc-meta')
  metaCol.appendChild(mk('span', 'lib-pc-venue', c.abbr || (c.lab || '—')))
  metaCol.appendChild(mk('span', 'lib-pc-year', String(c.y || c.year || '')))
  if (c.kind === 0 && c.ccf) metaCol.appendChild(mk('span', `lib-pc-ccf${c.ccf === 'A' ? ' is-a' : ''}`, `CCF-${c.ccf}`))
  else if (c.kind !== 0) metaCol.appendChild(mk('span', 'lib-pc-ccf', c.kind === 2 ? '开源报告' : '实验室博客'))
  art.appendChild(metaCol)

  const body = mk('div', 'lib-pc-body')
  const h3 = mk('h3', 'lib-pc-title')
  const axPdf = arxivPdfOf(c.ax)
  const readHref = c.kind === 0
    ? safeUrl(axPdf || c.pdf || c.url) || arxivSearchOf(c.t)
    : safeUrl(c.url || axPdf || '') || arxivSearchOf(c.t)
  const titleA = mk('a', '', c.t)
  titleA.href = readHref
  titleA.target = '_blank'
  titleA.rel = 'noopener noreferrer'
  h3.appendChild(titleA)
  body.appendChild(h3)

  if (c.a) {
    const authors = c.a.split(';').map((x) => x.trim()).filter(Boolean)
    const shown = authors.slice(0, 8).join(', ') + (authors.length > 8 ? ' et al.' : '')
    body.appendChild(mk('p', 'lib-pc-authors', shown))
  } else if (c.abSnippet && c.kind !== 0) {
    body.appendChild(mk('p', 'lib-pc-authors', c.abSnippet.slice(0, 160)))
  }

  const tagRow = mk('div', 'lib-tag-row')
  if (c.kind !== 0) tagRow.appendChild(mk('span', 'lib-tag lib-tag--kind', c.kind === 2 ? '技术报告' : '技术博客'))
  for (const aw of (c.aw || []).slice(0, 4)) {
    tagRow.appendChild(mk('span', 'lib-tag lib-tag--aw', String(aw)))
  }
  if (c.p && c.p !== c.abbr) tagRow.appendChild(mk('span', 'lib-tag', c.p))
  if (c.tr) tagRow.appendChild(mk('span', 'lib-tag lib-tag--tr', c.tr))
  for (const fid of (c.f || []).slice(0, 4)) {
    if (!fid) continue
    const chip = mk('button', 'lib-leaf-chip', leafLabel(fid))
    chip.type = 'button'
    chip.setAttribute('data-leaf-chip', fid)
    chip.title = `按细分方向「${leafLabel(fid)}」检索`
    tagRow.appendChild(chip)
  }
  if (c.kind === 0) {
    if (typeof c.c === 'number' && c.c >= 0) {
      const cit = mk('span', 'lib-cit-badge')
      cit.title = 'OpenAlex 单一 work 被引次数（不跨源累加）'
      cit.appendChild(mk('b', '', fmtInt(c.c)))
      cit.appendChild(document.createTextNode(' 被引 '))
      cit.appendChild(mk('span', 'lib-cit-yr', `· 年均 ${(c.c / citYears(c.y || c.year)).toFixed(1)}`))
      tagRow.appendChild(cit)
    } else {
      tagRow.appendChild(mk('span', 'lib-cit-badge is-na', '引用未收录'))
    }
  }
  body.appendChild(tagRow)

  const actions = mk('div', 'lib-pc-actions')
  if (c.kind === 0) {
    if (axPdf || c.pdf) {
      actions.appendChild(makeMiniLink('阅读 PDF ↗', (axPdf || safeUrl(c.pdf))!, true))
      actions.appendChild(makeMiniLink('下载', (axPdf || safeUrl(c.pdf))!, false, true))
    } else {
      actions.appendChild(makeMiniLink('arXiv 检索 ↗', arxivSearchOf(c.t), true))
    }
    const absUrl = arxivAbsOf(c.ax)
    if (absUrl) actions.appendChild(makeMiniLink('arXiv', absUrl))
    const home = safeUrl(c.url)
    if (home && home !== (axPdf || c.pdf)) actions.appendChild(makeMiniLink('论文主页', home))
  } else {
    const orig = safeUrl(c.url)
    if (orig) actions.appendChild(makeMiniLink('阅读原文 ↗', orig, true))
    if (axPdf) actions.appendChild(makeMiniLink('阅读 PDF ↗', axPdf))
  }

  const absBtn = makeMiniBtn('摘要')
  absBtn.setAttribute('data-abs-toggle', regKey)
  absBtn.setAttribute('aria-expanded', 'false')
  actions.appendChild(absBtn)

  const starBtn = makeMiniBtn('', 'lib-star-btn')
  starBtn.setAttribute('data-star-toggle', starKeyOfCard(c))
  starBtn.setAttribute('aria-label', '星标收藏')
  starBtn.appendChild(starSvg())
  const sk = starKeyOfCard(c)
  if (stars[sk]) {
    starBtn.classList.add('is-starred')
    starBtn.setAttribute('aria-pressed', 'true')
  } else {
    starBtn.setAttribute('aria-pressed', 'false')
  }
  actions.appendChild(starBtn)

  const bibBtn = makeMiniBtn('引用')
  bibBtn.setAttribute('data-bib-open', regKey)
  actions.appendChild(bibBtn)

  body.appendChild(actions)

  const absHolder = mk('div', 'lib-pc-abs')
  absHolder.setAttribute('data-abs-holder', regKey)
  absHolder.hidden = true
  if (c.abSnippet) absHolder.dataset.prefilled = c.abSnippet
  body.appendChild(absHolder)
  art.appendChild(body)

  return art
}

function renderCardsInto(container: HTMLElement, cards: Card[], emptyText: string) {
  container.textContent = ''
  if (!cards.length) {
    const box = mk('div', 'lib-pc-abs')
    box.style.margin = '18px 0'
    box.style.borderLeftWidth = '3px'
    box.textContent = emptyText
    container.appendChild(box)
    return
  }
  const frag = document.createDocumentFragment()
  for (const c of cards) frag.appendChild(renderCard(c))
  container.appendChild(frag)
}

function renderPagination(container: HTMLElement | null, page: number, hasMore: boolean, countApprox: number | null, attrName: string) {
  if (!container) return
  container.textContent = ''
  const mkPgBtn = (label: string, targetPage: number | null, opts: { current?: boolean; disabled?: boolean } = {}) => {
    const b = mk('button', 'lib-page-btn', label)
    b.type = 'button'
    if (opts.current) b.setAttribute('aria-current', 'page')
    if (opts.disabled || targetPage === null) b.disabled = true
    if (targetPage !== null) b.setAttribute(attrName, String(targetPage))
    return b
  }
  container.appendChild(mkPgBtn('上一页', page > 1 ? page - 1 : null, { disabled: page <= 1 }))
  const pages = new Set<number>([1, page])
  if (page > 2) pages.add(page - 1)
  if (hasMore) pages.add(page + 1)
  if (countApprox !== null) {
    const maxP = Math.max(1, Math.ceil(countApprox / state.pageSize))
    pages.add(maxP)
  }
  const sorted = [...pages].filter((p) => p >= 1).sort((a, b) => a - b)
  let prev = 0
  for (const p of sorted) {
    if (prev && p - prev > 1) container.appendChild(mk('span', 'lib-muted-hint', '…'))
    container.appendChild(mkPgBtn(String(p), p, { current: p === page }))
    prev = p
  }
  container.appendChild(mkPgBtn('下一页', hasMore ? page + 1 : null, { disabled: !hasMore }))
}

/* ---------------- Worker & Search ---------------- */
function setLoadStatus(kind: 'loading' | 'done' | 'error', text: string, pctText: string, pct: number) {
  const dot = byId('lib-status-dot')
  if (dot) {
    dot.classList.toggle('is-loading', kind === 'loading')
    dot.classList.toggle('is-done', kind === 'done')
  }
  const st = byId('lib-load-status')
  if (st) st.textContent = text
  const pt = byId('lib-load-pct')
  if (pt) pt.textContent = pctText
  const bar = byId('lib-load-bar')
  if (bar) bar.style.width = `${Math.max(3, Math.min(100, pct))}%`
}

function updateCloudBadge() {
  const badge = byId('lib-cloud-badge')
  if (badge) {
    badge.classList.remove('is-up', 'is-down', 'is-unknown')
    if (bench.cloudState === 'up') {
      badge.classList.add('is-up')
      badge.textContent = '云端在线'
    } else if (bench.cloudState === 'down') {
      badge.classList.add('is-down')
      badge.textContent = '云端不可用'
    } else {
      badge.classList.add('is-unknown')
      badge.textContent = '云端探测中'
    }
  }
}

function setModeBadge(text: string) {
  const m = byId('lib-mode-badge')
  if (m) m.textContent = text
}

function ensureWorker(): Worker | null {
  if (bench.worker) return bench.worker
  try {
    const w = new Worker(new URL('./lib/library-search.worker.mjs', import.meta.url), { type: 'module' })
    bench.worker = w
    w.onmessage = onWorkerMessage
    w.onerror = (e) => {
      bench.bundleFailed = true
      setLoadStatus('error', '本地检索 Worker 运行异常（可重试）', '异常', 100)
      console.error('[library] worker error', e)
    }
    const venuesMeta: Record<string, { abbr: string; ccf: string }> = {}
    for (const [k, v] of Object.entries(VENUES_META)) venuesMeta[k] = { abbr: v.abbr, ccf: v.ccf }
    const apiBase = (SOURCE.apiBase || '').replace(/\/$/, '')
    const siteOrigin = window.location.origin
    w.postMessage({
      type: 'init',
      indexBases: [
        `${siteOrigin}/library-index`,
        apiBase ? `${apiBase}/index` : '',
        SOURCE.indexBaseCdn || '',
        (SOURCE.indexBaseCdn || '').replace('cdn.jsdelivr.net', 'fastly.jsdelivr.net'),
        SOURCE.indexBaseRaw || '',
      ].filter(Boolean),
      shardBases: [
        `${siteOrigin}/library-shards`,
        apiBase ? `${apiBase}/shard` : '',
        SOURCE.shardBaseCdn || '',
        (SOURCE.shardBaseCdn || '').replace('cdn.jsdelivr.net', 'fastly.jsdelivr.net'),
        SOURCE.shardBaseRaw || '',
      ].filter(Boolean),
      blogsUrls: [
        `${siteOrigin}/library-index/blogs.json`,
        apiBase ? `${apiBase}/file/blogs.json` : '',
        SOURCE.blogsCdn || '',
        SOURCE.blogsRaw || '',
      ].filter(Boolean),
      venuesMeta,
    })
  } catch (err) {
    console.error('[library] failed to create worker', err)
    setLoadStatus('error', '浏览器不支持 Web Worker，本地离线索引无法启动', '不可用', 0)
  }
  return bench.worker
}

function onWorkerMessage(ev: MessageEvent) {
  const msg = ev.data || {}
  if (msg.type === 'progress') {
    if (msg.phase === 'manifest') {
      setLoadStatus('loading', msg.text || '正在读取离线索引清单…', '准备中', 5)
    } else if (msg.phase === 'core') {
      const total = Math.max(1, Number(msg.total) || 1)
      const loaded = Number(msg.loaded) || 0
      const pct = Math.min(96, Math.round((loaded / total) * 92) + 6)
      const mb = msg.bytes ? ` · 已下载 ${(msg.bytes / 1048576).toFixed(1)} MB` : ''
      setLoadStatus('loading', `正在加载本地离线混合索引${mb}`, `${loaded}/${total} 部分`, pct)
    } else if (msg.phase === 'ready') {
      bench.localReady = true
      bench.bundleFailed = false
      const cnt = Number(msg.count) || MANIFEST.stats.totalPapers || 0
      const vecNote = msg.vecReady === false ? '（BM25/筛选即时可用，向量精排后台补载中）' : '（BM25 + 向量混合检索）'
      if (msg.vecReady !== false) bench.vecReady = true
      setLoadStatus('done', `本地离线索引已就绪 · ${fmtInt(cnt)} 条文献${vecNote} · 断网/云端宕机均可检索`, msg.vecReady === false ? 'BM25 就绪' : '就绪', 100)
      if (!bench.hasRenderedOnce && !state.onlyStar) runSearch()
    } else if (msg.phase === 'vec-progress') {
      if (!bench.vecReady) {
        const total = Math.max(1, Number(msg.total) || 1)
        const loaded = Number(msg.loaded) || 0
        setLoadStatus('done', `本地离线索引已就绪 · BM25/筛选可用 · 向量精排后台补载中（${loaded}/${total}）`, `${loaded}/${total} 向量包`, 100)
      }
    } else if (msg.phase === 'vec-ready') {
      bench.vecReady = true
      const cnt = Number(msg.count) || MANIFEST.stats.totalPapers || 0
      setLoadStatus('done', `本地离线索引已就绪 · ${fmtInt(cnt)} 条文献（BM25 + 向量混合检索全部就绪）· 断网/云端宕机均可检索`, '就绪', 100)
      if (bench.renderedMode === 'local' && !state.onlyStar && bench.hasRenderedOnce && bench.worker) {
        const gen = bench.gen
        pendingLocalSearch.set(gen, { gen })
        bench.worker.postMessage({
          type: 'search',
          reqId: gen,
          q: state.q,
          filters: buildFilters(),
          offset: (state.page - 1) * state.pageSize,
          limit: state.pageSize,
          includeDigest: false,
        })
      }
    } else if (msg.phase === 'error') {
      bench.bundleFailed = true
      setLoadStatus('error', `本地离线索引拉取失败：${msg.error || '网络受限'}（更改查询会自动重试）`, '失败', 100)
      const sum = byId('lib-result-summary')
      if (sum) sum.textContent = '本地离线索引拉取失败；可切换网络后点「重试云端」旁的状态文字重试，或先浏览静态名录。'
    }
  } else if (msg.type === 'result') {
    const pend = pendingLocalSearch.get(Number(msg.reqId))
    if (pend) pendingLocalSearch.delete(Number(msg.reqId))
    if (!pend || pend.gen !== bench.gen) return
    const cards: Card[] = Array.isArray(msg.hits) ? msg.hits : []
    bench.currentHasMore = !!msg.hasMore
    bench.currentCountApprox = msg.countApprox != null ? Number(msg.countApprox) : null
    if (bench.cloudRenderedGen !== pend.gen) {
      bench.currentCards = cards
      bench.renderedMode = 'local'
      bench.hasRenderedOnce = true
      renderSearchResults(cards, 'local', msg.tookMs, msg.meta || {}, null)
    }
  } else if (msg.type === 'hydrated') {
    const reqId = Number(msg.reqId)
    const pend = pendingHydrate.get(reqId)
    if (pend) pendingHydrate.delete(reqId)
    if (!pend || pend.gen !== bench.gen) return
    const cards: Card[] = Array.isArray(msg.hits) ? msg.hits : []
    if (!cards.length) return
    bench.cloudRenderedGen = pend.gen
    bench.currentCards = cards
    bench.renderedMode = 'cloud'
    bench.hasRenderedOnce = true
    bench.currentHasMore = pend.hasMore
    renderSearchResults(cards, 'cloud', pend.tookMs, {}, pend)
  } else if (msg.type === 'digest') {
    const pend = pendingDigest.get(Number(msg.reqId))
    if (pend) pendingDigest.delete(Number(msg.reqId))
    if (!pend || pend.ragSeq !== activeRagSeq) return
    renderLocalDigest(msg.digest || null, msg.digestRefs || [], pend.qLabel, pend.localLabel || '本地离线统计综述 · 代码统计非大模型生成')
    const ragPanel = byId('lib-rag-panel')
    if (cloudRagInFlight) {
      const modeNow = byId('lib-rag-mode')
      if (modeNow && !modeNow.classList.contains('is-rag')) modeNow.textContent = '本地统计预览（非大模型）· 云端综述生成中…'
      if (ragPanel && ragPanel.dataset.ragState !== 'done') ragPanel.dataset.ragState = 'cloud-loading'
      return
    }
    if (ragPanel && ragPanel.dataset.ragState !== 'done') ragPanel.dataset.ragState = 'done'
    const ragBtn = byId<HTMLButtonElement>('lib-rag-btn')
    if (ragBtn) ragBtn.disabled = false
  } else if (msg.type === 'abstract') {
    const pend = pendingAbs.get(Number(msg.reqId))
    if (pend) pendingAbs.delete(Number(msg.reqId))
    if (!pend) return
    pend.holder.dataset.loaded = '1'
    const ab = (msg.ab && String(msg.ab).trim()) || pend.fallback || ''
    pend.holder.textContent = ab || '数据仓暂未收录该篇摘要，可点击「阅读 PDF」或「arXiv」查看原文。'
  } else if (msg.type === 'error') {
    const pend = pendingLocalSearch.get(Number(msg.reqId))
    if (pend) pendingLocalSearch.delete(Number(msg.reqId))
    if (pend && pend.gen === bench.gen) {
      const sum = byId('lib-result-summary')
      if (sum) sum.textContent = `本地检索出错：${msg.error || '未知错误'}（可重试或点「重置全部筛选」）`
    }
  }
}

function renderSearchResults(
  cards: Card[],
  mode: 'local' | 'cloud' | 'star',
  tookMs: number | undefined,
  meta: Record<string, unknown>,
  extra: { tookMs?: number; embedMs?: number; cached?: boolean } | null
) {
  const box = byId('lib-results')
  if (!box) return
  renderCardsInto(box, cards, '没有符合当前筛选与关键词的结果。可放宽方向/会议/年份条件，或点击「重置全部筛选」。')
  fillPrintList()
  syncStarButtons()

  const sum = byId('lib-result-summary')
  if (sum) {
    const parts: string[] = []
    if (state.onlyStar || mode === 'star') {
      parts.push(`星标收藏视图 · 本页 ${cards.length} 条`)
    } else if (mode === 'cloud') {
      parts.push(`云端 bge-m3 实时向量混合检索 · 本页 ${cards.length} 条`)
      if (typeof tookMs === 'number') parts.push(`云端检索 ${Math.round(tookMs)} ms${extra?.embedMs != null ? `（编码 ${Math.round(extra.embedMs)} ms）` : ''}${extra?.cached ? ' · 命中缓存' : ''}`)
    } else {
      parts.push(`${bench.vecReady ? '本地离线混合检索' : bench.localReady ? '本地离线检索（BM25 · 向量补载中）' : '本地检索'} · 本页 ${cards.length} 条`)
      if (typeof tookMs === 'number') parts.push(`耗时 ${tookMs} ms`)
      if (meta && typeof meta.bm25Candidates === 'number') {
        parts.push(`BM25 候选 ${meta.bm25Candidates} / 向量候选 ${Number(meta.vecCandidates) || 0}`)
      }
    }
    if (bench.currentCountApprox !== null) {
      parts.push(`精确命中 ${fmtInt(bench.currentCountApprox)} 条`)
    } else if (state.sort !== 'rel' && !isTrivialFilter(buildFilters(), state.q) && state.q.trim()) {
      parts.push('按候选池内排序')
    }
    parts.push(`第 ${state.page} 页`)
    sum.textContent = parts.join(' · ')
  }

  if (mode === 'cloud') setModeBadge('云端混合检索 · 本地随时兜底')
  else if (mode === 'star') setModeBadge('星标收藏（本地存储）')
  else setModeBadge(bench.cloudState === 'down' ? '本地离线兜底检索（云端不可用）' : '本地离线混合检索')

  renderPagination(byId('lib-pagination'), state.page, bench.currentHasMore, bench.currentCountApprox, 'data-page-go')
  fillPrintList()
}

async function fetchCloudSearchForGen(gen: number, q: string, filters: SearchFilters, offset: number, limit: number) {
  if (offset + limit + 1 > 300) return
  try {
    const res = await timeoutFetch(`${API_BASE}/search`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ q, filters, topK: Math.min(300, offset + limit + 1), hydrateCount: Math.min(24, offset + limit) }),
    }, 18000)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const j = await res.json()
    if (gen !== bench.gen) return
    if (!j || !Array.isArray(j.hits) || j.mode === 'error') throw new Error('bad payload')
    bench.cloudState = 'up'
    updateCloudBadge()
    if (Array.isArray(j.cards) && j.cards.length >= offset + limit) {
      const rawPage = j.cards.slice(offset, offset + limit).filter(Boolean) as Card[]
      if (rawPage.length) {
        const pageCards: Card[] = rawPage.map((c) => {
          const vMeta = (VENUES_META as Record<string, { abbr?: string; ccf?: string }>)[c.v] || {}
          return { ...c, abbr: vMeta.abbr || c.abbr || String(c.v || '').toUpperCase(), ccf: c.ccf || vMeta.ccf || '' }
        })
        bench.cloudRenderedGen = gen
        bench.currentCards = pageCards
        bench.renderedMode = 'cloud'
        bench.hasRenderedOnce = true
        bench.currentHasMore = j.hits.length > offset + limit
        renderSearchResults(pageCards, 'cloud', j.tookMs, j.intent || {}, { embedMs: j.embedMs, cached: j.cached })
        return
      }
    }
    const sliceHits = j.hits.slice(offset, offset + limit)
    if (!sliceHits.length) return
    const hydId = bench.nextHydReq++
    pendingHydrate.set(hydId, {
      gen,
      tookMs: j.tookMs,
      embedMs: j.embedMs,
      cached: j.cached,
      hasMore: j.hits.length > offset + limit,
    })
    bench.worker?.postMessage({
      type: 'hydrateHits',
      reqId: hydId,
      builtAt: j.builtAt || '',
      hits: sliceHits.map((h: { i: number; shardIdx?: number; row?: number; kind?: number; cit?: number | null; year?: number; s?: number }) => ({
        i: h.i,
        si: typeof h.shardIdx === 'number' ? h.shardIdx : undefined,
        row: typeof h.row === 'number' ? h.row : undefined,
        kind: h.kind,
        cit: h.cit ?? null,
        year: h.year,
        s: h.s ?? 1,
      })),
    })
  } catch {
    if (gen !== bench.gen) return
    bench.cloudState = 'down'
    updateCloudBadge()
    if (bench.cloudRenderedGen !== gen) {
      setModeBadge('本地离线兜底检索（云端不可用）')
    }
  }
}

function renderStarResults() {
  const q = state.q.trim().toLowerCase()
  let list = Object.values(stars).map(starToCard)
  if (q) list = list.filter((c) => c.t.toLowerCase().includes(q))
  if (state.kind !== 'all') {
    list = list.filter((c) =>
      state.kind === 'paper' ? c.kind === 0
        : state.kind === 'frontier' ? c.kind !== 0
          : state.kind === 'blog' ? c.kind === 1 : c.kind === 2
    )
  }
  if (state.leaves.size) list = list.filter((c) => (c.f || []).some((f) => state.leaves.has(f)))
  if (state.venues.size) list = list.filter((c) => state.venues.has((c.v || '').toLowerCase()))
  if (state.years.size) list = list.filter((c) => state.years.has(c.y || c.year))
  if (state.hasCit) list = list.filter((c) => typeof c.c === 'number')
  list.sort((a, b) => {
    if (state.sort === 'date') return (b.date || String(b.year)).localeCompare(a.date || String(a.year)) || ((b.c ?? -1) - (a.c ?? -1))
    if (state.sort === 'cit') return (b.c ?? -1) - (a.c ?? -1)
    if (state.sort === 'citYear') return ((b.c ?? -1) / citYears(b.year)) - ((a.c ?? -1) / citYears(a.year))
    return 0
  })
  const total = list.length
  const offset = (state.page - 1) * state.pageSize
  const pageItems = list.slice(offset, offset + state.pageSize)
  bench.currentHasMore = offset + state.pageSize < total
  bench.currentCountApprox = total
  bench.currentCards = pageItems
  bench.renderedMode = 'star'
  renderSearchResults(pageItems, 'star', undefined, {}, null)
}

function runSearch() {
  state.q = (byId<HTMLInputElement>('lib-q')?.value ?? state.q).trim()
  syncFilterUi()
  syncUrl()

  if (state.onlyStar) {
    renderStarResults()
    return
  }

  const filters = buildFilters()
  bench.lastSearchFilters = filters
  bench.lastSearchQ = state.q
  const offset = (state.page - 1) * state.pageSize

  bench.gen += 1
  const gen = bench.gen
  const sum = byId('lib-result-summary')
  if (sum && !bench.hasRenderedOnce) sum.textContent = '正在准备本地离线索引并检索…'

  const w = ensureWorker()
  if (w) {
    pendingLocalSearch.set(gen, { gen })
    w.postMessage({
      type: 'search',
      reqId: gen,
      q: state.q,
      filters,
      offset,
      limit: state.pageSize,
      includeDigest: false,
    })
  } else if (sum) {
    sum.textContent = '本地 Web Worker 不可用；请启用 JavaScript  Worker 或稍后刷新重试。'
  }

  if (bench.cloudState !== 'down') fetchCloudSearchForGen(gen, state.q, filters, offset, state.pageSize)
}

/* ---------------- Cloud health ---------------- */
async function probeCloud(silent = false) {
  bench.cloudState = bench.cloudState === 'up' ? 'up' : 'checking'
  updateCloudBadge()
  try {
    const res = await timeoutFetch(`${API_BASE}/health`, { method: 'GET' }, 8000)
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const j = await res.json()
    if (!j || j.ok !== true) throw new Error('unhealthy')
    bench.cloudState = 'up'
    updateCloudBadge()
  } catch {
    bench.cloudState = 'down'
    updateCloudBadge()
    if (!silent) showToast('云端服务暂不可用，已切换为本地离线混合检索兜底')
    setModeBadge('本地离线兜底检索（云端不可用）')
  }
}

/* ---------------- RAG / Digest ---------------- */
let activeRagSeq = 0
let cloudRagInFlight = false
let lastRagQ = ''

function refLinkOf(r: { ax?: string | null; url?: string | null; title?: string }): string {
  return safeUrl(arxivPdfOf(r.ax || null) || '') || safeUrl(r.url || '') || arxivSearchOf(r.title || '')
}

function appendCitationChips(parent: HTMLElement, items: unknown, keys: { label: string; count: string }) {
  if (!Array.isArray(items) || !items.length) return
  const row = mk('div')
  row.style.margin = '3px 0'
  for (const raw of items.slice(0, 6)) {
    const it = raw as Record<string, unknown>
    const label = String(it[keys.label] ?? it.zh ?? it.name ?? it.v ?? '')
    const count = it[keys.count] ?? it.n
    if (!label) continue
    const chip = mk('span', 'lib-dchip', count != null ? `${label} ${count}` : label)
    row.appendChild(chip)
  }
  if (row.childNodes.length) parent.appendChild(row)
}

function renderRefList(parent: HTMLElement, refs: { ref?: number; title: string; year?: number; venue?: string; kind?: number; ax?: string | null; url?: string | null; cit?: number | null; snippet?: string }[], startIdx = 1) {
  const title = mk('div', 'lib-rag-refs-title', '参考文献（仅链接到真实检索记录）')
  parent.appendChild(title)
  const list = mk('div', 'lib-rag-refs')
  refs.forEach((r, idx) => {
    const n = typeof r.ref === 'number' ? r.ref : startIdx + idx
    const item = mk('div', 'lib-rag-ref')
    item.id = `lib-rag-ref-${n}`
    item.appendChild(mk('span', 'lib-rag-ref-n', `[#${n}]`))
    const body = mk('div')
    const a = mk('a', '', r.title || '（无标题）')
    a.href = refLinkOf(r)
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    body.appendChild(a)
    const metaParts = [r.venue || '', r.year ? String(r.year) : '', typeof r.cit === 'number' ? `被引 ${fmtInt(r.cit)}` : '']
    body.appendChild(mk('span', 'lib-rag-ref-meta', metaParts.filter(Boolean).join(' · ')))
    list.appendChild(item)
    item.appendChild(body)
  })
  parent.appendChild(list)
}

function renderLocalDigest(d: LocalDigest | null, refs: DigestRef[], qLabel: string, modeLabel: string) {
  const body = byId('lib-rag-body')
  if (!body) return
  body.textContent = ''
  const modeEl = byId('lib-rag-mode')
  if (modeEl) {
    modeEl.textContent = modeLabel
    modeEl.classList.remove('is-rag')
  }

  const note = mk('p', 'lib-rag-note', `说明：当前展示的是本地浏览器基于检索命中（前 ${d ? d.sampleN : 0} 条）用代码统计生成的脉络概览，不是大模型撰写的综述；所有数字与下方文献均来自真实检索结果。`)
  body.appendChild(note)

  if (d) {
    const grid = mk('div', 'lib-rag-digest')
    const c1 = mk('div', 'lib-rag-digest-card')
    c1.appendChild(mk('b', 'lib-dt', '细分方向分布（命中前 80 条加权）'))
    if (d.leafTop?.length) {
      const line = mk('div', '', d.leafTop.map((x) => `${x.zh || x.id}（${x.n}）`).join('、'))
      line.style.margin = '3px 0 4px'
      c1.appendChild(line)
    } else c1.appendChild(mk('div', '', '暂无足够标签分布'))
    const c2 = mk('div', 'lib-rag-digest-card')
    c2.appendChild(mk('b', 'lib-dt', '来源分布与年份跨度'))
    const vline = (d.venueTop || []).map((x) => `${x.v} ${x.n}`).join(' · ') || '—'
    c2.appendChild(mk('div', '', vline))
    c2.appendChild(mk('div', '', `年份 ${d.yearMin || '—'}–${d.yearMax || '—'} · 被引收录率 ${d.citCoverage}%${d.avgCit !== null ? ` · 平均被引 ${d.avgCit}` : ''}`))
    grid.appendChild(c1)
    grid.appendChild(c2)
    body.appendChild(grid)

    if (d.leafTop && d.leafTop.length) {
      const text = mk('div', 'lib-rag-text')
      const p1 = mk('p', '', `围绕「${qLabel}」，当前命中文献最集中的细分方向是 ${d.leafTop.slice(0, 4).map((x) => x.zh || x.id).join('、')}。主要发表来源包括 ${(d.venueTop || []).slice(0, 3).map((x) => x.v).join('、') || '各相关会场'}，文献年份集中在 ${d.yearMin}–${d.yearMax}。建议先读下方按相关度/引用排序的代表性条目，再点每条下方的细分标签进入对应方向。`)
      text.appendChild(p1)
      body.appendChild(text)
    }
  } else {
    body.appendChild(mk('p', 'lib-rag-hint', '本地统计暂不可用（离线索引尚未就绪），可稍后重试；下方仍列出已获取的真实文献。'))
  }

  if (refs.length) renderRefList(body, refs)
}

function appendAnswerWithCites(container: HTMLElement, answer: string, citeCount: number) {
  const paras = answer.split(/\n{2,}/).map((s) => s.trim()).filter(Boolean)
  const wrap = mk('div', 'lib-rag-text')
  const re = /\[#\s*(\d{1,2})\s*\]/g
  for (const para of paras) {
    const p = mk('p')
    let last = 0
    let m: RegExpExecArray | null
    re.lastIndex = 0
    while ((m = re.exec(para)) !== null) {
      if (m.index > last) p.appendChild(document.createTextNode(para.slice(last, m.index)))
      const n = Number(m[1])
      if (n >= 1 && n <= citeCount) {
        const b = mk('button', 'lib-cite-ref', `[#${n}]`)
        b.type = 'button'
        b.setAttribute('data-cite-jump', String(n))
        p.appendChild(b)
      } else {
        p.appendChild(document.createTextNode(m[0]))
      }
      last = m.index + m[0].length
    }
    if (last < para.length) p.appendChild(document.createTextNode(para.slice(last)))
    wrap.appendChild(p)
  }
  container.appendChild(wrap)
}

function renderCloudRag(j: {
  mode?: string
  answer?: string | null
  citations?: Array<Record<string, unknown>>
  usedRefs?: number[]
  llmError?: string | null
  digest?: Record<string, unknown>
}, fallbackNote: string) {
  const body = byId('lib-rag-body')
  if (!body) return
  body.textContent = ''
  const modeEl = byId('lib-rag-mode')
  const isRag = j.mode === 'rag' && typeof j.answer === 'string' && j.answer.length > 0
  if (modeEl) {
    modeEl.textContent = isRag ? '云端 RAG 综述 · Llama 3.3 70B' : '云端检索增强（大模型暂不可用，展示真实检索文献）'
    modeEl.classList.toggle('is-rag', isRag)
  }
  const noteText = isRag
    ? `以下综述由云端 Workers AI（Llama 3.3 70B）仅依据下方编号文献撰写，[#k] 编号可点击定位原文。${fallbackNote}`
    : `云端已返回真实检索文献与统计脉络（大模型生成暂不可用${j.llmError ? '：' + String(j.llmError).slice(0, 60) : ''}），未伪造综述正文。`
  body.appendChild(mk('p', 'lib-rag-note', noteText))

  if (isRag && j.answer) appendAnswerWithCites(body, j.answer, Array.isArray(j.citations) ? j.citations.length : 0)

  const dg = j.digest || {}
  const dgBox = mk('div', 'lib-rag-digest')
  const mkDgCard = (title: string, items: unknown, labelKey: string, countKey: string) => {
    const card = mk('div', 'lib-rag-digest-card')
    card.appendChild(mk('b', 'lib-dt', title))
    const before = card.childNodes.length
    appendCitationChips(card, items, { label: labelKey, count: countKey })
    if (card.childNodes.length > before) dgBox.appendChild(card)
  }
  mkDgCard('综述相关细分方向', dg.groupTop || dg.leafTop, 'zh', 'n')
  mkDgCard('细分叶方向', dg.leafTop, 'zh', 'n')
  mkDgCard('来源分布', dg.venueTop, 'v', 'n')
  if (dgBox.childNodes.length) body.appendChild(dgBox)

  const cites = Array.isArray(j.citations) ? j.citations : []
  if (cites.length) {
    renderRefList(body, cites.map((c, idx) => ({
      ref: typeof c.ref === 'number' ? (c.ref as number) : idx + 1,
      title: String(c.title || ''),
      year: Number(c.year) || 0,
      venue: String(c.venue || ''),
      kind: Number(c.kind) || 0,
      ax: (c.ax as string) || null,
      url: (c.url as string) || null,
      cit: typeof c.cit === 'number' ? (c.cit as number) : null,
    })))
  }
}

async function runRag(explicitQ?: string, extraFilters?: SearchFilters, scroll = false) {
  const seq = ++bench.nextRagSeq
  activeRagSeq = seq
  const inputQ = (byId<HTMLInputElement>('lib-q')?.value || '').trim()
  const qRaw = (explicitQ ?? (inputQ || state.q)).trim()
  const q = qRaw || defaultRagQuery()
  lastRagQ = q
  const titleEl = byId('lib-rag-title')
  if (titleEl) titleEl.textContent = q.length > 40 ? `综述：${q.slice(0, 40)}…` : `综述：${q}`

  const filters = { ...(extraFilters || buildFilters()) }
  if (extraFilters && extraFilters.leafIds) {
    // Keep explicit leaf focus; avoid accidental venue constraints from prior state.
  }

  const ragBtn = byId<HTMLButtonElement>('lib-rag-btn')
  if (ragBtn) ragBtn.disabled = true
  const modeEl = byId('lib-rag-mode')
  if (modeEl) {
    modeEl.textContent = '本地统计计算中…'
    modeEl.classList.remove('is-rag')
  }
  if (scroll) byId('lib-rag-panel')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

  const w = ensureWorker()
  const ragPanel = byId('lib-rag-panel')
  cloudRagInFlight = bench.cloudState !== 'down'
  if (ragPanel) ragPanel.dataset.ragState = cloudRagInFlight ? 'cloud-loading' : 'local-loading'
  if (cloudRagInFlight && modeEl) modeEl.textContent = '本地统计预览中 · 云端综述生成中…'
  if (w) {
    const dReq = bench.nextDigestReq++
    pendingDigest.set(dReq, { ragSeq: seq, qLabel: q })
    w.postMessage({ type: 'digestOnly', reqId: dReq, q, filters })
  } else if (!cloudRagInFlight && ragPanel) {
    ragPanel.dataset.ragState = 'done'
  }

  if (bench.cloudState !== 'down') {
    try {
      const res = await timeoutFetch(`${API_BASE}/ask`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ q, filters }),
      }, 45000)
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const j = await res.json()
      if (seq !== activeRagSeq) return
      if (j && (j.mode === 'rag' || j.mode === 'retrieve')) {
        bench.cloudState = 'up'
        updateCloudBadge()
        renderCloudRag(j, '')
      }
    } catch {
      if (seq !== activeRagSeq) return
      bench.cloudState = 'down'
      updateCloudBadge()
      const modeNow = byId('lib-rag-mode')
      if (modeNow && !modeNow.classList.contains('is-rag')) {
        modeNow.textContent = '本地离线统计综述（云端不可用）· 非大模型生成'
      }
    }
  }
  if (seq === activeRagSeq) {
    cloudRagInFlight = false
    if (ragPanel) ragPanel.dataset.ragState = 'done'
    if (ragBtn) ragBtn.disabled = false
  }
  void lastRagQ
}

function defaultRagQuery(): string {
  if (state.leaves.size) {
    const names = [...state.leaves].slice(0, 4).map(leafLabel)
    return `${names.join('、')}方向的研究进展与代表工作`
  }
  if (state.venues.size) {
    const names = [...state.venues].slice(0, 3).map((v) => VENUES_META[v]?.abbr || v)
    return `${names.join('、')}近年代表性研究方向`
  }
  return '人工智能大模型、具身智能与多模态生成近期主要研究进展'
}

/* ---------------- Abstract & Bib & Print ---------------- */
function handleAbstractToggle(regKey: string, btn: HTMLButtonElement) {
  const card = cardRegistry.get(regKey)
  const holder = document.querySelector<HTMLElement>(`[data-abs-holder="${CSS.escape(regKey)}"]`)
  if (!card || !holder) return
  if (!holder.hidden) {
    holder.hidden = true
    btn.setAttribute('aria-expanded', 'false')
    return
  }
  holder.hidden = false
  btn.setAttribute('aria-expanded', 'true')
  const pre = holder.dataset.prefilled
  if (holder.dataset.loaded === '1') return
  holder.textContent = pre || '正在从数据仓分片拉取完整摘要…'

  if (card.kind === 0 && card.shardIdx >= 0 && bench.worker) {
    const reqId = bench.nextAbsReq++
    pendingAbs.set(reqId, { holder, fallback: pre })
    bench.worker.postMessage({ type: 'abstract', reqId, si: card.shardIdx, pid: card.i })
  } else {
    holder.dataset.loaded = '1'
  }
}

function fillPrintList() {
  const box = byId('lib-print-list')
  if (!box) return
  const items: Card[] = bench.currentCards
  if (!items.length) return
  box.textContent = ''
  box.appendChild(mk('h2', 'lib-print-list__title', '文献库检索打印名录（当前检索结果首页）'))
  items.forEach((c, i) => {
    const line = mk('p', 'lib-print-item', `[${i + 1}] ${c.t} (${c.y || c.year || ''}) · ${c.abbr}${typeof c.c === 'number' && c.c >= 0 ? ` · 被引 ${c.c}` : ''}${c.ax ? ` · arXiv:${c.ax}` : ''}`)
    box.appendChild(line)
  })
}

/* ---------------- Officinae ---------------- */
const offState = { lab: '', kind: 'all', leaf: '', q: '', page: 1, pageSize: 18, touched: false, loading: false, loaded: false }
let allBlogs: BlogItem[] = []
let blogLeafZh = new Map<string, string>()

async function ensureAllBlogs(): Promise<BlogItem[]> {
  if (allBlogs.length) return allBlogs
  if (offState.loading) return allBlogs
  offState.loading = true
  const urls = [
    `${location.origin}/library-index/blogs.json`,
    `${API_BASE}/file/blogs.json`,
    SOURCE.blogsCdn,
    SOURCE.blogsRaw,
  ].filter(Boolean) as string[]
  for (const u of urls) {
    try {
      const res = await timeoutFetch(u, {}, 25000)
      if (!res.ok) continue
      const j = await res.json()
      const list: BlogItem[] = Array.isArray(j.blogs) ? j.blogs : []
      if (list.length) {
        allBlogs = list.slice().sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')))
        blogLeafZh = new Map(LEAF_ZH)
        break
      }
    } catch {
      /* try next mirror */
    }
  }
  offState.loading = false
  offState.loaded = allBlogs.length > 0
  return allBlogs
}

function isOffFiltered(): boolean {
  return offState.touched || !!(offState.lab || offState.kind !== 'all' || offState.leaf || offState.q)
}

function renderOfficinae() {
  const ssr = byId('officinae-ssr')
  const box = byId('officinae-results')
  const status = byId('off-status')
  if (!ssr || !box) return

  if (!isOffFiltered()) {
    ssr.hidden = false
    box.hidden = true
    box.textContent = ''
    const pager = byId('officinae-pager')
    if (pager) pager.textContent = ''
    if (status) status.textContent = `首屏静态快照 · 全部 ${fmtInt(allBlogs.length || 1797)} 条可交互筛选`
    return
  }

  ssr.hidden = true
  box.hidden = false
  if (!offState.loaded) {
    if (status) status.textContent = '正在加载全量前沿博客目录…'
    box.textContent = ''
    box.appendChild(mk('p', 'lib-muted-hint', '正在从数据仓拉取全部实验室博客与技术报告目录（仅首次）…'))
    ensureAllBlogs().then(() => renderOfficinae())
    return
  }

  const q = offState.q.trim().toLowerCase()
  const filtered = allBlogs.filter((b) => {
    if (offState.lab && (b.lab || b.src) !== offState.lab) return false
    if (offState.kind !== 'all' && (b.kind || 'blog') !== offState.kind) return false
    if (offState.leaf && !(Array.isArray(b.f) && b.f.includes(offState.leaf))) return false
    if (q && !(b.t || '').toLowerCase().includes(q) && !(b.ab || '').toLowerCase().includes(q)) return false
    return true
  })
  const offset = (offState.page - 1) * offState.pageSize
  const pageItems = filtered.slice(offset, offset + offState.pageSize)
  box.textContent = ''
  if (!pageItems.length) {
    box.appendChild(mk('p', 'lib-muted-hint', '没有符合当前条件的博客/报告。可点「全部实验室」「全部类型」或清空关键词。'))
  }
  for (const b of pageItems) {
    const card = mk('article', 'lib-off-card')
    const top = mk('div', 'lib-off-card__top')
    top.appendChild(mk('span', 'lib-off-lab', b.lab || b.src || 'Lab'))
    const kind = b.kind || 'blog'
    top.appendChild(mk('span', `lib-off-kind${kind === 'report' ? ' is-report' : ''}`, kind === 'report' ? '技术报告' : '技术博客'))
    top.appendChild(mk('time', '', b.d || ''))
    card.appendChild(top)
    const h3 = mk('h3', 'lib-off-title')
    const u = safeUrl(b.url)
    if (u) {
      const a = mk('a', '', b.t)
      a.href = u
      a.target = '_blank'
      a.rel = 'noopener noreferrer'
      h3.appendChild(a)
    } else h3.textContent = b.t
    card.appendChild(h3)
    if (b.ab) card.appendChild(mk('p', 'lib-off-ab', b.ab.slice(0, 200)))
    const foot = mk('div', 'lib-off-foot')
    const tags = mk('span')
    if (b.f && b.f.length) {
      for (const fid of b.f.slice(0, 2)) {
        const chip = mk('button', 'lib-leaf-chip', blogLeafZh.get(fid) || fid)
        chip.type = 'button'
        chip.setAttribute('data-off-leaf-set', fid)
        chip.title = '在工坊内按此方向筛选'
        chip.style.marginRight = '4px'
        tags.appendChild(chip)
      }
    } else if (b.ax) tags.appendChild(mk('span', 'lib-mono-badge', 'arXiv'))
    foot.appendChild(tags)
    if (u) foot.appendChild(makeMiniLink('阅读原文 ↗', u, true))
    card.appendChild(foot)
    box.appendChild(card)
  }
  const totalPages = Math.max(1, Math.ceil(filtered.length / offState.pageSize))
  renderOffPager(filtered.length, offState.page, totalPages)
  if (status) status.textContent = `命中 ${fmtInt(filtered.length)} / ${fmtInt(allBlogs.length)} 条 · 第 ${offState.page}/${totalPages} 页 · 外部链接直达实验室原文`
}

function renderOffPager(total: number, page: number, totalPages: number) {
  const pager = byId('officinae-pager')
  if (!pager) return
  pager.textContent = ''
  const add = (label: string, p: number | null, cur = false) => {
    const b = mk('button', 'lib-page-btn', label)
    b.type = 'button'
    if (cur) b.setAttribute('aria-current', 'page')
    if (p === null || cur) b.disabled = true
    if (p !== null) b.setAttribute('data-off-page', String(p))
    pager.appendChild(b)
  }
  add('上一页', page > 1 ? page - 1 : null)
  const win = new Set<number>([1, totalPages, page - 1, page, page + 1])
  let prev = 0
  for (const p of [...win].filter((x) => x >= 1 && x <= totalPages).sort((a, b) => a - b)) {
    if (prev && p - prev > 1) pager.appendChild(mk('span', 'lib-muted-hint', '…'))
    add(String(p), p, p === page)
    prev = p
  }
  add('下一页', page < totalPages ? page + 1 : null)
  if (!total) pager.textContent = ''
}

/* ---------------- Wire controls ---------------- */
function scrollToBench() {
  byId('repertorium')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

function selectSingleLeaf(leafId: string) {
  state.leaves = new Set([leafId])
  state.page = 1
  state.onlyStar = false
  syncFilterUi()
  runSearch()
  scrollToBench()
}

function wireControls() {
  const qInput = byId<HTMLInputElement>('lib-q')
  let debTimer: number | undefined
  qInput?.addEventListener('input', () => {
    state.q = qInput.value
    state.page = 1
    window.clearTimeout(debTimer)
    debTimer = window.setTimeout(() => runSearch(), 200)
  })
  qInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      window.clearTimeout(debTimer)
      runSearch()
    }
  })
  byId('lib-clear-q')?.addEventListener('click', () => {
    state.q = ''
    if (qInput) qInput.value = ''
    state.page = 1
    runSearch()
    qInput?.focus()
  })

  byId('lib-kind')?.addEventListener('change', (e) => {
    state.kind = (e.target as HTMLSelectElement).value
    state.page = 1
    runSearch()
  })
  byId('lib-ccf')?.addEventListener('change', (e) => {
    state.ccf = (e.target as HTMLSelectElement).value
    state.page = 1
    syncFilterUi()
    runSearch()
  })
  byId('lib-venue-all')?.addEventListener('click', () => {
    state.venues = new Set(VENUE_KEYS)
    state.page = 1
    syncFilterUi()
    runSearch()
  })
  byId('lib-venue-none')?.addEventListener('click', () => {
    state.venues.clear()
    state.page = 1
    syncFilterUi()
    runSearch()
  })
  byId('lib-year-recent')?.addEventListener('click', () => {
    state.years = new Set(ALL_YEARS.filter((y) => y >= MAX_YEAR - 2))
    state.page = 1
    syncFilterUi()
    runSearch()
  })
  byId('lib-year-all')?.addEventListener('click', () => {
    state.years.clear()
    state.page = 1
    syncFilterUi()
    runSearch()
  })

  document.querySelectorAll<HTMLInputElement>('.lib-leaf-check').forEach((cb) => {
    cb.addEventListener('change', () => {
      if (cb.checked) state.leaves.add(cb.value)
      else state.leaves.delete(cb.value)
      state.page = 1
      syncFilterUi()
      runSearch()
    })
  })

  byId('lib-leaf-clear')?.addEventListener('click', () => {
    state.leaves.clear()
    state.page = 1
    syncFilterUi()
    runSearch()
  })
  byId('lib-primary-only')?.addEventListener('change', (e) => {
    state.primaryOnly = (e.target as HTMLInputElement).checked
    state.page = 1
    runSearch()
  })

  const bindCheck = (id: string, key: 'mainOnly' | 'requireAx' | 'hasCit' | 'onlyStar') => {
    byId(id)?.addEventListener('change', (e) => {
      state[key] = (e.target as HTMLInputElement).checked
      state.page = 1
      syncFilterUi()
      runSearch()
    })
  }
  bindCheck('lib-main-only', 'mainOnly')
  bindCheck('lib-only-ax', 'requireAx')
  bindCheck('lib-has-cit', 'hasCit')
  bindCheck('lib-only-star', 'onlyStar')

  byId('lib-sort')?.addEventListener('change', (e) => {
    state.sort = (e.target as HTMLSelectElement).value
    state.page = 1
    runSearch()
  })
  byId('lib-page-size')?.addEventListener('change', (e) => {
    state.pageSize = Math.max(5, Math.min(60, Number((e.target as HTMLSelectElement).value) || 20))
    state.page = 1
    runSearch()
  })

  byId('lib-reset')?.addEventListener('click', () => {
    state.q = ''
    state.kind = 'all'
    state.leaves.clear()
    state.primaryOnly = false
    state.venues.clear()
    state.years.clear()
    state.ccf = 'all'
    state.awardMask = 0
    state.mainOnly = false
    state.requireAx = false
    state.hasCit = false
    state.onlyStar = false
    state.sort = 'rel'
    state.page = 1
    syncFilterUi()
    runSearch()
    showToast('已重置全部检索条件')
  })

  byId('lib-retry-cloud')?.addEventListener('click', async () => {
    showToast('正在重新探测云端检索服务…')
    await probeCloud(true)
    if (bench.cloudState === 'up') {
      showToast('云端服务已恢复，正在用云端实时向量重新检索')
      runSearch()
      if (lastRagQ) void runRag(lastRagQ)
    } else {
      showToast('云端仍不可达，继续使用本地离线混合检索兜底')
      runSearch()
    }
  })

  byId('lib-rag-btn')?.addEventListener('click', () => {
    void runRag()
  })

  byId('lib-pagination')?.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-page-go]')
    if (!b || (b as HTMLButtonElement).disabled) return
    const p = Number(b.getAttribute('data-page-go'))
    if (p >= 1 && p !== state.page) {
      state.page = p
      runSearch()
    }
  })

  byId('lib-export-page-bib')?.addEventListener('click', () => {
    if (!bench.currentCards.length) {
      showToast('当前页暂无结果可导出')
      return
    }
    const bib = bench.currentCards.map(toBibtex).join('\n\n') + '\n'
    downloadBlob('bibliotheca-page.bib', bib, 'application/x-bibtex;charset=utf-8')
    showToast(`已导出本页 ${bench.currentCards.length} 条 BibTeX`)
  })
  byId('lib-star-export')?.addEventListener('click', () => {
    const list = Object.values(stars)
    if (!list.length) {
      showToast('还没有星标收藏；在结果卡片点星形按钮即可收藏')
      return
    }
    downloadBlob(`bibliotheca-stars-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ v: 2, items: list }, null, 2), 'application/json')
  })
  byId('lib-star-import')?.addEventListener('click', () => byId<HTMLInputElement>('lib-star-file')?.click())
  byId('lib-star-file')?.addEventListener('change', async (e) => {
    const input = e.target as HTMLInputElement
    const file = input.files && input.files[0]
    if (!file) return
    try {
      const txt = await file.text()
      const obj = JSON.parse(txt)
      const arr: StarEntry[] = Array.isArray(obj) ? obj : Array.isArray(obj.items) ? obj.items : []
      let added = 0
      for (const item of arr) {
        if (!item || typeof item.t !== 'string') continue
        const k = String(item.k || (item as unknown as { i?: string }).i || `imp-${Date.now()}-${added}`)
        if (!stars[k]) {
          stars[k] = { ...item, k }
          added++
        }
      }
      saveStars()
      showToast(`星标导入完成：新增 ${added} 条，现有共 ${Object.keys(stars).length} 条`)
      syncStarButtons()
    } catch {
      showToast('导入失败：文件不是有效的星标 JSON')
    } finally {
      input.value = ''
    }
  })

  byId('lib-bib-close')?.addEventListener('click', closeBibModal)
  byId('lib-bib-modal')?.addEventListener('click', (e) => {
    if (e.target === byId('lib-bib-modal')) closeBibModal()
  })
  byId('lib-bib-copy')?.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(currentBibText)
      showToast('BibTeX 已复制到剪贴板')
    } catch {
      const ta = mk('textarea')
      ta.value = currentBibText
      document.body.appendChild(ta)
      ta.select()
      try {
        document.execCommand('copy')
        showToast('BibTeX 已复制')
      } catch {
        showToast('复制受限，请手动选中下方文本复制')
      }
      ta.remove()
    }
  })
  byId('lib-bib-download')?.addEventListener('click', () => {
    downloadBlob(currentBibName, currentBibText, 'application/x-bibtex;charset=utf-8')
  })

  // Officinae controls
  document.querySelectorAll<HTMLButtonElement>('[data-off-lab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      offState.lab = btn.getAttribute('data-off-lab') || ''
      offState.touched = true
      offState.page = 1
      document.querySelectorAll<HTMLButtonElement>('[data-off-lab]').forEach((b) => {
        const on = b === btn
        b.setAttribute('aria-pressed', on ? 'true' : 'false')
        b.classList.toggle('is-active', on)
      })
      renderOfficinae()
    })
  })
  document.querySelectorAll<HTMLButtonElement>('[data-off-kind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      offState.kind = btn.getAttribute('data-off-kind') || 'all'
      offState.touched = true
      offState.page = 1
      document.querySelectorAll<HTMLButtonElement>('[data-off-kind]').forEach((b) => {
        const on = b === btn
        b.setAttribute('aria-pressed', on ? 'true' : 'false')
        b.classList.toggle('is-active', on)
      })
      renderOfficinae()
    })
  })
  byId('off-leaf')?.addEventListener('change', (e) => {
    offState.leaf = (e.target as HTMLSelectElement).value
    offState.touched = true
    offState.page = 1
    renderOfficinae()
  })
  let offDeb: number | undefined
  byId('off-q')?.addEventListener('input', (e) => {
    offState.q = (e.target as HTMLInputElement).value
    offState.touched = true
    offState.page = 1
    window.clearTimeout(offDeb)
    offDeb = window.setTimeout(() => renderOfficinae(), 160)
  })
  byId('officinae-pager')?.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLElement>('[data-off-page]')
    if (!b || (b as HTMLButtonElement).disabled) return
    const p = Number(b.getAttribute('data-off-page'))
    if (p >= 1 && p !== offState.page) {
      offState.page = p
      renderOfficinae()
      byId('officinae')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  })

  // Delegated document clicks for dynamic and SSR hooks
  document.addEventListener('click', (e) => {
    const target = e.target as HTMLElement

    const treeAll = target.closest<HTMLElement>('[data-tree-all]')
    if (treeAll) {
      e.preventDefault()
      e.stopPropagation()
      const gid = treeAll.getAttribute('data-tree-all') || ''
      const ids = leafIdsOfGroup(gid)
      const allOn = ids.every((id) => state.leaves.has(id))
      for (const id of ids) {
        if (allOn) state.leaves.delete(id)
        else state.leaves.add(id)
      }
      state.page = 1
      syncFilterUi()
      runSearch()
      return
    }

    const taxLeaf = target.closest<HTMLElement>('[data-tax-leaf]')
    if (taxLeaf) {
      const lid = taxLeaf.getAttribute('data-tax-leaf') || ''
      if (lid && LEAF_ZH.has(lid)) selectSingleLeaf(lid)
      return
    }
    const taxGroup = target.closest<HTMLElement>('[data-tax-group]')
    if (taxGroup) {
      const gid = taxGroup.getAttribute('data-tax-group') || ''
      state.leaves = new Set(leafIdsOfGroup(gid))
      state.page = 1
      state.onlyStar = false
      syncFilterUi()
      runSearch()
      scrollToBench()
      return
    }
    const taxAsk = target.closest<HTMLElement>('[data-tax-ask]')
    if (taxAsk) {
      const lid = taxAsk.getAttribute('data-tax-ask') || ''
      const zh = taxAsk.getAttribute('data-tax-label') || leafLabel(lid)
      if (lid) {
        state.leaves = new Set([lid])
        state.page = 1
        state.onlyStar = false
        syncFilterUi()
        runSearch()
      }
      void runRag(`${zh}方向的核心研究问题、主流方法路线与代表工作`, { leafIds: [lid] }, true)
      return
    }
    const taxAskGroup = target.closest<HTMLElement>('[data-tax-ask-group]')
    if (taxAskGroup) {
      const gid = taxAskGroup.getAttribute('data-tax-ask-group') || ''
      const ids = leafIdsOfGroup(gid)
      const gzh = GROUP_ZH.get(gid) || gid
      state.leaves = new Set(ids)
      state.page = 1
      state.onlyStar = false
      syncFilterUi()
      runSearch()
      void runRag(`${gzh}领域的主要研究方向、技术路线与代表性进展`, { leafIds: ids }, true)
      return
    }

    const leafChip = target.closest<HTMLElement>('[data-leaf-chip]')
    if (leafChip) {
      const lid = leafChip.getAttribute('data-leaf-chip') || ''
      if (lid) {
        if (state.leaves.has(lid) && state.leaves.size === 1) state.leaves.delete(lid)
        else state.leaves.add(lid)
        state.page = 1
        state.onlyStar = false
        syncFilterUi()
        runSearch()
        scrollToBench()
        showToast(state.leaves.has(lid) ? `已加入方向筛选：${leafLabel(lid)}` : `已移除方向筛选：${leafLabel(lid)}`)
      }
      return
    }

    const offLeafSet = target.closest<HTMLElement>('[data-off-leaf-set]')
    if (offLeafSet) {
      const lid = offLeafSet.getAttribute('data-off-leaf-set') || ''
      offState.leaf = lid
      offState.touched = true
      offState.page = 1
      const sel = byId<HTMLSelectElement>('off-leaf')
      if (sel) sel.value = lid
      renderOfficinae()
      return
    }

    const pickTitle = target.closest<HTMLElement>('[data-lib-pick-title]')
    if (pickTitle) {
      const t = pickTitle.getAttribute('data-lib-pick-title') || ''
      state.q = t
      state.kind = 'paper'
      state.leaves.clear()
      state.venues.clear()
      state.years.clear()
      state.awardMask = 0
      state.onlyStar = false
      state.sort = 'rel'
      state.page = 1
      syncFilterUi()
      runSearch()
      scrollToBench()
      return
    }
    const pickVenue = target.closest<HTMLElement>('[data-lib-pick-venue]')
    if (pickVenue) {
      const vk = pickVenue.getAttribute('data-lib-pick-venue') || ''
      const key = VENUE_LOWER_MAP.get(vk.toLowerCase()) || vk
      state.venues = new Set([key])
      state.kind = 'paper'
      state.onlyStar = false
      state.page = 1
      syncFilterUi()
      runSearch()
      scrollToBench()
      return
    }
    const matrixCell = target.closest<HTMLElement>('[data-matrix-v]')
    if (matrixCell) {
      const vk = matrixCell.getAttribute('data-matrix-v') || ''
      const yv = Number(matrixCell.getAttribute('data-matrix-y'))
      const key = VENUE_LOWER_MAP.get(vk.toLowerCase()) || vk
      state.venues = new Set([key])
      state.kind = 'paper'
      state.onlyStar = false
      if (yv > 1990) state.years = new Set([yv])
      state.page = 1
      syncFilterUi()
      runSearch()
      scrollToBench()
      return
    }

    const awPreset = target.closest<HTMLElement>('[data-aw-preset]')
    if (awPreset) {
      const p = awPreset.getAttribute('data-aw-preset')
      state.awardMask = p === 'bestout' ? 1 : 0
      state.page = 1
      syncFilterUi()
      runSearch()
      return
    }

    const absBtn = target.closest<HTMLButtonElement>('[data-abs-toggle]')
    if (absBtn) {
      handleAbstractToggle(absBtn.getAttribute('data-abs-toggle') || '', absBtn)
      return
    }
    const starBtn = target.closest<HTMLButtonElement>('[data-star-toggle]')
    if (starBtn) {
      const k = starBtn.getAttribute('data-star-toggle') || ''
      const cardEntry = Object.values(stars).find((s) => s.k === k)
      let snapshot = cardEntry
      if (!stars[k]) {
        // Find card from rendered cards
        const found = bench.currentCards.find((c) => starKeyOfCard(c) === k)
        snapshot = found ? cardToStar(found) : { k, t: k }
      }
      toggleStarByKey(k, snapshot)
      return
    }
    const bibOpen = target.closest<HTMLButtonElement>('[data-bib-open]')
    if (bibOpen) {
      const rk = bibOpen.getAttribute('data-bib-open') || ''
      const c = cardRegistry.get(rk)
      if (c) openBibModal(toBibtex(c), c.t, `${(c.i || 'ref').replace(/[^A-Za-z0-9_-]/g, '_')}.bib`)
      return
    }
    const citeJump = target.closest<HTMLButtonElement>('[data-cite-jump]')
    if (citeJump) {
      const n = citeJump.getAttribute('data-cite-jump')
      const el = byId(`lib-rag-ref-${n}`)
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'center' })
        document.querySelectorAll('.lib-rag-ref.is-hl').forEach((x) => x.classList.remove('is-hl'))
        el.classList.add('is-hl')
      }
    }
  })

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      const modal = byId('lib-bib-modal')
      if (modal && !modal.hidden) {
        closeBibModal()
        return
      }
      if (document.activeElement === qInput && qInput) {
        if (qInput.value) {
          state.q = ''
          qInput.value = ''
          runSearch()
        }
        qInput.blur()
      }
      return
    }
    if (e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const ae = document.activeElement as HTMLElement | null
      const tag = ae?.tagName
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || ae?.isContentEditable) return
      e.preventDefault()
      byId('repertorium')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      qInput?.focus()
    }
  })

  window.addEventListener('beforeprint', fillPrintList)

  // Lazy prefetch of full blogs catalog when section approaches viewport
  const offSection = byId('officinae')
  if (offSection && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      if (entries.some((en) => en.isIntersecting)) {
        io.disconnect()
        void ensureAllBlogs().then(() => {
          if (!offState.touched && allBlogs.length) {
            const status = byId('off-status')
            if (status) status.textContent = `全量目录已就绪（${fmtInt(allBlogs.length)} 条）· 可按实验室 / 类型 / 方向 / 关键词筛选`
          }
        })
      }
    }, { rootMargin: '400px 0px' })
    io.observe(offSection)
  }
}

function init() {
  restoreUrl()
  buildFilterPills()
  wireControls()
  syncFilterUi()
  saveStars()
  fillPrintList()
  updateCloudBadge()
  setLoadStatus('loading', '正在准备本地离线索引（BM25 倒排 + bge-m3 概念锚点向量 + 74 叶标签位图）…', '加载中', 4)

  ensureWorker()
  void probeCloud(true)
  runSearch()
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true })
else init()
