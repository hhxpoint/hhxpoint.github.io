import { chromium } from 'playwright-core'
import fs from 'node:fs'
import http from 'node:http'
import path from 'node:path'

const root = process.cwd()
const dist = path.join(root, 'dist')
if (!fs.existsSync(path.join(dist, 'index.html'))) {
  throw new Error('dist/ is missing. Run npm run build first.')
}

const chromeCandidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium'
].filter(Boolean)
const executablePath = chromeCandidates.find((candidate) => fs.existsSync(candidate))
if (!executablePath) {
  throw new Error('Chrome/Edge not found. Set CHROME_PATH to a Chromium executable.')
}

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.xml': 'application/xml',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.mp3': 'audio/mpeg',
  '.wasm': 'application/wasm',
  '.woff': 'font/woff'
}
const server = http.createServer((request, response) => {
  let pathname = decodeURIComponent((request.url ?? '/').split('?')[0])
  if (pathname.endsWith('/')) pathname += 'index.html'
  const file = path.join(dist, pathname)
  if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    response.writeHead(404)
    response.end('Not found')
    return
  }
  response.writeHead(200, { 'content-type': mime[path.extname(file)] ?? 'application/octet-stream' })
  fs.createReadStream(file).pipe(response)
})
const port = Number(process.env.CAPTURE_PORT || 4338)
await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve))
const origin = `http://127.0.0.1:${port}`

const shotDir = path.join(root, 'docs', 'screenshots')
fs.mkdirSync(shotDir, { recursive: true })

const browser = await chromium.launch({
  executablePath,
  headless: true,
  args: ['--disable-dev-shm-usage', '--disable-features=CDPScreenshotNewSurface']
})
const desktop = [
  ['home', '/'],
  ['work', '/work/'],
  ['qiye', '/work/qiye/'],
  ['gather', '/work/gather/'],
  ['pixelsound', '/work/pixelsound/'],
  ['tokenpanel', '/work/tokenpanel/'],
  ['termscope', '/work/termscope/'],
  ['writing', '/writing/'],
  ['competitions', '/competitions/'],
  ['about', '/about/'],
  ['downloads', '/downloads/'],
  ['resume', '/resume/'],
  ['games', '/games/'],
  ['papers', '/papers/'],
  ['embodied', '/embodied/']
]

for (const [name, url] of desktop) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 }, deviceScaleFactor: 1 })
  await page.goto(`${origin}${url}`, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(450)
  await page.screenshot({ path: path.join(shotDir, `${name}.png`), animations: 'disabled' })
  await page.close()
}

const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 1,
  isMobile: true
})
await mobile.goto(`${origin}/`, { waitUntil: 'load' })
await mobile.evaluate(() => document.fonts.ready)
await mobile.waitForTimeout(400)
await mobile.screenshot({ path: path.join(shotDir, 'mobile-home.png'), animations: 'disabled' })
await mobile.close()

await browser.close()
server.close()
console.log(`captured ${desktop.length + 1} screenshots in ${shotDir}`)
