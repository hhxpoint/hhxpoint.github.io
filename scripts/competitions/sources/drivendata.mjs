import * as cheerio from 'cheerio'
import { request } from '../lib/http.mjs'
import {
  cleanText,
  fromYmdCompact,
  hashString,
  normalizeUrl,
  parsePrize
} from '../lib/util.mjs'

export default {
  key: 'drivendata',
  name: 'DrivenData',
  region: 'global',
  async fetch(ctx) {
    const now = Date.now()
    const html = await request('https://www.drivendata.org/competitions/', {
      proxy: 'auto',
      timeout: 25000,
      retries: 3
    })
    const $ = cheerio.load(html)
    const cards = $('[data-deadline]')
    if (!cards.length) throw new Error('DrivenData: no [data-deadline] cards found')

    const items = []
    cards.each((_, el) => {
      const $el = $(el)
      if ($el.attr('data-status_active') !== '1') return
      const cls = $el.attr('class') || ''
      if (/practice/i.test(cls)) return
      const text = $el.text().replace(/\s+/g, ' ').trim()
      if (/this is a practice competition|practice competition/i.test(text.slice(0, 260))) return

      const rawDeadline = $el.attr('data-deadline') || ''
      const decodedNum = Math.abs(Number(rawDeadline)) - 100000000
      let endAt = fromYmdCompact(String(Math.round(decodedNum)), true)
      const untilMatch = text.match(/Until\s+([A-Z][a-z]{2,8}\s+\d{1,2},\s*\d{4})/i)
      if (untilMatch) {
        const d = new Date(`${untilMatch[1]} 23:59:59 UTC`)
        if (!Number.isNaN(d.getTime())) endAt = d.toISOString()
      }
      const startAt = fromYmdCompact($el.attr('data-start_date'), false)
      if (!endAt || Date.parse(endAt) < now - 2 * 86400000) return
      if (startAt) {
        const span = Date.parse(endAt) - Date.parse(startAt)
        if (span > 480 * 86400000 || now - Date.parse(startAt) > 540 * 86400000) return
      }

      const linkEl = $el.find('h3.panel-competition-title a[href], h3 a[href]').first()
      const href = linkEl.attr('href') || $el.find('a.image[href]').first().attr('href') || ''
      const url = normalizeUrl(href.startsWith('/') ? `https://www.drivendata.org${href}` : href)
      const title = cleanText(linkEl.text() || $el.find('a[title]').first().attr('title') || '', 180)
      if (!title || !url) return

      const hostAlt = $el.find('.panel-logo img[alt]').first().attr('alt') || ''
      const organizer = cleanText(hostAlt.replace(/^Hosted by\s+/i, ''), 120) || 'DrivenData'
      const purse = Number($el.attr('data-total_prize_purse') || 0)
      const prize = purse > 0 ? parsePrize(String(purse), 'USD') : {}
      if (purse > 0) prize.prizeText = `$${purse.toLocaleString('en-US')}`

      const paragraphs = []
      const descMatch = text.match(/Competition\s+.*?\s+(.*)\s+\$[\d,]+\s+in prizes/)
      if (descMatch?.[1]) paragraphs.push(cleanText(descMatch[1], 420))
      paragraphs.push(`DrivenData 平台发布的 ${organizer} 主题数据科学竞赛，旨在用机器学习解决真实社会问题。`)

      items.push({
        externalId: hashString(url),
        sourceId: `drivendata:${hashString(url)}`,
        title,
        summary: paragraphs[0]?.slice(0, 200) || `${organizer} 发起的机器学习竞赛。`,
        description: paragraphs.slice(0, 4),
        organizer,
        platform: url.includes('drivendata.org') ? 'DrivenData' : `DrivenData 合作赛`,
        platformKey: 'drivendata',
        region: 'global',
        kind: 'competition',
        url,
        ...prize,
        participants: Number($el.attr('data-joined')) || undefined,
        startAt,
        endAt,
        dateOnly: true,
        timezoneLabel: 'UTC / 美东时间（以官网为准）',
        milestones: [
          ...(startAt ? [{ type: 'start', label: '开赛', at: startAt }] : []),
          { type: 'end', label: '提交截止', at: endAt }
        ],
        confidence: 'official_html'
      })
    })

    return { items, rawCount: cards.length }
  }
}
