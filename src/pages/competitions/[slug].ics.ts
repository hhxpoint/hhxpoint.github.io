import type { APIContext } from 'astro'
import data from '../../data/competitions.json'
import type { CompetitionItem, CompetitionsData } from '../../types/competition'
import { buildIcs, itemToIcsEvents } from '../../lib/ics'

export function getStaticPaths() {
  const payload = data as unknown as CompetitionsData
  return (payload.items as CompetitionItem[]).map((item) => ({
    params: { slug: item.slug },
    props: { item }
  }))
}

export async function GET(context: APIContext): Promise<Response> {
  const item = context.props.item as CompetitionItem
  const origin = (context.site?.origin || 'https://hhxpoint.github.io').replace(/\/$/, '')
  const events = itemToIcsEvents(item, origin)
  return new Response(buildIcs(events, item.title.slice(0, 40)), {
    headers: {
      'Content-Type': 'text/calendar; charset=utf-8',
      'Content-Disposition': `attachment; filename="competition-${item.slug}.ics"`,
      'Cache-Control': 'public, max-age=3600'
    }
  })
}
