import rss from '@astrojs/rss'
import type { APIContext } from 'astro'
import data from '../../data/competitions.json'
import type { CompetitionItem, CompetitionsData } from '../../types/competition'
import { formatPrize, trackLabel } from '../../lib/competitions'

export async function GET(context: APIContext): Promise<Response> {
  const payload = data as unknown as CompetitionsData
  const sorted = [...(payload.items as CompetitionItem[])]
    .sort((a, b) => Date.parse(b.firstSeenAt) - Date.parse(a.firstSeenAt))
    .slice(0, 40)
  return rss({
    title: 'AI 赛事雷达 · 新收录赛事',
    description: '全网 AI 竞赛与黑客松自动聚合，每 12 小时更新，按首次收录时间推送。',
    site: context.site ?? 'https://hhxpoint.github.io',
    items: sorted.map((item) => ({
      title: `[${item.platform}] ${item.title}`,
      description: `${item.summary}（奖金：${formatPrize(item)}；赛道：${item.tracks.map(trackLabel).join('、')}；官网：${item.url}）`,
      pubDate: new Date(item.firstSeenAt),
      link: `/competitions/${item.slug}/`,
      categories: item.tracks.map(trackLabel).concat(item.kind === 'hackathon' ? ['黑客松'] : []),
      author: 'hhxpoint'
    })),
    customData: '<language>zh-cn</language>',
    stylesheet: false
  })
}
