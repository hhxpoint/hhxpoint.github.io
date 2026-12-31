interface SavedProgress {
  ch?: number
  b?: number
  ts?: number
}

interface HallBookItem {
  slug: string
  title: string
  subtitle: string
  author: string
  translator: string
  lang: string
  yearLabel: string
  intro: string
  color: string
  spineLabel: string
  spineAuthor: string
  wordsLabel: string
  minutesLabel: string
  chapterCount: number
  gilt: string
  spineH: number
  spineW: number
}

function readProgress(slug: string): SavedProgress | null {
  try {
    const raw = localStorage.getItem(`weilu:progress:v1:${slug}`)
    if (!raw) return null
    return JSON.parse(raw) as SavedProgress
  } catch {
    return null
  }
}

export function initHall(): (() => void) | null {
  const root = document.querySelector<HTMLElement>('[data-hall-root]')
  if (!root) return null
  const host = root
  const aborter = new AbortController()
  const { signal } = aborter

  const chips = Array.from(host.querySelectorAll<HTMLButtonElement>('[data-cat-chip]'))
  const search = host.querySelector<HTMLInputElement>('[data-hall-search]')
  const sortSel = host.querySelector<HTMLSelectElement>('[data-hall-sort]')
  const viewBtns = Array.from(host.querySelectorAll<HTMLButtonElement>('[data-view-btn]'))
  const countEl = host.querySelector<HTMLElement>('[data-hall-count]')
  const spines = Array.from(host.querySelectorAll<HTMLAnchorElement>('.rd-spine'))
  const sections = Array.from(host.querySelectorAll<HTMLElement>('[data-shelf-section]'))
  const shelves = Array.from(host.querySelectorAll<HTMLElement>('.rd-shelf-books'))
  const empty = host.querySelector<HTMLElement>('[data-hall-empty]')
  const pop = host.querySelector<HTMLElement>('[data-book-pop]')
  const continueStrip = host.querySelector<HTMLElement>('[data-continue-strip]')
  const continueList = host.querySelector<HTMLElement>('[data-continue-list]')

  if (!search || !empty) return null

  let activeCat = 'all'
  let activeView = 'shelf'
  let activeSort = 'default'
  let hideTimer: number | null = null
  let shownAt = 0
  let currentPopSlug = ''
  let randomSeedSlug = ''

  let booksData: HallBookItem[] = []
  let tocLabels: Record<string, string[]> = {}
  try { booksData = JSON.parse(document.getElementById('hall-books-json')?.textContent || '[]') } catch {}
  try { tocLabels = JSON.parse(document.getElementById('hall-toc-labels')?.textContent || '{}') } catch {}
  const booksBySlug = new Map(booksData.map(b => [b.slug, b]))

  function setView(view: string, persist = true): void {
    activeView = view === 'card' ? 'card' : 'shelf'
    host.dataset.view = activeView
    for (const vb of viewBtns) {
      const on = vb.dataset.viewBtn === activeView
      vb.classList.toggle('is-on', on)
      vb.setAttribute('aria-pressed', String(on))
    }
    if (activeView !== 'shelf' && pop) pop.hidden = true
    if (persist) {
      try { localStorage.setItem('weilu:hall:view', activeView) } catch {}
    }
  }

  function sortItems(): void {
    for (const shelf of shelves) {
      const lis = Array.from(shelf.children) as HTMLElement[]
      lis.sort((a, b) => {
        if (activeSort === 'year') {
          return Number(a.dataset.yearNum || 9999) - Number(b.dataset.yearNum || 9999) || Number(a.dataset.idx) - Number(b.dataset.idx)
        }
        if (activeSort === 'words') {
          return Number(b.dataset.wordsNum || 0) - Number(a.dataset.wordsNum || 0) || Number(a.dataset.idx) - Number(b.dataset.idx)
        }
        if (activeSort === 'title') {
          return (a.dataset.titleSort || '').localeCompare(b.dataset.titleSort || '', 'zh-Hans-CN') || Number(a.dataset.idx) - Number(b.dataset.idx)
        }
        return Number(a.dataset.idx) - Number(b.dataset.idx)
      })
      for (const li of lis) shelf.appendChild(li)
    }
  }

  function syncUrl(): void {
    try {
      const url = new URL(window.location.href)
      if (activeCat !== 'all') url.searchParams.set('cat', activeCat)
      else url.searchParams.delete('cat')
      if (search!.value.trim()) url.searchParams.set('q', search!.value.trim())
      else url.searchParams.delete('q')
      if (activeSort !== 'default') url.searchParams.set('sort', activeSort)
      else url.searchParams.delete('sort')
      window.history.replaceState(null, '', url.pathname + url.search + url.hash)
    } catch {}
  }

  function applyFilter(sync = true): void {
    const q = search!.value.trim().toLowerCase()
    let visibleCount = 0
    for (const sp of spines) {
      const matchCat = activeCat === 'all' || sp.dataset.cat === activeCat
      const matchQ = !q || (sp.dataset.search || '').includes(q)
      const show = matchCat && matchQ
      const li = sp.closest<HTMLElement>('li')
      if (li) li.hidden = !show
      if (show) visibleCount++
    }
    for (const sec of sections) {
      const lis = Array.from(sec.querySelectorAll<HTMLElement>('.rd-shelf-books > li'))
      const visLis = lis.filter(li => !li.hidden).length
      sec.hidden = visLis === 0
      const sc = sec.querySelector<HTMLElement>('[data-shelf-count]')
      if (sc) sc.textContent = q || activeCat !== 'all' ? `${visLis} / ${lis.length} 部` : `${lis.length} 部`
    }
    if (empty) empty.hidden = visibleCount > 0
    if (countEl) countEl.textContent = visibleCount === spines.length ? `共 ${visibleCount} 部` : `显示 ${visibleCount} / ${spines.length} 部`
    if (continueStrip) continueStrip.hidden = !(activeCat === 'all' && !q && continueList && continueList.children.length > 0)
    for (const chip of chips) {
      const on = (chip.dataset.catChip || 'all') === activeCat
      chip.classList.toggle('is-on', on)
      chip.setAttribute('aria-selected', String(on))
    }
    if (sync) syncUrl()
  }

  function setProgressText(el: HTMLElement | null, slug: string): void {
    if (!el) return
    const p = readProgress(slug)
    if (p && typeof p.ch === 'number' && (p.ch > 0 || (p.b || 0) > 0)) {
      const label = tocLabels[slug]?.[p.ch] || `第 ${p.ch + 1} 章`
      el.textContent = `已读至「${label}」，接着读 →`
    } else {
      el.textContent = ''
    }
  }

  function renderFeatured(item: HallBookItem): void {
    randomSeedSlug = item.slug
    const cover = host.querySelector<HTMLElement>('[data-f-cover]')
    if (cover) {
      cover.style.backgroundColor = item.color
      cover.style.setProperty('--gilt', item.gilt)
    }
    const setTxt = (sel: string, text: string) => {
      const el = host.querySelector<HTMLElement>(sel)
      if (el) el.textContent = text
    }
    setTxt('[data-f-cover-title]', item.spineLabel)
    setTxt('[data-f-cover-author]', item.spineAuthor)
    setTxt('[data-f-title]', item.lang === 'en' && item.subtitle ? `${item.title} · ${item.subtitle}` : item.title)
    setTxt('[data-f-author]', `${item.author}${item.translator ? ` · ${item.translator}` : ''} · ${item.lang === 'en' ? '英文原版' : '中文原著'} · ${item.yearLabel}`)
    setTxt('[data-f-intro]', item.intro)
    setTxt('[data-f-meta]', `${item.wordsLabel} · ${item.chapterCount} 章 · ${item.minutesLabel}`)
    setTxt('[data-f-cover-title] .x', '')
    const tag = host.querySelector<HTMLElement>('.rd-featured-tag')
    if (tag) tag.textContent = `炉边推荐 · 抽到哪本读哪本 · ${item.yearLabel}`
    const link = host.querySelector<HTMLAnchorElement>('[data-f-link]')
    if (link) link.href = `/reading/${item.slug}/`
    const prog = host.querySelector<HTMLElement>('[data-f-progress]')
    if (prog) {
      prog.setAttribute('data-progress-for', item.slug)
      setProgressText(prog, item.slug)
    }
  }

  function pickRandom(): void {
    if (!booksData.length) return
    let next = booksData[Math.floor(Math.random() * booksData.length)]
    if (booksData.length > 1 && next.slug === randomSeedSlug) {
      next = booksData[(booksData.indexOf(next) + 1) % booksData.length]
    }
    renderFeatured(next)
  }

  function buildContinueStrip(): void {
    if (!continueList) return
    const entries: Array<{ slug: string; p: SavedProgress; ts: number }> = []
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (!k || !k.startsWith('weilu:progress:v1:')) continue
        const slug = k.slice('weilu:progress:v1:'.length)
        const p = readProgress(slug)
        if (!p || typeof p.ch !== 'number' || (p.ch === 0 && !(p.b || 0))) continue
        if (!booksBySlug.has(slug)) continue
        entries.push({ slug, p, ts: typeof p.ts === 'number' ? p.ts : 0 })
      }
    } catch {}
    entries.sort((a, b) => (b.ts || 0) - (a.ts || 0))
    const top = entries.slice(0, 4)
    continueList.innerHTML = ''
    for (const e of top) {
      const b = booksBySlug.get(e.slug)!
      const a = document.createElement('a')
      a.className = 'rd-continue-card'
      a.href = `/reading/${b.slug}/`
      a.style.setProperty('--cc', b.color)
      const label = tocLabels[b.slug]?.[e.p.ch || 0] || `第 ${(e.p.ch || 0) + 1} 章`
      const name = document.createElement('strong')
      name.textContent = b.title
      const where = document.createElement('span')
      where.textContent = `读到「${label}」`
      a.append(name, where)
      continueList.appendChild(a)
    }
  }

  // Progress dots & initial featured progress
  for (const sp of spines) {
    const slug = sp.dataset.slug || ''
    const p = readProgress(slug)
    if (p && typeof p.ch === 'number' && (p.ch > 0 || (p.b || 0) > 0)) {
      if (!sp.querySelector('.rd-spine-badge')) {
        const dot = document.createElement('span')
        dot.className = 'rd-spine-badge'
        dot.title = '有阅读进度'
        sp.appendChild(dot)
      }
    }
  }
  randomSeedSlug = host.querySelector<HTMLElement>('[data-f-progress]')?.getAttribute('data-progress-for') || ''
  setProgressText(host.querySelector<HTMLElement>('[data-f-progress]'), randomSeedSlug)
  buildContinueStrip()

  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      activeCat = chip.dataset.catChip || 'all'
      applyFilter()
    }, { signal })
  })
  search.addEventListener('input', () => applyFilter(), { signal })
  search.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && search.value) {
      search.value = ''
      applyFilter()
    }
  }, { signal })

  if (sortSel) {
    sortSel.addEventListener('change', () => {
      activeSort = sortSel.value || 'default'
      sortItems()
      syncUrl()
    }, { signal })
  }
  for (const vb of viewBtns) {
    vb.addEventListener('click', () => setView(vb.dataset.viewBtn || 'shelf'), { signal })
  }
  host.querySelectorAll<HTMLButtonElement>('[data-random-btn]').forEach(btn => {
    btn.addEventListener('click', pickRandom, { signal })
  })

  // keyboard shortcut "/" to focus search
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return
    const t = e.target as HTMLElement | null
    if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return
    e.preventDefault()
    search!.focus()
  }, { signal })

  function positionPop(anchor: HTMLElement): void {
    if (!pop) return
    const r = anchor.getBoundingClientRect()
    const pw = 292
    const ph = pop.offsetHeight || 260
    let left = r.left + r.width / 2 - pw / 2
    left = Math.max(12, Math.min(window.innerWidth - pw - 12, left))
    let top = r.top - ph - 12
    if (top < 12) top = Math.min(window.innerHeight - ph - 12, r.bottom + 12)
    pop.style.left = `${Math.round(left)}px`
    pop.style.top = `${Math.round(top)}px`
  }

  function showPop(sp: HTMLAnchorElement): void {
    if (!pop || activeView !== 'shelf') return
    if (hideTimer !== null) clearTimeout(hideTimer)
    const slug = sp.dataset.slug || ''
    currentPopSlug = slug
    host.querySelectorAll('.rd-spine.is-selected').forEach(el => el.classList.remove('is-selected'))
    sp.classList.add('is-selected')
    pop.style.setProperty('--pop-color', sp.dataset.color || '#c4432f')
    pop.querySelector<HTMLElement>('[data-pop-title]')!.textContent = sp.dataset.subtitle && sp.dataset.subtitle !== sp.dataset.title
      ? `${sp.dataset.title} · ${sp.dataset.subtitle}` : (sp.dataset.title || '')
    pop.querySelector<HTMLElement>('[data-pop-meta]')!.textContent = `${sp.dataset.author || ''} · ${sp.dataset.year || ''}${sp.dataset.translator ? ` · ${sp.dataset.translator}` : ''}`
    pop.querySelector<HTMLElement>('[data-pop-intro]')!.textContent = sp.dataset.intro || ''
    pop.querySelector<HTMLElement>('[data-pop-stats]')!.textContent = `${sp.dataset.words || ''} · 约 ${sp.dataset.minutes || ''} 分钟 · ${sp.dataset.chapters || ''} 章`
    const p = readProgress(slug)
    const progEl = pop.querySelector<HTMLElement>('[data-pop-progress]')!
    const link = pop.querySelector<HTMLAnchorElement>('[data-pop-link]')!
    link.href = `/reading/${slug}/`
    if (p && typeof p.ch === 'number' && (p.ch > 0 || (p.b || 0) > 0)) {
      progEl.textContent = `上次读到第 ${p.ch + 1} 章，将自动续读`
    } else {
      progEl.textContent = ''
    }
    pop.hidden = false
    shownAt = performance.now()
    positionPop(sp)
  }

  function scheduleHidePop(): void {
    if (!pop) return
    if (hideTimer !== null) clearTimeout(hideTimer)
    hideTimer = window.setTimeout(() => {
      pop.hidden = true
      host.querySelectorAll('.rd-spine.is-selected').forEach(el => el.classList.remove('is-selected'))
    }, 160)
  }

  const canHover = window.matchMedia('(hover: hover)').matches
  spines.forEach(sp => {
    if (canHover) sp.addEventListener('mouseenter', () => showPop(sp), { signal })
    sp.addEventListener('focus', () => showPop(sp), { signal })
    sp.addEventListener('mouseleave', scheduleHidePop, { signal })
    sp.addEventListener('blur', scheduleHidePop, { signal })
    sp.addEventListener('click', () => {
      try { sessionStorage.setItem('weilu:lastBook', currentPopSlug || sp.dataset.slug || '') } catch {}
    }, { signal })
  })
  if (pop) {
    pop.addEventListener('mouseenter', () => { if (hideTimer !== null) clearTimeout(hideTimer) }, { signal })
    pop.addEventListener('mouseleave', scheduleHidePop, { signal })
  }
  window.addEventListener('scroll', () => {
    if (pop && !pop.hidden && performance.now() - shownAt > 180) pop.hidden = true
  }, { signal, passive: true })

  // Init state from URL / localStorage
  try {
    const params = new URLSearchParams(window.location.search)
    const cat = params.get('cat')
    if (cat && (cat === 'all' || chips.some(c => c.dataset.catChip === cat))) activeCat = cat
    const q = params.get('q')
    if (q) search.value = q
    const sort = params.get('sort')
    if (sort && ['default', 'year', 'words', 'title'].includes(sort)) {
      activeSort = sort
      if (sortSel) sortSel.value = sort
      sortItems()
    }
  } catch {}
  let initialView = ''
  try { initialView = localStorage.getItem('weilu:hall:view') || '' } catch {}
  setView(initialView || 'shelf', false)
  applyFilter(false)

  return () => {
    if (hideTimer !== null) clearTimeout(hideTimer)
    aborter.abort()
  }
}
