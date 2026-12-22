import { request } from '../lib/http.mjs'
import {
  cleanText,
  dedupeStrings,
  fromBeijingDateTime,
  isHackathon,
  parsePrize
} from '../lib/util.mjs'

export default {
  key: 'tianchi',
  name: '阿里云天池大赛',
  region: 'cn',
  async fetch(ctx) {
    const itemsById = new Map()
    let rawCount = 0

    for (const visualTab of [1, 3, 2]) {
      for (let page = 1; page <= 6; page++) {
        const json = await request(
          `https://tianchi.aliyun.com/v3/proxy/competition/api/race/page?visualTab=${visualTab}&raceName=&pageNum=${page}&isActive=1`,
          { parse: 'json', retries: 3 }
        )
        const list = json?.data?.list
        if (!Array.isArray(list)) throw new Error('Tianchi response missing data.list')
        rawCount += list.length
        for (const r of list) {
          if (!r?.raceId || itemsById.has(String(r.raceId))) continue
          const title = cleanText(r.name, 200)
          const intro = cleanText(r.introduction || '', 3000)
          const summary = intro ? intro.slice(0, 220) : ''
          const startAt = fromBeijingDateTime(r.signupStartTime || r.raceStartTime)
          const signupStart = fromBeijingDateTime(r.signupStartTime)
          const regEnd = fromBeijingDateTime(r.signupEndTime)
          const endAt = fromBeijingDateTime(r.raceEndTime)
          const currency = r.currency === 1 ? 'USD' : 'CNY'
          const prize = Number(r.bonus) > 0 ? parsePrize(String(r.bonus), currency) : {}
          const tags = dedupeStrings(
            (r.tagsList || []).map((t) => (typeof t === 'string' ? t : t?.name || t?.tagName)),
            6
          )
          const milestones = []
          if (signupStart || startAt) milestones.push({ type: 'start', label: '报名/开赛', at: signupStart || startAt })
          if (regEnd) milestones.push({ type: 'signup_deadline', label: '报名截止', at: regEnd })
          for (const tr of (r.trackList || []).slice(0, 4)) {
            const up = fromBeijingDateTime(tr.uploadResultEndTime)
            const re = fromBeijingDateTime(tr.raceEndTime)
            if (up) milestones.push({ type: 'phase', label: `${cleanText(tr.name || '赛道', 30)}提交`, at: up })
            if (re && re !== endAt) milestones.push({ type: 'phase', label: `${cleanText(tr.name || '赛道', 30)}结束`, at: re })
          }
          if (endAt) milestones.push({ type: 'end', label: '比赛结束', at: endAt })

          itemsById.set(String(r.raceId), {
            externalId: String(r.raceId),
            sourceId: `tianchi:${r.raceId}`,
            title,
            summary: summary || `${title}（阿里云天池大赛）。`,
            description: intro ? [intro] : [],
            organizer: '阿里云天池',
            platform: '天池大赛',
            platformKey: 'tianchi',
            region: 'cn',
            kind: isHackathon(title, summary) ? 'hackathon' : 'competition',
            url: `https://tianchi.aliyun.com/competition/entrance/${r.raceId}`,
            tracksHint: tags,
            tags,
            ...prize,
            participants: undefined,
            teamsCount: Number(r.teamCount) || undefined,
            startAt,
            signupStartAt: signupStart || startAt,
            signupDeadline: regEnd,
            endAt,
            milestones: milestones.filter((m) => m.at),
            confidence: 'official_api'
          })
        }
        if (json.data.isLastPage || list.length === 0) break
      }
    }

    return { items: [...itemsById.values()], rawCount }
  }
}
