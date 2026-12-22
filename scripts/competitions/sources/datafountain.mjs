import { mapLimit, request } from '../lib/http.mjs'
import {
  cleanText,
  isContestLike,
  isExcludedActivity,
  isHackathon,
  parsePrize,
  toIso
} from '../lib/util.mjs'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

export default {
  key: 'datafountain',
  name: 'DataFountain（CCF BDCI 等）',
  region: 'cn',
  async fetch(ctx) {
    const now = Date.now()
    const items = []
    let rawCount = 0
    const maxPages = Number(process.env.DF_MAX_PAGES || 8)
    const pages = await mapLimit(
      Array.from({ length: maxPages }, (_, i) => i + 1),
      3,
      async (page) => {
        const json = await request(`https://www.datafountain.cn/api/competitions?page=${page}`, {
          parse: 'json',
          retries: 3,
          timeout: 15000
        })
        await sleep(200)
        return json?.cmpt?.competitions
      }
    )

    for (const pageList of pages) {
      const list = Array.isArray(pageList) ? pageList : []
      rawCount += list.length
      if (list.length === 0) continue

      for (const c of list) {
        const endIso = toIso(c.endTime)
        const endMs = endIso ? Date.parse(endIso) : NaN
        const endYear = endMs ? new Date(endMs).getFullYear() : 0
        if (!endMs || endMs < now - 2 * 86400000 || endYear >= 2080 || endMs > now + 450 * 86400000)
          continue
        const title = cleanText(c.title, 180)
        const summary = cleanText(c.subTitle || c.race?.description || '', 600)
        if (!title || isExcludedActivity(title, summary)) continue
        if (!isContestLike(title, summary) && !c.race) continue

        const orgs = Array.isArray(c.organizers) ? c.organizers : []
        const mainOrg =
          orgs.find((o) => o.role === 1)?.name || orgs[0]?.name || c.race?.title || 'DataFountain'
        const prize = parsePrize(c.reward ? String(c.reward) : '', 'CNY')
        if (!prize.prizeText || Number(c.reward) <= 0) delete prize.prizeText

        items.push({
          externalId: String(c.id),
          sourceId: `datafountain:${c.id}`,
          title,
          titleEn: cleanText(c.titleEn || '', 200) || undefined,
          summary: summary || `${c.race?.title ? `隶属于「${cleanText(c.race.title, 80)}」。` : ''}${cleanText(c.typeLabel || '数据科学竞赛', 60)}。`,
          description: summary ? [summary] : [],
          organizer: cleanText(mainOrg, 120),
          platform: 'DataFountain',
          platformKey: 'datafountain',
          region: 'cn',
          kind: isHackathon(title, summary) ? 'hackathon' : 'competition',
          url: `https://www.datafountain.cn/competitions/${c.id}`,
          tracksHint: [c.typeLabel, ...(c.tags || []).map((t) => t?.nameCn)].filter(Boolean),
          tags: (c.tags || []).map((t) => t?.nameCn).filter(Boolean),
          ...prize,
          prizeDetail: c.race?.reward && Number(c.race.reward) > 0 ? `系列赛总奖池 ¥${Number(c.race.reward).toLocaleString('zh-CN')}` : undefined,
          teamSize: c.maxTeamSize ? `最多 ${c.maxTeamSize} 人/队` : undefined,
          participants: Number(c.users) || undefined,
          teamsCount: Number(c.teams) || undefined,
          startAt: toIso(c.startTime),
          signupStartAt: toIso(c.startTime),
          endAt: endIso,
          signupOpenFlag: c.isOpenSignup === 1 && endMs > now ? true : undefined,
          milestones: [
            { type: 'start', label: '比赛开始', at: toIso(c.startTime) },
            { type: 'end', label: c.race ? '比赛结束' : '提交截止', at: endIso }
          ].filter((m) => m.at),
          confidence: 'official_api'
        })
      }
    }
    return { items, rawCount }
  }
}
