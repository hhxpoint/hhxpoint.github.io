import { getCollection } from 'astro:content'

function cleanMarkdown(body: string): string {
  return body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\$\$[\s\S]*?\$\$/g, ' ')
    .replace(/\$[^$\n]+\$/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[#>*_`~[\]()|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export async function GET(): Promise<Response> {
  const posts = await getCollection('writing', ({ data }) => !data.draft)
  const items = posts.map((post) => ({
    slug: post.id,
    title: post.data.title,
    description: post.data.description,
    category: post.data.category,
    tags: post.data.tags,
    date: post.data.date.toISOString().slice(0, 10),
    text: cleanMarkdown(post.body ?? '').slice(0, 24000)
  }))
  return new Response(JSON.stringify(items), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' }
  })
}
