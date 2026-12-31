import type {
  ArrayView,
  Cell,
  GraphEdgeV,
  GraphNodeV,
  GraphView,
  GridMark,
  GridView,
  Pointer,
  RectItem,
  RectView,
  StripItem,
  StripView,
  Tone,
  TraceRun,
  TraceStep,
  TreeEdgeV,
  TreeNodeV,
  TreeView,
  VarValue,
  View
} from './types'

export interface ParsedSource {
  code: string
  lines: string[]
  tags: Record<string, number>
}

export function parseSource(raw: string): ParsedSource {
  const rawLines = raw.replace(/^\n+|\s+$/g, '').split('\n')
  const indents = rawLines
    .filter((line) => line.trim().length > 0)
    .map((line) => line.match(/^\s*/)![0].length)
  const baseIndent = indents.length ? Math.min(...indents) : 0
  const lines: string[] = []
  const tags: Record<string, number> = {}

  for (const rawLine of rawLines) {
    const line = rawLine.slice(Math.min(baseIndent, rawLine.length))
    const match = line.trimStart().match(/^@@([A-Za-z0-9_]+)\|(.*)$/)
    if (match) {
      const tag = match[1]
      if (tag in tags) throw new Error(`Duplicate code tag: ${tag}`)
      const lead = line.slice(0, line.indexOf('@@'))
      tags[tag] = lines.length + 1
      lines.push(lead + match[2])
    } else {
      lines.push(line)
    }
  }

  return { code: lines.join('\n'), lines, tags }
}

export class Tracer {
  readonly steps: TraceStep[] = []

  constructor(private readonly maxSteps = 3000) {}

  push(
    at: string | string[],
    note: string,
    views: View[],
    extra: {
      phase?: string
      vars?: Record<string, VarValue>
      frames?: string[]
      result?: string
    } = {}
  ): void {
    if (this.steps.length >= this.maxSteps) {
      throw new Error(`Trace exceeded ${this.maxSteps} steps: ${note}`)
    }
    this.steps.push(structuredClone({ at, note, views, ...extra }))
  }

  done(at: string | string[], stdout: string, views: View[], note = `算法结束，输出 ${stdout}`): TraceRun {
    this.push(at, note, views, { phase: '完成', result: stdout })
    return { steps: this.steps, stdout }
  }
}

export function cell(v: string | number, s: Tone = 'normal', tag?: string, sub?: string): Cell {
  return { v, ...(s !== 'normal' ? { s } : {}), ...(tag ? { tag } : {}), ...(sub ? { sub } : {}) }
}

type CellInput = Cell | string | number

function normCell(item: CellInput): Cell {
  return typeof item === 'object' ? { ...item } : { v: item }
}

export function arr(
  title: string,
  items: CellInput[],
  extra: {
    pointers?: Pointer[]
    mode?: 'box' | 'bar'
    bracket?: [number, number, string?]
    caption?: string
  } = {}
): ArrayView {
  return { kind: 'array', title, items: items.map(normCell), ...extra }
}

export function grid(
  title: string,
  cells: CellInput[][],
  extra: { pointers?: GridMark[]; path?: [number, number][]; caption?: string } = {}
): GridView {
  return { kind: 'grid', title, cells: cells.map((row) => row.map(normCell)), ...extra }
}

export function tree(
  title: string,
  nodes: TreeNodeV[],
  edges: TreeEdgeV[],
  caption?: string
): TreeView {
  return { kind: 'tree', title, nodes, edges, ...(caption ? { caption } : {}) }
}

export function graph(
  title: string,
  nodes: GraphNodeV[],
  edges: GraphEdgeV[],
  extra: { directed?: boolean; caption?: string } = {}
): GraphView {
  return { kind: 'graph', title, nodes, edges, ...extra }
}

export function strip(
  title: string,
  items: (StripItem | string | number)[],
  extra: { stack?: boolean; caption?: string } = {}
): StripView {
  return {
    kind: 'strip',
    title,
    items: items.map((item) =>
      typeof item === 'object' ? { ...item } : { label: String(item) }
    ),
    ...extra
  }
}

export function rects(
  title: string,
  width: number,
  height: number,
  items: RectItem[],
  caption?: string
): RectView {
  return { kind: 'rects', title, width, height, rects: items, ...(caption ? { caption } : {}) }
}

export function ints(stdin: string): number[] {
  return (stdin.match(/-?\d+/g) ?? []).map(Number)
}

export function words(stdin: string): string[] {
  return stdin.trim() ? stdin.trim().split(/\s+/) : []
}

export function nonEmptyLines(stdin: string): string[] {
  return stdin.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
}

export function fmt(values: readonly (string | number | boolean)[]): string {
  return values.map(String).join(' ')
}

export function cloneGrid<T>(rows: T[][]): T[][] {
  return rows.map((row) => [...row])
}

export function markCells<T>(
  values: T[],
  states: Record<number, Tone> = {},
  tags: Record<number, string> = {}
): Cell[] {
  return values.map((v, i) => cell(typeof v === 'object' && v !== null ? JSON.stringify(v) : (v as string | number), states[i] ?? 'normal', tags[i]))
}

export function circlePos(index: number, count: number, cx = 400, cy = 185, rx = 270, ry = 125) {
  const angle = -Math.PI / 2 + (index / Math.max(1, count)) * Math.PI * 2
  return { x: Math.round(cx + Math.cos(angle) * rx), y: Math.round(cy + Math.sin(angle) * ry) }
}

export function gridPos(rows: number, cols: number, width = 760, height = 300) {
  const x0 = (800 - width) / 2
  const y0 = (360 - height) / 2
  const dx = width / Math.max(1, cols - 1)
  const dy = height / Math.max(1, rows - 1)
  return (r: number, c: number) => ({ x: Math.round(x0 + c * dx), y: Math.round(y0 + r * dy) })
}
