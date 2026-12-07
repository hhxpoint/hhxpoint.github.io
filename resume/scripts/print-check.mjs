/**
 * 打印链路自检：用系统浏览器按 print 媒体生成 PDF，并用 pdfjs 提取文字，
 * 验证导出的是矢量文本（而非图片截图）。开发依赖：playwright-core、pdfjs-dist（--no-save）。
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright-core'
import { getDocument } from 'pdfjs-dist/legacy/build/pdf.mjs'

const here = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(here, '../../public')
const shots = path.resolve(here, '../../shots')
const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' }

const server = http.createServer((req, res) => {
  let file = path.join(root, decodeURIComponent((req.url || '/').split('?')[0]))
  if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html')
  if (!fs.existsSync(file)) { res.writeHead(404).end(); return }
  res.writeHead(200, { 'Content-Type': mime[path.extname(file)] || 'application/octet-stream' })
  fs.createReadStream(file).pipe(res)
})
await new Promise((resolve) => server.listen(4174, '127.0.0.1', resolve))

const browser = await chromium.launch({
  executablePath: process.env.EDGE_PATH || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  headless: true
})
const page = await browser.newPage({ viewport: { width: 1680, height: 1050 } })
await page.goto('http://127.0.0.1:4174/resume/', { waitUntil: 'networkidle' })
await page.evaluate(() => document.fonts.ready)
await page.addStyleTag({ content: '@page { size: A4; margin: 0; }' })
await page.emulateMedia({ media: 'print' })
const pdfPath = path.join(shots, 'resume-print.pdf')
await page.pdf({ path: pdfPath, printBackground: true, preferCSSPageSize: true })

const data = new Uint8Array(fs.readFileSync(pdfPath))
const pdf = await getDocument({ data, useSystemFonts: true }).promise
const texts = []
for (let i = 1; i <= pdf.numPages; i++) {
  const pageObj = await pdf.getPage(i)
  const content = await pageObj.getTextContent()
  texts.push(content.items.map((item) => item.str).join(''))
}
const all = texts.join('\n')
const report = {
  pages: pdf.numPages,
  bytes: data.length,
  hasName: all.includes('陈亦然'),
  hasMetric: all.includes('48 万') || all.includes('78%'),
  pageStarts: texts.map((text) => text.slice(0, 90))
}
console.log(JSON.stringify(report, null, 2))
await browser.close()
server.close()
if (!report.hasName || !report.hasMetric) process.exitCode = 1
