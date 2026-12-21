type Rng = () => number

const INK = '#231a12'
const PAPER = '#f1eadb'
const PAPER_HI = '#fbf7ee'
const BLUE = '#2f4bd8'
const BLUE_DEEP = '#16246e'
const PINK = '#ec7fa5'
const ORANGE = '#ec7a2e'
const YELLOW = '#efc23a'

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
  wobble?: number
  color?: string
}

function strokeAttrs(options: Stroke): string {
  const width = options.width ?? 1
  const opacity = options.opacity ?? 0.85
  const color = options.color ?? INK
  return `stroke="${color}" stroke-width="${f(width)}" stroke-opacity="${f(opacity)}" stroke-linecap="round" stroke-linejoin="round"`
}

function line(
  rng: Rng,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  options: Stroke = {}
): string {
  const wobble = options.wobble ?? 1.2
  const mx = (x1 + x2) / 2 + jitter(rng, wobble * 1.8)
  const my = (y1 + y2) / 2 + jitter(rng, wobble * 1.8)
  return `<path d="M${f(x1 + jitter(rng, wobble * 0.5))} ${f(y1 + jitter(rng, wobble * 0.5))}Q${f(mx)} ${f(my)} ${f(x2 + jitter(rng, wobble * 0.5))} ${f(y2 + jitter(rng, wobble * 0.5))}" ${strokeAttrs(options)}/>`
}

function templeDark(rng: Rng, x: number, y: number, w: number, h: number): string {
  const out: string[] = []
  const stepH = 8
  for (let i = 0; i < 3; i += 1) {
    const stepW = w * (0.86 + i * 0.07)
    const stepX = x + (w - stepW) / 2
    const stepY = y - i * stepH
    out.push(`<rect x="${f(stepX)}" y="${f(stepY)}" width="${f(stepW)}" height="${f(stepH - 1.5)}" fill="${INK}" fill-opacity="0.9"/>`)
  }

  const colBottom = y - 3 * stepH
  const colH = h * 0.46
  const colTop = colBottom - colH
  const count = 6
  const span = w * 0.8
  const startX = x + (w - span) / 2
  const cell = span / count
  const shaft = cell * 0.56

  for (let i = 0; i < count; i += 1) {
    const cx = startX + i * cell + (cell - shaft) / 2
    out.push(`<rect x="${f(cx - 3)}" y="${f(colBottom - 6)}" width="${f(shaft + 6)}" height="6" fill="${INK}" fill-opacity="0.92"/>`)
    out.push(`<rect x="${f(cx)}" y="${f(colTop + 8)}" width="${f(shaft)}" height="${f(colH - 14)}" fill="${INK}" fill-opacity="0.88"/>`)
    out.push(line(rng, cx + shaft * 0.34, colBottom - 8, cx + shaft * 0.36, colTop + 10, { width: 0.9, opacity: 0.55, color: PAPER_HI, wobble: 0.5 }))
    out.push(line(rng, cx + shaft * 0.66, colBottom - 8, cx + shaft * 0.64, colTop + 10, { width: 0.9, opacity: 0.45, color: PAPER_HI, wobble: 0.5 }))
    out.push(`<rect x="${f(cx - 2)}" y="${f(colTop)}" width="${f(shaft + 4)}" height="8" fill="${INK}" fill-opacity="0.92"/>`)
  }

  const entY = colTop - 8
  out.push(`<rect x="${f(startX - 8)}" y="${f(entY - 15)}" width="${f(span + 16)}" height="15" fill="${INK}" fill-opacity="0.9"/>`)
  for (let dx = startX - 4; dx < startX + span + 4; dx += 8) {
    out.push(`<rect x="${f(dx)}" y="${f(entY - 11)}" width="3.2" height="7" fill="${PAPER_HI}" fill-opacity="0.7"/>`)
  }
  out.push(`<rect x="${f(startX - 15)}" y="${f(entY - 23)}" width="${f(span + 30)}" height="8" fill="${INK}" fill-opacity="0.92"/>`)

  const pedBase = entY - 23
  const pedH = h * 0.2
  const apexX = x + w / 2
  const apexY = pedBase - pedH
  out.push(`<path d="M${f(startX - 15)} ${f(pedBase)}L${f(apexX)} ${f(apexY)}L${f(startX + span + 15)} ${f(pedBase)}Z" fill="${INK}" fill-opacity="0.9"/>`)
  out.push(`<path d="M${f(startX + 6)} ${f(pedBase - 3)}L${f(apexX)} ${f(apexY + 13)}L${f(startX + span - 6)} ${f(pedBase - 3)}" stroke="${PAPER_HI}" stroke-opacity="0.6" stroke-width="1" fill="none"/>`)
  out.push(`<circle cx="${f(apexX)}" cy="${f(pedBase - pedH * 0.36)}" r="${f(pedH * 0.14)}" fill="none" stroke="${PAPER_HI}" stroke-opacity="0.65" stroke-width="1"/>`)

  return out.join('')
}

const STATUE_PATH =
  'M160 0C215 8 252 48 258 98L260 124C264 146 274 162 292 186C302 202 310 214 304 224C296 234 280 238 272 242C276 252 284 260 280 268C276 274 266 276 262 278C268 284 276 292 270 300C262 308 254 312 252 322C250 338 242 352 226 360C204 372 172 370 150 360C146 384 142 404 138 420L60 420C62 372 66 330 58 292C40 240 30 170 46 110C60 50 100 6 160 0Z'

const HAIR_PATH =
  'M160 0C100 6 60 50 46 110C30 170 40 240 58 292C70 250 80 200 96 160C112 120 130 60 160 0Z'

function statue(rng: Rng, x: number, y: number, scale: number): string {
  const out: string[] = []
  out.push(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(scale)})">`)
  out.push(`<path d="${STATUE_PATH}" fill="${BLUE}" fill-opacity="0.9"/>`)
  out.push(`<path d="${STATUE_PATH}" fill="url(#cl-ht-blue)" opacity="0.85"/>`)
  out.push(`<path d="${HAIR_PATH}" fill="${BLUE_DEEP}" fill-opacity="0.6"/>`)
  out.push(`<clipPath id="cl-statue-shade"><path d="${STATUE_PATH}"/></clipPath>`)
  out.push(`<g clip-path="url(#cl-statue-shade)">`)
  out.push(`<rect x="0" y="0" width="170" height="420" fill="${BLUE_DEEP}" fill-opacity="0.45"/>`)
  out.push(`<rect x="0" y="0" width="120" height="420" fill="url(#cl-ht-deep)" opacity="0.9"/>`)
  for (let i = 0; i < 12; i += 1) {
    const hy = 70 + i * 24
    out.push(line(rng, 70, hy, 150 + jitter(rng, 18), hy + 6, { width: 0.8, opacity: 0.32, color: PAPER_HI, wobble: 1.6 }))
  }
  for (let i = 0; i < 9; i += 1) {
    const cx = 62 + i * 9 + jitter(rng, 4)
    const cy = 60 + i * 24 + jitter(rng, 6)
    out.push(`<path d="M${f(cx)} ${f(cy)}c10 -10 24 -6 26 8" stroke="${PAPER_HI}" stroke-opacity="0.4" stroke-width="1.1" fill="none"/>`)
  }
  out.push(`</g>`)
  out.push(`<path d="M258 98C264 146 274 162 292 186C302 202 310 214 304 224" stroke="${PAPER_HI}" stroke-opacity="0.75" stroke-width="1.6" fill="none"/>`)
  out.push(`<path d="M272 242C276 252 284 260 280 268C276 274 266 276 262 278C268 284 276 292 270 300" stroke="${PAPER_HI}" stroke-opacity="0.6" stroke-width="1.2" fill="none"/>`)
  out.push(`<path d="M226 360C204 372 172 370 150 360" stroke="${PAPER_HI}" stroke-opacity="0.4" stroke-width="1.2" fill="none"/>`)
  out.push(`<circle cx="234" cy="146" r="3.4" fill="${PAPER_HI}" fill-opacity="0.85"/>`)
  out.push(`<path d="M216 148C224 142 234 141 242 145" stroke="${PAPER_HI}" stroke-opacity="0.6" stroke-width="1.2" fill="none"/>`)
  out.push(`<path d="M182 60C212 70 230 90 238 120" stroke="${PAPER_HI}" stroke-opacity="0.32" stroke-width="1.4" fill="none"/>`)
  out.push(`</g>`)
  return out.join('')
}

const BULL_BODY =
  'M0 240C8 190 24 150 56 124C88 100 124 92 156 88C172 86 186 88 198 94L206 100C216 96 228 96 238 102C252 112 262 128 268 146C276 168 282 190 276 206C270 220 254 228 238 226C222 224 208 214 200 200C196 216 192 230 188 240Z'
const BULL_HORN_A = 'M168 96C150 70 138 40 140 14C152 36 168 60 186 86Z'
const BULL_HORN_B = 'M206 100C222 70 244 40 262 18C262 46 250 78 228 104Z'
const BULL_EAR = 'M228 104C244 108 254 118 252 128C242 124 232 116 228 104Z'

function bull(rng: Rng, x: number, y: number, scale: number): string {
  const out: string[] = []
  out.push(`<g transform="translate(${f(x)} ${f(y)}) scale(${f(scale)})">`)
  out.push(`<path d="${BULL_BODY}" fill="${INK}" fill-opacity="0.93"/>`)
  out.push(`<path d="${BULL_HORN_A}" fill="${INK}" fill-opacity="0.93"/>`)
  out.push(`<path d="${BULL_HORN_B}" fill="${INK}" fill-opacity="0.93"/>`)
  out.push(`<path d="${BULL_EAR}" fill="${INK}" fill-opacity="0.93"/>`)
  for (let i = 0; i < 11; i += 1) {
    const hy = 128 + i * 10
    out.push(line(rng, 30 + jitter(rng, 10), hy, 150 + jitter(rng, 18), hy - 14, { width: 0.8, opacity: 0.38, color: PAPER_HI, wobble: 1.8 }))
  }
  for (let i = 0; i < 7; i += 1) {
    const hy = 120 + i * 13
    out.push(line(rng, 210 + jitter(rng, 8), hy, 258 + jitter(rng, 10), hy + 12, { width: 0.8, opacity: 0.32, color: PAPER_HI, wobble: 1.4 }))
  }
  out.push(`<circle cx="236" cy="128" r="3" fill="${PAPER_HI}" fill-opacity="0.88"/>`)
  out.push(`<path d="M222 118C232 113 242 114 250 120" stroke="${PAPER_HI}" stroke-opacity="0.55" stroke-width="1.2" fill="none"/>`)
  out.push(`<path d="M262 196C268 198 272 204 270 210" stroke="${PAPER_HI}" stroke-opacity="0.5" stroke-width="1.2" fill="none"/>`)
  out.push(`<path d="M150 88C168 84 186 86 198 94" stroke="${PAPER_HI}" stroke-opacity="0.35" stroke-width="1.2" fill="none"/>`)
  out.push(`</g>`)
  return out.join('')
}

function charts(rng: Rng, x: number, y: number): string {
  const out: string[] = []
  const heights = [38, 62, 48, 86, 70, 104, 92, 128, 112, 150]
  const barW = 18
  const gap = 11
  out.push(line(rng, x - 8, y + 160, x + heights.length * (barW + gap) + 6, y + 160, { width: 1, opacity: 0.6 }))
  heights.forEach((height, index) => {
    const bx = x + index * (barW + gap)
    const tone = index % 3 === 0 ? BLUE : index % 3 === 1 ? '#4a5a8a' : '#7b86a8'
    out.push(`<rect x="${f(bx)}" y="${f(y + 160 - height)}" width="${barW}" height="${height}" fill="${tone}" fill-opacity="0.82"/>`)
  })
  const points = [
    [x - 4, y + 96],
    [x + 60, y + 82],
    [x + 128, y + 100],
    [x + 196, y + 62],
    [x + 262, y + 74],
    [x + 330, y + 30]
  ]
  const d = points.map(([px, py], i) => `${i === 0 ? 'M' : 'L'}${f(px)} ${f(py)}`).join('')
  out.push(`<path d="${d}" stroke="${INK}" stroke-opacity="0.75" stroke-width="1.4" fill="none"/>`)
  points.forEach(([px, py]) => {
    out.push(`<circle cx="${f(px)}" cy="${f(py)}" r="3.2" fill="${PAPER_HI}" stroke="${INK}" stroke-opacity="0.8" stroke-width="1.2"/>`)
  })
  return out.join('')
}

function note(rng: Rng, x: number, y: number, w: number, h: number): string {
  const out: string[] = []
  out.push(`<g transform="rotate(-4 ${f(x + w / 2)} ${f(y + h / 2)})">`)
  out.push(`<rect x="${f(x + 4)}" y="${f(y + 5)}" width="${f(w)}" height="${f(h)}" fill="${INK}" fill-opacity="0.14"/>`)
  out.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${PAPER_HI}" stroke="${INK}" stroke-opacity="0.35" stroke-width="1"/>`)
  for (let gx = x + 12; gx < x + w - 4; gx += 12) {
    out.push(`<path d="M${f(gx)} ${f(y + 4)}V${f(y + h - 4)}" stroke="${BLUE}" stroke-opacity="0.12" stroke-width="0.6"/>`)
  }
  for (let gy = y + 12; gy < y + h - 4; gy += 12) {
    out.push(`<path d="M${f(x + 4)} ${f(gy)}H${f(x + w - 4)}" stroke="${BLUE}" stroke-opacity="0.12" stroke-width="0.6"/>`)
  }
  const cx = x + w / 2
  const cy = y + h / 2
  out.push(`<text x="${f(cx - 96)}" y="${f(cy + 10)}" font-family="'Ma Shan Zheng', Georgia, serif" font-size="34" fill="${INK}" fill-opacity="0.9">V =</text>`)
  out.push(`<text x="${f(cx - 20)}" y="${f(cy - 12)}" font-family="'Ma Shan Zheng', Georgia, serif" font-size="28" fill="${INK}" fill-opacity="0.9">CF</text>`)
  out.push(line(rng, cx - 26, cy, cx + 78, cy, { width: 1.4, opacity: 0.85, wobble: 0.6 }))
  out.push(`<text x="${f(cx - 26)}" y="${f(cy + 30)}" font-family="'Ma Shan Zheng', Georgia, serif" font-size="26" fill="${INK}" fill-opacity="0.9">(1 + r)ⁿ</text>`)
  out.push(`</g>`)
  return out.join('')
}

function labels(x: number, y: number): string {
  const rows: Array<[string, string]> = [
    ['Revenue', '12,345'],
    ['EBITDA', '3,156'],
    ['Net Income', '2,124']
  ]
  const out: string[] = []
  out.push(`<text x="${f(x)}" y="${f(y)}" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="26" fill="${INK}" fill-opacity="0.88">Financial Analytics</text>`)
  rows.forEach(([label, value], index) => {
    const ry = y + 38 + index * 30
    out.push(`<text x="${f(x)}" y="${f(ry)}" font-family="Georgia, 'Times New Roman', serif" font-size="16" fill="${INK}" fill-opacity="0.75">${label}</text>`)
    out.push(`<text x="${f(x + 330)}" y="${f(ry)}" text-anchor="end" font-family="Georgia, 'Times New Roman', serif" font-size="16" fill="${INK}" fill-opacity="0.75">${value}</text>`)
  })
  return out.join('')
}

export function renderCollage(seed = 20261221): string {
  const rng = mulberry32(seed)
  const templeArt = templeDark(rng, 40, 268, 400, 250)
  const statueArt = statue(rng, 560, -30, 1.08)
  const bullArt = bull(rng, 1090, 176, 1.06)
  const chartArt = charts(rng, 1090, 26)
  const noteArt = note(rng, 470, 248, 300, 150)
  const labelArt = labels(60, 300)

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 420" preserveAspectRatio="xMidYMid slice" fill="none" role="img" aria-hidden="true">
    <defs>
      <radialGradient id="cl-v" cx="0.5" cy="0.5" r="0.8">
        <stop offset="0.55" stop-color="${PAPER}"/>
        <stop offset="1" stop-color="#e0d3b6"/>
      </radialGradient>
      <pattern id="cl-grid" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M16 0H0V16" stroke="#8a7a5c" stroke-opacity="0.16" stroke-width="0.6"/>
      </pattern>
      <pattern id="cl-ht-blue" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <circle cx="3" cy="3" r="1.25" fill="${BLUE_DEEP}" fill-opacity="0.55"/>
      </pattern>
      <pattern id="cl-ht-deep" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(38)">
        <circle cx="2.5" cy="2.5" r="1.4" fill="${BLUE_DEEP}" fill-opacity="0.7"/>
      </pattern>
      <filter id="cl-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7"/>
        <feColorMatrix type="matrix" values="0 0 0 0 0.36  0 0 0 0 0.28  0 0 0 0 0.18  0.8 0 0 0 -0.2"/>
      </filter>
    </defs>
    <rect width="1600" height="420" fill="url(#cl-v)"/>
    <rect x="940" y="0" width="660" height="420" fill="url(#cl-grid)"/>
    <rect x="700" y="150" width="215" height="270" fill="${PINK}" fill-opacity="0.85" transform="rotate(-3 807 285)" style="mix-blend-mode:multiply"/>
    <rect x="850" y="196" width="190" height="230" fill="${ORANGE}" fill-opacity="0.85" transform="rotate(4 945 311)" style="mix-blend-mode:multiply"/>
    <rect x="965" y="300" width="205" height="140" fill="${YELLOW}" fill-opacity="0.88" transform="rotate(-2 1067 370)" style="mix-blend-mode:multiply"/>
    <rect x="930" y="96" width="170" height="120" fill="${BLUE}" fill-opacity="0.8" transform="rotate(3 1015 156)" style="mix-blend-mode:multiply"/>
    ${statueArt}
    ${templeArt}
    ${chartArt}
    ${bullArt}
    ${noteArt}
    ${labelArt}
    <text x="1088" y="24" font-family="Georgia, 'Times New Roman', serif" font-size="15" fill="${INK}" fill-opacity="0.7">Investment Banking</text>
    <text x="1088" y="44" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-size="13" fill="${INK}" fill-opacity="0.55">Financial Analytics · Q4</text>
    <rect width="1600" height="420" filter="url(#cl-grain)" opacity="0.35"/>
  </svg>`
}
