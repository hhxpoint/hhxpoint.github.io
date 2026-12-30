import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { execFile } from 'node:child_process'
import { promisify } from 'node:util'

const execFileAsync = promisify(execFile)

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const outDir = path.join(root, 'src/data/library')
const REPO = 'hhxpoint/ai-paper-library'

function argValue(flag) {
  const i = process.argv.indexOf(flag)
  return i >= 0 ? process.argv[i + 1] : undefined
}

const localDir = argValue('--local')
let sha = argValue('--sha') || process.env.LIBRARY_COMMIT_SHA || ''

function writeAtomic(file, text) {
  fs.mkdirSync(path.dirname(file), { recursive: true })
  const tmp = `${file}.${process.pid}.tmp`
  fs.writeFileSync(tmp, text, 'utf8')
  fs.renameSync(tmp, file)
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

async function fetchJsonRemote(urls) {
  let lastErr = null
  const proxyEnv = process.env.HTTPS_PROXY || process.env.HTTP_PROXY || ''
  const proxy = proxyEnv || (process.platform === 'win32' ? 'http://127.0.0.1:7897' : '')
  const curlBin = process.platform === 'win32' ? 'curl.exe' : 'curl'
  const ghToken = (process.env.GITHUB_TOKEN || '').trim()
  for (const url of urls) {
    const isApi = url.startsWith('https://api.github.com/')
    const authHeaders = isApi && ghToken ? { authorization: `Bearer ${ghToken}` } : {}
    const attempts = proxy ? [false, true] : [false]
    for (const useProxy of attempts) {
      try {
        if (!useProxy) {
          const res = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'hhxpoint-site-library-sync', ...authHeaders } })
          if (!res.ok) throw new Error(`HTTP ${res.status} ${url}`)
          return await res.json()
        }
        const args = ['-sSL', '--fail', '--max-time', '30', '-H', 'user-agent: hhxpoint-site-library-sync']
        for (const [k, v] of Object.entries(authHeaders)) args.push('-H', `${k}: ${v}`)
        if (proxy) args.push('-x', proxy)
        args.push(url)
        const { stdout } = await execFileAsync(curlBin, args, { maxBuffer: 32 * 1024 * 1024, encoding: 'utf8' })
        return JSON.parse(stdout)
      } catch (err) {
        lastErr = err
      }
    }
  }
  throw lastErr || new Error(`failed to fetch ${urls.join(' , ')}`)
}

async function resolveLatestSha() {
  const commit = await fetchJsonRemote([
    `https://api.github.com/repos/${REPO}/commits/main`,
    `https://api.github.com/repos/${REPO}/commits/HEAD`
  ])
  if (!commit || typeof commit.sha !== 'string' || commit.sha.length < 7) {
    throw new Error('could not resolve latest commit sha of data repo')
  }
  return commit.sha
}

function compactManifest(raw) {
  if (!raw || raw.schemaVersion !== 1) throw new Error('unsupported manifest schemaVersion (expect 1)')
  if (!raw.stats || typeof raw.stats.totalPapers !== 'number' || raw.stats.totalPapers < 1000) {
    throw new Error(`manifest totalPapers looks too small: ${raw?.stats?.totalPapers}`)
  }
  const venues = {}
  for (const [k, v] of Object.entries(raw.venues || {})) {
    const { ...rest } = v
    venues[k] = rest
  }
  const prevPath = path.join(outDir, 'manifest.json')
  if (fs.existsSync(prevPath)) {
    const prev = readJson(prevPath)
    if (prev?.stats?.totalPapers && raw.stats.totalPapers < prev.stats.totalPapers * 0.85) {
      throw new Error(`refusing shrinking manifest: ${raw.stats.totalPapers} < 85% of ${prev.stats.totalPapers}`)
    }
  }
  return {
    schemaVersion: raw.schemaVersion,
    generatedAt: raw.generatedAt,
    ccfEdition: raw.ccfEdition,
    stats: raw.stats,
    venues,
    taxonomy: raw.taxonomy || null,
    failedShards: raw.failedShards || [],
    buildInfo: {
      partialRun: Boolean(raw.buildInfo?.partialRun),
      elapsedSec: raw.buildInfo?.elapsedSec ?? null,
      githubRunId: raw.buildInfo?.githubRunId ?? null
    }
  }
}

if (!localDir && !sha) {
  sha = await resolveLatestSha()
}
if (localDir && !sha) {
  sha = (process.env.LIBRARY_LOCAL_SHA || '').trim() || 'local-dev-sha'
}

const manifestRaw = localDir
  ? readJson(path.join(path.resolve(localDir), 'data/manifest.json'))
  : await fetchJsonRemote([
      `https://raw.githubusercontent.com/${REPO}/${sha}/data/manifest.json`,
      `https://cdn.jsdelivr.net/gh/${REPO}@${sha}/data/manifest.json`
    ])

let featuredRaw
if (localDir) {
  featuredRaw = readJson(path.join(path.resolve(localDir), 'data/featured.json'))
} else {
  featuredRaw = await fetchJsonRemote([
    `https://raw.githubusercontent.com/${REPO}/${sha}/data/featured.json`,
    `https://cdn.jsdelivr.net/gh/${REPO}@${sha}/data/featured.json`
  ])
}

const manifest = compactManifest(manifestRaw)
const featured = {
  n: Array.isArray(featuredRaw.papers) ? featuredRaw.papers.length : 0,
  papers: (featuredRaw.papers || []).slice(0, 400)
}

const source = {
  repo: REPO,
  commit: sha,
  commitUrl: `https://github.com/${REPO}/commit/${sha}`,
  dataGeneratedAt: manifest.generatedAt,
  syncedAt: new Date().toISOString(),
  shardPathPattern: `https://raw.githubusercontent.com/${REPO}/${sha}/data/shards/{v}/{y}.json`,
  mirrorCdnPattern: `https://cdn.jsdelivr.net/gh/${REPO}@${sha}/data/shards/{v}/{y}.json`,
  shardBaseCdn: `https://cdn.jsdelivr.net/gh/${REPO}@${sha}/data/shards`,
  shardBaseRaw: `https://raw.githubusercontent.com/${REPO}/${sha}/data/shards`,
  indexBaseCdn: `https://cdn.jsdelivr.net/gh/${REPO}@${sha}/data/index`,
  indexBaseRaw: `https://raw.githubusercontent.com/${REPO}/${sha}/data/index`,
  blogsCdn: `https://cdn.jsdelivr.net/gh/${REPO}@${sha}/data/blogs.json`,
  blogsRaw: `https://raw.githubusercontent.com/${REPO}/${sha}/data/blogs.json`,
  apiBase: 'https://biblio-api.hhxpoint.me',
  repoUrl: `https://github.com/${REPO}`,
  actionsUrl: `https://github.com/${REPO}/actions/workflows/daily.yml`
}

let blogsSummary = { count: 0, labs: [], kinds: {}, latest: [], date: '' }
if (localDir) {
  const bp = path.join(path.resolve(localDir), 'data/blogs.json')
  if (fs.existsSync(bp)) {
    const bObj = readJson(bp)
    const list = Array.isArray(bObj.blogs) ? bObj.blogs : []
    blogsSummary = summarizeBlogs(list, bObj.date)
  }
} else {
  try {
    const bObj = await fetchJsonRemote([
      `https://cdn.jsdelivr.net/gh/${REPO}@${sha}/data/blogs.json`,
      `https://raw.githubusercontent.com/${REPO}/${sha}/data/blogs.json`
    ])
    blogsSummary = summarizeBlogs(Array.isArray(bObj.blogs) ? bObj.blogs : [], bObj.date || '')
  } catch (err) {
    console.warn('[sync-library] blogs.json fetch failed, keeping summary empty:', err?.message || err)
  }
}

function summarizeBlogs(list, date) {
  const labMap = new Map()
  const kinds = {}
  for (const b of list) {
    const lab = b.lab || b.src || 'Other'
    labMap.set(lab, (labMap.get(lab) || 0) + 1)
    const k = b.kind || 'blog'
    kinds[k] = (kinds[k] || 0) + 1
  }
  const labs = [...labMap.entries()].sort((a, b) => b[1] - a[1]).map(([name, n]) => ({ name, n }))
  const sorted = [...list].sort((a, b) => String(b.d || '').localeCompare(String(a.d || '')))
  const brief = (b) => ({
    i: b.i, t: b.t, lab: b.lab || b.src, kind: b.kind || 'blog', url: b.url, d: b.d,
    ab: String(b.ab || '').slice(0, 220), f: b.f || [], ax: b.ax || undefined
  })
  return { count: list.length, labs, kinds, date: date || '', latest: sorted.slice(0, 12).map(brief) }
}

writeAtomic(path.join(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
writeAtomic(path.join(outDir, 'featured.json'), JSON.stringify(featured) + '\n')
writeAtomic(path.join(outDir, 'source.json'), JSON.stringify(source, null, 2) + '\n')
writeAtomic(path.join(outDir, 'blogs-summary.json'), JSON.stringify(blogsSummary, null, 2) + '\n')

console.log(
  `[sync-library] source=${localDir ? 'local:' + localDir : 'remote'} commit=${sha} total=${manifest.stats.totalPapers} venues=${Object.keys(manifest.venues).length} featured=${featured.n} failedShards=${manifest.failedShards.length}`
)
