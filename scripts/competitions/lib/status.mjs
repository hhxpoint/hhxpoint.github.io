export const STATUS_ORDER = { registration: 0, ongoing: 1, upcoming: 2, ended: 3 }

export function computeStatus(item, nowMs = Date.now()) {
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

export function nextDeadlineInfo(item, nowMs = Date.now()) {
  const candidates = []
  if (item.signupDeadline) {
    const t = Date.parse(item.signupDeadline)
    if (t > nowMs && (item.endAt ? nowMs <= Date.parse(item.endAt) : true))
      candidates.push({ kind: 'signup', label: '报名截止', at: item.signupDeadline, ts: t })
  }
  if (item.endAt) {
    const t = Date.parse(item.endAt)
    if (t > nowMs) candidates.push({ kind: 'end', label: '比赛结束', at: item.endAt, ts: t })
  }
  if (!candidates.length) return null
  candidates.sort((a, b) => a.ts - b.ts)
  return candidates[0]
}

export function urgencyScore(item, nowMs = Date.now()) {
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
