import type { APIContext } from 'astro'
import data from '../../data/competitions.json'

export async function GET(_context: APIContext): Promise<Response> {
  return new Response(JSON.stringify(data, null, 2), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=3600'
    }
  })
}
