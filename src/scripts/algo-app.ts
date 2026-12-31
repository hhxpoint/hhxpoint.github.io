import { CATALOG, CATALOG_BY_ID, GROUP_BY_ID, GROUPS } from '../lib/algo/catalog'
import { loadAlgorithm, prefetchGroup, isChunkLoadError } from '../lib/algo/loaders'
import { parseSource, type ParsedSource } from '../lib/algo/builder'
import type { Algorithm, Lang, TraceRun, TraceStep } from '../lib/algo/types'
import { escapeHtml, highlightLine } from './algo/highlight'
import { renderViews } from './algo/views'
import { createRoadmap, type RoadmapController, type RoadmapFilter } from './algo/roadmap'
import { TraceClient } from './algo/trace-client'

type LearnStatus = 'unseen' | 'learning' | 'mastered'

interface ProgressStore {
  status: Record<string, LearnStatus>
  stars: string[]
  lang: Lang
  lastAlgo: string
}

const STORAGE_KEY = 'hhx-algo-progress:v1'

const ICON = {
  start: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M4 3.5v9M11.5 4l-5 4 5 4z"/></svg>',
  prev: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M10.5 3.5l-4.5 4.5 4.5 4.5"/></svg>',
  next: '<svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M5.5 3.5l4.5 4.5-4.5 4.5"/></svg>',
  play: '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><path d="M5 3.2l8 4.8-8 4.8z"/></svg>',
  pause: '<svg viewBox="0 0 16 16" width="14" height="14" fill="currentColor"><rect x="4" y="3.2" width="2.8" height="9.6"/><rect x="9.2" y="3.2" width="2.8" height="9.6"/></svg>',
  star: '<svg viewBox="0 0 18 18" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M9 2.2l2.1 4.3 4.7.7-3.4 3.3.8 4.7L9 12.9l-4.2 2.3.8-4.7-3.4-3.3 4.7-.7z"/></svg>'
}

function loadProgress(): ProgressStore {
  const fallback: ProgressStore = { status: {}, stars: [], lang: 'cpp', lastAlgo: 'sliding-window' }
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return fallback
    const data = JSON.parse(raw) as Partial<ProgressStore>
    return {
      status: data.status && typeof data.status === 'object' ? data.status : {},
      stars: Array.isArray(data.stars) ? data.stars.filter((s): s is string => typeof s === 'string') : [],
      lang: data.lang === 'py' ? 'py' : 'cpp',
      lastAlgo: data.lastAlgo && CATALOG_BY_ID[data.lastAlgo] ? data.lastAlgo : fallback.lastAlgo
    }
  } catch {
    return fallback
  }
}

function saveProgress(store: ProgressStore): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store))
  } catch {
    // Storage may be disabled; the session still works in memory.
  }
}

function statusLabel(s: LearnStatus): string {
  return s === 'mastered' ? '已掌握' : s === 'learning' ? '在学' : '未学'
}

function mountAlgoPage(): void {
  const root = document.querySelector<HTMLElement>('[data-algo-root]')
  if (!root || root.dataset.bound === '1') return
  root.dataset.bound = '1'

  const ac = new AbortController()
  const listen = <K extends keyof HTMLElementEventMap>(
    target: Element | Document | Window,
    type: K | string,
    fn: (ev: any) => void,
    opts: AddEventListenerOptions = {}
  ) => target.addEventListener(type, fn as EventListener, { ...opts, signal: ac.signal })

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  const reducedMotion = () => reducedMotionQuery.matches

  const q = <T extends Element = HTMLElement>(selector: string): T => {
    const el = root.querySelector<T>(selector)
    if (!el) throw new Error(`algo DOM missing ${selector}`)
    return el
  }

  const store = loadProgress()
  const traceClient = new TraceClient()
  const parsedCache = new WeakMap<Algorithm, Record<Lang, ParsedSource>>()
  const traceCache = new Map<string, TraceRun>()
  const traceOrder: string[] = []

  const getParsed = (mod: Algorithm, lang: Lang): ParsedSource => {
    let both = parsedCache.get(mod)
    if (!both) {
      both = { cpp: parseSource(mod.code.cpp), py: parseSource(mod.code.py) }
      parsedCache.set(mod, both)
    }
    return both[lang]
  }

  const getStatus = (id: string): LearnStatus => store.status[id] || 'unseen'
  const starredSet = () => new Set(store.stars)

  let mode: 'map' | 'lab' = 'map'
  let roadmap: RoadmapController | null = null
  let currentMod: Algorithm | null = null
  let presetIndex = 0
  let isCustom = false
  let trace: TraceRun = { steps: [], stdout: '' }
  let parsed: ParsedSource = { code: '', lines: [], tags: {} }
  let lang: Lang = store.lang || 'cpp'
  let stepIndex = 0
  let playing = false
  let rafId = 0
  let lastFrameTime = 0
  let playAcc = 0
  let speed = 1
  let loadToken = 0
  let customToken = 0
  let drawerOpen = false
  let drawerId: string | null = null
  let drawerToken = 0
  let fullscreen = false

  // Line execution tracking (preserved across language switches via semantic tag).
  let selectedTag: string | null = null
  let lineHits: number[] = []
  let hitCursor = 0
  let codeLineEls: HTMLElement[] = []
  let lastActiveLines: HTMLElement[] = []

  const updateProgressSummary = () => {
    const mastered = CATALOG.filter((c) => getStatus(c.id) === 'mastered').length
    root.querySelectorAll<HTMLElement>('[data-total-progress]').forEach((el) => {
      el.textContent = `${mastered} / ${CATALOG.length} 已掌握`
    })
    root.querySelectorAll<HTMLElement>('[data-total-bar]').forEach((el) => {
      el.style.setProperty('--pct', `${(mastered / CATALOG.length) * 100}%`)
    })
    root.querySelectorAll<HTMLElement>('[data-stat-mastered]').forEach((el) => {
      el.textContent = String(mastered)
    })
    roadmap?.refreshProgress(getStatus, starredSet())
    refreshLabMetaButtons()
  }

  const refreshLabMetaButtons = () => {
    if (!currentMod) return
    const id = currentMod.id
    const masterBtn = root.querySelector<HTMLButtonElement>('[data-lab-master]')
    if (masterBtn) {
      const done = getStatus(id) === 'mastered'
      masterBtn.classList.toggle('is-on', done)
      masterBtn.textContent = done ? '已掌握 ✓' : '标记已掌握'
      masterBtn.setAttribute('aria-pressed', String(done))
    }
    const starBtn = root.querySelector<HTMLButtonElement>('[data-lab-star]')
    if (starBtn) {
      const on = store.stars.includes(id)
      starBtn.classList.toggle('is-on', on)
      starBtn.setAttribute('aria-pressed', String(on))
    }
  }

  const syncUrl = () => {
    const url = new URL(window.location.href)
    url.searchParams.set('view', mode)
    if (mode === 'lab' && currentMod) {
      url.searchParams.set('a', currentMod.id)
      url.searchParams.set('lang', lang)
      if (!isCustom) url.searchParams.set('p', String(presetIndex))
      else url.searchParams.delete('p')
      if (stepIndex > 0) url.searchParams.set('s', String(stepIndex))
      else url.searchParams.delete('s')
    } else {
      url.searchParams.delete('s')
      url.searchParams.delete('p')
    }
    history.replaceState(history.state, '', url)
  }

  const setMode = (next: 'map' | 'lab', updateHistory = true) => {
    mode = next
    if (next === 'map') setPlaying(false)
    root.querySelectorAll<HTMLButtonElement>('[data-mode-tab]').forEach((btn) => {
      const on = btn.dataset.modeTab === next
      btn.classList.toggle('is-active', on)
      btn.setAttribute('aria-selected', String(on))
    })
    root.querySelectorAll<HTMLElement>('[data-mode-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.modePanel !== next
    })
    if (updateHistory) syncUrl()
  }

  // ---------------- Map controls ----------------
  const mapSvg = q<SVGSVGElement>('[data-roadmap-svg]')
  roadmap = createRoadmap(mapSvg, {
    onSelect: (id) => openDrawer(id),
    onOpenLab: (id, autoplay) => {
      openDrawerClose()
      void openLab(id, { autoplay: Boolean(autoplay) })
    }
  })

  // Warm a chapter's chunk as soon as the pointer or keyboard focus reaches a chip.
  listen(mapSvg, 'pointerover', (ev: Event) => {
    const chip = (ev.target as Element | null)?.closest?.('.rm-node[data-id]')
    const id = chip?.getAttribute('data-id') || ''
    const item = CATALOG_BY_ID[id]
    if (item) prefetchGroup(item.group)
  })
  listen(mapSvg, 'focusin', (ev: Event) => {
    const chip = (ev.target as Element | null)?.closest?.('.rm-node[data-id]')
    const id = chip?.getAttribute('data-id') || ''
    const item = CATALOG_BY_ID[id]
    if (item) prefetchGroup(item.group)
  })

  const searchInput = q<HTMLInputElement>('[data-map-search]')
  listen(searchInput, 'input', () => {
    roadmap?.setSearch(searchInput.value)
    const visible = CATALOG.filter((item) => {
      const term = searchInput.value.trim().toLowerCase()
      return !term || `${item.title} ${item.en} ${item.id} ${item.tags.join(' ')}`.toLowerCase().includes(term)
    }).length
    const counter = q('[data-map-count]')
    counter.textContent = searchInput.value.trim() ? `匹配 ${visible} 个模型` : `共 ${CATALOG.length} 个核心模型`
  })

  root.querySelectorAll<HTMLButtonElement>('[data-map-filter]').forEach((btn) => {
    listen(btn, 'click', () => {
      const f = (btn.dataset.mapFilter || 'all') as RoadmapFilter
      root.querySelectorAll('[data-map-filter]').forEach((other) => other.classList.toggle('is-active', other === btn))
      roadmap?.setFilter(f)
    })
  })

  root.querySelectorAll<HTMLButtonElement>('[data-map-group-chip]').forEach((btn) => {
    listen(btn, 'click', () => {
      const gid = btn.dataset.mapGroupChip as never
      roadmap?.focusGroup(gid)
      root.querySelectorAll('[data-map-group-chip]').forEach((other) => other.classList.toggle('is-active', other === btn))
    })
  })

  root.querySelectorAll<HTMLButtonElement>('[data-map-zoom]').forEach((btn) => {
    listen(btn, 'click', () => {
      const act = btn.dataset.mapZoom
      if (act === 'in') roadmap?.zoomBy(1.22)
      else if (act === 'out') roadmap?.zoomBy(1 / 1.22)
      else {
        roadmap?.resetView()
        root.querySelectorAll('[data-map-group-chip]').forEach((other) => other.classList.remove('is-active'))
      }
    })
  })

  const edgesBtn = q<HTMLButtonElement>('[data-map-edges]')
  listen(edgesBtn, 'click', () => {
    const next = edgesBtn.getAttribute('aria-pressed') !== 'true'
    edgesBtn.setAttribute('aria-pressed', String(next))
    edgesBtn.classList.toggle('is-active', next)
    roadmap?.setEdgesVisible(next)
  })

  // ---------------- Drawer ----------------
  const drawer = q('[data-drawer]')
  const drawerBackdrop = q('[data-drawer-backdrop]')
  const drawerBody = q('[data-drawer-body]')

  function openDrawer(id: string): void {
    const item = CATALOG_BY_ID[id]
    if (!item) return
    drawerId = id
    const token = ++drawerToken
    drawerOpen = true
    drawer.hidden = false
    drawerBackdrop.hidden = false
    document.body.classList.add('alg-drawer-open')
    requestAnimationFrame(() => {
      if (drawerOpen) {
        drawer.classList.add('is-open')
        drawerBackdrop.classList.add('is-visible')
      }
    })
    renderDrawerLoading(item)
    drawer.querySelector<HTMLButtonElement>('[data-drawer-close]')?.focus({ preventScroll: true })

    const group = GROUP_BY_ID[item.group]
    const related = CATALOG.filter(
      (c) => c.id !== id && (c.group === item.group || c.prereq.includes(id) || item.prereq.includes(c.id))
    ).slice(0, 6)
    const st = getStatus(id)
    const preHtml = item.prereq.length
      ? item.prereq
          .filter((pid) => CATALOG_BY_ID[pid])
          .map((pid) => `<button type="button" class="alg-rel-chip" data-drawer-jump="${pid}">${escapeHtml(CATALOG_BY_ID[pid].title)}</button>`)
          .join('')
      : '<span class="alg-muted">基础节点 · 无需前置</span>'

    drawerBody.innerHTML = `
      <header class="dr-head">
        <div class="dr-meta">
          <span class="dr-tag">${escapeHtml(group.title)}</span>
          <span class="dr-level">难度 ${'I'.repeat(item.level)} · 时间 ${escapeHtml(item.time)} · 空间 ${escapeHtml(item.space)}</span>
        </div>
        <h3 id="drawer-title" class="dr-title">${escapeHtml(item.title)}</h3>
        <p class="dr-en">${escapeHtml(item.en)}</p>
        <p class="dr-summary">${escapeHtml(item.summary)}</p>
      </header>
      <section class="dr-block">
        <h4>学习状态</h4>
        <div class="dr-status-row" role="group" aria-label="学习状态">
          ${(['unseen', 'learning', 'mastered'] as const)
            .map((s) => `<button type="button" class="dr-status-btn ${st === s ? 'is-active' : ''}" data-drawer-status="${s}" aria-pressed="${st === s}">${statusLabel(s)}</button>`)
            .join('')}
          <button type="button" class="dr-status-btn dr-star-btn ${store.stars.includes(id) ? 'is-on' : ''}" data-drawer-star aria-pressed="${store.stars.includes(id)}">星标收藏</button>
        </div>
      </section>
      <section class="dr-block">
        <h4>前置依赖</h4>
        <div class="dr-rel-list">${preHtml}</div>
      </section>
      <section class="dr-block dr-notes-slot" data-drawer-notes>
        <p class="alg-muted">正在装帧讲义笔记…</p>
      </section>
      <section class="dr-block">
        <h4>相关算法</h4>
        <div class="dr-rel-list">
          ${related.map((r) => `<button type="button" class="alg-rel-chip" data-drawer-jump="${r.id}">${escapeHtml(r.title)}</button>`).join('') || '<span class="alg-muted">暂无</span>'}
        </div>
      </section>
      <div class="dr-actions">
        <button type="button" class="alg-btn-primary" data-drawer-lab>进入单步实验室 →</button>
        <button type="button" class="alg-btn-ghost" data-drawer-lab-play>进入并自动播放</button>
      </div>
    `

    listenAsyncLoad(id, token)
  }

  const RECOVER_GUARD_KEY = 'hhx-algo-chunk-recover-v1'
  const REOPEN_DRAWER_KEY = 'hhx-algo-reopen-drawer-v1'

  function reloadForChunk(kind: 'drawer' | 'lab', id: string): void {
    try {
      sessionStorage.setItem(RECOVER_GUARD_KEY, JSON.stringify({ key: `${kind}:${id}`, ts: Date.now() }))
      if (kind === 'drawer') sessionStorage.setItem(REOPEN_DRAWER_KEY, id)
    } catch {
      // sessionStorage may be disabled; reload still recovers fresh module map.
    }
    if (kind === 'lab') {
      const url = new URL(window.location.href)
      url.searchParams.set('view', 'lab')
      url.searchParams.set('a', id)
      url.searchParams.set('lang', lang)
      history.replaceState(history.state, '', url)
    }
    window.location.reload()
  }

  function autoRecoverChunk(kind: 'drawer' | 'lab', id: string): boolean {
    try {
      const raw = sessionStorage.getItem(RECOVER_GUARD_KEY)
      if (raw) {
        const last = JSON.parse(raw) as { key?: string; ts?: number }
        if (last.key === `${kind}:${id}` && typeof last.ts === 'number' && Date.now() - last.ts < 120000) {
          return false
        }
      }
    } catch {
      return false
    }
    reloadForChunk(kind, id)
    return true
  }

  async function listenAsyncLoad(id: string, token: number) {
    try {
      const mod = await loadAlgorithm(id)
      if (token !== drawerToken || drawerId !== id) return
      const slot = drawerBody.querySelector<HTMLElement>('[data-drawer-notes]')
      if (slot) {
        slot.innerHTML = `
          <div class="dr-notes-grid">
            <div><h4>一句话直觉</h4><p>${escapeHtml(mod.idea)}</p></div>
            <div class="dr-pattern"><h4>朱砂口诀</h4><p>${escapeHtml(mod.pattern)}</p></div>
            <div><h4>核心不变量</h4><p>${escapeHtml(mod.invariant)}</p></div>
            <div><h4>最易踩的坑</h4><ul>${mod.pitfalls.map((p) => `<li>${escapeHtml(p)}</li>`).join('')}</ul></div>
          </div>`
      }
    } catch (err) {
      const slot = drawerBody.querySelector<HTMLElement>('[data-drawer-notes]')
      if (!slot || token !== drawerToken || drawerId !== id) return
      if (isChunkLoadError(err)) {
        if (autoRecoverChunk('drawer', id)) {
          slot.innerHTML = '<p class="alg-muted">网络拉取模型分包未成功，正在自动重新加载并回到本篇讲义…</p>'
          return
        }
        slot.innerHTML = '<div class="alg-error-box">网络拉取模型分包未成功。 <button type="button" class="dr-inline-retry" data-notes-retry>点此重新拉取</button></div>'
        const retryBtn = slot.querySelector<HTMLButtonElement>('[data-notes-retry]')
        if (retryBtn) listen(retryBtn, 'click', () => reloadForChunk('drawer', id))
        return
      }
      slot.innerHTML = '<p class="alg-muted">讲义内容解析失败，可直接进入实验室使用。</p>'
    }
  }

  function renderDrawerLoading(item: (typeof CATALOG)[number]) {
    drawer.querySelector<HTMLElement>('[data-drawer-kicker]')!.textContent = `${GROUP_BY_ID[item.group].en} · No. ${String(CATALOG.indexOf(item) + 1).padStart(2, '0')}`
  }

  function openDrawerClose(): void {
    if (!drawerOpen) return
    drawerOpen = false
    drawerToken++
    drawer.classList.remove('is-open')
    drawerBackdrop.classList.remove('is-visible')
    document.body.classList.remove('alg-drawer-open')
    window.setTimeout(() => {
      if (!drawerOpen) {
        drawer.hidden = true
        drawerBackdrop.hidden = true
      }
    }, reducedMotion() ? 0 : 240)
  }

  listen(q('[data-drawer-close]'), 'click', openDrawerClose)
  listen(drawerBackdrop, 'click', openDrawerClose)

  listen(drawerBody, 'click', (ev) => {
    const target = (ev as MouseEvent).target as Element | null
    if (!target || !drawerId) return
    const id = drawerId
    const statusBtn = target.closest<HTMLButtonElement>('[data-drawer-status]')
    if (statusBtn) {
      const s = statusBtn.dataset.drawerStatus as LearnStatus
      if (s === 'unseen') delete store.status[id]
      else store.status[id] = s
      saveProgress(store)
      openDrawer(id)
      updateProgressSummary()
      return
    }
    if (target.closest('[data-drawer-star]')) {
      toggleStar(id)
      openDrawer(id)
      return
    }
    const jump = target.closest<HTMLButtonElement>('[data-drawer-jump]')
    if (jump?.dataset.drawerJump) {
      openDrawer(jump.dataset.drawerJump)
      return
    }
    if (target.closest('[data-drawer-lab-play]')) {
      openDrawerClose()
      void openLab(id, { autoplay: true })
      return
    }
    if (target.closest('[data-drawer-lab]')) {
      openDrawerClose()
      void openLab(id, { autoplay: false })
    }
  })

  function toggleStar(id: string): void {
    const idx = store.stars.indexOf(id)
    if (idx >= 0) store.stars.splice(idx, 1)
    else store.stars.push(id)
    saveProgress(store)
    updateProgressSummary()
  }

  // ---------------- Lab ----------------
  const codeList = q('[data-code-list]')
  const codeScroll = q('[data-code-scroll]')
  const canvas = q('[data-canvas]')
  const framesList = q('[data-frames-list]')
  const varsList = q('[data-vars-list]')
  const slider = q<HTMLInputElement>('[data-step-slider]')

  function getPresetTrace(mod: Algorithm, pIndex: number): TraceRun {
    const preset = mod.presets[pIndex]
    const key = `${mod.id}:preset:${pIndex}`
    const hit = traceCache.get(key)
    if (hit) return hit
    const run = mod.run(preset.stdin)
    traceCache.set(key, run)
    traceOrder.push(key)
    while (traceOrder.length > 14) {
      const old = traceOrder.shift()!
      if (!old.includes(':custom:')) traceCache.delete(old)
    }
    return run
  }

  async function openLab(
    id: string,
    opts: { preset?: number; step?: number; autoplay?: boolean; lang?: Lang } = {}
  ): Promise<void> {
    const targetId = CATALOG_BY_ID[id] ? id : 'sliding-window'
    if (opts.lang) {
      lang = opts.lang
      store.lang = lang
      saveProgress(store)
    }
    const token = ++loadToken
    customToken++
    setPlaying(false)
    openDrawerClose()
    setMode('lab')

    if (!CATALOG_BY_ID[targetId]) return
    const groupChanged = currentMod?.group !== CATALOG_BY_ID[targetId].group
    const modIdChanged = currentMod?.id !== targetId

    if (!currentMod || groupChanged || modIdChanged) {
      q('[data-lab-title]').textContent = CATALOG_BY_ID[targetId].title
      canvas.innerHTML = '<div class="alg-loading">正在装订算法模型与双语言源码…</div>'
    }

    try {
      const mod = await loadAlgorithm(targetId)
      if (token !== loadToken) return
      currentMod = mod
      store.lastAlgo = mod.id
      saveProgress(store)
      if (getStatus(mod.id) === 'unseen') {
        store.status[mod.id] = 'learning'
        saveProgress(store)
      }

      presetIndex = Math.min(Math.max(0, opts.preset ?? (modIdChanged ? 0 : presetIndex)), mod.presets.length - 1)
      isCustom = false
      try {
        trace = getPresetTrace(mod, presetIndex)
      } catch (err) {
        trace = { steps: [], stdout: '' }
        showCustomError(err instanceof Error ? err.message : String(err))
      }
      parsed = getParsed(mod, lang)
      renderLabShell(mod)
      renderCode()
      const startStep = opts.step !== undefined ? Math.min(Math.max(0, opts.step), Math.max(0, trace.steps.length - 1)) : 0
      applyStep(startStep)
      updateProgressSummary()
      syncUrl()
      if (opts.autoplay) setPlaying(true)
    } catch (err) {
      if (token !== loadToken) return
      if (isChunkLoadError(err)) {
        if (autoRecoverChunk('lab', targetId)) {
          canvas.innerHTML = '<div class="alg-loading">模型分包拉取受阻，正在自动重新加载…</div>'
          return
        }
      }
      const msg = escapeHtml(err instanceof Error ? err.message : String(err))
      canvas.innerHTML = `<div class="alg-error-box">
        <p style="margin:0 0 10px">算法模块加载失败：${msg}</p>
        <p style="margin:0 0 12px" class="alg-muted">通常是当前网络拉取模型分包超时。点击「重新加载」会刷新模型缓存并直接回到本算法的实验室。</p>
        <div class="alg-error-actions">
          <button type="button" class="alg-btn-primary alg-btn-sm" data-lab-retry>重新加载</button>
        </div>
      </div>`
      const retryBtn = canvas.querySelector<HTMLButtonElement>('[data-lab-retry]')
      if (retryBtn) listen(retryBtn, 'click', () => reloadForChunk('lab', targetId))
    }
  }

  function renderLabShell(mod: Algorithm): void {
    const group = GROUP_BY_ID[mod.group]
    q('[data-lab-group]').textContent = `${group.stage} · ${group.title}`
    q('[data-lab-title]').textContent = mod.title
    q('[data-lab-en]').textContent = `${mod.en} · 时间 ${mod.time} · 空间 ${mod.space}`
    q('[data-lab-tags]').innerHTML = mod.tags.map((t) => `<span>${escapeHtml(t)}</span>`).join('')

    const preWrap = q('[data-lab-prereq]')
    preWrap.innerHTML = mod.prereq.length
      ? `<span class="alg-prereq-label">前置：</span>${mod.prereq
          .filter((pid) => CATALOG_BY_ID[pid])
          .map((pid) => `<button type="button" class="alg-prereq-chip" data-prereq-id="${pid}">${escapeHtml(CATALOG_BY_ID[pid].title)}</button>`)
          .join('')}`
      : '<span class="alg-prereq-label">起点模型 · 可直接拆解</span>'

    const presetList = q('[data-preset-list]')
    presetList.innerHTML = mod.presets
      .map(
        (p, i) =>
          `<button type="button" class="alg-preset-chip ${!isCustom && i === presetIndex ? 'is-active' : ''}" data-preset-idx="${i}" title="${escapeHtml(p.note || '')}">${escapeHtml(p.label)}</button>`
      )
      .join('')

    q('[data-input-hint]').textContent = `格式：${mod.inputHint}`
    const customInput = q<HTMLTextAreaElement>('[data-custom-input]')
    customInput.value = mod.presets[presetIndex]?.stdin || ''
    showCustomError('')

    q('[data-ledger-idea]').textContent = mod.idea
    q('[data-ledger-pattern]').textContent = mod.pattern
    q('[data-ledger-invariant]').textContent = mod.invariant
    q('[data-ledger-pitfalls]').innerHTML = mod.pitfalls.map((p) => `<li>${escapeHtml(p)}</li>`).join('')
    q('[data-ledger-problems]').innerHTML = mod.problems
      .map((p) => `<li><a href="${escapeHtml(p.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(p.title)} ↗</a></li>`)
      .join('')

    refreshLabMetaButtons()
    updateLangButtons()
  }

  function renderCode(): void {
    const fileName = lang === 'cpp' ? 'main.cpp · C++ 17' : 'main.py · Python 3'
    q('[data-code-title]').textContent = fileName
    parsed = currentMod ? getParsed(currentMod, lang) : parsed
    codeList.innerHTML = ''
    codeLineEls = []
    lastActiveLines = []
    parsed.lines.forEach((lineText, idx) => {
      const li = document.createElement('li')
      li.className = 'alg-code-line'
      li.dataset.line = String(idx + 1)
      const code = document.createElement('code')
      code.innerHTML = highlightLine(lineText, lang)
      li.appendChild(code)
      codeList.appendChild(li)
      codeLineEls.push(li)
    })
    updateLangButtons()
    rebuildTagHits(selectedTag)
  }

  function updateLangButtons(): void {
    root?.querySelectorAll<HTMLButtonElement>('[data-lang-btn]').forEach((btn) => {
      const on = btn.dataset.langBtn === lang
      btn.classList.toggle('is-active', on)
      btn.setAttribute('aria-pressed', String(on))
    })
  }

  function tagToLine(tag: string): number | undefined {
    return parsed.tags[tag]
  }

  function stepTags(step: TraceStep): string[] {
    return Array.isArray(step.at) ? step.at : [step.at]
  }

  function lineToTag(lineNo: number): string | null {
    let fallback: string | null = null
    for (const [tag, ln] of Object.entries(parsed.tags)) {
      if (ln === lineNo) {
        // Prefer a tag that actually appears in steps.
        fallback ??= tag
        if (trace.steps.some((s) => stepTags(s).includes(tag))) return tag
      }
    }
    return fallback
  }

  function rebuildTagHits(tag: string | null): void {
    selectedTag = tag
    lineHits = []
    hitCursor = 0
    if (tag) {
      trace.steps.forEach((s, i) => {
        if (stepTags(s).includes(tag)) lineHits.push(i)
      })
    }
  }

  function scrollCodeIfNeeded(el: HTMLElement, instant = false): void {
    const boxRect = codeScroll.getBoundingClientRect()
    const elRect = el.getBoundingClientRect()
    if (elRect.top < boxRect.top + 44 || elRect.bottom > boxRect.bottom - 44) {
      const targetTop = codeScroll.scrollTop + (elRect.top - boxRect.top) - codeScroll.clientHeight / 2 + elRect.height / 2
      codeScroll.scrollTo({ top: targetTop, behavior: reducedMotion() || instant ? 'auto' : 'smooth' })
    }
  }

  function applyStep(index: number, opts: { instant?: boolean } = {}): void {
    if (!currentMod || !trace.steps.length) return
    const total = trace.steps.length
    const next = Math.min(total - 1, Math.max(0, index))
    stepIndex = next
    const step = trace.steps[next]

    slider.max = String(Math.max(0, total - 1))
    slider.value = String(next)
    slider.style.setProperty('--fill', `${total > 1 ? (next / (total - 1)) * 100 : 100}%`)
    q('[data-step-counter]').textContent = `${next + 1} / ${total}`

    const tags = stepTags(step)
    const activeLines = new Set<number>()
    tags.forEach((t) => {
      const ln = tagToLine(t)
      if (ln) activeLines.add(ln)
    })
    const primaryLine = tags.map((t) => tagToLine(t)).find((ln): ln is number => Boolean(ln)) ?? -1

    lastActiveLines.forEach((el) => el.classList.remove('is-active', 'is-secondary'))
    lastActiveLines = []
    codeLineEls.forEach((el, i) => {
      const ln = i + 1
      const on = activeLines.has(ln)
      el.classList.toggle('is-active', on && ln === primaryLine)
      el.classList.toggle('is-secondary', on && ln !== primaryLine)
      if (on) lastActiveLines.push(el)
    })
    const primaryEl = codeLineEls[primaryLine - 1]
    if (primaryEl) scrollCodeIfNeeded(primaryEl, opts.instant)

    // Right pane: call stack frames + variables + views + note.
    const frames = step.frames || []
    q('[data-frames-row]').hidden = frames.length === 0
    const prevFrames = framesList.dataset.prev ? framesList.dataset.prev.split('\u0001') : []
    if (prevFrames.join('\u0001') !== frames.join('\u0001')) {
      framesList.innerHTML = frames
        .map(
          (f, i) =>
            `<button type="button" class="alg-frame-chip ${i === frames.length - 1 ? 'is-top' : ''}" data-frame-idx="${i}" title="跳到该层调用的执行位置">${escapeHtml(f)}</button>`
        )
        .join('<span class="alg-frame-sep">›</span>')
      framesList.dataset.prev = frames.join('\u0001')
    }

    renderVars(step.vars || {})

    renderViews(canvas, step.views, reducedMotion())
    q('[data-step-phase]').textContent = step.phase || `步骤 ${next + 1}`
    q('[data-step-note]').textContent = step.note
    const resultBox = q('[data-step-result]')
    if (step.result !== undefined || next === total - 1) {
      resultBox.hidden = false
      resultBox.querySelector('code')!.textContent = (step.result ?? trace.stdout).trim() || '（无输出）'
    } else {
      resultBox.hidden = true
    }

    if (selectedTag) {
      const pos = lineHits.indexOf(next)
      if (pos >= 0) hitCursor = pos
    }
    updateLineJumpPill()
  }

  const varChipPool = new Map<string, HTMLElement>()
  function renderVars(vars: Record<string, string | number | boolean>): void {
    const entries = Object.entries(vars).slice(0, 14)
    const activeKeys = new Set(entries.map(([k]) => k))
    for (const [k, el] of varChipPool) {
      if (!activeKeys.has(k)) {
        el.remove()
        varChipPool.delete(k)
      }
    }
    for (const [k, v] of entries) {
      let chip = varChipPool.get(k)
      if (!chip) {
        chip = document.createElement('span')
        chip.className = 'alg-var-chip'
        chip.innerHTML = '<em></em><b></b>'
        varChipPool.set(k, chip)
        varsList.appendChild(chip)
      }
      chip.querySelector('em')!.textContent = k
      chip.querySelector('b')!.textContent = String(v)
    }
  }

  const lineJump = q('[data-line-jump]')
  function updateLineJumpPill(): void {
    if (!selectedTag || !lineHits.length) {
      lineJump.hidden = true
      return
    }
    const lineNo = tagToLine(selectedTag)
    if (!lineNo) {
      lineJump.hidden = true
      return
    }
    lineJump.hidden = false
    q('[data-line-jump-text]').textContent = `第 ${lineNo} 行 · 第 ${hitCursor + 1} / ${lineHits.length} 次执行`
  }

  listen(codeList, 'click', (ev) => {
    const li = ((ev as MouseEvent).target as Element | null)?.closest<HTMLElement>('.alg-code-line')
    if (!li || !currentMod) return
    const lineNo = Number(li.dataset.line)
    const tag = lineToTag(lineNo)
    if (!tag) return
    const wasPinned = li.dataset.pinned === '1' && selectedTag === tag
    codeLineEls.forEach((el) => { delete el.dataset.pinned })
    li.dataset.pinned = '1'
    rebuildTagHits(tag)
    if (lineHits.length) {
      // If user clicks again while already on a hit, advance to next execution.
      const currentPos = lineHits.indexOf(stepIndex)
      hitCursor = currentPos >= 0 && wasPinned ? (currentPos + 1) % lineHits.length : 0
      applyStep(lineHits[hitCursor])
    } else {
      const target = trace.steps.findIndex((s) => tagToLine(stepTags(s)[0]) === lineNo)
      if (target >= 0) applyStep(target)
      updateLineJumpPill()
    }
  })

  const jumpToHit = (delta: number) => {
    if (!lineHits.length) return
    hitCursor = (hitCursor + delta + lineHits.length) % lineHits.length
    applyStep(lineHits[hitCursor])
  }
  listen(q('[data-line-prev]'), 'click', () => jumpToHit(-1))
  listen(q('[data-line-next]'), 'click', () => jumpToHit(1))

  function setPlaying(next: boolean): void {
    if (next && (!trace.steps.length || stepIndex >= trace.steps.length - 1)) {
      applyStep(0)
    }
    playing = next && trace.steps.length > 1
    const btn = q<HTMLButtonElement>('[data-transport="play"]')
    btn.classList.toggle('is-playing', playing)
    btn.setAttribute('aria-pressed', String(playing))
    btn.querySelector<HTMLElement>('[data-play-icon]')!.innerHTML = playing ? ICON.pause : ICON.play
    q('[data-play-label]').textContent = playing ? '暂停' : '播放'
    if (playing) {
      lastFrameTime = performance.now()
      playAcc = 0
      rafId = requestAnimationFrame(tick)
    } else {
      cancelAnimationFrame(rafId)
      rafId = 0
    }
  }

  const tick = (now: number) => {
    if (!playing) return
    const dt = Math.min(100, now - lastFrameTime)
    lastFrameTime = now
    playAcc += dt
    const interval = 880 / speed
    let guard = 0
    while (playAcc >= interval && guard++ < 4) {
      playAcc -= interval
      if (stepIndex >= trace.steps.length - 1) {
        setPlaying(false)
        return
      }
      applyStep(stepIndex + 1)
    }
    if (playing) rafId = requestAnimationFrame(tick)
  }

  listen(q('[data-transport="start"]'), 'click', () => {
    setPlaying(false)
    applyStep(0)
  })
  listen(q('[data-transport="prev"]'), 'click', () => {
    setPlaying(false)
    applyStep(stepIndex - 1)
  })
  listen(q('[data-transport="play"]'), 'click', () => setPlaying(!playing))
  listen(q('[data-transport="next"]'), 'click', () => {
    setPlaying(false)
    applyStep(stepIndex + 1)
  })

  root.querySelectorAll<HTMLButtonElement>('[data-speed]').forEach((btn) => {
    listen(btn, 'click', () => {
      speed = Number(btn.dataset.speed) || 1
      root.querySelectorAll('[data-speed]').forEach((b) => b.classList.toggle('is-active', b === btn))
    })
  })

  listen(slider, 'input', () => {
    setPlaying(false)
    applyStep(Number(slider.value))
  })

  root.querySelectorAll<HTMLButtonElement>('[data-lang-btn]').forEach((btn) => {
    listen(btn, 'click', () => {
      const nextLang = (btn.dataset.langBtn || 'cpp') as Lang
      if (nextLang === lang || !currentMod) return
      lang = nextLang
      store.lang = lang
      saveProgress(store)
      const prevTag = selectedTag
      renderCode()
      rebuildTagHits(prevTag)
      applyStep(stepIndex, { instant: true })
      syncUrl()
    })
  })

  listen(q('[data-copy-code]'), 'click', async (ev) => {
    if (!currentMod) return
    const btn = ev.currentTarget as HTMLButtonElement
    try {
      await navigator.clipboard.writeText(parsed.code)
      btn.textContent = '已复制'
      window.setTimeout(() => (btn.textContent = '复制代码'), 1500)
    } catch {
      btn.textContent = '复制失败'
    }
  })

  listen(q('[data-preset-list]'), 'click', (ev) => {
    const chip = ((ev as MouseEvent).target as Element | null)?.closest<HTMLButtonElement>('[data-preset-idx]')
    if (!chip || !currentMod) return
    switchPreset(Number(chip.dataset.presetIdx))
  })

  function switchPreset(index: number): void {
    if (!currentMod) return
    setPlaying(false)
    presetIndex = Math.min(Math.max(0, index), currentMod.presets.length - 1)
    isCustom = false
    showCustomError('')
    q('[data-custom-panel]').hidden = true
    q<HTMLButtonElement>('[data-custom-toggle]').setAttribute('aria-expanded', 'false')
    q<HTMLTextAreaElement>('[data-custom-input]').value = currentMod.presets[presetIndex].stdin
    try {
      trace = getPresetTrace(currentMod, presetIndex)
    } catch (err) {
      showCustomError(err instanceof Error ? err.message : String(err))
      return
    }
    q<HTMLTextAreaElement>('[data-custom-input]').value = currentMod.presets[presetIndex].stdin
    root?.querySelectorAll<HTMLElement>('[data-preset-idx]').forEach((el) => {
      el.classList.toggle('is-active', Number(el.dataset.presetIdx) === presetIndex)
    })
    q('[data-custom-toggle]').classList.remove('is-active')
    selectedTag = null
    rebuildTagHits(null)
    lineJump.hidden = true
    applyStep(0)
    syncUrl()
  }

  const customToggle = q<HTMLButtonElement>('[data-custom-toggle]')
  listen(customToggle, 'click', () => {
    const panel = q('[data-custom-panel]')
    const open = panel.hidden
    panel.hidden = !open
    customToggle.setAttribute('aria-expanded', String(open))
    customToggle.classList.toggle('is-active', open || isCustom)
    if (open && currentMod) {
      const ta = q<HTMLTextAreaElement>('[data-custom-input]')
      if (!isCustom) ta.value = currentMod.presets[presetIndex].stdin
      ta.focus()
    }
  })

  function showCustomError(msg: string): void {
    const box = q('[data-custom-error]')
    box.textContent = msg
    box.hidden = !msg
  }

  listen(q('[data-custom-run]'), 'click', async () => {
    if (!currentMod) return
    const stdin = q<HTMLTextAreaElement>('[data-custom-input]').value
    if (!stdin.trim()) {
      showCustomError('请输入测试数据，格式见下方提示。')
      return
    }
    const myToken = ++customToken
    const btn = q<HTMLButtonElement>('[data-custom-run]')
    btn.disabled = true
    btn.textContent = '正在生成轨迹…'
    showCustomError('')
    try {
      const result = await traceClient.runCustom(currentMod.id, stdin, (stage) => {
        if (myToken !== customToken) return
        btn.textContent = stage === 'loading-module' ? '拉取模型中…' : '正在生成轨迹…'
      })
      if (myToken !== customToken) return
      trace = result
      isCustom = true
      selectedTag = null
      rebuildTagHits(null)
      root.querySelectorAll('[data-preset-idx]').forEach((el) => el.classList.remove('is-active'))
      customToggle.classList.add('is-active')
      applyStep(0)
      syncUrl()
    } catch (err) {
      if (myToken !== customToken) return
      showCustomError(err instanceof Error ? err.message : String(err))
    } finally {
      if (myToken === customToken) {
        btn.disabled = false
        btn.textContent = '生成轨迹'
      }
    }
  })

  listen(q('[data-custom-reset]'), 'click', () => {
    customToken++
    q<HTMLButtonElement>('[data-custom-run]').disabled = false
    q<HTMLButtonElement>('[data-custom-run]').textContent = '生成轨迹'
    switchPreset(presetIndex)
  })

  listen(q('[data-lab-prereq]'), 'click', (ev) => {
    const chip = ((ev as MouseEvent).target as Element | null)?.closest<HTMLElement>('[data-prereq-id]')
    if (chip?.dataset.prereqId) void openLab(chip.dataset.prereqId)
  })

  listen(framesList, 'click', (ev) => {
    const chip = ((ev as MouseEvent).target as Element | null)?.closest<HTMLElement>('[data-frame-idx]')
    if (!chip) return
    const idx = Number(chip.dataset.frameIdx)
    const targetName = trace.steps[stepIndex]?.frames?.[idx]
    if (!targetName) return
    // Prefer nearest later occurrence, else nearest earlier one.
    let found = -1
    for (let i = stepIndex + 1; i < trace.steps.length; i++) {
      if (trace.steps[i].frames?.[idx] === targetName) {
        found = i
        break
      }
    }
    if (found < 0) {
      for (let i = stepIndex - 1; i >= 0; i--) {
        if (trace.steps[i].frames?.[idx] === targetName) {
          found = i
          break
        }
      }
    }
    if (found >= 0) applyStep(found)
  })

  listen(q('[data-lab-prev]'), 'click', () => {
    const idx = CATALOG.findIndex((c) => c.id === currentMod?.id)
    const prev = CATALOG[(idx - 1 + CATALOG.length) % CATALOG.length]
    void openLab(prev.id)
  })
  listen(q('[data-lab-next]'), 'click', () => {
    const idx = CATALOG.findIndex((c) => c.id === currentMod?.id)
    const next = CATALOG[(idx + 1) % CATALOG.length]
    void openLab(next.id)
  })

  listen(q('[data-lab-star]'), 'click', () => {
    if (currentMod) toggleStar(currentMod.id)
  })
  listen(q('[data-lab-master]'), 'click', () => {
    if (!currentMod) return
    const id = currentMod.id
    if (getStatus(id) === 'mastered') store.status[id] = 'learning'
    else store.status[id] = 'mastered'
    saveProgress(store)
    updateProgressSummary()
  })

  const labShell = q('[data-lab-shell]')
  const setFullscreen = (on: boolean) => {
    fullscreen = on
    labShell.classList.toggle('is-fullscreen', on)
    document.body.style.overflow = on ? 'hidden' : ''
    q<HTMLButtonElement>('[data-lab-fullscreen]').setAttribute('aria-pressed', String(on))
    q<HTMLButtonElement>('[data-lab-fullscreen]').textContent = on ? '退出全屏' : '全屏'
  }
  listen(q('[data-lab-fullscreen]'), 'click', () => setFullscreen(!fullscreen))

  listen(q('[data-lab-share]'), 'click', async (ev) => {
    const btn = ev.currentTarget as HTMLButtonElement
    syncUrl()
    const url = window.location.href
    try {
      await navigator.clipboard.writeText(url)
      btn.textContent = '已复制当前步链接'
      window.setTimeout(() => (btn.textContent = '分享当前步'), 1800)
    } catch {
      window.prompt('复制下面的链接：', url)
    }
  })

  // Mode tabs and quick actions.
  root.querySelectorAll<HTMLButtonElement>('[data-mode-tab]').forEach((btn) => {
    listen(btn, 'click', () => setMode(btn.dataset.modeTab === 'lab' ? 'lab' : 'map'))
  })
  root.querySelectorAll<HTMLButtonElement>('[data-go-mode]').forEach((btn) => {
    listen(btn, 'click', () => {
      const next = btn.dataset.goMode === 'lab' ? 'lab' : 'map'
      setMode(next)
      q(next === 'map' ? '#algo-map-view' : '#algo-lab-view').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
    })
  })
  root.querySelectorAll<HTMLButtonElement>('[data-quick-id]').forEach((btn) => {
    listen(btn, 'click', () => {
      const id = btn.dataset.quickId!
      void openLab(id)
      q('#algo-lab-view').scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'start' })
    })
  })
  root.querySelectorAll<HTMLButtonElement>('[data-open-drawer]').forEach((btn) => {
    listen(btn, 'click', () => openDrawer(btn.dataset.openDrawer!))
  })

  listen(q('[data-reset-progress]'), 'click', () => {
    store.status = {}
    store.stars = []
    saveProgress(store)
    updateProgressSummary()
  })

  // Global keyboard shortcuts.
  listen(document, 'keydown', (ev) => {
    const e = ev as KeyboardEvent
    const active = document.activeElement as HTMLElement | null
    const typing = Boolean(active && (active.tagName === 'INPUT' || active.tagName === 'TEXTAREA' || active.tagName === 'SELECT' || active.isContentEditable))
    if (e.key === 'Escape') {
      if (fullscreen) {
        setFullscreen(false)
        return
      }
      if (drawerOpen) openDrawerClose()
      return
    }
    if (drawerOpen || typing || mode !== 'lab' || !currentMod) return
    if (e.code === 'Space') {
      e.preventDefault()
      setPlaying(!playing)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      setPlaying(false)
      applyStep(stepIndex - 1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      setPlaying(false)
      applyStep(stepIndex + 1)
    } else if (e.key === 'Home') {
      e.preventDefault()
      setPlaying(false)
      applyStep(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setPlaying(false)
      applyStep(trace.steps.length - 1)
    } else if (e.key === 'l' || e.key === 'L') {
      e.preventDefault()
      const nextLang: Lang = lang === 'cpp' ? 'py' : 'cpp'
      lang = nextLang
      store.lang = lang
      saveProgress(store)
      const prevTag = selectedTag
      renderCode()
      rebuildTagHits(prevTag)
      applyStep(stepIndex, { instant: true })
      syncUrl()
    }
  })

  listen(document, 'visibilitychange', () => {
    if (document.hidden && playing) setPlaying(false)
  })

  // Initial boot from URL parameters.
  const params = new URLSearchParams(window.location.search)
  const urlLang = params.get('lang')
  if (urlLang === 'cpp' || urlLang === 'py') {
    lang = urlLang
    store.lang = lang
  }
  updateProgressSummary()

  const initialView = params.get('view')
  const initialId = params.get('a') || store.lastAlgo || 'sliding-window'
  if (initialView === 'lab') {
    const p = Number(params.get('p') || '0')
    const s = Number(params.get('s') || '0')
    void openLab(CATALOG_BY_ID[initialId] ? initialId : 'sliding-window', {
      preset: Number.isFinite(p) ? p : 0,
      step: Number.isFinite(s) ? s : 0
    })
  } else {
    setMode('map', false)
    // Preload the last algorithm module quietly so switching to Lab is instant.
    loadAlgorithm(initialId).catch(() => {})
    // Restore drawer position after a chunk-failure recovery reload.
    try {
      const reopenId = sessionStorage.getItem(REOPEN_DRAWER_KEY)
      if (reopenId) {
        sessionStorage.removeItem(REOPEN_DRAWER_KEY)
        if (CATALOG_BY_ID[reopenId]) openDrawer(reopenId)
      }
    } catch {
      // Ignore sessionStorage access errors.
    }
  }

  // Idle-prefetch all 9 chapter chunks (~150 KB gzip total) one by one in the
  // background, so later clicks never wait on cross-border chunk fetches.
  const priorityGroup = CATALOG_BY_ID[initialId]?.group
  const prefetchOrder = [
    ...(priorityGroup ? [priorityGroup] : []),
    ...GROUPS.map((g) => g.id).filter((id) => id !== priorityGroup)
  ]
  let prefetchIdx = 0
  let prefetchTimer: number | undefined
  const idleTick = () => {
    if (ac.signal.aborted || prefetchIdx >= prefetchOrder.length) return
    if (!document.hidden) prefetchGroup(prefetchOrder[prefetchIdx++])
    prefetchTimer = window.setTimeout(idleTick, document.hidden ? 2500 : 1100)
  }
  prefetchTimer = window.setTimeout(idleTick, 1500)

  const cleanup = () => {
    setPlaying(false)
    openDrawerClose()
    document.body.classList.remove('alg-drawer-open')
    document.body.style.overflow = ''
    if (prefetchTimer !== undefined) window.clearTimeout(prefetchTimer)
    ac.abort()
    roadmap?.destroy()
    traceClient.dispose()
    delete root.dataset.bound
  }
  ;(root as HTMLElement & { __algoCleanup?: () => void }).__algoCleanup = cleanup
}

function bootAlgoPage(): void {
  const root = document.querySelector<HTMLElement>('[data-algo-root]')
  if (!root || root.dataset.bound === '1') return
  try {
    mountAlgoPage()
  } catch (err) {
    console.error('[algo] failed to initialize', err)
  }
}

function cleanupAlgoPage(): void {
  const root = document.querySelector<HTMLElement>('[data-algo-root]') as
    | (HTMLElement & { __algoCleanup?: () => void })
    | null
  root?.__algoCleanup?.()
  delete (root as (HTMLElement & { __algoCleanup?: () => void }) | null)?.__algoCleanup
}

document.addEventListener('astro:page-load', bootAlgoPage)
document.addEventListener('astro:before-swap', cleanupAlgoPage)
bootAlgoPage()
