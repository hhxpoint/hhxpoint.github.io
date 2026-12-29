export {}

interface DateInfo {
  year: number
  month: number
  day: number
  doy: number
  daysInYear: number
  weekday: number
  key: string
}

interface LeafSpec {
  kind: number
  html: string
  label: string
}

const MONTH_CN = ['一月', '二月', '三月', '四月', '五月', '六月', '七月', '八月', '九月', '十月', '十一月', '十二月']
const MONTH_SHORT = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
const WEEKDAY_CN = ['周日', '周一', '周二', '周三', '周四', '周五', '周六']
const WEEKDAY_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const RUBRICS = [
  '宜 先量后切',
  '宜 小步验证',
  '宜 本地优先',
  '宜 删繁就简',
  '宜 写完就测',
  '宜 关掉通知',
  '宜 留白半日',
  '宜 复盘一页',
  '宜 读篇长文',
  '宜 早睡片刻',
  '宜 出门走走',
  '宜 记录边界',
  '宜 慢慢打磨',
  '宜 先画草图',
  '宜 少即是多',
  '宜 保持好奇'
]

const MOTTOES = [
  { lat: 'prima misura, poi taglia.', cn: '先量准再下刀' },
  { lat: 'la misura non falla.', cn: '度量不欺人' },
  { lat: 'saper vedere.', cn: '看懂再动手' },
  { lat: 'ad verum, non promissum.', cn: '求实不空诺' }
]

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v)
const smootherstep = (t: number): number => {
  const x = clamp01(t)
  return x * x * x * (x * (x * 6 - 15) + 10)
}
const smoothstep = (a: number, b: number, x: number): number => smootherstep((x - a) / (b - a))

function roman(num: number): string {
  const map: Array<[number, string]> = [
    [1000, 'M'],
    [900, 'CM'],
    [500, 'D'],
    [400, 'CD'],
    [100, 'C'],
    [90, 'XC'],
    [50, 'L'],
    [40, 'XL'],
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I']
  ]
  let n = num
  let out = ''
  for (const [v, s] of map) {
    while (n >= v) {
      out += s
      n -= v
    }
  }
  return out
}

function readDate(): DateInfo {
  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth()
  const day = now.getDate()
  const doy = Math.floor((Date.UTC(year, month, day) - Date.UTC(year, 0, 1)) / 86400000) + 1
  const daysInYear = new Date(year, 1, 29).getMonth() === 1 ? 366 : 365
  return {
    year,
    month,
    day,
    doy,
    daysInYear,
    weekday: now.getDay(),
    key: `${year}-${month}-${day}`
  }
}

function initDeskCalendar(): void {
  const rootEl = document.querySelector<HTMLElement>('[data-desk-cal]')
  if (!rootEl || rootEl.dataset.bound === 'true') return
  rootEl.dataset.bound = 'true'
  const root: HTMLElement = rootEl

  const pick = <T extends Element>(sel: string): T => {
    const el = root.querySelector<T>(sel)
    if (!el) throw new Error(`[desk-cal] missing ${sel}`)
    return el
  }
  const under = pick<HTMLElement>('[data-cal-under]')
  const underArt = pick<HTMLElement>('[data-cal-under-art]')
  const turn = pick<HTMLElement>('[data-cal-turn]')
  const turnArt1 = pick<HTMLElement>('[data-turn-art="1"]')
  const turnArt2 = pick<HTMLElement>('[data-turn-art="2"]')
  const tab = pick<HTMLButtonElement>('[data-cal-tab]')
  const card = pick<HTMLElement>('[data-cal-card]')
  const live = root.querySelector<HTMLElement>('[data-cal-live]')
  const dots = Array.from(root.querySelectorAll<HTMLElement>('[data-cal-dot]'))

  const reducedQuery = window.matchMedia('(prefers-reduced-motion: reduce)')
  const hoverTabQuery = window.matchMedia('(min-width: 981px) and (max-width: 1699px) and (hover: hover)')
  const isProdHost = window.location.hostname === 'hhxpoint.github.io'
  const counterEndpoint = (root.dataset.endpoint || 'https://count.hhxpoint.me').replace(/\/+$/, '')

  let dateInfo = readDate()
  let siteStats: { uv: number; pv: number } | null = null
  let statsFetchedAt = 0
  let pos = 0
  let currentLeaf: LeafSpec
  let flipping = false
  const flipQueue: number[] = []
  let pendingRollover = false
  let autoTimer = 0
  let midnightTimer = 0
  let closeHoverTimer = 0
  let hoverOpen = false
  let pinnedOpen = false
  let hovered = false
  let focused = false
  let suppressHover = false

  function makeLeaf(kind: number): LeafSpec {
    const d = dateInfo
    const padDay = String(d.day).padStart(2, '0')
    const monthShort = MONTH_SHORT[d.month]
    const romanYear = roman(d.year)
    if (kind === 1) {
      const m = MOTTOES[d.doy % MOTTOES.length]
      return {
        kind,
        label: `手札便签：${m.cn}`,
        html: `<div class="cal-art-in">
          <div class="cal-eyebrow"><span>NOTA</span><span>${monthShort} ${padDay}</span></div>
          <p class="cal-motto">${m.lat}</p>
          <p class="cal-note-cn">${m.cn}</p>
          <div class="cal-note-foot"><span class="cal-miniseal" aria-hidden="true">H</span><em>in officina</em></div>
        </div>`
      }
    }
    if (kind === 2) {
      const pct = ((d.doy / d.daysInYear) * 100).toFixed(2)
      const foot = siteStats
        ? `<span class="cal-ratio-stats">到访 ${siteStats.uv.toLocaleString('en-US')} · 访问 ${siteStats.pv.toLocaleString('en-US')}</span>`
        : `<em>还剩 ${d.daysInYear - d.doy} 天跨年</em>`
      return {
        kind,
        label: `年内第 ${d.doy} 日，共 ${d.daysInYear} 日`,
        html: `<div class="cal-art-in">
          <div class="cal-eyebrow"><span>RATIO</span><span>${romanYear}</span></div>
          <div class="cal-ratio-label">年内第几日</div>
          <div class="cal-ratio-num"><b>${d.doy}</b><span>/ ${d.daysInYear}</span></div>
          <div class="cal-bar"><i style="width:${pct}%"></i></div>
          <div class="cal-ratio-foot">${foot}</div>
        </div>`
      }
    }
    return {
      kind: 0,
      label: `${d.year} 年 ${d.month + 1} 月 ${d.day} 日，${WEEKDAY_CN[d.weekday]}`,
      html: `<div class="cal-art-in">
        <div class="cal-eyebrow"><span>FOL. ${d.doy}</span><span>${monthShort}</span></div>
        <div class="cal-monline"><span class="cal-mon-cn">${MONTH_CN[d.month]}</span><i></i><span class="cal-yr">${d.year}</span></div>
        <div class="cal-bigday">${padDay}</div>
        <div class="cal-wday"><span>${WEEKDAY_CN[d.weekday]}</span><em>${WEEKDAY_EN[d.weekday]}</em></div>
        <div class="cal-rubric">${RUBRICS[d.doy % RUBRICS.length]}</div>
      </div>`
    }
  }

  function syncDots(): void {
    dots.forEach((dot, i) => dot.classList.toggle('is-active', i === pos))
    if (live) live.textContent = currentLeaf.label
  }

  function syncDateLabels(): void {
    const padDay = String(dateInfo.day).padStart(2, '0')
    root.querySelectorAll<HTMLElement>('[data-cal-tab-day]').forEach((el) => (el.textContent = padDay))
    root.querySelectorAll<HTMLElement>('[data-cal-tab-mon]').forEach((el) => (el.textContent = MONTH_SHORT[dateInfo.month]))
    document.querySelectorAll<HTMLElement>('[data-cal-chip-day]').forEach((el) => (el.textContent = String(dateInfo.day)))
    document.querySelectorAll<HTMLElement>('[data-cal-chip-mon]').forEach((el) => (el.textContent = MONTH_SHORT[dateInfo.month]))
  }

  function scheduleMidnight(): void {
    window.clearTimeout(midnightTimer)
    const now = new Date()
    const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 3)
    midnightTimer = window.setTimeout(() => {
      rolloverDate()
      scheduleMidnight()
    }, next.getTime() - now.getTime())
  }

  function rolloverDate(): void {
    const fresh = readDate()
    if (fresh.key === dateInfo.key) return
    dateInfo = fresh
    syncDateLabels()
    if (flipping) {
      pendingRollover = true
      return
    }
    performFlip(makeLeaf(0), 0, 1)
  }

  function applyPath(u: number, dir: number): void {
    const ang = 360 * u
    const vel = 4 * u * (1 - u)
    const bend = -23 * vel * dir
    const rz = 1.15 * Math.sin(2 * Math.PI * u) * dir
    const tz = 2 - 6 * smoothstep(0.42, 0.56, u)

    const shadeAt = (a: number): number => {
      const rad = ((a - 24) * Math.PI) / 180
      const dark = 0.2 * Math.max(0, 1 - Math.cos(rad))
      const edge = 0.1 * Math.pow(Math.max(0, Math.sin((a * Math.PI) / 180)), 3)
      return Math.min(0.32, 0.012 + dark + edge)
    }

    turn.style.setProperty('--ang', `${ang.toFixed(3)}deg`)
    turn.style.setProperty('--bend', `${bend.toFixed(3)}deg`)
    turn.style.setProperty('--rz', `${rz.toFixed(3)}deg`)
    turn.style.setProperty('--tz', `${tz.toFixed(3)}px`)
    turn.style.setProperty('--s1', shadeAt(ang).toFixed(3))
    turn.style.setProperty('--s2', shadeAt(ang + bend).toFixed(3))
    turn.style.setProperty('--crease', Math.min(0.34, Math.abs(bend) * 0.013).toFixed(3))
  }

  function finishFlip(target: LeafSpec, targetPos: number): void {
    pos = targetPos
    currentLeaf = target
    underArt.innerHTML = target.html
    syncDots()
    flipping = false
    root.classList.remove('is-flipping')
    turn.style.visibility = 'hidden'
    applyPath(0, 1)
    under.style.setProperty('--cast', '0')

    if (pendingRollover) {
      pendingRollover = false
      performFlip(makeLeaf(0), 0, 1)
      return
    }
    const nextStep = flipQueue.shift()
    if (nextStep) {
      flipBy(nextStep)
      return
    }
    armAuto()
  }

  function performFlip(target: LeafSpec, targetPos: number, dir: number): void {
    window.clearTimeout(autoTimer)
    if (reducedQuery.matches) {
      pos = targetPos
      currentLeaf = target
      underArt.innerHTML = target.html
      syncDots()
      armAuto()
      return
    }

    flipping = true
    root.classList.add('is-flipping')
    underArt.innerHTML = (dir === 1 ? target : currentLeaf).html
    const frontHtml = (dir === 1 ? currentLeaf : target).html
    turnArt1.innerHTML = frontHtml
    turnArt2.innerHTML = frontHtml
    applyPath(dir === 1 ? 0 : 1, dir)
    turn.style.visibility = 'visible'

    const duration = 1120
    const start = performance.now()
    const stepFrame = (now: number): void => {
      if (!root.isConnected) {
        flipping = false
        return
      }
      const t = clamp01((now - start) / duration)
      const e = smootherstep(t)
      applyPath(dir === 1 ? e : 1 - e, dir)
      under.style.setProperty('--cast', (0.2 * Math.sin(Math.PI * clamp01((dir === 1 ? e : 1 - e) / 0.5))).toFixed(3))
      if (t < 1) {
        requestAnimationFrame(stepFrame)
      } else {
        finishFlip(target, targetPos)
      }
    }
    requestAnimationFrame(stepFrame)
  }

  function flipBy(step: number): void {
    if (flipping) {
      if (flipQueue.length < 3) flipQueue.push(step)
      return
    }
    const targetPos = (pos + step + 3) % 3
    performFlip(makeLeaf(targetPos), targetPos, step >= 0 ? 1 : -1)
  }

  function canAuto(): boolean {
    return !reducedQuery.matches && !hovered && !focused && !hoverOpen && !pinnedOpen && !document.hidden
  }

  function armAuto(): void {
    window.clearTimeout(autoTimer)
    if (!canAuto()) return
    autoTimer = window.setTimeout(() => {
      if (canAuto() && !flipping) flipBy(1)
      else armAuto()
    }, 15000)
  }

  function syncExpanded(): void {
    const open = hoverOpen || pinnedOpen
    root.classList.toggle('is-expanded', open)
    tab.setAttribute('aria-expanded', open ? 'true' : 'false')
    armAuto()
  }

  function closeAllPopovers(): void {
    window.clearTimeout(closeHoverTimer)
    suppressHover = root.matches(':hover')
    hoverOpen = false
    pinnedOpen = false
    root.classList.remove('is-sheet-open', 'is-expanded')
    tab.setAttribute('aria-expanded', 'false')
    document.querySelectorAll<HTMLButtonElement>('[data-cal-toggle]').forEach((btn) => btn.setAttribute('aria-expanded', 'false'))
    armAuto()
  }

  function toggleSheet(): void {
    const next = !root.classList.contains('is-sheet-open')
    root.classList.toggle('is-sheet-open', next)
    document.querySelectorAll<HTMLButtonElement>('[data-cal-toggle]').forEach((btn) => btn.setAttribute('aria-expanded', next ? 'true' : 'false'))
    armAuto()
  }

  tab.addEventListener('click', (e) => {
    e.stopPropagation()
    if (pinnedOpen) pinnedOpen = false
    else {
      pinnedOpen = true
      hoverOpen = false
    }
    syncExpanded()
  })

  root.addEventListener('pointerover', (e) => {
    const from = e.relatedTarget as Node | null
    if (from && root.contains(from)) return
    window.clearTimeout(closeHoverTimer)
    hovered = true
    if (hoverTabQuery.matches && !pinnedOpen && !suppressHover) {
      hoverOpen = true
      syncExpanded()
    }
    armAuto()
  })
  root.addEventListener('pointerout', (e) => {
    const to = e.relatedTarget as Node | null
    if (to && root.contains(to)) return
    hovered = false
    suppressHover = false
    window.clearTimeout(closeHoverTimer)
    closeHoverTimer = window.setTimeout(() => {
      if (!pinnedOpen && !root.matches(':hover') && !card.contains(document.activeElement)) {
        hoverOpen = false
        syncExpanded()
      }
      armAuto()
    }, 240)
  })

  root.addEventListener('focusin', () => {
    focused = true
    armAuto()
  })
  root.addEventListener('focusout', (e) => {
    if (e.relatedTarget && root.contains(e.relatedTarget as Node)) return
    focused = false
    armAuto()
  })

  root.querySelectorAll<HTMLButtonElement>('[data-cal-prev]').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.stopPropagation()
      flipBy(-1)
    })
  )
  root.querySelectorAll<HTMLButtonElement>('[data-cal-next]').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.stopPropagation()
      flipBy(1)
    })
  )
  root.querySelectorAll<HTMLElement>('[data-cal-close]').forEach((b) =>
    b.addEventListener('click', (e) => {
      e.stopPropagation()
      closeAllPopovers()
    })
  )
  underArt.addEventListener('click', () => flipBy(1))
  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      flipBy(-1)
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      flipBy(1)
    }
  })

  document.addEventListener('click', (e) => {
    if (!root.isConnected) return
    const target = e.target as Element | null
    if (!target) return
    const toggle = target.closest<HTMLButtonElement>('[data-cal-toggle]')
    if (toggle) {
      toggleSheet()
      return
    }
    if (!root.contains(target) && (root.classList.contains('is-sheet-open') || pinnedOpen)) {
      closeAllPopovers()
    }
  })
  document.addEventListener('keydown', (e) => {
    if (!root.isConnected) return
    if (e.key === 'Escape') closeAllPopovers()
  })

  document.addEventListener('visibilitychange', () => {
    if (!root.isConnected) return
    if (document.hidden) window.clearTimeout(autoTimer)
    else {
      rolloverDate()
      armAuto()
    }
  })
  window.addEventListener('focus', () => {
    if (root.isConnected) rolloverDate()
  })
  reducedQuery.addEventListener('change', () => {
    if (root.isConnected) armAuto()
  })

  document.addEventListener('astro:page-load', () => {
    initDeskCalendar()
    const current = document.querySelector<HTMLElement>('[data-desk-cal]')
    if (!current) return
    current.dispatchEvent(new CustomEvent('cal:sync'))
  })
  root.addEventListener('cal:sync', () => {
    closeAllPopovers()
    rolloverDate()
  })

  async function fetchStats(): Promise<void> {
    if (!isProdHost) return
    const controller = new AbortController()
    const timer = window.setTimeout(() => controller.abort(), 6000)
    try {
      const res = await fetch(`${counterEndpoint}/stats?path=/`, {
        cache: 'no-store',
        credentials: 'omit',
        signal: controller.signal
      })
      if (!res.ok) return
      const data = (await res.json()) as { ok?: boolean; site?: { uv?: number; pv?: number } }
      if (!data.ok || !data.site || typeof data.site.uv !== 'number' || typeof data.site.pv !== 'number') return
      siteStats = { uv: data.site.uv, pv: data.site.pv }
      statsFetchedAt = Date.now()
      if (currentLeaf.kind === 2 && !flipping) {
        currentLeaf = makeLeaf(2)
        underArt.innerHTML = currentLeaf.html
      }
    } catch {
      // keep non-stats fallback text
    } finally {
      window.clearTimeout(timer)
    }
  }

  window.setInterval(() => {
    if (Date.now() - statsFetchedAt > 10 * 60 * 1000) void fetchStats()
  }, 60 * 1000)

  currentLeaf = makeLeaf(0)
  underArt.innerHTML = currentLeaf.html
  applyPath(0, 1)
  syncDots()
  syncDateLabels()
  scheduleMidnight()
  armAuto()
  void fetchStats()
}

if (typeof window !== 'undefined' && window.__hhxpointDeskCalBound !== true) {
  window.__hhxpointDeskCalBound = true
  initDeskCalendar()
}

declare global {
  interface Window {
    __hhxpointDeskCalBound?: boolean
  }
}
