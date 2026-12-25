import { sline, hatch, stipplePath, scircle, gearD, rng, type HatchGroup } from './sketch'
import { INK, SOFT, SEPIA, MUTED, RED, PAPER, HI, DEEP, SIDE, CN, LA, MONO, RUBRIC } from './plateInk'

type Pt = [number, number]
const r2 = (n: number) => Math.round(n * 100) / 100

const hatchTags = (groups: HatchGroup[]) =>
  groups.map((g) => `<path d="${g.d}" fill="none" stroke="${INK}" stroke-width="${g.w}" opacity="${g.o}" stroke-linecap="round"/>`).join('')

function capsuleLink(p0: Pt, p1: Pt, r0: number, r1: number): { d: string; innerD: string } {
  const dx = p1[0] - p0[0]
  const dy = p1[1] - p0[1]
  const len = Math.hypot(dx, dy) || 1
  const u: Pt = [dx / len, dy / len]
  const n: Pt = [-u[1], u[0]]
  const A: Pt = [p0[0] + n[0] * r0, p0[1] + n[1] * r0]
  const B: Pt = [p1[0] + n[0] * r1, p1[1] + n[1] * r1]
  const C: Pt = [p1[0] - n[0] * r1, p1[1] - n[1] * r1]
  const D: Pt = [p0[0] - n[0] * r0, p0[1] - n[1] * r0]
  const k1 = (4 / 3) * r1
  const k0 = (4 / 3) * r0
  const f = (p: Pt) => `${r2(p[0])} ${r2(p[1])}`
  const off = (p: Pt, ku: number, kn = 0): Pt => [p[0] + u[0] * ku + n[0] * kn, p[1] + u[1] * ku + n[1] * kn]
  const d =
    `M${f(A)}L${f(B)}C${f(off(B, k1))} ${f(off(C, k1))} ${f(C)}L${f(D)}C${f(off(D, -k0))} ${f(off(A, -k0))} ${f(A)}Z`
  const ri0 = r0 * 0.56
  const ri1 = r1 * 0.56
  const Ai: Pt = [p0[0] + n[0] * ri0, p0[1] + n[1] * ri0]
  const Bi: Pt = [p1[0] + n[0] * ri1, p1[1] + n[1] * ri1]
  const Ci: Pt = [p1[0] - n[0] * ri1, p1[1] - n[1] * ri1]
  const Di: Pt = [p0[0] - n[0] * ri0, p0[1] - n[1] * ri0]
  const innerD = `M${f(Ai)}L${f(Bi)}L${f(Ci)}L${f(Di)}Z`
  return { d, innerD }
}

function arcPath(cx: number, cy: number, r: number, a0Deg: number, a1Deg: number): string {
  const a0 = (a0Deg * Math.PI) / 180
  const a1 = (a1Deg * Math.PI) / 180
  const x0 = cx + r * Math.cos(a0)
  const y0 = cy + r * Math.sin(a0)
  const x1 = cx + r * Math.cos(a1)
  const y1 = cy + r * Math.sin(a1)
  const large = Math.abs(a1Deg - a0Deg) > 180 ? 1 : 0
  const sweep = a1Deg > a0Deg ? 1 : 0
  return `M${r2(x0)} ${r2(y0)}A${r} ${r} 0 ${large} ${sweep} ${r2(x1)} ${r2(y1)}`
}

export function buildEmbodiedPlateSvg(uid: string): string {
  const out: string[] = []
  out.push(`<defs>
    <filter id="${uid}-paper" x="0%" y="0%" width="100%" height="100%">
      <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="2" seed="19" result="n"/>
      <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.42  0 0 0 0 0.36  0 0 0 0 0.25  0 0 0 0.04 0"/>
    </filter>
  </defs>`)

  // Plate ground + double hairline frame + paper grain
  out.push(`<rect x="0" y="0" width="720" height="640" fill="${PAPER}"/>`)
  out.push(`<rect class="emb-paper-noise" x="0" y="0" width="720" height="640" fill="transparent" filter="url(#${uid}-paper)"/>`)
  out.push(`<rect x="13" y="13" width="694" height="614" fill="none" stroke="${INK}" stroke-width="0.95"/>`)
  out.push(`<rect x="17" y="17" width="686" height="606" fill="none" stroke="${INK}" stroke-width="0.4" opacity="0.75"/>`)

  // Top catalog band
  out.push(`<text x="34" y="42" font-family="${MONO}" font-size="9.5" letter-spacing="1.8" fill="${SOFT}">CODEX MOTUS · TABULA PRIMARIA</text>`)
  out.push(`<text x="686" y="42" text-anchor="end" font-family="${MONO}" font-size="9" letter-spacing="1.2" fill="${MUTED}">FIG. 1 – 4 · SCHEMA CUM MENSURIS</text>`)
  out.push(`<path d="${sline(34, 50, 686, 50, 101, 0.25, 4)}" stroke="${INK}" stroke-width="0.6" fill="none"/>`)

  // ---- Kinematic reach envelope (dashed arc around shoulder J2) ----
  const J1: Pt = [146, 486]
  const J2: Pt = [146, 414]
  const J3: Pt = [234, 276]
  const J5: Pt = [318, 314]
  out.push(`<path d="${arcPath(J2[0], J2[1], 238, -72, 28)}" fill="none" stroke="${SEPIA}" stroke-width="0.8" stroke-dasharray="4 4" opacity="0.65"/>`)
  out.push(`<text x="80" y="192" font-family="${LA}" font-style="italic" font-size="12" fill="${SEPIA}" transform="rotate(-66 80 192)">portata</text>`)
  // Vertical rotation axis J1 (chain line)
  out.push(`<path d="M146 462V526" stroke="${SOFT}" stroke-width="0.7" stroke-dasharray="10 3 2 3"/>`)

  // ---- Workbench table (sectioned plank) ----
  out.push(`<rect x="38" y="498" width="424" height="20" fill="${HI}" stroke="${INK}" stroke-width="1.1"/>`)
  out.push(`<path d="${sline(38, 504, 462, 504, 33, 0.25, 5)}" stroke="${SOFT}" stroke-width="0.45" fill="none"/>`)
  // End-grain hatch on table right end + front apron hatch band
  out.push(hatchTags(hatch(38, 505, 424, 13, -35, 7, 44, 0.45, 0.35)))
  out.push(`<path d="M38 518H462" stroke="${INK}" stroke-width="0.6"/>`)
  out.push(`<path d="M62 518V548M438 518V548" stroke="${SOFT}" stroke-width="0.7" stroke-dasharray="3 3" opacity="0.6"/>`)
  // Stipple shadow under robot base and basket on table top
  out.push(`<path d="${stipplePath(146, 496, 48, 90, 71, 0.35, 0.7)}" fill="${SOFT}" opacity="0.35"/>`)

  // ---- Base flange + pedestal (link 1) ----
  const baseCap = capsuleLink([J1[0], J1[1] - 34], J1, 21, 26)
  out.push(`<defs><clipPath id="${uid}-cap0"><path d="${baseCap.d}"/></clipPath></defs>`)
  out.push(`<path d="${baseCap.d}" fill="${HI}" stroke="${INK}" stroke-width="1.2"/>`)
  out.push(`<g clip-path="url(#${uid}-cap0)">${hatchTags(hatch(164, 430, 18, 64, 62, 4.2, 51))}</g>`)
  out.push(`<rect x="106" y="486" width="80" height="12" fill="${SIDE}" stroke="${INK}" stroke-width="1.1"/>`)
  for (const bx of [113, 129, 163, 179]) {
    out.push(`<circle cx="${bx}" cy="492" r="2.4" fill="${PAPER}" stroke="${INK}" stroke-width="0.85"/>`)
  }

  // ---- Upper arm (J2 -> J3) ----
  const link2 = capsuleLink(J2, J3, 21, 17)
  out.push(`<defs><clipPath id="${uid}-cap2"><path d="${link2.d}"/></clipPath></defs>`)
  out.push(`<path d="${link2.d}" fill="${HI}" stroke="${INK}" stroke-width="1.3"/>`)
  out.push(`<g clip-path="url(#${uid}-cap2)">${hatchTags(hatch(162, 274, 96, 150, 58, 4.6, 63))}</g>`)
  out.push(`<path d="${link2.innerD}" fill="${HI}" stroke="${SOFT}" stroke-width="0.55" opacity="0.95"/>`)
  // Weight relief bores along link2 axis
  for (const t of [0.3, 0.5, 0.7]) {
    const bx = J2[0] + (J3[0] - J2[0]) * t
    const by = J2[1] + (J3[1] - J2[1]) * t
    out.push(`<circle cx="${r2(bx)}" cy="${r2(by)}" r="3.2" fill="${PAPER}" stroke="${SOFT}" stroke-width="0.7"/>`)
  }

  // ---- Forearm (J3 -> J5) ----
  const link3 = capsuleLink(J3, J5, 16, 12)
  out.push(`<defs><clipPath id="${uid}-cap3"><path d="${link3.d}"/></clipPath></defs>`)
  out.push(`<path d="${link3.d}" fill="${HI}" stroke="${INK}" stroke-width="1.3"/>`)
  out.push(`<g clip-path="url(#${uid}-cap3)">${hatchTags(hatch(228, 274, 96, 48, 56, 4.4, 74))}</g>`)
  out.push(`<path d="${sline(250, 276, 310, 309, 75, 0.3, 3)}" stroke="${SOFT}" stroke-width="0.5" fill="none"/>`)

  // ---- Joint hubs (drawn over links for clean mechanical assembly) ----
  const jointHub = (c: Pt, r: number, seed: number) => {
    out.push(`<circle cx="${c[0]}" cy="${c[1]}" r="${r}" fill="${PAPER}" stroke="${INK}" stroke-width="1.3"/>`)
    out.push(`<circle cx="${c[0]}" cy="${c[1]}" r="${r2(r * 0.62)}" fill="${DEEP}" stroke="${SOFT}" stroke-width="0.8"/>`)
    out.push(`<path d="M${c[0] - r - 4} ${c[1]}H${c[0] + r + 4}M${c[0]} ${c[1] - r - 4}V${c[1] + r + 4}" stroke="${SOFT}" stroke-width="0.45"/>`)
    out.push(`<circle cx="${c[0]}" cy="${c[1]}" r="2" fill="${INK}"/>`)
    void seed
  }
  jointHub(J2, 15, 1)
  jointHub(J3, 12.5, 2)
  jointHub(J5, 10, 3)

  // Joint angle arcs + labels
  out.push(`<path d="${arcPath(J2[0], J2[1], 28, -90, -62)}" fill="none" stroke="${INK}" stroke-width="0.7"/>`)
  out.push(`<text x="${J2[0] - 22}" y="${J2[1] - 34}" font-family="${LA}" font-style="italic" font-size="14" fill="${INK}">θ₂</text>`)
  out.push(`<path d="${arcPath(J3[0], J3[1], 25, 0, 22)}" fill="none" stroke="${INK}" stroke-width="0.7"/>`)
  out.push(`<text x="${J3[0] + 24}" y="${J3[1] + 20}" font-family="${LA}" font-style="italic" font-size="14" fill="${INK}">θ₃</text>`)
  out.push(`<text x="${J1[0] - 10}" y="${J1[1] + 24}" text-anchor="middle" font-family="${MONO}" font-size="8.5" fill="${SOFT}">J₁</text>`)

  // ---- Wrist link + parallel gripper + held soup tin ----
  // Wrist axis points from J5 (318,314) toward palm (352,342), then fingers downward
  const P: Pt = [352, 342]
  const wlink = capsuleLink(J5, P, 9, 7)
  out.push(`<path d="${wlink.d}" fill="${HI}" stroke="${INK}" stroke-width="1.1"/>`)
  // Gripper body bar (horizontal at y=342..350, x=326..380)
  out.push(`<rect x="327" y="342" width="50" height="10" rx="2" fill="${SIDE}" stroke="${INK}" stroke-width="1.15"/>`)
  // Left & right parallel fingers straddling tin can centered at x=352
  out.push(`<path d="M331 352H337V386H331ZM367 352H373V386H367Z" fill="${HI}" stroke="${INK}" stroke-width="1.1"/>`)
  // Fingertip pads gripping tin
  out.push(`<rect x="336" y="372" width="3" height="14" fill="${INK}"/><rect x="365" y="372" width="3" height="14" fill="${INK}"/>`)

  // Tin can body (x=338..366, y=366..410) with lid ellipse and label band
  out.push(`<rect x="338" y="366" width="28" height="44" fill="${HI}" stroke="${INK}" stroke-width="1.15"/>`)
  out.push(`<ellipse cx="352" cy="366" rx="14" ry="4" fill="${DEEP}" stroke="${INK}" stroke-width="1"/>`)
  out.push(`<ellipse cx="352" cy="410" rx="14" ry="3.6" fill="none" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(`<rect x="338.6" y="377" width="26.8" height="18" fill="${PAPER}" stroke="${SOFT}" stroke-width="0.5"/>`)
  out.push(`<path d="M342 383H360M344 387.5H358M346 391.5H356" stroke="${SOFT}" stroke-width="0.65"/>`)
  out.push(hatchTags(hatch(357, 366, 9, 44, 70, 3, 88, 0.45, 0.5)))

  // ---- Target basket on table (x=392..456 rim y=440, base y=498) ----
  const basketD = 'M392 442L400 496L450 496L458 442Z'
  out.push(`<defs><clipPath id="${uid}-basket"><path d="${basketD}"/></clipPath></defs>`)
  out.push(`<path d="${basketD}" fill="${SIDE}" stroke="${INK}" stroke-width="1.2"/>`)
  out.push(`<g clip-path="url(#${uid}-basket)">
    <path d="${hatch(388, 436, 76, 64, 42, 5.2, 91)[0].d}" stroke="${INK}" stroke-width="0.55" opacity="0.65" fill="none"/>
    <path d="${hatch(388, 436, 76, 64, -42, 5.2, 93)[0].d}" stroke="${INK}" stroke-width="0.5" opacity="0.5" fill="none"/>
    <path d="M392 454H458M394 466H456M396 478H454" stroke="${INK}" stroke-width="0.65" opacity="0.75"/>
  </g>`)
  out.push(`<ellipse cx="425" cy="442" rx="33" ry="7" fill="${PAPER}" stroke="${INK}" stroke-width="1.25"/>`)
  out.push(`<ellipse cx="425" cy="443" rx="27" ry="4.4" fill="${DEEP}" opacity="0.65"/>`)

  // Cinnabar intended placement arc: from tin bottom (352,412) into basket mouth (418,438)
  out.push(`<path d="M352 413C352 444 386 430 412 436" fill="none" stroke="${RED}" stroke-width="1.15" stroke-dasharray="4 3"/>`)
  out.push(`<path d="M408 431L414 436.5L406.5 438" fill="none" stroke="${RED}" stroke-width="1.15" stroke-linecap="round"/>`)

  // Rubricated note near gripper (Ma Shan Zheng, -4 deg)
  out.push(`<text x="262" y="444" font-family="${RUBRIC}" font-size="17" fill="${RED}" transform="rotate(-4 262 444)">看准再落手</text>`)
  out.push(`<path d="M302 438Q322 424 336 402" fill="none" stroke="${RED}" stroke-width="0.65" opacity="0.8"/>`)

  // ---- Callout letters a–h with exact leader endpoints on parts ----
  const callout = (letter: string, lx: number, ly: number, tx: number, ty: number) => {
    out.push(`<path d="${sline(lx, ly + 4, tx, ty, letter.charCodeAt(0) * 13, 0.2, 2)}" stroke="${INK}" stroke-width="0.6" fill="none"/>`)
    out.push(`<circle cx="${tx}" cy="${ty}" r="1.7" fill="${INK}"/>`)
    out.push(`<text x="${lx}" y="${ly}" text-anchor="middle" font-family="${LA}" font-style="italic" font-size="16" fill="${INK}">${letter}</text>`)
  }
  callout('a', 66, 472, 108, 488)
  callout('b', 116, 306, 176, 346)
  callout('c', 268, 232, 272, 284)
  callout('d', 402, 330, 375, 346)
  callout('e', 300, 392, 338, 388)
  callout('f', 476, 464, 457, 464)

  // =====================================================================
  // FIG. 2 — Action-chunk punched matrix (12 x 7) + replan loop
  // =====================================================================
  out.push(`<text x="488" y="76" font-family="${MONO}" font-size="8.5" letter-spacing="1.2" fill="${SOFT}">FIG. 2 · TAENIA ACTIONUM</text>`)
  out.push(`<text x="488" y="93" font-family="${LA}" font-style="italic" font-size="13" fill="${INK}">H = 12 × d = 7</text>`)
  const gx = 500
  const gy = 104
  const cw = 17.5
  const ch = 8.4
  const rgen = rng(1207)
  // Column labels d1..d7
  for (let j = 0; j < 7; j++) {
    out.push(`<text x="${gx + j * cw + 6}" y="${gy - 5}" text-anchor="middle" font-family="${LA}" font-style="italic" font-size="9" fill="${SOFT}">d${j + 1}</text>`)
  }
  // Grid cells with pen bars encoding magnitude (schema)
  for (let i = 0; i < 12; i++) {
    for (let j = 0; j < 7; j++) {
      const x = gx + j * cw
      const y = gy + i * ch
      out.push(`<rect x="${x}" y="${y}" width="${cw - 1.4}" height="${ch - 1.2}" fill="${HI}" stroke="${MUTED}" stroke-width="0.4"/>`)
      const mag = j === 6 ? (i < 6 ? 0.85 : 0.15) : 0.25 + rgen() * 0.7
      const bh = Math.max(1.2, (ch - 3) * mag)
      out.push(`<rect x="${r2(x + 2)}" y="${r2(y + (ch - 1.2 - bh) / 2)}" width="${r2(cw - 5.5)}" height="${r2(bh)}" fill="${j === 6 ? RED : INK}" opacity="${j === 6 ? 0.85 : 0.72}"/>`)
    }
    out.push(`<text x="${gx - 5}" y="${gy + i * ch + 6.2}" text-anchor="end" font-family="${MONO}" font-size="6.5" fill="${MUTED}">${i + 1}</text>`)
  }
  // Bracket H=12 on right
  const bx0 = gx + 7 * cw + 6
  out.push(`<path d="M${bx0} ${gy}h5V${gy + 12 * ch}h-5" fill="none" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(`<text x="${bx0 + 10}" y="${gy + 26}" font-family="${MONO}" font-size="8" fill="${INK}">12 步开环</text>`)
  out.push(`<text x="${bx0 + 10}" y="${gy + 39}" font-family="${LA}" font-style="italic" font-size="11" fill="${SOFT}">0.60 s</text>`)
  out.push(`<text x="${bx0 + 10}" y="${gy + 51}" font-family="${MONO}" font-size="7" fill="${MUTED}">@20 Hz</text>`)
  // Replan loop on left of matrix
  out.push(`<path d="M${gx - 12} ${gy + 12 * ch - 4}C${gx - 30} ${gy + 96} ${gx - 30} ${gy + 10} ${gx - 13} ${gy + 2}" fill="none" stroke="${RED}" stroke-width="0.85"/>`)
  out.push(`<path d="M${gx - 16} ${gy - 1}L${gx - 12} ${gy + 2.5}L${gx - 11} ${gy - 3}" fill="none" stroke="${RED}" stroke-width="0.85"/>`)
  // Letter g leader to tape
  out.push(`<text x="668" y="94" text-anchor="middle" font-family="${LA}" font-style="italic" font-size="16" fill="${INK}">g</text>`)
  out.push(`<path d="M662 91L623 106" stroke="${INK}" stroke-width="0.6"/><circle cx="623" cy="106" r="1.6" fill="${INK}"/>`)
  out.push(`<text x="590" y="222" font-family="${RUBRIC}" font-size="15" fill="${RED}" transform="rotate(-4 590 222)">十二步一思量</text>`)

  // =====================================================================
  // FIG. 3 — Inference chain with text cache bypass + CUDA Graph loop
  // =====================================================================
  out.push(`<text x="488" y="242" font-family="${MONO}" font-size="8.5" letter-spacing="1.2" fill="${SOFT}">FIG. 3 · VIA ET GRAPHUM</text>`)
  // Input token capsule
  out.push(`<rect x="488" y="252" width="182" height="22" fill="${HI}" stroke="${INK}" stroke-width="0.9"/>`)
  out.push(`<text x="495" y="267" font-family="${MONO}" font-size="8" fill="${INK}">IMAGO ×2</text>`)
  out.push(`<path d="M556 256V270" stroke="${MUTED}" stroke-width="0.5"/>`)
  out.push(`<text x="564" y="267" font-family="${MONO}" font-size="8" fill="${INK}">VERBA · INSTRUCTIO</text>`)
  out.push(`<path d="M560 274V285" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(`<path d="M557 282L560 286L563 282" fill="none" stroke="${INK}" stroke-width="0.8"/>`)

  // DINOv3 / BERT stage with cache vault beside it
  out.push(`<rect x="488" y="287" width="108" height="28" fill="${DEEP}" stroke="${INK}" stroke-width="1"/>`)
  out.push(`<text x="542" y="305" text-anchor="middle" font-family="${MONO}" font-size="8.5" fill="${INK}">DINOv3 + BERT</text>`)
  // Cache drum (cylinder) at x=624
  out.push(`<rect x="618" y="286" width="50" height="28" fill="${HI}" stroke="${INK}" stroke-width="1"/>`)
  out.push(`<ellipse cx="643" cy="286" rx="25" ry="5" fill="${SIDE}" stroke="${INK}" stroke-width="0.9"/>`)
  out.push(`<ellipse cx="643" cy="314" rx="25" ry="4.5" fill="none" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(`<circle cx="643" cy="300" r="4.5" fill="none" stroke="${RED}" stroke-width="1.2"/>`)
  out.push(`<text x="643" y="325" text-anchor="middle" font-family="${MONO}" font-size="7.5" fill="${RED}">text cache · semel</text>`)
  // Dashed cache feed arrow into box
  out.push(`<path d="M618 301H598" stroke="${RED}" stroke-width="0.8" stroke-dasharray="2.5 2"/>`)
  out.push(`<path d="M601 298.5L597.5 301L601 303.5" fill="none" stroke="${RED}" stroke-width="0.8"/>`)

  // Arrow down into CUDA Graph capsule
  out.push(`<path d="M542 315V327" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(`<path d="M539 324L542 328L545 324" fill="none" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(`<rect x="488" y="329" width="182" height="36" rx="18" fill="${PAPER}" stroke="${INK}" stroke-width="1.2"/>`)
  out.push(`<rect x="492" y="333" width="174" height="28" rx="14" fill="none" stroke="${INK}" stroke-width="0.45"/>`)
  // Gear emblem inside capsule left
  out.push(`<path d="${gearD(511, 347, 8, 6.5, 10, 0.2)}" fill="${DEEP}" stroke="${INK}" stroke-width="0.8"/>`)
  out.push(`<circle cx="511" cy="347" r="2.4" fill="${PAPER}" stroke="${INK}" stroke-width="0.7"/>`)
  out.push(`<text x="526" y="344" font-family="${MONO}" font-size="8.5" fill="${INK}">CUDA GRAPH</text>`)
  out.push(`<text x="526" y="357" font-family="${LA}" font-style="italic" font-size="11" fill="${RED}">replay() · 4.335 ms</text>`)

  // =====================================================================
  // FIG. 4 — Honest linear latency scale bar (same scale!)
  // =====================================================================
  out.push(`<path d="${sline(34, 550, 462, 550, 202, 0.2, 4)}" stroke="${INK}" stroke-width="0.45" fill="none"/>`)
  out.push(`<text x="34" y="542" font-family="${MONO}" font-size="8.5" letter-spacing="1.2" fill="${SOFT}">FIG. 4 · MENSA LATENTIAE</text>`)
  const sx = 124
  const k = 9.2
  out.push(`<text x="34" y="565" font-family="${MONO}" font-size="7.6" fill="${MUTED}">官方脚本</text>`)
  out.push(`<rect x="${sx}" y="556" width="${r2(25.017 * k)}" height="9" fill="${SIDE}" stroke="${INK}" stroke-width="0.6"/>`)
  out.push(`<text x="${r2(sx + 25.017 * k + 6)}" y="564.5" font-family="${LA}" font-style="italic" font-size="11.5" fill="${SOFT}">25.02 ms</text>`)

  out.push(`<text x="34" y="584" font-family="${MONO}" font-size="7.6" fill="${SOFT}">A · EAGER</text>`)
  out.push(`<rect x="${sx}" y="575" width="${r2(22.493 * k)}" height="9" fill="#e6dfd0" stroke="${INK}" stroke-width="0.7"/>`)
  out.push(`<path d="${hatch(sx, 575, 22.493 * k, 9, -35, 4, 301)[0].d}" stroke="${INK}" stroke-width="0.45" opacity="0.5"/>`)
  out.push(`<text x="${r2(sx + 22.493 * k + 6)}" y="583.5" font-family="${LA}" font-style="italic" font-size="11.5" fill="${INK}">22.49 ms</text>`)

  out.push(`<text x="34" y="603" font-family="${MONO}" font-size="7.6" fill="${RED}">C · GRAPH</text>`)
  out.push(`<rect x="${sx}" y="594" width="${r2(4.335 * k)}" height="9" fill="${RED}"/>`)
  out.push(`<text x="${r2(sx + 4.335 * k + 6)}" y="602.5" font-family="${LA}" font-style="italic" font-size="11.5" fill="${RED}">4.34 ms</text>`)

  // Cartouche bottom-right
  out.push(`<text x="686" y="578" text-anchor="end" font-family="${MONO}" font-size="8" letter-spacing="1.4" fill="${MUTED}">EADEM SCALA · BF16 · H=12</text>`)
  out.push(`<text x="686" y="596" text-anchor="end" font-family="${LA}" font-style="italic" font-size="13" fill="${SOFT}">de manu et cogitatione</text>`)

  // Square cinnabar seal (solid white-character seal)
  out.push(`<g transform="translate(474 486)">
    <rect x="0" y="0" width="26" height="26" fill="${RED}" rx="1.5"/>
    <rect x="2.2" y="2.2" width="21.6" height="21.6" fill="none" stroke="${PAPER}" stroke-width="0.6" opacity="0.85" rx="0.8"/>
    <text x="13" y="17.6" text-anchor="middle" font-family="${RUBRIC}" font-size="13" fill="${PAPER}">具身</text>
  </g>`)

  // Legenda strip under plate bottom-left (inside frame bottom margin y=614..620? frame inner ends 623)
  void CN
  return out.join('')
}
