export type CoverTone = 'ink' | 'cream'

export interface CoverOptions {
  seed: string
  category: string
  tone?: CoverTone
}

type Rng = () => number
type Pt = [number, number]

const INK = '#3f3123'
const PENCIL = '#6b6257'
const ACCENT = '#c8452b'

function f(value: number): string {
  return (Math.round(value * 10) / 10).toString()
}

function hashSeed(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function jitter(rng: Rng, amount: number): number {
  return (rng() - 0.5) * 2 * amount
}

interface StrokeOptions {
  width?: number
  opacity?: number
  passes?: number
  wobble?: number
  color?: string
}

function strokeAttrs(options: StrokeOptions, pass: number): string {
  const width = options.width ?? 1.1
  const opacity = (options.opacity ?? 0.8) * (pass === 0 ? 1 : 0.5)
  const color = options.color ?? INK
  return `stroke="${color}" stroke-width="${f(width)}" stroke-opacity="${f(opacity)}" stroke-linecap="round" stroke-linejoin="round"`
}

function path(d: string, options: StrokeOptions, pass = 0): string {
  return `<path class="sk" pathLength="1" d="${d}" ${strokeAttrs(options, pass)}/>`
}

function sketchLine(
  rng: Rng,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  options: StrokeOptions = {}
): string {
  const { passes = 2, wobble = 1.5 } = options
  let out = ''
  for (let pass = 0; pass < passes; pass += 1) {
    const mx = (x1 + x2) / 2 + jitter(rng, wobble * 2.2)
    const my = (y1 + y2) / 2 + jitter(rng, wobble * 2.2)
    const sx = x1 + jitter(rng, wobble * 0.7)
    const sy = y1 + jitter(rng, wobble * 0.7)
    const ex = x2 + jitter(rng, wobble * 0.7)
    const ey = y2 + jitter(rng, wobble * 0.7)
    out += path(`M${f(sx)} ${f(sy)}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`, options, pass)
  }
  return out
}

function sketchCircle(
  rng: Rng,
  cx: number,
  cy: number,
  r: number,
  options: StrokeOptions = {}
): string {
  const { passes = 2, wobble = 1.3 } = options
  let out = ''
  for (let pass = 0; pass < passes; pass += 1) {
    const radius = r + jitter(rng, wobble)
    const start = rng() * Math.PI * 2
    const sweep = Math.PI * 2 * (1.03 + rng() * 0.12)
    const steps = 26
    let d = ''
    for (let i = 0; i <= steps; i += 1) {
      const angle = start + (sweep * i) / steps
      const rad = radius + jitter(rng, wobble * 0.55)
      const x = cx + Math.cos(angle) * rad
      const y = cy + Math.sin(angle) * rad
      d += `${i === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`
    }
    out += path(d, options, pass)
  }
  return out
}

function dashedCircle(
  rng: Rng,
  cx: number,
  cy: number,
  r: number,
  count: number,
  options: StrokeOptions = {}
): string {
  let out = ''
  for (let i = 0; i < count; i += 1) {
    const a0 = (i / count) * Math.PI * 2 + jitter(rng, 0.03)
    const a1 = a0 + ((Math.PI * 2) / count) * 0.45
    out += sketchLine(
      rng,
      cx + Math.cos(a0) * r,
      cy + Math.sin(a0) * r,
      cx + Math.cos(a1) * r,
      cy + Math.sin(a1) * r,
      { ...options, passes: 1, wobble: 0.5 }
    )
  }
  return out
}

function sketchRect(
  rng: Rng,
  x: number,
  y: number,
  w: number,
  h: number,
  options: StrokeOptions = {}
): string {
  return (
    sketchLine(rng, x, y, x + w, y, options) +
    sketchLine(rng, x + w, y, x + w, y + h, options) +
    sketchLine(rng, x + w, y + h, x, y + h, options) +
    sketchLine(rng, x, y + h, x, y, options)
  )
}

function smoothPath(points: Pt[]): string {
  if (points.length < 2) return ''
  let d = `M${f(points[0][0])} ${f(points[0][1])}`
  for (let i = 1; i < points.length - 1; i += 1) {
    const [x, y] = points[i]
    const [nx, ny] = points[i + 1]
    d += `Q${f(x)} ${f(y)} ${f((x + nx) / 2)} ${f((y + ny) / 2)}`
  }
  const last = points[points.length - 1]
  d += `L${f(last[0])} ${f(last[1])}`
  return d
}

function jitterPoints(rng: Rng, points: Pt[], amount: number): Pt[] {
  return points.map(([x, y]) => [x + jitter(rng, amount), y + jitter(rng, amount)])
}

function hatchLines(
  rng: Rng,
  x: number,
  y: number,
  w: number,
  h: number,
  angleDeg: number,
  gap: number,
  options: StrokeOptions
): string {
  const rad = (angleDeg * Math.PI) / 180
  const dx = Math.cos(rad)
  const dy = Math.sin(rad)
  const nx = -dy
  const ny = dx
  const corners: Pt[] = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h]
  ]
  const projections = corners.map(([px, py]) => px * nx + py * ny)
  const min = Math.min(...projections)
  const max = Math.max(...projections)
  let out = ''
  for (let t = min + gap / 2; t < max; t += gap * (0.75 + rng() * 0.5)) {
    const ox = nx * t
    const oy = ny * t
    let t0 = -Infinity
    let t1 = Infinity
    if (Math.abs(dx) > 1e-6) {
      const s0 = (x - ox) / dx
      const s1 = (x + w - ox) / dx
      t0 = Math.max(t0, Math.min(s0, s1))
      t1 = Math.min(t1, Math.max(s0, s1))
    } else if (ox < x || ox > x + w) {
      continue
    }
    if (Math.abs(dy) > 1e-6) {
      const s0 = (y - oy) / dy
      const s1 = (y + h - oy) / dy
      t0 = Math.max(t0, Math.min(s0, s1))
      t1 = Math.min(t1, Math.max(s0, s1))
    } else if (oy < y || oy > y + h) {
      continue
    }
    if (t1 <= t0) continue
    const trim = (t1 - t0) * rng() * 0.14
    const a0 = t0 + trim
    const a1 = t1 - (t1 - t0) * rng() * 0.1
    out += sketchLine(rng, ox + a0 * dx, oy + a0 * dy, ox + a1 * dx, oy + a1 * dy, {
      ...options,
      passes: 1
    })
  }
  return out
}

function hatchPolygon(
  rng: Rng,
  id: string,
  points: Pt[],
  angleDeg: number,
  gap: number,
  options: StrokeOptions
): string {
  const xs = points.map(([x]) => x)
  const ys = points.map(([, y]) => y)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  const w = Math.max(...xs) - x
  const h = Math.max(...ys) - y
  const polygon = points.map(([px, py]) => `${f(px)},${f(py)}`).join(' ')
  return `
    <clipPath id="${id}"><polygon points="${polygon}"/></clipPath>
    <g clip-path="url(#${id})">${hatchLines(rng, x, y, w, h, angleDeg, gap, options)}</g>
  `
}

function scribble(
  rng: Rng,
  x: number,
  y: number,
  width: number,
  options: { lines?: number; gap?: number; height?: number; opacity?: number; color?: string } = {}
): string {
  const { lines = 1, gap = 9, height = 5, opacity = 0.5, color = PENCIL } = options
  let out = ''
  for (let line = 0; line < lines; line += 1) {
    const yy = y + line * gap
    const w = width * (0.5 + rng() * 0.5)
    let d = `M${f(x)} ${f(yy)}`
    let px = x
    let up = true
    while (px < x + w) {
      const next = Math.min(px + 3 + rng() * 3.4, x + w)
      const ny = yy + (up ? -height * (0.45 + rng() * 0.7) : height * (0.15 + rng() * 0.45))
      d += `L${f(next)} ${f(ny)}`
      px = next
      up = !up
      if (rng() < 0.13) {
        px += 4 + rng() * 4
        d += `M${f(px)} ${f(yy)}`
      }
    }
    out += `<path class="sk" pathLength="1" d="${d}" stroke="${color}" stroke-width="0.7" stroke-opacity="${f(opacity)}" stroke-linecap="round" stroke-linejoin="round"/>`
  }
  return out
}

function arrow(
  rng: Rng,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  options: StrokeOptions = {}
): string {
  const head = 7
  const angle = Math.atan2(y2 - y1, x2 - x1)
  return (
    sketchLine(rng, x1, y1, x2, y2, options) +
    sketchLine(rng, x2, y2, x2 - Math.cos(angle - 0.45) * head, y2 - Math.sin(angle - 0.45) * head, {
      ...options,
      passes: 1
    }) +
    sketchLine(rng, x2, y2, x2 - Math.cos(angle + 0.45) * head, y2 - Math.sin(angle + 0.45) * head, {
      ...options,
      passes: 1
    })
  )
}

function label(x: number, y: number, text: string): string {
  return `<text class="sk-fill" x="${x}" y="${y}" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="9" fill="${PENCIL}" fill-opacity="0.75">${text}</text>`
}

function dot(cx: number, cy: number, r: number, color: string, opacity = 0.85): string {
  return `<circle class="sk-fill" cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${color}" fill-opacity="${opacity}"/>`
}

function group(delay: number, body: string): string {
  return `<g style="--d:${delay.toFixed(2)}s">${body}</g>`
}

function paper(
  id: string,
  rng: Rng,
  tone: CoverTone,
  seedNumber: number,
  blockColor: string
): string {
  const base = tone === 'cream' ? '#f6eeda' : '#f1e7d0'
  const edge = tone === 'cream' ? '#e3d6b8' : '#dccaa6'
  let ruled = ''
  for (let y = 46; y < 292; y += 26) {
    ruled += sketchLine(rng, 0, y + jitter(rng, 0.6), 400, y + jitter(rng, 0.6), {
      width: 0.5,
      opacity: 0.15,
      passes: 1,
      wobble: 0.5,
      color: INK
    })
  }
  const margin = sketchLine(rng, 44, 0, 46, 300, {
    width: 0.7,
    opacity: 0.3,
    passes: 1,
    wobble: 0.8,
    color: ACCENT
  })
  const spots = 2 + Math.floor(rng() * 3)
  let foxing = ''
  for (let i = 0; i < spots; i += 1) {
    foxing += `<circle cx="${f(rng() * 400)}" cy="${f(rng() * 300)}" r="${f(4 + rng() * 11)}" fill="#a8844f" fill-opacity="${f(0.05 + rng() * 0.06)}"/>`
  }
  const blockW = 118 + rng() * 70
  const blockH = 88 + rng() * 58
  const blockX = rng() > 0.5 ? 18 + rng() * 56 : 400 - blockW - 18 - rng() * 56
  const blockY = rng() > 0.5 ? 22 + rng() * 48 : 300 - blockH - 22 - rng() * 48
  const block = `<rect x="${f(blockX)}" y="${f(blockY)}" width="${f(blockW)}" height="${f(blockH)}" fill="${blockColor}" fill-opacity="0.8" transform="rotate(${f(jitter(rng, 5))} ${f(blockX + blockW / 2)} ${f(blockY + blockH / 2)})" style="mix-blend-mode:multiply"/>`

  const halfW = 86 + rng() * 46
  const halfH = 54 + rng() * 36
  const halfX = blockX > 200 ? 22 + rng() * 40 : 400 - halfW - 22 - rng() * 40
  const halfY = blockY > 150 ? 22 + rng() * 30 : 300 - halfH - 22 - rng() * 30
  const halftone = `<rect x="${f(halfX)}" y="${f(halfY)}" width="${f(halfW)}" height="${f(halfH)}" fill="url(#${id}-ht)" opacity="0.55" transform="rotate(${f(jitter(rng, 8))} ${f(halfX + halfW / 2)} ${f(halfY + halfH / 2)})"/>`

  const gridW = 78 + rng() * 34
  const gridH = 46 + rng() * 26
  const gridX = 24 + rng() * 250
  const gridY = 196 + rng() * 40
  let gridLines = ''
  for (let gx = 0; gx <= gridW; gx += 9) gridLines += `M${f(gridX + gx)} ${f(gridY)}V${f(gridY + gridH)}`
  for (let gy = 0; gy <= gridH; gy += 9) gridLines += `M${f(gridX)} ${f(gridY + gy)}H${f(gridX + gridW)}`
  const gridPatch = `<g opacity="0.3" transform="rotate(${f(jitter(rng, 4))} ${f(gridX + gridW / 2)} ${f(gridY + gridH / 2)})"><path d="${gridLines}" stroke="${INK}" stroke-width="0.4"/></g>`

  return `
    <defs>
      <radialGradient id="${id}-v" cx="0.5" cy="0.46" r="0.78">
        <stop offset="0.5" stop-color="${base}"/>
        <stop offset="1" stop-color="${edge}"/>
      </radialGradient>
      <filter id="${id}-g" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="3" seed="${seedNumber % 997}"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.28  0 0 0 0 0.18  0.85 0 0 0 -0.22"/>
      </filter>
      <pattern id="${id}-ht" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <circle cx="3.5" cy="3.5" r="1.5" fill="${INK}" fill-opacity="0.6"/>
      </pattern>
    </defs>
    <rect width="400" height="300" fill="url(#${id}-v)"/>
    <rect width="400" height="300" filter="url(#${id}-g)" opacity="0.5"/>
    ${foxing}
    <g style="--d:0s">${ruled}${margin}</g>
    ${block}
    ${halftone}
    ${gridPatch}
  `
}

function leaf(rng: Rng, x: number, y: number, len: number, angle: number): string {
  const tipX = x + Math.cos(angle) * len
  const tipY = y + Math.sin(angle) * len
  const nx = -Math.sin(angle)
  const ny = Math.cos(angle)
  const w = len * 0.32
  const midX = x + Math.cos(angle) * len * 0.45
  const midY = y + Math.sin(angle) * len * 0.45
  const outline = `M${f(x)} ${f(y)}Q${f(midX + nx * w)} ${f(midY + ny * w)} ${f(tipX)} ${f(tipY)}Q${f(midX - nx * w)} ${f(midY - ny * w)} ${f(x)} ${f(y)}`
  let out = path(outline, { width: 1.1, opacity: 0.8 })
  out += sketchLine(rng, x, y, tipX, tipY, { width: 0.8, opacity: 0.6, passes: 1, wobble: 1 })
  for (let i = 1; i <= 3; i += 1) {
    const t = i / 4
    const px = x + Math.cos(angle) * len * t
    const py = y + Math.sin(angle) * len * t
    const reach = len * 0.2 * (1 - t * 0.5)
    out += sketchLine(rng, px, py, px + Math.cos(angle + 0.9) * reach, py + Math.sin(angle + 0.9) * reach, {
      width: 0.6,
      opacity: 0.45,
      passes: 1,
      wobble: 0.8
    })
    out += sketchLine(rng, px, py, px + Math.cos(angle - 0.9) * reach, py + Math.sin(angle - 0.9) * reach, {
      width: 0.6,
      opacity: 0.45,
      passes: 1,
      wobble: 0.8
    })
  }
  return out
}

function pointOnPolyline(points: Pt[], t: number): { x: number; y: number; angle: number } {
  const lengths: number[] = []
  let total = 0
  for (let i = 0; i < points.length - 1; i += 1) {
    const len = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1])
    lengths.push(len)
    total += len
  }
  let target = Math.min(Math.max(t, 0), 1) * total
  for (let i = 0; i < lengths.length; i += 1) {
    if (target <= lengths[i] || i === lengths.length - 1) {
      const ratio = lengths[i] === 0 ? 0 : target / lengths[i]
      const [x1, y1] = points[i]
      const [x2, y2] = points[i + 1]
      return {
        x: x1 + (x2 - x1) * ratio,
        y: y1 + (y2 - y1) * ratio,
        angle: Math.atan2(y2 - y1, x2 - x1)
      }
    }
    target -= lengths[i]
  }
  const [x, y] = points[0]
  return { x, y, angle: 0 }
}

function botanical(rng: Rng, id: string): string {
  const startX = 58 + rng() * 60
  const endX = 276 + rng() * 72
  const span = endX - startX
  const stem: Pt[] = [
    [startX, 258],
    [startX + span * 0.28 + jitter(rng, 14), 208 + jitter(rng, 8)],
    [startX + span * 0.55 + jitter(rng, 14), 156 + jitter(rng, 8)],
    [startX + span * 0.8 + jitter(rng, 12), 104 + jitter(rng, 8)],
    [endX, 56 + jitter(rng, 10)]
  ]
  const stemPath = smoothPath(jitterPoints(rng, stem, 2.4))
  let out = group(
    0.08,
    path(stemPath, { width: 1.5, opacity: 0.85 }) +
      path(smoothPath(jitterPoints(rng, stem, 3)), { width: 1.1, opacity: 0.4 }, 1)
  )
  const count = 4 + Math.floor(rng() * 3)
  const anchors: Array<{ x: number; y: number }> = []
  for (let i = 0; i < count; i += 1) {
    const t = 0.18 + (i / (count - 1)) * 0.7 + jitter(rng, 0.04)
    const point = pointOnPolyline(stem, t)
    const side = i % 2 === 0 ? -1 : 1
    const angle = point.angle + side * (0.85 + rng() * 0.4) + jitter(rng, 0.1)
    const len = 34 + rng() * 22
    anchors.push({ x: point.x, y: point.y })
    out += group(0.22 + i * 0.13, leaf(rng, point.x, point.y, len, angle))
  }
  const focus = anchors[Math.floor(rng() * anchors.length)]
  const noteX = focus.x > 200 ? focus.x - 96 : focus.x + 40
  out += group(
    0.95,
    sketchCircle(rng, focus.x, focus.y, 30 + rng() * 10, { width: 1, opacity: 0.5, passes: 1, wobble: 2.4 }) +
      arrow(rng, noteX + 46, focus.y + 62, focus.x + (noteX > focus.x ? 14 : -14), focus.y + 18, {
        width: 0.9,
        opacity: 0.6,
        passes: 1
      }) +
      scribble(rng, noteX, focus.y + 72, 84, { lines: 2 })
  )
  return out
}

function cubeEdges(rng: Rng, cx: number, cy: number, size: number, options: StrokeOptions): string {
  const w = size * 0.866
  const T: Pt = [cx, cy - size]
  const UR: Pt = [cx + w, cy - size / 2]
  const LR: Pt = [cx + w, cy + size / 2]
  const B: Pt = [cx, cy + size]
  const LL: Pt = [cx - w, cy + size / 2]
  const UL: Pt = [cx - w, cy - size / 2]
  const C: Pt = [cx, cy]
  const edges: Array<[Pt, Pt]> = [
    [T, UR],
    [UR, LR],
    [LR, B],
    [B, LL],
    [LL, UL],
    [UL, T],
    [C, UR],
    [C, UL],
    [C, B]
  ]
  return edges
    .map(([a, b]) => sketchLine(rng, a[0], a[1], b[0], b[1], options))
    .join('')
}

function blocks(rng: Rng, id: string): string {
  const size = 44
  const baseX = 158
  const baseY = 186
  let out = ''
  const cubes: Array<[number, number, boolean]> = [
    [baseX, baseY, true],
    [baseX + size * 1.732, baseY, false],
    [baseX + size * 0.866, baseY - size * 1.5, true]
  ]
  cubes.forEach(([cx, cy, hatch], index) => {
    const w = size * 0.866
    const top: Pt[] = [
      [cx, cy - size],
      [cx + w, cy - size / 2],
      [cx, cy],
      [cx - w, cy - size / 2]
    ]
    const body = cubeEdges(rng, cx, cy, size, { width: 1.1, opacity: 0.8 })
    const shading = hatch
      ? hatchPolygon(rng, `${id}-c${index}`, top, 28, 6.5, { width: 0.6, opacity: 0.45, color: PENCIL })
      : ''
    out += group(0.12 + index * 0.18, body + shading)
  })
  const ticks = sketchLine(rng, 96, 256, 322, 256, { width: 0.9, opacity: 0.65, passes: 1 }) +
    sketchLine(rng, 96, 250, 96, 262, { width: 0.9, opacity: 0.65, passes: 1 }) +
    sketchLine(rng, 322, 250, 322, 262, { width: 0.9, opacity: 0.65, passes: 1 })
  out += group(0.8, ticks + scribble(rng, 176, 246, 70, {}))
  out += group(
    1.0,
    arrow(rng, 318, 96, 276, 120, { width: 0.9, opacity: 0.55, passes: 1 }) +
      scribble(rng, 262, 84, 96, { lines: 2 })
  )
  return out
}

function orrery(rng: Rng, id: string): string {
  const cx = 214
  const cy = 152
  const rings = [40, 78, 116]
  let out = group(0.1, sketchCircle(rng, cx, cy, rings[0], { width: 1.1, opacity: 0.75 }))
  out += group(0.3, dashedCircle(rng, cx, cy, rings[1], 26, { width: 0.8, opacity: 0.55, color: PENCIL }))
  out += group(0.5, sketchCircle(rng, cx, cy, rings[2], { width: 1.2, opacity: 0.7, passes: 1, wobble: 1.1 }))
  const angle = rng() * Math.PI * 2
  const planet = dot(cx + Math.cos(angle) * rings[2], cy + Math.sin(angle) * rings[2], 6, INK)
  const moonAngle = angle + 2.1
  const moon = dot(cx + Math.cos(moonAngle) * rings[1], cy + Math.sin(moonAngle) * rings[1], 4, ACCENT)
  out += `<g data-spin style="transform-origin:${cx}px ${cy}px">${planet}${moon}</g>`
  out += group(0.7, dot(cx, cy, 9, ACCENT, 0.9))
  let rays = ''
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2 + jitter(rng, 0.1)
    rays += sketchLine(rng, cx + Math.cos(a) * 14, cy + Math.sin(a) * 14, cx + Math.cos(a) * 21, cy + Math.sin(a) * 21, {
      width: 0.7,
      opacity: 0.5,
      passes: 1,
      wobble: 0.6,
      color: ACCENT
    })
  }
  out += group(0.85, rays)
  out += group(
    1.05,
    arrow(rng, 84, 92, 132, 118, { width: 0.9, opacity: 0.55, passes: 1 }) +
      scribble(rng, 62, 78, 86, { lines: 2 })
  )
  return out
}

function window(rng: Rng, id: string): string {
  const x = 58
  const y = 46
  const w = 286
  const h = 208
  const bar = y + 26
  let out = group(
    0.08,
    sketchRect(rng, x, y, w, h, { width: 1.2, opacity: 0.8 }) +
      sketchLine(rng, x, bar, x + w, bar, { width: 0.9, opacity: 0.6, passes: 1 })
  )
  out += group(
    0.35,
    sketchCircle(rng, x + 16, y + 13, 3.4, { width: 0.8, opacity: 0.6, passes: 1, wobble: 0.6 }) +
      sketchCircle(rng, x + 29, y + 13, 3.4, { width: 0.8, opacity: 0.6, passes: 1, wobble: 0.6 }) +
      dot(x + 42, y + 13, 3.2, ACCENT)
  )
  const heroW = 128
  const heroX = x + 20
  const heroY = bar + 18
  out += group(
    0.55,
    sketchRect(rng, heroX, heroY, heroW, 68, { width: 1, opacity: 0.7, passes: 1 }) +
      hatchPolygon(rng, `${id}-w`, [
        [heroX, heroY],
        [heroX + heroW, heroY],
        [heroX + heroW, heroY + 68],
        [heroX, heroY + 68]
      ], 38, 8, { width: 0.6, opacity: 0.4, color: PENCIL })
  )
  out += group(
    0.8,
    sketchRect(rng, x + w - 20 - 74, heroY, 74, 68, { width: 0.9, opacity: 0.55, passes: 1 }) +
      scribble(rng, heroX, heroY + 86, 150, { lines: 3, gap: 11 }) +
      scribble(rng, x + w - 94, heroY + 86, 70, { lines: 3, gap: 11 })
  )
  const caretX = heroX + heroW + 12 + rng() * 26
  out += group(1.05, `<rect class="sk-fill" x="${f(caretX)}" y="${f(heroY + 62)}" width="2.2" height="24" fill="${ACCENT}"/>`)
  out += group(
    1.2,
    arrow(rng, 316, 44, 284, 66, { width: 0.9, opacity: 0.55, passes: 1 })
  )
  return out
}

function tree(rng: Rng, id: string): string {
  const parts: string[] = []
  const tips: Pt[] = []
  const rootX = 168 + rng() * 64

  const branch = (x: number, y: number, angle: number, len: number, depth: number): void => {
    const x2 = x + Math.cos(angle) * len
    const y2 = y + Math.sin(angle) * len
    const mx = (x + x2) / 2 + jitter(rng, len * 0.14)
    const my = (y + y2) / 2 + jitter(rng, len * 0.14)
    parts.push(path(`M${f(x)} ${f(y)}Q${f(mx)} ${f(my)} ${f(x2)} ${f(y2)}`, { width: 1.1 + depth * 0.45, opacity: 0.82 }))
    if (depth === 0) {
      tips.push([x2, y2])
      return
    }
    const spread = 0.38 + rng() * 0.24
    branch(x2, y2, angle - spread, len * 0.72, depth - 1)
    branch(x2, y2, angle + spread * 0.92, len * 0.72, depth - 1)
  }

  branch(rootX, 272, -Math.PI / 2 + jitter(rng, 0.1), 78, 3)

  let ground = sketchLine(rng, rootX - 76, 272, rootX + 76, 272, { width: 1.1, opacity: 0.7 })
  for (let i = 0; i < 9; i += 1) {
    const gx = rootX - 66 + i * 16 + jitter(rng, 4)
    ground += sketchLine(rng, gx, 272, gx + jitter(rng, 3), 280 + rng() * 5, {
      width: 0.7,
      opacity: 0.45,
      passes: 1,
      wobble: 0.5
    })
  }

  let out = group(0.1, parts.join('') + ground)
  const highlight = Math.floor(rng() * tips.length)
  const nodes = tips
    .map(([x, y], index) =>
      index === highlight
        ? dot(x, y, 6, ACCENT)
        : sketchCircle(rng, x, y, 5, { width: 0.9, opacity: 0.65, passes: 1, wobble: 0.7 })
    )
    .join('')
  out += group(0.9, nodes)
  const [hx, hy] = tips[highlight]
  const side = hx > rootX ? 1 : -1
  out += group(
    1.1,
    sketchCircle(rng, hx, hy, 15, { width: 0.9, opacity: 0.5, passes: 1, wobble: 1.6 }) +
      arrow(rng, hx + side * 44, hy - 26, hx + side * 13, hy - 9, { width: 0.8, opacity: 0.55, passes: 1 }) +
      scribble(rng, side > 0 ? hx + 30 : hx - 104, hy - 40, 72, { lines: 1 })
  )
  out += group(1.25, scribble(rng, 60, 236, 78, { lines: 2 }))
  return out
}

function shell(rng: Rng, id: string): string {
  const cx = 196
  const cy = 160
  const points: Pt[] = []
  for (let a = 0; a <= 14.1; a += 0.2) {
    const r = 4 * Math.exp(0.228 * a)
    points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r])
  }
  let out = group(0.1, path(smoothPath(jitterPoints(rng, points, 0.8)), { width: 1.2, opacity: 0.8 }))
  let chambers = ''
  for (let i = 14; i < points.length; i += 7) {
    const [x, y] = points[i]
    chambers += sketchLine(rng, x, y, cx + (x - cx) * 0.74, cy + (y - cy) * 0.74, {
      width: 0.7,
      opacity: 0.45,
      passes: 1,
      wobble: 0.8
    })
  }
  out += group(0.7, chambers)
  out += group(
    1.0,
    arrow(rng, 318, 84, 286, 112, { width: 0.9, opacity: 0.55, passes: 1 }) +
      scribble(rng, 268, 70, 92, { lines: 2 })
  )
  return out
}

const BLOCKS: Record<string, string> = {
  学习笔记: '#3554d1',
  构建: '#ec7a2e',
  产品: '#ec7fa5',
  站点: '#efc23a',
  算法笔记: '#df4726'
}

const MOTIFS: Record<string, (rng: Rng, id: string) => string> = {
  学习笔记: botanical,
  构建: blocks,
  产品: orrery,
  站点: window,
  算法笔记: tree
}

export function renderCover({ seed, category, tone = 'ink' }: CoverOptions): string {
  const seedNumber = hashSeed(seed)
  const rng = mulberry32(seedNumber)
  const id = `cv${seedNumber.toString(36)}`
  const motif = MOTIFS[category] ?? shell
  const art = motif(rng, id)
  const mirror = rng() > 0.5
  const rotate = jitter(rng, 4)
  const scale = 0.95 + rng() * 0.12
  const transform = `translate(200 150) ${mirror ? 'scale(-1 1) ' : ''}rotate(${f(rotate)}) scale(${f(scale)}) translate(-200 -150)`
  const corners: Array<[number, number]> = [
    [306, 268],
    [58, 62],
    [300, 40]
  ]
  const [lx, ly] = corners[Math.floor(rng() * corners.length)]
  const plate = label(lx, ly, `${rng() > 0.5 ? 'fig.' : 'Pl.'} ${1 + Math.floor(rng() * 9)}`)
  const blockColor = BLOCKS[category] ?? '#3554d1'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" fill="none" role="img" aria-hidden="true">${paper(id, rng, tone, seedNumber, blockColor)}<g transform="${transform}">${art}</g>${plate}</svg>`
}
