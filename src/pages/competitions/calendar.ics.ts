import type { APIContext } from 'astro'
import data from '../../data/competitions.json'
import type { CompetitionItem, CompetitionsData } from '../../types/competition'
import { buildIcs, itemToIcsEvents } from '../../lib/ics'
import { computeStatus } from '../../lib/competitions'

export async function GET(context: APIContext): Promise<Response> {
  const payload = data as unknown as CompetitionsData
  const origin = (context.site?.origin || 'https://hhxpoint.github.io').replace(/\/$/, '')
  const events = (payload.items as CompetitionItem[])
    .filter((item) => computeStatus(item) !== 'ended')
    .flatMap((item) => itemToIcsEvents(item, origin))
  return new Response(buildIcs(events, 'AI 赛事雷达 · 全网赛事提醒'), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': 'inline; filename="ai-competitions.ics"',
      'Cache-Control': 'public, max-age=3600'
    }
  })
}
