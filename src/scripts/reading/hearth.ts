function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a |= 0
    a = (a + 0x6D2B79F5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

type Pt = [number, number]

const W = 1040
const H = 360
const FB = { x0: 292, x1: 748, yTop: 86, yBase: 314 }

function sketchLine(ctx: CanvasRenderingContext2D, pts: Pt[], color: string, width: number): void {
  if (pts.length < 2) return
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.strokeStyle = color
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.stroke()
}

function jitterLine(ctx: CanvasRenderingContext2D, rnd: () => number, x0: number, y0: number, x1: number, y1: number, jitter = 1.1, passes = 2, alpha = 0.62, width = 1.1): void {
  const steps = Math.max(2, Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 16))
  for (let p = 0; p < passes; p++) {
    const pts: Pt[] = []
    for (let i = 0; i <= steps; i++) {
      const t = i / steps
      pts.push([x0 + (x1 - x0) * t + (rnd() - 0.5) * jitter * 2, y0 + (y1 - y0) * t + (rnd() - 0.5) * jitter * 2])
    }
    sketchLine(ctx, pts, `rgba(48,41,33,${alpha * (p === 0 ? 1 : 0.6)})`, width * (p === 0 ? 1 : 0.7))
  }
}

function hatchRect(ctx: CanvasRenderingContext2D, rnd: () => number, x0: number, y0: number, x1: number, y1: number, angleDeg: number, spacing: number, alpha: number, width = 0.85): void {
  const cx = (x0 + x1) / 2
  const cy = (y0 + y1) / 2
  const r = Math.hypot(x1 - x0, y1 - y0)
  const rad = (angleDeg * Math.PI) / 180
  const dx = Math.cos(rad), dy = Math.sin(rad)
  const nx = -dy, ny = dx
  ctx.save()
  ctx.beginPath()
  ctx.rect(x0, y0, x1 - x0, y1 - y0)
  ctx.clip()
  for (let s = -r / 2; s <= r / 2; s += spacing * (0.85 + rnd() * 0.3)) {
    const half = r * 0.5
    sketchLine(ctx, [
      [cx + nx * s - dx * half, cy + ny * s - dy * half],
      [cx + nx * s + dx * half, cy + ny * s + dy * half],
    ], `rgba(43,37,30,${alpha})`, width)
  }
  ctx.restore()
}

function polyHatch(
  ctx: CanvasRenderingContext2D,
  pts: Pt[],
  angleDeg: number,
  spacing: number,
  alpha: number,
  width: number,
  rnd: () => number,
  color: [number, number, number] = [52, 44, 36],
): void {
  if (pts.length < 3) return
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [x, y] of pts) {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2
  const r = Math.hypot(maxX - minX, maxY - minY)
  const rad = (angleDeg * Math.PI) / 180
  const dx = Math.cos(rad), dy = Math.sin(rad)
  const nx = -dy, ny = dx
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.closePath()
  ctx.clip()
  for (let s = -r / 2; s <= r / 2; s += spacing * (0.8 + rnd() * 0.4)) {
    const half = r * 0.5
    const segs = 5
    const line: Pt[] = []
    for (let i = 0; i <= segs; i++) {
      const t = -half + (half * 2 * i) / segs
      const off = (rnd() - 0.5) * 1.6
      line.push([cx + nx * (s + off) + dx * t, cy + ny * (s + off) + dy * t])
    }
    sketchLine(ctx, line, `rgba(${color[0]},${color[1]},${color[2]},${alpha * (0.7 + rnd() * 0.5)})`, width)
  }
  ctx.restore()
}

function smoothPath(ctx: CanvasRenderingContext2D, pts: Pt[], close: boolean): void {
  if (pts.length < 2) return
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  const n = pts.length
  const last = close ? n : n - 1
  for (let i = 0; i < last; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = close ? pts[(i + 2) % n] : pts[Math.min(n - 1, i + 2)]
    const c1x = i === 0 && !close ? p1[0] : p1[0] + (p2[0] - p0[0]) / 6
    const c1y = i === 0 && !close ? p1[1] : p1[1] + (p2[1] - p0[1]) / 6
    const c2x = i + 1 === n - 1 && !close ? p2[0] : p2[0] - (p3[0] - p1[0]) / 6
    const c2y = i + 1 === n - 1 && !close ? p2[1] : p2[1] - (p3[1] - p1[1]) / 6
    ctx.bezierCurveTo(c1x, c1y, c2x, c2y, p2[0], p2[1])
  }
  if (close) ctx.closePath()
}

function loosePolyHatch(
  ctx: CanvasRenderingContext2D,
  pts: Pt[],
  angleDeg: number,
  spacing: number,
  alpha: number,
  width: number,
  rnd: () => number,
): void {
  if (pts.length < 3) return
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
  for (const [x, y] of pts) {
    if (x < minX) minX = x
    if (y < minY) minY = y
    if (x > maxX) maxX = x
    if (y > maxY) maxY = y
  }
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2
  const r = Math.hypot(maxX - minX, maxY - minY)
  const rad = (angleDeg * Math.PI) / 180
  const dx = Math.cos(rad), dy = Math.sin(rad)
  const nx = -dy, ny = dx
  ctx.save()
  ctx.beginPath()
  ctx.moveTo(pts[0][0], pts[0][1])
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1])
  ctx.closePath()
  ctx.clip()
  ctx.lineCap = 'round'
  for (let s = -r / 2; s <= r / 2; s += spacing * (0.82 + rnd() * 0.36)) {
    let t = -r * 0.5
    while (t < r * 0.5) {
      const segLen = 55 + rnd() * 150
      const t1 = Math.min(r * 0.5, t + segLen)
      const a = t1 - t
      if (a < 14) break
      const fade = Math.sin((Math.min(1, (s + r / 2) / r)) * Math.PI)
      const lineAlpha = alpha * (0.55 + rnd() * 0.45) * (0.55 + 0.45 * fade)
      const seg: Pt[] = []
      const off = (rnd() - 0.5) * 1.4
      for (let k = 0; k <= 4; k++) {
        const tt = t + (a * k) / 4
        seg.push([cx + nx * (s + off + (rnd() - 0.5) * 0.7) + dx * tt, cy + ny * (s + off) + dy * tt])
      }
      sketchLine(ctx, seg, `rgba(46,38,30,${lineAlpha.toFixed(3)})`, width * (0.85 + rnd() * 0.3))
      t = t1 + 8 + rnd() * 34
    }
  }
  ctx.restore()
}

function fireboxOutlinePts(): Pt[] {
  const pts: Pt[] = [[FB.x0, FB.yBase]]
  for (let i = 0; i <= 40; i++) {
    const t = i / 40
    const u = 1 - t
    const x = u * u * FB.x0 + 2 * u * t * (W / 2) + t * t * FB.x1
    const y = u * u * (FB.yTop + 38) + 2 * u * t * (FB.yTop - 36) + t * t * (FB.yTop + 38)
    pts.push([x, y])
  }
  pts.push([FB.x1, FB.yBase])
  return pts
}

function fireboxPath(ctx: CanvasRenderingContext2D): void {
  ctx.beginPath()
  ctx.moveTo(FB.x0, FB.yBase)
  ctx.lineTo(FB.x0, FB.yTop + 38)
  ctx.quadraticCurveTo(W / 2, FB.yTop - 36, FB.x1, FB.yTop + 38)
  ctx.lineTo(FB.x1, FB.yBase)
  ctx.closePath()
}

export class Hearth {
  private canvas: HTMLCanvasElement
  private ctx: CanvasRenderingContext2D
  private staticLayer: HTMLCanvasElement
  private backLogs: HTMLCanvasElement
  private frontLogs: HTMLCanvasElement
  private raf = 0
  private lastDraw = 0
  private running = false
  private destroyed = false
  private dpr = 1
  private reducedMotion: boolean
  private tongues: Array<{ x: number; h: number; w: number; ph: number; sp: number; core: boolean; lean: number; bendAmp: number; yOff?: number }> = []
  private sparks: Array<{ x: number; y: number; vx: number; vy: number; life: number; max: number; red: boolean }> = []
  private coals: Array<{ pts: Pt[]; ph: number; x: number; y: number; hot: number }> = []
  private t = 0
  private ro: ResizeObserver | null = null

  constructor(canvas: HTMLCanvasElement, reducedMotion = false) {
    this.canvas = canvas
    this.reducedMotion = reducedMotion
    const ctx = canvas.getContext('2d')
    if (!ctx) throw new Error('Canvas 2D unavailable')
    this.ctx = ctx
    this.staticLayer = document.createElement('canvas')
    this.backLogs = document.createElement('canvas')
    this.frontLogs = document.createElement('canvas')
    this.dpr = Math.min(2, window.devicePixelRatio || 1)
    this.setupParticles()
    this.renderStaticLayers()
    if (typeof ResizeObserver !== 'undefined') {
      this.ro = new ResizeObserver(() => {
        const w = this.canvas.clientWidth
        if (w > 0 && Math.abs(w - this.lastCssW) > 4) {
          this.lastCssW = w
          this.renderStaticLayers()
          this.drawFrame(this.t)
        }
      })
      this.ro.observe(canvas)
    }
  }

  private lastCssW = 0

  private setupParticles(): void {
    const rnd = mulberry32(20261230)
    const heroes: Array<[number, number, number, number, number]> = [
      [0.08, 104, 40, -1, 3],
      [0.24, 176, 56, 1, 0],
      [0.41, 126, 48, -1, 4],
      [0.58, 216, 64, 1, -2],
      [0.75, 150, 50, -1, 3],
      [0.91, 112, 40, 1, 2],
    ]
    heroes.forEach(([u, h, w, lean, yOff], idx) => {
      this.tongues.push({
        x: FB.x0 + 62 + u * (FB.x1 - FB.x0 - 124),
        h: h * (0.95 + rnd() * 0.1),
        w: w * (0.94 + rnd() * 0.12),
        ph: rnd() * Math.PI * 2,
        sp: 1.1 + rnd() * 0.45,
        core: true,
        lean,
        bendAmp: 36 + rnd() * 22,
        yOff,
      })
      void idx
    })
    for (let i = 0; i < 6; i++) {
      const u = 0.06 + (i / 5) * 0.88
      this.tongues.push({
        x: FB.x0 + 58 + u * (FB.x1 - FB.x0 - 116) + (rnd() - 0.5) * 10,
        h: 62 + rnd() * 46,
        w: 28 + rnd() * 14,
        ph: rnd() * Math.PI * 2,
        sp: 1.5 + rnd() * 0.7,
        core: false,
        lean: i % 2 === 0 ? 1 : -1,
        bendAmp: 16 + rnd() * 12,
      })
    }
    for (let i = 0; i < 54; i++) {
      const cx = FB.x0 + 92 + rnd() * (FB.x1 - FB.x0 - 184)
      const cy = 294 + (rnd() - 0.5) * 20 + Math.pow(Math.abs(cx - W / 2) / 170, 2) * 12
      const r = 7 + rnd() * 13
      const pts: Pt[] = []
      const sides = 6 + Math.floor(rnd() * 3)
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2
        pts.push([cx + Math.cos(a) * r * (0.8 + rnd() * 0.4), cy + Math.sin(a) * r * 0.58 * (0.8 + rnd() * 0.4)])
      }
      this.coals.push({ pts, ph: rnd() * 10, x: cx, y: cy, hot: rnd() })
    }
    for (let i = 0; i < 11; i++) this.sparks.push(this.newSpark(rnd, true))
  }

  private newSpark(rnd: () => number, initial = false) {
    return {
      x: FB.x0 + 105 + rnd() * (FB.x1 - FB.x0 - 210),
      y: initial ? 180 + rnd() * 115 : 298 - rnd() * 12,
      vx: (rnd() - 0.5) * 0.5,
      vy: -(0.6 + rnd() * 1.3),
      life: initial ? rnd() : 0,
      max: 1,
      red: rnd() < 0.68,
    }
  }

  private renderStaticLayers(): void {
    const cssW = this.canvas.clientWidth || 1000
    this.lastCssW = cssW
    const pxW = Math.round(cssW * this.dpr)
    const pxH = Math.round((pxW * H) / W)
    for (const c of [this.canvas, this.staticLayer, this.backLogs, this.frontLogs]) {
      c.width = pxW
      c.height = pxH
    }
    const prep = (c: HTMLCanvasElement): CanvasRenderingContext2D => {
      const ctx = c.getContext('2d')!
      ctx.setTransform(pxW / W, 0, 0, pxW / W, 0, 0)
      return ctx
    }
    this.drawArchitecture(prep(this.staticLayer))
    this.drawLogsLayer(prep(this.backLogs), false)
    this.drawLogsLayer(prep(this.frontLogs), true)
  }

  private drawArchitecture(ctx: CanvasRenderingContext2D): void {
    const rnd = mulberry32(4711)

    // warm cream sketch paper sheet base (same look in all room themes)
    ctx.fillStyle = '#f2ede1'
    ctx.fillRect(0, 0, W, H)

    // subtle warm watercolor wash behind firebox (very transparent, no glow)
    ctx.save()
    const wash = ctx.createRadialGradient(W / 2, 226, 30, W / 2, 226, 370)
    wash.addColorStop(0, 'rgba(212, 126, 52, 0.13)')
    wash.addColorStop(0.55, 'rgba(204, 118, 60, 0.05)')
    wash.addColorStop(1, 'rgba(204, 118, 60, 0)')
    ctx.fillStyle = wash
    ctx.fillRect(0, 0, W, H)
    ctx.restore()

    // firebox soot interior: airy graphite on cream paper, darker at throat & jambs, warm light center
    const fbPts = fireboxOutlinePts()
    ctx.save()
    fireboxPath(ctx)
    ctx.fillStyle = 'rgba(92, 72, 52, 0.055)'
    ctx.fill()
    ctx.clip()
    const sootGrad = ctx.createRadialGradient(W / 2, 256, 50, W / 2, 205, 285)
    sootGrad.addColorStop(0, 'rgba(74, 56, 40, 0.02)')
    sootGrad.addColorStop(0.65, 'rgba(68, 52, 38, 0.09)')
    sootGrad.addColorStop(1, 'rgba(52, 40, 30, 0.20)')
    ctx.fillStyle = sootGrad
    ctx.fillRect(FB.x0 - 10, FB.yTop - 60, FB.x1 - FB.x0 + 20, FB.yBase - FB.yTop + 70)

    // loose broken single-direction strokes across interior (no mechanical grid)
    loosePolyHatch(ctx, fbPts, -27, 7.8, 0.2, 0.85, rnd)
    loosePolyHatch(ctx, fbPts, -31, 11.5, 0.13, 0.75, rnd)

    // interior back-wall brick courses hinted lightly in pencil
    for (let y = FB.yTop + 22; y < FB.yBase - 10; y += 24) {
      const segStart = FB.x0 + rnd() * 30
      const segEnd = FB.x1 - rnd() * 30
      sketchLine(ctx, [[segStart, y + (rnd() - 0.5)], [(segStart + segEnd) / 2, y + (rnd() - 0.5) * 1.4], [segEnd, y + (rnd() - 0.5)]], 'rgba(48,38,28,0.14)', 0.8)
      const off = ((Math.round(y / 24) % 2) * 34)
      for (let x = FB.x0 + 24 + off; x < FB.x1 - 20; x += 68) {
        if (rnd() < 0.3) continue
        sketchLine(ctx, [[x, y], [x + (rnd() - 0.5) * 1.6, y + 11 + rnd() * 10]], 'rgba(48,38,28,0.12)', 0.75)
      }
    }

    // dense graphite soot concentrated in arch throat crescent & side pockets
    const throatOuter = fireboxOutlinePts()
    const throatInner: Pt[] = []
    for (let i = 0; i < throatOuter.length - 2; i++) {
      const [x, y] = throatOuter[throatOuter.length - 2 - i]
      throatInner.push([x, Math.min(FB.yBase - 40, y + 38 + Math.sin(i) * 5)])
    }
    const throatPoly = throatOuter.slice(1, -1).concat(throatInner)
    loosePolyHatch(ctx, throatPoly, -38, 3.8, 0.34, 0.85, rnd)
    loosePolyHatch(ctx, throatPoly, 46, 5.6, 0.2, 0.8, rnd)
    loosePolyHatch(ctx, [[FB.x0, FB.yBase], [FB.x0 + 62, FB.yBase], [FB.x0 + 44, FB.yTop + 40], [FB.x0, FB.yTop + 38]], -24, 4.2, 0.26, 0.85, rnd)
    loosePolyHatch(ctx, [[FB.x1 - 62, FB.yBase], [FB.x1, FB.yBase], [FB.x1, FB.yTop + 38], [FB.x1 - 44, FB.yTop + 40]], 24, 4.2, 0.26, 0.85, rnd)
    ctx.restore()

    // crisp double graphite arch & jamb outline
    fireboxPath(ctx)
    ctx.strokeStyle = 'rgba(52, 43, 34, 0.78)'
    ctx.lineWidth = 1.5
    ctx.stroke()
    fireboxPath(ctx)
    ctx.strokeStyle = 'rgba(52, 43, 34, 0.36)'
    ctx.lineWidth = 0.85
    ctx.stroke()

    // brick surround piers
    const leftX0 = 196, leftX1 = FB.x0
    const rightX0 = FB.x1, rightX1 = 844
    const brickH = 25
    for (const [bx0, bx1] of [[leftX0, leftX1], [rightX0, rightX1]]) {
      for (let row = 0; row < 9; row++) {
        const y0 = FB.yBase - (row + 1) * brickH
        const y1 = y0 + brickH
        const cols = 2
        const cw = (bx1 - bx0) / cols
        const shift = (row % 2) * (cw * 0.5)
        for (let c = -1; c <= cols; c++) {
          let x0 = bx0 + c * cw + shift
          let x1 = x0 + cw
          x0 = Math.max(bx0, x0); x1 = Math.min(bx1, x1)
          if (x1 - x0 < 8) continue
          const lit = bx0 === leftX1 ? (x1 - bx0) / (bx1 - bx0) : (rightX1 - x0) / (rightX1 - rightX0)
          ctx.fillStyle = `rgba(176, 96, 52, ${0.06 + (1 - lit) * 0.11})`
          ctx.fillRect(x0 + 1, y0 + 1, x1 - x0 - 2, brickH - 2)
          jitterLine(ctx, rnd, x0, y0, x1, y0, 1.1, 2, 0.62, 1.1)
          jitterLine(ctx, rnd, x0, y1, x1, y1, 1.1, 2, 0.62, 1.1)
          jitterLine(ctx, rnd, x0, y0, x0, y1, 0.9, 1, 0.6, 1.05)
          jitterLine(ctx, rnd, x1, y0, x1, y1, 0.9, 1, 0.6, 1.05)
          // pencil hatching on brick lower edge & inner shadow
          const hh = 5 + rnd() * 5
          hatchRect(ctx, rnd, x0 + 3, y1 - hh, x1 - 3, y1 - 1, -28, 3.2, 0.22, 0.75)
          if (lit < 0.35) hatchRect(ctx, rnd, x0 + 1, y0 + 2, x0 + 10, y1 - 1, 55, 2.8, 0.25, 0.75)
        }
      }
    }

    // arch voussoir bricks around firebox arch
    const cx = W / 2
    const arcN = 17
    for (let i = 0; i < arcN; i++) {
      const a0 = Math.PI + (i / arcN) * Math.PI
      const a1 = Math.PI + ((i + 1) / arcN) * Math.PI
      const rInX = (FB.x1 - FB.x0) / 2, rInY = 62
      const rOutX = rInX + 44, rOutY = rInY + 42
      const ay = FB.yTop + 36
      const p = (a: number, rx: number, ry: number): Pt => [cx + Math.cos(a) * rx, ay + Math.sin(a) * ry]
      const q0 = p(a0, rInX, rInY), q1 = p(a1, rInX, rInY), q2 = p(a1, rOutX, rOutY), q3 = p(a0, rOutX, rOutY)
      ctx.beginPath()
      ctx.moveTo(q0[0], q0[1]); ctx.lineTo(q1[0], q1[1]); ctx.lineTo(q2[0], q2[1]); ctx.lineTo(q3[0], q3[1]); ctx.closePath()
      ctx.fillStyle = `rgba(172, 104, 58, ${0.1 + Math.sin((i / arcN) * Math.PI) * 0.1})`
      ctx.fill()
      sketchLine(ctx, [q0, q1, q2, q3, q0], 'rgba(48,41,33,0.62)', 1.05)
      // radial hatch inside voussoir
      for (let k = 1; k < 6; k++) {
        const f = k / 6
        const inner = p(a0 + (a1 - a0) * f, rInX + 4, rInY + 4)
        const outer = p(a0 + (a1 - a0) * f, rOutX - 5, rOutY - 5)
        sketchLine(ctx, [inner, outer], `rgba(52,43,34,${0.14 + rnd() * 0.12})`, 0.8)
      }
    }

    // outer chimney breast vertical edges (loose lines framing composition)
    jitterLine(ctx, rnd, leftX0, FB.yBase, leftX0, FB.yTop + 44, 1.3, 2, 0.5, 1.15)
    jitterLine(ctx, rnd, rightX1, FB.yBase, rightX1, FB.yTop + 44, 1.3, 2, 0.5, 1.15)
    for (let y = FB.yTop + 54; y < FB.yBase - 20; y += brickH * 2) {
      sketchLine(ctx, [[leftX0, y], [leftX0 - 24, y]], 'rgba(48,41,33,0.42)', 1)
      sketchLine(ctx, [[rightX1, y], [rightX1 + 24, y]], 'rgba(48,41,33,0.42)', 1)
    }

    // mantel shelf (heavy slab at y=64..80) spanning wide
    const mx0 = 112, mx1 = 928, my0 = 64, my1 = 82
    ctx.fillStyle = '#efe6d5'
    ctx.fillRect(mx0, my0, mx1 - mx0, my1 - my0)
    // top surface perspective strip
    ctx.fillStyle = '#f6efe2'
    ctx.beginPath()
    ctx.moveTo(mx0 + 14, my0 - 8)
    ctx.lineTo(mx1 - 14, my0 - 8)
    ctx.lineTo(mx1, my0)
    ctx.lineTo(mx0, my0)
    ctx.closePath()
    ctx.fill()
    sketchLine(ctx, [[mx0 + 14, my0 - 8], [mx1 - 14, my0 - 8]], 'rgba(48,41,33,0.62)', 1.2)
    jitterLine(ctx, rnd, mx0, my0, mx1, my0, 1.0, 2, 0.75, 1.35)
    jitterLine(ctx, rnd, mx0, my1, mx1, my1, 1.0, 2, 0.72, 1.3)
    jitterLine(ctx, rnd, mx0, my0, mx0, my1, 0.6, 1, 0.65, 1.2)
    jitterLine(ctx, rnd, mx1, my0, mx1, my1, 0.6, 1, 0.65, 1.2)
    // wood/stone grain hatching on mantel face
    for (let i = 0; i < 120; i++) {
      const gx = mx0 + 6 + rnd() * (mx1 - mx0 - 12)
      const gy = my0 + 3 + rnd() * (my1 - my0 - 6)
      const len = 14 + rnd() * 46
      sketchLine(ctx, [[gx, gy], [Math.min(mx1 - 3, gx + len), gy + (rnd() - 0.5) * 2]], `rgba(66,53,39,${0.14 + rnd() * 0.16})`, 0.75)
    }
    hatchRect(ctx, rnd, mx0 + 1, my1 - 5, mx1 - 1, my1 - 1, 0, 2.2, 0.2, 0.75)

    // corbels under mantel
    for (const cxp of [168, 872]) {
      jitterLine(ctx, rnd, cxp - 12, my1, cxp - 12, my1 + 24, 0.8, 1, 0.55, 1.1)
      jitterLine(ctx, rnd, cxp + 12, my1, cxp + 12, my1 + 24, 0.8, 1, 0.55, 1.1)
      jitterLine(ctx, rnd, cxp - 12, my1 + 24, cxp + 12, my1 + 24, 0.8, 1, 0.55, 1.1)
      hatchRect(ctx, rnd, cxp - 10, my1 + 2, cxp + 10, my1 + 22, -45, 3.4, 0.2)
    }

    // hearthstone slab
    const hsx0 = 124, hsx1 = 916, hsy0 = FB.yBase, hsy1 = 336
    ctx.fillStyle = '#e9dfcc'
    ctx.fillRect(hsx0, hsy0, hsx1 - hsx0, hsy1 - hsy0)
    // stone joints
    for (const jx of [280, 446, 612, 778]) {
      jitterLine(ctx, rnd, jx, hsy0 + 1, jx + (rnd() - 0.5) * 3, hsy1, 0.6, 1, 0.45, 0.95)
    }
    jitterLine(ctx, rnd, hsx0, hsy0, hsx1, hsy0, 0.9, 2, 0.7, 1.3)
    jitterLine(ctx, rnd, hsx0, hsy1, hsx1, hsy1, 1.0, 2, 0.68, 1.25)
    // front apron of hearthstone
    jitterLine(ctx, rnd, hsx0 - 8, hsy1 + 7, hsx1 + 8, hsy1 + 7, 1.0, 2, 0.5, 1.0)
    // ground shadow pencil lines beneath hearthstone (like P4 floor lines)
    for (let i = 0; i < 42; i++) {
      const gx = 90 + rnd() * (W - 180)
      const gy = hsy1 + 11 + rnd() * 16
      const len = 30 + rnd() * 120 * (1 - Math.abs(gx - W / 2) / 520)
      sketchLine(ctx, [[gx, gy], [gx + len, gy + (rnd() - 0.5) * 1.4]], `rgba(60,50,40,${0.1 + rnd() * 0.12})`, 0.8)
    }

    // ash pile inside firebox floor
    for (let i = 0; i < 60; i++) {
      const ax = FB.x0 + 60 + rnd() * (FB.x1 - FB.x0 - 120)
      const ay = 302 + rnd() * 11
      sketchLine(ctx, [[ax, ay], [ax + 4 + rnd() * 8, ay - 0.5]], `rgba(196,184,164,${0.22 + rnd() * 0.2})`, 0.9)
    }

    // small log basket on left of hearthstone
    this.drawBasket(ctx, rnd, 152, 286)
    // cast iron kettle on right
    this.drawKettle(ctx, rnd, 858, 306)
    // poker & tongs leaning near right pier
    this.drawTools(ctx, rnd)
  }

  private drawBasket(ctx: CanvasRenderingContext2D, rnd: () => number, x: number, y: number): void {
    // logs in basket (cut ends with growth rings)
    const logs: Array<[number, number, number]> = [[14, -8, 11], [34, -12, 12], [52, -4, 10], [24, 8, 11], [44, 10, 12]]
    for (const [dx, dy, r] of logs) {
      ctx.beginPath()
      ctx.ellipse(x + dx, y + dy, r, r * 0.9, 0, 0, Math.PI * 2)
      ctx.fillStyle = '#e5d8bf'
      ctx.fill()
      ctx.strokeStyle = 'rgba(52,41,30,0.68)'
      ctx.lineWidth = 1
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(x + dx, y + dy, r * 0.55, r * 0.48, 0.3, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(52,41,30,0.36)'
      ctx.lineWidth = 0.75
      ctx.stroke()
    }
    // basket body
    ctx.beginPath()
    ctx.moveTo(x - 4, y - 2)
    ctx.lineTo(x + 66, y - 2)
    ctx.lineTo(x + 58, y + 28)
    ctx.lineTo(x + 4, y + 28)
    ctx.closePath()
    ctx.fillStyle = '#d8c7a7'
    ctx.fill()
    sketchLine(ctx, [[x - 4, y - 2], [x + 66, y - 2], [x + 58, y + 28], [x + 4, y + 28], [x - 4, y - 2]], 'rgba(48,41,33,0.72)', 1.3)
    for (let r = 3; r < 26; r += 4.5) {
      sketchLine(ctx, [[x - 2 + r * 0.12, y + r], [x + 64 - r * 0.16, y + r]], 'rgba(60,46,32,0.45)', 0.85)
    }
    for (let dx = 4; dx < 62; dx += 7) {
      sketchLine(ctx, [[x + dx, y], [x + dx - 1, y + 27]], 'rgba(60,46,32,0.32)', 0.8)
    }
  }

  private drawKettle(ctx: CanvasRenderingContext2D, rnd: () => number, x: number, y: number): void {
    // body
    ctx.beginPath()
    ctx.moveTo(x - 22, y)
    ctx.bezierCurveTo(x - 32, y - 12, x - 28, y - 28, x - 14, y - 32)
    ctx.lineTo(x + 14, y - 32)
    ctx.bezierCurveTo(x + 28, y - 28, x + 32, y - 12, x + 22, y)
    ctx.closePath()
    ctx.fillStyle = '#3c342c'
    ctx.fill()
    ctx.strokeStyle = 'rgba(38,31,25,0.85)'
    ctx.lineWidth = 1.3
    ctx.stroke()
    // spout
    ctx.beginPath()
    ctx.moveTo(x - 24, y - 12)
    ctx.lineTo(x - 38, y - 26)
    ctx.lineTo(x - 34, y - 29)
    ctx.lineTo(x - 20, y - 20)
    ctx.closePath()
    ctx.fillStyle = '#4a4036'
    ctx.fill()
    ctx.stroke()
    // handle arc
    ctx.beginPath()
    ctx.arc(x, y - 32, 18, Math.PI, 0)
    ctx.strokeStyle = 'rgba(38,31,25,0.85)'
    ctx.lineWidth = 2.2
    ctx.stroke()
    // lid
    sketchLine(ctx, [[x - 14, y - 32], [x + 14, y - 32]], 'rgba(230,218,198,0.45)', 1)
    ctx.beginPath()
    ctx.arc(x, y - 35, 2.4, 0, Math.PI * 2)
    ctx.fillStyle = '#2e2720'
    ctx.fill()
    // warm highlight pencil strokes on kettle belly
    for (let i = 0; i < 9; i++) {
      const yy = y - 6 - i * 2.6
      sketchLine(ctx, [[x - 18 + i * 0.8, yy], [x - 8 + i * 0.5, yy - 0.5]], `rgba(214,142,72,${0.2 + rnd() * 0.2})`, 0.9)
    }
    // cross hatch shadow on right side
    for (let i = 0; i < 10; i++) {
      sketchLine(ctx, [[x + 8 + i, y - 30 + i], [x + 20 + i * 0.4, y - 2 - i]], 'rgba(20,16,12,0.35)', 0.8)
    }
  }

  private drawTools(ctx: CanvasRenderingContext2D, rnd: () => number): void {
    const baseX = 806
    // poker
    jitterLine(ctx, rnd, baseX - 22, 78, baseX, 322, 0.7, 1, 0.72, 1.5)
    ctx.beginPath()
    ctx.arc(baseX - 22.5, 76, 3.5, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(48,41,33,0.75)'
    ctx.lineWidth = 1.2
    ctx.stroke()
    // small brush
    jitterLine(ctx, rnd, baseX + 2, 90, baseX + 24, 322, 0.7, 1, 0.68, 1.3)
    ctx.fillStyle = '#5a4835'
    ctx.fillRect(baseX + 20, 322, 9, 12)
    sketchLine(ctx, [[baseX + 20, 322], [baseX + 29, 322], [baseX + 29, 334], [baseX + 20, 334], [baseX + 20, 322]], 'rgba(48,41,33,0.7)', 1)
  }

  private drawLogsLayer(ctx: CanvasRenderingContext2D, front: boolean): void {
    const rnd = mulberry32(front ? 9917 : 3313)
    type Log = { x0: number; y0: number; x1: number; y1: number; r: number }
    const back: Log[] = [
      { x0: 356, y0: 286, x1: 520, y1: 258, r: 15 },
      { x0: 684, y0: 286, x1: 528, y1: 256, r: 15 },
      { x0: 420, y0: 252, x1: 640, y1: 272, r: 13 },
    ]
    const fore: Log[] = [
      { x0: 346, y0: 300, x1: 566, y1: 282, r: 17 },
      { x0: 694, y0: 300, x1: 474, y1: 284, r: 17 },
      { x0: 396, y0: 310, x1: 648, y1: 306, r: 15 },
    ]
    for (const L of (front ? fore : back)) {
      const dx = L.x1 - L.x0, dy = L.y1 - L.y0
      const len = Math.hypot(dx, dy)
      const nx = -dy / len, ny = dx / len
      const r = L.r
      ctx.save()
      ctx.beginPath()
      ctx.moveTo(L.x0 + nx * r, L.y0 + ny * r)
      ctx.lineTo(L.x1 + nx * r * 0.9, L.y1 + ny * r * 0.9)
      ctx.lineTo(L.x1 - nx * r * 0.9, L.y1 - ny * r * 0.9)
      ctx.lineTo(L.x0 - nx * r, L.y0 - ny * r)
      ctx.closePath()
      ctx.fillStyle = front ? '#cbb999' : '#bfae90'
      ctx.fill()
      ctx.clip()
      // dense pencil bark hatching along length (graphite over paper)
      for (let i = 0; i < 78; i++) {
        const t0 = rnd() * 0.85, t1 = Math.min(1, t0 + 0.14 + rnd() * 0.32)
        const off = (rnd() - 0.5) * 2 * r
        sketchLine(ctx, [
          [L.x0 + dx * t0 + nx * off, L.y0 + dy * t0 + ny * off],
          [L.x0 + dx * t1 + nx * (off + (rnd() - 0.5) * 2), L.y0 + dy * t1 + ny * (off + (rnd() - 0.5) * 2)],
        ], rnd() < 0.35 ? 'rgba(40,30,22,0.62)' : 'rgba(72,52,34,0.48)', 0.8 + rnd() * 0.6)
      }
      // cross crack hatches
      for (let t = 0.08; t < 0.95; t += 0.07) {
        sketchLine(ctx, [
          [L.x0 + dx * t + nx * (r * 0.6), L.y0 + dy * t + ny * (r * 0.6)],
          [L.x0 + dx * (t + 0.015) + nx * (-r * 0.6), L.y0 + dy * (t + 0.015) + ny * (-r * 0.6)],
        ], 'rgba(20,14,10,0.4)', 0.8)
      }
      ctx.restore()
      // log outline double pencil stroke
      sketchLine(ctx, [[L.x0 + nx * r, L.y0 + ny * r], [L.x1 + nx * r * 0.9, L.y1 + ny * r * 0.9]], 'rgba(26,20,15,0.85)', 1.4)
      sketchLine(ctx, [[L.x0 - nx * r, L.y0 - ny * r], [L.x1 - nx * r * 0.9, L.y1 - ny * r * 0.9]], 'rgba(26,20,15,0.85)', 1.4)
      // cut end rings
      ctx.beginPath()
      ctx.ellipse(L.x0, L.y0, r * 0.72, r, Math.atan2(dy, dx) + Math.PI / 2, 0, Math.PI * 2)
      ctx.fillStyle = '#9b7b55'
      ctx.fill()
      ctx.strokeStyle = 'rgba(38,28,20,0.8)'
      ctx.lineWidth = 1.1
      ctx.stroke()
      ctx.beginPath()
      ctx.ellipse(L.x0, L.y0, r * 0.4, r * 0.56, Math.atan2(dy, dx) + Math.PI / 2, 0, Math.PI * 2)
      ctx.strokeStyle = 'rgba(58,40,26,0.55)'
      ctx.lineWidth = 0.8
      ctx.stroke()
    }
  }

  start(): void {
    if (this.running || this.destroyed) return
    this.running = true
    const loop = (now: number) => {
      if (!this.running || this.destroyed) return
      const interval = this.reducedMotion ? 130 : 42
      if (now - this.lastDraw >= interval) {
        const dt = Math.min(0.1, (now - (this.lastDraw || now - interval)) / 1000)
        this.lastDraw = now
        this.t += dt * (this.reducedMotion ? 0.25 : 1)
        this.drawFrame(this.t)
      }
      this.raf = requestAnimationFrame(loop)
    }
    this.raf = requestAnimationFrame(loop)
  }

  drawFrame(t: number): void {
    const ctx = this.ctx
    const c = this.canvas
    ctx.setTransform(1, 0, 0, 1, 0, 0)
    ctx.clearRect(0, 0, c.width, c.height)
    ctx.drawImage(this.staticLayer, 0, 0)
    ctx.setTransform(c.width / W, 0, 0, c.width / W, 0, 0)

    // watercolor blush on bricks breathing with fire (light wash, paper visible)
    const breathe = 0.5 + 0.28 * Math.sin(t * 1.7) + 0.22 * Math.sin(t * 2.9 + 1.1)
    ctx.save()
    const warm = ctx.createRadialGradient(W / 2, 258, 20, W / 2, 258, 320)
    warm.addColorStop(0, `rgba(218, 128, 52, ${0.11 + breathe * 0.05})`)
    warm.addColorStop(0.6, `rgba(206, 110, 56, ${0.04 + breathe * 0.02})`)
    warm.addColorStop(1, 'rgba(196, 92, 40, 0)')
    ctx.fillStyle = warm
    ctx.fillRect(120, 50, W - 240, 286)

    // ember bed coals: graphite cross-hatched stones with cinnabar cracks & vermilion wash
    ctx.save()
    ctx.beginPath()
    ctx.ellipse(W / 2, 296, 192, 26, 0, 0, Math.PI * 2)
    ctx.fillStyle = `rgba(212, 78, 38, ${0.14 + breathe * 0.07})`
    ctx.fill()
    ctx.restore()

    for (const coal of this.coals) {
      const pulse = 0.5 + 0.5 * Math.sin(t * (1.3 + coal.hot) + coal.ph) * Math.cos(t * 2.1 + coal.ph * 0.5)
      const alpha = 0.28 + pulse * (0.5 + coal.hot * 0.25)
      ctx.beginPath()
      coal.pts.forEach(([x, y], idx) => idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))
      ctx.closePath()
      ctx.fillStyle = `rgba(235, 222, 198, ${0.5 + pulse * 0.25})`
      ctx.fill()
      ctx.save()
      ctx.clip()
      polyHatch(ctx, coal.pts, -38, 3.2, 0.55, 0.8, () => 0.5, [48, 38, 30])
      ctx.restore()
      ctx.beginPath()
      coal.pts.forEach(([x, y], idx) => idx === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y))
      ctx.closePath()
      ctx.strokeStyle = 'rgba(38, 29, 22, 0.78)'
      ctx.lineWidth = 1.05
      ctx.stroke()
      // vermilion/red-pencil hot seams
      sketchLine(ctx, [[coal.x - 5, coal.y + 1], [coal.x, coal.y - 2], [coal.x + 6, coal.y]], `rgba(212, 64, 34, ${alpha})`, 1.35)
      if (pulse > 0.72) {
        sketchLine(ctx, [[coal.x - 2, coal.y - 1], [coal.x + 3, coal.y - 1.5]], `rgba(236, 152, 58, ${(pulse - 0.6) * 1.4})`, 1.1)
      }
    }

    // flames + sparks clipped to firebox opening (keep book & mantel untouched)
    ctx.save()
    fireboxPath(ctx)
    ctx.clip()

    // back logs first
    ctx.drawImage(this.backLogs, 0, 0, W, H)

    // flame tongues: watercolor washes then graphite & vermilion hatching
    const sorted = [...this.tongues].sort((a, b) => b.h - a.h)
    for (const tg of sorted) {
      this.drawTongue(ctx, tg, t)
    }

    // front logs over lower flame roots
    ctx.drawImage(this.frontLogs, 0, 0, W, H)

    // blue-violet gas base wash & curling blue pencil licks around log edges (drawn in front so blue accent reads)
    ctx.save()
    const blueWash = ctx.createLinearGradient(0, 300, 0, 252)
    blueWash.addColorStop(0, 'rgba(76, 99, 128, 0.24)')
    blueWash.addColorStop(1, 'rgba(76, 99, 128, 0)')
    ctx.fillStyle = blueWash
    ctx.fillRect(FB.x0 + 80, 252, FB.x1 - FB.x0 - 160, 48)
    for (let i = 0; i < 26; i++) {
      const bx = FB.x0 + 92 + (i / 25) * (FB.x1 - FB.x0 - 184)
      const by = 288 + (i % 3) * 3
      const pts: Pt[] = []
      for (let k = 0; k <= 8; k++) {
        const s = k / 8
        pts.push([bx + Math.sin(s * 4.6 + t * 2.8 + i) * 8 * s + (i % 2 ? 7 : -7) * s, by - s * (20 + 18 * (0.5 + 0.5 * Math.sin(t * 3.8 + i)))])
      }
      smoothPath(ctx, pts, false)
      ctx.strokeStyle = `rgba(64, 90, 132, ${(0.5 + 0.16 * Math.sin(t * 3 + i)).toFixed(3)})`
      ctx.lineWidth = 1.2
      ctx.lineCap = 'round'
      ctx.stroke()
    }
    ctx.restore()

    // front ember cracks on logs (red pencil ticks)
    for (let i = 0; i < 18; i++) {
      const lx = 370 + ((i * 71) % 300)
      const ly = 291 + Math.sin(i * 2.3) * 7
      const a = 0.35 + 0.45 * (0.5 + 0.5 * Math.sin(t * 3.4 + i * 1.9))
      sketchLine(ctx, [[lx, ly], [lx + 6, ly - 1.5], [lx + 11, ly]], `rgba(218, 74, 34, ${a})`, 1.25)
    }

    // sparks (rise only inside firebox, fade before y=105)
    const rnd = mulberry32(Math.floor(t * 60) + 7)
    for (const sp of this.sparks) {
      sp.x += sp.vx + Math.sin(t * 3 + sp.life * 8) * 0.4
      sp.y += sp.vy * (this.reducedMotion ? 0.3 : 1.35)
      sp.life += 0.012
      if (sp.y < 104 || sp.life > 1.6) {
        Object.assign(sp, this.newSpark(rnd, false))
        continue
      }
      const a = Math.max(0, Math.min(1, (sp.y - 104) / 55)) * (1 - sp.life / 2.2)
      sketchLine(ctx, [[sp.x, sp.y], [sp.x - sp.vx * 2.4, sp.y - sp.vy * 3.2]], sp.red ? `rgba(214, 82, 42, ${a * 0.85})` : `rgba(214, 152, 56, ${a * 0.8})`, 1.4)
    }

    // faint smoke wisps near flue throat
    for (let s = 0; s < 4; s++) {
      const sx0 = W / 2 - 50 + s * 32
      const pts: Pt[] = []
      for (let k = 0; k <= 12; k++) {
        const yy = 172 - k * 6
        pts.push([sx0 + Math.sin(t * 0.9 + k * 0.45 + s * 2) * (4 + k * 0.9), yy])
      }
      sketchLine(ctx, pts, `rgba(206, 192, 168, ${0.07 + 0.03 * Math.sin(t + s)})`, 1.0)
    }

    ctx.restore() // end firebox clip
  }

  private drawTongue(
    ctx: CanvasRenderingContext2D,
    tg: { x: number; h: number; w: number; ph: number; sp: number; core: boolean; lean: number; bendAmp: number; yOff?: number },
    t: number,
  ): void {
    const baseY = 292 + (tg.yOff || 0)
    const sway = Math.sin(t * tg.sp * 0.7 + tg.ph) * 8
    const hNow = tg.h * (0.9 + 0.13 * Math.sin(t * tg.sp * 1.9 + tg.ph) + 0.06 * Math.sin(t * tg.sp * 3.7 + tg.ph * 2))

    const centerAt = (s: number): number => {
      const wave = Math.sin(t * tg.sp * 1.1 + tg.ph + s * 3.4) * 19 * Math.pow(s, 1.25)
      const hook = tg.bendAmp * Math.sin(t * tg.sp * 0.7 + tg.ph) * Math.pow(s, 2.4)
      return tg.x + sway * s + tg.lean * tg.bendAmp * 0.65 * Math.pow(s, 1.5) + wave + hook
    }
    const widthAt = (s: number): number => {
      const ss = Math.min(0.995, Math.max(0.001, s))
      const drop = Math.pow(Math.sin(Math.PI * Math.pow(ss, 0.52)), 1.35)
      return tg.w * (drop * 0.96 + 0.10 * (1 - ss))
    }
    const pointAt = (s: number, lateral: number, sw = 1): Pt => {
      const eps = 0.01
      const sA = Math.max(0, s - eps), sB = Math.min(1, s + eps)
      const dx = centerAt(sB) - centerAt(sA)
      const dy = -hNow * (sB - sA)
      const len = Math.hypot(dx, dy) || 1
      const nx = -dy / len
      const ny = dx / len
      const hw = (widthAt(s) * 0.5 * sw) * lateral
      return [centerAt(s) + hw * nx, baseY - hNow * s + hw * ny]
    }
    const outline = (sw: number, sh: number): Pt[] => {
      const N = 20
      const left: Pt[] = [], right: Pt[] = []
      for (let i = 0; i <= N; i++) {
        const s = (i / N) * sh
        left.push(pointAt(s, -1, sw))
        right.push(pointAt(s, 1, sw))
      }
      return [...left, ...right.reverse()]
    }

    // watercolor washes: honey outer, amber-vermilion mid, warm honey core, vermilion root blush
    const layers: Array<{ sw: number; sh: number; fill: string }> = [
      { sw: 1.1, sh: 1.0, fill: 'rgba(228, 162, 66, 0.21)' },
      { sw: 0.9, sh: 0.92, fill: 'rgba(212, 92, 40, 0.18)' },
      { sw: 0.46, sh: 0.78, fill: 'rgba(244, 202, 108, 0.20)' },
      { sw: 0.78, sh: 0.36, fill: 'rgba(198, 67, 47, 0.11)' },
    ]
    for (const L of layers) {
      smoothPath(ctx, outline(L.sw, L.sh), true)
      ctx.fillStyle = L.fill
      ctx.fill()
    }

    // flowing spine-parallel pencil strokes (follow curl, airy tips, denser toward belly)
    const us = [-0.82, -0.62, -0.42, -0.2, 0, 0.2, 0.42, 0.62, 0.82]
    for (let k = 0; k < us.length; k++) {
      const u = us[k]
      const s0 = 0.03 + Math.abs(u) * 0.05
      const s1 = Math.max(s0 + 0.12, (0.96 - Math.abs(u) * 0.38) * (0.9 + 0.1 * Math.sin(t * 2.6 + k * 1.3 + tg.ph)))
      const pts: Pt[] = []
      const steps = 18
      for (let i = 0; i <= steps; i++) {
        const s = s0 + (s1 - s0) * (i / steps)
        const p = pointAt(s, u, 1)
        pts.push([p[0] + Math.sin(s * 19 + tg.ph + k * 2.1) * 0.5, p[1]])
      }
      smoothPath(ctx, pts, false)
      if (Math.abs(u) > 0.6) {
        ctx.strokeStyle = 'rgba(192, 64, 40, 0.52)'
        ctx.lineWidth = 0.95
      } else if (k % 2 === 0) {
        ctx.strokeStyle = 'rgba(72, 52, 38, 0.27)'
        ctx.lineWidth = 0.8
      } else {
        ctx.strokeStyle = 'rgba(202, 74, 38, 0.42)'
        ctx.lineWidth = 0.9
      }
      ctx.lineCap = 'round'
      ctx.stroke()
    }

    // cross-contour curved ticks near root to give rounded volume
    for (let j = 0; j < 5; j++) {
      const s = 0.06 + j * 0.048
      const arc: Pt[] = []
      for (let m = -3; m <= 3; m++) {
        const u = m / 3.4
        const p = pointAt(s + (1 - u * u) * 0.012, u * 0.88, 1)
        arc.push(p)
      }
      smoothPath(ctx, arc, false)
      ctx.strokeStyle = 'rgba(178, 70, 40, 0.32)'
      ctx.lineWidth = 0.75
      ctx.stroke()
    }

    // continuous cinnabar red contour wrapping edge & hook on hero tongues (P4 red line)
    if (tg.core) {
      const redLine: Pt[] = []
      for (let i = 1; i <= 24; i++) {
        const s = 0.04 + (i / 24) * 0.94
        redLine.push(pointAt(s, -1, 1))
      }
      for (let i = 1; i <= 8; i++) {
        const s = 0.98 - (i / 8) * 0.22
        redLine.push(pointAt(s, 1, 0.98))
      }
      smoothPath(ctx, redLine, false)
      ctx.strokeStyle = 'rgba(196, 67, 47, 0.85)'
      ctx.lineWidth = 1.65
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.stroke()
    }

    // light graphite grounding along lower outer edges
    const gl: Pt[] = [], gr: Pt[] = []
    for (let i = 1; i <= 8; i++) {
      const s = 0.03 + (i / 8) * 0.4
      gl.push(pointAt(s, -1, 1.01))
      gr.push(pointAt(s, 1, 1.01))
    }
    smoothPath(ctx, gl, false)
    ctx.strokeStyle = 'rgba(56, 42, 32, 0.32)'
    ctx.lineWidth = 0.85
    ctx.stroke()
    smoothPath(ctx, gr, false)
    ctx.strokeStyle = 'rgba(56, 42, 32, 0.24)'
    ctx.stroke()
  }

  destroy(): void {
    this.destroyed = true
    this.running = false
    cancelAnimationFrame(this.raf)
    this.ro?.disconnect()
    this.ro = null
  }
}
