import path from 'node:path'
import fs from 'node:fs'
import os from 'node:os'
import esbuild from 'esbuild'
import { chromium } from 'playwright-core'

const root = process.cwd()
const tmpOut = path.join(os.tmpdir(), `library-plate-og-${Date.now()}.mjs`)
await esbuild.build({
  entryPoints: [path.join(root, 'src/lib/library-plate.ts')],
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile: tmpOut,
  logLevel: 'silent'
})
const { pathToFileURL } = await import('node:url')
const { buildLibraryPlateSvg } = await import(pathToFileURL(tmpOut).href)
fs.rmSync(tmpOut, { force: true })

function findChrome() {
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ]
  for (const p of candidates) if (fs.existsSync(p)) return p
  throw new Error('Chrome or Edge not found')
}

const plateSvg = `<svg viewBox="0 0 760 660" width="404" height="351" xmlns="http://www.w3.org/2000/svg">${buildLibraryPlateSvg('libog')}</svg>`

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.local/instrument-serif/400.css">
<link rel="stylesheet" href="https://fonts.local/instrument-serif/400-italic.css">
<link rel="stylesheet" href="https://fonts.local/noto-serif-sc/400.css">
<link rel="stylesheet" href="https://fonts.local/noto-serif-sc/600.css">
<link rel="stylesheet" href="https://fonts.local/jetbrains-mono/400.css">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body { width: 1200px; height: 630px; overflow: hidden; background: #f3efe7; }
  .card { position: relative; width: 1200px; height: 630px; padding: 52px 60px; border: 1.4px solid #2a241b; outline: 0.5px solid rgba(42,36,27,.65); outline-offset: -6px; }
  .eyebrow { font-family: 'JetBrains Mono', monospace; font-size: 13px; letter-spacing: 2.6px; color: #b73519; }
  h1 { margin-top: 26px; font-family: 'Noto Serif SC', serif; font-weight: 600; font-size: 50px; line-height: 1.25; color: #151512; letter-spacing: 1px; }
  .latin { margin-top: 12px; font-family: 'Instrument Serif', serif; font-style: italic; font-size: 28px; color: #6e6250; }
  .rule { width: 630px; height: 1px; background: #2a241b; margin-top: 22px; opacity: 0.8; }
  .stats { display: flex; gap: 48px; margin-top: 20px; }
  .num { font-family: 'Instrument Serif', serif; font-style: italic; font-size: 66px; line-height: 1; color: #b73519; display: inline-block; vertical-align: baseline; margin-right: 12px; }
  .num.ink { color: #151512; }
  .cap { font-family: 'Noto Serif SC', serif; font-size: 18px; color: #2a241b; vertical-align: baseline; }
  .sub { margin-top: 10px; font-family: 'Noto Serif SC', serif; font-size: 13.5px; color: #514c42; }
  .bullets { margin-top: 24px; padding-top: 18px; border-top: 1px solid rgba(42,36,27,.28); width: 630px; font-family: 'Noto Serif SC', serif; font-size: 15px; color: #2a241b; line-height: 2.05; }
  .sq { display: inline-block; width: 10px; height: 10px; background: #b73519; margin-right: 11px; vertical-align: 1px; }
  .url { position: absolute; left: 60px; bottom: 42px; font-family: 'Instrument Serif', serif; font-style: italic; font-size: 23px; color: #6e6250; }
  .plate { position: absolute; right: 60px; top: 96px; width: 424px; height: 440px; background: #f5efe1; border: 1px solid #2a241b; display: flex; align-items: center; justify-content: center; }
</style>
</head>
<body>
  <div class="card">
    <div class="eyebrow">TABULA BIBLIOTHECAE · 15 CONVENTUS</div>
    <h1>十五个顶会，一册可查原典</h1>
    <div class="latin">Index librorum, schedae selectae &amp; annus per annus.</div>
    <div class="rule"></div>
    <div class="stats">
      <div>
        <div><span class="num">15</span><span class="cap">AI 顶会全量收录</span></div>
        <div class="sub">NeurIPS · ICML · ICLR · CVPR · ACL …</div>
      </div>
      <div>
        <div><span class="num ink">A / B</span><span class="cap">CCF 七版等级</span></div>
        <div class="sub">Best / Outstanding / Oral 严格标注</div>
      </div>
    </div>
    <div class="bullets">
      <div><span class="sq"></span>PDF 直读与下载 · BibTeX 导出 · 星标收藏</div>
      <div><span class="sq"></span>独立数据仓每日 GitHub Actions 自动更新</div>
    </div>
    <div class="url">hhxpoint.github.io/library/</div>
    <div class="plate">${plateSvg}</div>
  </div>
</body>
</html>`

const browser = await chromium.launch({
  executablePath: findChrome(),
  args: ['--disable-features=CDPScreenshotNewSurface', '--no-sandbox']
})
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  await page.route('https://fonts.local/**', async (route) => {
    const rel = route.request().url().replace('https://fonts.local/', '')
    const filePath = path.join(root, 'node_modules/@fontsource', rel)
    if (!fs.existsSync(filePath)) return route.fulfill({ status: 404, body: '' })
    const mime = filePath.endsWith('.css') ? 'text/css; charset=utf-8' : 'font/woff2'
    return route.fulfill({ status: 200, contentType: mime, body: fs.readFileSync(filePath) })
  })
  await page.setContent(html, { waitUntil: 'load' })
  await page.evaluate(() => document.fonts.ready)
  const out = path.join(root, 'public/og/library.png')
  await page.screenshot({ path: out, type: 'png' })
  console.log('wrote', out, fs.statSync(out).size, 'bytes')
} finally {
  await browser.close()
}
