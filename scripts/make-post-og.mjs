import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = process.cwd()
const contentDir = path.join(root, 'src', 'content', 'writing')
const outDir = path.join(root, 'public', 'og', 'posts')
await fs.mkdir(outDir, { recursive: true })

function pickFrontmatter(frontmatter, key) {
  const match = frontmatter.match(new RegExp(`^${key}:\\s*(.+)$`, 'm'))
  if (!match) return ''
  return match[1].trim().replace(/^["']|["']$/g, '')
}

function escapeXml(value) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;')
}

function tokenize(text) {
  const tokens = []
  let ascii = ''
  for (const char of text) {
    if (/[\u3400-\u9fff]/.test(char)) {
      if (ascii) {
        tokens.push(ascii)
        ascii = ''
      }
      tokens.push(char)
    } else if (char === ' ') {
      if (ascii) {
        tokens.push(ascii)
        ascii = ''
      }
    } else {
      ascii += char
    }
  }
  if (ascii) tokens.push(ascii)
  return tokens
}

function tokenWidth(token, size) {
  return [...token].reduce((sum, char) => sum + (/[\u3400-\u9fff]/.test(char) ? size : size * 0.56), 0)
}

function wrapTitle(title) {
  const avail = 1072
  for (const size of [92, 76, 64, 54, 46, 40]) {
    const lines = []
    let line = ''
    let width = 0
    let truncated = false
    for (const token of tokenize(title)) {
      const w = tokenWidth(token, size)
      if (width + w > avail) {
        lines.push(line)
        line = ''
        width = 0
        if (lines.length === 2) {
          truncated = true
          break
        }
      }
      line += token
      width += w
    }
    if (!truncated) {
      lines.push(line)
      if (lines.length <= 2) return { lines, size }
    }
  }
  const tokens = tokenize(title)
  const size = 40
  let line = ''
  let width = 0
  const lines = []
  for (const token of tokens) {
    const w = tokenWidth(token, size)
    if (width + w > avail) {
      lines.push(line)
      line = ''
      width = 0
      if (lines.length === 2) break
    }
    line += token
    width += w
  }
  return { lines: lines.slice(0, 2).map((value, i, arr) => (i === 1 ? `${value}…` : value)), size }
}

function truncateUnits(text, maxUnits) {
  const tokens = tokenize(text)
  let out = ''
  let units = 0
  for (const token of tokens) {
    const cost = /[\u3400-\u9fff]/.test(token[0]) ? [...token].length : Math.ceil([...token].length * 0.56)
    if (units + cost > maxUnits) return `${out}…`
    out += token
    units += cost
  }
  return out
}

const files = (await fs.readdir(contentDir)).filter((file) => file.endsWith('.md'))
let generated = 0
for (const file of files) {
  const raw = await fs.readFile(path.join(contentDir, file), 'utf8')
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/)
  if (!fmMatch) continue
  const frontmatter = fmMatch[1]
  if (pickFrontmatter(frontmatter, 'draft') === 'true') continue

  const slug = file.replace(/\.md$/, '')
  const title = pickFrontmatter(frontmatter, 'title')
  const description = pickFrontmatter(frontmatter, 'description')
  const category = pickFrontmatter(frontmatter, 'category')
  const date = pickFrontmatter(frontmatter, 'date')
  const year = date.slice(0, 4)
  const dateLabel = date.replaceAll('-', '.')

  const { lines, size } = wrapTitle(title)
  const lineHeight = Math.round(size * 1.14)
  const titleTop = 292
  const titleLines = lines.map((line, i) => {
    const y = titleTop + i * lineHeight
    return `<text x="64" y="${y}" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="${size}" font-weight="700" letter-spacing="${size > 60 ? -3 : -2}" fill="#151512">${escapeXml(line)}</text>`
  })
  const lastTitleY = titleTop + (lines.length - 1) * lineHeight
  const descY = Math.min(lastTitleY + Math.round(size * 0.8) + 44, 504)
  const descriptionLine = truncateUnits(description, 46)
  const hasDesc = descriptionLine.length > 0
  const descText = hasDesc
    ? `<text x="66" y="${descY}" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="22" fill="#514C42" opacity="0.92">${escapeXml(descriptionLine)}</text>`
    : ''

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0v48" fill="none" stroke="#151512" stroke-opacity="0.05"/></pattern>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#F3EFE7"/><stop offset="0.74" stop-color="#F3EFE7"/><stop offset="1" stop-color="#E8E1D4"/></linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#fade)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <circle cx="1096" cy="500" r="170" fill="none" stroke="#151512" stroke-opacity="0.07"/>
  <circle cx="1096" cy="500" r="108" fill="none" stroke="#151512" stroke-opacity="0.05"/>
  <rect x="64" y="62" width="52" height="52" rx="3" fill="#DF4726"/>
  <text x="90" y="99" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="36" fill="#F3EFE7">H</text>
  <text x="130" y="88" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="18" font-weight="600" fill="#151512">黄瀚轩 / HHXPOINT</text>
  <text x="130" y="108" font-family="Consolas, monospace" font-size="9" letter-spacing="2" fill="#898173">WRITING · NOTES ${year}</text>
  <text x="1136" y="88" text-anchor="end" font-family="Consolas, monospace" font-size="10" letter-spacing="1.6" fill="#898173">${escapeXml(dateLabel)}</text>
  <line x1="64" y1="158" x2="1136" y2="158" stroke="#151512" stroke-opacity="0.15"/>
  <text x="64" y="204" font-family="Consolas, monospace" font-size="12" letter-spacing="2" fill="#DF4726">${escapeXml(`#${category.toUpperCase()} · BLOG POST`)}</text>
  ${titleLines.join('\n  ')}
  ${descText}
  <line x1="64" y1="548" x2="1136" y2="548" stroke="#151512" stroke-opacity="0.15"/>
  <text x="64" y="584" font-family="Consolas, monospace" font-size="10" letter-spacing="1.4" fill="#898173">HHXPOINT.GITHUB.IO / WRITING / ${escapeXml(slug.toUpperCase())}</text>
  <text x="1136" y="588" text-anchor="end" font-family="Georgia, serif" font-style="italic" font-size="26" fill="#DF4726">Writing</text>
</svg>`

  await sharp(Buffer.from(svg)).png().toFile(path.join(outDir, `${slug}.png`))
  generated += 1
  console.log(`og/posts/${slug}.png (${lines.length} line(s) @ ${size}px)`)
}

console.log(`${generated} post OG images generated`)
