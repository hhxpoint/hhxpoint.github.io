import { sline, hatch, scircle, gearD, handRow, type HatchGroup } from './sketch'
import { INK, SOFT, SEPIA, RED, PAPER, HI, DEEP, SIDE, LA } from './plateInk'

const r2 = (n: number) => Math.round(n * 100) / 100
const ln = (x0: number, y0: number, x1: number, y1: number, seed: number, w = 0.8, color = INK, op = 0.9) =>
  `<path d="${sline(x0, y0, x1, y1, seed, 0.35)}" fill="none" stroke="${color}" stroke-width="${w}" opacity="${op}" stroke-linecap="round"/>`
const ht = (x: number, y: number, w: number, h: number, angle: number, spacing: number, seed: number, baseW = 0.45, baseO = 0.5, color = INK) =>
  hatch(x, y, w, h, angle, spacing, seed, baseW, baseO)
    .map((g: HatchGroup) => `<path d="${g.d}" fill="none" stroke="${color}" stroke-width="${g.w}" opacity="${g.o}" stroke-linecap="round"/>`)
    .join('')
const circ = (cx: number, cy: number, r: number, seed: number, fill = PAPER, sw = 0.85, stroke = INK) =>
  `<path d="${scircle(cx, cy, r, r, seed)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`
const txt = (x: number, y: number, s: string, size = 11, color = INK, italic = true) =>
  `<text x="${x}" y="${y}" text-anchor="middle" font-family="${LA}" font-style="${italic ? 'italic' : 'normal'}" font-size="${size}" fill="${color}">${s}</text>`

// Twelve domain emblems on 220x136 plates. Cinnabar is reserved for one instrument mark per plate.

function emblemLlm(seed: number): string {
  const out: string[] = []
  // Type tray with 4x3 compartments holding raised metal sorts.
  out.push(`<rect x="34" y="20" width="152" height="86" fill="${DEEP}" stroke="${INK}" stroke-width="1.05"/>`)
  out.push(`<rect x="39" y="25" width="142" height="76" fill="${PAPER}" stroke="${INK}" stroke-width="0.7"/>`)
  const glyphs = ['λ', 'T', 'π', 'θ', 'w', '∑', 'μ', 'α', 'β', 'f', 'x', 'δ']
  let k = 0
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const x = 41 + col * 35
      const y = 27 + row * 24
      out.push(`<rect x="${x}" y="${y}" width="31" height="21" fill="${HI}" stroke="${SOFT}" stroke-width="0.55"/>`)
      out.push(`<rect x="${x + 7}" y="${y + 5}" width="17" height="12" fill="${SIDE}" stroke="${INK}" stroke-width="0.6"/>`)
      out.push(txt(x + 15.5, y + 14.5, glyphs[k++], 9.5))
    }
  }
  // Composing stick below with locked line of type and red proof tick.
  out.push(`<path d="M54 112 L172 112 L166 124 L60 124 Z" fill="${SIDE}" stroke="${INK}" stroke-width="0.85"/>`)
  for (let i = 0; i < 18; i++) {
    const x = 63 + i * 5.5
    out.push(ln(x, 114, x, 120, seed + i, 0.7))
  }
  out.push(ln(126, 109, 133, 118, seed + 90, 1.5, RED, 0.95))
  out.push(ln(131, 118, 141, 105, seed + 91, 1.5, RED, 0.95))
  return out.join('')
}

function emblemEmbodied(seed: number): string {
  const out: string[] = []
  out.push(`<rect x="28" y="114" width="164" height="10" fill="${SIDE}" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(ht(30, 115, 160, 8, 35, 4, seed, 0.4, 0.45))
  // Base column and shoulder joint.
  out.push(`<path d="M68 114 L74 82 L92 82 L98 114 Z" fill="${DEEP}" stroke="${INK}" stroke-width="0.9"/>`)
  out.push(ht(74, 84, 18, 28, -50, 3.5, seed + 2, 0.4, 0.5))
  out.push(circ(83, 80, 10, seed + 3))
  out.push(`<path d="${gearD(83, 80, 7, 5.5, 8)}" fill="none" stroke="${INK}" stroke-width="0.6"/>`)
  // Upper arm to elbow and forearm to wrist.
  out.push(ln(83, 80, 128, 44, seed + 4, 7, INK, 0.18))
  out.push(ln(81, 77, 126, 41, seed + 5, 1.4))
  out.push(ln(86, 83, 131, 47, seed + 6, 1.4))
  out.push(circ(128, 44, 8.5, seed + 7))
  out.push(circ(128, 44, 4.2, seed + 8, PAPER, 1.2))
  out.push(circ(128, 44, 4.2, seed + 9, 'none', 1.4, RED))
  out.push(ln(128, 44, 162, 72, seed + 10, 1.4))
  out.push(ln(132, 47, 166, 69, seed + 11, 1.1))
  // Gripper holding specimen block.
  out.push(`<rect x="155" y="68" width="14" height="9" fill="${SIDE}" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(`<path d="M157 77 L153 94 L158 95 L162 79 M167 77 L173 92 L169 94 L164 79" fill="none" stroke="${INK}" stroke-width="1.1"/>`)
  out.push(`<rect x="152" y="93" width="22" height="21" fill="${HI}" stroke="${INK}" stroke-width="0.85"/>`)
  out.push(ht(153, 94, 20, 19, 45, 3, seed + 12, 0.4, 0.4))
  out.push(ln(152, 115, 174, 115, seed + 13, 0.9, RED))
  return out.join('')
}

function emblemMm(seed: number): string {
  const out: string[] = []
  // Three sensory sources converging through convex lens to one unified plate.
  out.push(`<rect x="16" y="20" width="34" height="26" fill="${HI}" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(ln(18, 42, 28, 31, seed + 1, 0.8))
  out.push(ln(28, 31, 34, 38, seed + 2, 0.8))
  out.push(ln(34, 38, 48, 24, seed + 3, 0.8))
  out.push(`<rect x="16" y="56" width="34" height="24" fill="${PAPER}" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(`<path d="M18 68 Q25 58 33 68 T49 68" fill="none" stroke="${INK}" stroke-width="0.9"/>`)
  out.push(`<rect x="16" y="92" width="34" height="24" fill="${HI}" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(txt(26, 108, 'λ', 11))
  out.push(txt(40, 108, 'α', 11))
  // Rays to lens.
  out.push(ln(50, 33, 106, 52, seed + 4, 0.75, SOFT, 0.8))
  out.push(ln(50, 68, 106, 68, seed + 5, 0.85))
  out.push(ln(50, 104, 106, 84, seed + 6, 0.75, SOFT, 0.8))
  // Convex lens body.
  out.push(`<path d="M106 30 Q124 68 106 106 Q88 68 106 30 Z" fill="${HI}" stroke="${INK}" stroke-width="1"/>`)
  out.push(ln(106, 24, 106, 112, seed + 7, 0.4, SEPIA, 0.6))
  // Converged rays to focal point and unified card.
  out.push(ln(108, 52, 158, 68, seed + 8, 0.9))
  out.push(ln(108, 68, 158, 68, seed + 9, 0.9))
  out.push(ln(108, 84, 158, 68, seed + 10, 0.9))
  out.push(circ(158, 68, 3.6, seed + 11, RED, 0))
  out.push(`<rect x="166" y="42" width="40" height="52" fill="${PAPER}" stroke="${INK}" stroke-width="0.9"/>`)
  out.push(`<rect x="169" y="45" width="34" height="46" fill="none" stroke="${INK}" stroke-width="0.4"/>`)
  out.push(txt(186, 72, 'Ω', 18, INK, false))
  return out.join('')
}

function emblemGen(seed: number): string {
  const out: string[] = []
  // Camera obscura: upright object left, lens pinhole, inverted projected figure on ground glass right.
  out.push(ln(22, 110, 198, 110, seed + 1, 0.8, SOFT))
  out.push(ln(36, 110, 36, 38, seed + 2, 1.5))
  out.push(circ(36, 34, 7, seed + 3))
  out.push(ln(30, 54, 42, 54, seed + 4, 0.8))
  // Wooden box with pinhole aperture.
  out.push(`<path d="M96 24 L178 30 L178 106 L96 112 Z" fill="${PAPER}" stroke="${INK}" stroke-width="1"/>`)
  out.push(`<path d="M96 24 L88 28 L88 108 L96 112 Z" fill="${DEEP}" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(ht(102, 32, 12, 72, 75, 3.5, seed + 6, 0.35, 0.4))
  // Pinhole at x=94 y=68; rays to inverted silhouette.
  out.push(circ(92, 68, 2.6, seed + 7, INK, 0.4))
  out.push(ln(36, 28, 92, 68, seed + 8, 0.75))
  out.push(ln(92, 68, 168, 96, seed + 9, 0.75))
  out.push(ln(36, 108, 92, 68, seed + 10, 0.75, RED))
  out.push(ln(92, 68, 168, 44, seed + 11, 0.75, RED))
  out.push(`<line x1="168" y1="32" x2="168" y2="104" stroke="${INK}" stroke-width="0.5" stroke-dasharray="2 2"/>`)
  // Inverted mini figure on screen.
  out.push(circ(168, 98, 5, seed + 12, PAPER, 0.8))
  out.push(ln(168, 92, 168, 60, seed + 13, 1.3))
  out.push(`<path d="M156 40 L180 40 L174 60 L162 60 Z" fill="${SIDE}" stroke="${INK}" stroke-width="0.7"/>`)
  out.push(txt(60, 24, 'camera obscura', 9.5, SEPIA))
  return out.join('')
}

function emblemSpeech(seed: number): string {
  const out: string[] = []
  // Helmholtz resonator box.
  out.push(`<rect x="74" y="94" width="72" height="26" fill="${DEEP}" stroke="${INK}" stroke-width="0.95"/>`)
  out.push(ht(76, 96, 68, 22, 40, 3.5, seed, 0.4, 0.45))
  out.push(circ(110, 107, 7.5, seed + 1, PAPER))
  out.push(ln(98, 94, 104, 80, seed + 2, 3, INK))
  out.push(ln(122, 94, 116, 80, seed + 3, 3, INK))
  // Tuning fork prongs.
  out.push(`<path d="M100 80 L100 34 Q100 28 105 28 M120 80 L120 34 Q120 28 115 28 M100 80 Q110 90 120 80" fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"/>`)
  out.push(`<path d="M104 30 L104 76" stroke="${RED}" stroke-width="0.9" opacity="0.85"/>`)
  // Symmetric sound waves.
  for (const side of [-1, 1]) {
    for (let r = 1; r <= 3; r++) {
      const x = 110 + side * (22 + r * 15)
      const d = `M${r2(x)} 32 Q${r2(x + side * (14 + r * 2))} 68 ${r2(x)} 104`
      out.push(`<path d="${d}" fill="none" stroke="${SOFT}" stroke-width="${0.85 - r * 0.12}" opacity="${0.85 - r * 0.2}" stroke-linecap="round"/>`)
    }
  }
  out.push(txt(174, 26, 'vox', 11, SEPIA))
  return out.join('')
}

function emblemCv(seed: number): string {
  const out: string[] = []
  // Parallel rays refracting through biconvex lens onto sensor grid.
  for (let i = 0; i < 5; i++) {
    const y = 36 + i * 16
    out.push(ln(16, y, 78, y, seed + i, 0.65, SOFT, 0.8))
    const targetY = 68 + (y - 68) * 0.12
    out.push(ln(92, y, 166, targetY, seed + 10 + i, 0.75))
  }
  out.push(`<path d="M85 22 Q110 68 85 114 Q60 68 85 22 Z" fill="${HI}" stroke="${INK}" stroke-width="1.05"/>`)
  out.push(ln(85, 26, 85, 110, seed + 20, 0.45, SEPIA, 0.6))
  // Gridded retina plate.
  out.push(`<rect x="164" y="28" width="36" height="80" fill="${PAPER}" stroke="${INK}" stroke-width="0.9"/>`)
  for (let i = 1; i < 6; i++) out.push(ln(164, 28 + i * 13.3, 200, 28 + i * 13.3, seed + 30 + i, 0.35, SEPIA, 0.6))
  for (let i = 1; i < 3; i++) out.push(ln(164 + i * 12, 28, 164 + i * 12, 108, seed + 40 + i, 0.35, SEPIA, 0.6))
  out.push(ln(168, 68, 196, 68, seed + 50, 1.1, RED))
  out.push(ln(182, 54, 182, 82, seed + 51, 1.1, RED))
  return out.join('')
}

function emblemNlp(seed: number): string {
  const out: string[] = []
  // Open parallel folio with correspondence arcs.
  out.push(`<path d="M24 30 Q68 22 110 32 Q152 22 196 30 L196 106 Q152 98 110 108 Q68 98 24 106 Z" fill="${HI}" stroke="${INK}" stroke-width="0.95"/>`)
  out.push(`<path d="M110 32 L110 108" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(ln(110, 32, 110, 108, seed + 2, 0.5, SOFT))
  const yRows = [44, 56, 68, 80, 92]
  yRows.forEach((y, i) => {
    out.push(`<path d="${handRow(32, y, 64, seed + 10 + i, 0.75)}" fill="none" stroke="${INK}" stroke-width="0.65"/>`)
    out.push(`<path d="${handRow(120, y + (i % 2 === 0 ? 3 : -2), 64, seed + 30 + i, 0.75)}" fill="none" stroke="${INK}" stroke-width="0.65"/>`)
  })
  // Arcs connecting aligned semantic units.
  out.push(`<path d="M46 47 C 76 16, 142 16, 166 49" fill="none" stroke="${SOFT}" stroke-width="0.7" stroke-dasharray="2.5 2"/>`)
  out.push(`<path d="M58 71 C 92 100, 132 100, 156 72" fill="none" stroke="${RED}" stroke-width="0.95"/>`)
  out.push(circ(58, 71, 2.2, seed + 50, RED, 0))
  out.push(circ(156, 72, 2.2, seed + 51, RED, 0))
  return out.join('')
}

function emblemMl(seed: number): string {
  const out: string[] = []
  // Coordinate axes and hand-inked bell density curve.
  out.push(ln(28, 108, 194, 108, seed + 1, 1))
  out.push(ln(28, 108, 28, 18, seed + 2, 1))
  for (let i = 1; i <= 5; i++) out.push(ln(28 + i * 28, 108, 28 + i * 28, 111, seed + 3 + i, 0.7))
  let prevX = 34, prevY = 106
  for (let i = 1; i <= 64; i++) {
    const x = 34 + i * 2.45
    const z = (x - 110) / 30
    const y = 106 - 76 * Math.exp(-0.5 * z * z)
    out.push(ln(prevX, prevY, x, y, seed + 20 + i, 0.35, INK, 1).replace('stroke-width="0.35"', 'stroke-width="1.2"'))
    prevX = x; prevY = y
  }
  // Hatching under curve region as fine vertical ticks.
  for (let i = 0; i < 28; i++) {
    const x = 68 + i * 3
    const z = (x - 110) / 30
    const y = 104 - 72 * Math.exp(-0.5 * z * z)
    out.push(ln(x, 107, x, y + 2, seed + 100 + i, 0.25, SEPIA, 0.45))
  }
  // Sample observations with error bars and one optimum point.
  const pts = [[74, 76, 9], [92, 46, 7], [128, 52, 8], [148, 82, 10]]
  pts.forEach(([x, y, e], i) => {
    out.push(ln(x, y - e, x, y + e, seed + 200 + i, 0.6))
    out.push(circ(x, y, 2.2, seed + 210 + i, PAPER, 0.7))
  })
  out.push(circ(110, 30, 4.5, seed + 220, RED, 0.3))
  out.push(txt(160, 28, 'p(x | θ)', 11, SEPIA))
  return out.join('')
}

function emblemData(seed: number): string {
  const out: string[] = []
  // Three stacked sieve trays with descending particles.
  const trays = [[34, 24], [46, 60], [58, 96]]
  trays.forEach(([x, y], ti) => {
    out.push(`<rect x="${x}" y="${y}" width="124" height="14" fill="${PAPER}" stroke="${INK}" stroke-width="0.85"/>`)
    for (let k = 1; k < 12; k++) out.push(ln(x + k * 10, y + 1, x + k * 10, y + 13, seed + ti * 20 + k, 0.3, SOFT, 0.7))
    out.push(`<path d="M${x - 3} ${y + 2} L${x - 3} ${y + 14} M${x + 127} ${y + 2} L${x + 127} ${y + 14}" stroke="${INK}" stroke-width="1.1"/>`)
  })
  const dots = [[58, 18], [92, 14], [124, 18], [146, 15], [74, 50], [112, 52], [138, 48], [92, 86], [124, 88]]
  dots.forEach(([x, y], i) => out.push(circ(x, y, 2.1, seed + 200 + i, INK, 0.3)))
  // Anomalous grain highlighted in cinnabar falling past bottom tray.
  out.push(`<rect x="107" y="115" width="6.5" height="6.5" transform="rotate(45 110 118)" fill="${RED}"/>`)
  out.push(`<path d="M66 118 L96 118 M124 118 L154 118" stroke="${INK}" stroke-width="0.7"/>`)
  out.push(ln(110, 108, 110, 113, seed + 260, 0.8, RED))
  return out.join('')
}

function emblemSci(seed: number): string {
  const out: string[] = []
  // Benzene-like aromatic ring with conjugated inner hexagon and side chain to ribosome ribbon.
  const cx = 78, cy = 68, r = 36
  const pts: [number, number][] = []
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 3) * i - Math.PI / 6
    pts.push([r2(cx + r * Math.cos(a)), r2(cy + r * Math.sin(a))])
  }
  for (let i = 0; i < 6; i++) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[(i + 1) % 6]
    out.push(ln(x0, y0, x1, y1, seed + i, 0.85, INK, 1).replace('stroke-width="0.85"', 'stroke-width="1.35"'))
  }
  for (const i of [0, 2, 4]) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[(i + 1) % 6]
    const ax = cx + (x0 - cx) * 0.72, ay = cy + (y0 - cy) * 0.72
    const bx = cx + (x1 - cx) * 0.72, by = cy + (y1 - cy) * 0.72
    out.push(ln(ax + (bx - ax) * 0.12, ay + (by - ay) * 0.12, ax + (bx - ax) * 0.88, ay + (by - ay) * 0.88, seed + 10 + i, 0.7, SOFT, 0.9))
  }
  // Cinnabar highlighted substituent bond.
  const [tx, ty] = pts[1]
  out.push(ln(tx, ty, tx + 18, ty - 20, seed + 20, 1.4, RED))
  out.push(circ(tx + 20, ty - 22, 7, seed + 21, HI, 0.9))
  out.push(txt(tx + 20, ty - 18.5, 'O', 10, INK, false))
  // Protein chain ribbon on right.
  out.push(`<path d="M128 96 C 140 66, 152 110, 164 76 S 186 32, 200 52" fill="none" stroke="${INK}" stroke-width="1.4" stroke-linecap="round"/>`)
  for (let i = 0; i < 6; i++) {
    const x = 134 + i * 12
    const y = 86 - (i % 3) * 16
    out.push(circ(x, y, 3.2, seed + 40 + i, PAPER, 0.65))
  }
  return out.join('')
}

function emblemTrust(seed: number): string {
  const out: string[] = []
  // Pillar and balanced beam with hanging pans.
  out.push(`<rect x="92" y="112" width="36" height="8" fill="${SIDE}" stroke="${INK}" stroke-width="0.85"/>`)
  out.push(`<path d="M104 112 L108 32 L112 32 L116 112 Z" fill="${DEEP}" stroke="${INK}" stroke-width="0.85"/>`)
  out.push(ln(34, 44, 186, 44, seed + 1, 1, INK, 1).replace('stroke-width="1"', 'stroke-width="2"'))
  out.push(circ(110, 32, 4.5, seed + 2))
  out.push(ln(110, 44, 110, 104, seed + 3, 1.2, RED))
  // Left pan with manuscript scroll.
  out.push(ln(48, 44, 34, 86, seed + 4, 0.6))
  out.push(ln(48, 44, 62, 86, seed + 5, 0.6))
  out.push(`<path d="M28 86 Q48 96 68 86 Z" fill="${SIDE}" stroke="${INK}" stroke-width="0.85"/>`)
  out.push(`<rect x="38" y="74" width="20" height="11" fill="${HI}" stroke="${INK}" stroke-width="0.7"/>`)
  // Right pan with calibrated weights.
  out.push(ln(172, 44, 158, 86, seed + 6, 0.6))
  out.push(ln(172, 44, 186, 86, seed + 7, 0.6))
  out.push(`<path d="M152 86 Q172 96 192 86 Z" fill="${SIDE}" stroke="${INK}" stroke-width="0.85"/>`)
  out.push(`<path d="M164 85 L166 74 L178 74 L180 85 Z" fill="${DEEP}" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(`<rect x="169" y="69" width="6" height="5" fill="${SIDE}" stroke="${INK}" stroke-width="0.7"/>`)
  // Graduated scale arc behind pointer.
  out.push(`<path d="M92 100 A 22 22 0 0 1 128 100" fill="none" stroke="${SOFT}" stroke-width="0.6"/>`)
  for (let i = 0; i < 7; i++) {
    const a = Math.PI + (Math.PI * (i + 1)) / 8
    out.push(ln(110 + 20 * Math.cos(a), 102 + 20 * Math.sin(a), 110 + 23 * Math.cos(a), 102 + 23 * Math.sin(a), seed + 20 + i, 0.5))
  }
  return out.join('')
}

function emblemGfx(seed: number): string {
  const out: string[] = []
  // Projective solid (octahedron / icosahedral impression) and cast shadow on hatched ground.
  const cx = 108, cy = 54
  const ring: [number, number][] = [
    [62, 58], [86, 34], [130, 30], [154, 56], [128, 80], [84, 82]
  ]
  out.push(`<polygon points="${ring.map((p) => p.join(',')).join(' ')}" fill="${HI}" stroke="${INK}" stroke-width="0.9"/>`)
  out.push(`<path d="M${cx} 16 L${cx} 100 M62 58 L154 56 M86 34 L128 80 M130 30 L84 82" stroke="${INK}" stroke-width="0.65"/>`)
  out.push(`<polygon points="${ring.map(([x, y]) => `${r2(cx + (x - cx) * 0.55)},${r2(cy + (y - cy) * 0.55 + 4)}`).join(' ')}" fill="${SIDE}" stroke="${SOFT}" stroke-width="0.55"/>`)
  out.push(circ(cx, cy + 4, 2.8, seed + 1, INK, 0.4))
  // Ground shadow with hatch.
  out.push(`<polygon points="58,120 112,110 172,118 122,128" fill="${DEEP}" stroke="${INK}" stroke-width="0.7"/>`)
  out.push(ht(60, 111, 110, 16, 25, 2.8, seed + 2, 0.35, 0.5))
  // Light source at top-left casting rays; cinnabar sun point.
  out.push(ln(26, 16, 84, 118, seed + 3, 0.55, SOFT, 0.7))
  out.push(ln(26, 16, 166, 116, seed + 4, 0.55, SOFT, 0.7))
  out.push(circ(26, 16, 5.2, seed + 5, PAPER, 0.9))
  out.push(circ(26, 16, 2.4, seed + 6, RED, 0))
  out.push(txt(186, 28, 'lux', 11, SEPIA))
  return out.join('')
}

const BUILDERS: Record<string, (seed: number) => string> = {
  llm: emblemLlm,
  embodied: emblemEmbodied,
  mm: emblemMm,
  gen: emblemGen,
  speech: emblemSpeech,
  cv: emblemCv,
  nlp: emblemNlp,
  ml: emblemMl,
  data: emblemData,
  sci: emblemSci,
  trust: emblemTrust,
  gfx: emblemGfx
}

export function buildTaxonomyEmblem(gid: string, seed = 17): string {
  const fn = BUILDERS[gid] || emblemMl
  const inner = fn(seed)
  return `<rect x="0.5" y="0.5" width="219" height="135" fill="none" stroke="${INK}" stroke-width="0.45" opacity="0.35"/>${inner}`
}
