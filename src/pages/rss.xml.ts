import rss from '@astrojs/rss'
import type { APIContext } from 'astro'
import { getCollection } from 'astro:content'
import { site } from '../data/site'
import { sortByDateDesc } from '../lib/utils'

export async function GET(context: APIContext): Promise<Response> {
  const posts = sortByDateDesc(await getCollection('writing', ({ data }) => !data.draft))

  return rss({
    title: `${site.name} · 写作`,
    description: site.description,
    site: context.site ?? site.url,
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: `/writing/${post.id}/`,
      categories: [post.data.category, ...post.data.tags],
      author: `${site.name} (${site.handle})`
    })),
    customData: '<language>zh-cn</language>',
    stylesheet: false
  })
}
