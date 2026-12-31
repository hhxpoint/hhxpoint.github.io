export type Lang = 'cpp' | 'py'

export type GroupId =
  | 'linear'
  | 'stack-heap-hash'
  | 'sort-string'
  | 'tree'
  | 'graph-base'
  | 'graph-opt'
  | 'backtrack'
  | 'dp'
  | 'greedy-math'

export type Tone =
  | 'normal'
  | 'active'
  | 'compare'
  | 'window'
  | 'good'
  | 'done'
  | 'bad'
  | 'muted'
  | 'path'
  | 'hidden'

export interface Cell {
  v: string | number
  s?: Tone
  tag?: string
  sub?: string
}

export interface Pointer {
  label: string
  at: number
  tone?: 'red' | 'ink' | 'olive' | 'ochre'
}

export interface ArrayView {
  kind: 'array'
  title: string
  items: Cell[]
  pointers?: Pointer[]
  mode?: 'box' | 'bar'
  bracket?: [number, number, string?]
  caption?: string
}

export interface GridMark {
  r: number
  c: number
  label: string
  tone?: 'red' | 'ink' | 'olive' | 'ochre'
}

export interface GridView {
  kind: 'grid'
  title: string
  cells: (Cell | string | number)[][]
  pointers?: GridMark[]
  path?: [number, number][]
  caption?: string
}

export interface TreeNodeV {
  id: string
  v: string | number
  sub?: string
  s?: Tone
  x?: number
  y?: number
}

export interface TreeEdgeV {
  from: string
  to: string
  s?: Tone
  label?: string
}

export interface TreeView {
  kind: 'tree'
  title: string
  nodes: TreeNodeV[]
  edges: TreeEdgeV[]
  caption?: string
}

export interface GraphNodeV {
  id: string
  label: string
  sub?: string
  x: number
  y: number
  s?: Tone
}

export interface GraphEdgeV {
  from: string
  to: string
  label?: string
  s?: Tone
  directed?: boolean
  curved?: boolean
}

export interface GraphView {
  kind: 'graph'
  title: string
  nodes: GraphNodeV[]
  edges: GraphEdgeV[]
  directed?: boolean
  caption?: string
}

export interface StripItem {
  label: string
  sub?: string
  s?: Tone
}

export interface StripView {
  kind: 'strip'
  title: string
  items: StripItem[]
  stack?: boolean
  caption?: string
}

export interface RectItem {
  x: number
  y: number
  w: number
  h: number
  label?: string
  s?: Tone
}

export interface RectView {
  kind: 'rects'
  title: string
  width: number
  height: number
  rects: RectItem[]
  caption?: string
}

export type View =
  | ArrayView
  | GridView
  | TreeView
  | GraphView
  | StripView
  | RectView

export type VarValue = string | number | boolean

export interface TraceStep {
  at: string | string[]
  note: string
  views: View[]
  phase?: string
  vars?: Record<string, VarValue>
  frames?: string[]
  result?: string
}

export interface TraceRun {
  steps: TraceStep[]
  stdout: string
}

export interface CatalogItem {
  id: string
  group: GroupId
  title: string
  en: string
  level: 1 | 2 | 3
  time: string
  space: string
  tags: string[]
  prereq: string[]
  summary: string
  spine?: boolean
}

export interface AlgoProblem {
  title: string
  url: string
}

export interface AlgoPreset {
  label: string
  stdin: string
  expected: string
  note?: string
}

export interface Algorithm extends CatalogItem {
  idea: string
  pattern: string
  invariant: string
  pitfalls: string[]
  problems: AlgoProblem[]
  inputHint: string
  code: { cpp: string; py: string }
  presets: AlgoPreset[]
  run: (stdin: string) => TraceRun
}

export interface GroupMeta {
  id: GroupId
  order: number
  title: string
  en: string
  latin: string
  stage: string
  note: string
}
