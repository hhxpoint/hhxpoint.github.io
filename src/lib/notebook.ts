type Rng = () => number

function mulberry32(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) | 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const f = (n: number) => (Math.round(n * 10) / 10).toString()

const INK = '#3a3126'
const SEPIA = '#6e604f'
const RED = '#d44124'

export function renderNotebookLeaf(): string {
  const rng = mulberry32(18370724)
  const jit = (amt: number) => (rng() - 0.5) * 2 * amt

  let rules = ''
  for (let y = 58; y <= 338; y += 21) {
    rules += `<line x1="0" y1="${y}" x2="520" y2="${y}" stroke="#7d93a0" stroke-width="0.65" stroke-opacity="0.25"/>`
  }

  // Pen stem with slight ink taper: two close bezier passes
  const stem = (x1: number, y1: number, cx: number, cy: number, x2: number, y2: number, w: number, color: string, op = 0.88) => {
    const d = `M${f(x1)} ${f(y1)} Q${f(cx + jit(0.9))} ${f(cy + jit(0.9))} ${f(x2)} ${f(y2)}`
    return (
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f(w)}" stroke-opacity="${op}" stroke-linecap="round"/>` +
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${f(w * 0.45)}" stroke-opacity="${op * 0.5}" stroke-linecap="round" transform="translate(0.6 0.3)"/>`
    )
  }

  // Fine recursive twigs sprouting off main stems
  const inHandwriting = (x: number, y: number) => x > 62 && x < 162 && y > 52 && y < 108
  const twig = (x: number, y: number, angle: number, len: number, depth: number, w: number, color: string): string => {
    if (depth <= 0 || len < 7) {
      if (inHandwriting(x, y)) return ''
      // tiny cross for extinct twig
      if (rng() < 0.34) {
        const s = 2.7
        return (
          `<path d="M${f(x - s)} ${f(y - s)} L${f(x + s)} ${f(y + s)} M${f(x - s)} ${f(y + s)} L${f(x + s)} ${f(y - s)}" stroke="${SEPIA}" stroke-width="0.85" stroke-opacity="0.75" stroke-linecap="round"/>`
        )
      }
      return `<circle cx="${f(x)}" cy="${f(y)}" r="1.25" fill="${color}" fill-opacity="0.8"/>`
    }
    let out = ''
    const count = depth >= 2 ? 2 : rng() > 0.3 ? 2 : 1
    for (let i = 0; i < count; i++) {
      const spread = (i - (count - 1) / 2) * (0.62 + jit(0.1)) + jit(0.12)
      const a = angle + spread - Math.PI / 2 // bias upward
      const l = len * (0.78 + rng() * 0.28)
      const nx = x + Math.cos(a) * l
      const ny = y + Math.sin(a) * l
      if (inHandwriting(nx, ny) || inHandwriting((x + nx) / 2, (y + ny) / 2)) continue
      const mx = (x + nx) / 2 + jit(1.6)
      const my = (y + ny) / 2 + jit(1.6)
      out += stem(x, y, mx, my, nx, ny, w, color, 0.72)
      out += twig(nx, ny, a + Math.PI / 2, l * 0.82, depth - 1, Math.max(0.55, w * 0.74), color)
    }
    return out
  }

  // Main lineage skeleton (Darwin Notebook B p.36 fan): red surviving lineage + sepia side branches
  const redStem = [
    [122, 330, 136, 294, 156, 258, 2.3],
    [156, 258, 178, 230, 204, 206, 2.0],
    [204, 206, 230, 182, 258, 160, 1.75],
    [258, 160, 286, 134, 314, 108, 1.45]
  ] as const
  let redArt = ''
  for (const [x1, y1, cx, cy, x2, y2, w] of redStem) redArt += stem(x1, y1, cx, cy, x2, y2, w, RED, 0.86)

  // Side branches in iron-gall sepia ink, then fine twigs
  const sideBranches: [number, number, number, number, number, number, number][] = [
    [148, 278, 128, 248, 110, 214, 1.5],
    [110, 214, 98, 186, 92, 154, 1.15],
    [110, 214, 128, 192, 138, 162, 0.95],
    [180, 230, 170, 198, 168, 172, 1.3],
    [168, 172, 156, 150, 154, 126, 1.0],
    [168, 172, 188, 154, 196, 132, 0.95],
    [232, 180, 226, 152, 232, 118, 1.25],
    [284, 136, 274, 112, 274, 90, 1.0]
  ]
  let sepiaArt = ''
  for (const [x1, y1, cx, cy, x2, y2, w] of sideBranches) {
    sepiaArt += stem(x1, y1, cx, cy, x2, y2, w, INK, 0.82)
    const angle = Math.atan2(y2 - y1, x2 - x1) + Math.PI / 2
    sepiaArt += twig(x2, y2, angle, 20, 3, 0.95, INK)
  }
  // twigs along the red lineage (in ink, with red main line visible)
  sepiaArt += twig(314, 108, -Math.PI / 2 - 0.3, 24, 3, 1.0, INK)
  sepiaArt += twig(258, 160, -Math.PI / 2 + 0.5, 22, 2, 0.9, INK)
  sepiaArt += twig(204, 206, -Math.PI / 2 + 0.7, 20, 2, 0.9, INK)

  const labels = `
    <g font-family="'Instrument Serif', Georgia, serif" font-style="italic" font-size="15" fill="${INK}" style="paint-order:stroke;stroke:#f7f1e3;stroke-width:3.5px" stroke-linejoin="round">
      <text x="74" y="148">A</text>
      <text x="148" y="112">B</text>
      <text x="222" y="96">C</text>
      <text x="326" y="100">D</text>
      <text x="150" y="152" font-size="12" fill="${SEPIA}">a</text>
      <text x="198" y="128" font-size="12" fill="${SEPIA}">b</text>
    </g>`

  // Theodorus spiral mini construction in bottom-right corner
  const sx = 398, sy = 250
  const u = 13
  let spiral = ''
  let prevX = sx, prevY = sy - u
  const spiralLabels: string[] = []
  for (let i = 1; i <= 6; i++) {
    const hyp = u * Math.sqrt(i + 1)
    const dx = prevX - sx, dy = prevY - sy
    const r = Math.hypot(dx, dy)
    const baseA = Math.atan2(dy, dx) - Math.atan2(u, r)
    const nx = sx + Math.cos(baseA) * hyp
    const ny = sy + Math.sin(baseA) * hyp
    spiral += `<path d="M${f(prevX)} ${f(prevY)} L${f(nx)} ${f(ny)} L${sx} ${sy}" fill="none" stroke="${SEPIA}" stroke-width="0.7" stroke-opacity="0.62"/>`
    if (i === 2 || i === 4 || i === 6) {
      const midA = (Math.atan2(prevY - sy, prevX - sx) + Math.atan2(ny - sy, nx - sx)) / 2
      const lx = sx + Math.cos(midA) * (hyp + 10)
      const ly = sy + Math.sin(midA) * (hyp + 10)
      spiralLabels.push(`<text x="${f(lx)}" y="${f(ly)}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="9" fill="${SEPIA}" fill-opacity="0.9" style="paint-order:stroke;stroke:#f7f1e3;stroke-width:3px">√${i + 1}</text>`)
    }
    prevX = nx
    prevY = ny
  }

  return `<svg viewBox="0 0 520 360" xmlns="http://www.w3.org/2000/svg" class="notebook-leaf-svg" role="img" aria-label="达尔文式野外笔记手稿页：手写 I think、分叉演化树与几何批注">
    <defs>
      <filter id="nb-paper-grain" x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="7" result="n"/>
        <feColorMatrix in="n" type="saturate" values="0" result="g"/>
        <feComponentTransfer in="g"><feFuncA type="linear" slope="0.055"/></feComponentTransfer>
      </filter>
    </defs>
    <rect width="520" height="360" fill="#f7f1e3"/>
    <rect width="520" height="360" filter="url(#nb-paper-grain)"/>
    ${rules}
    <line x1="56" y1="0" x2="56" y2="360" stroke="${RED}" stroke-width="1" stroke-opacity="0.36"/>
    <line x1="59" y1="0" x2="59" y2="360" stroke="${RED}" stroke-width="0.6" stroke-opacity="0.2"/>

    <g font-family="'JetBrains Mono Variable', monospace" font-size="8.5" letter-spacing="1.5" fill="${SEPIA}">
      <text x="72" y="34">NOTEBOOK B · ON TRANSMUTATION</text>
      <text x="496" y="34" text-anchor="end" font-family="Georgia, serif" font-style="italic" font-size="12" letter-spacing="0.5">p. 36</text>
    </g>

    <!-- Darwin's margin bars -->
    <path d="M24 74 V102 M29 74 V102 M34 74 V102" stroke="${INK}" stroke-width="1.3" stroke-opacity="0.68" stroke-linecap="round"/>

    <!-- handwritten I think -->
    <g transform="rotate(-5 86 88)">
      <text x="72" y="92" font-family="'Instrument Serif', Georgia, serif" font-style="italic" font-size="34" fill="#2c241b">I think</text>
      <path d="M72 99 Q112 103 150 97" fill="none" stroke="${INK}" stroke-width="1" stroke-opacity="0.62" stroke-linecap="round"/>
    </g>

    ${sepiaArt}
    ${redArt}
    <circle cx="314" cy="108" r="3.2" fill="${RED}"/>
    ${labels}

    <!-- red insertion / expansion bars in right margin (Origin manuscript style) -->
    <path d="M376 152 V206 M382 156 V198" stroke="${RED}" stroke-width="1.5" stroke-opacity="0.72" stroke-linecap="round"/>

    <!-- N.B. rubricated box and note -->
    <g transform="rotate(-4 436 112)">
      <path d="M412 90 L468 91 L466 124 L410 123 Z" fill="none" stroke="${RED}" stroke-width="1.15" stroke-opacity="0.8"/>
      <text x="439" y="113" text-anchor="middle" font-family="'Instrument Serif', Georgia, serif" font-style="italic" font-size="21" fill="${RED}">N.B.</text>
      <text x="414" y="144" font-family="'Instrument Serif', Georgia, serif" font-style="italic" font-size="15" fill="${SEPIA}">see p. 27</text>
      <path d="M424 130 Q396 128 368 132" fill="none" stroke="${SEPIA}" stroke-width="0.8" stroke-opacity="0.7"/>
      <path d="M372 128 L366 132 L372 136" fill="none" stroke="${SEPIA}" stroke-width="0.8" stroke-opacity="0.7"/>
    </g>

    ${spiral}${spiralLabels.join('')}
    <text x="456" y="268" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="11" fill="${SEPIA}" fill-opacity="0.85">Theodorus</text>

    <text x="72" y="346" font-family="'JetBrains Mono Variable', monospace" font-size="8" letter-spacing="1.2" fill="${SEPIA}">JULY 1837 · PL. B36</text>
    <text x="496" y="346" text-anchor="end" font-family="Georgia, serif" font-style="italic" font-size="11" fill="${SEPIA}">quod erat demonstrandum</text>
  </svg>`
}
