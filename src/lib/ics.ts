import type { CompetitionItem } from '../types/competition'
import { nextDeadlineInfo } from './competitions'

function escapeIcs(text: string): string {
  return String(text || '')
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n')
}

function toStamp(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso
  return d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z')
}

function foldLine(line: string): string {
  const chunks: string[] = []
  let rest = line
  while (rest.length > 72) {
    chunks.push(rest.slice(0, 72))
    rest = ` ${rest.slice(72)}`
  }
  chunks.push(rest)
  return chunks.join('\r\n')
}

export interface IcsEvent {
  uid: string
  summary: string
  start: string
  end?: string
  description: string
  url: string
  location?: string
  alarm?: boolean
}

export function itemToIcsEvents(item: CompetitionItem, siteOrigin: string): IcsEvent[] {
  const pageUrl = `${siteOrigin}/competitions/${item.slug}/`
  const events: IcsEvent[] = []
  const now = Date.now()
  const detailNote = `赛事详情：${pageUrl}\n官方网站：${item.url}\n主办方：${item.organizer || item.platform}\n由「AI 赛事雷达」生成，具体安排以赛事官网为准。`

  if (item.signupDeadline && Date.parse(item.signupDeadline) > now - 3600000) {
    const endMs = item.endAt ? Date.parse(item.endAt) : NaN
    if (Number.isNaN(endMs) || now <= endMs) {
      const startMs = Date.parse(item.signupDeadline) - 30 * 60000
      events.push({
        uid: `signup-${item.slug}@hhxpoint.github.io`,
        summary: `【报名截止】${item.title}`,
        start: toStamp(new Date(startMs)),
        end: toStamp(new Date(Date.parse(item.signupDeadline) + 30 * 60000)),
        description: `${detailNote}\n报名入口：${item.signupUrl || item.url}`,
        url: item.signupUrl || item.url,
        location: '线上 / 赛事官网',
        alarm: true
      })
    }
  }

  if (item.endAt && Date.parse(item.endAt) > now - 3600000) {
    const endMs = Date.parse(item.endAt)
    events.push({
      uid: `end-${item.slug}@hhxpoint.github.io`,
      summary: `【比赛结束】${item.title}`,
      start: toStamp(new Date(endMs - 3600000)),
      end: toStamp(new Date(endMs)),
      description: detailNote,
      url: item.url,
      location: '线上 / 赛事官网',
      alarm: true
    })
  }

  const next = nextDeadlineInfo(item, now)
  if (!events.length && next) {
    events.push({
      uid: `next-${item.slug}@hhxpoint.github.io`,
      summary: `【${next.label}】${item.title}`,
      start: toStamp(new Date(next.ts - 1800000)),
      end: toStamp(new Date(next.ts + 1800000)),
      description: detailNote,
      url: item.url,
      alarm: true
    })
  }
  return events
}

export function buildIcs(events: IcsEvent[], calendarName = 'AI 赛事雷达'): string {
  const stamp = toStamp(new Date())
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//hhxpoint//AI Competition Radar//ZH-CN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcs(calendarName)}`,
    'X-WR-TIMEZONE:Asia/Shanghai',
    'REFRESH-INTERVAL;VALUE=DURATION:PT12H'
  ]
  for (const ev of events) {
    lines.push('BEGIN:VEVENT')
    lines.push(foldLine(`UID:${ev.uid}`))
    lines.push(`DTSTAMP:${stamp}`)
    lines.push(`DTSTART:${ev.start}`)
    if (ev.end) lines.push(`DTEND:${ev.end}`)
    lines.push(foldLine(`SUMMARY:${escapeIcs(ev.summary)}`))
    lines.push(foldLine(`DESCRIPTION:${escapeIcs(ev.description)}`))
    lines.push(foldLine(`URL:${escapeIcs(ev.url)}`))
    if (ev.location) lines.push(foldLine(`LOCATION:${escapeIcs(ev.location)}`))
    if (ev.alarm) {
      lines.push('BEGIN:VALARM')
      lines.push('ACTION:DISPLAY')
      lines.push(foldLine(`DESCRIPTION:${escapeIcs(ev.summary)}（24 小时提醒）`))
      lines.push('TRIGGER:-PT24H')
      lines.push('END:VALARM')
      lines.push('BEGIN:VALARM')
      lines.push('ACTION:DISPLAY')
      lines.push(foldLine(`DESCRIPTION:${escapeIcs(ev.summary)}（1 小时提醒）`))
      lines.push('TRIGGER:-PT1H')
      lines.push('END:VALARM')
    }
    lines.push('END:VEVENT')
  }
  lines.push('END:VCALENDAR')
  return lines.join('\r\n') + '\r\n'
}

export function googleCalendarUrl(item: CompetitionItem): string | null {
  const next = nextDeadlineInfo(item)
  const at = next?.at || item.endAt
  if (!at) return null
  const endIso = next
    ? new Date(next.ts + 3600000).toISOString()
    : new Date(Date.parse(at) + 3600000).toISOString()
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `【${next?.label || '赛事节点'}】${item.title}`,
    dates: `${toStamp(at)}/${toStamp(endIso)}`,
    details: `赛事官网：${item.url}\n详情页：https://hhxpoint.github.io/competitions/${item.slug}/`,
    location: '线上 / 赛事官网'
  })
  return `https://calendar.google.com/calendar/render?${params.toString()}`
}
