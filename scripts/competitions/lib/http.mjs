import { fetch as undiciFetch, ProxyAgent } from 'undici'

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'

const agents = new Map()

function getAgent(proxyUrl) {
  if (!agents.has(proxyUrl)) agents.set(proxyUrl, new ProxyAgent(proxyUrl))
  return agents.get(proxyUrl)
}

export function defaultProxy() {
  return (
    process.env.COMP_PROXY ||
    process.env.HTTPS_PROXY ||
    process.env.https_proxy ||
    ''
  )
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

export async function request(url, options = {}) {
  const {
    method = 'GET',
    headers = {},
    body,
    timeout = 22000,
    retries = 2,
    proxy = 'never',
    parse = 'text'
  } = options

  let proxyUrl = ''
  if (proxy !== 'never') {
    proxyUrl = proxy === 'auto' ? defaultProxy() : String(proxy)
  }

  let lastError
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const init = {
        method,
        body,
        signal: AbortSignal.timeout(timeout),
        headers: {
          'user-agent': UA,
          'accept-language': 'zh-CN,zh;q=0.9,en;q=0.8',
          ...headers
        }
      }
      if (proxyUrl) init.dispatcher = getAgent(proxyUrl)
      const response = await undiciFetch(url, init)
      if (!response.ok) {
        const err = new Error(`HTTP ${response.status} for ${url}`)
        err.status = response.status
        throw err
      }
      if (parse === 'json') return await response.json()
      if (parse === 'response') return response
      return await response.text()
    } catch (err) {
      lastError = err
      if (err.status && err.status >= 400 && err.status < 500 && err.status !== 429) break
      if (attempt < retries) await sleep(900 * (attempt + 1))
    }
  }
  throw lastError
}

export async function mapLimit(items, limit, fn) {
  const out = new Array(items.length)
  let cursor = 0
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++
      out[index] = await fn(items[index], index)
    }
  }
  const workers = Array.from({ length: Math.min(limit, items.length) }, () => worker())
  await Promise.all(workers)
  return out
}
