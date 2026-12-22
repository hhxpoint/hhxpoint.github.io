import { request } from '../lib/http.mjs'
import {
  cleanText,
  htmlToParagraphs,
  normalizeUrl,
  parsePrize,
  toIso
} from '../lib/util.mjs'

export default {
  key: 'grandchallenge',
  name: 'Grand Challenge（医学与科学 AI）',
  region: 'global',
  async fetch(ctx) {
    const now = Date.now()
    const items = []
    let rawCount = 0

    for (let page = 1; page <= 3; page++) {
      const url = `https://grand-challenge.org/api/v1/challenges/?limit=50&offset=${(page - 1) * 50}&ordering=-end_date`
      const json = await request(url, { proxy: 'auto', parse: 'json', timeout: 25000, retries: 2 })
      const list = json?.results
      if (!Array.isArray(list)) throw new Error('Grand Challenge response missing results')
      rawCount += list.length
      if (!list.length) break

      for (const c of list) {
        if (c.public !== true) continue
        const endAt = toIso(c.end_date)
        const startAt = toIso(c.start_date)
        if (!endAt || Date.parse(endAt) < now - 2 * 86400000) continue
        if (startAt && Date.parse(endAt) - Date.parse(startAt) > 600 * 86400000) continue
        const title = cleanText(c.title, 180)
        if (!title) continue

        const rawUrl = c.url || ''
        const fullUrl = rawUrl.startsWith('http') ? rawUrl : `https://grand-challenge.org${rawUrl.startsWith('/') ? rawUrl : `/${rawUrl}`}`
        const url = normalizeUrl(fullUrl)
        const paragraphs = htmlToParagraphs(c.description || '', 6, 360)
        const summary = paragraphs[0]?.slice(0, 220) || `${title} 医学与科学智能挑战赛（Grand Challenge 平台）。`
        const incentives = cleanText(c.incentives || '', 240)
        const prize = incentives && /\$|€|EUR|USD|\d/.test(incentives) ? parsePrize(incentives) : {}

        items.push({
          externalId: String(c.slug || url),
          sourceId: `grandchallenge:${c.slug || url}`,
          title,
          summary,
          description: paragraphs,
          organizer: 'Grand Challenge',
          platform: 'Grand Challenge',
          platformKey: 'grand-challenge',
          region: 'global',
          kind: 'competition',
          url,
          ...prize,
          prizeDetail: incentives && !prize.prizeText ? incentives : undefined,
          startAt,
          endAt,
          milestones: [
            ...(startAt ? [{ type: 'start', label: '开赛', at: startAt }] : []),
            { type: 'end', label: '比赛结束', at: endAt }
          ],
          confidence: 'official_api'
        })
      }

      if (!json.next) break
    }

    return { items, rawCount }
  }
}
