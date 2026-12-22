import * as cheerio from 'cheerio'
import { mapLimit, request } from '../lib/http.mjs'
import {
  cleanText,
  dedupeStrings,
  htmlToParagraphs,
  isHackathon,
  normalizeUrl,
  parsePrize,
  toIso
} from '../lib/util.mjs'

function extractRounds(html) {
  const $ = cheerio.load(html)
  let rounds = null
  $('div[data-react-props]').each((_, el) => {
    if (rounds) return
    const raw = $(el).attr('data-react-props') || ''
    if (!raw.includes('"startDttm"')) return
    try {
      const parsed = JSON.parse(raw)
      const r = parsed?.props?.data?.challenge?.rounds
      if (Array.isArray(r) && r.length) rounds = r
    } catch {
      // ignore malformed mount nodes
    }
  })
  return rounds || []
}

export default {
  key: 'aicrowd',
  name: 'AIcrowd',
  region: 'global',
  async fetch(ctx) {
    const now = Date.now()
    const cardsBySlug = new Map()
    let rawCount = 0

    for (const page of [1, 2]) {
      const html = await request(`https://www.aicrowd.com/challenges?page=${page}`, {
        proxy: 'auto',
        timeout: 25000,
        retries: 2
      })
      const $ = cheerio.load(html)
      const cards = $('.card-challenge')
      rawCount += cards.length
      cards.each((_, el) => {
        const $el = $(el)
        const href = $el.find('.card-title a[href]').first().attr('href') || $el.find('a[href^="/challenges/"]').first().attr('href') || ''
        const slug = href.split('/challenges/')[1]?.split('/')[0]?.split('?')[0]
        if (!slug || cardsBySlug.has(slug)) return
        const badge = cleanText($el.find('.badge').text() || '', 100)
        if (/completed|ended|finished/i.test(badge)) return
        cardsBySlug.set(slug, {
          slug,
          href: `https://www.aicrowd.com/challenges/${slug}`,
          title: cleanText($el.find('.card-title a').first().text(), 180),
          summary: cleanText($el.find('p.card-text').first().text(), 360),
          badge,
          prizeRaw: cleanText($el.find('.prize-item-cash').first().text(), 120),
          prizeMisc: cleanText($el.find('.prize-item-misc').first().text(), 160),
          organizer: cleanText($el.find('.card-footer a[href^="/organizers/"] span, .card-footer a[href^="/organizers/"]').last().text(), 120)
        })
      })
    }

    const candidates = [...cardsBySlug.values()].slice(0, 28)
    const detailed = await mapLimit(candidates, 4, async (card) => {
      try {
        const html = await request(card.href, { proxy: 'auto', timeout: 20000, retries: 2 })
        const rounds = extractRounds(html)
        return { ...card, rounds }
      } catch {
        return { ...card, rounds: [] }
      }
    })

    const items = []
    for (const c of detailed) {
      if (!c.title) continue
      let startAt
      let endAt
      const milestones = []
      const roundDates = c.rounds
        .map((r) => ({ name: cleanText(r.name || 'Round', 80), s: toIso(r.startDttm), e: toIso(r.endDttm), state: r.state }))
        .filter((r) => r.s || r.e)

      if (roundDates.length) {
        const starts = roundDates.map((r) => r.s || r.e).filter(Boolean).sort()
        const openRounds = roundDates.filter((r) => r.e && Date.parse(r.e) > now)
        const ends = openRounds.length
          ? openRounds.map((r) => r.e)
          : roundDates.map((r) => r.e).filter(Boolean).sort()
        startAt = starts[0]
        endAt = openRounds.length
          ? ends.sort().at(-1)
          : ends.sort().at(-1)
        for (const r of openRounds.slice(0, 5)) {
          if (r.s) milestones.push({ type: 'start', label: `${r.name} 开始`, at: r.s })
          if (r.e) milestones.push({ type: 'phase', label: `${r.name} 截止`, at: r.e })
        }
      }

      const endMs = endAt ? Date.parse(endAt) : NaN
      if (!Number.isFinite(endMs) || endMs < now) continue

      const prize = c.prizeRaw ? parsePrize(c.prizeRaw, 'USD') : {}
      const tags = dedupeStrings([/agent|chess|game/i.test(c.title + c.summary) ? 'Game AI' : '', c.badge].filter((t) => t && !/round|active|upcoming/i.test(t)), 4)

      items.push({
        externalId: c.slug,
        sourceId: `aicrowd:${c.slug}`,
        title: c.title,
        summary: c.summary || `${c.organizer || 'AIcrowd'} 发起的 AI 挑战赛。`,
        description: [
          c.summary || `${c.organizer || 'AIcrowd'} 在 AIcrowd 平台举办的 AI 挑战赛事。`,
          c.rounds?.length
            ? `当前赛程包含 ${c.rounds.length} 个阶段：${c.rounds.map((r) => r.name).filter(Boolean).slice(0, 6).join('、')}。具体规则、数据与提交要求请查看赛事官网。`
            : `详细赛题、数据与提交说明请查看赛事官网。`,
          c.prizeMisc ? `其他奖励：${c.prizeMisc}` : ''
        ].filter(Boolean),
        organizer: c.organizer || 'AIcrowd',
        platform: 'AIcrowd',
        platformKey: 'aicrowd',
        region: 'global',
        kind: isHackathon(c.title, c.summary) ? 'hackathon' : 'competition',
        url: normalizeUrl(c.href),
        tags,
        ...prize,
        startAt,
        endAt,
        milestones: milestones.filter((m) => m.at),
        confidence: 'official_html'
      })
    }

    return { items, rawCount: cardsBySlug.size || rawCount }
  }
}
