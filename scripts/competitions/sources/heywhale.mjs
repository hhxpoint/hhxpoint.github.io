import { request } from '../lib/http.mjs'
import {
  cleanText,
  dedupeStrings,
  isContestLike,
  isExcludedActivity,
  isHackathon,
  parsePrize,
  toIso
} from '../lib/util.mjs'

const EXCLUDED_DETAIL = new Set([
  'TRAINING_CAMP',
  'WORKSHOP',
  'LIVE',
  'EXERCISE',
  'OTHER',
  'SCHEME'
])

export default {
  key: 'heywhale',
  name: '和鲸社区 Heywhale',
  region: 'cn',
  async fetch(ctx) {
    const now = Date.now()
    const items = []
    let rawCount = 0

    for (let page = 1; page <= 4; page++) {
      const json = await request(
        `https://www.heywhale.com/v2/api/competitionsCommunity?CompetitionType=1&page=${page}&perPage=50`,
        { parse: 'json' }
      )
      const list = json?.data
      if (!Array.isArray(list)) throw new Error('Heywhale response missing data array')
      rawCount += list.length
      if (!list.length) break

      for (const c of list) {
        if (EXCLUDED_DETAIL.has(c.DetailType)) continue
        const title = cleanText(c.Name, 200)
        if (!title || isExcludedActivity(title)) continue
        if (!c.DetailType && !isContestLike(title, c.ShortDescription || '')) continue

        const startAt = toIso(c.StartDate)
        const regEnd = toIso(c.RegisterEndDate)
        let endAt = toIso(c.EndDate)
        const stageDates = (c.Stages || [])
          .flatMap((s) => [s?.EndDate, s?.StartDate])
          .map(toIso)
          .filter(Boolean)
        const lastStage = stageDates.length ? stageDates.sort().at(-1) : undefined
        if (endAt && (Date.parse(endAt) - (startAt ? Date.parse(startAt) : now) > 480 * 86400000)) {
          if (lastStage && Date.parse(lastStage) > now - 2 * 86400000 && Date.parse(lastStage) < Date.parse(endAt))
            endAt = lastStage
          else continue
        }
        const endMs = endAt ? Date.parse(endAt) : NaN
        const regMs = regEnd ? Date.parse(regEnd) : NaN
        const activeWindow = (Number.isFinite(endMs) && endMs > now - 2 * 86400000) ||
          (Number.isFinite(regMs) && regMs > now - 2 * 86400000)
        if (!activeWindow) continue

        const short = cleanText(c.ShortDescription || '', 400)
        const tags = dedupeStrings(
          [...(c.Fields || []).map((f) => f?.Name), ...(c.Tags || []).map((t) => t?.Name)],
          8
        )
        const kind = isHackathon(title, short) ? 'hackathon' : 'competition'
        const prize = c.Award ? parsePrize(String(c.Award), 'CNY') : {}
        const milestones = []
        if (startAt) milestones.push({ type: 'start', label: '比赛开始', at: startAt })
        if (regEnd) milestones.push({ type: 'signup_deadline', label: '报名截止', at: regEnd })
        for (const s of (c.Stages || []).slice(0, 5)) {
          const at = toIso(s?.EndDate) || toIso(s?.StartDate)
          if (at && at !== regEnd && at !== endAt)
            milestones.push({ type: 'phase', label: cleanText(s.Name || '阶段节点', 60), at })
        }
        if (endAt) milestones.push({ type: 'end', label: '比赛结束', at: endAt })

        const sponsor = typeof c.Sponsor === 'string' ? c.Sponsor : Array.isArray(c.Sponsor) ? c.Sponsor.map((x) => (typeof x === 'string' ? x : x?.Name)).filter(Boolean).join(' / ') : ''

        items.push({
          externalId: String(c._id),
          sourceId: `heywhale:${c._id}`,
          title,
          summary: short || `${kind === 'hackathon' ? '黑客松赛事' : '算法竞赛'}，由和鲸社区承办。`,
          description: short ? [short] : [],
          organizer: cleanText(sponsor, 120) || '和鲸社区',
          platform: '和鲸 Heywhale',
          platformKey: 'heywhale',
          region: 'cn',
          kind,
          url: `https://www.heywhale.com/home/competition/${c._id}`,
          tracksHint: tags,
          tags: tags.slice(0, 6),
          ...prize,
          participants: Number(c.UsersNumber) || undefined,
          teamsCount: Number(c.TeamsNumber) || undefined,
          startAt,
          signupStartAt: startAt,
          signupDeadline: regEnd,
          endAt,
          milestones: milestones.filter((m) => m.at),
          confidence: 'official_api'
        })
      }
      if (rawCount >= (json.totalNum || 0)) break
    }
    return { items, rawCount }
  }
}
