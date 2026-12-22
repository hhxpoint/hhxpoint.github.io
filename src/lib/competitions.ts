import type {
  CompetitionItem,
  CompetitionStatus
} from '../types/competition'

export const TRACK_META: Record<string, { label: string; en: string }> = {
  llm: { label: '大模型', en: 'LLM' },
  agent: { label: 'Agent 智能体', en: 'Agents' },
  multimodal: { label: '多模态', en: 'Multimodal' },
  cv: { label: '计算机视觉', en: 'Vision' },
  nlp: { label: '自然语言', en: 'NLP' },
  speech: { label: '语音声学', en: 'Speech' },
  aigc: { label: 'AIGC 创作', en: 'AIGC' },
  rec: { label: '推荐系统', en: 'Recsys' },
  rl: { label: '强化学习/博弈', en: 'RL & Games' },
  embodied: { label: '具身智能', en: 'Embodied' },
  science: { label: 'AI4Science', en: 'AI4Science' },
  timeseries: { label: '时序与量化', en: 'Time Series' },
  tabular: { label: '数据挖掘', en: 'Tabular' },
  security: { label: 'AI 安全', en: 'Safety' },
  general: { label: '综合算法', en: 'General ML' }
}

export const STATUS_META: Record<
  CompetitionStatus,
  { label: string; short: string; en: string; seal: string; tone: string }
> = {
  registration: {
    label: '报名开放',
    short: '报名中',
    en: 'Open for entry',
    seal: '报名开放',
    tone: 'red'
  },
  ongoing: {
    label: '比赛进行中',
    short: '进行中',
    en: 'Underway',
    seal: '正在角逐',
    tone: 'olive'
  },
  upcoming: {
    label: '即将开赛',
    short: '未开赛',
    en: 'Starts soon',
    seal: '蓄势待发',
    tone: 'ink'
  },
  ended: {
    label: '已结束',
    short: '已结束',
    en: 'Archived',
    seal: '尘埃落定',
    tone: 'muted'
  }
}

export function computeStatus(item: Partial<CompetitionItem>, nowMs = Date.now()): CompetitionStatus {
  const start = item.startAt ? Date.parse(item.startAt) : NaN
  const regEnd = item.signupDeadline ? Date.parse(item.signupDeadline) : NaN
  const end = item.endAt ? Date.parse(item.endAt) : NaN
  const regStart = item.signupStartAt ? Date.parse(item.signupStartAt) : NaN

  const hasEnd = !Number.isNaN(end)
  if (hasEnd && nowMs > end) return 'ended'

  const withinEnd = !hasEnd || nowMs <= end
  const signupOpenByFlag = item.signupOpenFlag === true && withinEnd
  const signupOpenByDate =
    !Number.isNaN(regEnd) &&
    nowMs <= regEnd &&
    (Number.isNaN(regStart) || nowMs >= regStart) &&
    withinEnd
  if (signupOpenByFlag || signupOpenByDate) return 'registration'

  if (!Number.isNaN(start) && nowMs < start) return 'upcoming'
  if (hasEnd || !Number.isNaN(start)) return 'ongoing'
  return 'upcoming'
}

export interface DeadlineInfo {
  kind: 'signup' | 'end'
  label: string
  at: string
  ts: number
}

export function nextDeadlineInfo(item: Partial<CompetitionItem>, nowMs = Date.now()): DeadlineInfo | null {
  const status = computeStatus(item, nowMs)
  if (status === 'ended') return null
  const candidates: DeadlineInfo[] = []
  const endMs = item.endAt ? Date.parse(item.endAt) : NaN
  const withinEnd = Number.isNaN(endMs) || nowMs <= endMs
  if (item.signupDeadline && withinEnd) {
    const t = Date.parse(item.signupDeadline)
    if (t > nowMs) candidates.push({ kind: 'signup', label: '报名截止', at: item.signupDeadline, ts: t })
  }
  if (item.endAt) {
    const t = Date.parse(item.endAt)
    if (t > nowMs) candidates.push({ kind: 'end', label: status === 'registration' ? '比赛/提交结束' : '比赛结束', at: item.endAt, ts: t })
  }
  if (!candidates.length) return null
  candidates.sort((a, b) => a.ts - b.ts)
  return candidates[0]
}

export function urgencyRank(item: Partial<CompetitionItem>, nowMs = Date.now()): { group: number; rank: number } {
  const status = computeStatus(item, nowMs)
  const day = 86400000
  if (status === 'registration') {
    const deadline = item.signupDeadline ? Date.parse(item.signupDeadline) : NaN
    const end = item.endAt ? Date.parse(item.endAt) : Infinity
    const t = !Number.isNaN(deadline) ? deadline : end
    const days = Number.isFinite(t) ? Math.max(0, (t - nowMs) / day) : 60
    return { group: 0, rank: Math.min(days, 90) }
  }
  if (status === 'upcoming') {
    const t = item.startAt ? Date.parse(item.startAt) : nowMs + 30 * day
    return { group: 2, rank: Math.max(0, (t - nowMs) / day) }
  }
  if (status === 'ongoing') {
    const t = item.endAt ? Date.parse(item.endAt) : Infinity
    const days = Number.isFinite(t) ? Math.max(0, (t - nowMs) / day) : 999
    return { group: 1, rank: Math.min(days, 180) }
  }
  const t = item.endAt ? Date.parse(item.endAt) : nowMs
  return { group: 3, rank: -(nowMs - t) }
}

const bjFull = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false
})

const bjShort = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  month: '2-digit',
  day: '2-digit'
})

const bjWeekday = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai',
  weekday: 'short'
})

const bjYmd = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit'
})

export function formatBjDateTime(iso?: string, dateOnly = false): string {
  if (!iso) return '待定'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '待定'
  const parts = Object.fromEntries(bjFull.formatToParts(d).map((p) => [p.type, p.value]))
  const datePart = `${parts.year}.${parts.month}.${parts.day}`
  if (dateOnly) return `${datePart}（全天）`
  const hhmm = `${parts.hour === '24' ? '00' : parts.hour}:${parts.minute}`
  return `${datePart} ${hhmm}`
}

export function formatBjShort(iso?: string, dateOnly = false): string {
  if (!iso) return '待定'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '待定'
  return dateOnly ? bjShort.format(d).replace('/', '.') : bjShort.format(d).replace('/', '.')
}

export function formatBjTime(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  const parts = Object.fromEntries(bjFull.formatToParts(d).map((p) => [p.type, p.value]))
  return `${parts.hour === '24' ? '00' : parts.hour}:${parts.minute}`
}

export function formatBjWeekday(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? '' : bjWeekday.format(d)
}

export function beijingYmd(isoOrDate: string | Date = new Date()): string {
  return bjYmd.format(typeof isoOrDate === 'string' ? new Date(isoOrDate) : isoOrDate)
}

export function beijingParts(iso: string): { y: number; m: number; d: number; hhmm: string } {
  const d = new Date(iso)
  const parts = Object.fromEntries(bjFull.formatToParts(d).map((p) => [p.type, p.value]))
  return {
    y: Number(parts.year),
    m: Number(parts.month),
    d: Number(parts.day),
    hhmm: `${parts.hour === '24' ? '00' : parts.hour}:${parts.minute}`
  }
}

export function formatPrize(item: Partial<CompetitionItem>): string {
  if (item.prizeText) {
    const t = item.prizeText.trim()
    if (!/^(?:¥|￥)?\s*0(?:\.0+)?$/.test(t)) {
      if (/^\d+$/.test(t)) return `¥${Number(t).toLocaleString('zh-CN')}`
      if (item.prizeCny && item.prizeCny >= 10000 && /^\d[\d,]*$/.test(t)) {
        return t.startsWith('¥') || t.includes('$') ? t : `¥${Number(t.replace(/,/g, '')).toLocaleString('zh-CN')}`
      }
      return t.length > 22 ? `${t.slice(0, 22)}…` : t
    }
  }
  if (item.prizeCny && item.prizeCny > 0) {
    return item.prizeCny >= 10000 ? `¥${(item.prizeCny / 10000).toFixed(item.prizeCny % 10000 === 0 ? 0 : 1)}万` : `¥${item.prizeCny.toLocaleString('zh-CN')}`
  }
  return '以官网为准'
}

export function formatCountdown(diffMs: number, compact = false): string {
  if (diffMs <= 0) return '已截止'
  const totalSec = Math.floor(diffMs / 1000)
  const days = Math.floor(totalSec / 86400)
  const hours = Math.floor((totalSec % 86400) / 3600)
  const mins = Math.floor((totalSec % 3600) / 60)
  if (compact) {
    if (days >= 1) return `剩 ${days} 天`
    if (hours >= 1) return `剩 ${hours}h ${mins}m`
    return `剩 ${mins} 分钟`
  }
  if (days >= 2) return `${days} 天 ${hours} 小时`
  if (days >= 1) return `${days} 天 ${hours} 时 ${mins} 分`
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(totalSec % 60).padStart(2, '0')}`
}

export function trackLabel(key: string): string {
  return TRACK_META[key]?.label || key
}

export function platformLabel(item: Partial<CompetitionItem>): string {
  if (item.platform) return item.platform
  return item.platformKey || '赛事官网'
}

export function sortByUrgency(items: CompetitionItem[], nowMs = Date.now()): CompetitionItem[] {
  return [...items].sort((a, b) => {
    const ua = urgencyRank(a, nowMs)
    const ub = urgencyRank(b, nowMs)
    if (ua.group !== ub.group) return ua.group - ub.group
    if (ua.rank !== ub.rank) return ua.rank - ub.rank
    if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1
    return (b.prizeCny || 0) - (a.prizeCny || 0)
  })
}

export function relatedCompetitions(item: CompetitionItem, all: CompetitionItem[], limit = 3): CompetitionItem[] {
  return all
    .filter((other) => other.slug !== item.slug && other.status !== 'ended')
    .map((other) => {
      let score = 0
      for (const t of other.tracks) if (item.tracks.includes(t)) score += 2
      if (other.platformKey === item.platformKey) score += 1
      if (other.kind === item.kind) score += 0.5
      if (other.region === item.region) score += 0.5
      return { other, score }
    })
    .filter((x) => x.score >= 2)
    .sort((a, b) => b.score - a.score || (a.other.endAt || '').localeCompare(b.other.endAt || ''))
    .slice(0, limit)
    .map((x) => x.other)
}

export function daysUntil(iso: string, nowMs: number): number {
  return (Date.parse(iso) - nowMs) / 86400000
}

export const TRACK_KEYS = Object.keys(TRACK_META)
