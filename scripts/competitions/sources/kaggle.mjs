import { request } from '../lib/http.mjs'
import { cleanText, parsePrize, toIso } from '../lib/util.mjs'

export default {
  key: 'kaggle',
  name: 'Kaggle（官方 API）',
  region: 'global',
  async fetch(ctx) {
    const user = process.env.KAGGLE_USERNAME
    const key = process.env.KAGGLE_KEY
    if (!user || !key) {
      const err = new Error('未配置 KAGGLE_USERNAME / KAGGLE_KEY（可选增强；Kaggle 赛事已由 ML Contests 聚合层收录）')
      err.skipped = true
      throw err
    }
    const auth = Buffer.from(`${user}:${key}`).toString('base64')
    const data = await request('https://www.kaggle.com/api/v1/competitions/list?group=general&sortBy=deadline', {
      proxy: 'auto',
      parse: 'json',
      timeout: 25000,
      headers: { Authorization: `Basic ${auth}` }
    })
    const list = Array.isArray(data) ? data : data?.competitions
    if (!Array.isArray(list)) throw new Error('Kaggle API response is not a list')

    const items = []
    for (const c of list) {
      const ref = c.ref || c.url || c.id
      const slug = String(ref || '').split('/').filter(Boolean).pop() || String(c.id || '')
      if (!slug) continue
      const endAt = toIso(c.deadline || c.deadlineTime)
      if (endAt && Date.parse(endAt) < Date.now()) continue
      const title = cleanText(c.title || slug, 180)
      const reward = c.reward || c.rewardDescription
      const prize = reward ? parsePrize(typeof reward === 'number' ? String(reward) : String(reward), 'USD') : {}
      items.push({
        externalId: slug,
        sourceId: `kaggle:${slug}`,
        title,
        summary: cleanText(c.description || '', 300) || `${title} — Kaggle 官方竞赛。`,
        description: c.description ? [cleanText(c.description, 1500)] : [],
        organizer: cleanText(c.organizerName || c.organizationName || 'Kaggle', 120),
        platform: 'Kaggle',
        platformKey: 'kaggle',
        region: 'global',
        kind: /hackathon|playground/i.test(c.category || '') && /hackathon/i.test(c.category || '') ? 'hackathon' : 'competition',
        url: `https://www.kaggle.com/competitions/${slug}`,
        tags: c.category ? [cleanText(c.category, 40)] : [],
        ...prize,
        participants: Number(c.userCount || c.user_count) || undefined,
        teamsCount: Number(c.teamCount || c.team_count) || undefined,
        endAt,
        milestones: endAt ? [{ type: 'end', label: '提交截止', at: endAt }] : [],
        confidence: 'official_api'
      })
    }
    return { items, rawCount: list.length }
  }
}
