/**
 * 本地视觉自检：启动一个只读静态服务器（模拟 /resume/ 挂载路径），
 * 用系统 Edge/Chrome 截图四套模板，输出到工作区 shots/ 目录。
 * 仅用于开发验证，不参与站点构建。
 *   node scripts/visual-check.mjs
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../../public')
const shots = path.resolve(here, '../../shots')
fs.mkdirSync(shots, { recursive: true })

const mime = {
  '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.svg': 'image/svg+xml',
  '.json': 'application/json', '.png': 'image/png'
}

const server = http.createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0])
  let file = path.join(root, url)
  if (!file.startsWith(root)) { res.writeHead(403).end(); return }
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
  if (!fs.existsSync(file)) { res.writeHead(404).end('not found'); return }
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})

await new Promise((resolve) => server.listen(4173, '127.0.0.1', resolve))

const executablePath = process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
const browser = await chromium.launch({ executablePath, headless: true })
const page = await browser.newPage({ viewport: { width: 1680, height: 1050 }, deviceScaleFactor: 1 })
const errors = []
page.on('pageerror', (error) => errors.push(error.message))
page.on('console', (message) => { if (message.type() === 'error') errors.push(message.text()) })

await page.goto('http://127.0.0.1:4173/resume/', { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
await page.waitForTimeout(600)
await page.screenshot({ path: path.join(shots, 'resume-default.png') })

await page.getByRole('button', { name: /外观与排版/ }).click()
for (const [name, file] of [
  ['精英经典', 'resume-executive.png'],
  ['现代科技', 'resume-modern.png'],
  ['瑞士网格', 'resume-swiss.png'],
  ['极简美学', 'resume-editorial.png']
]) {
  await page.locator('.template-card', { hasText: name }).click()
  await page.waitForTimeout(350)
  await page.screenshot({ path: path.join(shots, file) })
}

console.log(JSON.stringify({ errors, shots }, null, 2))
await browser.close()
server.close()
