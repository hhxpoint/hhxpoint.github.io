import type { CompetitionItem } from '../types/competition'
import { beijingParts, formatBjTime, formatBjWeekday } from './competitions'

export interface CalEvent {
  slug: string
  title: string
  platform: string
  dayKey: string
  kind: 'signup' | 'end' | 'start'
  label: string
  time: string
  iso: string
}

export function collectCalendarEvents(items: CompetitionItem[]): CalEvent[] {
  const events: CalEvent[] = []
  for (const item of items) {
    const push = (iso: string | undefined, kind: CalEvent['kind'], label: string) => {
      if (!iso) return
      const ms = Date.parse(iso)
      if (Number.isNaN(ms)) return
      const p = beijingParts(iso)
      const dayKey = `${p.y}-${String(p.m).padStart(2, '0')}-${String(p.d).padStart(2, '0')}`
      events.push({
        slug: item.slug,
        title: item.title,
        platform: item.platform,
        dayKey,
        kind,
        label,
        time: item.dateOnly ? '全天' : formatBjTime(iso),
        iso
      })
    }
    push(item.signupDeadline, 'signup', '报名截止')
    push(item.endAt, 'end', '比赛结束')
    push(item.startAt, 'start', '开赛')
  }
  const order = { signup: 0, end: 1, start: 2 }
  events.sort((a, b) => a.dayKey.localeCompare(b.dayKey) || order[a.kind] - order[b.kind] || a.time.localeCompare(b.time))
  return events
}

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

function dayKeyOf(y: number, m: number, d: number): string {
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`
}

export function renderCalendarHtml(
  year: number,
  month: number,
  items: CompetitionItem[],
  selectedKey: string | undefined,
  todayKey: string
): { grid: string; agenda: string; title: string; selected: string } {
  const events = collectCalendarEvents(items)
  const byDay = new Map<string, CalEvent[]>()
  for (const ev of events) {
    const arr = byDay.get(ev.dayKey) || []
    arr.push(ev)
    byDay.set(ev.dayKey, arr)
  }

  const firstDow = (new Date(Date.UTC(year, month - 1, 1)).getUTCDay() + 6) % 7 // Mon = 0
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate()
  const prevMonthDays = new Date(Date.UTC(year, month - 1, 0)).getUTCDate()

  // choose selected day: given key if in month, else today if in month, else first day with events, else day 1
  let selected = selectedKey
  const inMonth = (key?: string) => key && key.startsWith(`${year}-${String(month).padStart(2, '0')}-`)
  if (!inMonth(selected)) {
    if (inMonth(todayKey)) selected = todayKey
    else {
      const prefix = `${year}-${String(month).padStart(2, '0')}-`
      const firstWith = [...byDay.keys()].filter((k) => k.startsWith(prefix)).sort()[0]
      selected = firstWith || `${prefix}01`
    }
  }

  const totalCells = Math.ceil((firstDow + daysInMonth) / 7) * 7
  let cells = ''
  const dows = ['一', '二', '三', '四', '五', '六', '日']
  const dowHeader = dows.map((d, i) => `<div class="cal-dow ${i >= 5 ? 'is-weekend' : ''}">周${d}</div>`).join('')

  for (let i = 0; i < totalCells; i++) {
    let d = i - firstDow + 1
    let cy = year, cm = month, other = false
    if (d < 1) {
      other = true
      cm = month - 1
      if (cm < 1) { cm = 12; cy -= 1 }
      d = prevMonthDays + d
    } else if (d > daysInMonth) {
      other = true
      cm = month + 1
      if (cm > 12) { cm = 1; cy += 1 }
      d -= daysInMonth
    }
    const key = dayKeyOf(cy, cm, d)
    const dayEvents = (byDay.get(key) || []).filter((e) => e.kind !== 'start' || (byDay.get(key) || []).length <= 2)
    const allDayEvents = byDay.get(key) || []
    const isToday = key === todayKey
    const isSel = key === selected
    const chips = allDayEvents.slice(0, 3).map((ev) => {
      const shortTitle = ev.title.length > 11 ? `${ev.title.slice(0, 11)}…` : ev.title
      return `<button type="button" class="cal-chip cal-chip--${ev.kind}" data-cal-select="${key}" title="${esc(ev.label)} · ${esc(ev.title)}（${ev.time}）"><i></i><span>${esc(shortTitle)}</span></button>`
    }).join('')
    const more = allDayEvents.length > 3 ? `<button type="button" class="cal-more mono" data-cal-select="${key}">+${allDayEvents.length - 3} 更多</button>` : ''
    void dayEvents
    cells += `<div class="cal-cell ${other ? 'is-other' : ''} ${isToday ? 'is-today' : ''} ${isSel ? 'is-selected' : ''}" data-cal-cell="${key}">
      <div class="cal-cell__top">
        <button type="button" class="cal-daynum mono" data-cal-select="${key}" aria-label="查看 ${cy}年${cm}月${d}日赛程">${isToday ? `<svg viewBox="0 0 40 32" class="cal-today-ring" aria-hidden="true"><path d="M5 16 C5 5 34 3 35 15 C36 27 8 30 6 18 C4 11 22 6 32 10" fill="none" stroke="#df4726" stroke-width="2" stroke-linecap="round"/></svg>` : ''}${String(d).padStart(2, '0')}</button>
        ${allDayEvents.length ? `<span class="cal-cell__count mono">${allDayEvents.length} 项</span>` : ''}
      </div>
      <div class="cal-cell__chips">${chips}${more}</div>
    </div>`
  }

  const selEvents = (byDay.get(selected!) || []).filter((e) => e.kind !== 'start' || true)
  const selDate = new Date(`${selected}T00:00:00+08:00`)
  const selIso = selDate.toISOString()
  const [, sy, sm, sd] = selected!.match(/^(\d{4})-(\d{2})-(\d{2})$/)!
  const weekday = formatBjWeekday(selIso)

  let agendaItems = ''
  if (!selEvents.length) {
    agendaItems = `<div class="cal-agenda__empty">
      <p class="display">今日无事，宜打磨模型。</p>
      <p>这一天没有收录的截止或开赛节点。点选其他日期，或查看下方全部近期节点。</p>
    </div>`
  } else {
    agendaItems = selEvents.map((ev) => `
      <li class="cal-agenda__item">
        <div class="cal-agenda__meta mono">
          <span class="cal-kind-tag cal-kind-tag--${ev.kind}">${ev.label}</span>
          <time>${ev.time}</time>
          <span class="cal-agenda__plat">${esc(ev.platform)}</span>
        </div>
        <a class="cal-agenda__title" href="/competitions/${ev.slug}/">${esc(ev.title)}</a>
      </li>
    `).join('')
  }

  const seenUpcoming = new Set<string>()
  const upcomingFive = events.filter((e) => {
    if (e.kind === 'start' || e.iso <= new Date().toISOString()) return false
    if (seenUpcoming.has(e.slug)) return false
    seenUpcoming.add(e.slug)
    return true
  }).slice(0, 6)
  const upcomingBlock = upcomingFive.length
    ? `<div class="cal-agenda__next">
        <div class="eyebrow">接下来最近的截止</div>
        ${upcomingFive.slice(0, 4).map((e) => `<a href="/competitions/${e.slug}/"><span class="mono">${e.dayKey.slice(5).replace('-', '.')}</span><span>${esc(e.title.length > 16 ? `${e.title.slice(0, 16)}…` : e.title)}</span></a>`).join('')}
      </div>`
    : ''

  const agenda = `
    <div class="cal-agenda__head">
      <div>
        <div class="eyebrow">Day agenda · 当日节点</div>
        <h4>${Number(sm)} 月 ${Number(sd)} 日 <span class="serif">· ${weekday}</span></h4>
      </div>
      <span class="mono cal-agenda__count">${selEvents.length} NODES</span>
    </div>
    <ul class="cal-agenda__list">${agendaItems}</ul>
    ${upcomingBlock}
  `

  return {
    grid: `<div class="cal-dows">${dowHeader}</div><div class="cal-cells">${cells}</div>`,
    agenda,
    title: `${year} 年 ${month} 月`,
    selected: selected!
  }
}
