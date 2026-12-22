import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = process.cwd()
const data = JSON.parse(await fs.readFile(path.join(root, 'src/data/competitions.json'), 'utf8'))
const outDir = path.join(root, 'public', 'og', 'competitions')
await fs.mkdir(outDir, { recursive: true })

const FONT_SANS = 'Segoe UI, Microsoft YaHei, sans-serif'
const FONT_MONO = 'Consolas, monospace'

function escapeXml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function tokenize(text) {
  const tokens = []
  let ascii = ''
  for (const char of String(text)) {
    if (/[㐀-鿿]/.test(char)) {
      if (ascii) { tokens.push(ascii); ascii = '' }
      tokens.push(char)
    } else if (char === ' ') {
      if (ascii) { tokens.push(ascii); ascii = '' }
    } else {
      ascii += char
    }
  }
  if (ascii) tokens.push(ascii)
  return tokens
}

function tokenWidth(token, size) {
  return [...token].reduce((sum, ch) => sum + (/[㐀-鿿]/.test(ch) ? size : size * 0.54), 0)
}

function wrapText(text, maxWidth, maxLines) {
  for (const size of [58, 50, 44, 38]) {
    const lines = []
    let line = ''
    let width = 0
    let truncated = false
    for (const token of tokenize(text)) {
      const w = tokenWidth(token, size)
      if (width + w > maxWidth && line) {
        lines.push(line)
        line = ''
        width = 0
        if (lines.length === maxLines) { truncated = true; break }
      }
      line += token
      width += w
    }
    if (!truncated) {
      if (line) lines.push(line)
      if (lines.length <= maxLines) return { lines, size }
    }
  }
  const size = 38
  const lines = ['', '']
  let idx = 0
  for (const t of tokenize(text)) {
    if (idx < 2) {
      if (lines[idx].length * size + tokenWidth(t, size) > maxWidth) idx++
      if (idx < 2) lines[idx] += t
    }
  }
  return { lines: lines.filter(Boolean), size }
}

function bjDate(iso) {
  if (!iso) return '—'
  const d = new Date(Date.parse(iso) + 8 * 3600000)
  const y = d.getUTCFullYear()
  const m = String(d.getUTCMonth() + 1).padStart(2, '0')
  const day = String(d.getUTCDate()).padStart(2, '0')
  return `${y}.${m}.${day}`
}

const radarSvg = (cx, cy, r) => `
  <g stroke="#151512" stroke-opacity="0.14" fill="none" stroke-width="1">
    <circle cx="${cx}" cy="${cy}" r="${r}" />
    <circle cx="${cx}" cy="${cy}" r="${r * 0.72}" />
    <circle cx="${cx}" cy="${cy}" r="${r * 0.45}" />
    <circle cx="${cx}" cy="${cy}" r="${r * 0.2}" />
    <line x1="${cx - r - 16}" y1="${cy}" x2="${cx + r + 16}" y2="${cy}" />
    <line x1="${cx}" y1="${cy - r - 16}" x2="${cx}" y2="${cy + r + 16}" />
    <line x1="${cx - r * 0.7}" y1="${cy - r * 0.7}" x2="${cx + r * 0.7}" y2="${cy + r * 0.7}" stroke-dasharray="4 6" />
    <line x1="${cx + r * 0.7}" y1="${cy - r * 0.7}" x2="${cx - r * 0.7}" y2="${cy + r * 0.7}" stroke-dasharray="4 6" />
  </g>
  <path d="M ${cx} ${cy} L ${cx + r * 0.88} ${cy - r * 0.46} A ${r} ${r} 0 0 0 ${cx + r * 0.46} ${cy - r * 0.88} Z" fill="#DF4726" fill-opacity="0.12" />
  <line x1="${cx}" y1="${cy}" x2="${cx + r * 0.88}" y2="${cy - r * 0.46}" stroke="#DF4726" stroke-width="2" />`

function frame(inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#F3EFE7" />
  <defs>
    <pattern id="grid" width="30" height="30" patternUnits="userSpaceOnUse">
      <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#151512" stroke-opacity="0.035" stroke-width="1" />
    </pattern>
  </defs>
  <rect width="1200" height="630" fill="url(#grid)" />
  <rect x="24" y="24" width="1152" height="582" fill="none" stroke="#151512" stroke-opacity="0.35" stroke-width="1.5" />
  ${inner}
</svg>`
}

const active = data.items.filter((i) => i.status !== 'ended')
const overviewInner = `
  ${radarSvg(978, 290, 205)}
  <circle cx="1080" cy="230" r="6" fill="#DF4726" />
  <circle cx="920" cy="360" r="5" fill="#506049" />
  <circle cx="1032" cy="332" r="5" fill="#DF4726" />
  <circle cx="890" cy="206" r="4" fill="#151512" />
  <rect x="64" y="62" width="30" height="30" fill="#DF4726" />
  <text x="79" y="84" text-anchor="middle" font-family="${FONT_SANS}" font-weight="700" font-size="19" fill="#F3EFE7">赛</text>
  <text x="108" y="83" font-family="${FONT_SANS}" font-weight="600" font-size="18" fill="#151512">黄瀚轩 / HHXPOINT</text>
  <text x="1136" y="81" text-anchor="end" font-family="${FONT_MONO}" font-size="12" letter-spacing="2" fill="#898173">UPDATED ${bjDate(data.updatedAt)}</text>
  <line x1="64" y1="116" x2="1136" y2="116" stroke="#151512" stroke-opacity="0.2" />
  <text x="64" y="158" font-family="${FONT_MONO}" font-size="13" letter-spacing="2.4" fill="#DF4726">AI COMPETITION RADAR · 实时情报板</text>
  <text x="58" y="304" font-family="${FONT_SANS}" font-weight="800" font-size="112" letter-spacing="-3" fill="#151512">赛事雷达</text>
  <circle cx="522" cy="292" r="11" fill="#DF4726" />
  <text x="64" y="364" font-family="Georgia, serif" font-style="italic" font-size="34" fill="#514C42">Every deadline, on the radar.</text>
  <text x="64" y="434" font-family="${FONT_SANS}" font-size="21" fill="#514C42">聚合天池、魔搭、ML Contests、DrivenData 等平台的赛程、奖金与报名截止</text>
  <line x1="64" y1="486" x2="590" y2="486" stroke="#151512" stroke-width="1.5" />
  <text x="64" y="540" font-family="${FONT_MONO}" font-size="34" font-weight="700" fill="#DF4726">${active.length} ACTIVE</text>
  <text x="318" y="540" font-family="${FONT_MONO}" font-size="16" fill="#898173">ICS CALENDAR · RSS · DAILY SYNC</text>
  <text x="1136" y="582" text-anchor="end" font-family="${FONT_MONO}" font-size="11" letter-spacing="1.6" fill="#898173">HHXPOINT.GITHUB.IO/COMPETITIONS</text>
`

await sharp(Buffer.from(frame(overviewInner))).png().toFile(path.join(root, 'public', 'og', 'competitions.png'))

const validSlugs = new Set(data.items.map((i) => i.slug))
for (const f of await fs.readdir(outDir)) {
  if (f.endsWith('.png') && !validSlugs.has(f.slice(0, -4))) {
    await fs.unlink(path.join(outDir, f))
  }
}

let count = 0
for (const item of data.items) {
  const { lines, size } = wrapText(item.title, 820, 2)
  const startY = lines.length === 1 ? 268 : 224
  const titleSvg = lines
    .map((l, i) => `<text x="64" y="${startY + i * (size + 14)}" font-family="${FONT_SANS}" font-weight="800" font-size="${size}" letter-spacing="-1.5" fill="#151512">${escapeXml(l)}</text>`)
    .join('\n')
  const prize = (item.prizeText || '').slice(0, 34)
  const inner = `
    ${radarSvg(1000, 292, 176)}
    <circle cx="1072" cy="214" r="7" fill="#DF4726" />
    <rect x="64" y="56" width="28" height="28" fill="#DF4726" />
    <text x="78" y="77" text-anchor="middle" font-family="${FONT_SANS}" font-weight="700" font-size="17" fill="#F3EFE7">赛</text>
    <text x="104" y="77" font-family="${FONT_SANS}" font-weight="600" font-size="16" fill="#151512">AI 赛事雷达 · 赛事档案</text>
    <text x="1136" y="76" text-anchor="end" font-family="${FONT_MONO}" font-size="12" letter-spacing="1.5" fill="#898173">${escapeXml(item.platform.toUpperCase().slice(0, 28))}</text>
    <line x1="64" y1="104" x2="1136" y2="104" stroke="#151512" stroke-opacity="0.2" />
    <text x="64" y="148" font-family="${FONT_MONO}" font-size="12.5" letter-spacing="2" fill="#DF4726">${escapeXml(`${item.kind === 'hackathon' ? 'HACKATHON' : 'COMPETITION'} · ${item.organizer ? String(item.organizer).slice(0, 30) : item.platform}`)}</text>
    ${titleSvg}
    <rect x="64" y="410" width="824" height="112" fill="#FAF7F0" stroke="#151512" stroke-opacity="0.22" />
    <text x="86" y="444" font-family="${FONT_MONO}" font-size="11" letter-spacing="1.4" fill="#898173">PRIZE / 奖金</text>
    <text x="86" y="492" font-family="${FONT_SANS}" font-weight="700" font-size="25" fill="#151512">${escapeXml(prize || '详见赛事官网')}</text>
    <line x1="480" y1="428" x2="480" y2="504" stroke="#151512" stroke-opacity="0.14" />
    <text x="504" y="444" font-family="${FONT_MONO}" font-size="11" letter-spacing="1.4" fill="#898173">DEADLINE / 截止</text>
    <text x="504" y="492" font-family="${FONT_MONO}" font-weight="700" font-size="25" fill="#DF4726">${escapeXml(item.signupDeadline ? `报名 ${bjDate(item.signupDeadline)}` : item.endAt ? `结束 ${bjDate(item.endAt)}` : '详见官网')}</text>
    <text x="64" y="578" font-family="${FONT_MONO}" font-size="11" letter-spacing="1.4" fill="#898173">HHXPOINT.GITHUB.IO/COMPETITIONS/${escapeXml(item.slug.slice(0, 40))}</text>
    <g transform="translate(990 522) rotate(-10)">
      <rect x="-58" y="-34" width="116" height="68" fill="none" stroke="#DF4726" stroke-width="3" />
      <text x="0" y="9" text-anchor="middle" font-family="${FONT_SANS}" font-weight="700" font-size="28" letter-spacing="4" fill="#DF4726">情报核对</text>
    </g>
  `
  await sharp(Buffer.from(frame(inner))).png().toFile(path.join(outDir, `${item.slug}.png`))
  count++
}

console.log(`Generated /og/competitions.png and ${count} competition OG cards.`)
