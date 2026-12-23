// Build-time pen-and-ink stroke helpers. Deterministic seeds keep output stable.

export function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s + 0x6d2b79f5) >>> 0
    let t = Math.imul(s ^ (s >>> 15), 1 | s)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n: number) => Math.round(n * 10) / 10

// Hand-drawn straight-ish line: split into quadratic segments with tiny normal offsets.
export function sline(x0: number, y0: number, x1: number, y1: number, seed: number, jitter = 0.5, segs = 3): string {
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

export interface HatchGroup {
  d: string
  w: number
  o: number
}

// Parallel hatching inside a box (caller supplies clip-path), grouped into 2 weight buckets
// so the DOM stays small while line pressure varies like real pen work.
export function hatch(
  x: number,
  y: number,
  w: number,
  h: number,
  angleDeg: number,
  spacing: number,
  seed: number,
  baseW = 0.55,
  baseO = 0.55
): HatchGroup[] {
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
  const buckets: string[][] = [[], []]

  const slab = (p0: number, d: number, min: number, max: number): [number, number] | null => {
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
    // tiny inset on each stroke end mimics pen touch-down & lift inside the region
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
    { d: buckets[1].join(''), w: +(baseW * 1.3).toFixed(2), o: Math.min(0.92, +(baseO * 1.2).toFixed(2)) },
  ].filter((g) => g.d.length > 0)
}

// Stippling dots inside a circle; returns compact <circle> cx/cy list path data as tiny subpaths.
export function stipplePath(cx: number, cy: number, radius: number, count: number, seed: number, minR = 0.4, maxR = 0.85): string {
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

// Simulated cursive handwriting row with word spaces, ascenders and descenders.
export function handRow(x: number, y: number, width: number, seed: number, scale = 1): string {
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

// Slightly irregular hand-drawn circle / oval path.
export function scircle(cx: number, cy: number, rx: number, ry: number, seed: number, rot = 0): string {
  const r = rng(seed)
  const n = 24
  const pts: [number, number][] = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2
    const rr = 1 + (r() - 0.5) * 0.035
    pts.push([Math.cos(a) * rx * rr, Math.sin(a) * ry * rr])
  }
  const rotR = (rot * Math.PI) / 180
  const ptsR = pts.map(([px, py]) => [
    cx + px * Math.cos(rotR) - py * Math.sin(rotR),
    cy + px * Math.sin(rotR) + py * Math.cos(rotR),
  ] as [number, number])
  const pLast = ptsR[n - 1]
  let d = `M${f((pLast[0] + ptsR[0][0]) / 2)} ${f((pLast[1] + ptsR[0][1]) / 2)}`
  for (let i = 0; i < n; i++) {
    const p1 = ptsR[i]
    const nxt = ptsR[(i + 1) % n]
    d += `Q${f(p1[0])} ${f(p1[1])} ${f((p1[0] + nxt[0]) / 2)} ${f((p1[1] + nxt[1]) / 2)}`
  }
  return d + 'Z'
}

// Gear outline with trapezoidal teeth and root arcs.
export function gearD(cx: number, cy: number, rOut: number, rRoot: number, teeth: number, phase = 0): string {
  const step = (Math.PI * 2) / teeth
  const pt = (rad: number, a: number) => `${f(cx + Math.cos(a) * rad)} ${f(cy + Math.sin(a) * rad)}`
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

export function bez3(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const u = 1 - t
  return u * u * u * p0 + 3 * u * u * t * p1 + 3 * u * t * t * p2 + t * t * t * p3
}

export function curveRow(x0: number, x1: number, yAt: (x: number) => number, seed: number, scale = 1): string {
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
