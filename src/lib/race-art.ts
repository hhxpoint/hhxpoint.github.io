type Rng = () => number

const INK = '#332a21'
const PENCIL = '#7c7163'
const FAINT = '#b4a896'
const RED = '#df4726'
const OLIVE = '#506049'

function f(v: number): string {
  return (Math.round(v * 10) / 10).toString()
}

function hashSeed(input: string): number {
  let h = 2166136261
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const jit = (rng: Rng, amt: number) => (rng() - 0.5) * 2 * amt

interface Opts {
  width?: number
  color?: string
  opacity?: number
  dash?: string
  passes?: number
  fill?: string
}

function attrs(o: Opts, pass: number): string {
  const w = (o.width ?? 1.2) * (pass === 0 ? 1 : 0.85)
  const op = (o.opacity ?? 0.85) * (pass === 0 ? 1 : 0.5)
  const dash = o.dash ? ` stroke-dasharray="${o.dash}"` : ''
  const fill = o.fill ? ` fill="${o.fill}"` : ' fill="none"'
  return `stroke="${o.color ?? INK}" stroke-width="${f(w)}" stroke-opacity="${f(op)}" stroke-linecap="round" stroke-linejoin="round"${dash}${fill}`
}

function line(rng: Rng, x1: number, y1: number, x2: number, y2: number, o: Opts = {}): string {
  const passes = o.passes ?? 2
  const wob = 1.1
  let out = ''
  for (let p = 0; p < passes; p++) {
    const mx = (x1 + x2) / 2 + jit(rng, wob * 2)
    const my = (y1 + y2) / 2 + jit(rng, wob * 2)
    out += `<path d="M${f(x1 + jit(rng, 0.5))} ${f(y1 + jit(rng, 0.5))}Q${f(mx)} ${f(my)} ${f(x2 + jit(rng, 0.5))} ${f(y2 + jit(rng, 0.5))}" ${attrs(o, p)}/>`
  }
  return out
}

function curve(d: string, o: Opts = {}, rng: Rng): string {
  const passes = o.passes ?? 1
  let out = ''
  for (let p = 0; p < passes; p++) {
    out += `<path d="${d}" ${attrs(o, p)} transform="translate(${f(jit(rng, 0.7))} ${f(jit(rng, 0.7))})"/>`
  }
  return out
}

function circle(rng: Rng, cx: number, cy: number, r: number, o: Opts = {}): string {
  const passes = o.passes ?? 2
  let out = ''
  for (let p = 0; p < passes; p++) {
    const rad = r + jit(rng, 1.1)
    const start = rng() * Math.PI * 2
    const sweep = Math.PI * 2 * 1.06
    let d = ''
    for (let i = 0; i <= 32; i++) {
      const a = start + (sweep * i) / 32
      const rr = rad + jit(rng, 0.5)
      d += `${i === 0 ? 'M' : 'L'}${f(cx + Math.cos(a) * rr)} ${f(cy + Math.sin(a) * rr)}`
    }
    out += `<path d="${d}" ${attrs(o, p)}/>`
  }
  return out
}

function box(rng: Rng, x: number, y: number, w: number, h: number, o: Opts = {}): string {
  return (
    line(rng, x, y, x + w, y, o) +
    line(rng, x + w, y, x + w, y + h, o) +
    line(rng, x + w, y + h, x, y + h, o) +
    line(rng, x, y + h, x, y, o)
  )
}

export type RaceMotif = 'track' | 'stopwatch' | 'target' | 'trophy' | 'network' | 'radar'

export function pickMotif(seed: string, tracks: string[] = []): RaceMotif {
  if (tracks.includes('embodied') || tracks.includes('rl')) return 'track'
  if (tracks.includes('agent') || tracks.includes('llm')) return hashSeed(seed) % 2 ? 'network' : 'radar'
  if (tracks.includes('cv') || tracks.includes('multimodal')) return 'target'
  if (tracks.includes('aigc') || tracks.includes('speech')) return 'trophy'
  const pool: RaceMotif[] = ['stopwatch', 'target', 'network', 'trophy', 'track', 'radar']
  return pool[hashSeed(seed) % pool.length]
}

function drawStopwatch(rng: Rng): string {
  const cx = 182, cy = 106, r = 62
  let s = ''
  s += `<circle cx="${cx}" cy="${cy}" r="${r - 3}" fill="#f8f4ea" opacity="0.85"/>`
  s += circle(rng, cx, cy, r, { width: 1.6, opacity: 0.92 })
  s += circle(rng, cx, cy, r - 7, { width: 0.8, opacity: 0.45, color: PENCIL, passes: 1 })
  s += box(rng, cx - 12, 26, 24, 12, { width: 1.4 })
  s += line(rng, cx, 26, cx, 16, { width: 2.4 })
  s += line(rng, cx - 10, 16, cx + 10, 16, { width: 2.4 })
  s += curve(`M${cx - 44} 55 L${cx - 55} 42 L${cx - 47} 36 L${cx - 36} 47`, { width: 1.5 }, rng)
  s += curve(`M${cx + 44} 55 L${cx + 55} 42`, { width: 1.5 }, rng)
  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2
    const inner = i % 5 === 0 ? r - 17 : r - 12
    const outer = r - 9
    s += line(
      rng,
      cx + Math.cos(a) * inner,
      cy + Math.sin(a) * inner,
      cx + Math.cos(a) * outer,
      cy + Math.sin(a) * outer,
      { width: i % 5 === 0 ? 1.5 : 0.8, opacity: i % 5 === 0 ? 0.85 : 0.5, passes: 1, color: i % 5 === 0 ? INK : PENCIL }
    )
  }
  s += curve(`M${cx} ${cy} L${cx + 26} ${cy - 39}`, { width: 2.6, color: RED, opacity: 0.95, passes: 1 }, rng)
  s += curve(`M${cx} ${cy} L${cx - 29} ${cy + 18}`, { width: 2, color: INK, passes: 1 }, rng)
  s += circle(rng, cx, cy, 4.5, { width: 1.6, color: RED, fill: RED, passes: 1 })
  s += line(rng, 68, 174, 292, 174, { width: 0.9, color: FAINT, dash: '4 5', opacity: 0.7, passes: 1 })
  s += curve('M64 150 Q86 144 104 152 T142 151', { width: 1, color: PENCIL, opacity: 0.5 }, rng)
  s += curve('M234 148 Q256 140 282 149 T316 147', { width: 1, color: PENCIL, opacity: 0.5 }, rng)
  return s
}

function drawTarget(rng: Rng): string {
  const cx = 152, cy = 100
  let s = ''
  for (const [r, op] of [[70, 0.9], [54, 0.7], [38, 0.85], [22, 0.95]] as const) {
    s += circle(rng, cx, cy, r, { width: r === 22 ? 2 : 1.3, opacity: op })
  }
  s += `<circle cx="${cx}" cy="${cy}" r="11" fill="${RED}" fill-opacity="0.18"/>`
  s += circle(rng, cx, cy, 11, { width: 1.8, color: RED, opacity: 0.95, passes: 2 })
  s += line(rng, cx - 82, cy, cx + 82, cy, { width: 0.7, color: PENCIL, dash: '3 5', opacity: 0.55, passes: 1 })
  s += line(rng, cx, cy - 84, cx, cy + 84, { width: 0.7, color: PENCIL, dash: '3 5', opacity: 0.55, passes: 1 })
  // arrow hitting slightly off-center
  const ax = cx + 8, ay = cy - 7, tx = 318, ty = 28
  s += line(rng, ax, ay, tx, ty, { width: 2.2, color: INK, opacity: 0.95, passes: 1 })
  s += curve(`M${tx - 6} ${ty + 2} L${tx - 24} ${ty - 9} L${tx - 20} ${ty + 5} Z`, { width: 1.4, color: RED, fill: RED, opacity: 0.85 }, rng)
  s += curve(`M${tx - 13} ${ty + 6} L${tx - 30} ${ty - 4}`, { width: 1.4, color: RED }, rng)
  s += line(rng, ax - 6, ay + 6, ax + 6, ay - 6, { width: 1.6, color: RED, passes: 1 })
  // motion lines
  s += line(rng, 262, 68, 298, 52, { width: 1, color: PENCIL, opacity: 0.5, passes: 1 })
  s += line(rng, 252, 84, 290, 68, { width: 1, color: PENCIL, opacity: 0.45, passes: 1 })
  return s
}

function drawTrophy(rng: Rng): string {
  let s = ''
  // podium 2 - 1 - 3
  s += box(rng, 86, 126, 56, 40, { width: 1.2, opacity: 0.75 })
  s += box(rng, 148, 104, 66, 62, { width: 1.5, opacity: 0.95 })
  s += box(rng, 220, 138, 52, 28, { width: 1.2, opacity: 0.75 })
  s += `<rect x="148" y="104" width="66" height="62" fill="#df4726" fill-opacity="0.06"/>`
  s += `<text x="114" y="152" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="22" fill="${PENCIL}">2</text>`
  s += `<text x="181" y="140" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="28" fill="${RED}">1</text>`
  s += `<text x="246" y="158" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="20" fill="${PENCIL}">3</text>`
  // cup above podium 1
  s += curve('M161 52 L201 52 C200 76 192 86 181 86 C170 86 162 76 161 52 Z', { width: 1.6, fill: '#f7f2e6', passes: 2 }, rng)
  s += curve('M161 57 C148 54 147 71 163 72', { width: 1.4 }, rng)
  s += curve('M201 57 C214 54 215 71 199 72', { width: 1.4 }, rng)
  s += line(rng, 181, 86, 181, 97, { width: 1.6 })
  s += line(rng, 169, 98, 193, 98, { width: 2 })
  s += curve('M173 66 L178 71 L189 60', { width: 2, color: RED, passes: 1 }, rng)
  // confetti / sparks
  const sparks: [number, number, number, number][] = [
    [128, 40, 122, 30], [138, 30, 138, 20], [226, 40, 232, 30], [238, 52, 249, 46], [142, 76, 131, 73], [222, 76, 233, 73]
  ]
  for (const [x1, y1, x2, y2] of sparks) s += line(rng, x1, y1, x2, y2, { width: 1.8, color: RED, opacity: 0.85, passes: 1 })
  s += line(rng, 66, 167, 292, 167, { width: 1.4, opacity: 0.85 })
  return s
}

function drawTrack(rng: Rng): string {
  let s = ''
  // sweeping lanes
  s += curve('M26 148 C88 60 176 62 242 112 C272 135 304 140 336 134', { width: 1.3, opacity: 0.75 }, rng)
  s += curve('M26 164 C88 76 176 78 242 128 C272 151 304 156 336 150', { width: 1.3, opacity: 0.75 }, rng)
  s += curve('M26 132 C88 44 176 46 242 96 C272 119 304 124 336 118', { width: 0.9, color: PENCIL, dash: '5 6', opacity: 0.7 }, rng)
  // finish flag pole
  s += line(rng, 214, 18, 214, 152, { width: 2.2, passes: 2 })
  // waving flag with checkerboard
  const fx = 214, fy = 24, fw = 68, fh = 46
  s += `<path d="M${fx} ${fy} C${fx + 24} ${fy - 9} ${fx + 44} ${fy + 9} ${fx + fw} ${fy} L${fx + fw} ${fy + fh} C${fx + 44} ${fy + fh + 9} ${fx + 24} ${fy + fh - 9} ${fx} ${fy + fh} Z" fill="#faf7f0" stroke="${INK}" stroke-width="1.4"/>`
  const cols = 6, rows = 4
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if ((r + c) % 2 !== 0) continue
      const x = fx + (fw / cols) * c
      const y = fy + (fh / rows) * r + Math.sin((c / cols) * Math.PI) * -4 + (c / cols) * 3
      s += `<rect x="${f(x + 1)}" y="${f(y + 1)}" width="${f(fw / cols - 1)}" height="${f(fh / rows - 1)}" fill="${r === 0 && c === 0 ? RED : INK}" opacity="0.88" transform="rotate(${f(Math.sin(c) * 3)} ${f(x)} ${f(y)})"/>`
    }
  }
  // red flag marker + runner dot
  s += `<circle cx="104" cy="116" r="6" fill="${RED}"/>`
  s += circle(rng, 104, 116, 11, { width: 1.2, color: RED, opacity: 0.6, passes: 1 })
  s += curve('M64 174 L88 158 L108 162', { width: 1.8, color: RED }, rng)
  return s
}

function drawNetwork(rng: Rng): string {
  const nodes: [number, number, number][] = [
    [66, 62, 7], [68, 134, 6], [128, 44, 8], [136, 100, 11], [132, 152, 7],
    [206, 58, 8], [210, 116, 12], [206, 158, 6], [280, 82, 10], [286, 142, 8]
  ]
  const edges: [number, number, boolean][] = [
    [0, 2, false], [0, 3, true], [1, 3, false], [1, 4, false], [2, 3, false],
    [3, 5, true], [3, 6, true], [4, 6, false], [4, 7, false], [5, 8, true],
    [6, 8, true], [6, 9, false], [7, 9, false], [2, 5, false], [3, 7, false], [8, 9, false]
  ]
  let s = ''
  for (const [a, b, red] of edges) {
    const [x1, y1] = nodes[a], [x2, y2] = nodes[b]
    s += curve(`M${x1} ${y1} Q${f((x1 + x2) / 2)} ${f((y1 + y2) / 2 + (rng() - 0.5) * 18)} ${x2} ${y2}`, {
      width: red ? 1.8 : 1.05,
      color: red ? RED : INK,
      opacity: red ? 0.9 : 0.5,
      passes: 1
    }, rng)
  }
  for (let i = 0; i < nodes.length; i++) {
    const [x, y, r] = nodes[i]
    const hot = i === 3 || i === 6 || i === 8
    s += `<circle cx="${x}" cy="${y}" r="${r + 5}" fill="${hot ? RED : '#f3efe7'}" fill-opacity="${hot ? 0.12 : 0.9}"/>`
    s += circle(rng, x, y, r, { width: hot ? 1.8 : 1.3, color: hot ? RED : INK, opacity: 0.95, passes: 2 })
    if (r >= 9) s += circle(rng, x, y, r * 0.45, { width: 1, color: hot ? RED : PENCIL, passes: 1 })
  }
  s += `<text x="44" y="30" font-family="Consolas, monospace" font-size="10" letter-spacing="2" fill="${PENCIL}">NODE / GRAPH</text>`
  return s
}

function drawRadar(rng: Rng): string {
  const cx = 180, cy = 104
  let s = ''
  s += `<circle cx="${cx}" cy="${cy}" r="74" fill="#f8f4ea" fill-opacity="0.7"/>`
  for (const r of [26, 50, 74]) s += circle(rng, cx, cy, r, { width: r === 74 ? 1.5 : 1, opacity: 0.8, passes: r === 74 ? 2 : 1 })
  s += line(rng, cx - 84, cy, cx + 84, cy, { width: 0.9, color: PENCIL, opacity: 0.6, passes: 1 })
  s += line(rng, cx, cy - 84, cx, cy + 84, { width: 0.9, color: PENCIL, opacity: 0.6, passes: 1 })
  // sweep sector
  s += `<path d="M${cx} ${cy} L${cx + 40} ${cy - 62} A74 74 0 0 0 ${cx - 52} ${cy - 53} Z" fill="${RED}" fill-opacity="0.13"/>`
  s += line(rng, cx, cy, cx + 40, cy - 62, { width: 2, color: RED, passes: 1 })
  // blips
  const blips: [number, number, number][] = [[cx - 22, cy - 18, 4], [cx + 32, cy + 24, 5], [cx - 34, cy + 34, 3.5], [cx + 22, cy - 34, 3.5]]
  for (const [bx, by, br] of blips) {
    s += `<circle cx="${bx}" cy="${by}" r="${br}" fill="${RED}"/>`
    s += circle(rng, bx, by, br + 5, { width: 1, color: RED, opacity: 0.65, passes: 1 })
  }
  // compass ticks & N mark
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2
    const r1 = 78, r2 = i % 9 === 0 ? 86 : 81
    s += line(rng, cx + Math.cos(a) * r1, cy + Math.sin(a) * r1, cx + Math.cos(a) * r2, cy + Math.sin(a) * r2, { width: 1, passes: 1, opacity: 0.7 })
  }
  s += `<text x="${cx}" y="15" text-anchor="middle" font-family="Georgia, serif" font-size="14" font-style="italic" fill="${INK}">N</text>`
  return s
}

export function renderRaceArt(seed: string, tracks: string[] = [], motifHint?: RaceMotif, compact = false): string {
  const motif = motifHint || pickMotif(seed, tracks)
  const rng = mulberry32(hashSeed(`${motif}:${seed}`))
  let inner = ''
  if (motif === 'stopwatch') inner = drawStopwatch(rng)
  else if (motif === 'target') inner = drawTarget(rng)
  else if (motif === 'trophy') inner = drawTrophy(rng)
  else if (motif === 'track') inner = drawTrack(rng)
  else if (motif === 'network') inner = drawNetwork(rng)
  else inner = drawRadar(rng)

  // subtle background drafting grid marks
  let bg = ''
  for (let x = 40; x <= 320; x += 28) {
    bg += `<line x1="${x}" y1="8" x2="${x}" y2="12" stroke="${FAINT}" stroke-width="0.8"/>`
  }
  const viewBox = compact ? '40 8 286 172' : '0 0 360 190'
  return `<svg viewBox="${viewBox}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="手绘赛事插画" class="race-art-svg"><g>${bg}${inner}</g></svg>`
}

export interface RadarBlip {
  slug: string
  title: string
  days: number
  kind: 'signup' | 'end'
  status: string
}

export function renderHeroRadar(blips: RadarBlip[]): string {
  const rng = mulberry32(hashSeed('hero-radar-2026'))
  const cx = 258, cy = 226
  const rings = [58, 114, 172, 202]
  let out = ''
  // crosshair & rings
  for (let i = 0; i < rings.length; i++) {
    const r = rings[i]
    out += circle(rng, cx, cy, r, {
      width: i === 3 ? 1.6 : 1,
      color: i === 0 ? RED : INK,
      opacity: i === 0 ? 0.75 : i === 3 ? 0.85 : 0.42,
      passes: i === 3 ? 2 : 1,
      dash: i === 2 ? undefined : undefined
    })
  }
  out += line(rng, cx - 214, cy, cx + 214, cy, { width: 0.9, color: PENCIL, opacity: 0.45, dash: '3 5', passes: 1 })
  out += line(rng, cx, cy - 214, cx, cy + 214, { width: 0.9, color: PENCIL, opacity: 0.45, dash: '3 5', passes: 1 })

  // degree ticks around outer ring
  for (let i = 0; i < 72; i++) {
    const a = (i / 72) * Math.PI * 2
    const r1 = 204, r2 = i % 6 === 0 ? 214 : 208
    out += line(
      rng,
      cx + Math.cos(a) * r1,
      cy + Math.sin(a) * r1,
      cx + Math.cos(a) * r2,
      cy + Math.sin(a) * r2,
      { width: i % 6 === 0 ? 1.3 : 0.8, opacity: 0.6, passes: 1, color: INK }
    )
  }

  // sweep sector wash (static graceful arc)
  const a1 = -0.95, a2 = -0.42
  const x1 = cx + Math.cos(a1) * 200, y1 = cy + Math.sin(a1) * 200
  const x2 = cx + Math.cos(a2) * 200, y2 = cy + Math.sin(a2) * 200
  out += `<path d="M${cx} ${cy} L${f(x1)} ${f(y1)} A200 200 0 0 1 ${f(x2)} ${f(y2)} Z" fill="${RED}" fill-opacity="0.08"/>`
  out += line(rng, cx, cy, x2, y2, { width: 1.8, color: RED, opacity: 0.8, passes: 1 })

  // ring labels
  const labelStyle = `font-family="JetBrains Mono Variable, Consolas, monospace" font-size="9.5" letter-spacing="1" fill="${PENCIL}"`
  out += `<text x="${cx + 4}" y="${cy - 50}" ${labelStyle} fill="${RED}">≤7D</text>`
  out += `<text x="${cx + 4}" y="${cy - 106}" ${labelStyle}>≤30D</text>`
  out += `<text x="${cx + 4}" y="${cy - 164}" ${labelStyle}>≤90D</text>`
  out += `<text x="${cx + 4}" y="${cy - 196}" ${labelStyle}>180D</text>`

  // compass
  out += `<text x="${cx}" y="12" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="13" fill="${INK}">N</text>`
  out += `<text x="${cx}" y="448" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="13" fill="${INK}">S</text>`

  // plot real items: radius by deadline days, deterministic angle spread avoiding overlap clusters
  const plotted = blips.slice(0, 30)
  plotted.forEach((b, idx) => {
    const d = Math.max(0, b.days)
    const rMax = 196
    // piecewise map: 0-7d -> 8-54, 7-30d -> 58-110, 30-90d -> 114-168, >90 -> 172-196
    let r: number
    if (d <= 7) r = 10 + (d / 7) * 44
    else if (d <= 30) r = 58 + ((d - 7) / 23) * 52
    else if (d <= 90) r = 114 + ((d - 30) / 60) * 54
    else r = Math.min(rMax, 172 + ((d - 90) / 120) * 24)
    // golden-angle spiral distribution with hash offset for organic placement
    const angle = idx * 2.39996 + (hashSeed(b.slug) % 100) / 62
    const bx = cx + Math.cos(angle) * r
    const by = cy + Math.sin(angle) * r
    const isUrgent = d <= 7
    const color = b.status === 'ended' ? PENCIL : isUrgent || b.kind === 'signup' ? RED : OLIVE
    if (isUrgent) {
      out += `<circle cx="${f(bx)}" cy="${f(by)}" r="11" fill="${RED}" fill-opacity="0.13"/>`
    }
    out += `<circle cx="${f(bx)}" cy="${f(by)}" r="${isUrgent ? 4.2 : 3.2}" fill="${color}"/>`
    if (idx < 8) {
      // callout tag with index number for first few urgent items
      const lx = bx + (bx >= cx ? 12 : -12)
      const ly = by - 8
      const anchor = bx >= cx ? 'start' : 'end'
      out += `<line x1="${f(bx)}" y1="${f(by)}" x2="${f(lx)}" y2="${f(ly)}" stroke="${INK}" stroke-opacity="0.45" stroke-width="0.8"/>`
      out += `<text x="${f(lx + (bx >= cx ? 3 : -3))}" y="${f(ly + 3)}" text-anchor="${anchor}" font-family="Consolas, monospace" font-size="9" fill="${color}">${String(idx + 1).padStart(2, '0')}</text>`
    }
  })

  out += `<circle cx="${cx}" cy="${cy}" r="3.5" fill="${INK}"/>`
  // scale bar
  out += `<line x1="24" y1="424" x2="104" y2="424" stroke="${INK}" stroke-width="1.4"/>`
  out += `<line x1="24" y1="419" x2="24" y2="429" stroke="${INK}" stroke-width="1.4"/>`
  out += `<line x1="104" y1="419" x2="104" y2="429" stroke="${INK}" stroke-width="1.4"/>`
  out += `<text x="64" y="415" text-anchor="middle" ${labelStyle}>SCALE · 12H SYNC</text>`
  out += `<text x="492" y="420" text-anchor="end" font-family="Ma Shan Zheng, serif" font-size="16" fill="${RED}">截止越近，离靶心越近</text>`

  return `<svg viewBox="0 0 516 456" xmlns="http://www.w3.org/2000/svg" class="hero-radar-svg" role="img" aria-label="真实赛事截止分布雷达图：距离靶心越近表示截止越近">${out}</svg>`
}
