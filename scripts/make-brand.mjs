import fs from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const root = process.cwd()
const publicDir = path.join(root, 'public')
const ogDir = path.join(publicDir, 'og')
await fs.mkdir(ogDir, { recursive: true })

const sealSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64">
<rect width="64" height="64" rx="4" fill="#DF4726"/>
<rect x="3" y="3" width="58" height="58" rx="2" fill="none" stroke="#F3EFE7" stroke-opacity="0.28"/>
<text x="32" y="48" text-anchor="middle" font-family="Georgia, 'Times New Roman', serif" font-style="italic" font-weight="700" font-size="42" fill="#F3EFE7">H</text>
</svg>`
await fs.writeFile(path.join(publicDir, 'favicon.svg'), sealSvg, 'utf8')
for (const size of [32, 180, 192, 512]) {
  const name = size === 32 ? 'favicon-32.png' : size === 180 ? 'apple-touch-icon.png' : `favicon-${size}.png`
  await sharp(Buffer.from(sealSvg)).resize(size, size).png().toFile(path.join(publicDir, name))
}
await fs.writeFile(
  path.join(publicDir, 'site.webmanifest'),
  `${JSON.stringify(
    {
      name: '黄瀚轩 · hhxpoint',
      short_name: 'hhxpoint',
      description: '黄瀚轩的个人站：作品、写作与经历。',
      start_url: '/',
      display: 'standalone',
      background_color: '#F3EFE7',
      theme_color: '#F3EFE7',
      lang: 'zh-CN',
      icons: [
        { src: '/favicon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/favicon-512.png', sizes: '512x512', type: 'image/png' }
      ]
    },
    null,
    2
  )}\n`,
  'utf8'
)
await fs.writeFile(
  path.join(publicDir, 'robots.txt'),
  'User-agent: *\nAllow: /\n\nSitemap: https://hhxpoint.github.io/sitemap-index.xml\n',
  'utf8'
)

const defaultOg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="grid" width="48" height="48" patternUnits="userSpaceOnUse"><path d="M48 0H0v48" fill="none" stroke="#151512" stroke-opacity="0.055"/></pattern>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop stop-color="#F3EFE7"/><stop offset="0.72" stop-color="#F3EFE7"/><stop offset="1" stop-color="#E8E1D4"/></linearGradient>
  </defs>
  <rect width="1200" height="630" fill="url(#fade)"/>
  <rect width="1200" height="630" fill="url(#grid)"/>
  <circle cx="1080" cy="118" r="150" fill="none" stroke="#151512" stroke-opacity="0.09"/>
  <circle cx="1080" cy="118" r="94" fill="none" stroke="#151512" stroke-opacity="0.06"/>
  <rect x="64" y="62" width="52" height="52" rx="3" fill="#DF4726"/>
  <text x="90" y="99" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="36" fill="#F3EFE7">H</text>
  <text x="130" y="88" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="18" font-weight="600" fill="#151512">黄瀚轩 / HHXPOINT</text>
  <text x="130" y="108" font-family="Consolas, monospace" font-size="9" letter-spacing="2" fill="#898173">INDEPENDENT DEVELOPER · SINCE 2021</text>
  <line x1="64" y1="158" x2="1136" y2="158" stroke="#151512" stroke-opacity="0.15"/>
  <text x="64" y="300" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="104" font-weight="700" letter-spacing="-5" fill="#151512">把复杂，</text>
  <text x="64" y="410" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="104" font-weight="700" letter-spacing="-5" fill="#151512">做安静<tspan fill="#DF4726">。</tspan></text>
  <text x="66" y="478" font-family="Georgia, serif" font-style="italic" font-size="34" fill="#514C42">Quiet software, built in public.</text>
  <line x1="64" y1="535" x2="1136" y2="535" stroke="#151512" stroke-opacity="0.15"/>
  <text x="64" y="572" font-family="Consolas, monospace" font-size="10" letter-spacing="1.6" fill="#898173">LOCAL-FIRST · REVIEWABLE AI · OPEN SOURCE</text>
  <text x="1136" y="572" text-anchor="end" font-family="Consolas, monospace" font-size="10" letter-spacing="1.2" fill="#898173">04 PRODUCTS / 08 NOTES / 2021—2026</text>
  <g font-family="Consolas, monospace" font-size="11" fill="#514C42" text-anchor="end">
    <text x="1136" y="240">SELECTED WORK</text>
    <text x="1136" y="272" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="20">栖页 / QIYE</text>
    <text x="1136" y="302" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="20">Gather</text>
    <text x="1136" y="332" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="20">Pixelsound</text>
    <text x="1136" y="362" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="20">TokenPanel</text>
  </g>
  <circle cx="1136" cy="450" r="28" fill="none" stroke="#DF4726" stroke-opacity="0.55"/>
  <text x="1136" y="456" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="17" fill="#DF4726">H</text>
</svg>`
await sharp(Buffer.from(defaultOg)).png().toFile(path.join(ogDir, 'default.png'))

const themes = {
  qiye: {
    overlay: '#F3F0E7',
    ink: '#354233',
    soft: '#657061',
    accent: '#506D51',
    label: 'QIYE / BROWSER LIBRARY',
    name: '栖页',
    tagline: '把文献阅读，留在自己的设备里。',
    meta: 'ONLINE PREVIEW · MIT · LOCAL INFERENCE',
    image: 'src/assets/projects/qiye-reader.webp'
  },
  gather: {
    overlay: '#0D1C15',
    ink: '#F1EADB',
    soft: '#B4B7A6',
    accent: '#D7B87D',
    label: 'GATHER / WRITING WORKSPACE',
    name: 'Gather',
    tagline: '把散落的想法，收拢成一篇。',
    meta: 'WINDOWS / LINUX / CLI · AGPL-3.0',
    image: 'src/assets/projects/gather-editor.webp'
  },
  pixelsound: {
    overlay: '#08090D',
    ink: '#F2F0F7',
    soft: '#A7A2B3',
    accent: '#8577FF',
    label: 'PIXELSOUND / MEDIA STUDIO',
    name: 'Pixelsound',
    tagline: '像素与声，一处精修。',
    meta: 'WINDOWS X64 · V0.1.0 · MIT',
    image: 'src/assets/projects/pixelsound-studio.webp'
  },
  tokenpanel: {
    overlay: '#F2F4F7',
    ink: '#1B1F26',
    soft: '#646D7A',
    accent: '#EE5A2F',
    label: 'TOKENPANEL / LOCAL USAGE',
    name: 'TokenPanel',
    tagline: '这个月，你到底烧了多少 token？',
    meta: 'WINDOWS X64 · V0.4.0 · NO CLOUD',
    image: 'src/assets/projects/tokenpanel-dashboard.webp'
  }
}

for (const [slug, theme] of Object.entries(themes)) {
  const base = await sharp(path.join(root, theme.image))
    .resize(1200, 630, { fit: 'cover', position: 'top' })
    .png()
    .toBuffer()
  const nameSize = theme.name.length > 8 ? 80 : theme.name.length > 6 ? 92 : 128
  const yName = theme.name.length > 8 ? 290 : 310
  const yTagline = theme.name.length > 8 ? 355 : 375
  const yMeta = theme.name.length > 8 ? 398 : 420
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <linearGradient id="f" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0" stop-color="${theme.overlay}" stop-opacity="0.98"/>
        <stop offset="0.55" stop-color="${theme.overlay}" stop-opacity="0.9"/>
        <stop offset="0.82" stop-color="${theme.overlay}" stop-opacity="0.36"/>
        <stop offset="1" stop-color="${theme.overlay}" stop-opacity="0"/>
      </linearGradient>
    </defs>
    <rect width="1200" height="630" fill="url(#f)"/>
    <rect x="58" y="56" width="38" height="38" rx="2" fill="#DF4726"/>
    <text x="77" y="84" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="27" fill="#F3EFE7">H</text>
    <text x="110" y="80" font-family="Consolas, monospace" font-size="10" letter-spacing="1.6" fill="${theme.soft}">黄瀚轩 / HHXPOINT</text>
    <text x="110" y="97" font-family="Consolas, monospace" font-size="9" letter-spacing="1.4" fill="${theme.soft}" opacity="0.7">WORKS · 2026</text>
    <line x1="58" y1="132" x2="700" y2="132" stroke="${theme.ink}" stroke-opacity="0.2"/>
    <text x="58" y="188" font-family="Consolas, monospace" font-size="11" letter-spacing="1.7" fill="${theme.accent}">${theme.label}</text>
    <text x="56" y="${yName}" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="${nameSize}" font-weight="700" letter-spacing="-4" fill="${theme.ink}">${theme.name}</text>
    <text x="60" y="${yTagline}" font-family="Segoe UI, Microsoft YaHei, sans-serif" font-size="26" fill="${theme.ink}" opacity="0.86">${theme.tagline}</text>
    <text x="60" y="${yMeta}" font-family="Consolas, monospace" font-size="10" letter-spacing="1.2" fill="${theme.soft}">${theme.meta}</text>
    <line x1="58" y1="556" x2="700" y2="556" stroke="${theme.ink}" stroke-opacity="0.2"/>
    <text x="58" y="582" font-family="Consolas, monospace" font-size="10" letter-spacing="1.4" fill="${theme.soft}">HHXPOINT.GITHUB.IO / WORK / ${slug.toUpperCase()}</text>
    <text x="700" y="582" font-family="Georgia, serif" font-style="italic" font-size="25" fill="${theme.accent}">${theme.name}</text>
  </svg>`
  await sharp(base)
    .composite([{ input: Buffer.from(overlay) }])
    .png()
    .toFile(path.join(ogDir, `${slug}.png`))
}

console.log('brand and OG assets generated')
