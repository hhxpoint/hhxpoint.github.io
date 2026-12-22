import * as cheerio from 'cheerio'
import { request } from '../lib/http.mjs'
import {
  cleanText,
  dedupeStrings,
  fromEnglishDate,
  hashString,
  isHackathon,
  normalizeUrl,
  parsePrize
} from '../lib/util.mjs'

const TOP_CONFERENCES = new Set(['NeurIPS', 'ICML', 'ICLR', 'CVPR', 'ICCV', 'ECCV', 'ACL', 'EMNLP', 'AAAI', 'IJCAI', 'KDD', 'SIGIR'])

export default {
  key: 'mlcontests',
  name: 'ML Contests 全球聚合索引',
  region: 'global',
  async fetch(ctx) {
    const now = Date.now()
    const html = await request('https://mlcontests.com/', { proxy: 'auto', timeout: 25000, retries: 3 })
    const $ = cheerio.load(html)
    const raw = $('#competitions').attr('data-competitions')
    if (!raw) throw new Error('mlcontests: #competitions data-competitions not found')
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) throw new Error('mlcontests: data-competitions is not array')

    const items = []
    for (const entry of parsed) {
      if (entry.platform === 'In-person') continue
      const title = cleanText(entry.name, 200)
      if (!title) continue
      const endAt = fromEnglishDate(entry.deadline, true)
      const regEnd = fromEnglishDate(entry['registration-deadline'], true)
      const startAt = fromEnglishDate(entry.launched, false)

      const relevantTimes = [endAt, regEnd].filter(Boolean).map((s) => Date.parse(s))
      if (!relevantTimes.length || Math.max(...relevantTimes) < now - 2 * 86400000) continue
      const effectiveEnd = endAt || (regEnd ? regEnd : undefined)
      if (endAt && regEnd && Date.parse(endAt) < now && Date.parse(regEnd) > now) {
        // registration still open though nominal deadline passed
      } else if (!effectiveEnd || Date.parse(effectiveEnd) < now - 2 * 86400000) {
        continue
      }

      const url = normalizeUrl(entry.url || (Array.isArray(entry['additional-urls']) ? entry['additional-urls'][0] : ''))
      if (!url || !/^https?:\/\//.test(url)) continue
      const tags = dedupeStrings(Array.isArray(entry.tags) ? entry.tags : [], 8)
      const tagsText = tags.join(' ')
      const kind = isHackathon(title, `${tagsText} ${entry.note || ''}`) ? 'hackathon' : 'competition'
      const prize = entry.prize ? parsePrize(String(entry.prize)) : {}
      const platform = cleanText(entry.platform || 'Independent', 60)
      const organizer = cleanText(entry.sponsor || platform, 120)
      const conference = entry.conference && TOP_CONFERENCES.has(entry.conference) ? entry.conference : null
      const milestones = []
      if (startAt) milestones.push({ type: 'start', label: '开赛', at: startAt })
      if (regEnd && regEnd !== effectiveEnd) milestones.push({ type: 'signup_deadline', label: '报名截止', at: regEnd })
      if (effectiveEnd) milestones.push({ type: 'end', label: '提交截止', at: effectiveEnd })

      items.push({
        externalId: hashString(url),
        sourceId: `mlcontests:${hashString(url)}`,
        title,
        summary: cleanText(entry.note || '', 360) || `${organizer} 发起的${kind === 'hackathon' ? '黑客松' : 'AI / 机器学习竞赛'}${platform !== organizer ? `（平台：${platform}）` : ''}。`,
        description: [
          cleanText(entry.note || '', 360) || `${organizer} 在 ${platform} 平台举办的机器学习和数据科学赛事，完整赛题、数据说明与规则请访问赛事官网查看。`,
          conference ? `该赛事为 ${conference}${entry['conference-year'] ? ` ${entry['conference-year']}` : ''} 会议相关竞赛（Competition Track）。` : ''
        ].filter(Boolean),
        organizer,
        platform,
        platformKey: platform.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'external',
        region: 'global',
        kind,
        url,
        tags,
        ...prize,
        startAt,
        signupDeadline: regEnd,
        endAt: effectiveEnd,
        dateOnly: true,
        timezoneLabel: '以赛事官网时区为准',
        milestones: milestones.filter((m) => m.at),
        tagsExtra: conference ? [conference] : [],
        featured: Boolean(conference),
        confidence: 'aggregator'
      })
    }

    return { items, rawCount: parsed.length }
  }
}
