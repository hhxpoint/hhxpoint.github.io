interface SavedProgress {
  ch?: number
  b?: number
  ts?: number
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
  const root = document.querySelector<HTMLElement>('[data-hall-root]') as HTMLElement
  if (!root) return null
  const aborter = new AbortController()
  const { signal } = aborter

  const chips = root.querySelectorAll<HTMLButtonElement>('[data-cat-chip]')
  const search = root.querySelector<HTMLInputElement>('[data-hall-search]')!
  const spines = Array.from(root.querySelectorAll<HTMLAnchorElement>('.rd-spine'))
  const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-shelf-section]'))
  const empty = root.querySelector<HTMLElement>('[data-hall-empty]')!
  const pop = root.querySelector<HTMLElement>('[data-book-pop]')!
  let activeCat = 'all'
  let hideTimer: number | null = null
  let shownAt = 0
  let currentPopSlug = ''

  // progress badges & featured continuation
  spines.forEach(sp => {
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
    const progEl = root.querySelector<HTMLElement>(`[data-progress-for="${slug}"]`)
    if (progEl && p && typeof p.ch === 'number' && (p.ch > 0 || (p.b || 0) > 0)) {
      let metaToc: Record<string, string[]> = {}
      try { metaToc = JSON.parse(document.getElementById('hall-toc-labels')?.textContent || '{}') } catch {}
      const label = metaToc[slug]?.[p.ch] || `第 ${p.ch + 1} 章`
      progEl.textContent = `已读至「${label}」，接着读 →`
      const link = progEl.closest<HTMLAnchorElement>('[data-continue-link]')
      if (link) link.href = `/reading/${slug}/`
    }
  })

  function applyFilter(): void {
    const q = search.value.trim().toLowerCase()
    let visibleCount = 0
    for (const sp of spines) {
      const matchCat = activeCat === 'all' || sp.dataset.cat === activeCat
      const matchQ = !q || (sp.dataset.search || '').includes(q)
      const show = matchCat && matchQ
      sp.parentElement!.hidden = !show
      if (show) visibleCount++
    }
    for (const sec of sections) {
      const anyVisible = Array.from(sec.querySelectorAll<HTMLElement>('li')).some(li => !li.hidden)
      sec.hidden = !anyVisible
    }
    empty.hidden = visibleCount > 0
  }

  chips.forEach(chip => {
    chip.addEventListener('click', () => {
      activeCat = chip.dataset.catChip || 'all'
      chips.forEach(c => c.classList.toggle('is-on', c === chip))
      applyFilter()
    }, { signal })
  })
  search.addEventListener('input', applyFilter, { signal })

  function positionPop(anchor: HTMLElement): void {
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
    if (hideTimer !== null) clearTimeout(hideTimer)
    const slug = sp.dataset.slug || ''
    currentPopSlug = slug
    root.querySelectorAll('.rd-spine.is-selected').forEach(el => el.classList.remove('is-selected'))
    sp.classList.add('is-selected')
    pop.style.setProperty('--pop-color', sp.dataset.color || '#c4432f')
    pop.querySelector<HTMLElement>('[data-pop-title]')!.textContent = sp.dataset.title || ''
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
    if (hideTimer !== null) clearTimeout(hideTimer)
    hideTimer = window.setTimeout(() => {
      pop.hidden = true
      root.querySelectorAll('.rd-spine.is-selected').forEach(el => el.classList.remove('is-selected'))
    }, 160)
  }

  spines.forEach(sp => {
    sp.addEventListener('mouseenter', () => showPop(sp), { signal })
    sp.addEventListener('focus', () => showPop(sp), { signal })
    sp.addEventListener('mouseleave', scheduleHidePop, { signal })
    sp.addEventListener('blur', scheduleHidePop, { signal })
    sp.addEventListener('click', () => {
      try { sessionStorage.setItem('weilu:lastBook', currentPopSlug) } catch {}
    }, { signal })
  })
  pop.addEventListener('mouseenter', () => { if (hideTimer !== null) clearTimeout(hideTimer) }, { signal })
  pop.addEventListener('mouseleave', scheduleHidePop, { signal })
  window.addEventListener('scroll', () => {
    if (!pop.hidden && performance.now() - shownAt > 180) pop.hidden = true
  }, { signal, passive: true })

  return () => {
    if (hideTimer !== null) clearTimeout(hideTimer)
    aborter.abort()
  }
}
