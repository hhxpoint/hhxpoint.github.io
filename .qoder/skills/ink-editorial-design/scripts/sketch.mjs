#!/usr/bin/env node
// Deterministic pen-and-ink stroke & botanical limb geometry helpers.
// Pure ESM, zero dependencies. Usable in Node scripts or imported directly by Astro/Vite frontmatter.
// CLI:
//   node sketch.mjs --self-test
//   node sketch.mjs --demo out.svg

import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

export function rng(seed) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n) => Math.round(n * 10) / 10
const f2 = (n) => +n.toFixed(2)

export function sline(x0, y0, x1, y1, seed, jitter = 0.5, segs = 3) {
  const r = rng(seed)
  const dx = x1 - x0
  const dy = y1 - y0
  const len = Math.hypot(dx, dy) || 1
  const nx = -dy / len
  const ny = dx / len
  let d = `M${f(x0)} ${f(y0)}`
  for (let i = 1; i <= segs; i++) {
    const t0 = (i - 1) / segs
    const t1 = i / segs
    const mx = x0 + dx * ((t0 + t1) / 2) + nx * (r() - 0.5) * 2 * jitter
    const my = y0 + dy * ((t0 + t1) / 2) + ny * (r() - 0.5) * 2 * jitter
    const ex = i === segs ? x1 : x0 + dx * t1 + nx * (r() - 0.5) * jitter
    const ey = i === segs ? y1 : y0 + dy * t1 + ny * (r() - 0.5) * jitter
    d += `Q${f(mx)} ${f(my)} ${f(ex)} ${f(ey)}`
  }
  return d
}

export function hatch(x, y, w, h, angleDeg, spacing, seed, baseW = 0.55, baseO = 0.55) {
  const r = rng(seed)
  const a = (angleDeg * Math.PI) / 180
  const hw = w / 2
  const hh = h / 2
  const cx = x + hw
  const cy = y + hh
  const ux = Math.cos(a)
  const uy = Math.sin(a)
  const nx = -uy
  const ny = ux
  const rn = hw * Math.abs(nx) + hh * Math.abs(ny)
  const buckets = [[], []]

  const slab = (p0, d, min, max) => {
    if (Math.abs(d) < 1e-9) return p0 >= min && p0 <= max ? [-1e9, 1e9] : null
    const ta = (min - p0) / d
    const tb = (max - p0) / d
    return [Math.min(ta, tb), Math.max(ta, tb)]
  }

  for (let s = -rn; s <= rn; s += spacing) {
    const off = s + (r() - 0.5) * spacing * 0.34
    const px = nx * off
    const py = ny * off
    const sx = slab(px, ux, -hw, hw)
    const sy = slab(py, uy, -hh, hh)
    if (!sx || !sy) continue
    const lo = Math.max(sx[0], sy[0])
    const hi = Math.min(sx[1], sy[1])
    if (hi - lo < 0.6) continue
    const trim = Math.min(1.1, (hi - lo) * 0.2)
    const l0 = lo + r() * trim
    const l1 = hi - r() * trim
    const x0 = cx + px + ux * l0
    const y0 = cy + py + uy * l0
    const x1 = cx + px + ux * l1
    const y1 = cy + py + uy * l1
    const bow = (r() - 0.5) * 1.1
    const mx = (x0 + x1) / 2 + nx * bow
    const my = (y0 + y1) / 2 + ny * bow
    const bucket = r() < 0.62 ? 0 : 1
    buckets[bucket].push(`M${f(x0)} ${f(y0)}Q${f(mx)} ${f(my)} ${f(x1)} ${f(y1)}`)
  }
  return [
    { d: buckets[0].join(''), w: baseW, o: baseO },
    { d: buckets[1].join(''), w: f2(baseW * 1.3), o: Math.min(0.92, f2(baseO * 1.2)) },
  ].filter((g) => g.d.length > 0)
}

export function hatchSvg(x, y, w, h, angleDeg, spacing, seed, baseW = 0.55, baseO = 0.55, stroke = '#2a241b') {
  return hatch(x, y, w, h, angleDeg, spacing, seed, baseW, baseO)
    .map((g) => `<path d="${g.d}" stroke="${stroke}" stroke-width="${g.w}" opacity="${g.o}" fill="none" stroke-linecap="round"/>`)
    .join('')
}

export function stipplePath(cx, cy, radius, count, seed, minR = 0.4, maxR = 0.85) {
  const r = rng(seed)
  let d = ''
  for (let i = 0; i < count; i++) {
    const rr = Math.sqrt(r()) * radius
    const a = r() * Math.PI * 2
    const px = cx + Math.cos(a) * rr
    const py = cy + Math.sin(a) * rr
    const pr = minR + r() * (maxR - minR)
    d += `M${f(px - pr)} ${f(py)}a${f(pr)} ${f(pr)} 0 1 0 ${f(pr * 2)} 0a${f(pr)} ${f(pr)} 0 1 0 ${f(-pr * 2)} 0`
  }
  return d
}

export function handRow(x, y, width, seed, scale = 1) {
  const r = rng(seed)
  let cx = x
  let d = `M${f(x)} ${f(y)}`
  let penDown = true
  while (cx < x + width - 2) {
    const wordLen = (13 + r() * 24) * scale
    const end = Math.min(cx + wordLen, x + width)
    while (cx < end - 1.5) {
      const cw = (2.1 + r() * 2.2) * scale
      const w = Math.min(cw, end - cx)
      const h = (1.2 + r() * 1.1) * scale
      const asc = r() < 0.17 ? -2.3 * scale : 0
      const desc = r() < 0.13 ? 1.8 * scale : 0
      if (!penDown) {
        d += `M${f(cx)} ${f(y)}`
        penDown = true
      }
      d += `c${f(w * 0.28)} ${f(-h + asc)},${f(w * 0.68)} ${f(-h - desc * 0.4)},${f(w)} ${f(desc * 0.35)}`
      cx += w
    }
    if (cx < x + width - 2) {
      d += `M${f(cx + 2.8 * scale)} ${f(y)}`
      cx += 4.6 * scale
      penDown = false
    }
  }
  return d
}

export function curveRow(x0, x1, yAt, seed, scale = 1) {
  const r = rng(seed)
  let x = x0
  let d = `M${f(x)} ${f(yAt(x))}`
  while (x < x1 - 2) {
    const wordLen = (12 + r() * 20) * scale
    const end = Math.min(x + wordLen, x1)
    while (x < end - 1.4) {
      const cw = Math.min((2.1 + r() * 2) * scale, end - x)
      const h = (1.1 + r() * 0.9) * scale
      const asc = r() < 0.16 ? -2 * scale : 0
      const desc = r() < 0.12 ? 1.5 * scale : 0
      d += `Q${f(x + cw * 0.35)} ${f(yAt(x + cw * 0.35) - h + asc)} ${f(x + cw)} ${f(yAt(x + cw) + desc * 0.4)}`
      x += cw
    }
    x += 4.4 * scale
    if (x < x1) d += `M${f(x)} ${f(yAt(x))}`
  }
  return d
}

export function scircle(cx, cy, rx, ry, seed, rot = 0) {
  const r = rng(seed)
  const n = 24
  const pts = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const rr = 1 + (r() - 0.5) * 0.035
    pts.push([Math.cos(a) * rx * rr, Math.sin(a) * ry * rr])
  }
  const rotR = (rot * Math.PI) / 180
  const ptsR = pts.map(([px, py]) => [
    cx + px * Math.cos(rotR) - py * Math.sin(rotR),
    cy + px * Math.sin(rotR) + py * Math.cos(rotR),
  ])
  const pLast = ptsR[n - 1]
  let d = `M${f((pLast[0] + ptsR[0][0]) / 2)} ${f((pLast[1] + ptsR[0][1]) / 2)}`
  for (let i = 0; i < n; i++) {
    const p1 = ptsR[i]
    const nxt = ptsR[(i + 1) % n]
    d += `Q${f(p1[0])} ${f(p1[1])} ${f((p1[0] + nxt[0]) / 2)} ${f((p1[1] + nxt[1]) / 2)}`
  }
  return d + 'Z'
}

export function gearD(cx, cy, rOut, rRoot, teeth, phase = 0) {
  const step = (Math.PI * 2) / teeth
  const pt = (rad, a) => `${f(cx + Math.cos(a) * rad)} ${f(cy + Math.sin(a) * rad)}`
  let d = `M${pt(rRoot, phase)}`
  for (let i = 0; i < teeth; i++) {
    const a = phase + i * step
    const a1 = a - step * 0.2
    const a2 = a + step * 0.2
    const a3 = a + step * 0.5
    d += `L${pt(rOut, a1)}L${pt(rOut, a2)}L${pt(rRoot, a3)}A${f(rRoot)} ${f(rRoot)} 0 0 1 ${pt(rRoot, a + step - step * 0.3)}`
  }
  return d + 'Z'
}

export function bez3(p0, p1, p2, p3, t) {
  const u = 1 - t
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3
}

export function cubicPts(p0, c1, c2, p3, n = 28) {
  const out = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    out.push([bez3(p0[0], c1[0], c2[0], p3[0], t), bez3(p0[1], c1[1], c2[1], p3[1], t)])
  }
  return out
}

export function samplePoly(pts, u) {
  const idx = Math.min(pts.length - 1, Math.max(0, u * (pts.length - 1)))
  const i = Math.floor(idx)
  const j = Math.min(pts.length - 1, i + 1)
  const k = idx - i
  return [pts[i][0] + (pts[j][0] - pts[i][0]) * k, pts[i][1] + (pts[j][1] - pts[i][1]) * k]
}

export function tangentAt(pts, u) {
  const a = samplePoly(pts, Math.max(0, u - 0.025))
  const b = samplePoly(pts, Math.min(1, u + 0.025))
  const dx = b[0] - a[0]
  const dy = b[1] - a[1]
  const l = Math.hypot(dx, dy) || 1
  return [dx / l, dy / l]
}

export function smoothOpen(pts) {
  if (pts.length === 0) return ''
  if (pts.length === 1) return `M${f(pts[0][0])} ${f(pts[0][1])}`
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  for (let i = 1; i < pts.length - 1; i++) {
    const mx = (pts[i][0] + pts[i + 1][0]) / 2
    const my = (pts[i][1] + pts[i + 1][1]) / 2
    d += `Q${f(pts[i][0])} ${f(pts[i][1])} ${f(mx)} ${f(my)}`
  }
  const last = pts[pts.length - 1]
  return `${d}L${f(last[0])} ${f(last[1])}`
}

export function pointInPoly(x, y, poly) {
  let inside = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i][0]
    const yi = poly[i][1]
    const xj = poly[j][0]
    const yj = poly[j][1]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi) inside = !inside
  }
  return inside
}

let limbSeq = 1

export function makeLimb(rawPts, w0, w1, seed, id = limbSeq++) {
  const r = rng(seed)
  const n = rawPts.length
  const phase = r() * 6.28
  const phase2 = r() * 6.28
  const amp = Math.min(2.1, w0 * 0.13)
  const pts = rawPts.map((p, i) => {
    const t = i / (n - 1)
    const a = rawPts[Math.max(0, i - 1)]
    const b = rawPts[Math.min(n - 1, i + 1)]
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    const env = Math.sin(t * Math.PI)
    const w = env * amp * (0.7 * Math.sin(t * 7.5 + phase) + 0.3 * Math.sin(t * 19 + phase2))
    return [p[0] + nx * w, p[1] + ny * w]
  })
  const up = []
  const lo = []
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)]
    const b = pts[Math.min(n - 1, i + 1)]
    const dx = b[0] - a[0]
    const dy = b[1] - a[1]
    const len = Math.hypot(dx, dy) || 1
    const nx = -dy / len
    const ny = dx / len
    const t = i / (n - 1)
    const hw = (w0 / 2) * (1 - t) + (w1 / 2) * t
    const wob = Math.sin(t * 9 + seed) * 0.12 * Math.min(1, w0 / 6) + (r() - 0.5) * 0.12
    up.push([pts[i][0] - nx * (hw + wob), pts[i][1] - ny * (hw + wob)])
    lo.push([pts[i][0] + nx * (hw + wob), pts[i][1] + ny * (hw + wob)])
  }

  const poly = [...up, ...lo.slice().reverse()]
  const fillD = `M${f(poly[0][0])} ${f(poly[0][1])}` + poly.slice(1).map((p) => `L${f(p[0])} ${f(p[1])}`).join('') + 'Z'

  const bandPoly = (fInner, t0, t1) => {
    const innerPts = []
    const outerPts = []
    const steps = 26
    for (let k = 0; k <= steps; k++) {
      const t = t0 + ((t1 - t0) * k) / steps
      const p = samplePoly(pts, t)
      const tv = tangentAt(pts, t)
      const nx = -tv[1]
      const ny = tv[0]
      const hw = (w0 / 2) * (1 - t) + (w1 / 2) * t
      const fi = fInner(t)
      innerPts.push([p[0] + nx * hw * fi, p[1] + ny * hw * fi])
      outerPts.push([p[0] + nx * hw * 1.08, p[1] + ny * hw * 1.08])
    }
    const all = [...innerPts, ...outerPts.reverse()]
    return `M${f(all[0][0])} ${f(all[0][1])}` + all.slice(1).map((p) => `L${f(p[0])} ${f(p[1])}`).join('') + 'Z'
  }

  const xs = pts.map((p) => p[0])
  const ys = pts.map((p) => p[1])
  const bx = Math.min(...xs) - w0
  const by = Math.min(...ys) - w0
  const bw = Math.max(...xs) - Math.min(...xs) + w0 * 2
  const bh = Math.max(...ys) - Math.min(...ys) + w0 * 2
  const mt = tangentAt(pts, 0.5)
  const tanDeg = (Math.atan2(mt[1], mt[0]) * 180) / Math.PI

  let bandOuterD = ''
  let bandCoreD = ''
  let hatchOuter = []
  let hatchCore = []
  if (w0 >= 2.7) {
    bandOuterD = bandPoly((t) => -0.2 + 0.15 * Math.sin(t * 12 + seed), 0.03, 0.97)
    hatchOuter = hatch(bx, by, bw, bh, tanDeg + 56, w0 >= 6 ? 1.75 : 2.1, seed + 401, 0.3, w0 >= 6 ? 0.5 : 0.4)
  }
  if (w0 >= 5.5) {
    bandCoreD = bandPoly((t) => 0.3 + 0.12 * Math.sin(t * 17 + seed * 1.3), 0.06, 0.93)
    hatchCore = hatch(bx, by, bw, bh, tanDeg - 38, 2.2, seed + 809, 0.28, 0.32)
  }

  let stippleD = ''
  if (w0 >= 4) {
    const count = Math.round(w0 * 4)
    for (let i = 0; i < count; i++) {
      const t = 0.06 + r() * 0.86
      const p = samplePoly(pts, t)
      const tv = tangentAt(pts, t)
      const nx = -tv[1]
      const ny = tv[0]
      const hw = (w0 / 2) * (1 - t) + (w1 / 2) * t
      const off = hw * (0.3 + r() * 0.58)
      const sx = p[0] + nx * off + (r() - 0.5) * 1.2
      const sy = p[1] + ny * off + (r() - 0.5) * 1.2
      const sr = 0.24 + r() * 0.18
      stippleD += `M${f(sx - sr)} ${f(sy)}a${f(sr)} ${f(sr)} 0 1 0 ${f(sr * 2)} 0a${f(sr)} ${f(sr)} 0 1 0 ${f(-sr * 2)} 0`
    }
  }

  return { id, pts, w0, w1, up, lo, poly, fillD, bandOuterD, bandCoreD, hatchOuter, hatchCore, stippleD }
}

function partialRun(arr, u0, u1) {
  if (arr.length < 4) return []
  const i0 = Math.max(0, Math.floor(u0 * (arr.length - 1)))
  const i1 = Math.min(arr.length, Math.ceil(u1 * (arr.length - 1)))
  return i1 - i0 >= 2 ? arr.slice(i0, i1) : []
}

export function inkLimb(g, drawnBefore = [], laterLimbs = []) {
  const insideDrawn = (p) => {
    for (let i = drawnBefore.length - 1; i >= 0; i--) {
      if (pointInPoly(p[0], p[1], drawnBefore[i].poly)) return true
    }
    return false
  }
  const trimLeading = (arr) => {
    if (!arr.length || !insideDrawn(arr[0])) return arr
    let k = -1
    for (let i = 1; i < arr.length; i++) {
      if (!insideDrawn(arr[i])) {
        k = i
        break
      }
    }
    if (k < 0) return []
    const a = arr[k - 1]
    const b = arr[k]
    let t0 = 0
    let t1 = 1
    for (let it = 0; it < 22; it++) {
      const tm = (t0 + t1) / 2
      const mx = a[0] + (b[0] - a[0]) * tm
      const my = a[1] + (b[1] - a[1]) * tm
      if (insideDrawn([mx, my])) t0 = tm
      else t1 = tm
    }
    return [[a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1], ...arr.slice(k)]
  }
  const upOut = trimLeading(g.up)
  const loOut = trimLeading(g.lo)
  const tipMid = g.pts[g.pts.length - 1]
  const coveredByLater = laterLimbs.some((l) => pointInPoly(tipMid[0], tipMid[1], l.poly))
  const tipVisible = !coveredByLater && !insideDrawn(tipMid) && upOut.length > 0 && loOut.length > 0
  const lu = upOut[upOut.length - 1]
  const ll = loOut[loOut.length - 1]
  const tipD = tipVisible && lu && ll ? `M${f(ll[0])} ${f(ll[1])}Q${f(tipMid[0])} ${f(tipMid[1])} ${f(lu[0])} ${f(lu[1])}` : ''
  const rSeg = partialRun(loOut, 0.08, 0.46) || partialRun(loOut, 0.5, 0.88)
  const retraceD = g.w0 >= 3.4 && rSeg.length >= 2
    ? smoothOpen(rSeg.map((p, i) => [p[0], p[1] - 0.35 - (i % 2) * 0.12]))
    : ''
  return { fillD: g.fillD, upperD: smoothOpen(upOut), lowerD: smoothOpen(loOut), tipD, retraceD }
}

export function renderLimbSvg(g, opts = {}) {
  const {
    uid = 'limb',
    paper = '#f5efe1',
    ink = '#2a241b',
    kind = 'branch',
    drawnBefore = [],
    laterLimbs = [],
  } = opts
  const r = inkLimb(g, drawnBefore, laterLimbs)
  const id = `${uid}-limb-${g.id}`
  const wMul = kind === 'root' ? 0.76 : kind === 'trunk' ? 1 : kind === 'twig' ? 0.72 : 0.85
  const upperW = kind === 'trunk' ? 0.95 : 0.72
  const lowerW = kind === 'trunk' ? 1.3 : kind === 'twig' ? 0.55 : 0.92
  const shade = [
    g.bandOuterD ? `<clipPath id="${id}-bo"><path d="${g.bandOuterD}"/></clipPath>` : '',
    g.bandCoreD ? `<clipPath id="${id}-bc"><path d="${g.bandCoreD}"/></clipPath>` : '',
    `<clipPath id="${id}-body"><path d="${g.fillD}"/></clipPath>`,
    `<g clip-path="url(#${id}-body)">`,
    g.bandOuterD ? `<g clip-path="url(#${id}-bo)">${g.hatchOuter.map((h) => `<path d="${h.d}" stroke="${ink}" stroke-width="${h.w}" opacity="${h.o}" fill="none" stroke-linecap="round"/>`).join('')}</g>` : '',
    g.bandCoreD ? `<g clip-path="url(#${id}-bc)">${g.hatchCore.map((h) => `<path d="${h.d}" stroke="${ink}" stroke-width="${h.w}" opacity="${h.o}" fill="none" stroke-linecap="round"/>`).join('')}</g>` : '',
    g.stippleD ? `<path d="${g.stippleD}" fill="${ink}" opacity="0.32"/>` : '',
    `</g>`,
  ].join('')
  const retrace = r.retraceD && kind !== 'twig' ? `<path d="${r.retraceD}" stroke="${ink}" stroke-width="0.42" fill="none" opacity="0.55" stroke-linecap="round"/>` : ''
  const upper = r.upperD ? `<path d="${r.upperD}" stroke="${ink}" stroke-width="${upperW}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : ''
  const lower = r.lowerD ? `<path d="${r.lowerD}" stroke="${ink}" stroke-width="${lowerW}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>` : ''
  const tip = r.tipD ? `<path d="${r.tipD}" stroke="${ink}" stroke-width="${0.8 * wMul}" fill="none"/>` : ''
  return `<g><path d="${r.fillD}" fill="${paper}"/>${shade}${upper}${retrace}${lower}${tip}</g>`
}

function buildDemoSvg() {
  const PAPER = '#f5efe1'
  const INK = '#2a241b'
  const INK_SOFT = '#5a4f40'
  const RED = '#b73519'
  const uid = 'sketch-demo'

  const trunk = makeLimb([[200, 450], [212, 380], [206, 310], [222, 240], [218, 180]], 26, 11, 101)
  const b1 = makeLimb([[210, 330], [160, 288], [112, 252], [74, 226]], 10, 3, 102)
  const b2 = makeLimb([[214, 275], [268, 232], [318, 192], [356, 158]], 9, 2.8, 103)
  const b3 = makeLimb([[222, 212], [188, 168], [158, 130]], 6.5, 2.4, 104)
  const twig1 = makeLimb(cubicPts([112, 252], [100, 222], [96, 204], [84, 186], 20), 2.6, 1.1, 105)
  const twig2 = makeLimb(cubicPts([268, 232], [290, 222], [312, 224], [330, 214], 20), 2.4, 1, 106)
  const r1 = makeLimb([[200, 450], [166, 466], [124, 474], [88, 472]], 7, 2, 107)
  const r2 = makeLimb([[202, 450], [238, 464], [282, 472], [314, 468]], 6.5, 2, 108)

  const groups = [
    { g: r1, kind: 'root' },
    { g: r2, kind: 'root' },
    { g: trunk, kind: 'trunk' },
    { g: b3, kind: 'branch' },
    { g: b1, kind: 'branch' },
    { g: b2, kind: 'branch' },
    { g: twig1, kind: 'twig' },
    { g: twig2, kind: 'twig' },
  ]
  const geoms = groups.map((x) => x.g)
  let limbsSvg = ''
  groups.forEach(({ g, kind }, i) => {
    limbsSvg += renderLimbSvg(g, {
      uid,
      paper: PAPER,
      ink: INK,
      kind,
      drawnBefore: geoms.slice(0, i),
      laterLimbs: geoms.slice(i + 1),
    })
  })

  const soilHatch = hatch(58, 456, 290, 30, -16, 2.4, 909, 0.42, 0.34)
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 540" width="520" height="540" role="img" aria-label="Pen-and-ink botanical study demo">
  <defs>
    <radialGradient id="${uid}-vig" cx="48%" cy="46%" r="72%">
      <stop offset="70%" stop-color="#c8b48a" stop-opacity="0"/>
      <stop offset="100%" stop-color="#b89d68" stop-opacity="0.13"/>
    </radialGradient>
    <filter id="${uid}-paper" x="0" y="0" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" seed="17"/>
      <feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.37  0 0 0 0 0.24  0 0 0 0.045 0"/>
    </filter>
    <clipPath id="${uid}-soil"><path d="M52 452 Q200 444 348 452 Q350 482 200 486 Q54 482 52 452Z"/></clipPath>
  </defs>
  <rect width="520" height="540" fill="${PAPER}"/>
  <rect width="520" height="540" filter="url(#${uid}-paper)"/>
  <rect width="520" height="540" fill="url(#${uid}-vig)"/>
  <g clip-path="url(#${uid}-soil)">${soilHatch.map((h) => `<path d="${h.d}" stroke="${INK}" stroke-width="${h.w}" opacity="${h.o * 0.85}" fill="none"/>`).join('')}</g>
  <path d="${sline(38, 450, 160, 448, 45, 0.5, 3)}" stroke="${INK_SOFT}" stroke-width="0.6" fill="none" opacity="0.6"/>
  ${limbsSvg}
  <path d="${stipplePath(180, 462, 38, 90, 77, 0.3, 0.65)}" fill="${INK}" opacity="0.35"/>
  <g stroke="${INK_SOFT}" stroke-width="0.5" fill="none" opacity="0.7">
    <path d="${sline(120, 236, 72, 170, 31, 0.3, 2)}"/>
    <path d="${sline(330, 186, 392, 148, 32, 0.3, 2)}" stroke="${RED}" stroke-width="0.8"/>
  </g>
  <path d="${handRow(386, 142, 92, 41, 0.9)}" stroke="${INK_SOFT}" stroke-width="0.65" fill="none" opacity="0.75"/>
  <path d="${handRow(24, 166, 52, 42, 0.8)}" stroke="${INK_SOFT}" stroke-width="0.65" fill="none" opacity="0.7"/>
  <text x="32" y="34" font-family="Georgia, serif" font-style="italic" font-size="15" fill="${INK}">TABULA DEMO · Arbor vitae</text>
  <text x="488" y="34" text-anchor="end" font-family="monospace" font-size="9" letter-spacing="1.4" fill="${INK_SOFT}">fig. 1</text>
  <text x="392" y="128" font-family="Georgia, serif" font-style="italic" font-size="12" fill="${RED}">ramus I</text>
  <rect x="14" y="14" width="492" height="512" fill="none" stroke="${INK}" stroke-width="0.9" opacity="0.75"/>
  <rect x="18" y="18" width="484" height="504" fill="none" stroke="${INK}" stroke-width="0.4" opacity="0.5"/>
</svg>`
}

function selfTest() {
  const assert = (cond, msg) => {
    if (!cond) {
      console.error(`FAIL: ${msg}`)
      process.exit(1)
    }
  }
  const finiteD = (d) => typeof d === 'string' && d.length > 0 && !/NaN|Infinity/.test(d)

  assert(finiteD(sline(0, 0, 100, 40, 1)), 'sline finite path')
  assert(sline(0, 0, 100, 40, 1) === sline(0, 0, 100, 40, 1), 'sline deterministic for same seed')
  const hg = hatch(0, 0, 100, 60, 35, 3, 2)
  assert(hg.length >= 1 && hg.every((g) => finiteD(g.d) && g.w > 0 && g.o > 0 && g.o <= 0.92), 'hatch buckets valid')
  assert(finiteD(stipplePath(50, 50, 20, 40, 3)), 'stipple finite')
  assert(finiteD(handRow(0, 20, 150, 4)), 'handRow finite')
  assert(finiteD(curveRow(0, 150, (x) => 20 + x * 0.2, 5)), 'curveRow finite')
  assert(finiteD(scircle(10, 10, 5, 3, 6)) && scircle(10, 10, 5, 3, 6).endsWith('Z'), 'scircle closed')
  assert(finiteD(gearD(10, 10, 20, 16, 12)) && gearD(10, 10, 20, 16, 12).endsWith('Z'), 'gear closed')
  assert(Math.abs(bez3(0, 10, 20, 30, 1) - 30) < 1e-9, 'bez3 endpoint exact')
  assert(cubicPts([0, 0], [10, 20], [20, 10], [30, 0], 10).length === 11, 'cubicPts count')

  const sq = [[0, 0], [10, 0], [10, 10], [0, 10]]
  assert(pointInPoly(5, 5, sq) && !pointInPoly(15, 5, sq), 'pointInPoly ray casting')

  const parent = makeLimb([[100, 300], [100, 150]], 20, 10, 7, 9001)
  const childRaw = [[100, 220], [150, 170], [190, 130]]
  const child = makeLimb(childRaw, 10, 3, 8, 9002)
  const visible = inkLimb(child, [parent], [])
  assert(visible.lowerD.length > 0 && visible.upperD.length > 0 && visible.tipD !== '', 'unoccluded child keeps tip and contours')
  const covering = makeLimb([[145, 130], [235, 130]], 16, 16, 9, 9003)
  const covered = inkLimb(child, [parent], [covering])
  assert(covered.tipD === '', 'tipD suppressed when tip covered by later limb')

  const svg = buildDemoSvg()
  assert(!/NaN|Infinity/.test(svg) && svg.includes('<clipPath') && (svg.match(/<path /g) || []).length > 10, 'demo SVG well-formed paths')
  console.log('sketch.mjs self-test PASS (16 checks; demo paths verified, no NaN/Infinity)')
}

const isCli = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))
if (isCli) {
  const args = process.argv.slice(2)
  if (args.includes('--self-test') || args.length === 0) {
    selfTest()
  } else if (args.includes('--demo')) {
    const idx = args.indexOf('--demo')
    const out = args[idx + 1]
    if (!out) {
      console.error('Usage: node sketch.mjs --demo out.svg')
      process.exit(1)
    }
    fs.mkdirSync(path.dirname(path.resolve(out)), { recursive: true })
    fs.writeFileSync(out, buildDemoSvg(), 'utf8')
    selfTest()
    console.log(`demo SVG written: ${path.resolve(out)}`)
  }
}
