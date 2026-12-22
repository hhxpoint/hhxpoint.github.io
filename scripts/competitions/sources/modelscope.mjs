import { request } from '../lib/http.mjs'
import {
  cleanText,
  dedupeStrings,
  extractMsContentText,
  fromUnixSec,
  inferTracks,
  isContestLike,
  isExcludedActivity,
  isHackathon,
  parsePrize
} from '../lib/util.mjs'

const KEEP_CATEGORIES = new Set([
  'algorithm',
  'llm',
  'hackathon',
  'application',
  'aigc-generation',
  'lora-train'
])
const LOOSE_CATEGORIES = new Set(['algorithm', 'llm', 'hackathon'])

export default {
  key: 'modelscope',
  name: 'ModelScope 魔搭社区',
  region: 'cn',
  async fetch(ctx) {
    const now = Date.now()
    const items = []
    let rawCount = 0
    const pageSize = 200

    for (let page = 1; page <= 3; page++) {
      const json = await request(
        `https://modelscope.cn/api/v1/competitions?PageSize=${pageSize}&PageNumber=${page}`,
        { parse: 'json' }
      )
      const races = json?.Data?.Races
      if (!Array.isArray(races)) throw new Error('ModelScope response missing Data.Races')
      rawCount += races.length
      for (const r of races) {
        if (r.PublishStatus !== 1) continue
        if (!KEEP_CATEGORIES.has(r.Category)) continue
        const title = cleanText(r.Title, 180).replace(/(?:正式开启|正式启动)[！!]?$/g, '')
        if (!title || isExcludedActivity(title)) continue
        if (!LOOSE_CATEGORIES.has(r.Category) && !isContestLike(title, r.Brief || '')) continue

        const regEnd = fromUnixSec(r.RegistrationDeadline)
        const startAt = fromUnixSec(r.SignUpStart) || fromUnixSec(r.PublishTime)
        const paragraphs = extractMsContentText(r.Content, 7)
        const brief = cleanText(r.Brief || '', 500)
        const fullText = `${brief} ${paragraphs.join(' ')}`
        const monthRange = fullText.match(/(\d{4})\s*年\s*\d{1,2}\s*月\s*(?:至|到|—|-)\s*(\d{4})\s*年\s*(\d{1,2})\s*月/)
        let contentEnd
        if (monthRange) {
          const [, y, mo] = monthRange
          contentEnd = new Date(Date.UTC(Number(y), Number(mo), 0, 15, 59, 59)).toISOString()
        }
        const endAt = fromUnixSec(r.EndTime) || contentEnd || regEnd
        const latestRelevant = Math.max(
          ...(endAt ? [Date.parse(endAt)] : []),
          ...(regEnd ? [Date.parse(regEnd)] : [])
        )
        if (!Number.isFinite(latestRelevant) || latestRelevant < now - 2 * 86400000) continue
        if (endAt && Date.parse(endAt) - (startAt ? Date.parse(startAt) : now) > 500 * 86400000) continue

        const summary = brief || paragraphs[0]?.slice(0, 200) || ''
        const categoryLabel = r.CategoryCn || ''
        const tags = dedupeStrings(
          [r.TaskType, r.Category === 'hackathon' ? '黑客松' : '', categoryLabel].filter(Boolean),
          6
        )
        const tracks = inferTracks(`${title} ${summary}`, tags)
        const orgNames = Array.isArray(r.OrganizerInfo)
          ? r.OrganizerInfo.map((o) => o?.Name).filter(Boolean)
          : []
        const kind = isHackathon(title, summary, r.Category) ? 'hackathon' : 'competition'

        const prize =
          Number(r.Bonus) > 0
            ? parsePrize(String(r.Bonus), 'CNY')
            : r.BonusDesc
              ? /元|万|¥|￥|\$|美元|美金|CNY|RMB|USD/i.test(String(r.BonusDesc))
                ? parsePrize(String(r.BonusDesc), 'CNY')
                : { prizeText: cleanText(r.BonusDesc, 80) }
              : {}
        if (r.BonusDesc && Number(r.Bonus) > 0) prize.prizeDetail = cleanText(r.BonusDesc, 200)

        items.push({
          externalId: String(r.Id),
          sourceId: `modelscope:${r.Id}`,
          title,
          summary: summary || `${orgNames[0] ? `${orgNames[0]} 主办的` : ''}${kind === 'hackathon' ? 'AI 黑客松活动' : 'AI 竞赛'}。`,
          description: paragraphs,
          organizer: orgNames.join(' / ') || 'ModelScope 魔搭社区',
          platform: 'ModelScope 魔搭',
          platformKey: 'modelscope',
          region: 'cn',
          kind,
          url: `https://modelscope.cn/events/${r.Id}`,
          signupUrl: r.SignUpUrl || undefined,
          tracks,
          tags,
          ...prize,
          teamSize: Number(r.MemberLimit) > 1 ? `最多 ${r.MemberLimit} 人/队` : Number(r.MemberLimit) === 1 ? '单人参赛' : undefined,
          participants: Number(r.PlayerNum) || undefined,
          startAt,
          signupStartAt: fromUnixSec(r.SignUpStart),
          signupDeadline: regEnd,
          endAt,
          milestones: [
            { type: 'start', label: '报名/开赛', at: fromUnixSec(r.SignUpStart) || startAt },
            ...(regEnd && regEnd !== endAt ? [{ type: 'signup_deadline', label: '报名截止', at: regEnd }] : []),
            ...(endAt ? [{ type: 'end', label: fromUnixSec(r.EndTime) ? '比赛结束' : '赛程/提交截止', at: endAt }] : [])
          ].filter((m) => m.at),
          confidence: 'official_api'
        })
      }
      if (races.length < pageSize || rawCount >= (json.Data.TotalCount || 0)) break
    }
    return { items, rawCount }
  }
}
