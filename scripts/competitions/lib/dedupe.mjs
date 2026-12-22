import { normalizeUrl } from './util.mjs'

const CONF_RANK = { curated: 5, official_api: 4, official_html: 3, aggregator: 1 }

function normTitle(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[\uFF01-\uFF5E]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
    .replace(/[\s\-—–_:：,，.。()（）【】\[\]"“”'‘’|·!！?？、&+]+/g, '')
}

function looseTitle(title) {
  return normTitle(title)
    .replace(/20\d{2}年?/g, '')
    .replace(/第[一二三四五六七八九十百\d]+届/g, '')
}

function bigrams(s) {
  const set = new Set()
  for (let i = 0; i < s.length - 1; i++) set.add(s.slice(i, i + 2))
  return set
}

function jaccard(a, b) {
  if (!a.size || !b.size) return 0
  let inter = 0
  for (const x of a) if (b.has(x)) inter++
  return inter / (a.size + b.size - inter)
}

function sameEvent(a, b) {
  const ua = normalizeUrl(a.url)
  const ub = normalizeUrl(b.url)
  if (ua && ua === ub) return true
  if ((a.sourceIds || []).some((id) => (b.sourceIds || []).includes(id))) return true

  const ta = looseTitle(a.title)
  const tb = looseTitle(b.title)
  if (ta.length < 8 || tb.length < 8) return false

  const closeDate = () => {
    const da = a.endAt ? Date.parse(a.endAt) : NaN
    const db = b.endAt ? Date.parse(b.endAt) : NaN
    if (Number.isNaN(da) || Number.isNaN(db)) return true
    return Math.abs(da - db) <= 4 * 86400000
  }

  if (ta === tb) return closeDate()
  const ratio = Math.min(ta.length, tb.length) / Math.max(ta.length, tb.length)
  if (ratio >= 0.86 && (ta.includes(tb) || tb.includes(ta))) return closeDate()
  if (ratio >= 0.7 && jaccard(bigrams(ta), bigrams(tb)) >= 0.88) return closeDate()
  return false
}

function mergeTwo(a, b) {
  const scoreA = CONF_RANK[a.confidence] || 1
  const scoreB = CONF_RANK[b.confidence] || 1
  const primary = scoreA >= scoreB ? a : b
  const other = primary === a ? b : a

  const sources = [...(primary.sources || []), ...(other.sources || [])]
  const seenSrc = new Set()
  const uniqSources = []
  for (const s of sources) {
    const k = normalizeUrl(s.url) || s.name
    if (seenSrc.has(k)) continue
    seenSrc.add(k)
    uniqSources.push(s)
  }

  const seenMs = new Set()
  const milestones = []
  for (const m of [...(primary.milestones || []), ...(other.milestones || [])].sort(
    (x, y) => Date.parse(x.at) - Date.parse(y.at)
  )) {
    const k = `${m.label}|${m.at}`
    if (seenMs.has(k)) continue
    seenMs.add(k)
    milestones.push(m)
  }

  const tags = [...new Set([...(primary.tags || []), ...(other.tags || [])])].slice(0, 8)
  const tracks = [...new Set([...(primary.tracks || []), ...(other.tracks || [])])].slice(0, 4)

  return {
    ...other,
    ...primary,
    summary: primary.summary || other.summary,
    description: (primary.description?.length ? primary.description : other.description) || [],
    prizeText: primary.prizeText || other.prizeText,
    prizeAmount: primary.prizeAmount ?? other.prizeAmount,
    prizeCurrency: primary.prizeCurrency || other.prizeCurrency,
    prizeCny: primary.prizeCny ?? other.prizeCny,
    prizeDetail: primary.prizeDetail || other.prizeDetail,
    teamSize: primary.teamSize || other.teamSize,
    participants: Math.max(primary.participants || 0, other.participants || 0) || undefined,
    teamsCount: Math.max(primary.teamsCount || 0, other.teamsCount || 0) || undefined,
    startAt: primary.startAt || other.startAt,
    signupStartAt: primary.signupStartAt || other.signupStartAt,
    signupDeadline: primary.signupDeadline || other.signupDeadline,
    endAt: primary.endAt || other.endAt,
    dateOnly: primary.endAt ? Boolean(primary.dateOnly) : Boolean(other.dateOnly),
    timezoneLabel: primary.timezoneLabel || other.timezoneLabel,
    tracks,
    tags,
    milestones: milestones.slice(0, 8),
    sourceIds: [...new Set([...(primary.sourceIds || []), ...(other.sourceIds || [])])],
    sources: uniqSources.slice(0, 6),
    featured: Boolean(primary.featured || other.featured),
    firstSeenAt:
      primary.firstSeenAt && other.firstSeenAt
        ? primary.firstSeenAt < other.firstSeenAt
          ? primary.firstSeenAt
          : other.firstSeenAt
        : primary.firstSeenAt || other.firstSeenAt
  }
}

export function dedupeItems(items) {
  const groups = []
  for (const item of items) {
    let found = null
    for (const group of groups) {
      if (group.some((g) => sameEvent(g, item))) {
        found = group
        break
      }
    }
    if (found) found.push(item)
    else groups.push([item])
  }
  return groups.map((group) => group.reduce((acc, cur) => mergeTwo(acc, cur)))
}
