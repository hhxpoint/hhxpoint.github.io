import { sline, hatch, stipplePath, handRow, curveRow, bez3, type HatchGroup } from './sketch'
import { INK, SOFT, SEPIA, MUTED, RED, PAPER, HI, DEEP, SIDE, CN, LA, MONO, RUBRIC } from './plateInk'

const r2 = (n: number) => Math.round(n * 100) / 100

const hatchTags = (groups: HatchGroup[], color = INK) =>
  groups.map((g) => `<path d="${g.d}" fill="none" stroke="${color}" stroke-width="${g.w}" opacity="${g.o}" stroke-linecap="round"/>`).join('')

function drawerClosed(x: number, y: number, w: number, h: number, seed: number): string {
  const out: string[] = []
  out.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${HI}" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(`<path d="${sline(x + 3, y + h - 3, x + w - 3, y + h - 3, seed + 1, 0.3)}" stroke="${SOFT}" stroke-width="0.5" fill="none" opacity="0.6"/>`)
  const lw = w * 0.52
  const lh = h * 0.32
  const lx = x + (w - lw) / 2
  const ly = y + h * 0.22
  out.push(`<rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" fill="${PAPER}" stroke="${INK}" stroke-width="0.75"/>`)
  out.push(`<rect x="${lx + 2}" y="${ly + 2}" width="${lw - 4}" height="${lh - 4}" fill="none" stroke="${INK}" stroke-width="0.3" opacity="0.55"/>`)
  out.push(`<path d="${handRow(lx + 5, ly + lh * 0.64, lw - 10, seed + 7, 0.62)}" stroke="${INK}" stroke-width="0.55" fill="none" opacity="0.8"/>`)
  const cx = x + w / 2
  const cy = y + h * 0.74
  out.push(`<ellipse cx="${cx}" cy="${cy + 1.8}" rx="9.5" ry="5.5" fill="${DEEP}" stroke="${INK}" stroke-width="0.7"/>`)
  out.push(`<ellipse cx="${cx}" cy="${cy}" rx="9.5" ry="5.5" fill="${SIDE}" stroke="${INK}" stroke-width="0.85"/>`)
  out.push(`<ellipse cx="${cx}" cy="${cy}" rx="5.5" ry="2.6" fill="${PAPER}" stroke="${INK}" stroke-width="0.5"/>`)
  return out.join('')
}

export function buildLibraryPlateSvg(uid: string): string {
  const out: string[] = []
  out.push(`<defs>
    <filter id="${uid}-paper" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" seed="29" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.37  0 0 0 0 0.24  0 0 0 0.045 0"/>
    </filter>
    <radialGradient id="${uid}-vig" cx="50%" cy="50%" r="72%">
      <stop offset="70%" stop-color="#b89d68" stop-opacity="0"/>
      <stop offset="100%" stop-color="#b89d68" stop-opacity="0.13"/>
    </radialGradient>
    <clipPath id="${uid}-lens">
      <circle cx="392" cy="522" r="52"/>
    </clipPath>
    <clipPath id="${uid}-cab">
      <rect x="50" y="110" width="326" height="430"/>
    </clipPath>
  </defs>`)

  out.push(`<rect x="0" y="0" width="760" height="660" fill="${PAPER}"/>`)
  out.push(`<rect class="lib-paper-noise" x="0" y="0" width="760" height="660" fill="transparent" filter="url(#${uid}-paper)"/>`)
  out.push(`<rect x="0" y="0" width="760" height="660" fill="url(#${uid}-vig)"/>`)

  // Double hairline frame + registration crosses
  out.push(`<rect x="12" y="12" width="736" height="636" fill="none" stroke="${INK}" stroke-width="0.9"/>`)
  out.push(`<rect x="16" y="16" width="728" height="628" fill="none" stroke="${INK}" stroke-width="0.4" opacity="0.5"/>`)
  for (const [cx, cy] of [[6, 6], [754, 6], [6, 654], [754, 654]]) {
    out.push(`<path d="M${cx - 3} ${cy}H${cx + 3}M${cx} ${cy - 3}V${cy + 3}" stroke="${INK}" stroke-width="0.5"/>`)
  }

  // Header row
  out.push(`<text x="34" y="42" font-family="${MONO}" font-size="9.5" letter-spacing="2" fill="${RED}">TABULA BIBLIOTHECAE</text>`)
  out.push(`<text x="208" y="43" font-family="${LA}" font-style="italic" font-size="16" fill="${INK}">Index librorum et schedae selectae</text>`)
  out.push(`<text x="690" y="42" text-anchor="end" font-family="${LA}" font-style="italic" font-size="15" fill="${SEPIA}">f. 29.</text>`)
  out.push(`<path d="${sline(34, 52, 726, 52, 101, 0.4)}" stroke="${INK}" stroke-width="0.6" fill="none" opacity="0.7"/>`)

  // ---- Left: card catalog cabinet ----
  // Cabinet top cornice (3D top plane)
  out.push(`<polygon points="48,110 70,94 392,94 376,110" fill="${DEEP}" stroke="${INK}" stroke-width="0.9"/>`)
  out.push(`<polygon points="376,110 392,94 392,524 376,540" fill="${SIDE}" stroke="${INK}" stroke-width="0.85"/>`)
  out.push(`<rect x="48" y="110" width="328" height="430" fill="${PAPER}" stroke="${INK}" stroke-width="1.1"/>`)
  out.push(`<rect x="52" y="114" width="320" height="422" fill="none" stroke="${INK}" stroke-width="0.35" opacity="0.5"/>`)

  // Drawer grid: 4 cols x 5 rows
  const cw = 74
  const ch = 76
  const gx = 10
  const gy = 9
  const startX = 59
  const startY = 122
  for (let r = 0; r < 5; r++) {
    for (let c = 0; c < 4; c++) {
      if (r === 1 && c === 2) continue
      out.push(drawerClosed(startX + c * (cw + gx), startY + r * (ch + gy), cw, ch, 300 + r * 31 + c * 7))
    }
  }

  // Open recess for the pulled-out drawer (dark hatched interior)
  const ox = startX + 2 * (cw + gx)
  const oy = startY + 1 * (ch + gy)
  out.push(`<rect x="${ox}" y="${oy}" width="${cw}" height="${ch}" fill="${DEEP}" stroke="${INK}" stroke-width="0.9"/>`)
  out.push(`<g clip-path="url(#${uid}-cab)">${hatchTags(hatch(ox + cw / 2, oy + ch / 2, cw + 10, ch + 10, 45, 4, 991, 0.5, 0.35))}</g>`)

  // Pulled-out drawer: offset (+34, +40)
  const dx = ox + 34
  const dy = oy + 40
  // Back/side faces connecting recess to front face
  out.push(`<polygon points="${ox},${oy} ${dx},${dy} ${dx + cw},${dy} ${ox + cw},${oy}" fill="${SIDE}" stroke="${INK}" stroke-width="0.85"/>`)
  out.push(`<polygon points="${ox},${oy} ${ox},${oy + ch} ${dx},${dy + ch} ${dx},${dy}" fill="${SIDE}" stroke="${INK}" stroke-width="0.85"/>`)
  // Stack of index cards inside pulled drawer (fanning top edges)
  for (let k = 6; k >= 0; k--) {
    const kx = dx + 7 + k * 1.4
    const ky = dy - 26 - k * 2.6
    out.push(`<polygon points="${kx},${ky} ${kx + cw - 14},${ky - 4} ${kx + cw - 12},${dy + 12} ${kx - 2},${dy + 12}" fill="${k === 0 ? HI : PAPER}" stroke="${INK}" stroke-width="0.55"/>`)
  }
  // Standing featured index card above the drawer
  out.push(`<g transform="rotate(-5 ${dx + cw / 2} ${dy})">`)
  out.push(`<rect x="${dx + 4}" y="${dy - 92}" width="${cw + 14}" height="116" fill="${HI}" stroke="${INK}" stroke-width="0.85"/>`)
  out.push(`<rect x="${dx + 7}" y="${dy - 89}" width="${cw + 8}" height="110" fill="none" stroke="${INK}" stroke-width="0.3" opacity="0.45"/>`)
  out.push(`<text x="${dx + 12}" y="${dy - 75}" font-family="${MONO}" font-size="6.5" letter-spacing="0.8" fill="${RED}">ORAL · 2025</text>`)
  out.push(`<path d="${handRow(dx + 11, dy - 61, cw - 2, 1201, 0.92)}" stroke="${INK}" stroke-width="0.9" fill="none"/>`)
  out.push(`<path d="${handRow(dx + 11, dy - 52, cw - 18, 1207, 0.85)}" stroke="${INK}" stroke-width="0.8" fill="none"/>`)
  for (let li = 0; li < 6; li++) {
    out.push(`<path d="${sline(dx + 11, dy - 40 + li * 8, dx + cw - 2 - (li % 3) * 6, dy - 40 + li * 8, 1300 + li, 0.5, 2)}" stroke="${SOFT}" stroke-width="0.45" fill="none" opacity="0.65"/>`)
  }
  out.push(`</g>`)

  // Pulled drawer front face (drawn last over card bottoms)
  out.push(`<rect x="${dx}" y="${dy}" width="${cw}" height="${ch}" fill="${HI}" stroke="${INK}" stroke-width="0.95"/>`)
  out.push(`<rect x="${dx + 11}" y="${dy + 14}" width="${cw - 22}" height="24" fill="${PAPER}" stroke="${INK}" stroke-width="0.7"/>`)
  out.push(`<path d="${handRow(dx + 16, dy + 29, cw - 32, 1410, 0.6)}" stroke="${INK}" stroke-width="0.5" fill="none"/>`)
  out.push(`<ellipse cx="${dx + cw / 2}" cy="${dy + 56}" rx="9.5" ry="5.5" fill="${SIDE}" stroke="${INK}" stroke-width="0.85"/>`)

  // Cabinet plinth + year ticks
  out.push(`<rect x="42" y="540" width="342" height="12" fill="${DEEP}" stroke="${INK}" stroke-width="0.9"/>`)
  for (let i = 0; i <= 32; i++) {
    const tx = 58 + i * 9.8
    const th = i % 4 === 0 ? 7 : 3.5
    out.push(`<path d="M${r2(tx)} 555V${r2(555 + th)}" stroke="${INK}" stroke-width="0.5"/>`)
  }
  out.push(`<text x="58" y="578" font-family="${LA}" font-style="italic" font-size="12" fill="${SEPIA}">2018</text>`)
  out.push(`<text x="350" y="578" text-anchor="end" font-family="${LA}" font-style="italic" font-size="12" fill="${SEPIA}">2026</text>`)
  out.push(`<text x="58" y="95" font-family="${MONO}" font-size="8" letter-spacing="1.4" fill="${SOFT}">a. SCHEDARIUM · 索引屉</text>`)

  // Cinnabar note near pulled drawer
  out.push(`<text x="312" y="210" font-family="${RUBRIC}" font-size="19" fill="${RED}" transform="rotate(-4 312 210)">抽出细看</text>`)
  out.push(`<text x="312" y="227" font-family="${LA}" font-style="italic" font-size="12.5" fill="${RED}" opacity="0.85">singula inspecta</text>`)
  out.push(`<path d="M330 214 Q352 212 372 198" stroke="${RED}" stroke-width="0.85" fill="none"/>`)
  out.push(`<path d="M366 197 L373 197.5 L370 204" stroke="${RED}" stroke-width="0.85" fill="none"/>`)

  // ---- Right: open paper manuscript pages ----
  const bx0 = 432
  const bx1 = 542
  const bx2 = 708
  const pageTop = (x: number) => {
    if (x <= bx1) {
      const t = (x - bx0) / (bx1 - bx0)
      return bez3(112, 128, 118, 132, t)
    }
    const t = (x - bx1) / (bx2 - bx1)
    return bez3(132, 118, 126, 112, t)
  }
  const pageBot = (x: number) => {
    if (x <= bx1) {
      const t = (x - bx0) / (bx1 - bx0)
      return bez3(502, 512, 514, 524, t)
    }
    const t = (x - bx1) / (bx2 - bx1)
    return bez3(524, 514, 510, 502, t)
  }
  // Page stack thickness
  for (let k = 5; k >= 1; k--) {
    out.push(`<path d="M${bx0 - k * 1.1} ${pageTop(bx0) + k * 2.6} Q${bx1} ${pageTop(bx1) + k * 3.2} ${bx2 + k * 1.1} ${pageTop(bx2) + k * 2.6} L${bx2 + k * 1.1} ${pageBot(bx2) + k * 2.4} Q${bx1} ${pageBot(bx1) + k * 3.4} ${bx0 - k * 1.1} ${pageBot(bx0) + k * 2.4} Z" fill="${DEEP}" stroke="${SOFT}" stroke-width="0.35" opacity="0.75"/>`)
  }
  out.push(`<path d="M${bx0} ${pageTop(bx0)} Q${bx1} ${pageTop(bx1) + 12} ${bx2} ${pageTop(bx2)} L${bx2} ${pageBot(bx2)} Q${bx1} ${pageBot(bx1) + 14} ${bx0} ${pageBot(bx0)} Z" fill="${HI}" stroke="${INK}" stroke-width="0.95"/>`)
  // Spine shading
  out.push(`<path d="M${bx1} ${pageTop(bx1)} Q${bx1 - 6} 320 ${bx1} ${pageBot(bx1)}" stroke="${INK}" stroke-width="0.7" fill="none"/>`)
  out.push(`<path d="M${bx1 - 4} ${pageTop(bx1)} Q${bx1 - 10} 320 ${bx1 - 4} ${pageBot(bx1)}" stroke="${SOFT}" stroke-width="0.5" fill="none" opacity="0.45"/>`)
  out.push(`<path d="M${bx1 + 4} ${pageTop(bx1)} Q${bx1 + 10} 320 ${bx1 + 4} ${pageBot(bx1)}" stroke="${SOFT}" stroke-width="0.5" fill="none" opacity="0.45"/>`)

  // Left page content: header, title, two-column curved text
  out.push(`<text x="${bx0 + 14}" y="138" font-family="${MONO}" font-size="6.5" letter-spacing="1" fill="${SEPIA}">CVPR 2025 · PAPER</text>`)
  out.push(`<path d="${handRow(bx0 + 14, 158, 78, 2101, 1.1)}" stroke="${INK}" stroke-width="1.05" fill="none"/>`)
  out.push(`<path d="${handRow(bx0 + 14, 169, 62, 2109, 1.0)}" stroke="${INK}" stroke-width="0.95" fill="none"/>`)
  out.push(`<path d="M${bx0 + 14} 180 H${bx1 - 14}" stroke="${INK}" stroke-width="0.6"/>`)
  out.push(`<path d="M${bx0 + 14} 182.6 H${bx1 - 14}" stroke="${INK}" stroke-width="0.3" opacity="0.6"/>`)
  for (let li = 0; li < 24; li++) {
    const yAt = (x: number) => {
      const base = 184 + li * 9.4
      const t = (x - bx0) / (bx1 - bx0)
      return base + 7 * Math.sin(t * Math.PI) - li * 0.02
    }
    out.push(`<path d="${curveRow(bx0 + 13, bx1 - 16, yAt, 2200 + li * 13, 0.62)}" stroke="${INK}" stroke-width="0.42" fill="none" opacity="0.72"/>`)
  }

  // Right page: Best Paper rubric, seal, columns, red margin lines
  out.push(`<text x="${bx1 + 14}" y="150" font-family="${LA}" font-style="italic" font-size="15" fill="${RED}">Best Paper</text>`)
  out.push(`<g transform="rotate(-3 676 146)">`)
  out.push(`<rect x="652" y="130" width="44" height="30" fill="none" stroke="${RED}" stroke-width="1.3" opacity="0.88"/>`)
  out.push(`<rect x="654.5" y="132.5" width="39" height="25" fill="none" stroke="${RED}" stroke-width="0.5" opacity="0.7"/>`)
  out.push(`<text x="674" y="149" text-anchor="middle" font-family="${RUBRIC}" font-size="15" fill="${RED}">最佳</text>`)
  out.push(`</g>`)
  for (let li = 0; li < 29; li++) {
    const yAt = (x: number) => {
      const base = 168 + li * 10.2
      const t = (x - bx1) / (bx2 - bx1)
      return base + 8 * Math.sin(t * Math.PI)
    }
    if (li === 12) {
      // small inline chart figure
      out.push(`<path d="M${bx1 + 24} 300 V322 H${bx1 + 78}" stroke="${INK}" stroke-width="0.6" fill="none"/>`)
      out.push(`<path d="M${bx1 + 25} 319 Q${bx1 + 42} 316 ${bx1 + 56} 305 T${bx1 + 77} 291" stroke="${RED}" stroke-width="1.1" fill="none"/>`)
      out.push(`<path d="M${bx1 + 25} 320 Q${bx1 + 45} 318 ${bx1 + 77} 309" stroke="${INK}" stroke-width="0.6" fill="none" stroke-dasharray="2 2"/>`)
      out.push(`<text x="${bx1 + 25}" y="333" font-family="${LA}" font-style="italic" font-size="9" fill="${SEPIA}">Fig. 2</text>`)
      continue
    }
    const skipShort = li === 8 || li === 20
    out.push(`<path d="${curveRow(bx1 + 14, bx2 - (skipShort ? 40 : 14), yAt, 3100 + li * 17, 0.62)}" stroke="${INK}" stroke-width="0.42" fill="none" opacity="0.72"/>`)
  }
  // Red margin double rule on right page
  out.push(`<path d="M${bx2 - 10} 176 V482 M${bx2 - 7} 176 V482" stroke="${RED}" stroke-width="1.1" opacity="0.6" fill="none"/>`)
  out.push(`<text x="${bx2 - 6}" y="500" text-anchor="end" font-family="${LA}" font-style="italic" font-size="10" fill="${SEPIA}">p. 1</text>`)

  // Margin cinnabar annotation with arrow to Best Paper label
  out.push(`<text x="612" y="92" font-family="${RUBRIC}" font-size="20" fill="${RED}" transform="rotate(-3 612 92)">原页核验</text>`)
  out.push(`<text x="612" y="108" font-family="${LA}" font-style="italic" font-size="12" fill="${RED}" opacity="0.82">ad fontem</text>`)
  out.push(`<path d="M628 96 Q652 98 656 126" stroke="${RED}" stroke-width="0.85" fill="none"/>`)
  out.push(`<path d="M653 121 L656.5 127 L659 121.5" stroke="${RED}" stroke-width="0.85" fill="none"/>`)

  // Label b. for manuscript
  out.push(`<text x="${bx0 + 2}" y="590" font-family="${MONO}" font-size="8" letter-spacing="1.2" fill="${SOFT}">b. SCHEDA · 论文原页</text>`)

  // ---- Foreground magnifying glass over lower-left manuscript & drawer corner ----
  const mcx = 392
  const mcy = 522
  // Drop shadow on paper (thin hatch arc)
  out.push(`<circle cx="${mcx + 3}" cy="${mcy + 4}" r="57" fill="${DEEP}" opacity="0.7"/>`)
  out.push(`<circle cx="${mcx}" cy="${mcy}" r="56" fill="${HI}" stroke="${INK}" stroke-width="1.6"/>`)
  out.push(`<circle cx="${mcx}" cy="${mcy}" r="51" fill="${PAPER}" stroke="${INK}" stroke-width="0.7"/>`)
  out.push(`<g clip-path="url(#${uid}-lens)">`)
  for (let li = 0; li < 6; li++) {
    out.push(`<path d="${handRow(mcx - 46, mcy - 24 + li * 10, 92 - (li % 3) * 12, 4200 + li * 11, 1.15)}" stroke="${INK}" stroke-width="0.8" fill="none" opacity="0.85"/>`)
  }
  out.push(`<path d="${sline(mcx - 42, mcy - 4, mcx + 32, mcy - 5, 4301, 0.5)}" stroke="${RED}" stroke-width="1.5" fill="none"/>`)
  out.push(`</g>`)
  // Rim highlight and glass glint
  out.push(`<path d="M${mcx - 36} ${mcy - 26} A44 44 0 0 1 ${mcx + 8} ${mcy - 45}" stroke="${HI}" stroke-width="2" fill="none" stroke-linecap="round"/>`)
  out.push(`<path d="M${mcx - 32} ${mcy - 22} A36 36 0 0 1 ${mcx - 4} ${mcy - 38}" stroke="${SOFT}" stroke-width="0.5" fill="none" opacity="0.5"/>`)
  // Handle (angled down-right)
  out.push(`<g transform="translate(${mcx + 40} ${mcy + 40}) rotate(45)">`)
  out.push(`<rect x="-6" y="0" width="12" height="16" fill="${SIDE}" stroke="${INK}" stroke-width="0.9"/>`)
  out.push(`<path d="M-8 16 Q-10 52 -5 78 Q0 83 5 78 Q10 52 8 16 Z" fill="${DEEP}" stroke="${INK}" stroke-width="1.1"/>`)
  out.push(`<path d="M-3 20 Q-4 50 -2 74" stroke="${INK}" stroke-width="0.45" fill="none" opacity="0.5"/>`)
  out.push(`</g>`)
  out.push(`<text x="262" y="618" font-family="${MONO}" font-size="8" letter-spacing="1.2" fill="${SOFT}">c. VITRUM · 放大核验题名与奖项</text>`)

  // Stipple shading along cabinet bottom corner
  out.push(`<g clip-path="url(#${uid}-cab)" opacity="0.35"><path d="${stipplePath(62, 532, 22, 40, 5501)}" stroke="${SOFT}" stroke-width="0.6" fill="none"/></g>`)

  // Bottom plate colophon line
  out.push(`<path d="${sline(34, 632, 726, 632, 6001, 0.3)}" stroke="${INK}" stroke-width="0.4" fill="none" opacity="0.5"/>`)
  out.push(`<text x="34" y="642" font-family="${LA}" font-style="italic" font-size="9.5" fill="${SEPIA}">e schedariis publicis collecta · nulla inventa</text>`)
  out.push(`<text x="726" y="642" text-anchor="end" font-family="${MONO}" font-size="7.5" letter-spacing="1.4" fill="${SEPIA}">DEL. H. H. XUAN</text>`)

  return out.join('')
}
