export type CompetitionStatus = 'registration' | 'ongoing' | 'upcoming' | 'ended'
export type CompetitionKind = 'competition' | 'hackathon'

export interface CompetitionMilestone {
  type: string
  label: string
  at: string
}

export interface CompetitionSource {
  name: string
  url: string
  confidence: string
}

export interface CompetitionItem {
  slug: string
  title: string
  summary: string
  description: string[]
  organizer: string
  platform: string
  platformKey: string
  region: 'cn' | 'global'
  kind: CompetitionKind
  url: string
  signupUrl?: string
  tracks: string[]
  tags: string[]
  prizeText?: string
  prizeAmount?: number
  prizeCurrency?: string
  prizeCny?: number
  prizeDetail?: string
  teamSize?: string
  eligibility?: string
  metrics?: string
  participants?: number
  teamsCount?: number
  startAt?: string
  signupStartAt?: string
  signupDeadline?: string
  signupOpenFlag?: boolean
  endAt?: string
  dateOnly?: boolean
  timezoneLabel?: string
  milestones: CompetitionMilestone[]
  sourceIds: string[]
  sources: CompetitionSource[]
  confidence: string
  featured?: boolean
  allowLongTerm?: boolean
  firstSeenAt: string
  lastSeenAt: string
  status: CompetitionStatus
}

export interface CompetitionSourceMeta {
  key: string
  name: string
  status: 'ok' | 'failed' | 'skipped' | 'fallback'
  ok: boolean
  count: number
  rawCount: number
  durationMs: number
  fetchedAt: string
  error?: string
}

export interface CompetitionsData {
  updatedAt: string
  counts: {
    total: number
    active: number
    ended: number
    byKind: { competition: number; hackathon: number }
  }
  sources: CompetitionSourceMeta[]
  items: CompetitionItem[]
}

export type CompetitionView = 'cards' | 'table' | 'calendar' | 'gantt'
