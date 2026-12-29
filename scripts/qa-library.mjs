import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright-core'

const root = process.cwd()
const dist = path.join(root, 'dist')
const outDir = process.argv[2] || path.join(os_tmp(), 'bibliotheca-qa')
function os_tmp() {
  return process.env.TEMP || 'D:/tmp'
}
fs.mkdirSync(outDir, { recursive: true })

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ico': 'image/x-icon',
  '.ics': 'text/calendar'
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url || '/', 'http://localhost')
  let p = decodeURIComponent(u.pathname)
  if (p.endsWith('/')) p += 'index.html'
  const fp = path.resolve(dist, '.' + p)
  if (!fp.startsWith(dist)) {
    res.writeHead(403).end()
    return
  }
  fs.stat(fp, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404 ' + p)
      return
    }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(fp)] || 'application/octet-stream' })
    fs.createReadStream(fp).pipe(res)
  })
})

await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const port = server.address().port
const base = `http://127.0.0.1:${port}`
console.log('serving dist on', base)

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

const proxyServer = process.env.QA_PROXY || 'http://127.0.0.1:7897'
const browser = await chromium.launch({
  executablePath: findChrome(),
  proxy: proxyServer ? { server: proxyServer, bypass: 'localhost,127.0.0.1' } : undefined,
  args: ['--disable-features=CDPScreenshotNewSurface', '--no-sandbox']
})

const report = { viewports: [], interactions: {}, pdf: {} }
try {
  for (const [w, h] of [
    [1920, 1080],
    [1440, 1000],
    [390, 844],
    [360, 800]
  ]) {
    const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: w < 500 ? 2 : 1 })
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    const failedReqs = []
    page.on('requestfailed', (r) => { const err = r.failure()?.errorText || ''; if (!err.includes('ERR_ABORTED')) failedReqs.push(r.url() + ' ' + err) })
    await page.goto(`${base}/library/`, { waitUntil: 'load' })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(1500)
    const audit = await page.evaluate(() => {
      const overflowPx = document.documentElement.scrollWidth - window.innerWidth
      const navLinks = Array.from(document.querySelectorAll('.site-header a')).map((a) => a.getAttribute('href'))
      const libNav = Array.from(document.querySelectorAll('a')).filter((a) => a.getAttribute('href') === '/library/')
      const cta = document.querySelector('.lib-hero-ctas .lib-btn--solid') || document.querySelector('.lib-hero-ctas a')
      const ctaRect = cta ? cta.getBoundingClientRect() : null
      return {
        overflowPx,
        pageTitle: document.title.slice(0, 30),
        libNavCount: libNav.length,
        navHrefsSample: Array.from(new Set(navLinks)).slice(0, 12),
        ctaRight: ctaRect ? Math.round(ctaRect.right) : null,
        innerWidth: window.innerWidth,
        ctaColor: cta ? getComputedStyle(cta).color : null,
        ctaBg: cta ? getComputedStyle(cta).backgroundColor : null,
        commit: document.getElementById('lib-root')?.getAttribute('data-commit')?.slice(0, 10),
        urlAfterInit: location.pathname + location.search
      }
    })
    await page.screenshot({ path: path.join(outDir, `hero-${w}.png`) })
    if (w === 1440) {
      for (const [name, sel] of [
        ['plate', '.lib-plate-wrap, .lib-hero-grid'],
        ['dossier', '#dossier'],
        ['bench', '#repertorium'],
        ['matrix', '#tabula']
      ]) {
        const loc = page.locator(sel).first()
        if (await loc.count()) await loc.screenshot({ path: path.join(outDir, `sec-${name}.png`) })
      }
    }
    if (w === 390) await page.screenshot({ path: path.join(outDir, 'mobile-full-390.png'), fullPage: true })
    report.viewports.push({ w, h, errors, failedReqs: failedReqs.slice(0, 8), ...audit })
    await page.close()
  }

  // Interaction E2E at 1440
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
  const iErrors = []
  page.on('pageerror', (e) => iErrors.push(String(e)))
  await page.goto(`${base}/library/`, { waitUntil: 'load' })
  // Wait until all shards loaded or 150s timeout
  const t0 = Date.now()
  while (Date.now() - t0 < 150000) {
    const pct = (await page.locator('#lib-load-pct').textContent()) || ''
    const m = pct.match(/(\d+)\s*\/\s*(\d+)/)
    if (m && Number(m[1]) >= Number(m[2]) && Number(m[2]) > 0) break
    await page.waitForTimeout(2000)
  }
  report.interactions.progress = await page.locator('#lib-load-pct').textContent()
  report.interactions.status = await page.locator('#lib-load-status').textContent()
  report.interactions.summary = await page.locator('#lib-result-summary').textContent()
  report.interactions.awardChips = await page.locator('#lib-aw-pills .lib-pill-btn').count()

  await page.fill('#lib-q', '"neural" radiance')
  await page.waitForTimeout(800)
  report.interactions.searchCount = await page.locator('#lib-results .lib-pcard').count()
  report.interactions.searchSummary = await page.locator('#lib-result-summary').textContent()

  await page.click('#lib-reset')
  await page.click('[data-aw-preset="bestout"]')
  await page.waitForTimeout(800)
  report.interactions.bestOutCards = await page.locator('#lib-results .lib-pcard').count()
  report.interactions.bestOutFirstTag = await page.locator('#lib-results .lib-pcard .lib-tag--aw').first().textContent()

  await page.click('#lib-reset')
  await page.waitForTimeout(400)
  await page.locator('#lib-results .lib-pcard [data-bib-open]').first().click()
  report.interactions.bibModalVisible = await page.locator('#lib-bib-modal').isVisible()
  report.interactions.bibSample = (await page.locator('#lib-bib-modal-pre').textContent())?.slice(0, 120)
  await page.click('#lib-bib-close')

  await page.locator('#lib-results .lib-pcard [data-star-toggle]').first().click()
  report.interactions.starCount = await page.locator('#lib-star-count').textContent()

  await page.locator('#lib-results .lib-pcard [data-abs-toggle]').first().click()
  await page.waitForTimeout(4000)
  report.interactions.absTextLen = (await page.locator('#lib-results .lib-pcard [data-abs-holder]').first().textContent())?.length

  await page.screenshot({ path: path.join(outDir, 'bench-interaction.png') })
  report.interactions.errors = iErrors

  // Cross-page navigation from /papers/ clicking real nav link
  console.log('[qa] cross-page nav from /papers/')
  await page.close({ runBeforeUnload: false })
  const withTimeout = (p, ms, label) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(new Error(`timeout: ${label}`)), ms))])
  const p2 = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await p2.goto(`${base}/papers/`, { waitUntil: 'load' })
  const navLink = p2.locator('a[href="/library/"]').first()
  report.interactions.papersNavHrefFound = (await navLink.count()) > 0
  await navLink.click()
  await p2.waitForURL('**/library/')
  report.interactions.afterClickUrl = p2.url()
  await p2.close()

  const p3 = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  await p3.goto(`${base}/work/`, { waitUntil: 'load' })
  const wLink = p3.locator('.site-header a[href="/library/"]').first()
  report.interactions.workNavHrefFound = (await wLink.count()) > 0
  if (report.interactions.workNavHrefFound) {
    await wLink.click()
    await p3.waitForURL('**/library/')
    report.interactions.afterWorkClickUrl = p3.url()
  }
  await p3.close()
  console.log('[qa] pdf export')

  // A4 PDF on a brand-new page (never emulateMedia)
  const pdfPage = await withTimeout(browser.newPage(), 30000, 'pdf newPage')
  await pdfPage.goto(`${base}/library/`, { waitUntil: 'load', timeout: 30000 })
  await withTimeout(pdfPage.evaluate(() => document.fonts.ready), 20000, 'fonts.ready')
  await pdfPage.waitForTimeout(3000)
  const pdfPath = path.join(outDir, 'library.pdf')
  await withTimeout(pdfPage.pdf({ path: pdfPath, format: 'A4', preferCSSPageSize: false, printBackground: true, timeout: 90000 }), 100000, 'pdf()')
  report.pdf.bytes = fs.statSync(pdfPath).size
  report.pdf.path = pdfPath
  await pdfPage.close()

  fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report, null, 2))
} catch (err) {
  console.error('QA FAILED:', err)
  process.exitCode = 1
} finally {
  try { await browser.close() } catch {}
  server.close()
}
