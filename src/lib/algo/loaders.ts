import { CATALOG_BY_ID } from './catalog'
import type { Algorithm, GroupId } from './types'

type GroupModule = { algorithms: Algorithm[] }

const GROUP_LOADERS: Record<GroupId, () => Promise<GroupModule>> = {
  linear: () => import('./groups/linear'),
  'stack-heap-hash': () => import('./groups/stack-heap-hash'),
  'sort-string': () => import('./groups/sort-string'),
  tree: () => import('./groups/tree'),
  'graph-base': () => import('./groups/graph-base'),
  'graph-opt': () => import('./groups/graph-opt'),
  backtrack: () => import('./groups/backtrack'),
  dp: () => import('./groups/dp'),
  'greedy-math': () => import('./groups/greedy-math')
}

const cache = new Map<GroupId, Promise<Algorithm[]>>()

export function isChunkLoadError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err)
  return /dynamically imported module|Failed to fetch|Importing a module script failed|error loading dynamically imported module|Module script failed|Failed to load module script/i.test(msg)
}

export function loadGroup(group: GroupId): Promise<Algorithm[]> {
  const hit = cache.get(group)
  if (hit) return hit
  const pending = GROUP_LOADERS[group]().then((mod) => mod.algorithms)
  cache.set(group, pending)
  // Evict rejected promises from memory cache. Note browsers memoize failed
  // ESM fetches per URL for the document lifetime, so recovery after a network
  // failure must go through a fresh document (reload with deep-link state).
  pending.catch(() => {
    if (cache.get(group) === pending) cache.delete(group)
  })
  return pending
}

export function prefetchGroup(group: GroupId): void {
  void loadGroup(group).catch(() => {})
}

export async function loadAlgorithm(id: string): Promise<Algorithm> {
  const item = CATALOG_BY_ID[id]
  if (!item) throw new Error(`Unknown algorithm: ${id}`)
  const list = await loadGroup(item.group)
  const found = list.find((entry) => entry.id === id)
  if (!found) throw new Error(`Missing algorithm module: ${id}`)
  return found
}
