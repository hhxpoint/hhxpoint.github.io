import fs from 'node:fs'
import path from 'node:path'

const root = process.cwd()
const dist = path.join(root, 'dist')

if (!fs.existsSync(dist)) {
  console.error('dist/ does not exist. Run npm run build first.')
  process.exit(1)
}

const required = [
  'index.html',
  'algo/index.html',
  'work/index.html',
  'resume/index.html',
  'work/qiye/index.html',
  'work/gather/index.html',
  'work/pixelsound/index.html',
  'work/tokenpanel/index.html',
  'work/termscope/index.html',
  'work/tide/index.html',
  'writing/index.html',
  'about/index.html',
  'downloads/index.html',
  'reading/index.html',
  'reading/nahan/index.html',
  'reading/hongloumeng/index.html',
  'reading/christmas-carol/index.html',
  'reading-data/catalog.json',
  '404.html',
  'rss.xml',
  'sitemap-index.xml',
  'favicon.svg',
  'favicon-32.png',
  'site.webmanifest',
  'og/default.png',
  'og/qiye.png',
  'og/gather.png',
  'og/pixelsound.png',
  'og/tokenpanel.png',
  'og/termscope.png',
  'competitions/index.html',
  'competitions/calendar.ics',
  'competitions/rss.xml',
  'competitions/index.json',
  'og/competitions.png',
  'papers/index.html',
  'library/index.html',
  'papers/deadlines.ics',
  'papers/fonts/fonts.css',
  'games/index.html',
  'og/games.png',
  'embodied/index.html',
  'embodied/manifest.json',
  'embodied/latency.json',
  'embodied/benchmark.json',
  'embodied/episodes/obj-t0-mixed.json',
  'og/embodied.png',
  'media/embodied/demo-hud.mp4',
  'media/embodied/sample-t00-success.mp4',
  'media/embodied/live-ui.webp',
  'media/games/nailong-promo.mp4',
  'media/games/nailong-demo.mp4',
  'media/games/nailong-poster.jpg',
  'play/nailong-adventure/vendor/three.module.js',
  'play/nailong-adventure/style.css',
  ...['audio', 'badges', 'dragon', 'kit', 'main', 'run', 'scenery', 'view'].map(
    (name) => `play/nailong-adventure/js/${name}.js`
  ),
  'media/games/bird-cicada-promo.mp4',
  'media/games/toward-dusk-promo.mp4',
  'media/games/pelican-promo.mp4',
  'media/games/petit-prince-promo.mp4',
  'media/games/bird-cicada-poster.jpg',
  'media/games/toward-dusk-poster.jpg',
  'media/games/pelican-poster.jpg',
  'media/games/petit-prince-poster.jpg',
  'media/games/runner-showcase.mp4',
  'media/games/runner-poster.jpg',
  'play/runner/index.js',
  'play/runner/index.wasm',
  'play/runner/index.pck',
  'play/pelican-back-on-the-road/classic/index.html',
  ...[
    'bird-cicada',
    'toward-dusk',
    'pelican-back-on-the-road',
    'petit-prince-starlight',
    'tanghulu-adventure',
    'nailong-adventure',
    'runner',
    'xiexieni'
  ].flatMap((slug) => [`games/${slug}/index.html`, `og/games-${slug}.png`, `play/${slug}/index.html`]),
  ...[
    'xiexieni-promo.mp4',
    'xiexieni-poster.jpg'
  ].map((name) => `media/games/${name}`),
  'play/xiexieni/xiexie.css',
  'play/xiexieni/lib/three.min.js',
  'play/xiexieni/js/xiexie.js',
  'play/xiexieni/js/xiexie-main.js',
  'play/xiexieni/fonts/game-600.woff2',
  'play/xiexieni/fonts/game-900.woff2'
]

const errors = []
for (const file of required) {
  if (!fs.existsSync(path.join(dist, file))) errors.push(`missing required file: /${file}`)
}

function walk(directory) {
  const files = []
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const full = path.join(directory, entry.name)
    if (entry.isDirectory()) files.push(...walk(full))
    else if (entry.name.endsWith('.html')) files.push(full)
  }
  return files
}

function existsForUrl(urlPath) {
  const clean = decodeURIComponent(urlPath.split('#')[0].split('?')[0])
  const target = path.join(dist, clean)
  if (fs.existsSync(target) && fs.statSync(target).isFile()) return true
  if (fs.existsSync(path.join(target, 'index.html'))) return true
  return false
}

let links = 0
for (const file of walk(dist)) {
  const html = fs.readFileSync(file, 'utf8')
  const attrs = [
    ...html.matchAll(/\bhref="([^"]+)"/g),
    ...html.matchAll(/\bsrc="([^"]+)"/g)
  ]
  for (const match of attrs) {
    const value = match[1]
    if (
      !value ||
      value.startsWith('#') ||
      value.startsWith('http://') ||
      value.startsWith('https://') ||
      value.startsWith('//') ||
      value.startsWith('mailto:') ||
      value.startsWith('tel:') ||
      value.startsWith('data:') ||
      value.startsWith('javascript:') ||
      value.startsWith('ps-media:')
    ) {
      continue
    }
    links += 1
    const pageDir = path.dirname(file)
    const resolved = value.startsWith('/')
      ? value
      : path.posix.join(
          '/',
          path.relative(dist, pageDir).replace(/\\/g, '/'),
          value
        )
    if (!existsForUrl(resolved)) {
      errors.push(`${path.relative(dist, file)} -> ${value}`)
    }
  }
}

const redirects = [
  '2026/03/03/斯坦福cs336/index.html',
  '2026/02/23/天梯赛/index.html',
  '2026/02/23/机器学习/index.html',
  '2024/02/24/模式识别核心：数理基础与公式完全解析/index.html',
  'archives/index.html',
  'tags/index.html'
]
for (const redirect of redirects) {
  if (!fs.existsSync(path.join(dist, redirect))) {
    errors.push(`missing legacy redirect: /${redirect}`)
  }
}

if (errors.length) {
  console.error(`Link verification failed with ${errors.length} problem(s):`)
  for (const error of [...new Set(errors)]) console.error(`  ${error}`)
  process.exit(1)
}

console.log(`Verified ${links} internal links and ${required.length} required files.`)
