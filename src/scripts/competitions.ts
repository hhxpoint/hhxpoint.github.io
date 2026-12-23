import type { CompetitionItem, CompetitionStatus, CompetitionsData, CompetitionView } from '../types/competition'
import {
  STATUS_META,
  beijingYmd,
  computeStatus,
  formatBjDateTime,
  formatBjShort,
  formatCountdown,
  nextDeadlineInfo,
  trackLabel,
  urgencyRank
} from '../lib/competitions'
import { renderCalendarHtml } from '../lib/calendar-view'
import { renderGanttHtml } from '../lib/gantt-view'

const FAV_KEY = 'hhx-comp-favs-v1'
const SEAL_CHARS: Record<CompetitionStatus, [string, string]> = {
  registration: ['报名', '开放'],
  ongoing: ['正在', '角逐'],
  upcoming: ['蓄势', '待发'],
  ended: ['尘埃', '落定']
}

let activeAbort: AbortController | null = null

function readFavs(): Set<string> {
  try {
    const raw = localStorage.getItem(FAV_KEY)
    const arr = raw ? JSON.parse(raw) : []
    return new Set(Array.isArray(arr) ? arr.filter((x) => typeof x === 'string') : [])
  } catch {
    return new Set()
  }
}

function writeFavs(favs: Set<string>) {
  try {
    localStorage.setItem(FAV_KEY, JSON.stringify([...favs]))
  } catch {
    // private mode or storage disabled
  }
}

function updateSealDom(root: ParentNode, status: CompetitionStatus) {
  const sealEls = root.querySelectorAll<HTMLElement>('[data-seal]')
  sealEls.forEach((el) => {
    el.classList.remove('race-seal--red', 'race-seal--olive', 'race-seal--ink', 'race-seal--muted')
    el.classList.add(`race-seal--${STATUS_META[status].tone}`)
    const spans = el.querySelectorAll<HTMLElement>('[data-seal-text] span')
    if (spans.length >= 2) {
      spans[0].textContent = SEAL_CHARS[status][0]
      spans[1].textContent = SEAL_CHARS[status][1]
    }
  })
  root.querySelectorAll<HTMLElement>('[data-status-label]').forEach((labelEl) => {
    labelEl.textContent = STATUS_META[status].short
    labelEl.className = labelEl.className.replace(/row-status--\w+/, '').trim()
    if (labelEl.classList.contains('row-status')) labelEl.classList.add(`row-status--${STATUS_META[status].tone}`)
  })
}

function initFavButtons(scope: ParentNode, favs: Set<string>) {
  scope.querySelectorAll<HTMLButtonElement>('[data-fav-btn]').forEach((btn) => {
    const slug = btn.dataset.favBtn || ''
    const active = favs.has(slug)
    btn.classList.toggle('is-active', active)
    btn.setAttribute('aria-pressed', active ? 'true' : 'false')
  })
}

function startCountdownTicker(signal: AbortSignal) {
  const tick = () => {
    if (document.hidden) return
    const now = Date.now()
    document.querySelectorAll<HTMLElement>('[data-countdown-at]').forEach((el) => {
      const at = el.dataset.countdownAt
      if (!at) return
      const diff = Date.parse(at) - now
      el.textContent = formatCountdown(diff, !el.dataset.countdownLong)
    })
  }
  tick()
  const id = window.setInterval(tick, 1000)
  signal.addEventListener('abort', () => window.clearInterval(id), { once: true })
}

function initIndex() {
  const rootEl = document.getElementById('comp-radar-root')
  if (!rootEl) return
  const root: HTMLElement = rootEl
  const jsonEl = document.getElementById('comp-data')
  if (!jsonEl?.textContent) return

  const payload = JSON.parse(jsonEl.textContent) as CompetitionsData
  const bySlug = new Map<string, CompetitionItem>(payload.items.map((it) => [it.slug, it]))
  const favs = readFavs()
  const abort = new AbortController()
  activeAbort = abort
  const { signal } = abort

  const cardsGrid = root.querySelector<HTMLElement>('[data-cards-grid]')!
  const tableBody = root.querySelector<HTMLElement>('[data-table-body]')!
  const searchInput = root.querySelector<HTMLInputElement>('[data-filter-search]')!
  const platformSel = root.querySelector<HTMLSelectElement>('[data-filter-platform]')!
  const regionSel = root.querySelector<HTMLSelectElement>('[data-filter-region]')!
  const kindSel = root.querySelector<HTMLSelectElement>('[data-filter-kind]')!
  const sortSel = root.querySelector<HTMLSelectElement>('[data-filter-sort]')!
  const resultSummary = root.querySelector<HTMLElement>('[data-result-summary]')!
  const emptyState = root.querySelector<HTMLElement>('[data-empty-state]')!
  const resetBtns = root.querySelectorAll<HTMLButtonElement>('[data-reset-filters]')
  const calGridEl = root.querySelector<HTMLElement>('[data-cal-grid]')!
  const calAgendaEl = root.querySelector<HTMLElement>('[data-cal-agenda]')!
  const calTitleEl = root.querySelector<HTMLElement>('[data-cal-title]')!
  const ganttCanvas = root.querySelector<HTMLElement>('[data-gantt-canvas]')!

  const urlParams = new URLSearchParams(location.search)
  const state = {
    q: urlParams.get('q') || '',
    status: urlParams.get('status') || 'all',
    track: urlParams.get('track') || '',
    platform: urlParams.get('platform') || '',
    region: urlParams.get('region') || '',
    kind: urlParams.get('kind') || '',
    sort: urlParams.get('sort') || 'urgent',
    view: (['cards', 'table', 'calendar', 'gantt'].includes(urlParams.get('view') || '') ? urlParams.get('view') : 'cards') as CompetitionView
  }

  searchInput.value = state.q
  platformSel.value = state.platform
  regionSel.value = state.region
  kindSel.value = state.kind
  sortSel.value = state.sort

  // initial calendar month: current Beijing month
  const nowInit = new Date()
  const bjNowParts = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit' }).formatToParts(nowInit)
  let calYear = Number(bjNowParts.find((p) => p.type === 'year')?.value || nowInit.getFullYear())
  let calMonth = Number(bjNowParts.find((p) => p.type === 'month')?.value || nowInit.getMonth() + 1)
  let selectedDay: string | undefined
  let ganttRange = 90

  const getLiveStatus = (item: CompetitionItem) => computeStatus(item)

  function syncUrl() {
    const p = new URLSearchParams()
    if (state.q) p.set('q', state.q)
    if (state.status !== 'all') p.set('status', state.status)
    if (state.track) p.set('track', state.track)
    if (state.platform) p.set('platform', state.platform)
    if (state.region) p.set('region', state.region)
    if (state.kind) p.set('kind', state.kind)
    if (state.sort !== 'urgent') p.set('sort', state.sort)
    if (state.view !== 'cards') p.set('view', state.view)
    const qs = p.toString()
    history.replaceState(null, '', `${location.pathname}${qs ? `?${qs}` : ''}${location.hash || ''}`)
  }

  function matchesBase(item: CompetitionItem, now: number, includeStatus: boolean): boolean {
    if (includeStatus) {
      if (state.status === 'fav') {
        if (!favs.has(item.slug)) return false
      } else if (state.status !== 'all') {
        if (getLiveStatus(item) !== state.status) return false
      }
    }
    if (state.track && !item.tracks.includes(state.track)) return false
    if (state.platform && item.platformKey !== state.platform) return false
    if (state.region && item.region !== state.region) return false
    if (state.kind && item.kind !== state.kind) return false
    if (state.q) {
      const q = state.q.toLowerCase().trim()
      const hay = `${item.title} ${item.organizer} ${item.platform} ${item.summary} ${item.tags.join(' ')} ${item.tracks.map(trackLabel).join(' ')}`.toLowerCase()
      const terms = q.split(/\s+/).filter(Boolean)
      if (!terms.every((t) => hay.includes(t))) return false
    }
    void now
    return true
  }

  function sortItems(list: CompetitionItem[], now: number): CompetitionItem[] {
    const arr = [...list]
    if (state.sort === 'deadline') {
      arr.sort((a, b) => (nextDeadlineInfo(a, now)?.ts ?? Infinity) - (nextDeadlineInfo(b, now)?.ts ?? Infinity))
    } else if (state.sort === 'prize') {
      arr.sort((a, b) => (b.prizeCny || 0) - (a.prizeCny || 0) || urgencyRank(a, now).rank - urgencyRank(b, now).rank)
    } else if (state.sort === 'newest') {
      arr.sort((a, b) => Date.parse(b.firstSeenAt) - Date.parse(a.firstSeenAt))
    } else {
      arr.sort((a, b) => {
        const ua = urgencyRank(a, now), ub = urgencyRank(b, now)
        return ua.group - ub.group || ua.rank - ub.rank || (b.prizeCny || 0) - (a.prizeCny || 0)
      })
    }
    return arr
  }

  function renderCalendar() {
    const now = Date.now()
    const filtered = sortItems(payload.items.filter((it) => matchesBase(it, now, true)), now)
    const res = renderCalendarHtml(calYear, calMonth, filtered, selectedDay, beijingYmd(new Date(now)))
    calGridEl.innerHTML = res.grid
    calAgendaEl.innerHTML = res.agenda
    calTitleEl.textContent = res.title
    selectedDay = res.selected
  }

  function renderGantt() {
    const now = Date.now()
    const filtered = sortItems(payload.items.filter((it) => matchesBase(it, now, true)), now)
    ganttCanvas.innerHTML = renderGanttHtml(filtered, ganttRange, now)
  }

  function apply(updateUrl = true) {
    const now = Date.now()
    // counts per status tab (respect non-status filters)
    const baseFiltered = payload.items.filter((it) => matchesBase(it, now, false))
    const counts: Record<string, number> = { all: baseFiltered.length, registration: 0, ongoing: 0, upcoming: 0, ended: 0, fav: favs.size }
    for (const it of baseFiltered) {
      const st = getLiveStatus(it)
      counts[st] = (counts[st] || 0) + 1
    }
    root.querySelectorAll<HTMLElement>('[data-tab-count]').forEach((el) => {
      const k = el.dataset.tabCount || 'all'
      el.textContent = String(counts[k] ?? 0)
      el.hidden = k === 'fav'
    })

    const filtered = sortItems(baseFiltered.filter((it) => matchesBase(it, now, true)), now)
    const visibleSet = new Set(filtered.map((it) => it.slug))
    const orderedSlugs = new Map(filtered.map((it, i) => [it.slug, i]))

    // cards reorder + hide + status sync
    const cardEls = new Map<string, HTMLElement>()
    cardsGrid.querySelectorAll<HTMLElement>('[data-comp-card]').forEach((el) => cardEls.set(el.dataset.slug || '', el))
    for (const it of filtered) {
      const el = cardEls.get(it.slug)
      if (el) cardsGrid.appendChild(el)
    }
    cardEls.forEach((el, slug) => {
      el.hidden = !visibleSet.has(slug)
      if (!el.hidden) {
        const it = bySlug.get(slug)
        if (it) {
          const st = getLiveStatus(it)
          el.dataset.status = st
          updateSealDom(el, st)

          const plate = el.querySelector<HTMLElement>('[data-plate-num]')
          if (plate) plate.textContent = String((orderedSlugs.get(slug) || 0) + 1).padStart(2, '0')

          const next = nextDeadlineInfo(it, now)
          const nextWrap = el.querySelector<HTMLElement>('.race-card__next')
          const nextLabelEl = el.querySelector<HTMLElement>('[data-next-label]')
          const nextDateEl = el.querySelector<HTMLElement>('[data-next-date]')
          const nextCdEl = el.querySelector<HTMLElement>('[data-next-cd]')
          if (nextLabelEl) nextLabelEl.textContent = next ? (next.kind === 'signup' ? '报名截止' : '比赛结束') : st === 'ended' ? '赛程状态' : '下一节点'
          if (nextDateEl) nextDateEl.textContent = next ? formatBjShort(next.at, it.dateOnly) : it.endAt ? formatBjShort(it.endAt, it.dateOnly) : '待定'
          if (nextCdEl) {
            if (next) {
              nextCdEl.setAttribute('data-countdown-at', next.at)
              nextCdEl.textContent = formatCountdown(next.ts - now, true)
            } else {
              nextCdEl.removeAttribute('data-countdown-at')
              nextCdEl.textContent = st === 'ended' ? '已结束' : '以官网为准'
            }
          }
          if (nextWrap) {
            nextWrap.classList.toggle('is-urgent', Boolean(next && next.ts - now <= 7 * 86400000))
            nextWrap.title = next ? formatBjDateTime(next.at, it.dateOnly) : '以赛事官网通知为准'
          }

          const tlEl = el.querySelector<HTMLElement>('.race-card__tl')
          if (tlEl) {
            const dayMs = 86400000
            const regMs = it.signupDeadline ? Date.parse(it.signupDeadline) : 0
            const endMs = it.endAt ? Date.parse(it.endAt) : 0
            const startMs = it.startAt ? Date.parse(it.startAt) : 0
            const t0 = startMs || (regMs ? regMs - 30 * dayMs : now - 20 * dayMs)
            const rawEnd = endMs || (regMs ? regMs + 20 * dayMs : now + 45 * dayMs)
            const t1 = rawEnd > t0 ? rawEnd : t0 + dayMs
            const pct = (ratio: number) => `${Math.min(99, Math.max(1, ratio * 100)).toFixed(1)}%`
            tlEl.style.setProperty('--now-pct', `${Math.min(99, Math.max(1, ((now - t0) / (t1 - t0)) * 100)).toFixed(1)}%`)
            if (regMs && regMs > t0 && regMs < t1) tlEl.style.setProperty('--reg-pct', pct((regMs - t0) / (t1 - t0)))
          }
        }
      }
    })

    // table rows
    const rowEls = new Map<string, HTMLElement>()
    tableBody.querySelectorAll<HTMLElement>('[data-comp-row]').forEach((el) => rowEls.set(el.dataset.slug || '', el))
    for (const it of filtered) {
      const el = rowEls.get(it.slug)
      if (el) {
        tableBody.appendChild(el)
        const num = el.querySelector('.row-num')
        if (num) num.textContent = String((orderedSlugs.get(it.slug) || 0) + 1).padStart(2, '0')
      }
    }
    rowEls.forEach((el, slug) => {
      el.hidden = !visibleSet.has(slug)
      if (!el.hidden) {
        const it = bySlug.get(slug)
        if (it) {
          const st = getLiveStatus(it)
          el.dataset.status = st
          el.querySelectorAll('[data-status-label]').forEach((lbl) => {
            lbl.textContent = STATUS_META[st].short
            lbl.className = `row-status row-status--${STATUS_META[st].tone}`
          })
        }
      }
    })

    // active button states
    root.querySelectorAll<HTMLButtonElement>('[data-status-tab]').forEach((btn) => {
      const on = btn.dataset.statusTab === state.status
      btn.classList.toggle('is-active', on)
      btn.setAttribute('aria-pressed', String(on))
    })
    root.querySelectorAll<HTMLButtonElement>('[data-filter-track]').forEach((btn) => {
      const on = (btn.dataset.filterTrack || '') === state.track
      btn.classList.toggle('is-active', on)
      btn.setAttribute('aria-pressed', String(on))
    })
    root.querySelectorAll<HTMLButtonElement>('[data-view-btn]').forEach((btn) => {
      const on = btn.dataset.viewBtn === state.view
      btn.classList.toggle('is-active', on)
      btn.setAttribute('aria-pressed', String(on))
    })
    root.querySelectorAll<HTMLElement>('[data-view-panel]').forEach((panel) => {
      panel.hidden = panel.dataset.viewPanel !== state.view
    })

    const hasAnyFilter = Boolean(state.q || state.track || state.platform || state.region || state.kind || state.status !== 'all' || state.sort !== 'urgent')
    resetBtns.forEach((b) => { b.hidden = !hasAnyFilter })
    emptyState.hidden = filtered.length > 0

    const parts: string[] = []
    if (state.status === 'fav') parts.push('仅看我收藏的')
    else if (state.status !== 'all') parts.push(`状态：${STATUS_META[state.status as CompetitionStatus]?.short || state.status}`)
    if (state.track) parts.push(`赛道：${trackLabel(state.track)}`)
    if (state.platform) parts.push(`平台：${state.platform}`)
    if (state.region) parts.push(state.region === 'cn' ? '国内' : '海外')
    if (state.kind === 'hackathon') parts.push('仅黑客松')
    if (state.q) parts.push(`关键词「${state.q}」`)
    resultSummary.textContent = `显示 ${filtered.length} / ${payload.items.length} 场${parts.length ? ` · ${parts.join(' · ')}` : ' · 状态与倒计时按你的浏览器时间实时计算'}`

    if (state.view === 'calendar') renderCalendar()
    if (state.view === 'gantt') renderGantt()

    initFavButtons(root, favs)
    const favTabBtn = root.querySelector<HTMLButtonElement>('[data-status-tab="fav"]')
    if (favTabBtn) favTabBtn.title = `已收藏 ${favs.size} 场（仅保存在当前浏览器）`
    if (updateUrl) syncUrl()
  }

  // delegated events
  root.addEventListener('click', (ev) => {
    const target = ev.target as HTMLElement
    const statusBtn = target.closest<HTMLButtonElement>('[data-status-tab]')
    if (statusBtn) {
      state.status = statusBtn.dataset.statusTab || 'all'
      apply()
      return
    }
    const trackBtn = target.closest<HTMLButtonElement>('[data-filter-track]')
    if (trackBtn) {
      state.track = trackBtn.dataset.filterTrack || ''
      apply()
      return
    }
    const cardTrack = target.closest<HTMLButtonElement>('[data-track-chip]')
    if (cardTrack) {
      const t = cardTrack.dataset.trackChip || ''
      state.track = state.track === t ? '' : t
      apply()
      document.getElementById('comp-board')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    const viewBtn = target.closest<HTMLButtonElement>('[data-view-btn]')
    if (viewBtn) {
      const nextView = (viewBtn.dataset.viewBtn || 'cards') as CompetitionView
      const changed = nextView !== state.view
      state.view = nextView
      apply()
      if (changed) {
        const boardEl = document.getElementById('comp-board')
        const consoleEl = root.querySelector<HTMLElement>('.comp-console')
        if (boardEl && consoleEl) {
          const cs = getComputedStyle(consoleEl)
          const stickyTop = cs.position === 'sticky' ? (parseFloat(cs.top) || 78) : 0
          const targetBelow = stickyTop + consoleEl.offsetHeight + 8
          const boardRect = boardEl.getBoundingClientRect()
          if (Math.abs(boardRect.top - targetBelow) > 24) {
            window.scrollTo({
              top: Math.max(0, window.scrollY + boardRect.top - targetBelow),
              behavior: 'instant' as ScrollBehavior
            })
          }
        }
      }
      return
    }
    const favBtn = target.closest<HTMLButtonElement>('[data-fav-btn]')
    if (favBtn) {
      const slug = favBtn.dataset.favBtn || ''
      if (favs.has(slug)) favs.delete(slug)
      else favs.add(slug)
      writeFavs(favs)
      apply()
      return
    }
    const resetBtn = target.closest<HTMLButtonElement>('[data-reset-filters]')
    if (resetBtn) {
      state.q = ''; state.status = 'all'; state.track = ''; state.platform = ''; state.region = ''; state.kind = ''; state.sort = 'urgent'
      searchInput.value = ''; platformSel.value = ''; regionSel.value = ''; kindSel.value = ''; sortSel.value = 'urgent'
      apply()
      return
    }
    const tableSortBtn = target.closest<HTMLButtonElement>('[data-table-sort]')
    if (tableSortBtn) {
      state.sort = tableSortBtn.dataset.tableSort || 'urgent'
      sortSel.value = state.sort
      apply()
      return
    }
    if (target.closest('[data-cal-prev]')) {
      calMonth -= 1
      if (calMonth < 1) { calMonth = 12; calYear -= 1 }
      selectedDay = undefined
      renderCalendar()
      return
    }
    if (target.closest('[data-cal-next]')) {
      calMonth += 1
      if (calMonth > 12) { calMonth = 1; calYear += 1 }
      selectedDay = undefined
      renderCalendar()
      return
    }
    if (target.closest('[data-cal-today]')) {
      const parts = beijingYmd(new Date()).split('-').map(Number)
      calYear = parts[0]; calMonth = parts[1]
      selectedDay = beijingYmd(new Date())
      renderCalendar()
      return
    }
    const calSel = target.closest<HTMLElement>('[data-cal-select]')
    if (calSel) {
      selectedDay = calSel.dataset.calSelect
      renderCalendar()
      return
    }
    const rangeBtn = target.closest<HTMLButtonElement>('[data-gantt-range]')
    if (rangeBtn) {
      ganttRange = Number(rangeBtn.dataset.ganttRange || 90)
      root.querySelectorAll('[data-gantt-range]').forEach((b) => b.classList.toggle('is-active', b === rangeBtn))
      renderGantt()
    }
  }, { signal })

  searchInput.addEventListener('input', () => { state.q = searchInput.value; apply() }, { signal })
  platformSel.addEventListener('change', () => { state.platform = platformSel.value; apply() }, { signal })
  regionSel.addEventListener('change', () => { state.region = regionSel.value; apply() }, { signal })
  kindSel.addEventListener('change', () => { state.kind = kindSel.value; apply() }, { signal })
  sortSel.addEventListener('change', () => { state.sort = sortSel.value; apply() }, { signal })

  document.addEventListener('keydown', (e) => {
    if (e.key === '/' && document.activeElement?.tagName !== 'INPUT' && document.activeElement?.tagName !== 'TEXTAREA' && !document.querySelector('dialog[open]')) {
      e.preventDefault()
      searchInput.focus()
    }
  }, { signal })

  initFavButtons(root, favs)
  apply(false)
  startCountdownTicker(signal)
}

function initDetail() {
  const rootEl = document.querySelector<HTMLElement>('[data-detail-root]')
  if (!rootEl) return
  const root: HTMLElement = rootEl
  const jsonEl = document.getElementById('comp-detail-data')
  if (!jsonEl?.textContent) return
  const item = JSON.parse(jsonEl.textContent) as CompetitionItem
  const favs = readFavs()
  const abort = new AbortController()
  activeAbort = abort
  const { signal } = abort

  const renderClock = () => {
    const now = Date.now()
    const next = nextDeadlineInfo(item, now)
    const st = computeStatus(item, now)
    updateSealDom(root, st)
    const nextLabelEl = root.querySelector<HTMLElement>('[data-detail-next-label]')
    const dateEl = root.querySelector<HTMLElement>('[data-detail-next-date]')
    const clockEl = root.querySelector<HTMLElement>('[data-detail-clock]')
    if (next && nextLabelEl && dateEl && clockEl) {
      nextLabelEl.textContent = `距${next.label}`
      dateEl.textContent = item.dateOnly && next.kind === 'end' ? `${next.at.slice(0, 10).replace(/-/g, '.')}（日期精度）` : ''
      const diff = next.ts - now
      const totalSec = Math.max(0, Math.floor(diff / 1000))
      const days = Math.floor(totalSec / 86400)
      const hours = Math.floor((totalSec % 86400) / 3600)
      const mins = Math.floor((totalSec % 3600) / 60)
      const secs = totalSec % 60
      clockEl.innerHTML = `<span class="cd-num">${String(days).padStart(2, '0')}</span><small>天</small><span class="cd-num">${String(hours).padStart(2, '0')}</span><small>时</small><span class="cd-num">${String(mins).padStart(2, '0')}</span><small>分</small><span class="cd-num cd-num--sec">${String(secs).padStart(2, '0')}</span><small>秒</small>`
    } else if (clockEl && nextLabelEl) {
      nextLabelEl.textContent = st === 'ended' ? '赛程已落幕' : '以官网通知为准'
      clockEl.innerHTML = `<span class="cd-ended mono">${st === 'ended' ? 'ENDED' : 'TBA'}</span>`
    }
  }

  root.addEventListener('click', (e) => {
    const target = e.target as HTMLElement
    const favBtn = target.closest<HTMLButtonElement>('[data-fav-btn]')
    if (favBtn) {
      const slug = favBtn.dataset.favBtn || ''
      if (favs.has(slug)) favs.delete(slug)
      else favs.add(slug)
      writeFavs(favs)
      const label = favBtn.querySelector('[data-fav-text]')
      if (label) label.textContent = favs.has(slug) ? '已加入我的收藏' : '收藏这场赛事'
      initFavButtons(root, favs)
      return
    }
    if (target.closest('[data-print-page]')) {
      window.print()
      return
    }
    const copyBtn = target.closest<HTMLButtonElement>('[data-copy-link]')
    if (copyBtn) {
      const url = location.origin + `/competitions/${item.slug}/`
      navigator.clipboard?.writeText(url).then(() => {
        const label = copyBtn.querySelector('[data-copy-text]')
        if (label) {
          label.textContent = '链接已复制 ✓'
          setTimeout(() => { label.textContent = '复制分享链接' }, 1800)
        }
      }).catch(() => {})
    }
  }, { signal })

  initFavButtons(root, favs)
  renderClock()
  const id = window.setInterval(() => { if (!document.hidden) renderClock() }, 1000)
  signal.addEventListener('abort', () => window.clearInterval(id), { once: true })
}

function boot() {
  activeAbort?.abort()
  activeAbort = null
  if (document.getElementById('comp-radar-root')) initIndex()
  if (document.querySelector('[data-detail-root]')) initDetail()
}

document.addEventListener('astro:page-load', boot)
document.addEventListener('astro:before-swap', () => {
  activeAbort?.abort()
  activeAbort = null
})
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('comp-radar-root') || document.querySelector('[data-detail-root]')) boot()
  }, { once: true })
} else {
  if (document.getElementById('comp-radar-root') || document.querySelector('[data-detail-root]')) boot()
}
