import {
  cleanText,
  cleanContestTitle,
  isZeroPrizeText,
  dedupeStrings,
  inferTracks,
  isExcludedActivity,
  normalizeUrl
} from './util.mjs'
import { computeStatus } from './status.mjs'

export function normalizeItem(raw, nowIso) {
  const title = cleanContestTitle(raw.title)
  const summary = cleanText(raw.summary || '', 600)
  const description = Array.isArray(raw.description)
    ? raw.description.map((p) => cleanText(p, 800)).filter((p) => p.length >= 8).slice(0, 8)
    : []
  const tags = dedupeStrings([...(raw.tags || []), ...(raw.tagsExtra || [])], 8)
  const tracks = raw.tracks?.length
    ? raw.tracks
    : inferTracks(`${title} ${summary}`, [...tags, ...(raw.tracksHint || [])])

  const milestones = []
  const seenMilestone = new Set()
  for (const m of raw.milestones || []) {
    if (!m?.at || Number.isNaN(Date.parse(m.at))) continue
    const key = `${m.label}|${m.at}`
    if (seenMilestone.has(key)) continue
    seenMilestone.add(key)
    milestones.push({
      type: m.type || 'phase',
      label: cleanText(m.label || '节点', 60),
      at: new Date(m.at).toISOString()
    })
  }
  milestones.sort((a, b) => Date.parse(a.at) - Date.parse(b.at))

  const item = {
    slug: '',
    title,
    summary: summary || `${title}（由 ${raw.organizer || raw.platform} 主办）。`,
    description: description.length ? description : summary ? [summary] : [],
    organizer: cleanText(raw.organizer || raw.platform, 120),
    platform: cleanText(raw.platform || '赛事官网', 60),
    platformKey: String(raw.platformKey || 'external').toLowerCase().replace(/[^a-z0-9-]+/g, '-'),
    region: raw.region === 'cn' ? 'cn' : 'global',
    kind: raw.kind === 'hackathon' ? 'hackathon' : 'competition',
    url: normalizeUrl(raw.url),
    signupUrl: raw.signupUrl && /^https?:\/\//.test(raw.signupUrl) ? raw.signupUrl : undefined,
    tracks,
    tags,
    prizeText: raw.prizeText && !isZeroPrizeText(raw.prizeText) ? cleanText(raw.prizeText, 80) : undefined,
    prizeAmount: typeof raw.prizeAmount === 'number' ? raw.prizeAmount : undefined,
    prizeCurrency: raw.currency || raw.prizeCurrency || undefined,
    prizeCny: typeof raw.prizeCny === 'number' ? raw.prizeCny : undefined,
    prizeDetail: raw.prizeDetail ? cleanText(raw.prizeDetail, 200) : undefined,
    teamSize: raw.teamSize ? cleanText(raw.teamSize, 40) : undefined,
    eligibility: raw.eligibility ? cleanText(raw.eligibility, 120) : undefined,
    metrics: raw.metrics ? cleanText(raw.metrics, 120) : undefined,
    participants: raw.participants || undefined,
    teamsCount: raw.teamsCount || undefined,
    startAt: raw.startAt || undefined,
    signupStartAt: raw.signupStartAt || undefined,
    signupDeadline: raw.signupDeadline || undefined,
    signupOpenFlag: raw.signupOpenFlag === true ? true : undefined,
    endAt: raw.endAt || undefined,
    dateOnly: Boolean(raw.dateOnly),
    timezoneLabel: raw.timezoneLabel || (raw.region === 'cn' ? '北京时间' : undefined),
    milestones: milestones.slice(0, 8),
    sourceIds: dedupeStrings([raw.sourceId, ...(raw.sourceIds || [])], 20),
    sources: raw.sources || [
      {
        name: cleanText(raw.platform || '来源平台', 60),
        url: normalizeUrl(raw.url),
        confidence: raw.confidence || 'aggregator'
      }
    ],
    confidence: raw.confidence || 'aggregator',
    featured: Boolean(raw.featured),
    firstSeenAt: raw.firstSeenAt || nowIso,
    lastSeenAt: nowIso
  }

  return item
}

export function isValidCompetition(item, nowMs = Date.now()) {
  if (!item.title || item.title.length < 3) return false
  if (!item.url || !/^https?:\/\//.test(item.url)) return false
  if (isExcludedActivity(item.title)) return false
  if (item.endAt && Date.parse(item.endAt) > nowMs + 1100 * 86400000 && !item.allowLongTerm) return false
  const endOk = item.endAt && Date.parse(item.endAt) >= nowMs - 45 * 86400000
  const regOk = item.signupDeadline && Date.parse(item.signupDeadline) >= nowMs - 2 * 86400000
  if (!endOk && !regOk) return false
  return computeStatus(item, nowMs) !== 'invalid'
}
