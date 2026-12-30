export {}
interface Paper {
  i: string
  t: string
  a?: string
  p: string
  pr?: string
  tr?: string
  area?: string
  aw?: string[]
  pdf?: string
  ax?: string
  url?: string
  doi?: string
  prj?: string
  or?: string
  v: string
  y: number
  abbr: string
  ccf: string
}

interface YearStat {
  n: number
  mainN: number
  pdfN: number
  arxivN?: number
  awardN: number
  status: string
}
interface VenueStat {
  abbr: string
  full?: string
  count: number
  arxivCount?: number
  years: Record<string, YearStat>
}
interface ManifestData {
  stats: { shardCount: number }
  venues: Record<string, VenueStat>
}
interface AbsSidecar {
  [id: string]: { ab?: string; aff?: string }
}

interface ShardJob {
  key: string
  v: string
  y: number
}

const STAR_KEY = 'bibliotheca:stars:v1'
const STOP_WORDS = new Set(['a', 'an', 'the', 'on', 'of', 'for', 'in', 'and', 'to', 'with', 'via'])

const AW_COLLAPSE_LIMIT = 18

function el<T extends HTMLElement>(id: string): T | null {
  return document.getElementById(id) as T | null
}

function presRank(p: string): number {
  switch (p) {
    case 'Oral':
      return 100
    case 'Spotlight':
      return 85
    case 'Highlight':
      return 70
    case 'Poster':
      return 50
    case 'Long':
      return 45
    case 'Short':
      return 40
    case 'Main':
      return 30
    case 'Demo':
      return 20
    default:
      return 10
  }
}

function bibEscape(s: string): string {
  return s
    .replace(/\\/g, ' ')
    .replace(/%/g, '\\%')
    .replace(/&/g, '\\&')
    .replace(/#/g, '\\#')
    .replace(/_/g, '\\_')
    .replace(/\{/g, '')
    .replace(/\}/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function bibtexKey(p: Paper): string {
  const authors = (p.a || '').split(';').map((s) => s.trim()).filter(Boolean)
  let last = 'anon'
  if (authors.length) {
    const toks = authors[0].split(/\s+/)
    const lastTok = (toks[toks.length - 1] || '').replace(/[^A-Za-z]/g, '').toLowerCase()
    last = lastTok || 'anon'
  }
  let firstWord = 'paper'
  const words = p.t.match(/[A-Za-z]+/g) || []
  for (const w of words) {
    if (!STOP_WORDS.has(w.toLowerCase())) {
      firstWord = w.toLowerCase()
      break
    }
  }
  return `${last}${p.y}${firstWord}`
}

function arxivPdfUrl(p: { ax?: string }): string | undefined {
  const ax = (p.ax || '').trim()
  return ax ? `https://arxiv.org/pdf/${ax}` : undefined
}

function arxivAbsUrl(ax?: string): string | undefined {
  const v = (ax || '').trim()
  return v ? `https://arxiv.org/abs/${v}` : undefined
}

function arxivSearchUrl(title: string): string {
  return `https://arxiv.org/search/?query=${encodeURIComponent(title)}&searchtype=title`
}

function primaryReadUrl(p: { ax?: string; pdf?: string }): string | undefined {
  return arxivPdfUrl(p) || (p.pdf ? String(p.pdf) : undefined)
}

function toBibtex(p: Paper, booktitle: string): string {
  const key = bibtexKey(p)
  const lines = [`@inproceedings{${key},`, `  title = {{${bibEscape(p.t)}}},`]
  const authors = (p.a || '').split(';').map((s) => s.trim()).filter(Boolean)
  if (authors.length) lines.push(`  author = {${authors.map(bibEscape).join(' and ')}},`)
  lines.push(`  booktitle = {${bibEscape(booktitle || p.abbr)}},`)
  lines.push(`  year = {${p.y}},`)
  if (p.doi) lines.push(`  doi = {${p.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')}},`)
  const url = arxivAbsUrl(p.ax) || p.url || p.pdf
  if (url) lines.push(`  url = {${url}},`)
  lines.push('}')
  return lines.join('\n')
}

function parseQuery(q: string): { groups: string[][] } {
  const trimmed = q.trim()
  if (!trimmed) return { groups: [] }
  // Split OR groups outside quotes
  const rawGroups: string[] = []
  let cur = ''
  let inQuote = false
  for (let i = 0; i < trimmed.length; i++) {
    const ch = trimmed[i]
    if (ch === '"') inQuote = !inQuote
    if (!inQuote && /\s/.test(ch)) {
      const rest = trimmed.slice(i).trimStart()
      const m = /^OR(?=\s|$)/i.exec(rest)
      if (m) {
        rawGroups.push(cur)
        cur = ''
        i += (trimmed.length - i - rest.length) + m[0].length - 1
        continue
      }
    }
    cur += ch
  }
  rawGroups.push(cur)

  const groups: string[][] = []
  for (const g of rawGroups) {
    const terms: string[] = []
    const re = /"([^"]+)"|(\S+)/g
    let m: RegExpExecArray | null
    while ((m = re.exec(g)) !== null) {
      const val = (m[1] || m[2] || '').toLowerCase().trim()
      if (val) terms.push(val)
    }
    if (terms.length) groups.push(terms)
  }
  return { groups }
}

function downloadBlob(filename: string, text: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([text], { type: mime })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 5000)
}

function initLibrary(root: HTMLElement) {
  if (root.dataset.libBound === '1') return
  root.dataset.libBound = '1'

  const commit = root.dataset.commit || ''
  const repo = root.dataset.repo || 'hhxpoint/ai-paper-library'
  const abortCtl = new AbortController()
  const signal = abortCtl.signal
  const on = (target: EventTarget, type: string, fn: EventListenerOrEventListenerObject, opts?: AddEventListenerOptions) => {
    target.addEventListener(type, fn, { ...opts, signal })
  }

  const manifest: ManifestData = (() => {
    const ssrScript = el('lib-manifest-inline')
    void ssrScript
    return window.__LIB_MANIFEST__ || { stats: { shardCount: Number(root.dataset.totalShards) || 0 }, venues: {} }
  })()

  // Fallback: fetch manifest from pinned commit if inline manifest absent
  let manifestReady: Promise<ManifestData> = Promise.resolve(manifest)
  if (!manifest || !manifest.venues || Object.keys(manifest.venues).length === 0) {
    manifestReady = fetchJsonMirrors('data/manifest.json')
      .then((m) => m as ManifestData)
      .catch(() => manifest)
  }

  const venueIds: string[] = []
  const venueMeta: Record<string, VenueStat> = {}
  const venueCcf: Record<string, string> = {}
  const ccfFromSSR: Record<string, string> = {}

  // Read venue list & CCF from SSR venue jump links and manifest once ready
  document.querySelectorAll<HTMLElement>('[data-matrix-v]').forEach((b) => {
    const v = b.dataset.matrixV || ''
    if (v && !venueIds.includes(v)) venueIds.push(v)
  })

  const shardCache = new Map<string, Paper[]>()
  const shardPromises = new Map<string, Promise<Paper[]>>()
  const failedSet = new Set<string>()
  const absCache = new Map<string, AbsSidecar>()
  const absPromises = new Map<string, Promise<AbsSidecar>>()

  const state = {
    q: '',
    scope: 'ta',
    venues: new Set<string>(venueIds),
    years: new Set<number>(),
    pres: new Set<string>(),
    awards: new Set<string>(),
    track: 'all',
    ccf: 'all',
    onlyPdf: false,
    onlyStar: false,
    sort: 'default',
    pageSize: 50,
    page: 1
  }

  let allYearsList: number[] = []
  let starred: Record<string, { t?: string; v?: string; y?: number; pdf?: string; ax?: string; url?: string; doi?: string }> = {}
  try {
    const raw = localStorage.getItem(STAR_KEY)
    if (raw) {
      const parsed = JSON.parse(raw)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) starred = parsed
      else if (Array.isArray(parsed)) for (const id of parsed) if (typeof id === 'string') starred[id] = {}
    }
  } catch {
    starred = {}
  }

  const saveStars = () => {
    try {
      localStorage.setItem(STAR_KEY, JSON.stringify(starred))
    } catch {
      // storage full or private mode: keep in-memory state
    }
    updateStarCount()
  }
  const updateStarCount = () => {
    const c = el('lib-star-count')
    if (c) c.textContent = String(Object.keys(starred).length)
  }

  let toastTimer: ReturnType<typeof setTimeout> | undefined
  const toast = (msg: string) => {
    const t = el('lib-toast')
    if (!t) return
    t.textContent = msg
    t.hidden = false
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      t.hidden = true
    }, 2600)
  }

  async function fetchTextTimeout(url: string, ms: number): Promise<Response> {
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), ms)
    const abortForward = () => ctl.abort()
    if (signal.aborted) ctl.abort()
    signal.addEventListener('abort', abortForward, { once: true })
    try {
      const res = await fetch(url, { signal: ctl.signal, mode: 'cors', credentials: 'omit' })
      return res
    } finally {
      clearTimeout(timer)
      signal.removeEventListener('abort', abortForward)
    }
  }

  async function fetchJsonMirrors(relPath: string): Promise<unknown> {
    const enc = relPath
      .split('/')
      .map((seg) => encodeURIComponent(seg))
      .join('/')
    const urls = [
      `https://cdn.jsdelivr.net/gh/${repo}@${commit}/${enc}`,
      `https://raw.githubusercontent.com/${repo}/${commit}/${enc}`
    ]
    let lastErr: unknown = null
    for (let round = 0; round < 2; round++) {
      for (const u of urls) {
        if (signal.aborted) throw new Error('aborted')
        try {
          const res = await fetchTextTimeout(u, round === 0 ? 12000 : 22000)
          if (!res.ok) throw new Error(`HTTP ${res.status}`)
          return await res.json()
        } catch (err) {
          lastErr = err
        }
      }
    }
    throw lastErr || new Error(`failed to load ${relPath}`)
  }

  function shardKey(v: string, y: number) {
    return `${v}|${y}`
  }

  async function loadShard(v: string, y: number): Promise<Paper[]> {
    const key = shardKey(v, y)
    if (shardCache.has(key)) return shardCache.get(key)!
    if (shardPromises.has(key)) return shardPromises.get(key)!
    const p = fetchJsonMirrors(`data/shards/${encodeURIComponent(v)}/${y}.json`)
      .then((obj) => {
        const data = obj as { v?: string; y?: number; papers?: Record<string, unknown>[] }
        const vm = venueMeta[v]
        const abbr = vm?.abbr || v.toUpperCase()
        const ccf = venueCcf[v] || '—'
        const list: Paper[] = []
        for (const r of data.papers || []) {
          const t = String(r.t || '')
          if (!t) continue
          list.push({
            i: String(r.i || `${v}-${y}-${t.slice(0, 24)}`),
            t,
            a: r.a ? String(r.a) : undefined,
            p: r.p ? String(r.p) : 'Main',
            pr: r.pr ? String(r.pr) : undefined,
            tr: r.tr ? String(r.tr) : undefined,
            area: r.area ? String(r.area) : undefined,
            aw: Array.isArray(r.aw) ? r.aw.map(String) : undefined,
            pdf: r.pdf ? String(r.pdf) : undefined,
            ax: r.ax ? String(r.ax) : undefined,
            url: r.url ? String(r.url) : undefined,
            doi: r.doi ? String(r.doi) : undefined,
            prj: r.prj ? String(r.prj) : undefined,
            or: r.or ? String(r.or) : undefined,
            v,
            y: Number(data.y || y),
            abbr,
            ccf
          })
        }
        shardCache.set(key, list)
        failedSet.delete(key)
        return list
      })
      .catch((err) => {
        failedSet.add(key)
        throw err
      })
      .finally(() => {
        shardPromises.delete(key)
      })
    shardPromises.set(key, p)
    return p
  }

  async function loadAbs(v: string, y: number): Promise<AbsSidecar> {
    const key = shardKey(v, y)
    if (absCache.has(key)) return absCache.get(key)!
    if (absPromises.has(key)) return absPromises.get(key)!
    const p = fetchJsonMirrors(`data/shards/${encodeURIComponent(v)}/${y}.abs.json`)
      .then((obj) => {
        const d = (obj || {}) as AbsSidecar
        absCache.set(key, d)
        return d
      })
      .catch(() => {
        const empty: AbsSidecar = {}
        absCache.set(key, empty)
        return empty
      })
      .finally(() => {
        absPromises.delete(key)
      })
    absPromises.set(key, p)
    return p
  }

  // Queue pump
  const queue: ShardJob[] = []
  const queuedKeys = new Set<string>()
  let activeJobs = 0
  let concurrency = 4
  let backgroundStarted = false
  let renderTimer: ReturnType<typeof setTimeout> | undefined
  let stopped = false

  function scheduleRender(delay = 120) {
    if (stopped) return
    if (renderTimer) clearTimeout(renderTimer)
    renderTimer = setTimeout(() => renderAll(), delay)
  }

  function updateProgress() {
    const total = Number(manifest.stats?.shardCount || 0) || (backgroundStarted ? queue.length + shardCache.size : 0)
    const loaded = shardCache.size
    const pct = total > 0 ? Math.min(100, Math.round((loaded / total) * 100)) : 0
    const bar = el('lib-load-bar')
    if (bar) bar.style.width = `${pct}%`
    const pctEl = el('lib-load-pct')
    if (pctEl) pctEl.textContent = `${loaded} / ${total || '?'} 分片`
    const statusEl = el('lib-load-status')
    const dot = el('lib-status-dot')
    if (statusEl) {
      if (loaded === 0 && activeJobs > 0) statusEl.textContent = `正在从数据仓拉取年份分片（已完成 0/${total}）…`
      else if (failedSet.size > 0 && activeJobs === 0 && queue.length === 0)
        statusEl.textContent = `已加载 ${loaded} 个分片；${failedSet.size} 个分片暂时拉取失败，可点右侧重试或检查网络（jsDelivr / GitHub Raw 双源自动切换）。`
      else if (loaded < total)
        statusEl.textContent = `已加载 ${loaded} 个年份分片，后台继续拉取剩余 ${total - loaded} 个；未加载年份暂未计入下方结果。`
      else statusEl.textContent = `全部 ${total} 个年份分片已加载完毕（含实时检索内存索引）。`
    }
    if (dot) {
      dot.classList.toggle('is-loading', activeJobs > 0 || queue.length > 0)
      dot.classList.toggle('is-done', total > 0 && loaded >= total && failedSet.size === 0)
    }
    const retryBtn = el('lib-retry-failed') as HTMLButtonElement | null
    if (retryBtn) retryBtn.hidden = failedSet.size === 0
  }

  function pump() {
    if (stopped) return
    while (activeJobs < concurrency && queue.length > 0) {
      const job = queue.shift()!
      queuedKeys.delete(job.key)
      activeJobs++
      updateProgress()
      loadShard(job.v, job.y)
        .catch(() => undefined)
        .finally(() => {
          activeJobs--
          updateProgress()
          scheduleRender(160)
          pump()
        })
    }
  }

  function enqueue(v: string, y: number, front = false) {
    const key = shardKey(v, y)
    if (shardCache.has(key) || shardPromises.has(key) || queuedKeys.has(key)) return
    const job = { key, v, y }
    if (front) queue.unshift(job)
    else queue.push(job)
    queuedKeys.add(key)
    pump()
  }

  function ensureRelevantLoaded(front = true) {
    const selectedV = state.venues.size ? venueIds.filter((v) => state.venues.has(v)) : venueIds
    const selectedY = state.years.size ? Array.from(state.years) : allYearsList
    const matching: ShardJob[] = []
    const others: ShardJob[] = []
    for (const v of venueIds) {
      for (const y of allYearsList) {
        if (!hasShard(v, y)) continue
        const key = shardKey(v, y)
        if (shardCache.has(key)) continue
        const isMatch = selectedV.includes(v) && selectedY.includes(y)
        if (isMatch) {
          if (!queuedKeys.has(key)) {
            matching.push({ key, v, y })
            queuedKeys.add(key)
          }
        } else {
          others.push({ key, v, y })
        }
      }
    }
    // Put matching first, dedupe queued ones naturally
    const restExisting = queue.filter((q) => !matching.some((m) => m.key === q.key))
    if (front) {
      queue.length = 0
      queue.push(...matching, ...restExisting)
    } else {
      queue.push(...matching)
    }
    void others
    concurrency = 6
    pump()
  }

  function hasShard(v: string, y: number): boolean {
    const ys = venueMeta[v]?.years
    return Boolean(ys && ys[String(y)])
  }

  function startBackgroundLoad() {
    if (backgroundStarted) return
    backgroundStarted = true
    concurrency = 4
    // Prioritize recent years first (2026, 2025, ...) then earlier years
    for (const v of venueIds) {
      for (const y of allYearsList) {
        if (hasShard(v, y)) enqueue(v, y, false)
      }
    }
    // Sort queue newest year first while preserving priority
    queue.sort((a, b) => b.y - a.y)
    pump()
  }

  // Filter + facet computation
  let currentFiltered: Paper[] = []
  let currentPageRows: Paper[] = []
  let lastScopeAbsNotice = ''

  function allLoadedPapers(): Paper[] {
    const out: Paper[] = []
    for (const arr of shardCache.values()) for (const p of arr) out.push(p)
    return out
  }

  function matchesFilter(p: Paper, filter: { groups: string[][] }, ignoreAwards = false): boolean {
    if (state.venues.size > 0 && !state.venues.has(p.v)) return false
    if (state.venues.size === 0) return false
    if (state.years.size > 0 && !state.years.has(p.y)) return false
    if (state.years.size === 0) return false
    if (state.ccf !== 'all' && p.ccf !== state.ccf) return false
    if (state.pres.size > 0 && !state.pres.has(p.p)) return false
    if (!ignoreAwards && state.awards.size > 0) {
      if (!p.aw || !p.aw.some((a) => state.awards.has(a))) return false
    }
    if (state.track === 'main' && p.tr) return false
    if (state.track === 'special' && !p.tr) return false
    if (state.onlyPdf && !(p.ax || p.pdf)) return false
    if (state.onlyStar && !starred[p.i]) return false
    if (filter.groups.length) {
      let hay: string
      if (state.scope === 't') hay = p.t.toLowerCase()
      else if (state.scope === 'abs') {
        const abs = absCache.get(shardKey(p.v, p.y))?.[p.i]?.ab || ''
        hay = `${p.t} ${p.a || ''} ${abs}`.toLowerCase()
      } else hay = `${p.t} ${p.a || ''}`.toLowerCase()
      let ok = false
      for (const group of filter.groups) {
        let groupOk = true
        for (const term of group) {
          if (!hay.includes(term)) {
            groupOk = false
            break
          }
        }
        if (groupOk) {
          ok = true
          break
        }
      }
      if (!ok) return false
    }
    return true
  }

  function compareDefault(a: Paper, b: Paper): number {
    const awa = a.aw && a.aw.length ? 1 : 0
    const awb = b.aw && b.aw.length ? 1 : 0
    if (awa !== awb) return awb - awa
    const pa = presRank(a.p)
    const pb = presRank(b.p)
    if (pa !== pb) return pb - pa
    return a.t.toLowerCase().localeCompare(b.t.toLowerCase())
  }

  function computeFiltered(): Paper[] {
    const filter = parseQuery(state.q)
    const rows = allLoadedPapers().filter((p) => matchesFilter(p, filter))
    const cmp = (a: Paper, b: Paper) => {
      switch (state.sort) {
        case 'year-desc':
          return b.y - a.y || compareDefault(a, b)
        case 'year-asc':
          return a.y - b.y || compareDefault(a, b)
        case 'title':
          return a.t.toLowerCase().localeCompare(b.t.toLowerCase()) || compareDefault(a, b)
        default:
          return compareDefault(a, b)
      }
    }
    rows.sort(cmp)
    return rows
  }

  // Facet chips rendering (event delegation used on containers)
  const knownAwards = new Set<string>()
  let lastAwardSig = ''
  let lastPresSig = ''

  function renderVenuePills() {
    const box = el('lib-venue-pills')
    if (!box) return
    box.replaceChildren()
    const ccfFilter = state.ccf
    for (const v of venueIds) {
      const meta = venueMeta[v]
      const abbr = meta?.abbr || v.toUpperCase()
      const ccf = venueCcf[v] || '—'
      if (ccfFilter !== 'all' && ccf !== ccfFilter) continue
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'lib-pill-btn'
      btn.dataset.venuePill = v
      btn.setAttribute('aria-pressed', String(state.venues.has(v)))
      const label = document.createElement('span')
      label.textContent = abbr
      const small = document.createElement('small')
      small.textContent = meta?.count ? fmtCompact(meta.count) : `CCF-${ccf}`
      btn.append(label, small)
      btn.title = `${abbr}（CCF-${ccf}）`
      box.appendChild(btn)
    }
    const countEl = el('lib-venue-count')
    if (countEl) {
      countEl.textContent = state.venues.size === venueIds.length ? '全部已选' : `已选 ${state.venues.size}/${venueIds.length}`
    }
  }

  function fmtCompact(n: number): string {
    return n >= 1000 ? `${(n / 1000).toFixed(1)}k` : String(n)
  }

  function renderYearPills() {
    const box = el('lib-year-chips')
    if (!box) return
    box.replaceChildren()
    for (const y of allYearsList) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'lib-pill-btn'
      btn.dataset.yearPill = String(y)
      btn.setAttribute('aria-pressed', String(state.years.has(y)))
      btn.textContent = String(y)
      box.appendChild(btn)
    }
  }

  function renderPresPills() {
    const box = el('lib-pres-pills')
    if (!box) return
    const counts = new Map<string, number>()
    for (const arr of shardCache.values()) {
      for (const p of arr) counts.set(p.p, (counts.get(p.p) || 0) + 1)
    }
    const keys = Array.from(new Set([...counts.keys(), ...Array.from(state.pres)])).sort(
      (a, b) => presRank(b) - presRank(a) || a.localeCompare(b)
    )
    const sig = keys.map((k) => `${k}:${counts.get(k) || 0}`).join(',') + '|' + Array.from(state.pres).sort().join(',')
    if (sig === lastPresSig) return
    lastPresSig = sig
    box.replaceChildren()
    for (const k of keys) {
      if (!counts.get(k) && !state.pres.has(k)) continue
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'lib-pill-btn'
      btn.dataset.presPill = k
      btn.setAttribute('aria-pressed', String(state.pres.has(k)))
      const s = document.createElement('span')
      s.textContent = k
      const sm = document.createElement('small')
      sm.textContent = String(counts.get(k) || 0)
      btn.append(s, sm)
      box.appendChild(btn)
    }
  }

  function updateAwMoreBtn(total: number) {
    const box = el('lib-aw-pills')
    const moreBtn = el('lib-aw-more')
    if (!box || !moreBtn) return
    const row = moreBtn.parentElement
    if (row) row.hidden = total <= AW_COLLAPSE_LIMIT
    const expanded = box.classList.contains('is-expanded')
    moreBtn.textContent = expanded ? '收起奖项标签 ↑' : `展开全部 ${total} 个奖项标签 ↓`
    moreBtn.setAttribute('aria-expanded', String(expanded))
  }

  function renderAwardPills() {
    const box = el('lib-aw-pills')
    if (!box) return
    const counts = new Map<string, number>()
    for (const arr of shardCache.values()) {
      for (const p of arr) {
        if (p.aw) for (const a of p.aw) {
          knownAwards.add(a)
          counts.set(a, (counts.get(a) || 0) + 1)
        }
      }
    }
    const keys = Array.from(knownAwards)
      .filter((k) => (counts.get(k) || 0) > 0 || state.awards.has(k))
      .sort((a, b) => (counts.get(b) || 0) - (counts.get(a) || 0) || a.localeCompare(b))
    updateAwMoreBtn(keys.length)
    const sig =
      keys.map((k) => `${k}:${counts.get(k) || 0}`).join(',') +
      '|' +
      Array.from(state.awards).sort().join(',') +
      `|loaded:${shardCache.size}`
    if (sig === lastAwardSig) return
    lastAwardSig = sig
    box.replaceChildren()
    for (const k of keys) {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'lib-pill-btn lib-pill-btn--aw'
      if (state.awards.has(k)) btn.classList.add('is-selected-pill')
      btn.dataset.awPill = k
      btn.setAttribute('aria-pressed', String(state.awards.has(k)))
      const s = document.createElement('span')
      s.textContent = k
      const sm = document.createElement('small')
      sm.textContent = String(counts.get(k) || 0)
      btn.append(s, sm)
      box.appendChild(btn)
    }
  }

  function renderActiveChips() {
    const box = el('lib-active-filters')
    if (!box) return
    box.replaceChildren()
    const addChip = (label: string, kind: string, val: string) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'lib-active-chip'
      b.dataset.removeKind = kind
      b.dataset.removeVal = val
      b.textContent = `${label} ×`
      box.appendChild(b)
    }
    if (state.q.trim()) addChip(`检索：${state.q.trim()}`, 'q', '')
    if (state.venues.size < venueIds.length) {
      const vs = venueIds.filter((v) => state.venues.has(v))
      if (vs.length <= 6) for (const v of vs) addChip(venueMeta[v]?.abbr || v, 'v', v)
      else addChip(`会议 ${vs.length} 项`, 'venues-all', '')
    }
    if (state.years.size > 0 && state.years.size < allYearsList.length) {
      const ys = Array.from(state.years).sort((a, b) => a - b)
      if (ys.length <= 4) for (const y of ys) addChip(String(y), 'y', String(y))
      else addChip(`年份 ${ys.length} 个`, 'years-all', '')
    }
    for (const p of state.pres) addChip(p, 'p', p)
    for (const a of state.awards) addChip(a, 'aw', a)
    if (state.ccf !== 'all') addChip(`CCF-${state.ccf}`, 'ccf', '')
    if (state.track !== 'all') addChip(state.track === 'main' ? '仅主轨道' : '仅特殊轨道', 'track', '')
    if (state.onlyPdf) addChip('仅 PDF', 'pdf', '')
    if (state.onlyStar) addChip('仅星标', 'star', '')
  }

  const starSvgOutline = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.55 5.18 5.72.83-4.14 4.03.98 5.69L12 16.66l-5.11 2.67.98-5.69-4.14-4.03 5.72-.83z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>'
  const starSvgFilled = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.6l2.55 5.18 5.72.83-4.14 4.03.98 5.69L12 16.66l-5.11 2.67.98-5.69-4.14-4.03 5.72-.83z" fill="#b73519" stroke="#b73519" stroke-width="1.2" stroke-linejoin="round"/></svg>'

  function safeHttp(u: string | undefined): string | undefined {
    if (!u) return undefined
    try {
      const url = new URL(u)
      if (url.protocol === 'http:' || url.protocol === 'https:') return url.toString()
    } catch {
      return undefined
    }
    return undefined
  }

  function makeBtnLink(text: string, url: string, primary = false, download = false): HTMLAnchorElement {
    const a = document.createElement('a')
    a.className = primary ? 'lib-mini-btn is-primary' : 'lib-mini-btn'
    a.href = url
    a.target = '_blank'
    a.rel = 'noopener noreferrer'
    if (download) a.download = ''
    a.textContent = text
    return a
  }

  function renderResults() {
    const box = el('lib-results')
    if (!box) return
    currentFiltered = computeFiltered()
    const total = currentFiltered.length
    const pages = Math.max(1, Math.ceil(total / state.pageSize))
    if (state.page > pages) state.page = pages
    const startIdx = (state.page - 1) * state.pageSize
    currentPageRows = currentFiltered.slice(startIdx, startIdx + state.pageSize)

    const summary = el('lib-result-summary')
    if (summary) {
      const loadedTotal = allLoadedPapers().length
      const scopeTxt = state.scope === 'abs' ? '（摘要范围：已拉取侧车的部分）' : ''
      summary.textContent = `已索引 ${fmtCompact(loadedTotal)} 篇（分片 ${shardCache.size}/${manifest.stats?.shardCount || '?'}）· 当前命中 ${total.toLocaleString('zh-CN')} 篇${scopeTxt}`
    }

    renderActiveChips()
    box.replaceChildren()
    const frag = document.createDocumentFragment()
    for (const p of currentPageRows) {
      const art = document.createElement('article')
      art.className = 'lib-pcard'

      const meta = document.createElement('div')
      meta.className = 'lib-pc-meta'
      const vSpan = document.createElement('span')
      vSpan.className = 'lib-pc-venue'
      vSpan.textContent = p.abbr
      const ySpan = document.createElement('span')
      ySpan.className = 'lib-pc-year'
      ySpan.textContent = String(p.y)
      const ccfSpan = document.createElement('span')
      ccfSpan.className = `lib-pc-ccf ${p.ccf === 'A' ? 'is-a' : ''}`
      ccfSpan.textContent = `CCF-${p.ccf}`
      meta.append(vSpan, ySpan, ccfSpan)

      const body = document.createElement('div')
      body.className = 'lib-pc-body'
      const h3 = document.createElement('h3')
      h3.className = 'lib-pc-title'
      const targetUrl = safeHttp(primaryReadUrl(p)) || safeHttp(p.url)
      if (targetUrl) {
        const a = makeBtnLink(p.t, targetUrl, false)
        a.className = ''
        h3.appendChild(a)
      } else {
        h3.textContent = p.t
      }
      body.appendChild(h3)

      if (p.a) {
        const au = document.createElement('p')
        au.className = 'lib-pc-authors'
        const parts = p.a.split(';').map((s) => s.trim()).filter(Boolean)
        au.textContent = parts.length > 10 ? `${parts.slice(0, 10).join(', ')} 等 ${parts.length} 位作者` : parts.join(', ')
        body.appendChild(au)
      }

      const tags = document.createElement('div')
      tags.className = 'lib-tag-row'
      for (const aw of p.aw || []) {
        const t = document.createElement('span')
        t.className = 'lib-tag lib-tag--aw'
        t.textContent = aw
        tags.appendChild(t)
      }
      const pt = document.createElement('span')
      pt.className = 'lib-tag'
      pt.textContent = p.p
      tags.appendChild(pt)
      if (p.tr) {
        const tt = document.createElement('span')
        tt.className = 'lib-tag lib-tag--tr'
        tt.textContent = p.tr
        tags.appendChild(tt)
      }
      if (p.pr && p.pr.toLowerCase() !== p.p.toLowerCase() && !/^(poster|accept)/i.test(p.pr)) {
        const prt = document.createElement('span')
        prt.className = 'lib-tag'
        prt.textContent = p.pr
        tags.appendChild(prt)
      }
      if (p.area) {
        const at = document.createElement('span')
        at.className = 'lib-tag'
        at.textContent = p.area
        tags.appendChild(at)
      }
      body.appendChild(tags)

      const actions = document.createElement('div')
      actions.className = 'lib-pc-actions'
      const axPdf = arxivPdfUrl(p)
      const pdfUrl = safeHttp(axPdf || p.pdf)
      const pageUrl = safeHttp(p.url)
      const absUrl = safeHttp(arxivAbsUrl(p.ax))
      if (pdfUrl) {
        const readBtn = makeBtnLink('阅读 PDF ↗', pdfUrl, true)
        if (axPdf) readBtn.title = 'arXiv 直读 PDF（已精确核对标题与年份，免验证直接打开）'
        actions.appendChild(readBtn)
        actions.appendChild(makeBtnLink('下载 PDF', pdfUrl, false, true))
      } else {
        actions.appendChild(makeBtnLink('arXiv 检索预印本 ↗', arxivSearchUrl(p.t), true))
      }
      if (absUrl) actions.appendChild(makeBtnLink('arXiv', absUrl))
      if (pageUrl && pageUrl !== pdfUrl) {
        actions.appendChild(makeBtnLink(pageUrl === p.pdf ? '出版方 PDF' : '论文主页', pageUrl))
      }
      if (p.doi) {
        const cleanDoi = p.doi.replace(/^https?:\/\/(dx\.)?doi\.org\//i, '')
        actions.appendChild(makeBtnLink('DOI', `https://doi.org/${cleanDoi}`))
      }
      const orUrl = safeHttp(p.or)
      if (orUrl && orUrl !== pageUrl) actions.appendChild(makeBtnLink('OpenReview', orUrl))
      const prjUrl = safeHttp(p.prj)
      if (prjUrl) actions.appendChild(makeBtnLink('项目页', prjUrl))
      if (!p.ax) {
        actions.appendChild(makeBtnLink('arXiv 检索', arxivSearchUrl(p.t)))
      }

      const absBtn = document.createElement('button')
      absBtn.type = 'button'
      absBtn.className = 'lib-mini-btn'
      absBtn.dataset.absToggle = p.i
      absBtn.textContent = '摘要'
      actions.appendChild(absBtn)

      const bibBtn = document.createElement('button')
      bibBtn.type = 'button'
      bibBtn.className = 'lib-mini-btn'
      bibBtn.dataset.bibOpen = p.i
      bibBtn.textContent = 'BibTeX'
      actions.appendChild(bibBtn)

      const starBtn = document.createElement('button')
      starBtn.type = 'button'
      starBtn.className = `lib-mini-btn lib-star-btn ${starred[p.i] ? 'is-starred' : ''}`
      starBtn.dataset.starToggle = p.i
      starBtn.title = starred[p.i] ? '取消星标收藏' : '加入星标收藏（保存在本机浏览器）'
      starBtn.setAttribute('aria-pressed', String(Boolean(starred[p.i])))
      starBtn.innerHTML = starred[p.i] ? starSvgFilled : starSvgOutline
      actions.appendChild(starBtn)

      body.appendChild(actions)

      const absHolder = document.createElement('div')
      absHolder.dataset.absHolder = p.i
      body.appendChild(absHolder)

      art.append(meta, body)
      frag.appendChild(art)
    }

    if (currentPageRows.length === 0) {
      const empty = document.createElement('div')
      empty.style.padding = '26px 12px'
      empty.style.textAlign = 'center'
      const msg = document.createElement('p')
      msg.style.color = 'var(--ink-2)'
      msg.textContent = shardCache.size === 0
        ? '正在拉取年份分片，请稍候（也可点上方「立即加载全部年份」加速）。'
        : state.venues.size === 0 || state.years.size === 0
          ? '当前没有选择会议或年份，请勾选至少一项。'
          : '当前已加载范围内没有符合筛选条件的论文；可能相关年份尚未加载完，可点「立即加载全部年份」后再查。'
      empty.appendChild(msg)
      const resetBtn = document.createElement('button')
      resetBtn.type = 'button'
      resetBtn.className = 'lib-mini-btn'
      resetBtn.dataset.resetAll = '1'
      resetBtn.textContent = '重置全部筛选'
      empty.appendChild(resetBtn)
      frag.appendChild(empty)
    }
    box.appendChild(frag)

    renderPagination(pages)
    syncUrl()
  }

  function renderPagination(pages: number) {
    const box = el('lib-pagination')
    if (!box) return
    box.replaceChildren()
    if (pages <= 1) return
    const mk = (label: string, page: number, disabled = false, current = false) => {
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'lib-page-btn'
      b.dataset.pageGo = String(page)
      b.textContent = label
      b.disabled = disabled
      if (current) b.setAttribute('aria-current', 'page')
      box.appendChild(b)
    }
    mk('上一页', state.page - 1, state.page <= 1)
    const nums = new Set<number>([1, pages, state.page - 1, state.page, state.page + 1, state.page - 2, state.page + 2])
    let prev = 0
    for (const n of Array.from(nums).filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b)) {
      if (prev && n - prev > 1) {
        const dots = document.createElement('span')
        dots.textContent = '…'
        dots.style.padding = '0 4px'
        box.appendChild(dots)
      }
      mk(String(n), n, false, n === state.page)
      prev = n
    }
    mk('下一页', state.page + 1, state.page >= pages)
  }

  function renderAll() {
    renderVenuePills()
    renderYearPills()
    renderPresPills()
    renderAwardPills()
    renderResults()
  }

  // URL sync
  let booted = false
  function syncUrl() {
    if (!booted) return
    try {
      const params = new URLSearchParams()
      if (state.q.trim()) params.set('q', state.q.trim())
      if (state.scope !== 'ta') params.set('scope', state.scope)
      if (state.venues.size > 0 && state.venues.size !== venueIds.length) params.set('v', venueIds.filter((v) => state.venues.has(v)).join(','))
      if (state.years.size > 0 && state.years.size !== allYearsList.length) params.set('y', Array.from(state.years).sort((a, b) => a - b).join(','))
      if (state.pres.size) params.set('p', Array.from(state.pres).join(','))
      if (state.awards.size) params.set('aw', Array.from(state.awards).join(','))
      if (state.ccf !== 'all') params.set('ccf', state.ccf)
      if (state.track !== 'all') params.set('trk', state.track)
      if (state.onlyPdf) params.set('pdf', '1')
      if (state.onlyStar) params.set('star', '1')
      if (state.sort !== 'default') params.set('sort', state.sort)
      if (state.pageSize !== 50) params.set('ps', String(state.pageSize))
      if (state.page > 1) params.set('page', String(state.page))
      const qs = params.toString()
      const next = `${location.pathname}${qs ? `?${qs}` : ''}${location.hash}`
      if (`${location.pathname}${location.search}` !== `${location.pathname}${qs ? `?${qs}` : ''}`) {
        history.replaceState(null, '', next)
      }
    } catch {
      // ignore history errors in sandboxed contexts
    }
  }

  function applyUrlParams() {
    const params = new URLSearchParams(location.search)
    const q = params.get('q')
    if (q) state.q = q
    const venueParam = params.get('v') || params.get('venue')
    if (venueParam) {
      const vs = venueParam.split(',').map((s) => s.trim()).filter((v) => venueIds.includes(v))
      if (vs.length) state.venues = new Set(vs)
    }
    const yParam = params.get('y') || params.get('year')
    if (yParam) {
      const ys = yParam.split(',').map(Number).filter((y) => allYearsList.includes(y))
      if (ys.length) state.years = new Set(ys)
    }
    const pParam = params.get('p')
    if (pParam) state.pres = new Set(pParam.split(',').filter(Boolean))
    const awParam = params.get('aw')
    if (awParam) state.awards = new Set(awParam.split(',').filter(Boolean))
    const ccf = params.get('ccf')
    if (ccf === 'A' || ccf === 'B') state.ccf = ccf
    const trk = params.get('trk')
    if (trk === 'main' || trk === 'special') state.track = trk
    if (params.get('pdf') === '1') state.onlyPdf = true
    if (params.get('star') === '1') state.onlyStar = true
    const sort = params.get('sort')
    if (sort && ['default', 'year-desc', 'year-asc', 'title'].includes(sort)) state.sort = sort
    const ps = Number(params.get('ps'))
    if ([30, 50, 100].includes(ps)) state.pageSize = ps
    const pg = Number(params.get('page'))
    if (pg >= 1) state.page = Math.floor(pg)
    const scope = params.get('scope')
    if (scope === 't' || scope === 'abs' || scope === 'ta') state.scope = scope
  }

  function syncControlsFromState() {
    const qInput = el<HTMLInputElement>('lib-q')
    if (qInput) qInput.value = state.q
    const scope = el<HTMLSelectElement>('lib-scope')
    if (scope) scope.value = state.scope
    const ccf = el<HTMLSelectElement>('lib-ccf')
    if (ccf) ccf.value = state.ccf
    const sort = el<HTMLSelectElement>('lib-sort')
    if (sort) sort.value = state.sort
    const ps = el<HTMLSelectElement>('lib-page-size')
    if (ps) ps.value = String(state.pageSize)
    const pdf = el<HTMLInputElement>('lib-only-pdf')
    if (pdf) pdf.checked = state.onlyPdf
    const star = el<HTMLInputElement>('lib-only-star')
    if (star) star.checked = state.onlyStar
    document.querySelectorAll<HTMLInputElement>(`input[name="lib-track"]`).forEach((r) => {
      r.checked = r.value === state.track
    })
  }

  function resetAll() {
    state.q = ''
    state.scope = 'ta'
    state.venues = new Set(venueIds)
    state.years = new Set(allYearsList)
    state.pres.clear()
    state.awards.clear()
    state.ccf = 'all'
    state.track = 'all'
    state.onlyPdf = false
    state.onlyStar = false
    state.sort = 'default'
    state.pageSize = 50
    state.page = 1
    syncControlsFromState()
    lastPresSig = ''
    lastAwardSig = ''
    renderAll()
  }

  // BibTeX modal
  let modalPaper: Paper | null = null
  const modal = el('lib-bib-modal')
  const openBibModal = (p: Paper) => {
    modalPaper = p
    const vm = venueMeta[p.v]
    const booktitle = vm?.full || vm?.abbr || p.abbr
    const text = toBibtex(p, booktitle)
    const pre = el('lib-bib-modal-pre')
    if (pre) pre.textContent = text
    if (modal) modal.hidden = false
  }
  const closeBibModal = () => {
    if (modal) modal.hidden = true
    modalPaper = null
  }

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      toast('已复制到剪贴板')
    } catch {
      const ta = document.createElement('textarea')
      ta.value = text
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      ta.remove()
      toast('已复制到剪贴板')
    }
  }

  function exportBib(rows: Paper[], label: string) {
    if (!rows.length) {
      toast('当前没有可导出的论文')
      return
    }
    const entries = rows.map((p) => toBibtex(p, venueMeta[p.v]?.full || venueMeta[p.v]?.abbr || p.abbr))
    downloadBlob(`bibliotheca-${label}-${rows.length}.bib`, entries.join('\n\n') + '\n', 'application/x-bibtex;charset=utf-8')
    toast(`已导出 ${rows.length} 篇 BibTeX（当前已加载范围）`)
  }

  function toggleStar(p: Paper) {
    if (starred[p.i]) {
      delete starred[p.i]
    } else {
      starred[p.i] = { t: p.t, v: p.v, y: p.y, pdf: p.pdf, ax: p.ax, url: p.url, doi: p.doi }
    }
    saveStars()
    renderResults()
  }

  async function handleAbsToggle(id: string) {
    const holder = document.querySelector<HTMLElement>(`[data-abs-holder="${CSS.escape(id)}"]`)
    if (!holder) return
    const btn = document.querySelector<HTMLElement>(`[data-abs-toggle="${CSS.escape(id)}"]`)
    if (holder.childNodes.length > 0) {
      holder.replaceChildren()
      if (btn) btn.textContent = '摘要'
      return
    }
    const loading = document.createElement('div')
    loading.className = 'lib-pc-abs-loading'
    loading.textContent = '正在拉取摘要侧车…'
    holder.appendChild(loading)
    const paper = currentPageRows.find((p) => p.i === id)
    if (!paper) return
    const side = await loadAbs(paper.v, paper.y)
    if (!holder.isConnected) return
    holder.replaceChildren()
    const ab = side[paper.i]?.ab
    if (ab) {
      const div = document.createElement('div')
      div.className = 'lib-pc-abs'
      div.textContent = ab
      holder.appendChild(div)
      if (btn) btn.textContent = '收起摘要'
    } else {
      const div = document.createElement('div')
      div.className = 'lib-pc-abs-loading'
      div.textContent = '该来源未提供结构化摘要，可点「论文主页」查看出版方页面摘要。'
      holder.appendChild(div)
    }
  }

  // Event bindings (delegated)
  on(el('lib-q') || root, 'input', (e) => {
    const t = e.target as HTMLInputElement
    if (t.id !== 'lib-q') return
    state.q = t.value
    state.page = 1
    scheduleRender(160)
    ensureRelevantLoaded(true)
  })

  on(el('lib-clear-q') || root, 'click', () => {
    state.q = ''
    state.page = 1
    syncControlsFromState()
    renderAll()
  })

  on(el('lib-scope') || root, 'change', (e) => {
    const v = (e.target as HTMLSelectElement).value
    if (!['ta', 't', 'abs'].includes(v)) return
    state.scope = v
    state.page = 1
    if (v === 'abs') {
      toast('摘要检索仅覆盖已拉取侧车的论文；正在后台补拉当前筛选范围的摘要。')
      prefetchAbstractsForCurrentFilter()
    }
    renderAll()
  })

  on(el('lib-venue-pills') || root, 'click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-venue-pill]')
    if (!target) return
    const v = target.dataset.venuePill || ''
    if (state.venues.has(v)) state.venues.delete(v)
    else state.venues.add(v)
    state.page = 1
    renderAll()
    ensureRelevantLoaded(true)
  })

  on(el('lib-year-chips') || root, 'click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-year-pill]')
    if (!target) return
    const y = Number(target.dataset.yearPill)
    if (state.years.has(y)) state.years.delete(y)
    else state.years.add(y)
    state.page = 1
    renderAll()
    ensureRelevantLoaded(true)
  })

  on(el('lib-pres-pills') || root, 'click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-pres-pill]')
    if (!target) return
    const p = target.dataset.presPill || ''
    if (state.pres.has(p)) state.pres.delete(p)
    else state.pres.add(p)
    state.page = 1
    renderAll()
  })

  on(el('lib-aw-pills') || root, 'click', (e) => {
    const target = (e.target as HTMLElement).closest<HTMLElement>('[data-aw-pill]')
    if (!target) return
    const a = target.dataset.awPill || ''
    if (state.awards.has(a)) state.awards.delete(a)
    else state.awards.add(a)
    state.page = 1
    renderAll()
    ensureRelevantLoaded(true)
  })

  on(el('lib-aw-more') || root, 'click', () => {
    const box = el('lib-aw-pills')
    if (!box) return
    box.classList.toggle('is-expanded')
    renderAwardPills()
  })

  on(document, 'click', (e) => {
    if (stopped) return
    const t = e.target as HTMLElement
    const closeChip = t.closest<HTMLElement>('[data-remove-kind]')
    if (closeChip) {
      const kind = closeChip.dataset.removeKind || ''
      const val = closeChip.dataset.removeVal || ''
      if (kind === 'q') {
        state.q = ''
        syncControlsFromState()
      } else if (kind === 'venues-all') state.venues = new Set(venueIds)
      else if (kind === 'years-all') state.years = new Set(allYearsList)
      else if (kind === 'v') {
        state.venues.delete(val)
        if (!state.venues.size) state.venues = new Set(venueIds)
      } else if (kind === 'y') {
        state.years.delete(Number(val))
        if (!state.years.size) state.years = new Set(allYearsList)
      }
      else if (kind === 'p') state.pres.delete(val)
      else if (kind === 'aw') state.awards.delete(val)
      else if (kind === 'ccf') {
        state.ccf = 'all'
        syncControlsFromState()
      } else if (kind === 'track') {
        state.track = 'all'
        syncControlsFromState()
      } else if (kind === 'pdf') {
        state.onlyPdf = false
        syncControlsFromState()
      } else if (kind === 'star') {
        state.onlyStar = false
        syncControlsFromState()
      }
      state.page = 1
      renderAll()
      return
    }

    const pageBtn = t.closest<HTMLElement>('[data-page-go]')
    if (pageBtn) {
      const p = Number(pageBtn.dataset.pageGo)
      if (p >= 1) {
        state.page = p
        renderResults()
        document.getElementById('repertorium')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }
      return
    }

    const bibBtn = t.closest<HTMLElement>('[data-bib-open]')
    if (bibBtn) {
      const id = bibBtn.dataset.bibOpen
      const found = currentPageRows.find((p) => p.i === id) || allLoadedPapers().find((p) => p.i === id)
      if (found) openBibModal(found)
      return
    }

    const starBtn = t.closest<HTMLElement>('[data-star-toggle]')
    if (starBtn) {
      const id = starBtn.dataset.starToggle
      const found = currentPageRows.find((p) => p.i === id) || allLoadedPapers().find((p) => p.i === id)
      if (found) toggleStar(found)
      return
    }

    const absBtn = t.closest<HTMLElement>('[data-abs-toggle]')
    if (absBtn) {
      void handleAbsToggle(absBtn.dataset.absToggle || '')
      return
    }

    if (t.closest('[data-reset-all]')) {
      resetAll()
      return
    }

    // Cross-links from featured cards and venue cards and matrix cells
    const pickTitle = t.closest<HTMLElement>('[data-lib-pick-title]')
    if (pickTitle) {
      const title = pickTitle.dataset.libPickTitle || ''
      state.q = `"${title.replace(/"/g, '')}"`
      state.venues = new Set(venueIds)
      state.years = new Set(allYearsList)
      state.awards.clear()
      state.pres.clear()
      state.onlyStar = false
      state.page = 1
      syncControlsFromState()
      ensureRelevantLoaded(true)
      renderAll()
      document.getElementById('repertorium')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }

    const pickVenue = t.closest<HTMLElement>('[data-lib-pick-venue]')
    if (pickVenue) {
      const v = pickVenue.dataset.libPickVenue || ''
      state.venues = new Set(venueIds.includes(v) ? [v] : venueIds)
      state.years = new Set(allYearsList)
      state.page = 1
      ensureRelevantLoaded(true)
      renderAll()
      document.getElementById('repertorium')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }

    const matrixCell = t.closest<HTMLElement>('[data-matrix-v]')
    if (matrixCell && matrixCell.classList.contains('lib-mx-cell')) {
      const v = matrixCell.dataset.matrixV || ''
      const y = Number(matrixCell.dataset.matrixY)
      state.venues = new Set(venueIds.includes(v) ? [v] : venueIds)
      state.years = new Set(allYearsList.includes(y) ? [y] : allYearsList)
      state.awards.clear()
      state.pres.clear()
      state.page = 1
      ensureRelevantLoaded(true)
      renderAll()
      document.getElementById('repertorium')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  })

  on(el('lib-venue-all') || root, 'click', () => {
    state.venues = new Set(venueIds)
    state.page = 1
    renderAll()
  })
  on(el('lib-venue-none') || root, 'click', () => {
    state.venues = new Set()
    state.page = 1
    renderAll()
  })

  on(el('lib-year-recent') || root, 'click', () => {
    const maxY = allYearsList[allYearsList.length - 1] || new Date().getFullYear()
    state.years = new Set(allYearsList.filter((y) => y >= maxY - 2))
    state.page = 1
    renderAll()
    ensureRelevantLoaded(true)
  })
  on(el('lib-year-all') || root, 'click', () => {
    state.years = new Set(allYearsList)
    state.page = 1
    renderAll()
    ensureRelevantLoaded(true)
  })

  on(el('lib-ccf') || root, 'change', (e) => {
    state.ccf = (e.target as HTMLSelectElement).value
    state.page = 1
    renderVenuePills()
    renderResults()
  })

  document.querySelectorAll<HTMLInputElement>(`input[name="lib-track"]`).forEach((r) => {
    on(r, 'change', () => {
      state.track = (document.querySelector<HTMLInputElement>(`input[name="lib-track"]:checked`)?.value || 'all')
      state.page = 1
      renderResults()
    })
  })

  on(el('lib-only-pdf') || root, 'change', (e) => {
    state.onlyPdf = (e.target as HTMLInputElement).checked
    state.page = 1
    renderResults()
  })
  on(el('lib-only-star') || root, 'change', (e) => {
    state.onlyStar = (e.target as HTMLInputElement).checked
    state.page = 1
    renderResults()
  })
  on(el('lib-sort') || root, 'change', (e) => {
    state.sort = (e.target as HTMLSelectElement).value
    state.page = 1
    renderResults()
  })
  on(el('lib-page-size') || root, 'change', (e) => {
    state.pageSize = Number((e.target as HTMLSelectElement).value) || 50
    state.page = 1
    renderResults()
  })

  on(el('lib-reset') || root, 'click', () => resetAll())

  document.querySelectorAll<HTMLElement>('[data-aw-preset]').forEach((btn) => {
    on(btn, 'click', () => {
      const preset = btn.dataset.awPreset
      if (preset === 'clear') state.awards.clear()
      else if (preset === 'bestout') {
        state.awards.clear()
        for (const k of knownAwards) {
          const kl = k.toLowerCase()
          if ((kl.includes('best') || kl.includes('outstanding')) && !kl.includes('honorable') && !kl.includes('runner') && !kl.includes('candidate')) {
            state.awards.add(k)
          }
        }
      } else if (preset === 'allhonor') {
        state.awards.clear()
        for (const k of knownAwards) {
          if (!k.toLowerCase().includes('candidate')) state.awards.add(k)
        }
      }
      state.page = 1
      lastAwardSig = ''
      renderAll()
      ensureRelevantLoaded(true)
    })
  })

  on(el('lib-load-all') || root, 'click', () => {
    concurrency = 6
    startBackgroundLoad()
    // Move all unloaded to front in year-desc order
    queue.sort((a, b) => b.y - a.y)
    pump()
    toast('正在加速拉取全部年份分片')
  })
  on(el('lib-load-focus') || root, 'click', () => {
    ensureRelevantLoaded(true)
    toast('已优先加载当前筛选的会议与年份分片')
  })
  on(el('lib-retry-failed') || root, 'click', () => {
    for (const key of Array.from(failedSet)) {
      const [v, yStr] = key.split('|')
      failedSet.delete(key)
      enqueue(v, Number(yStr), true)
    }
    pump()
  })

  on(el('lib-export-bib') || root, 'click', () => exportBib(currentFiltered, 'filtered'))
  on(el('lib-export-page-bib') || root, 'click', () => exportBib(currentPageRows, 'page'))

  on(el('lib-star-export') || root, 'click', () => {
    const payload = {
      source: 'Bibliotheca · hhxpoint.github.io/library/',
      exportedAt: new Date().toISOString(),
      n: Object.keys(starred).length,
      stars: Object.entries(starred).map(([id, meta]) => ({ id, ...meta }))
    }
    downloadBlob(`bibliotheca-stars-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(payload, null, 2), 'application/json')
  })

  on(el('lib-star-import') || root, 'click', () => {
    el<HTMLInputElement>('lib-star-file')?.click()
  })

  on(el('lib-star-file') || root, 'change', async (e) => {
    const input = e.target as HTMLInputElement
    const file = input.files?.[0]
    if (!file) return
    try {
      const parsed = JSON.parse(await file.text())
      let count = 0
      const items: Array<{ id: string; [k: string]: unknown }> = []
      if (Array.isArray(parsed)) {
        for (const it of parsed) if (it && (it.id || it.i)) items.push({ id: String(it.id || it.i), ...it })
      } else if (parsed && Array.isArray(parsed.stars)) {
        for (const it of parsed.stars) if (it && (it.id || it.i)) items.push({ id: String(it.id || it.i), ...it })
      } else if (parsed && typeof parsed === 'object') {
        for (const [k, v] of Object.entries(parsed)) {
          if (k === 'n' || k === 'source' || k === 'exportedAt') continue
          items.push({ id: k, ...(typeof v === 'object' && v ? (v as Record<string, unknown>) : {}) })
        }
      }
      for (const it of items) {
        starred[it.id] = {
          t: it.t as string | undefined,
          v: it.v as string | undefined,
          y: it.y as number | undefined,
          pdf: it.pdf as string | undefined,
          ax: it.ax as string | undefined,
          url: it.url as string | undefined,
          doi: it.doi as string | undefined
        }
        count++
      }
      saveStars()
      renderAll()
      toast(`已合并导入 ${count} 条星标记录`)
    } catch {
      toast('导入失败：请选择之前导出的星标 JSON 文件')
    } finally {
      input.value = ''
    }
  })

  on(el('lib-bib-close') || root, 'click', () => closeBibModal())
  on(modal || root, 'click', (e) => {
    if (e.target === modal) closeBibModal()
  })
  on(el('lib-bib-copy') || root, 'click', () => {
    const pre = el('lib-bib-modal-pre')
    if (pre) void copyText(pre.textContent || '')
  })
  on(el('lib-bib-download') || root, 'click', () => {
    if (!modalPaper) return
    const text = toBibtex(modalPaper, venueMeta[modalPaper.v]?.full || modalPaper.abbr)
    downloadBlob(`${bibtexKey(modalPaper)}.bib`, text + '\n', 'application/x-bibtex;charset=utf-8')
  })

  on(document, 'keydown', (ev) => {
    const e = ev as KeyboardEvent
    if (stopped) return
    const active = document.activeElement as HTMLElement | null
    const inField = active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName)
    if (e.key === 'Escape') {
      if (modal && !modal.hidden) {
        closeBibModal()
        return
      }
      if (active?.id === 'lib-q') {
        state.q = ''
        state.page = 1
        syncControlsFromState()
        renderAll()
      }
      return
    }
    if (e.key === '/' && !inField && !(modal && !modal.hidden)) {
      e.preventDefault()
      const qInput = el<HTMLInputElement>('lib-q')
      qInput?.focus()
      document.getElementById('repertorium')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  })

  // Abstract prefetch for abstract scope
  let absPrefetchTimer: ReturnType<typeof setTimeout> | undefined
  function prefetchAbstractsForCurrentFilter() {
    if (absPrefetchTimer) clearTimeout(absPrefetchTimer)
    absPrefetchTimer = setTimeout(() => {
      if (state.scope !== 'abs') return
      const pairs: Array<[string, number]> = []
      for (const v of venueIds) {
        if (!state.venues.has(v)) continue
        for (const y of state.years) {
          if (hasShard(v, y) && !absCache.has(shardKey(v, y))) pairs.push([v, y])
        }
      }
      let idx = 0
      const worker = async () => {
        while (idx < pairs.length && !stopped && state.scope === 'abs') {
          const [v, y] = pairs[idx++]
          await loadAbs(v, y)
        }
      }
      void Promise.all([worker(), worker(), worker()])
        .then(() => {
          if (state.scope === 'abs' && !stopped) renderResults()
        })
        .catch(() => undefined)
      void lastScopeAbsNotice
    }, 350)
  }

  // Print: populate clean print list from current filtered rows (or SSR snapshot)
  const ssrSnapshot: string[] = []
  document.querySelectorAll<HTMLElement>('#lib-results .lib-pcard').forEach((card) => {
    const meta = card.querySelector('.lib-pc-venue')?.textContent || ''
    const y = card.querySelector('.lib-pc-year')?.textContent || ''
    const title = card.querySelector('.lib-pc-title')?.textContent || ''
    ssrSnapshot.push(`${meta} ${y} · ${title}`)
  })

  const fillPrintList = () => {
    const box = el('lib-print-list')
    if (!box) return
    box.replaceChildren()
    const head = document.createElement('p')
    head.style.fontSize = '10px'
    head.style.marginBottom = '6px'
    const rows: Paper[] = currentFiltered
    head.textContent = rows.length
      ? `当前筛选名录（已加载范围，共命中 ${rows.length} 篇，以下列前 ${Math.min(60, rows.length)} 篇；完整交互筛选请访问 hhxpoint.github.io/library/）：`
      : '部分荣誉论文静态名录（当前筛选无结果或未加载分片）：'
    box.appendChild(head)
    if (rows.length) {
      for (const p of rows.slice(0, 60)) {
        const div = document.createElement('div')
        div.className = 'lib-print-item'
        const b = document.createElement('b')
        b.textContent = `${p.abbr} ${p.y} · `
        const titleSpan = document.createElement('span')
        titleSpan.textContent = `${p.t} `
        const tagSpan = document.createElement('span')
        tagSpan.style.color = '#5a4f40'
        tagSpan.textContent = `[${p.p}${p.aw?.length ? ' · ' + p.aw.join(' / ') : ''}]${p.a ? ' — ' + p.a.split(';').slice(0, 3).join(', ') : ''}`
        div.append(b, titleSpan, tagSpan)
        box.appendChild(div)
      }
    } else {
      for (const line of ssrSnapshot) {
        const div = document.createElement('div')
        div.className = 'lib-print-item'
        div.textContent = line
        box.appendChild(div)
      }
    }
  }
  on(window, 'beforeprint', () => fillPrintList())
  on(window, 'afterprint', () => {
    const box = el('lib-print-list')
    if (box) box.replaceChildren()
  })

  // Initial boot
  updateStarCount()
  manifestReady
    .then((m) => {
      if (stopped) return
      for (const [vid, vm] of Object.entries(m.venues || {})) {
        venueMeta[vid] = vm
        if (!venueIds.includes(vid)) venueIds.push(vid)
      }
      // Venue order follows matrix rows (VENUE_DOSSIERS order)
      const ordered: string[] = []
      document.querySelectorAll<HTMLElement>('.lib-matrix tbody tr').forEach((tr) => {
        const btn = tr.querySelector<HTMLElement>('[data-matrix-v]')
        if (btn?.dataset.matrixV) ordered.push(btn.dataset.matrixV)
      })
      if (ordered.length) {
        venueIds.length = 0
        venueIds.push(...ordered)
      }
      // CCF grades from SSR badge text
      document.querySelectorAll<HTMLElement>('.lib-matrix tbody tr').forEach((tr) => {
        const btn = tr.querySelector<HTMLElement>('[data-matrix-v]')
        const ccfEl = tr.querySelector<HTMLElement>('.lib-ccf-mini')
        if (btn?.dataset.matrixV && ccfEl) {
          const txt = ccfEl.textContent?.trim() || 'A'
          ccfFromSSR[btn.dataset.matrixV] = txt
          venueCcf[btn.dataset.matrixV] = txt
        }
      })

      const yearSet = new Set<number>()
      for (const vm of Object.values(venueMeta)) for (const k of Object.keys(vm.years || {})) yearSet.add(Number(k))
      allYearsList = Array.from(yearSet).sort((a, b) => a - b)
      if (!allYearsList.length) allYearsList = [2026, 2025, 2024]

      state.years = new Set(allYearsList)
      state.venues = new Set(venueIds)
      applyUrlParams()
      syncControlsFromState()
      renderAll()
      setTimeout(() => {
        booted = true
      }, 0)
      updateProgress()
      startBackgroundLoad()
    })
    .catch(() => {
      const statusEl = el('lib-load-status')
      if (statusEl) statusEl.textContent = '读取清单失败，请稍后刷新页面重试。'
    })

  const cleanup = () => {
    if (stopped) return
    stopped = true
    abortCtl.abort()
    if (renderTimer) clearTimeout(renderTimer)
    if (toastTimer) clearTimeout(toastTimer)
    if (absPrefetchTimer) clearTimeout(absPrefetchTimer)
    root.dataset.libBound = '0'
  }
  on(document, 'astro:before-swap', () => cleanup(), { once: true })
}

declare global {
  interface Window {
    __LIB_MANIFEST__?: ManifestData
  }
}

function bootLibrary() {
  const root = document.getElementById('lib-root')
  if (root) initLibrary(root)
}

onBoot()
function onBoot() {
  document.addEventListener('astro:page-load', bootLibrary)
  document.addEventListener('astro:before-swap', () => {
    // Individual instance cleans itself via root listener; nothing else needed.
  })
  if (document.readyState !== 'loading') queueMicrotask(bootLibrary)
  else document.addEventListener('DOMContentLoaded', bootLibrary, { once: true })
}
