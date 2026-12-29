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

const cnSerif = "'Noto Serif SC', 'Songti SC', SimSun, serif"
const laSerif = "Georgia, 'Times New Roman', serif"
const mono = "'JetBrains Mono', Consolas, monospace"

const themes = {
  qiye: {
    scheda: 'SCHEDA I',
    gloss: 'de lectione locali',
    folio: 'FOLIO 01 / V',
    label: 'QIYE / BROWSER LIBRARY',
    name: '栖页',
    latin: 'Qiye · A quieter place to read.',
    tagline: '把文献阅读，留在自己的设备里。',
    meta: 'ONLINE PREVIEW · LOCAL INFERENCE · MIT',
    caption: '阅读工作台 · 原文与译文同屏',
    form: 'Browser app',
    check: '在线预览 · 源码 ZIP',
    image: 'src/assets/projects/qiye-reader.webp'
  },
  gather: {
    scheda: 'SCHEDA II',
    gloss: 'de scriptura locali',
    folio: 'FOLIO 02 / V',
    label: 'GATHER / WRITING WORKSPACE',
    name: 'Gather',
    latin: 'Local-first writing workspace.',
    tagline: '把散落的想法，收拢成一篇。',
    meta: 'WINDOWS / LINUX / CLI · AGPL-3.0',
    caption: '编辑工作台 · Markdown 原稿',
    form: 'Desktop + CLI',
    check: '4 个构建附 SHA-256',
    image: 'src/assets/projects/gather-editor.webp'
  },
  pixelsound: {
    scheda: 'SCHEDA III',
    gloss: 'de origine inviolata',
    folio: 'FOLIO 03 / V',
    label: 'PIXELSOUND / MEDIA STUDIO',
    name: 'Pixelsound',
    latin: 'Craft pixels. Shape sound.',
    tagline: '像素与声，一处精修。',
    meta: 'WINDOWS X64 · V0.1.0 · MIT',
    caption: '图像工作室 · 画布与调色',
    form: 'Windows x64',
    check: '2 个构建附 SHA-256',
    image: 'src/assets/projects/pixelsound-studio.webp'
  },
  tokenpanel: {
    scheda: 'SCHEDA IV',
    gloss: 'de mensura sincera',
    folio: 'FOLIO 04 / V',
    label: 'TOKENPANEL / LOCAL USAGE',
    name: 'TokenPanel',
    latin: 'Every token, on your own machine.',
    tagline: '这个月，你到底烧了多少 token？',
    meta: 'WINDOWS X64 · V0.4.0 · NO CLOUD',
    caption: '用量总览 · 趋势与成本',
    form: 'Windows x64',
    check: 'SHA-256 + verify.bat',
    image: 'src/assets/projects/tokenpanel-dashboard.webp'
  },
  termscope: {
    scheda: 'SCHEDA V',
    gloss: 'de concordia consoleorum',
    folio: 'FOLIO 05 / V',
    label: 'TERMSCOPE / MULTI-PTY COCKPIT',
    name: 'TermScope',
    latin: 'Consoles in concert, on your own machine.',
    tagline: '多终端并发与系统负载，一处协同。',
    meta: 'RUST + CONPTY + TAURI 2 · V0.5.0 · MIT',
    caption: '暖铜驾驶舱 · 分屏终端与负载洞察',
    form: 'Windows x64 + CLI',
    check: '2 × SHA-256',
    image: 'src/assets/projects/termscope-overview.webp'
  }
}

for (const [slug, theme] of Object.entries(themes)) {
  const isCjk = /[一-鿿]/.test(theme.name)
  const nameSize = isCjk ? 104 : theme.name.length > 8 ? 76 : 90
  const bgSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <defs>
      <pattern id="g" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0v32" fill="none" stroke="#2a241b" stroke-opacity="0.035"/></pattern>
    </defs>
    <rect width="1200" height="630" fill="#f5efe1"/>
    <rect width="1200" height="630" fill="url(#g)"/>
    <rect x="22" y="22" width="1156" height="586" fill="none" stroke="#2a241b" stroke-opacity="0.36"/>
    <rect x="27" y="27" width="1146" height="576" fill="none" stroke="#2a241b" stroke-opacity="0.12"/>
    <rect x="72" y="62" width="36" height="36" fill="#b73519"/>
    <text x="90" y="88" text-anchor="middle" font-family="${laSerif}" font-style="italic" font-size="25" fill="#fbf7ee">H</text>
    <text x="122" y="80" font-family="${cnSerif}" font-weight="600" font-size="15" fill="#2a241b">黄瀚轩 · 作品分册</text>
    <text x="122" y="99" font-family="${mono}" font-size="10" letter-spacing="1.6" fill="#6e6250">${theme.scheda} · ${theme.folio}</text>
    <text x="712" y="80" text-anchor="end" font-family="${laSerif}" font-style="italic" font-size="20" fill="#6e6250">${theme.gloss}</text>
    <line x1="72" y1="120" x2="712" y2="120" stroke="#2a241b" stroke-opacity="0.26"/>
    <text x="72" y="162" font-family="${mono}" font-size="11" letter-spacing="1.7" fill="#b73519">${theme.label}</text>
    <text x="68" y="292" font-family="${cnSerif}" font-weight="600" font-size="${nameSize}" letter-spacing="${isCjk ? 2 : -1}" fill="#2a241b">${theme.name}</text>
    <text x="72" y="340" font-family="${laSerif}" font-style="italic" font-size="25" fill="#5a4f40">${theme.latin}</text>
    <text x="72" y="392" font-family="${cnSerif}" font-weight="600" font-size="26" fill="#2a241b">${theme.tagline}</text>
    <text x="72" y="428" font-family="${mono}" font-size="11" letter-spacing="1.2" fill="#6e6250">${theme.meta}</text>
    <text x="72" y="496" font-family="${laSerif}" font-style="italic" font-size="19" fill="#5a4f40">Local-first · Verifiable · Built with care.</text>
    <text x="736" y="98" font-family="${mono}" font-size="10" letter-spacing="1.5" fill="#6e6250">FIG. 1 · REAL BUILD</text>
    <rect x="736" y="110" width="432" height="298" fill="#fbf7ee" stroke="#2a241b" stroke-opacity="0.45"/>
    <text x="736" y="442" font-family="${cnSerif}" font-size="15" fill="#2a241b"><tspan font-family="${laSerif}" font-style="italic" font-size="19" fill="#b73519">Tab. B</tspan><tspan dx="10">${theme.caption}</tspan></text>
    <line x1="736" y1="462" x2="1168" y2="462" stroke="#2a241b" stroke-opacity="0.22"/>
    <text x="736" y="488" font-family="${cnSerif}" font-size="13" fill="#6e6250">形态</text>
    <text x="1168" y="488" text-anchor="end" font-family="${mono}" font-size="13" fill="#2a241b">${theme.form}</text>
    <line x1="736" y1="500" x2="1168" y2="500" stroke="#2a241b" stroke-opacity="0.1"/>
    <text x="736" y="526" font-family="${cnSerif}" font-size="13" fill="#6e6250">校验</text>
    <text x="1168" y="526" text-anchor="end" font-family="${cnSerif}" font-size="13" fill="#2a241b">${theme.check}</text>
    <line x1="72" y1="556" x2="1128" y2="556" stroke="#2a241b" stroke-opacity="0.24"/>
    <text x="72" y="582" font-family="${mono}" font-size="10" letter-spacing="1.4" fill="#6e6250">HHXPOINT.GITHUB.IO / WORK / ${slug.toUpperCase()}</text>
    <text x="1128" y="584" text-anchor="end" font-family="${laSerif}" font-style="italic" font-size="21" fill="#b73519">${theme.scheda}</text>
  </svg>`
  const plateImg = await sharp(path.join(root, theme.image))
    .resize(408, 254, { fit: 'cover', position: 'top' })
    .png()
    .toBuffer()
  const innerFrame = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
    <rect x="743" y="117" width="418" height="284" fill="none" stroke="#2a241b" stroke-opacity="0.16"/>
  </svg>`
  await sharp(Buffer.from(bgSvg))
    .composite([
      { input: plateImg, left: 748, top: 122 },
      { input: Buffer.from(innerFrame) }
    ])
    .png()
    .toFile(path.join(ogDir, `${slug}.png`))
}

const folioCards = [
  { scheda: 'SCHEDA I', name: '栖页', ver: 'v0.1.0', tag: '在线预览' },
  { scheda: 'SCHEDA II', name: 'Gather', ver: 'v0.1.0', tag: '4 × SHA-256' },
  { scheda: 'SCHEDA III', name: 'Pixelsound', ver: 'v0.1.0', tag: '2 × SHA-256' },
  { scheda: 'SCHEDA IV', name: 'TokenPanel', ver: 'v0.4.0', tag: '1 × SHA-256' },
  { scheda: 'SCHEDA V', name: 'TermScope', ver: 'v0.5.0', tag: '2 × SHA-256' }
]
const downloadsOg = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <rect width="1200" height="630" fill="#f5efe1"/>
  <rect x="22" y="22" width="1156" height="586" fill="none" stroke="#2a241b" stroke-opacity="0.36"/>
  <rect x="27" y="27" width="1146" height="576" fill="none" stroke="#2a241b" stroke-opacity="0.12"/>
  <rect x="72" y="62" width="36" height="36" fill="#b73519"/>
  <text x="90" y="88" text-anchor="middle" font-family="${laSerif}" font-style="italic" font-size="25" fill="#fbf7ee">H</text>
  <text x="122" y="80" font-family="${cnSerif}" font-weight="600" font-size="15" fill="#2a241b">黄瀚轩 · 交付总目</text>
  <text x="122" y="99" font-family="${mono}" font-size="10" letter-spacing="1.6" fill="#6e6250">TABULA TRADITIONIS · INDEX RECEPTIONUM · MMXXVI</text>
  <text x="1128" y="88" text-anchor="end" font-family="${laSerif}" font-style="italic" font-size="20" fill="#6e6250">NO. 01—05 · Official sources</text>
  <line x1="72" y1="120" x2="1128" y2="120" stroke="#2a241b" stroke-opacity="0.28"/>
  <text x="72" y="232" font-family="${cnSerif}" font-weight="600" font-size="76" fill="#2a241b">交到你手里，</text>
  <text x="72" y="326" font-family="${cnSerif}" font-weight="600" font-size="76" fill="#b73519">先校验，再运行。</text>
  <text x="74" y="376" font-family="${laSerif}" font-style="italic" font-size="26" fill="#5a4f40">Traditio cum probatione — every binary, accounted for.</text>
  <text x="74" y="424" font-family="${cnSerif}" font-size="18" fill="#2a241b">9 个官方桌面构建 · 9 份完整 64 位 SHA-256 · 栖页仅浏览器在线使用与源码</text>
  ${folioCards
    .map((c, i) => {
      const x = 72 + i * 214
      return `<rect x="${x}" y="462" width="200" height="82" fill="#fbf7ee" stroke="#2a241b" stroke-opacity="0.28"/>
    <text x="${x + 14}" y="486" font-family="${mono}" font-size="9.5" letter-spacing="1.4" fill="#b73519">${c.scheda}</text>
    <text x="${x + 14}" y="516" font-family="${cnSerif}" font-weight="600" font-size="18" fill="#2a241b">${c.name}</text>
    <text x="${x + 14}" y="536" font-family="${mono}" font-size="9" fill="#6e6250">${c.ver} · ${c.tag}</text>`
    })
    .join('\n  ')}
  <text x="72" y="582" font-family="${mono}" font-size="10" letter-spacing="1.4" fill="#6e6250">HHXPOINT.GITHUB.IO / DOWNLOADS</text>
  <text x="1128" y="584" text-anchor="end" font-family="${laSerif}" font-style="italic" font-size="21" fill="#b73519">Index receptionum</text>
</svg>`
await sharp(Buffer.from(downloadsOg)).png().toFile(path.join(ogDir, 'downloads.png'))


const escXml = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const wrapCn = (text, maxChars = 26) => {
  const chars = [...text]
  const lines = []
  for (let i = 0; i < chars.length && lines.length < 2; i += maxChars) {
    let chunk = chars.slice(i, i + maxChars).join('')
    if (i + maxChars < chars.length && lines.length === 1) chunk = chunk.slice(0, -1) + '…'
    lines.push(chunk)
  }
  return lines
}

const gameOgList = [
  {
    slug: 'bird-cicada',
    roman: 'I',
    name: '飞鸟和蝉 · 算法破阵录',
    en: 'Bird & Cicada',
    tagline: '国风 3D 跑酷 × 本地 Python 判题，五重境与 15 位考官。',
    meta: 'THREE.JS · PYODIDE WASM · 15 秒实机宣传片',
    image: 'src/assets/games/bird-cicada-chase.webp',
    portrait: false,
    caption: '青竹林实机 · 全程浏览器本地判题'
  },
  {
    slug: 'toward-dusk',
    roman: 'II',
    name: '一路向晚',
    en: 'Toward Dusk',
    tagline: '拾光点亮沿途的灯，从午后 15:00 跑进蓝调灯海。',
    meta: 'THREE.JS · 手写 GLSL · 15 秒实机宣传片',
    image: 'src/assets/games/toward-dusk-1.webp',
    portrait: false,
    caption: '金色时刻 18:10 · 鸟居灯串拱门实机'
  },
  {
    slug: 'pelican-back-on-the-road',
    roman: 'III',
    name: '鹈鹕再上路',
    en: 'The Pelican — Back on the Road',
    tagline: '骑上红色单车，从晴空海岸追进蓝调渔火。',
    meta: 'THREE.JS 3D · 手写 GLSL · 3D / 2D 双版可切',
    image: 'src/assets/games/pelican-1.webp',
    portrait: false,
    caption: '3D 晴空海岸 · 青海波圆章大道实机'
  },
  {
    slug: 'petit-prince-starlight',
    roman: 'IV',
    name: '小王子 · 星旅',
    en: 'Le Petit Prince — Starlight',
    tagline: '在重力指向球心的小行星上浇花、点灯、收集星忆。',
    meta: 'THREE.JS R170 · GLSL 注入 · HDR 泛光',
    image: 'src/assets/games/prince-1.webp',
    portrait: false,
    caption: 'B-612 黄昏玫瑰园 · 3D 实机'
  },
  {
    slug: 'tanghulu-adventure',
    roman: 'V',
    name: '糖葫芦历险记',
    en: 'Tanghulu Adventure',
    tagline: '一串小糖葫芦，在晨雾暖阳里接住糖球。',
    meta: 'CANVAS 2D · 同源微信小游戏代码 · 竖屏',
    image: 'src/assets/games/tanghulu-1.webp',
    portrait: true,
    caption: '竖屏实机 · 同源代码浏览器实时运行'
  },
  {
    slug: 'nailong-adventure',
    roman: 'VI',
    name: '奶龙历险记',
    en: 'The Little Dragon’s Mail Run',
    tagline: '春天寄出一封信。等它抵达极光，送信的小龙也长大了。',
    meta: 'THREE.JS · 6 章成长跑酷 · 2,160 米四季邮路',
    image: 'src/assets/games/nailong-0.webp',
    portrait: false,
    caption: '原创邮差龙芽芽 · 云朵牧场实机'
  },
  {
    slug: 'runner',
    roman: 'VII',
    name: 'RUNNER · 疾影战线',
    en: 'RUNNER — Porcelain Kinetic Arena',
    tagline: '青花白瓷铺成海港，60Hz 滑铲连跳与十二职业交火。',
    meta: 'GODOT 4.8 · WEBGL2 WASM · 跨端联机 FPS · 85 秒实机演示',
    image: 'src/assets/games/runner-harbor-ads.webp',
    portrait: false,
    caption: '青瓷海港 AR-4 机瞄实机 · 桌面与 Web 同源工程'
  },
  {
    slug: 'xiexieni',
    roman: 'VIII',
    name: '蟹蟹你 · 海岸番外',
    en: 'Xiexieni — Coast Afterstory',
    tagline: '寄居蟹上岸了：从碎浪沙滩跑进蓝眼泪夜海，原作 50 关完整保留。',
    meta: 'THREE.JS · 自定义 GLSL · 5 站海岸 · 15 秒实机宣传片',
    image: 'src/assets/games/xiexieni-sunset.webp',
    portrait: false,
    caption: '夕照渔港暖灯串木栈道 · 海岸番外实机'
  }
]

const ogShellStart = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs><pattern id="g" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M32 0H0v32" fill="none" stroke="#2a241b" stroke-opacity="0.035"/></pattern></defs>
  <rect width="1200" height="630" fill="#f5efe1"/>
  <rect width="1200" height="630" fill="url(#g)"/>
  <rect x="22" y="22" width="1156" height="586" fill="none" stroke="#2a241b" stroke-opacity="0.36"/>
  <rect x="27" y="27" width="1146" height="576" fill="none" stroke="#2a241b" stroke-opacity="0.12"/>
  <rect x="72" y="62" width="36" height="36" fill="#b73519"/>
  <text x="90" y="88" text-anchor="middle" font-family="${laSerif}" font-style="italic" font-size="25" fill="#fbf7ee">H</text>`

const gamesOverviewOg = `${ogShellStart}
  <text x="122" y="80" font-family="${cnSerif}" font-weight="600" font-size="15" fill="#2a241b">黄瀚轩 · 游艺图录</text>
  <text x="122" y="99" font-family="${mono}" font-size="10" letter-spacing="1.6" fill="#6e6250">TABULA LUDORUM · MMXXVI</text>
  <text x="1128" y="88" text-anchor="end" font-family="${laSerif}" font-style="italic" font-size="20" fill="#6e6250">08 playable worlds · In browser</text>
  <line x1="72" y1="120" x2="1128" y2="120" stroke="#2a241b" stroke-opacity="0.28"/>
  <text x="72" y="226" font-family="${cnSerif}" font-weight="600" font-size="76" fill="#2a241b">把游戏，</text>
  <text x="72" y="318" font-family="${cnSerif}" font-weight="600" font-size="76" fill="#2a241b">挂进<tspan fill="#b73519">纸页</tspan>里。</text>
  <text x="74" y="368" font-family="${laSerif}" font-style="italic" font-size="25" fill="#5a4f40">Ludus in pagina, motus ex codice.</text>
  <text x="74" y="418" font-family="${cnSerif}" font-size="18" fill="#2a241b">八款游戏本体全部挂载本站 /play/ 路径，点开即玩，无需下载安装</text>
  ${gameOgList.map((g, i) => {
    const x = 72 + i * 132
    const short = g.name.split(' · ')[0]
    return `<rect x="${x}" y="458" width="124" height="82" fill="#fbf7ee" stroke="#2a241b" stroke-opacity="0.28"/>
    <text x="${x + 11}" y="482" font-family="${mono}" font-size="9" letter-spacing="1.1" fill="#b73519">LUDUS ${g.roman}</text>
    <text x="${x + 11}" y="512" font-family="${cnSerif}" font-weight="600" font-size="${[...short].length > 5 ? 15.5 : 18}" fill="#2a241b">${short}</text>
    <text x="${x + 11}" y="532" font-family="${mono}" font-size="8.5" fill="#6e6250">IN BROWSER ↗</text>`
  }).join('\n  ')}
  <rect x="800" y="148" width="368" height="276" fill="#fbf7ee" stroke="#2a241b" stroke-opacity="0.42"/>
  <rect x="807" y="155" width="354" height="262" fill="none" stroke="#2a241b" stroke-opacity="0.14"/>
  <text x="800" y="446" font-family="${cnSerif}" font-size="12" fill="#6e6250"><tspan font-family="${laSerif}" font-style="italic" font-size="16" fill="#b73519">Fig. 1</tspan><tspan dx="8">飞鸟和蝉 · 青竹林实机画面</tspan></text>
  <text x="72" y="582" font-family="${mono}" font-size="10" letter-spacing="1.4" fill="#6e6250">HHXPOINT.GITHUB.IO / GAMES</text>
  <text x="1128" y="584" text-anchor="end" font-family="${laSerif}" font-style="italic" font-size="21" fill="#b73519">Tabula ludorum</text>
</svg>`
await sharp(Buffer.from(gamesOverviewOg))
  .composite([{ input: await sharp(path.join(root, 'src/assets/games/bird-cicada-chase.webp')).resize(344, 250, { fit: 'cover', position: 'center' }).png().toBuffer(), left: 812, top: 161 }])
  .png()
  .toFile(path.join(ogDir, 'games.png'))

for (const g of gameOgList) {
  const titleSize = [...g.name].length > 10 ? 42 : [...g.name].length > 7 ? 50 : 62
  const tagLines = wrapCn(g.tagline, 26)
  const bgSvg = `${ogShellStart}
  <text x="122" y="80" font-family="${cnSerif}" font-weight="600" font-size="15" fill="#2a241b">黄瀚轩 · 游戏展签</text>
  <text x="122" y="99" font-family="${mono}" font-size="10" letter-spacing="1.6" fill="#6e6250">SCHEDA LUDI · LUDUS ${g.roman} · IN BROWSER</text>
  <text x="1128" y="88" text-anchor="end" font-family="${laSerif}" font-style="italic" font-size="20" fill="#6e6250">${escXml(g.en)}</text>
  <line x1="72" y1="120" x2="1128" y2="120" stroke="#2a241b" stroke-opacity="0.28"/>
  <text x="72" y="162" font-family="${mono}" font-size="11" letter-spacing="1.7" fill="#b73519">LUDUS ${g.roman} · 站内可直接游玩</text>
  <text x="68" y="${titleSize > 50 ? 258 : 250}" font-family="${cnSerif}" font-weight="600" font-size="${titleSize}" letter-spacing="1" fill="#2a241b">${escXml(g.name)}</text>
  <text x="72" y="310" font-family="${laSerif}" font-style="italic" font-size="26" fill="#5a4f40">${escXml(g.en)}</text>
  ${tagLines.map((line, i) => `<text x="72" y="${368 + i * 34}" font-family="${cnSerif}" font-weight="600" font-size="23" fill="#2a241b">${escXml(line)}</text>`).join('\n  ')}
  <text x="72" y="452" font-family="${mono}" font-size="10.5" letter-spacing="1" fill="#6e6250">${escXml(g.meta)}</text>
  <text x="72" y="498" font-family="${laSerif}" font-style="italic" font-size="19" fill="#5a4f40">Playable HTML5 · Hosted on this site · No install.</text>
  <rect x="700" y="148" width="468" height="340" fill="#fbf7ee" stroke="#2a241b" stroke-opacity="0.42"/>
  <text x="700" y="516" font-family="${cnSerif}" font-size="12.5" fill="#6e6250"><tspan font-family="${laSerif}" font-style="italic" font-size="16" fill="#b73519">Tab. A</tspan><tspan dx="8">${escXml(g.caption)}</tspan></text>
  <text x="72" y="582" font-family="${mono}" font-size="10" letter-spacing="1.4" fill="#6e6250">HHXPOINT.GITHUB.IO / GAMES / ${g.slug.toUpperCase()}</text>
  <text x="1128" y="584" text-anchor="end" font-family="${laSerif}" font-style="italic" font-size="21" fill="#b73519">Ludus ${g.roman}</text>
</svg>`
  const shot = g.portrait
    ? await sharp(path.join(root, g.image)).resize(448, 316, { fit: 'contain', background: '#fbf7ee' }).png().toBuffer()
    : await sharp(path.join(root, g.image)).resize(444, 314, { fit: 'cover', position: 'center' }).png().toBuffer()
  await sharp(Buffer.from(bgSvg))
    .composite([{ input: shot, left: g.portrait ? 710 : 712, top: 160 }])
    .png()
    .toFile(path.join(ogDir, `games-${g.slug}.png`))
}

console.log('brand and OG assets generated')
