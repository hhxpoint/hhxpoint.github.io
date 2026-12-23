import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { sline, hatch, scircle, gearD, rng } from '../src/lib/sketch.ts'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const outDir = path.join(root, 'docs', 'readme')
fs.mkdirSync(outDir, { recursive: true })

const PAPER = '#f5efe1'
const PAPER_DEEP = '#efe7d4'
const INK = '#2a241b'
const SOFT = '#5a4f40'
const SEPIA = '#6e6250'
const RED = '#b73519'

const CN = `'Noto Serif SC','Source Han Serif SC','Songti SC','SimSun',serif`
const LA = `'Instrument Serif',Georgia,'Times New Roman',serif`
const MONO = `'JetBrains Mono',Consolas,'Courier New',monospace`
const BRUSH = `'Ma Shan Zheng','STKaiti','KaiTi',serif`

const f1 = (n) => Math.round(n * 10) / 10
const rad = (deg) => (deg * Math.PI) / 180
const polar = (cx, cy, r, a) => [cx + Math.cos(a) * r, cy + Math.sin(a) * r]
const poly = (pts) => pts.map((p) => `${f1(p[0])},${f1(p[1])}`).join(' ')
const pathsOf = (groups) =>
  groups.map((h) => `<path d="${h.d}" stroke="${INK}" stroke-width="${h.w}" opacity="${h.o}" fill="none"/>`).join('')

function rectLines(x, y, w, h, seed) {
  return (
    sline(x, y, x + w, y, seed, 0.35, 16) +
    sline(x + w, y, x + w, y + h, seed + 1, 0.35, 6) +
    sline(x + w, y + h, x, y + h, seed + 2, 0.35, 16) +
    sline(x, y + h, x, y, seed + 3, 0.35, 6)
  )
}

function buildMeshingPair() {
  const m = 4.2
  const NA = 24
  const NB = 12
  const RP_A = (m * NA) / 2
  const RO_A = RP_A + 0.8 * m
  const RR_A = RP_A - 0.95 * m
  const RP_B = (m * NB) / 2
  const RO_B = RP_B + 0.8 * m
  const RR_B = RP_B - 0.95 * m

  const AX = 946
  const AY = 232
  const lineAngle = rad(-50)
  const BX = AX + (RP_A + RP_B) * Math.cos(lineAngle)
  const BY = AY + (RP_A + RP_B) * Math.sin(lineAngle)

  const phaseA = lineAngle
  const phaseB = lineAngle + Math.PI - (Math.PI * 2) / NB / 2

  const dA = gearD(AX, AY, RO_A, RR_A, NA, phaseA)
  const dB = gearD(BX, BY, RO_B, RR_B, NB, phaseB)
  const rInA = RR_A - 8.5
  const rInB = RR_B - 6.5

  const spokes = (cx, cy, r0, r1, count, phase, w) =>
    Array.from({ length: count }, (_, i) => {
      const a = phase + (i * Math.PI * 2) / count
      const p0 = polar(cx, cy, r0, a)
      const p1 = polar(cx, cy, r1, a)
      const dx = p1[0] - p0[0]
      const dy = p1[1] - p0[1]
      const len = Math.hypot(dx, dy)
      const nx = (-dy / len) * w
      const ny = (dx / len) * w
      return `M${f1(p0[0] + nx)} ${f1(p0[1] + ny)}L${f1(p1[0] + nx * 0.75)} ${f1(p1[1] + ny * 0.75)}L${f1(p1[0] - nx * 0.75)} ${f1(p1[1] - ny * 0.75)}L${f1(p0[0] - nx)} ${f1(p0[1] - ny)}Z`
    }).join('')

  const gearGroup = (id, cx, cy, d, rIn, rHub, spokeCount, spokePhase, spokeW, hatchSeed) => `
    <defs><clipPath id="${id}"><path d="${d}"/></clipPath></defs>
    <path d="${d}" fill="${PAPER}"/>
    <g clip-path="url(#${id})">${pathsOf(hatch(cx - 90, cy - 90, 180, 180, 58, 2.5, hatchSeed, 0.44, 0.48))}</g>
    <circle cx="${cx}" cy="${cy}" r="${f1(rIn)}" fill="${PAPER}" stroke="${INK}" stroke-width="0.85"/>
    <path d="${spokes(cx, cy, rHub, rIn, spokeCount, spokePhase, spokeW)}" fill="${PAPER}" stroke="${INK}" stroke-width="0.75"/>
    <path d="${d}" fill="none" stroke="${INK}" stroke-width="1" stroke-linejoin="round"/>
    <circle cx="${cx}" cy="${cy}" r="${rHub}" fill="${PAPER}" stroke="${INK}" stroke-width="0.95"/>
    <rect x="${cx - 4.5}" y="${cy - 4.5}" width="9" height="9" fill="${PAPER_DEEP}" stroke="${INK}" stroke-width="0.85" transform="rotate(8 ${cx} ${cy})"/>
  `

  const a0 = polar(AX, AY, RO_A + 12, rad(112))
  const a1 = polar(AX, AY, RO_A + 12, rad(158))
  const b1 = polar(AX, AY, RO_A + 18, rad(164))
  const b2 = polar(AX, AY, RO_A + 7, rad(161))

  const aTarget = polar(AX, AY, RO_A + 0.5, rad(188))
  const bTarget = polar(BX, BY, RO_B + 0.5, rad(-38))

  return `
  <g>
    ${gearGroup('gh-ga', AX, AY, dA, rInA, 12, 5, phaseA + 0.2, 4.2, 3101)}
    ${gearGroup('gh-gb', BX, BY, dB, rInB, 8, 4, phaseB, 3.2, 3102)}

    <path d="M${f1(a0[0])} ${f1(a0[1])}A${f1(RO_A + 12)} ${f1(RO_A + 12)} 0 0 1 ${f1(a1[0])} ${f1(a1[1])}" stroke="${INK}" stroke-width="0.95" fill="none"/>
    <path d="${sline(a1[0], a1[1], b1[0], b1[1], 3110, 0.15, 1)}${sline(a1[0], a1[1], b2[0], b2[1], 3111, 0.15, 1)}" stroke="${INK}" stroke-width="0.95" fill="none" stroke-linecap="round"/>
    <text x="${f1(a1[0] - 24)}" y="${f1(a1[1] + 18)}" font-family="${LA}" font-style="italic" font-size="13" fill="${INK}">moto</text>

    <g font-family="${LA}" font-style="italic" font-size="14" fill="${INK}">
      <path d="${sline(aTarget[0], aTarget[1], 876, 244, 3112, 0.2, 2)}" stroke="${INK}" stroke-width="0.55" fill="none"/>
      <text x="868" y="249" text-anchor="middle">a</text>
      <path d="${sline(bTarget[0], bTarget[1], 1030, 130, 3113, 0.2, 2)}" stroke="${INK}" stroke-width="0.55" fill="none"/>
      <text x="1037" y="131" text-anchor="middle">b</text>
    </g>

    <text x="1058" y="310" font-family="${BRUSH}" font-size="14" fill="${RED}" transform="rotate(-4 1058 310)" text-anchor="end">每个齿都有用处</text>
  </g>`
}

function buildCompass() {
  const hx = 1186
  const hy = 154
  const footL = [1132, 346]
  const footR = [1240, 346]
  const legPoly = (foot) => {
    const dx = foot[0] - hx
    const dy = foot[1] - hy
    const len = Math.hypot(dx, dy)
    const nx = (-dy / len) * 4.2
    const ny = (dx / len) * 4.2
    const tip = [hx + (dx / len) * (len - 12), hy + (dy / len) * (len - 12)]
    return `${poly([[hx + nx * 0.7, hy + ny * 0.7], [tip[0] + nx * 0.55, tip[1] + ny * 0.55], [foot[0], foot[1]], [tip[0] - nx * 0.55, tip[1] - ny * 0.55], [hx - nx * 0.7, hy - ny * 0.7]])}`
  }

  const arcR = 74
  const aL = Math.atan2(footL[1] - hy, footL[0] - hx)
  const aR = Math.atan2(footR[1] - hy, footR[0] - hx)
  const pL = polar(hx, hy, arcR, aL)
  const pR = polar(hx, hy, arcR, aR)
  const mid = polar(hx, hy, arcR, (aL + aR) / 2)

  const ruleX0 = 1102
  const ruleY0 = 352
  const ruleW = 188
  const ruleH = 21
  const step = 4.6
  const ticks = []
  for (let i = 0; i <= 40; i++) {
    const x = f1(ruleX0 + 4 + i * step)
    const len = i % 10 === 0 ? 11 : i % 5 === 0 ? 8 : 5
    ticks.push(`M${x} ${ruleY0}V${ruleY0 + len}`)
  }

  return `
  <g>
    <rect x="${hx - 3.5}" y="${hy - 16}" width="7" height="10" fill="${PAPER}" stroke="${INK}" stroke-width="0.8"/>
    <polygon points="${legPoly(footL)}" fill="${PAPER}" stroke="${INK}" stroke-width="0.95" stroke-linejoin="round"/>
    <polygon points="${legPoly(footR)}" fill="${PAPER}" stroke="${INK}" stroke-width="0.95" stroke-linejoin="round"/>
    <path d="M${hx} ${hy + 18}L${footL[0] + 2} ${footL[1] - 18}M${hx} ${hy + 18}L${footR[0] - 2} ${footR[1] - 18}" stroke="${SOFT}" stroke-width="0.4" opacity="0.6" fill="none"/>

    <path d="M${f1(pL[0])} ${f1(pL[1])}A${arcR} ${arcR} 0 0 1 ${f1(pR[0])} ${f1(pR[1])}" stroke="${INK}" stroke-width="0.65" fill="none"/>
    <rect x="${f1(mid[0] - 5)}" y="${f1(mid[1] - 3.5)}" width="10" height="7" fill="${PAPER_DEEP}" stroke="${INK}" stroke-width="0.8"/>
    <path d="M${f1(mid[0] - 3)} ${f1(mid[1] - 3)}V${f1(mid[1] + 3)}M${f1(mid[0])} ${f1(mid[1] - 3)}V${f1(mid[1] + 3)}M${f1(mid[0] + 3)} ${f1(mid[1] - 3)}V${f1(mid[1] + 3)}" stroke="${INK}" stroke-width="0.45"/>

    <path d="M${footL[0]} ${footL[1] - 4}V${ruleY0}M${footR[0]} ${footR[1] - 4}V${ruleY0}" stroke="${INK}" stroke-width="1.1"/>

    <rect x="${ruleX0}" y="${ruleY0}" width="${ruleW}" height="${ruleH}" fill="${PAPER_DEEP}" stroke="${INK}" stroke-width="0.9"/>
    <path d="${ticks.join('')}" stroke="${INK}" stroke-width="0.6"/>
    <g font-family="${MONO}" font-size="8" fill="${SOFT}" text-anchor="middle">
      <text x="${ruleX0 + 4}" y="${ruleY0 + 18}">0</text>
      <text x="${f1(ruleX0 + 4 + 10 * step)}" y="${ruleY0 + 18}">1</text>
      <text x="${f1(ruleX0 + 4 + 20 * step)}" y="${ruleY0 + 18}">2</text>
      <text x="${f1(ruleX0 + 4 + 30 * step)}" y="${ruleY0 + 18}">3</text>
      <text x="${f1(ruleX0 + 4 + 40 * step)}" y="${ruleY0 + 18}">4</text>
    </g>
    <path d="${sline(1094, 376, 1298, 376, 3201, 0.2, 4)}" stroke="${INK}" stroke-width="0.75" fill="none"/>
    <path d="${sline(1102, 384, 1290, 384, 3202, 0.15, 4)}" stroke="${SOFT}" stroke-width="0.45" opacity="0.5" fill="none"/>

    <circle cx="${hx}" cy="${hy - 19}" r="5.5" fill="none" stroke="${INK}" stroke-width="0.85"/>
    <path d="${scircle(hx, hy, 9.5, 9.5, 3205)}" fill="${PAPER}" stroke="${INK}" stroke-width="1"/>
    <circle cx="${hx}" cy="${hy}" r="3.4" fill="${PAPER_DEEP}" stroke="${INK}" stroke-width="0.85"/>

    <g transform="translate(1268 232) rotate(-4)">
      <text x="0" y="-25" text-anchor="middle" font-family="${LA}" font-style="italic" font-size="12" fill="${RED}">verificato</text>
      <circle cx="0" cy="0" r="17" fill="none" stroke="${RED}" stroke-width="1.05"/>
      <circle cx="0" cy="0" r="13.5" fill="none" stroke="${RED}" stroke-width="0.45"/>
      <path d="M-6.5 0.5L-1.5 5.5L7 -5" fill="none" stroke="${RED}" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>
    </g>
  </g>`
}

function buildXiantu() {
  const S = 122
  const x0 = 1370
  const y0 = 124
  const a = 73.2
  const b = 97.6
  const V = [
    [x0, y0 + S],
    [x0 + S, y0 + S],
    [x0 + S, y0],
    [x0, y0]
  ]
  const Q = V.map((A, i) => {
    const B = V[(i + 1) % 4]
    const ux = (B[0] - A[0]) / S
    const uy = (B[1] - A[1]) / S
    const nx = uy
    const ny = -ux
    const t = (b * b) / S
    const h = (a * b) / S
    return [A[0] + ux * t + nx * h, A[1] + uy * t + ny * h]
  })
  const tris = V.map((A, i) => [A, V[(i + 1) % 4], Q[i]])
  const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]
  const labA = mid(V[2], Q[1])
  const labB = mid(V[1], Q[1])

  return `
  <defs>
    ${tris.map((t, i) => `<clipPath id="gh-tri${i}"><polygon points="${poly(t)}"/></clipPath>`).join('')}
    <clipPath id="gh-csq"><polygon points="${poly(Q)}"/></clipPath>
  </defs>
  <rect x="${x0}" y="${y0}" width="${S}" height="${S}" fill="${PAPER}"/>
  ${tris
    .map(
      (t, i) => `
    <polygon points="${poly(t)}" fill="${RED}" fill-opacity="0.06"/>
    <g clip-path="url(#gh-tri${i})">${pathsOf(hatch(x0 - 6, y0 - 6, S + 12, S + 12, 58, 4.2, 3300 + i * 7, 0.42, 0.3))}</g>
    <polygon points="${poly(t)}" fill="none" stroke="${INK}" stroke-width="0.85" stroke-linejoin="round"/>
  `
    )
    .join('')}
  <polygon points="${poly(Q)}" fill="${PAPER_DEEP}" stroke="${INK}" stroke-width="0.9" stroke-linejoin="round"/>
  <g clip-path="url(#gh-csq)">${pathsOf(hatch(x0, y0, S, S, -38, 3.6, 3310, 0.42, 0.3))}</g>
  <rect x="${x0}" y="${y0}" width="${S}" height="${S}" fill="none" stroke="${INK}" stroke-width="1.05"/>

  <g font-family="${LA}" font-style="italic" font-size="13" fill="${INK}" text-anchor="middle">
    <text x="${f1(labA[0])}" y="${f1(labA[1] + 4.5)}" paint-order="stroke" stroke="${PAPER}" stroke-width="3">a</text>
    <text x="${f1(labB[0] + 2)}" y="${f1(labB[1] + 4.5)}" paint-order="stroke" stroke="${PAPER}" stroke-width="3">b</text>
    <text x="${x0 + S / 2}" y="${y0 + S + 18}">c</text>
  </g>
  <text x="${x0 + S / 2}" y="292" text-anchor="middle" font-family="${LA}" font-style="italic" font-size="17" fill="${INK}">a² + b² = c²</text>

  <g font-family="${LA}" font-style="italic" font-size="12.5" fill="${SOFT}">
    <g transform="translate(1514 318) scale(-1 1)"><text x="0" y="0" text-anchor="start">prima misura, poi taglia</text></g>
  </g>
  <text x="1352" y="346" font-family="${BRUSH}" font-size="15.5" fill="${RED}" transform="rotate(-4 1352 346)">量准再下刀</text>
  `
}

const grainRng = rng(20261223)
const grain = []
for (let i = 0; i < 900; i++) {
  const gx = f1(30 + grainRng() * 1540)
  const gy = f1(30 + grainRng() * 400)
  const gr = f1(0.35 + grainRng() * 0.55)
  const go = f1(0.04 + grainRng() * 0.08)
  grain.push(`<circle cx="${gx}" cy="${gy}" r="${gr}" fill="${INK}" opacity="${go}"/>`)
}

const ledgerCells = [
  ['Local-first', '本地优先 · 数据归己'],
  ['Reviewable', 'AI 可审阅 · 先看差异'],
  ['Verified', '完成度可复查 · 有凭据'],
  ['No trackers', '纯静态 · 零第三方追踪']
]
const ledgerX0 = 58
const ledgerW = 734
const cellW = ledgerW / 4
const ledgerY0 = 364
const ledgerY1 = 422

const captions = [
  ['FIG. 1', 'ruote dentate', '齿轮啮合 · 每个齿都有用处'],
  ['FIG. 2', 'compasso et mensura', '圆规与刻度尺 · 先校平再落笔'],
  ['FIG. 3', 'proportione', '勾股弦图 · 不添一字的证明']
]
const colCenters = [966, 1196, 1431]

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 460" width="1600" height="460" role="img" aria-labelledby="codex-title codex-desc">
  <title id="codex-title">CODEX DE OFFICINA · 黄瀚轩 hhxpoint 匠人作坊手账</title>
  <desc id="codex-desc">暖纸与铁胆墨纯代码图版：左侧手账题名「把复杂，做安静」与四条匠人准则账本，右侧三联纯手绘风钢笔画图版——啮合齿轮副、圆规与刻度尺、赵爽勾股弦图，配镜像批注与朱红印章。</desc>
  <defs>
    <radialGradient id="paperWarm" cx="48%" cy="44%" r="72%">
      <stop offset="0%" stop-color="#f7f2e7"/>
      <stop offset="75%" stop-color="${PAPER}"/>
      <stop offset="100%" stop-color="#ece4d2"/>
    </radialGradient>
  </defs>
  <rect width="1600" height="460" fill="url(#paperWarm)"/>
  ${grain.join('')}

  <path d="${rectLines(18, 18, 1564, 424, 10)}" fill="none" stroke="${INK}" stroke-width="1.25" opacity="0.88"/>
  <path d="${rectLines(26, 26, 1548, 408, 20)}" fill="none" stroke="${INK}" stroke-width="0.6" opacity="0.55"/>

  <rect x="52" y="48" width="7" height="7" fill="${RED}"/>
  <text x="68" y="56" font-family="${MONO}" font-size="10.5" font-weight="600" letter-spacing="2" fill="${INK}" opacity="0.86">CODEX DE OFFICINA · FOLIUM PRIMUM</text>
  <text x="446" y="57" font-family="${LA}" font-style="italic" font-size="15.5" fill="${SEPIA}">De motu, pondere et veritate — manu et ingenio</text>
  <text x="1548" y="56" text-anchor="end" font-family="${MONO}" font-size="10.5" letter-spacing="1.5" fill="${SEPIA}"><tspan fill="${RED}" font-family="${LA}" font-style="italic" font-size="15" letter-spacing="0.4">c. 1r</tspan><tspan dx="10">STUDIO H. H. XUAN · MMXXVI</tspan></text>
  <path d="${sline(48, 70, 1552, 70, 40, 0.25, 14)}" stroke="${INK}" stroke-width="0.8" fill="none" opacity="0.78"/>

  <text x="58" y="108" font-family="${MONO}" font-size="11" letter-spacing="2" fill="${SEPIA}">QUADERNI DI MESTIERE</text>
  <path d="${sline(248, 104, 274, 104, 41, 0.2, 2)}" stroke="${SEPIA}" stroke-width="0.7" opacity="0.7"/>
  <text x="288" y="108" font-family="${CN}" font-size="13" fill="${SOFT}">匠人作坊手账 · 第 I 卷</text>

  <text x="54" y="186" font-family="${CN}" font-weight="600" font-size="68" letter-spacing="3" fill="${INK}">把复杂，</text>
  <text x="54" y="270" font-family="${CN}" font-weight="600" font-size="68" letter-spacing="3" fill="${INK}">做<tspan fill="${RED}">安静</tspan>。</text>

  <text x="58" y="310"><tspan font-family="${LA}" font-style="italic" font-size="22" fill="${INK}">Saper vedere, misurare, provare</tspan><tspan dx="10" font-family="${CN}" font-size="15.5" fill="${SOFT}"> — 看懂，量准，验证。</tspan></text>

  <text x="58" y="344" font-family="${CN}" font-size="15" fill="${SOFT}"><tspan font-weight="600" fill="${INK}">黄瀚轩 · hhxpoint</tspan><tspan dx="14">本地优先的工具 · 可审阅的 AI · 能拿尺子复查的交付</tspan></text>

  <g transform="translate(748 322) rotate(3 14 14)">
    <rect x="0" y="0" width="28" height="28" fill="${RED}" rx="1.5"/>
    <rect x="2.6" y="2.6" width="22.8" height="22.8" fill="none" stroke="${PAPER}" stroke-width="0.7" opacity="0.85"/>
    <text x="14" y="20" text-anchor="middle" font-family="${LA}" font-style="italic" font-size="18" fill="${PAPER}">H</text>
  </g>

  <path d="${sline(ledgerX0, ledgerY0, ledgerX0 + ledgerW, ledgerY0, 50, 0.2, 10)}" stroke="${INK}" stroke-width="0.75" opacity="0.7"/>
  <path d="${sline(ledgerX0, ledgerY1, ledgerX0 + ledgerW, ledgerY1, 51, 0.2, 10)}" stroke="${INK}" stroke-width="0.75" opacity="0.7"/>
  ${[1, 2, 3].map((i) => `<path d="${sline(f1(ledgerX0 + i * cellW), ledgerY0 + 5, f1(ledgerX0 + i * cellW), ledgerY1 - 5, 52 + i, 0.2, 3)}" stroke="${INK}" stroke-width="0.5" opacity="0.28"/>`).join('')}
  ${ledgerCells
    .map(
      ([la, zh], i) => `
    <text x="${f1(ledgerX0 + i * cellW + (i === 0 ? 0 : 16))}" y="393" font-family="${LA}" font-style="italic" font-size="22" fill="${INK}">${la}</text>
    <text x="${f1(ledgerX0 + i * cellW + (i === 0 ? 0 : 16))}" y="415" font-family="${CN}" font-size="12.5" fill="${SOFT}">${zh}</text>
  `
    )
    .join('')}

  <path d="${sline(830, 88, 830, 422, 60, 0.35, 8)}" stroke="${INK}" stroke-width="0.6" opacity="0.4"/>
  <path d="${sline(1078, 88, 1078, 422, 61, 0.3, 8)}" stroke="${INK}" stroke-width="0.5" opacity="0.32"/>
  <path d="${sline(1314, 88, 1314, 422, 62, 0.3, 8)}" stroke="${INK}" stroke-width="0.5" opacity="0.32"/>

  <text x="966" y="105" text-anchor="middle" font-family="${LA}" font-style="italic" font-size="15.5" fill="${SEPIA}">moto et pondus</text>
  <text x="1196" y="105" text-anchor="middle" font-family="${LA}" font-style="italic" font-size="15.5" fill="${SEPIA}">mensura et compasso</text>
  <text x="1431" y="105" text-anchor="middle"><tspan font-family="${LA}" font-style="italic" font-size="15.5" fill="${SEPIA}">proportio</tspan><tspan dx="8" font-family="${CN}" font-size="11" fill="${SOFT}">弦图</tspan></text>

  ${buildMeshingPair()}
  ${buildCompass()}
  ${buildXiantu()}

  ${captions
    .map(
      ([fig, la, zh], i) => `
    <text x="${colCenters[i]}" y="400" text-anchor="middle"><tspan font-family="${MONO}" font-size="9.5" font-weight="600" letter-spacing="1.2" fill="${RED}">${fig}</tspan><tspan dx="9" font-family="${LA}" font-style="italic" font-size="14.5" fill="${INK}">${la}</tspan></text>
    <text x="${colCenters[i]}" y="420" text-anchor="middle" font-family="${CN}" font-size="11" fill="${SOFT}">${zh}</text>
  `
    )
    .join('')}
</svg>
`

const outFile = path.join(outDir, 'codex-hero.svg')
fs.writeFileSync(outFile, svg, 'utf8')
console.log(`wrote ${path.relative(root, outFile)} (${Buffer.byteLength(svg)} bytes)`)
