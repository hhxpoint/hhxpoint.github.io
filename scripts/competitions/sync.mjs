import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import datafountain from './sources/datafountain.mjs'
import modelscope from './sources/modelscope.mjs'
import heywhale from './sources/heywhale.mjs'
import tianchi from './sources/tianchi.mjs'
import mlcontests from './sources/mlcontests.mjs'
import drivendata from './sources/drivendata.mjs'
import aicrowd from './sources/aicrowd.mjs'
import grandchallenge from './sources/grandchallenge.mjs'
import kaggle from './sources/kaggle.mjs'

import { dedupeStrings, hashString, normalizeUrl } from './lib/util.mjs'
import { isValidCompetition, normalizeItem } from './lib/normalize.mjs'
import { dedupeItems } from './lib/dedupe.mjs'
import { computeStatus, urgencyScore } from './lib/status.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '../..')
const outFile = path.join(root, 'src/data/competitions.json')
const curatedFile = path.join(root, 'src/data/competitions.curated.json')

const ADAPTERS = [
  tianchi,
  modelscope,
  heywhale,
  datafountain,
  mlcontests,
  drivendata,
  aicrowd,
  grandchallenge,
  kaggle
]

function readJsonSafe(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback
    return JSON.parse(fs.readFileSync(file, 'utf8'))
  } catch {
    return fallback
  }
}

function withTimeout(promise, ms, label) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`${label} timed out after ${ms}ms`)), ms)
    promise.then(
      (value) => {
        clearTimeout(timer)
        resolve(value)
      },
      (err) => {
        clearTimeout(timer)
        reject(err)
      }
    )
  })
}

function asciiSlugPart(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .split('-')
    .slice(0, 5)
    .join('-')
    .slice(0, 48)
}

async function main() {
  const now = new Date()
  const nowIso = now.toISOString()
  const nowMs = now.getTime()

  const prevData = readJsonSafe(outFile, { items: [], sources: [] })
  const prevItems = Array.isArray(prevData.items) ? prevData.items : []
  const curated = readJsonSafe(curatedFile, { items: [], overrides: [], block: [] })

  console.log(`[competitions] sync start at ${nowIso}`)

  const results = await Promise.all(
    ADAPTERS.map(async (adapter) => {
      const started = Date.now()
      try {
        const { items, rawCount } = await withTimeout(
          adapter.fetch({ now: nowMs }),
          100000,
          adapter.name
        )
        const normalized = []
        for (const raw of items) {
          const n = normalizeItem(raw, nowIso)
          if (isValidCompetition(n, nowMs)) normalized.push(n)
        }
        const durationMs = Date.now() - started
        console.log(`  [ok] ${adapter.name}: ${normalized.length} active (raw ${rawCount}, ${durationMs}ms)`)
        return {
          key: adapter.key,
          name: adapter.name,
          status: 'ok',
          ok: true,
          count: normalized.length,
          rawCount: rawCount || items.length,
          durationMs,
          fetchedAt: nowIso,
          items: normalized
        }
      } catch (err) {
        const durationMs = Date.now() - started
        const skipped = Boolean(err?.skipped)
        console.warn(`  [${skipped ? 'skip' : 'warn'}] ${adapter.name}: ${err.message}`)
        return {
          key: adapter.key,
          name: adapter.name,
          status: skipped ? 'skipped' : 'failed',
          ok: false,
          count: 0,
          rawCount: 0,
          durationMs,
          fetchedAt: nowIso,
          error: String(err.message || err).slice(0, 200),
          items: []
        }
      }
    })
  )

  // Circuit breaker: carry forward non-expired items of failed sources from last snapshot
  for (const res of results) {
    if (res.ok || res.status === 'skipped') continue
    const prefix = `${res.key}:`
    const carried = prevItems.filter((it) => {
      if (!(it.sourceIds || []).some((id) => id.startsWith(prefix))) return false
      const endMs = it.endAt ? Date.parse(it.endAt) : NaN
      return Number.isFinite(endMs) && endMs > nowMs && computeStatus(it, nowMs) !== 'ended'
    })
    if (carried.length) {
      res.items = carried.map((it) => ({ ...it, lastSeenAt: it.lastSeenAt || nowIso }))
      res.status = 'fallback'
      res.count = res.items.length
      console.log(`  [fallback] ${res.name}: reused ${carried.length} items from previous snapshot`)
    }
  }

  let all = results.flatMap((r) => r.items)

  // Curated block rules
  const blockList = Array.isArray(curated.block) ? curated.block : []
  if (blockList.length) {
    all = all.filter(
      (it) => !blockList.some((b) => b && (it.title.includes(b) || normalizeUrl(it.url).includes(b)))
    )
  }

  // Manual curated items
  for (const manual of curated.items || []) {
    if (!manual.title || !manual.url) continue
    const n = normalizeItem(
      {
        ...manual,
        sourceId: manual.sourceId || `curated:${hashString(manual.url)}`,
        platformKey: manual.platformKey || 'curated',
        confidence: 'curated'
      },
      nowIso
    )
    n.allowLongTerm = Boolean(manual.allowLongTerm)
    if (isValidCompetition(n, nowMs)) all.push(n)
  }

  all = dedupeItems(all)

  // Curated field overrides matched by sourceId, url substring or slug
  for (const ov of curated.overrides || []) {
    if (!ov?.match || !ov.fields) continue
    for (const item of all) {
      const hit =
        (item.sourceIds || []).includes(ov.match) ||
        normalizeUrl(item.url).includes(ov.match) ||
        item.slug === ov.match
      if (hit) {
        const allowed = ['title', 'summary', 'featured', 'tracks', 'signupDeadline', 'endAt', 'startAt', 'organizer', 'prizeText', 'prizeCny', 'kind']
        for (const key of allowed) {
          if (key in ov.fields) item[key] = ov.fields[key]
        }
      }
    }
  }

  // Re-check validity after overrides
  all = all.filter((it) => isValidCompetition(it, nowMs))

  // Stable slug & id mapping from previous snapshot via sourceIds / normalized URL
  const oldBySource = new Map()
  const oldByUrl = new Map()
  for (const old of prevItems) {
    for (const id of old.sourceIds || []) oldBySource.set(id, old)
    if (old.url) oldByUrl.set(normalizeUrl(old.url), old)
  }
  const usedSlugs = new Set()

  for (const item of all) {
    const matchedOld =
      (item.sourceIds || []).map((id) => oldBySource.get(id)).find(Boolean) ||
      oldByUrl.get(normalizeUrl(item.url))
    if (matchedOld) {
      item.slug = matchedOld.slug
      item.firstSeenAt = matchedOld.firstSeenAt || item.firstSeenAt
    }
    if (!item.slug || usedSlugs.has(item.slug)) {
      const base = asciiSlugPart(item.title) || item.platformKey || 'race'
      let candidate = `${base}-${hashString(item.url || item.sourceIds[0] || item.title).slice(0, 6)}`
      let suffix = 2
      while (usedSlugs.has(candidate)) candidate = `${base}-${hashString(item.url).slice(0, 6)}-${suffix++}`
      item.slug = candidate
    }
    usedSlugs.add(item.slug)
    item.status = computeStatus(item, nowMs)
  }

  // Sort: urgency group & rank; featured breaks ties slightly ahead within same urgency bucket
  all.sort((a, b) => {
    const ua = urgencyScore(a, nowMs)
    const ub = urgencyScore(b, nowMs)
    if (ua.group !== ub.group) return ua.group - ub.group
    if (ua.rank !== ub.rank) return ua.rank - ub.rank
    if (Boolean(a.featured) !== Boolean(b.featured)) return a.featured ? -1 : 1
    return (b.prizeCny || 0) - (a.prizeCny || 0)
  })

  // Cap archived items to last 30 days & max 120
  const active = all.filter((i) => i.status !== 'ended')
  const ended = all
    .filter((i) => i.status === 'ended' && i.endAt && nowMs - Date.parse(i.endAt) < 30 * 86400000)
    .sort((a, b) => Date.parse(b.endAt) - Date.parse(a.endAt))
    .slice(0, 120)
  const finalItems = [...active, ...ended]

  const prevActive = prevItems.filter((i) => computeStatus(i, nowMs) !== "ended").length
  const minActive = Number(process.env.COMP_SYNC_MIN_ITEMS) || Math.min(20, Math.max(8, Math.floor(prevActive * 0.5)))
  if (prevActive > 0 && active.length < minActive) {
    console.error(`[competitions] abort write: active=${active.length} below safety floor ${minActive} (previous active=${prevActive}). Keeping existing dataset.`)
    process.exit(2)
  }

  const sourcesMeta = results.map(({ items, ...rest }) => rest)
  const payload = {
    updatedAt: nowIso,
    counts: {
      total: finalItems.length,
      active: active.length,
      ended: ended.length,
      byKind: {
        competition: finalItems.filter((i) => i.kind === 'competition').length,
        hackathon: finalItems.filter((i) => i.kind === 'hackathon').length
      }
    },
    sources: sourcesMeta,
    items: finalItems
  }

  fs.mkdirSync(path.dirname(outFile), { recursive: true })
  fs.writeFileSync(outFile, JSON.stringify(payload, null, 2) + '\n', 'utf8')
  console.log(
    `[competitions] wrote ${finalItems.length} items (${active.length} active, ${ended.length} ended, hackathon=${payload.counts.byKind.hackathon}) to ${path.relative(root, outFile)}`
  )
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
