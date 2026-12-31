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

export function loadGroup(group: GroupId): Promise<Algorithm[]> {
  let pending = cache.get(group)
  if (!pending) {
    pending = GROUP_LOADERS[group]().then((mod) => mod.algorithms)
    cache.set(group, pending)
  }
  return pending
}

export async function loadAlgorithm(id: string): Promise<Algorithm> {
  const item = CATALOG_BY_ID[id]
  if (!item) throw new Error(`Unknown algorithm: ${id}`)
  const list = await loadGroup(item.group)
  const found = list.find((entry) => entry.id === id)
  if (!found) throw new Error(`Missing algorithm module: ${id}`)
  return found
}
