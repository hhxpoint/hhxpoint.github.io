import { algorithms as linear } from './groups/linear'
import { algorithms as stackHeapHash } from './groups/stack-heap-hash'
import { algorithms as sortString } from './groups/sort-string'
import { algorithms as tree } from './groups/tree'
import { algorithms as graphBase } from './groups/graph-base'
import { algorithms as graphOpt } from './groups/graph-opt'
import { algorithms as backtrack } from './groups/backtrack'
import { algorithms as dp } from './groups/dp'
import { algorithms as greedyMath } from './groups/greedy-math'

export const allAlgorithmGroups = {
  linear,
  'stack-heap-hash': stackHeapHash,
  'sort-string': sortString,
  tree,
  'graph-base': graphBase,
  'graph-opt': graphOpt,
  backtrack,
  dp,
  'greedy-math': greedyMath
}

export const allAlgorithms = Object.values(allAlgorithmGroups).flat()
