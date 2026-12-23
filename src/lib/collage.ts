type Rng = () => number

const INK = '#241e17'
const PENCIL = '#6b6154'
const FAINT = '#a89d8b'
const RED = '#df4726'
const RED_DEEP = '#b73519'
const OLIVE = '#506049'
const PAPER = '#f3efe7'
const PAPER_CARD = '#fbf8f1'
const PAPER_WARM = '#ece4d4'

function f(v: number): string {
  return (Math.round(v * 100) / 100).toString()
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

function esc(s: string): string {
  return s
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
}

interface LineOpts {
  width?: number
  opacity?: number
  color?: string
  dash?: string
  passes?: number
}

function lineAttrs(o: LineOpts, pass: number): string {
  const w = (o.width ?? 1) * (pass === 0 ? 1 : 0.7)
  const op = (o.opacity ?? 0.85) * (pass === 0 ? 1 : 0.45)
  const dash = o.dash ? ` stroke-dasharray="${o.dash}"` : ''
  return `fill="none" stroke="${o.color ?? INK}" stroke-width="${f(w)}" stroke-opacity="${f(op)}" stroke-linecap="round" stroke-linejoin="round"${dash}`
}

function skLine(rng: Rng, x1: number, y1: number, x2: number, y2: number, o: LineOpts = {}): string {
  const passes = o.passes ?? 1
  let out = ''
  for (let p = 0; p < passes; p++) {
    const mx = (x1 + x2) / 2 + jit(rng, 0.8)
    const my = (y1 + y2) / 2 + jit(rng, 0.8)
    out += `<path d="M${f(x1 + jit(rng, 0.3))} ${f(y1 + jit(rng, 0.3))}Q${f(mx)} ${f(my)} ${f(x2 + jit(rng, 0.3))} ${f(y2 + jit(rng, 0.3))}" ${lineAttrs(o, p)}/>`
  }
  return out
}

function skCircle(rng: Rng, cx: number, cy: number, r: number, o: LineOpts = {}): string {
  const passes = o.passes ?? 1
  let out = ''
  for (let p = 0; p < passes; p++) {
    const start = rng() * Math.PI * 2
    const sweep = Math.PI * 2 * (1.02 + rng() * 0.05)
    const rr = r + jit(rng, 0.45)
    let d = ''
    for (let i = 0; i <= 40; i++) {
      const a = start + (sweep * i) / 40
      const rad = rr + jit(rng, 0.3)
      d += `${i === 0 ? 'M' : 'L'}${f(cx + Math.cos(a) * rad)} ${f(cy + Math.sin(a) * rad)}`
    }
    out += `<path d="${d}" ${lineAttrs(o, p)}/>`
  }
  return out
}

function decklePolygon(rng: Rng, x: number, y: number, w: number, h: number, amt = 2.4): string {
  const pts: Array<[number, number]> = []
  const pushEdge = (x0: number, y0: number, x1: number, y1: number) => {
    const len = Math.hypot(x1 - x0, y1 - y0)
    const steps = Math.max(4, Math.round(len / 11))
    for (let i = 0; i < steps; i++) {
      const t = i / steps
      pts.push([x0 + (x1 - x0) * t + jit(rng, amt), y0 + (y1 - y0) * t + jit(rng, amt)])
    }
  }
  pushEdge(x, y, x + w, y)
  pushEdge(x + w, y, x + w, y + h)
  pushEdge(x + w, y + h, x, y + h)
  pushEdge(x, y + h, x, y)
  return pts.map(([px, py]) => `${f(px)},${f(py)}`).join(' ')
}

function arrowHead(x1: number, y1: number, x2: number, y2: number, size = 7, color = INK): string {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const p1x = x2 - Math.cos(a - 0.42) * size
  const p1y = y2 - Math.sin(a - 0.42) * size
  const p2x = x2 - Math.cos(a + 0.42) * size
  const p2y = y2 - Math.sin(a + 0.42) * size
  return `<path d="M${f(p1x)} ${f(p1y)}L${f(x2)} ${f(y2)}L${f(p2x)} ${f(p2y)}" fill="none" stroke="${color}" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"/>`
}

interface Ctx {
  p: string
  rng: Rng
}

function defs(ctx: Ctx): string {
  const { p, rng } = ctx
  // Sparse paper-fleck mask for seal: mostly white, tiny organic holes
  let flecks = `<rect x="-200" y="-200" width="800" height="800" fill="#fff"/>`
  for (let i = 0; i < 260; i++) {
    const fx = (rng() - 0.5) * 150
    const fy = (rng() - 0.5) * 150
    const fr = rng() < 0.88 ? 0.22 + rng() * 0.45 : 0.8 + rng() * 0.45
    flecks += `<circle cx="${f(fx)}" cy="${f(fy)}" r="${f(fr)}" fill="#000" fill-opacity="${f(0.35 + rng() * 0.45)}"/>`
  }
  return `<defs>
    <radialGradient id="${p}-vig" cx="0.48" cy="0.44" r="0.76">
      <stop offset="0.4" stop-color="${PAPER}"/>
      <stop offset="1" stop-color="#ece5d7"/>
    </radialGradient>
    <radialGradient id="${p}-orb" cx="0.35" cy="0.3" r="0.74">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#ffffff" stop-opacity="0.32"/>
      <stop offset="1" stop-color="#ffffff" stop-opacity="1"/>
    </radialGradient>
    <filter id="${p}-grain" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" seed="19"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.32  0 0 0 0 0.26  0 0 0 0 0.18  0.65 0 0 0 -0.2"/>
    </filter>
    <filter id="${p}-shadow" x="-12%" y="-12%" width="124%" height="128%">
      <feDropShadow dx="1.2" dy="2.6" stdDeviation="2.6" flood-color="#3a2c1c" flood-opacity="0.13"/>
    </filter>
    <filter id="${p}-seal-rough" x="-8%" y="-8%" width="116%" height="116%">
      <feTurbulence type="fractalNoise" baseFrequency="0.16" numOctaves="3" seed="31" result="warp"/>
      <feDisplacementMap in="SourceGraphic" in2="warp" scale="2.6" result="disp"/>
    </filter>
    <mask id="${p}-seal-mask" maskUnits="userSpaceOnUse" x="-90" y="-90" width="180" height="180">
      ${flecks}
    </mask>
    <linearGradient id="${p}-fluteShade" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${INK}" stop-opacity="0"/>
      <stop offset="0.42" stop-color="${INK}" stop-opacity="0.11"/>
      <stop offset="0.76" stop-color="${INK}" stop-opacity="0.28"/>
      <stop offset="1" stop-color="${INK}" stop-opacity="0.06"/>
    </linearGradient>
    <pattern id="${p}-ht" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
      <circle cx="1.7" cy="1.7" r="0.62" fill="${INK}" fill-opacity="0.5"/>
    </pattern>
    <pattern id="${p}-grid" width="12" height="12" patternUnits="userSpaceOnUse">
      <path d="M12 0H0V12" fill="none" stroke="${PENCIL}" stroke-opacity="0.24" stroke-width="0.45"/>
    </pattern>
    <mask id="${p}-m-orb" maskUnits="objectBoundingBox">
      <rect width="1" height="1" fill="url(#${p}-orb)"/>
    </mask>
  </defs>`
}

function hatchRect(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  angleDeg: number,
  gap: number,
  o: LineOpts,
  clipPathD?: string
): string {
  const { rng, p } = ctx
  const id = `${p}-h${Math.round(rng() * 1e8)}`
  const rad = (angleDeg * Math.PI) / 180
  const dx = Math.cos(rad)
  const dy = Math.sin(rad)
  const nx = -dy
  const ny = dx
  const corners: Array<[number, number]> = [
    [x, y],
    [x + w, y],
    [x + w, y + h],
    [x, y + h]
  ]
  const proj = corners.map(([px, py]) => px * nx + py * ny)
  const min = Math.min(...proj)
  const max = Math.max(...proj)
  let d = ''
  for (let t = min; t < max; t += gap) {
    const ox = nx * t
    const oy = ny * t
    let t0 = -Infinity
    let t1 = Infinity
    if (Math.abs(dx) > 1e-6) {
      t0 = Math.max(t0, Math.min((x - ox) / dx, (x + w - ox) / dx))
      t1 = Math.min(t1, Math.max((x - ox) / dx, (x + w - ox) / dx))
    }
    if (Math.abs(dy) > 1e-6) {
      t0 = Math.max(t0, Math.min((y - oy) / dy, (y + h - oy) / dy))
      t1 = Math.min(t1, Math.max((y - oy) / dy, (y + h - oy) / dy))
    }
    if (t1 > t0) d += `M${f(ox + t0 * dx)} ${f(oy + t0 * dy)}L${f(ox + t1 * dx)} ${f(oy + t1 * dy)}`
  }
  const shape = clipPathD ? `<path d="${clipPathD}"/>` : `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}"/>`
  return `<clipPath id="${id}">${shape}</clipPath><path d="${d}" clip-path="url(#${id})" ${lineAttrs(o, 0)}/>`
}

/* Classical Doric capital and fluted shaft fragment, engraved in cross-hatching */
function columnFragment(ctx: Ctx, cx: number, topY: number, w: number, height: number): string {
  const { rng } = ctx
  const halfTop = w / 2
  const shaftHalf = w * 0.355
  const abacusH = w * 0.105
  const echinusH = w * 0.15
  const neckY = topY + abacusH + echinusH
  const botY = topY + height
  const shaftX = cx - shaftHalf
  const shaftW = shaftHalf * 2
  const shaftH = botY - neckY

  const abacusPts = `${f(cx - halfTop)},${f(topY)} ${f(cx + halfTop)},${f(topY)} ${f(cx + halfTop - 5)},${f(topY + abacusH)} ${f(cx - halfTop + 5)},${f(topY + abacusH)}`
  const echinusD = `M${f(cx - halfTop + 6)} ${f(topY + abacusH)}C${f(cx - shaftHalf * 1.32)} ${f(topY + abacusH + echinusH * 0.55)} ${f(cx - shaftHalf * 1.14)} ${f(neckY - 8)} ${f(cx - shaftHalf)} ${f(neckY)}L${f(cx + shaftHalf)} ${f(neckY)}C${f(cx + shaftHalf * 1.14)} ${f(neckY - 8)} ${f(cx + shaftHalf * 1.32)} ${f(topY + abacusH + echinusH * 0.55)} ${f(cx + halfTop - 6)} ${f(topY + abacusH)}Z`

  let out = `<g>`
  // halftone cast shadow wedge behind right flank of shaft
  out += `<path d="M${f(shaftX + shaftW)} ${f(neckY)}L${f(shaftX + shaftW + shaftHalf * 0.42)} ${f(neckY + 12)}L${f(shaftX + shaftW + shaftHalf * 0.42)} ${f(botY)}L${f(shaftX + shaftW)} ${f(botY)}Z" fill="url(#${ctx.p}-ht)" opacity="0.32"/>`

  // shaft paper base
  out += `<rect x="${f(shaftX)}" y="${f(neckY)}" width="${f(shaftW)}" height="${f(shaftH)}" fill="${PAPER_CARD}" fill-opacity="0.55"/>`

  // engraved cylinder hatching: spacing and opacity grow toward right flank
  // concave flutes with smooth concave tonal gradient per channel and bright stone fillets between
  const flutes = 6
  const fw = shaftW / flutes
  for (let i = 0; i < flutes; i++) {
    const fx = shaftX + i * fw
    const t = i / (flutes - 1)
    out += `<rect x="${f(fx + 2.2)}" y="${f(neckY + 5)}" width="${f(fw - 4.4)}" height="${f(shaftH - 5)}" fill="url(#${ctx.p}-fluteShade)" opacity="${f(0.45 + t * 0.85)}"/>`
    // fine vertical engraving lines inside the hollow (denser on shaded right side)
    let groove = ''
    for (let k = 1; k <= 4; k++) {
      const gx = fx + 3 + (k / 5) * (fw - 6)
      const op = (0.08 + (k / 4) * 0.22) * (0.5 + t * 0.8)
      groove += `<line x1="${f(gx)}" y1="${f(neckY + 8)}" x2="${f(gx)}" y2="${f(botY)}" stroke="${INK}" stroke-width="0.45" stroke-opacity="${f(op)}"/>`
    }
    out += groove
    // crisp arris line separating flutes, bright paper fillet strip beside it
    out += skLine(rng, fx + 1.2, neckY + 2, fx + 1.2, botY, { width: 0.95, opacity: 0.78, color: INK })
    out += `<line x1="${f(fx + 2.5)}" y1="${f(neckY + 6)}" x2="${f(fx + 2.5)}" y2="${f(botY)}" stroke="${PAPER_CARD}" stroke-width="1.6" stroke-opacity="0.92"/>`
  }
  // cylinder cast shadow on far right 22% (cross-hatch masked smoothly)
  out += `<rect x="${f(cx + shaftHalf * 0.78)}" y="${f(neckY)}" width="${f(shaftHalf * 0.22)}" height="${f(shaftH)}" fill="url(#${ctx.p}-ht)" opacity="0.45"/>`
  out += hatchRect(ctx, cx + shaftHalf * 0.62, neckY, shaftHalf * 0.38, shaftH, -26, 4.2, { width: 0.45, opacity: 0.22, color: INK })

  out += skLine(rng, shaftX, neckY, shaftX, botY, { width: 1.25, opacity: 0.9, passes: 2 })
  out += skLine(rng, shaftX + shaftW, neckY, shaftX + shaftW, botY, { width: 1.35, opacity: 0.94, passes: 2 })

  // necking rings (curved slightly to follow cylinder)
  for (let k = 0; k < 3; k++) {
    const yy = neckY - 2 - k * 3.2
    const spread = shaftHalf * (1 + k * 0.012)
    out += `<path d="M${f(cx - spread)} ${f(yy)}Q${f(cx)} ${f(yy + 3)} ${f(cx + spread)} ${f(yy)}" ${lineAttrs({ width: k === 0 ? 1.15 : 0.7, opacity: 0.82 }, 0)}/>`
  }

  // echinus curved molding: paper fill + radiating fan lines + bowed annulets
  out += `<path d="${echinusD}" fill="${PAPER_CARD}"/>`
  let fan = ''
  for (let j = -16; j <= 16; j++) {
    const u = j / 16
    const xt = cx + u * (halfTop - 8)
    const yt = topY + abacusH
    const xb = cx + u * shaftHalf * 1.03
    fan += `M${f(xt)} ${f(yt + 1)}Q${f((xt + xb) / 2 + u * 6)} ${f((yt + neckY) / 2)} ${f(xb)} ${f(neckY - 2)}`
  }
  out += `<path d="${fan}" stroke="${INK}" stroke-width="0.45" stroke-opacity="0.22" fill="none" clip-path="url(#${ctx.p}-ech-${Math.round(cx)})"/>`
  out += `<clipPath id="${ctx.p}-ech-${Math.round(cx)}"><path d="${echinusD}"/></clipPath>`
  out += `<g clip-path="url(#${ctx.p}-ech-${Math.round(cx)})">${hatchRect(ctx, cx + shaftHalf * 0.2, topY + abacusH, halfTop, echinusH, -70, 3, { width: 0.5, opacity: 0.28, color: INK })}</g>`
  for (const t of [0.18, 0.5, 0.84]) {
    const yy = topY + abacusH + echinusH * t
    const spread = shaftHalf + (halfTop - 7 - shaftHalf) * Math.pow(t, 1.3)
    const bow = 4 * (1 - t * 0.5)
    out += `<path d="M${f(cx - spread)} ${f(yy)}Q${f(cx)} ${f(yy + bow * 1.8)} ${f(cx + spread)} ${f(yy)}" ${lineAttrs({ width: t === 0.5 ? 0.65 : 1.05, opacity: 0.8 }, 0)}/>`
  }
  out += `<path d="${echinusD}" ${lineAttrs({ width: 1.2, opacity: 0.9 }, 0)}/>`

  // abacus slab with clean lit left face and shadowed right bevel
  out += `<polygon points="${abacusPts}" fill="${PAPER_CARD}"/>`
  out += `<polygon points="${f(cx + halfTop * 0.2)},${f(topY + 1)} ${f(cx + halfTop)},${f(topY + 1)} ${f(cx + halfTop - 5)},${f(topY + abacusH - 1)} ${f(cx + halfTop * 0.2 - 2)},${f(topY + abacusH - 1)}" fill="url(#${ctx.p}-fluteShade)"/>`
  out += skLine(rng, cx - halfTop + 2, topY + abacusH * 0.34, cx + halfTop - 2, topY + abacusH * 0.34, { width: 0.55, opacity: 0.42 })
  out += `<polygon points="${abacusPts}" ${lineAttrs({ width: 1.25, opacity: 0.92 }, 0)}/>`
  out += skLine(rng, cx - halfTop - 4, topY, cx + halfTop + 4, topY, { width: 1.4, opacity: 0.92 })
  out += skLine(rng, cx - halfTop - 1, topY - 4, cx + halfTop + 1, topY - 4, { width: 0.6, opacity: 0.45 })

  // drafting centerline & width dimension
  out += skLine(rng, cx, topY - 26, cx, botY - 4, { width: 0.7, opacity: 0.6, color: RED, dash: '7 4 1.5 4' })
  out += `<line x1="${f(cx - halfTop)}" y1="${f(topY - 11)}" x2="${f(cx + halfTop)}" y2="${f(topY - 11)}" stroke="${RED}" stroke-width="0.7" stroke-opacity="0.65"/>`
  out += `<line x1="${f(cx - halfTop)}" y1="${f(topY - 14)}" x2="${f(cx - halfTop)}" y2="${f(topY - 3)}" stroke="${RED}" stroke-width="0.7" stroke-opacity="0.65"/>`
  out += `<line x1="${f(cx + halfTop)}" y1="${f(topY - 14)}" x2="${f(cx + halfTop)}" y2="${f(topY - 3)}" stroke="${RED}" stroke-width="0.7" stroke-opacity="0.65"/>`
  out += `<rect x="${f(cx - 11)}" y="${f(topY - 21)}" width="22" height="12" fill="${PAPER}"/>`
  out += `<text x="${f(cx)}" y="${f(topY - 11)}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="11" fill="${RED}">2r</text>`
  out += `</g>`
  return out
}

/* Olive branch engraving */
function oliveBranch(ctx: Ctx, x: number, y: number, scale: number, rotDeg: number): string {
  let out = `<g transform="translate(${f(x)} ${f(y)}) rotate(${f(rotDeg)}) scale(${f(scale)})" style="mix-blend-mode:multiply">`
  // main stem as two tapering curves
  out += `<path d="M-1.8 0C12 -58 -2 -120 22 -184C30 -208 34 -224 36 -238C31 -222 25 -204 16 -182C-5 -120 8 -58 1.8 0Z" fill="${INK}" fill-opacity="0.85"/>`

  const leaf = (lx: number, ly: number, angleDeg: number, len: number) => {
    const a = (angleDeg * Math.PI) / 180
    const dx = Math.cos(a)
    const dy = Math.sin(a)
    const nx = -dy
    const ny = dx
    const wid = len * 0.155
    const mx = lx + dx * len * 0.46
    const my = ly + dy * len * 0.46
    const tx = lx + dx * len
    const ty = ly + dy * len
    const d = `M${f(lx)} ${f(ly)}Q${f(mx + nx * wid)} ${f(my + ny * wid)} ${f(tx)} ${f(ty)}Q${f(mx - nx * wid * 0.8)} ${f(my - ny * wid * 0.8)} ${f(lx)} ${f(ly)}Z`
    let l = `<path d="${d}" fill="#eef0e5" stroke="${INK}" stroke-width="0.9" stroke-opacity="0.88"/>`
    // olive wash on lower half of leaf
    l += `<path d="M${f(lx)} ${f(ly)}Q${f(mx + nx * wid)} ${f(my + ny * wid)} ${f(tx)} ${f(ty)}Z" fill="${OLIVE}" fill-opacity="0.2"/>`
    l += `<path d="M${f(lx)} ${f(ly)}Q${f(mx)} ${f(my)} ${f(tx)} ${f(ty)}" stroke="${INK}" stroke-width="0.5" stroke-opacity="0.7" fill="none"/>`
    for (let k = 1; k <= 5; k++) {
      const t = k / 6.5
      const px = lx + dx * len * t
      const py = ly + dy * len * t
      const reach = wid * (1 - Math.abs(t - 0.45) * 1.4) * 0.78
      for (const s of [-1, 1]) {
        l += `<line x1="${f(px)}" y1="${f(py)}" x2="${f(px + dx * 5.5 + nx * reach * s)}" y2="${f(py + dy * 5.5 + ny * reach * s)}" stroke="${OLIVE}" stroke-width="0.45" stroke-opacity="0.7"/>`
      }
    }
    return l
  }

  const nodes: Array<[number, number, number, number]> = [
    [5, -36, -30, 52],
    [9, -64, -156, 50],
    [4, -100, -22, 54],
    [14, -132, -164, 50],
    [22, -168, -32, 46],
    [28, -198, -152, 42]
  ]
  for (const [nx0, ny0, ang, len] of nodes) {
    const a = (ang * Math.PI) / 180
    const bx = nx0 + Math.cos(a) * 14
    const by = ny0 + Math.sin(a) * 14
    out += `<path d="M${nx0} ${ny0}Q${f((nx0 + bx) / 2)} ${f(ny0 - 2)} ${f(bx)} ${f(by)}" stroke="${INK}" stroke-width="1.1" fill="none"/>`
    out += leaf(bx, by, ang, len)
  }
  out += leaf(36, -236, -82, 36)

  // olives hanging off curved pedicels from axils
  const fruits: Array<[number, number, number, number]> = [
    [10, -48, 28, -44],
    [-2, -112, -12, -108],
    [26, -150, 44, -144]
  ]
  for (const [ax, ay, fx, fy] of fruits) {
    out += `<path d="M${ax} ${ay}Q${f((ax + fx) / 2)} ${f(ay - 4)} ${fx} ${f(fy - 10)}" stroke="${INK}" stroke-width="0.95" fill="none"/>`
    out += `<ellipse cx="${fx}" cy="${fy}" rx="6.8" ry="9" fill="${OLIVE}" fill-opacity="0.38" stroke="${INK}" stroke-width="0.95"/>`
    for (let k = 0; k < 4; k++) {
      out += `<path d="M${f(fx + 0.5 + k * 1.3)} ${f(fy - 7.5 + k * 0.6)}Q${f(fx + 6 - k * 0.5)} ${f(fy)} ${f(fx + 1 + k * 1.1)} ${f(fy + 7.5 - k * 0.5)}" fill="none" stroke="${INK}" stroke-width="0.5" stroke-opacity="0.65"/>`
    }
    out += `<path d="M${f(fx - 3)} ${f(fy - 4.5)}Q${f(fx - 5)} ${f(fy)} ${f(fx - 3)} ${f(fy + 3.5)}" fill="none" stroke="${PAPER}" stroke-width="1.2" stroke-linecap="round"/>`
  }
  out += `</g>`
  return out
}

/* Engraved armillary sphere */
function armillary(ctx: Ctx, cx: number, cy: number, r: number): string {
  const { rng, p } = ctx
  let out = `<g style="mix-blend-mode:multiply">`
  out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 1.06)}" fill="url(#${p}-ht)" opacity="0.2"/>`
  out += skCircle(rng, cx, cy, r * 1.12, { width: 0.65, opacity: 0.42, color: PENCIL })

  // vermilion calibration arc on right
  const a0 = -0.72
  const a1 = 0.56
  const ar = r * 1.18
  out += `<path d="M${f(cx + Math.cos(a0) * ar)} ${f(cy + Math.sin(a0) * ar)}A${f(ar)} ${f(ar)} 0 0 1 ${f(cx + Math.cos(a1) * ar)} ${f(cy + Math.sin(a1) * ar)}" fill="none" stroke="${RED}" stroke-width="1.45" stroke-opacity="0.88"/>`
  for (let i = 0; i <= 12; i++) {
    const a = a0 + ((a1 - a0) * i) / 12
    const rr0 = ar + 2
    const rr1 = ar + (i % 6 === 0 ? 10 : 5.5)
    out += `<line x1="${f(cx + Math.cos(a) * rr0)}" y1="${f(cy + Math.sin(a) * rr0)}" x2="${f(cx + Math.cos(a) * rr1)}" y2="${f(cy + Math.sin(a) * rr1)}" stroke="${RED}" stroke-width="0.75" stroke-opacity="0.8"/>`
  }

  // back half of horizon ring
  const hRx = r * 1.16
  const hRy = r * 0.23
  out += `<path d="M${f(cx - hRx)} ${f(cy + r * 0.18)}A${f(hRx)} ${f(hRy)} 0 0 1 ${f(cx + hRx)} ${f(cy + r * 0.18)}" fill="none" stroke="${INK}" stroke-width="0.9" stroke-opacity="0.55"/>`

  // top finial knob on meridian ring
  out += `<g transform="translate(${f(cx)} ${f(cy - r)})">
    <path d="M-3 0L-2 -7L-4 -10Q0 -15 4 -10L2 -7L3 0Z" fill="${PAPER_CARD}" stroke="${INK}" stroke-width="1"/>
    <circle cx="0" cy="-13" r="3.6" fill="${PAPER_CARD}" stroke="${INK}" stroke-width="1"/>
  </g>`
  // outer meridian band with warm brass wash
  out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="#e7dcc4" fill-opacity="0.45"/>`
  out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="${PAPER_CARD}" fill-opacity="0.35"/>`
  out += skCircle(rng, cx, cy, r, { width: 1.25, opacity: 0.88, passes: 2 })
  out += skCircle(rng, cx, cy, r * 0.93, { width: 0.9, opacity: 0.8 })
  let ticks = ''
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * Math.PI * 2
    const inner = i % 10 === 0 ? r * 0.93 : i % 5 === 0 ? r * 0.945 : r * 0.962
    ticks += `M${f(cx + Math.cos(a) * inner)} ${f(cy + Math.sin(a) * inner)}L${f(cx + Math.cos(a) * r * 0.995)} ${f(cy + Math.sin(a) * r * 0.995)}`
  }
  out += `<path d="${ticks}" stroke="${INK}" stroke-width="0.45" stroke-opacity="0.65" fill="none"/>`
  for (const [ang, label] of [
    [-Math.PI / 2, '000'],
    [0, '090'],
    [Math.PI / 2, '180'],
    [Math.PI, '270']
  ] as Array<[number, string]>) {
    const tx = cx + Math.cos(ang) * (r * 1.07)
    const ty = cy + Math.sin(ang) * (r * 1.07)
    out += `<text x="${f(tx)}" y="${f(ty)}" text-anchor="middle" dominant-baseline="central" font-family="'JetBrains Mono Variable', monospace" font-size="7.2" letter-spacing="0.4" fill="${PENCIL}">${label}</text>`
  }

  // central sphere
  const sr = r * 0.44
  out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(sr)}" fill="${PAPER}"/>`
  out += `<clipPath id="${p}-orbclip-${Math.round(cx)}"><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(sr)}"/></clipPath>`
  out += `<g clip-path="url(#${p}-orbclip-${Math.round(cx)})"><g mask="url(#${p}-m-orb)">${hatchRect(ctx, cx - sr, cy - sr, sr * 2, sr * 2, 90, 2.4, { width: 0.62, opacity: 0.8, color: INK })}${hatchRect(ctx, cx - sr, cy - sr, sr * 2, sr * 2, -32, 3.6, { width: 0.45, opacity: 0.55, color: INK })}</g></g>`
  for (const k of [-0.62, -0.32, 0, 0.32, 0.62]) {
    const yy = cy + sr * k
    const rr = sr * Math.sqrt(1 - k * k)
    out += `<ellipse cx="${f(cx)}" cy="${f(yy)}" rx="${f(rr)}" ry="${f(Math.max(1.8, sr * 0.09))}" fill="none" stroke="${INK}" stroke-width="0.5" stroke-opacity="0.5"/>`
  }
  for (const rxScale of [0.3, 0.68]) {
    out += `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(sr * rxScale)}" ry="${f(sr)}" fill="none" stroke="${INK}" stroke-width="0.55" stroke-opacity="0.55"/>`
  }
  out += skCircle(rng, cx, cy, sr, { width: 1, opacity: 0.85 })

  const orbit = (rx: number, ry: number, rot: number, w: number, op: number, extra = '') =>
    `<g transform="translate(${f(cx)} ${f(cy)}) rotate(${f(rot)})"><ellipse rx="${f(rx)}" ry="${f(ry)}" ${extra} fill="none" stroke="${INK}" stroke-width="${f(w)}" stroke-opacity="${f(op)}"/></g>`
  out += orbit(r * 0.84, r * 0.22, -26, 5.5, 0.15)
  out += orbit(r * 0.84, r * 0.22, -26, 1.15, 0.88)
  out += orbit(r * 0.86, r * 0.19, -26, 0.6, 0.55)
  out += orbit(r * 0.96, r * 0.32, 34, 0.85, 0.62)
  out += orbit(r * 0.99, r * 0.2, 74, 0.7, 0.5, 'stroke-dasharray="none"')

  // front half of horizon band
  out += `<g transform="translate(${f(cx)} ${f(cy + r * 0.18)})"><path d="M${f(-hRx)} 0A${f(hRx)} ${f(hRy)} 0 0 0 ${f(hRx)} 0L${f(hRx)} 5.5A${f(hRx)} ${f(hRy + 5.5)} 0 0 1 ${f(-hRx)} 5.5Z" fill="${PAPER_WARM}" stroke="${INK}" stroke-width="0.85" stroke-opacity="0.82"/></g>`
  for (let i = -14; i <= 14; i++) {
    const t = i / 15
    const xOff = Math.sin(t * Math.PI * 0.5) * hRx
    const yOff = Math.cos(t * Math.PI * 0.5) * hRy
    out += `<line x1="${f(cx + xOff)}" y1="${f(cy + r * 0.18 + yOff + 1)}" x2="${f(cx + xOff)}" y2="${f(cy + r * 0.18 + yOff + 4.5)}" stroke="${INK}" stroke-width="0.5" stroke-opacity="0.6"/>`
  }

  out += `<circle cx="${f(cx)}" cy="${f(cy)}" r="7" fill="${RED}"/>`
  out += skCircle(rng, cx, cy, 10.5, { width: 0.6, opacity: 0.5, color: RED })
  const eAng = -0.42
  const rot1 = (-26 * Math.PI) / 180
  const px1 = cx + Math.cos(eAng) * r * 0.84 * Math.cos(rot1) - Math.sin(eAng) * r * 0.22 * Math.sin(rot1)
  const py1 = cy + Math.cos(eAng) * r * 0.84 * Math.sin(rot1) + Math.sin(eAng) * r * 0.22 * Math.cos(rot1)
  out += `<circle cx="${f(px1)}" cy="${f(py1)}" r="4.2" fill="${INK}"/>`
  const a2 = 2.3
  const rot2 = (34 * Math.PI) / 180
  const px2 = cx + Math.cos(a2) * r * 0.96 * Math.cos(rot2) - Math.sin(a2) * r * 0.32 * Math.sin(rot2)
  const py2 = cy + Math.cos(a2) * r * 0.96 * Math.sin(rot2) + Math.sin(a2) * r * 0.32 * Math.cos(rot2)
  out += `<circle cx="${f(px2)}" cy="${f(py2)}" r="5" fill="${OLIVE}" stroke="${INK}" stroke-width="0.8"/>`

  const stars: Array<[number, number]> = [
    [0.28, -0.58],
    [0.52, -0.41],
    [0.61, -0.18],
    [-0.35, 0.58],
    [-0.54, 0.38]
  ]
  out += `<path d="M${stars.map(([sx, sy]) => `${f(cx + sx * r)} ${f(cy + sy * r)}`).join('L')}" fill="none" stroke="${PENCIL}" stroke-width="0.5" stroke-dasharray="2 3" stroke-opacity="0.6"/>`
  for (const [sx, sy] of stars) {
    out += `<circle cx="${f(cx + sx * r)}" cy="${f(cy + sy * r)}" r="1.6" fill="${INK}"/>`
  }
  out += `</g>`
  return out
}

/* Brass drafting compass drawing a vermilion arc */
function draftingCompass(ctx: Ctx, hx: number, hy: number, nx: number, ny: number, px: number, py: number): string {
  const { rng } = ctx
  const radius = Math.hypot(px - nx, py - ny)
  const endAngle = Math.atan2(py - ny, px - nx)

  const leg = (tx: number, ty: number, wTop: number, wBot: number, isPencil: boolean) => {
    const dx = tx - hx
    const dy = ty - hy
    const len = Math.hypot(dx, dy)
    const ux = dx / len
    const uy = dy / len
    const sx = -uy
    const sy = ux
    const tipLen = 22
    const bx = tx - ux * tipLen
    const by = ty - uy * tipLen
    const poly = [
      `${f(hx + sx * wTop / 2)} ${f(hy + sy * wTop / 2)}`,
      `${f(hx - sx * wTop / 2)} ${f(hy - sy * wTop / 2)}`,
      `${f(bx - sx * wBot / 2)} ${f(by - sy * wBot / 2)}`,
      `${f(bx + sx * wBot / 2)} ${f(by + sy * wBot / 2)}`
    ].join(' ')
    let l = `<polygon points="${poly}" fill="${PAPER_CARD}" stroke="${INK}" stroke-width="1.2" stroke-linejoin="round"/>`
    l += `<line x1="${f(hx + sx * (wTop * 0.24))}" y1="${f(hy + sy * (wTop * 0.24))}" x2="${f(bx + sx * (wBot * 0.2))}" y2="${f(by + sy * (wBot * 0.2))}" stroke="${PENCIL}" stroke-width="0.7" stroke-opacity="0.7"/>`
    const gx = hx + ux * len * 0.24
    const gy = hy + uy * len * 0.24
    for (let k = -3; k <= 3; k++) {
      const ox = gx + ux * k * 2.4
      const oy = gy + uy * k * 2.4
      l += `<line x1="${f(ox - sx * wTop * 0.44)}" y1="${f(oy - sy * wTop * 0.44)}" x2="${f(ox + sx * wTop * 0.44)}" y2="${f(oy + sy * wTop * 0.44)}" stroke="${INK}" stroke-width="0.75" stroke-opacity="0.75"/>`
    }
    if (isPencil) {
      l += `<polygon points="${f(bx - sx * 4.2)},${f(by - sy * 4.2)} ${f(bx + sx * 4.2)},${f(by + sy * 4.2)} ${f(tx)},${f(ty)}" fill="${PAPER_WARM}" stroke="${INK}" stroke-width="1"/>`
      l += `<polygon points="${f(tx - ux * 5 - sx * 1.6)},${f(ty - uy * 5 - sy * 1.6)} ${f(tx - ux * 5 + sx * 1.6)},${f(ty - uy * 5 + sy * 1.6)} ${f(tx)},${f(ty)}" fill="${RED}"/>`
    } else {
      l += `<line x1="${f(bx)}" y1="${f(by)}" x2="${f(tx)}" y2="${f(ty)}" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/>`
      l += `<line x1="${f(bx)}" y1="${f(by)}" x2="${f(tx)}" y2="${f(ty)}" stroke="${PAPER_CARD}" stroke-width="0.6"/>`
    }
    return l
  }

  let out = `<g>`
  out += skCircle(rng, nx, ny, radius, { width: 0.55, opacity: 0.26, color: PENCIL })
  out += `<path d="M${f(nx + Math.cos(endAngle - 0.95) * radius)} ${f(ny + Math.sin(endAngle - 0.95) * radius)}A${f(radius)} ${f(radius)} 0 0 1 ${f(px)} ${f(py)}" fill="none" stroke="${RED}" stroke-width="2" stroke-linecap="round"/>`
  out += `<path d="M${f(nx)} ${f(ny + 9)}L${f(nx + radius * 0.78)} ${f(ny + 9)}" stroke="${RED}" stroke-width="0.65" stroke-dasharray="3 3" stroke-opacity="0.7"/>`
  out += `<text x="${f(nx + radius * 0.4)}" y="${f(ny + 4)}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="12" fill="${RED}">r</text>`
  out += `<circle cx="${f(nx)}" cy="${f(ny)}" r="3.4" fill="none" stroke="${INK}" stroke-width="0.8"/>`
  out += `<circle cx="${f(nx)}" cy="${f(ny)}" r="1.2" fill="${INK}"/>`

  const hAng = Math.atan2((py + ny) / 2 - hy, (px + nx) / 2 - hx)
  out += leg(nx, ny, 11, 4, false)
  out += leg(px, py, 11, 5.5, true)
  out += `<g transform="translate(${f(hx)} ${f(hy)}) rotate(${f((hAng * 180) / Math.PI + 90)})">`
  out += `<rect x="-5.5" y="-50" width="11" height="36" rx="3" fill="${PAPER_CARD}" stroke="${INK}" stroke-width="1.2"/>`
  for (let k = -46; k <= -20; k += 3) {
    out += `<line x1="-5" y1="${k}" x2="5" y2="${k}" stroke="${INK}" stroke-width="0.55" stroke-opacity="0.6"/>`
  }
  out += `<circle r="14" fill="${PAPER_CARD}" stroke="${INK}" stroke-width="1.4"/>`
  out += `<circle r="9" fill="none" stroke="${INK}" stroke-width="0.7"/>`
  out += `<line x1="-5.5" y1="0" x2="5.5" y2="0" stroke="${INK}" stroke-width="1.6"/>`
  out += `</g>`
  out += `</g>`
  return out
}

/* Perforated punch tape strip */
function punchTape(ctx: Ctx, x: number, y: number, w: number, h: number, rotDeg: number): string {
  const { rng } = ctx
  const cols = Math.floor((w - 20) / 14.5)
  let holes = ''
  for (let c = 0; c < cols; c++) {
    const hx = x + 11 + c * 14.5
    for (let r = 0; r < 5; r++) {
      if (rng() < 0.46) {
        const hy = y + 10.5 + r * ((h - 21) / 4)
        holes += `<rect x="${f(hx)}" y="${f(hy)}" width="6.6" height="5.4" rx="1" fill="#dcd2bf" stroke="${INK}" stroke-opacity="0.45" stroke-width="0.5"/>`
      }
    }
    holes += `<circle cx="${f(hx + 3.3)}" cy="${f(y + 3.4)}" r="1" fill="#dcd2bf"/>`
    holes += `<circle cx="${f(hx + 3.3)}" cy="${f(y + h - 3.4)}" r="1" fill="#dcd2bf"/>`
  }
  return `<g transform="rotate(${f(rotDeg)} ${f(x + w / 2)} ${f(y + h / 2)})" filter="url(#${ctx.p}-shadow)">
    <rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="#f2ecdf" stroke="${PENCIL}" stroke-opacity="0.5" stroke-width="0.65"/>
    ${holes}
  </g>`
}

/* Reviewable diff ephemera card */
function diffCard(ctx: Ctx, x: number, y: number, w: number, h: number, rotDeg: number): string {
  const { p, rng } = ctx
  const poly = decklePolygon(rng, x, y, w, h, 2.1)
  const cx = x + w / 2
  const cy = y + h / 2
  const font = `'JetBrains Mono Variable', Consolas, monospace`
  const fs = 12.2
  const lh = 23.5
  const tx = x + 52
  let ty = y + 64

  const lineRow = (code: string, kind: 'ctx' | 'del' | 'add', num: string) => {
    let r = ''
    if (kind === 'del') {
      r += `<rect x="${f(x + 12)}" y="${f(ty - fs + 2)}" width="${f(w - 24)}" height="${lh - 1}" fill="${RED}" fill-opacity="0.13"/>`
    } else if (kind === 'add') {
      r += `<rect x="${f(x + 12)}" y="${f(ty - fs + 2)}" width="${f(w - 24)}" height="${lh - 1}" fill="${OLIVE}" fill-opacity="0.17"/>`
    }
    const color = kind === 'del' ? RED_DEEP : kind === 'add' ? '#3f4e38' : INK
    r += `<text x="${f(x + 31)}" y="${f(ty)}" text-anchor="end" font-family="${font}" font-size="9.5" fill="${FAINT}">${num}</text>`
    r += `<text x="${f(x + 39)}" y="${f(ty)}" font-family="${font}" font-size="${fs}" font-weight="600" fill="${color}">${kind === 'del' ? '−' : kind === 'add' ? '+' : ' '}</text>`
    r += `<text x="${f(tx)}" y="${f(ty)}" font-family="${font}" font-size="${fs}" fill="${color}" xml:space="preserve">${esc(code)}</text>`
    ty += lh
    return r
  }

  let rows = ''
  rows += `<text x="${f(tx)}" y="${f(y + 26)}" font-family="${font}" font-size="10" letter-spacing="0.5" fill="${PENCIL}">src/agent/write.ts</text>`
  rows += `<text x="${f(x + w - 22)}" y="${f(y + 26)}" text-anchor="end" font-family="${font}" font-size="9.5" letter-spacing="1" fill="${RED}">AWAITING REVIEW</text>`
  rows += `<line x1="${f(x + 16)}" y1="${f(y + 35)}" x2="${f(x + w - 16)}" y2="${f(y + 35)}" stroke="${INK}" stroke-opacity="0.2" stroke-width="0.7"/>`
  rows += lineRow('const draft = await propose()', 'ctx', '14')
  rows += lineRow('fs.write(target, draft)', 'del', '15')
  rows += lineRow('review.show(diff(draft))', 'add', '15')
  rows += lineRow('fs.write(target, draft)', 'add', '16')

  return `<g transform="rotate(${f(rotDeg)} ${f(cx)} ${f(cy)})">
    <polygon points="${poly}" fill="${PAPER_CARD}" filter="url(#${p}-shadow)"/>
    <polygon points="${poly}" fill="none" stroke="${PENCIL}" stroke-opacity="0.35" stroke-width="0.7"/>
    <line x1="${f(x + 12)}" y1="${f(y + 6)}" x2="${f(x + 12)}" y2="${f(y + h - 6)}" stroke="${RED}" stroke-opacity="0.25" stroke-width="0.8"/>
    ${rows}
    <text x="${f(x + w * 0.44)}" y="${f(y + h - 17)}" font-family="'Ma Shan Zheng', 'Songti SC', serif" font-size="25" letter-spacing="1.5" fill="${INK}" fill-opacity="0.9">先审阅，后落盘。</text>
    <g transform="translate(${f(cx - 44)} ${f(y - 7)}) rotate(-3)">
      <rect x="0" y="0" width="88" height="20" fill="#d9caa6" fill-opacity="0.5" stroke="#b8a882" stroke-opacity="0.3" stroke-width="0.5"/>
      <line x1="6" y1="3" x2="6" y2="17" stroke="#fff" stroke-opacity="0.3"/><line x1="82" y1="3" x2="82" y2="17" stroke="#fff" stroke-opacity="0.3"/>
    </g>
  </g>`
}

/* Guilloche banknote rosette with clean central medallion opening */
function guilloche(ctx: Ctx, cx: number, cy: number, r: number): string {
  const out: string[] = [`<g transform="translate(${f(cx)} ${f(cy)})" style="mix-blend-mode:multiply">`]
  const petals = 32
  const rr = r * 0.085
  const a = rr * 9
  const d = r * 0.185
  const ratio = a / rr // 9
  for (let i = 0; i < petals; i++) {
    const phase = (i / petals) * Math.PI * 2
    let pathD = ''
    const steps = 360
    for (let s = 0; s <= steps; s++) {
      const tt = (s / steps) * Math.PI * 2
      const x = a * Math.cos(tt) + d * Math.cos(ratio * tt + phase)
      const y = a * Math.sin(tt) - d * Math.sin(ratio * tt + phase)
      pathD += `${s === 0 ? 'M' : 'L'}${f(x)} ${f(y)}`
    }
    out.push(`<path d="${pathD}" fill="none" stroke="${INK}" stroke-width="0.34" stroke-opacity="0.36"/>`)
  }
  for (const rad of [r * 0.99, r * 1.03, r * 0.6, r * 0.57]) {
    out.push(`<circle r="${f(rad)}" fill="none" stroke="${INK}" stroke-width="0.5" stroke-opacity="0.45"/>`)
  }
  out.push(`</g>`)
  return out.join('')
}

/* Carved vermilion intaglio seal 可审可验 */
function sealBlock(ctx: Ctx, cx: number, cy: number, size: number, rotDeg: number): string {
  const { p } = ctx
  const half = size / 2
  const font = `'Ma Shan Zheng', 'Songti SC', serif`
  const fs = size * 0.385
  const colR = cx + size * 0.228
  const colL = cx - size * 0.228
  const rowT = cy - size * 0.21
  const rowB = cy + size * 0.25

  return `<g transform="rotate(${f(rotDeg)} ${f(cx)} ${f(cy)})">
    <g transform="translate(${f(cx)} ${f(cy)})" mask="url(#${p}-seal-mask)">
      <g transform="translate(${f(-cx)} ${f(-cy)})" filter="url(#${p}-seal-rough)">
        <rect x="${f(cx - half)}" y="${f(cy - half)}" width="${size}" height="${size}" rx="${f(size * 0.05)}" fill="${RED}"/>
        <rect x="${f(cx - half + size * 0.05)}" y="${f(cy - half + size * 0.05)}" width="${f(size * 0.9)}" height="${f(size * 0.9)}" rx="2" fill="none" stroke="${PAPER}" stroke-width="${f(size * 0.018)}" stroke-opacity="0.8"/>
        <g font-family="${font}" font-size="${f(fs)}" fill="${PAPER}" text-anchor="middle">
          <text x="${f(colR)}" y="${f(rowT)}" dominant-baseline="central">可</text>
          <text x="${f(colR)}" y="${f(rowB)}" dominant-baseline="central">审</text>
          <text x="${f(colL)}" y="${f(rowT)}" dominant-baseline="central">可</text>
          <text x="${f(colL)}" y="${f(rowB)}" dominant-baseline="central">验</text>
        </g>
      </g>
    </g>
  </g>`
}

/* Postmark circular cancellation stamp */
function postmark(ctx: Ctx, cx: number, cy: number, r: number, rotDeg: number): string {
  const { p } = ctx
  const id = `${p}-pm-${Math.round(cx)}-${Math.round(cy)}`
  return `<g transform="rotate(${f(rotDeg)} ${f(cx)} ${f(cy)})" opacity="0.64" style="mix-blend-mode:multiply">
    <defs><path id="${id}" d="M${f(cx - r * 0.76)} ${f(cy)}a${f(r * 0.76)} ${f(r * 0.76)} 0 1 1 ${f(r * 1.52)} 0a${f(r * 0.76)} ${f(r * 0.76)} 0 1 1 ${f(-r * 1.52)} 0"/></defs>
    <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}" fill="none" stroke="${RED}" stroke-width="1.4"/>
    <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r - 3)}" fill="none" stroke="${RED}" stroke-width="0.6"/>
    <circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.62)}" fill="none" stroke="${RED}" stroke-width="0.7"/>
    <text font-family="'JetBrains Mono Variable', monospace" font-size="7.2" letter-spacing="2" fill="${RED}"><textPath href="#${id}" startOffset="4%">VERIFIED · LOCAL FIRST · 2021—2026 ·</textPath></text>
    <text x="${f(cx)}" y="${f(cy - 1)}" text-anchor="middle" font-family="'JetBrains Mono Variable', monospace" font-size="11" font-weight="600" letter-spacing="1" fill="${RED}">PASS</text>
    <text x="${f(cx)}" y="${f(cy + 10)}" text-anchor="middle" font-family="'JetBrains Mono Variable', monospace" font-size="7.2" letter-spacing="1" fill="${RED}">NO.2026</text>
    <g stroke="${RED}" stroke-width="0.85" stroke-opacity="0.6" fill="none">
      <path d="M${f(cx + r * 0.55)} ${f(cy - 12)}q14 -4 28 0t28 0"/>
      <path d="M${f(cx + r * 0.62)} ${f(cy - 5)}q14 -4 28 0t28 0"/>
      <path d="M${f(cx + r * 0.62)} ${f(cy + 2)}q14 -4 28 0t28 0"/>
    </g>
  </g>`
}

/* Brass scale ruler */
function scaleRuler(ctx: Ctx, x: number, y: number, w: number, rotDeg: number): string {
  const ticks = 60
  let tPath = ''
  for (let i = 0; i <= ticks; i++) {
    const tx = x + (i / ticks) * w
    const len = i % 10 === 0 ? 14 : i % 5 === 0 ? 9 : 5
    tPath += `M${f(tx)} ${f(y)}V${f(y + len)}`
  }
  let nums = ''
  for (let n = 0; n <= 6; n++) {
    nums += `<text x="${f(x + (n / 6) * w)}" y="${f(y + 25)}" text-anchor="middle" font-family="'JetBrains Mono Variable', monospace" font-size="8.2" fill="${INK}" fill-opacity="0.75">${n}</text>`
  }
  return `<g transform="rotate(${f(rotDeg)} ${f(x + w / 2)} ${f(y + 15)})" filter="url(#${ctx.p}-shadow)">
    <rect x="${f(x)}" y="${f(y - 2)}" width="${f(w)}" height="33" fill="#efe5cf" stroke="${INK}" stroke-opacity="0.65" stroke-width="0.8"/>
    <rect x="${f(x)}" y="${f(y + 28)}" width="${f(w)}" height="3" fill="${INK}" fill-opacity="0.12"/>
    <path d="${tPath}" stroke="${INK}" stroke-width="0.65" stroke-opacity="0.8"/>
    ${nums}
    <text x="${f(x + w - 11)}" y="${f(y + 25)}" text-anchor="end" font-family="'JetBrains Mono Variable', monospace" font-size="7.5" fill="${PENCIL}">1:1</text>
  </g>`
}

/* Small state machine graph annotation */
function stateGraph(ctx: Ctx, x: number, y: number, scale: number): string {
  const nodes: Array<[number, number, string]> = [
    [0, 0, 's₀'],
    [56, -24, 'd'],
    [58, 28, 'r'],
    [118, 2, 'q']
  ]
  const [n0, n1, n2, n3] = nodes
  const edge = (a: [number, number, string], b: [number, number, string], curveOff: number, color = INK, op = 0.75) => {
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const len = Math.hypot(dx, dy)
    const ux = dx / len
    const uy = dy / len
    const r = 10.5
    const sx = a[0] + ux * r
    const sy = a[1] + uy * r
    const ex = b[0] - ux * (r + 2)
    const ey = b[1] - uy * (r + 2)
    const mx = (sx + ex) / 2 - uy * curveOff
    const my = (sy + ey) / 2 + ux * curveOff
    const tx = ex - mx
    const ty = ey - my
    const tl = Math.hypot(tx, ty)
    return `<path d="M${f(sx)} ${f(sy)}Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}" fill="none" stroke="${color}" stroke-width="1" stroke-opacity="${op}"/>${arrowHead(ex - (tx / tl) * 5, ey - (ty / tl) * 5, ex, ey, 6.5, color)}`
  }
  let out = `<g transform="translate(${f(x)} ${f(y)}) scale(${f(scale)})">`
  out += edge(n0, n1, -10)
  out += edge(n0, n2, 12)
  out += edge(n2, n1, 14, RED, 0.85)
  out += edge(n1, n3, -8)
  out += edge(n2, n3, 10)
  for (let i = 0; i < nodes.length; i++) {
    const [nx, ny, label] = nodes[i]
    const fill = i === 3 ? RED : PAPER_CARD
    const stroke = i === 3 ? RED : INK
    out += `<circle cx="${nx}" cy="${ny}" r="10.5" fill="${fill}" stroke="${stroke}" stroke-width="1.2"/>`
    if (i === 3) out += `<circle cx="${nx}" cy="${ny}" r="14" fill="none" stroke="${stroke}" stroke-width="0.7"/>`
    out += `<text x="${nx}" y="${f(ny + 3.5)}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="11" fill="${i === 3 ? PAPER : INK}">${label}</text>`
  }
  out += `</g>`
  return out
}

function registrationMark(x: number, y: number): string {
  return `<g stroke="${RED}" stroke-width="0.7" stroke-opacity="0.72" fill="none"><circle cx="${x}" cy="${y}" r="4"/><path d="M${x - 7} ${y}H${x + 7}M${x} ${y - 7}V${y + 7}"/></g>`
}

function frame(ctx: Ctx, w: number, h: number, inner: string, captionsTop: string, captionsBottom: string, capRuleY: number): string {
  const { p } = ctx
  const outerY = h - 20
  const innerY = h - 25
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="none" role="img" aria-label="营造与校验铜版拼贴图：橄榄枝、多立克柱头、浑天仪与圆规、代码审阅差异单、打孔纸带与可审可验朱红印章">
    ${defs(ctx)}
    <rect width="${w}" height="${h}" fill="${PAPER}"/>
    <rect width="${w}" height="${h}" fill="url(#${p}-vig)"/>
    <rect x="30" y="20" width="${w - 60}" height="${outerY - 20}" fill="none" stroke="${INK}" stroke-opacity="0.32" stroke-width="0.9"/>
    <rect x="35" y="25" width="${w - 70}" height="${innerY - 25}" fill="none" stroke="${INK}" stroke-opacity="0.18" stroke-width="0.45"/>
    <line x1="30" y1="${capRuleY}" x2="${w - 30}" y2="${capRuleY}" stroke="${INK}" stroke-opacity="0.28" stroke-width="0.6"/>
    <line x1="30" y1="${capRuleY + 2.5}" x2="${w - 30}" y2="${capRuleY + 2.5}" stroke="${INK}" stroke-opacity="0.14" stroke-width="0.4"/>
    ${inner}
    <g font-family="'JetBrains Mono Variable', monospace" font-size="9.2" letter-spacing="1.7" fill="${PENCIL}">
      ${captionsTop}
      ${captionsBottom}
    </g>
    <rect width="${w}" height="${h}" filter="url(#${p}-grain)" opacity="0.24" pointer-events="none"/>
  </svg>`
}

function renderWide(): string {
  const rng = mulberry32(20261222)
  const ctx: Ctx = { p: 'cw', rng }
  let art = ''

  // clip artwork to image area above caption band
  art += `<defs><clipPath id="cw-artclip"><rect x="36" y="26" width="1528" height="309"/></clipPath></defs>`
  art += `<g clip-path="url(#cw-artclip)">`

  // background construction sheet behind left column
  art += `<g transform="rotate(-7 270 210)" opacity="0.6"><rect x="126" y="52" width="286" height="288" fill="url(#cw-grid)"/><rect x="126" y="52" width="286" height="288" fill="none" stroke="${PENCIL}" stroke-opacity="0.18" stroke-width="0.6"/></g>`
  // muted olive-tinted paper scrap peeking behind column and armillary
  art += `<rect x="376" y="84" width="120" height="248" fill="${OLIVE}" fill-opacity="0.11" transform="rotate(11 436 208)" style="mix-blend-mode:multiply"/>`
  art += `<circle cx="566" cy="252" r="86" fill="${RED}" fill-opacity="0.055" style="mix-blend-mode:multiply"/>`
  // warm paper scrap behind diff card
  art += `<polygon points="${decklePolygon(rng, 836, 84, 348, 254, 3)}" fill="${PAPER_WARM}" fill-opacity="0.72" transform="rotate(-3.5 1010 211)"/>`
  // faint halftone circle behind guilloche
  art += `<circle cx="1440" cy="196" r="108" fill="url(#cw-ht)" opacity="0.18"/>`

  // left: column + olive branch (leaning gently inward)
  art += columnFragment(ctx, 286, 104, 222, 248)
  art += oliveBranch(ctx, 86, 338, 1.02, 8)

  // center: armillary + compass
  art += armillary(ctx, 646, 194, 110)
  art += draftingCompass(ctx, 544, 124, 514, 294, 636, 312)
  art += `<text x="448" y="80" font-family="Georgia, serif" font-style="italic" font-size="13" fill="${PENCIL}">fig. 3 — orbital calibration</text>`
  art += `<path d="M524 86Q558 92 582 102" stroke="${PENCIL}" stroke-width="0.6" fill="none" stroke-opacity="0.6"/>`

  // right-center ephemera: punch tape + diff card
  art += punchTape(ctx, 804, 60, 396, 38, -5)
  art += diffCard(ctx, 826, 118, 376, 206, 2.4)

  // human-in-the-loop annotation in clear gap between card and seal
  art += `<path d="M1268 252Q1234 246 1206 236" fill="none" stroke="${RED}" stroke-width="0.9" stroke-opacity="0.85"/>${arrowHead(1234, 246, 1206, 236, 7, RED)}`
  art += `<text x="1274" y="249" font-family="Georgia, serif" font-style="italic" font-size="13" fill="${RED}">human in</text>`
  art += `<text x="1274" y="266" font-family="Georgia, serif" font-style="italic" font-size="13" fill="${RED}">the loop</text>`

  // right: guilloche + seal + postmark + ruler (above caption rule)
  art += guilloche(ctx, 1440, 196, 86)
  art += sealBlock(ctx, 1440, 194, 122, -5)
  art += postmark(ctx, 1368, 116, 42, 14)
  art += scaleRuler(ctx, 1228, 298, 320, -1.4)

  art += `</g>` // end artclip

  // clean registration marks outside plate corners
  for (const [rx, ry] of [
    [30, 11],
    [1570, 11],
    [30, 373],
    [1570, 373]
  ]) {
    art += registrationMark(rx, ry)
  }

  const topCaps = `<text x="64" y="48">PL. VII · 营造与校验图版</text><text x="1536" y="48" text-anchor="end">本地优先 · 可审阅 AI · 完成度可复查</text>`
  const botCaps = `<text x="64" y="353">FIG. 1 OLEA · FIG. 2 ORDO DORICVS · FIG. 3 ARMILLA · FIG. 4 DIFF · FIG. 5 SIGILLVM</text><text x="1536" y="353" text-anchor="end">EST. 2021 — MMXXVI</text>`
  return frame(ctx, 1600, 384, art, topCaps, botCaps, 338)
}

function renderCompact(): string {
  const rng = mulberry32(20261222)
  const ctx: Ctx = { p: 'cm', rng }
  let art = ''

  art += `<defs><clipPath id="cm-artclip"><rect x="36" y="26" width="788" height="486"/></clipPath></defs>`
  art += `<g clip-path="url(#cm-artclip)">`
  art += `<g transform="rotate(-6 280 200)" opacity="0.55"><rect x="96" y="66" width="380" height="260" fill="url(#cm-grid)"/></g>`

  // top half: armillary + compass left, diff card right
  art += armillary(ctx, 280, 194, 102)
  art += draftingCompass(ctx, 194, 118, 174, 278, 274, 294)

  art += punchTape(ctx, 434, 70, 374, 34, -4)
  art += diffCard(ctx, 424, 114, 388, 204, 2.2)
  art += `<text x="438" y="344" font-family="Georgia, serif" font-style="italic" font-size="12.5" fill="${PENCIL}">fig. 4 — review before write</text>`

  // bottom-left: column + olive branch leaning inward
  art += columnFragment(ctx, 176, 318, 184, 200)
  art += oliveBranch(ctx, 60, 512, 0.94, 14)

  // bottom-right: FSM card + guilloche + seal + postmark + ruler
  art += `<g transform="rotate(4 462 426)"><rect x="408" y="384" width="118" height="84" fill="${PAPER_CARD}" fill-opacity="0.94" stroke="${PENCIL}" stroke-opacity="0.3" stroke-width="0.7" filter="url(#cm-shadow)"/>${stateGraph(ctx, 424, 426, 0.82)}</g>`
  art += guilloche(ctx, 646, 409, 82)
  art += sealBlock(ctx, 646, 411, 108, -6)
  art += postmark(ctx, 740, 358, 35, 12)
  art += scaleRuler(ctx, 396, 478, 386, -1)

  art += `</g>`

  for (const [rx, ry] of [
    [30, 11],
    [830, 11],
    [30, 549],
    [830, 549]
  ]) {
    art += registrationMark(rx, ry)
  }

  const topCaps = `<text x="62" y="48">PL. VII · 营造与校验</text><text x="798" y="48" text-anchor="end">可审可验 · EST. 2021</text>`
  const botCaps = `<text x="62" y="529">FIG. 1–5 · 营造与校验</text><text x="798" y="529" text-anchor="end">INK &amp; VERMILION</text>`
  return frame(ctx, 860, 560, art, topCaps, botCaps, 514)
}

export function renderCollage(): { wide: string; compact: string } {
  return { wide: renderWide(), compact: renderCompact() }
}
