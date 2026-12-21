type Rng = () => number
type Pt = [number, number]

const CREAM = '#f1eadb'

function f(value: number): string {
  return (Math.round(value * 10) / 10).toString()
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

interface Stroke {
  width?: number
  opacity?: number
  passes?: number
  wobble?: number
}

function strokeAttrs(options: Stroke, pass: number): string {
  const width = options.width ?? 1.1
  const opacity = (options.opacity ?? 0.8) * (pass === 0 ? 1 : 0.5)
  return `stroke="${CREAM}" stroke-width="${f(width)}" stroke-opacity="${f(opacity)}" stroke-linecap="round" stroke-linejoin="round"`
}

function line(rng: Rng, x1: number, y1: number, x2: number, y2: number, options: Stroke = {}): string {
  const { passes = 2, wobble = 1.4 } = options
  let out = ''
  for (let pass = 0; pass < passes; pass += 1) {
    const mx = (x1 + x2) / 2 + jitter(rng, wobble * 2)
    const my = (y1 + y2) / 2 + jitter(rng, wobble * 2)
    const sx = x1 + jitter(rng, wobble * 0.6)
    const sy = y1 + jitter(rng, wobble * 0.6)
    const ex = x2 + jitter(rng, wobble * 0.6)
    const ey = y2 + jitter(rng, wobble * 0.6)
    out += `<path d="M${f(sx)} ${f(sy)}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}" ${strokeAttrs(options, pass)}/>`
  }
  return out
}

function circle(rng: Rng, cx: number, cy: number, r: number, options: Stroke = {}): string {
  const { passes = 2, wobble = 1.2 } = options
  let out = ''
  for (let pass = 0; pass < passes; pass += 1) {
    const radius = r + jitter(rng, wobble)
    const start = rng() * Math.PI * 2
    const sweep = Math.PI * 2 * (1.03 + rng() * 0.1)
    const steps = 28
    let d = ''
    for (let i = 0; i <= steps; i += 1) {
      const angle = start + (sweep * i) / steps
      const rad = radius + jitter(rng, wobble * 0.5)
      d += `${i === 0 ? 'M' : 'L'}${f(cx + Math.cos(angle) * rad)} ${f(cy + Math.sin(angle) * rad)}`
    }
    out += `<path d="${d}" ${strokeAttrs(options, pass)}/>`
  }
  return out
}

function rect(rng: Rng, x: number, y: number, w: number, h: number, options: Stroke = {}): string {
  return (
    line(rng, x, y, x + w, y, options) +
    line(rng, x + w, y, x + w, y + h, options) +
    line(rng, x + w, y + h, x, y + h, options) +
    line(rng, x, y + h, x, y, options)
  )
}

function hatchRect(
  rng: Rng,
  x: number,
  y: number,
  w: number,
  h: number,
  angleDeg: number,
  gap: number,
  options: Stroke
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
  for (let t = min + gap / 2; t < max; t += gap * (0.8 + rng() * 0.4)) {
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
    const trim = (t1 - t0) * rng() * 0.12
    out += line(rng, ox + (t0 + trim) * dx, oy + (t0 + trim) * dy, ox + t1 * dx, oy + t1 * dy, {
      ...options,
      passes: 1,
      wobble: 0.6
    })
  }
  return out
}

function scribble(rng: Rng, x: number, y: number, width: number, lines = 1): string {
  let out = ''
  for (let l = 0; l < lines; l += 1) {
    const yy = y + l * 12
    const w = width * (0.55 + rng() * 0.45)
    let d = `M${f(x)} ${f(yy)}`
    let px = x
    let up = true
    while (px < x + w) {
      const next = Math.min(px + 4 + rng() * 4, x + w)
      const ny = yy + (up ? -5 * (0.5 + rng() * 0.7) : 2 * (0.2 + rng() * 0.5))
      d += `L${f(next)} ${f(ny)}`
      px = next
      up = !up
      if (rng() < 0.14) {
        px += 5 + rng() * 5
        d += `M${f(px)} ${f(yy)}`
      }
    }
    out += `<path d="${d}" stroke="${CREAM}" stroke-width="0.8" stroke-opacity="0.45" stroke-linecap="round" stroke-linejoin="round"/>`
  }
  return out
}

function temple(rng: Rng, x: number, y: number, w: number, h: number): string {
  const out: string[] = []
  const stepH = 10

  for (let i = 0; i < 3; i += 1) {
    const stepW = w * (0.86 + i * 0.07)
    const stepX = x + (w - stepW) / 2
    const stepY = y - i * stepH
    out.push(line(rng, stepX, stepY, stepX + stepW, stepY, { width: 1.3 }))
    out.push(line(rng, stepX, stepY, stepX, stepY + stepH, { width: 1, passes: 1 }))
    out.push(line(rng, stepX + stepW, stepY, stepX + stepW, stepY + stepH, { width: 1, passes: 1 }))
  }

  const colBottom = y - 3 * stepH
  const colH = h * 0.48
  const colTop = colBottom - colH
  const count = 6
  const span = w * 0.8
  const startX = x + (w - span) / 2
  const cell = span / count
  const shaft = cell * 0.56

  for (let i = 0; i < count; i += 1) {
    const cx = startX + i * cell + (cell - shaft) / 2
    out.push(rect(rng, cx - 3, colBottom - 7, shaft + 6, 7, { width: 1, passes: 1 }))
    out.push(line(rng, cx, colBottom - 7, cx + 1.6, colTop + 9, { width: 1.2 }))
    out.push(line(rng, cx + shaft, colBottom - 7, cx + shaft - 1.6, colTop + 9, { width: 1.2 }))
    out.push(line(rng, cx + shaft * 0.34, colBottom - 9, cx + shaft * 0.36, colTop + 11, { width: 0.6, opacity: 0.5, passes: 1 }))
    out.push(line(rng, cx + shaft * 0.66, colBottom - 9, cx + shaft * 0.64, colTop + 11, { width: 0.6, opacity: 0.5, passes: 1 }))
    out.push(rect(rng, cx - 2, colTop, shaft + 4, 9, { width: 1, passes: 1 }))
    out.push(hatchRect(rng, cx + shaft * 0.58, colTop + 11, shaft * 0.36, colH - 22, 0, 4.2, { width: 0.5, opacity: 0.42 }))
  }

  const entY = colTop - 9
  out.push(line(rng, startX - 8, entY, startX + span + 8, entY, { width: 1.3 }))
  out.push(line(rng, startX - 8, entY - 15, startX + span + 8, entY - 15, { width: 1 }))
  for (let dx = startX - 4; dx < startX + span + 4; dx += 9) {
    out.push(line(rng, dx, entY - 3, dx, entY - 10, { width: 0.7, opacity: 0.55, passes: 1, wobble: 0.4 }))
  }
  out.push(line(rng, startX - 15, entY - 23, startX + span + 15, entY - 23, { width: 1.4 }))

  const pedBase = entY - 23
  const pedH = h * 0.2
  const apexX = x + w / 2
  const apexY = pedBase - pedH
  out.push(line(rng, startX - 15, pedBase, apexX, apexY, { width: 1.4 }))
  out.push(line(rng, startX + span + 15, pedBase, apexX, apexY, { width: 1.4 }))
  out.push(line(rng, startX + 6, pedBase - 3, apexX, apexY + 13, { width: 0.9, opacity: 0.6, passes: 1 }))
  out.push(line(rng, startX + span - 6, pedBase - 3, apexX, apexY + 13, { width: 0.9, opacity: 0.6, passes: 1 }))
  out.push(circle(rng, apexX, pedBase - pedH * 0.36, pedH * 0.15, { width: 0.9, opacity: 0.7, passes: 1 }))

  for (let gx = x - 30; gx < x + w + 30; gx += 13) {
    out.push(line(rng, gx, y + 8, gx + 9, y + 8, { width: 0.6, opacity: 0.35, passes: 1, wobble: 0.4 }))
  }

  return out.join('')
}

export function renderFooterBackdrop(seed = 20261221): string {
  const rng = mulberry32(seed)
  const art = temple(rng, 1230, 730, 460, 320)
  const notes = scribble(rng, 1150, 402, 110, 1)
  const plate = `<text x="1206" y="384" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="15" fill="${CREAM}" fill-opacity="0.38">Pl. XII</text>`

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 700" preserveAspectRatio="xMaxYMax slice" fill="none" aria-hidden="true">
    <defs>
      <pattern id="bd-ht" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <circle cx="7" cy="7" r="2.6" fill="${CREAM}" fill-opacity="0.16"/>
      </pattern>
      <pattern id="bd-ht2" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <circle cx="4.5" cy="4.5" r="2.2" fill="${CREAM}" fill-opacity="0.2"/>
      </pattern>
      <pattern id="bd-grid" width="12" height="12" patternUnits="userSpaceOnUse">
        <path d="M12 0H0V12" stroke="${CREAM}" stroke-opacity="0.14" stroke-width="0.6"/>
      </pattern>
      <linearGradient id="bd-scrim" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="#0d1c15" stop-opacity="0.95"/>
        <stop offset="0.45" stop-color="#0d1c15" stop-opacity="0.7"/>
        <stop offset="1" stop-color="#0d1c15" stop-opacity="0.28"/>
      </linearGradient>
    </defs>
    <circle cx="1290" cy="150" r="200" fill="url(#bd-ht)"/>
    <circle cx="1290" cy="150" r="122" fill="url(#bd-ht2)"/>
    <rect x="860" y="372" width="270" height="190" fill="#3554d1" fill-opacity="0.22" transform="rotate(-4 995 467)"/>
    <rect x="1180" y="236" width="210" height="150" fill="#ec7a2e" fill-opacity="0.15" transform="rotate(5 1285 311)"/>
    <rect x="1410" y="410" width="130" height="230" fill="#efc23a" fill-opacity="0.13" transform="rotate(-2 1475 525)"/>
    <rect x="730" y="530" width="150" height="110" fill="#ec7fa5" fill-opacity="0.14" transform="rotate(6 805 585)"/>
    <rect x="640" y="560" width="230" height="130" fill="url(#bd-grid)" transform="rotate(-3 755 625)"/>
    <g opacity="0.4">${art}</g>
    ${notes}
    ${plate}
    <rect width="1600" height="700" fill="url(#bd-scrim)"/>
  </svg>`
}
