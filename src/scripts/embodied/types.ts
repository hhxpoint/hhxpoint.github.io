export interface EpCard {
  id: string
  label: string
  note: string
  success: boolean
  step: number
  chunkCount: number
  suite: string
  taskId: number
  episodeIdx: number
  instruction: string
  schedule: string
  baseChunks: number
  frameStride: number
  controlFreqHz: number
  maxSteps: number
  baseMedian: number | null
  optMedian: number | null
  baseGpu: number | null
  optGpu: number | null
  envMsMedian: number | null
  envSimSeconds: number
  policyComputeMsSum: number
  nShadowChecks: number
  shadowMaxDiff: number
  eq0: number
  lastEef: number[]
  jsonUrl: string
}

export interface Manifest {
  schema: string
  defaultEpisode: string
  recordedAtUtc: string
  hardware: string
  checkpoint: string
  totals: {
    episodes: number
    successes: number
    steps: number
    shadowChecks: number
    shadowMaxDiff: number
    uniqueFrames: number
  }
  crossChecks: Record<string, { same_length: boolean; executed_action_max_abs_diff: number }>
  episodes: EpCard[]
}

export interface EpChunk {
  c: number
  m: 'b' | 'o'
  st: number
  tot: number
  gpu: number
  pre: number
  post: number
  sh: number | null
  act: number[][]
}

export interface EpStep {
  s: number
  e: number[]
  q: number[]
  g: number
  j: number[]
  a: number[]
  em: number
  o: (number[] | null)[]
  f: [string, string] | null
}

export interface FocusObj {
  key: string
  label: string
  short: string
  role: string
  initial: number[] | null
}

export interface LatSummary {
  median?: number
  mean?: number
  min?: number
  max?: number
}

export interface Episode {
  id: string
  label: string
  note: string
  success: boolean
  step: number
  chunkCount: number
  meta: {
    suite: string
    task_id: number
    episode_idx: number
    instruction: string
    seed: number
    max_steps: number
    control_freq_hz: number
    schedule: string
    base_chunks: number
    frame_stride: number
    checkpoint: string
  }
  focusObjects: FocusObj[]
  initialObjs: Record<string, number[]>
  equivalence: { max_abs_diff: number; per_chunk_max_diff: number }
  graph_ready: boolean
  mode_events: { step: number; t_ms: number; chunk: number; mode: string }[]
  summaries: Record<string, LatSummary | number | null> & {
    base?: LatSummary | null
    optimized?: LatSummary | null
    env_sim_seconds?: number
    policy_compute_ms_sum?: number
  }
  chunks: EpChunk[]
  steps: EpStep[]
}

export interface LatSample {
  b: number
  i: number
  ms: number
}

export interface LatSeries {
  key: string
  label: string
  short: string
  tone: 'off' | 'a' | 'b' | 'c'
  blockMedians: number[]
  equivalence: number | null
  summary: {
    n: number
    mean: number
    std: number
    median: number
    p90: number
    p95: number
    min: number
    max: number
    medianOfBlockMedians: number
  }
  samples: LatSample[]
}

export interface RolloutStack {
  ep: string
  c: number
  m: 'b' | 'o'
  pre: number
  gpu: number
  post: number
  tot: number
}

export interface LatencyData {
  protocol: Record<string, unknown>
  officialScope: string
  referencePaper: { base4090_ms: number; opt4090_ms: number; note: string }
  synthetic: LatSeries[]
  rolloutStacks: RolloutStack[]
}

export interface BenchTask {
  id: number
  desc: string
  offSucc: number
  ftSucc: number
  n: number
}

export interface BenchSuite {
  key: string
  cn: string
  trials: number
  offSucc: number
  ftSucc: number
  offMean: number
  ftMean: number
  tasks: BenchTask[]
}

export interface BenchmarkData {
  protocol: string
  overall: { offMean: number; ftMean: number; paperReported: number; trialsPerCkpt: number }
  suites: BenchSuite[]
}

export const C = {
  paper: '#f5efe1',
  hi: '#fbf7ee',
  ink: '#2a241b',
  inkCss: '#151512',
  soft: '#5a4f40',
  muted: '#857866',
  sepia: '#6e6250',
  red: '#b73519',
  olive: '#506049',
  line: 'rgba(42,36,27,0.16)',
  grid: 'rgba(42,36,27,0.10)'
}

export const LA_FONT = "'Instrument Serif', Georgia, serif"
export const MONO_FONT = "'JetBrains Mono Variable', Consolas, monospace"
export const CN_FONT = "'Noto Serif SC', 'Songti SC', serif"

export function $<T extends Element = HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`Missing element #${id}`)
  return el as unknown as T
}

export function getSeriesColor(tone: string): string {
  if (tone === 'c') return C.red
  if (tone === 'b') return C.olive
  if (tone === 'a') return C.soft
  return C.muted
}

const jsonCache = new Map<string, Promise<unknown>>()

export function fetchJson<T>(url: string): Promise<T> {
  let p = jsonCache.get(url)
  if (!p) {
    p = fetch(url).then((r) => {
      if (!r.ok) throw new Error(`${url} HTTP ${r.status}`)
      return r.json()
    })
    jsonCache.set(url, p)
  }
  return p as Promise<T>
}

export function quantile(sorted: number[], q: number): number {
  if (!sorted.length) return 0
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}

export function median(vals: number[]): number {
  const s = [...vals].sort((a, b) => a - b)
  return quantile(s, 0.5)
}

export function fmt(n: number | null | undefined, digits = 2): string {
  return n === null || n === undefined || Number.isNaN(n) ? '—' : n.toFixed(digits)
}

export function fitCanvas(canvas: HTMLCanvasElement): { ctx: CanvasRenderingContext2D; w: number; h: number } | null {
  const rect = canvas.getBoundingClientRect()
  const w = Math.max(120, Math.round(rect.width))
  const h = Math.max(40, Math.round(Number(canvas.getAttribute('height')) || rect.height || 160))
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
    canvas.width = Math.round(w * dpr)
    canvas.height = Math.round(h * dpr)
  }
  canvas.style.height = `${h}px`
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  return { ctx, w, h }
}

export function setupTip(): {
  show: (html: string, x: number, y: number) => void
  hide: () => void
} {
  const tip = $('emb-tip')
  let timer: number | undefined
  return {
    show(html, x, y) {
      tip.innerHTML = html
      tip.classList.add('is-visible')
      const rect = tip.getBoundingClientRect()
      let left = x + 14
      let top = y + 14
      if (left + rect.width > window.innerWidth - 10) left = x - rect.width - 14
      if (top + rect.height > window.innerHeight - 10) top = y - rect.height - 14
      tip.style.left = `${Math.max(8, left)}px`
      tip.style.top = `${Math.max(8, top)}px`
      window.clearTimeout(timer)
    },
    hide() {
      tip.classList.remove('is-visible')
      window.clearTimeout(timer)
    }
  }
}
