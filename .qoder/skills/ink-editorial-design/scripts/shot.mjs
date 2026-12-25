#!/usr/bin/env node
// Real-browser visual QA helper: screenshots, overflow check, print-emulation measurement, PDF export.
// Resolves playwright-core from --cwd (target project) so it works even when installed globally as a skill.
//
// Examples:
//   node shot.mjs --url http://127.0.0.1:4321/about/ --out D:/tmp/about
//   node shot.mjs --url http://127.0.0.1:4321/ --out D:/tmp/m --width 390 --height 844 --dpr 2 --full
//   node shot.mjs --url http://127.0.0.1:4321/about/ --out D:/tmp/p --selector .arbor-svg --selector .prism-svg
//   node shot.mjs --url http://127.0.0.1:4321/about/ --out D:/tmp/pp --measure-print
//   node shot.mjs --url http://127.0.0.1:4321/about/ --out D:/tmp/p --pdf D:/tmp/page.pdf

import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'

function parseArgs(argv) {
  const out = { selectors: [], width: 1440, height: 1000, dpr: 1, wait: 400 }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    const next = () => argv[++i]
    if (a === '--url') out.url = next()
    else if (a === '--out') out.out = next()
    else if (a === '--width') out.width = Number(next())
    else if (a === '--height') out.height = Number(next())
    else if (a === '--dpr') out.dpr = Number(next())
    else if (a === '--wait') out.wait = Number(next())
    else if (a === '--cwd') out.cwd = next()
    else if (a === '--chrome') out.chrome = next()
    else if (a === '--selector') out.selectors.push(...next().split(',').map((s) => s.trim()).filter(Boolean))
    else if (a === '--full') out.full = true
    else if (a === '--pdf') out.pdf = next()
    else if (a === '--paper') out.paper = next()
    else if (a === '--prefer-css-page-size') out.preferCssPageSize = true
    else if (a === '--print-media') out.printMedia = true
    else if (a === '--measure-print') out.measurePrint = true
    else if (a === '--hide') out.hide = next()
    else if (a === '--help') out.help = true
  }
  return out
}

const args = parseArgs(process.argv.slice(2))
if (args.help || !args.url) {
  console.log(`Usage: node shot.mjs --url <url> --out <prefix> [--width 1440 --height 1000 --dpr 1] [--full]
  [--selector css1 --selector css2] [--pdf file.pdf] [--print-media] [--measure-print] [--hide css] [--cwd projectDir] [--chrome chromeExe]`)
  process.exit(args.help ? 0 : 1)
}

function findPlaywright(cwd) {
  const bases = [
    path.resolve(cwd || process.cwd(), 'package.json'),
    path.resolve(process.cwd(), 'package.json'),
  ]
  for (const b of bases) {
    try {
      return createRequire(b)('playwright-core')
    } catch {}
  }
  throw new Error('Cannot resolve "playwright-core". Pass --cwd <project with playwright-core installed> or install it there (npm i -D playwright-core).')
}

function findChrome(explicit) {
  const candidates = [
    explicit,
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  ].filter(Boolean)
  for (const p of candidates) {
    if (fs.existsSync(p)) return p
  }
  return undefined
}

function pdfPageCount(file) {
  const buf = fs.readFileSync(file)
  const txt = buf.toString('latin1')
  const m = txt.match(/\/Type\s*\/Pages[\s\S]{0,200}?\/Count\s+(\d+)/)
  return m ? Number(m[1]) : null
}

const main = async () => {
  let chromium
  try {
    const pw = findPlaywright(args.cwd)
    chromium = pw.chromium
  } catch (e) {
    console.error(`ERROR: ${e.message}`)
    process.exit(1)
  }

  const prefix = path.resolve(args.out || 'shot')
  fs.mkdirSync(path.dirname(prefix), { recursive: true })

  const browser = await chromium.launch({
    executablePath: findChrome(args.chrome),
    headless: true,
    args: ['--disable-dev-shm-usage', '--disable-features=CDPScreenshotNewSurface'],
  })
  try {
    const page = await browser.newPage({
      viewport: { width: args.measurePrint ? 794 : args.width, height: args.measurePrint ? 1123 : args.height },
      deviceScaleFactor: args.dpr,
    })
    const errs = []
    page.on('pageerror', (e) => errs.push(e.message))

    if (args.printMedia || args.measurePrint) await page.emulateMedia({ media: 'print' })
    let resp = null
    if (args.url.startsWith('file://') && args.url.toLowerCase().endsWith('.svg')) {
      const { fileURLToPath } = await import('node:url')
      const svg = fs.readFileSync(fileURLToPath(args.url), 'utf8')
      await page.setContent(`<!doctype html><html><body style="margin:0">${svg}</body></html>`, { waitUntil: 'load', timeout: 30000 })
    } else {
      try {
        resp = await page.goto(args.url, { waitUntil: 'load', timeout: 45000 })
      } catch (e) {
        throw new Error(`page.goto failed for ${args.url} (${e.message.split('\n')[0]}). Is the dev/static server running? Use waitUntil 'load', never 'networkidle'.`)
      }
    }
    await page.addStyleTag({
      content: `astro-dev-toolbar{display:none!important} html{scroll-behavior:auto!important} ${args.hide ? `${args.hide}{display:none!important}` : ''}`,
    })
    await page.evaluate(() => document.fonts.ready)
    await page.waitForTimeout(args.wait)

    const audit = await page.evaluate(() => {
      const vw = window.innerWidth
      const overflowPx = document.documentElement.scrollWidth - vw
      const offenders = []
      if (overflowPx > 0) {
        const els = document.querySelectorAll('body *')
        for (const el of els) {
          if (offenders.length >= 12) break
          if (el instanceof SVGElement || el.closest('svg')) continue
          let p = el.parentElement
          let inScroller = false
          while (p && p !== document.body) {
            const cs = getComputedStyle(p)
            if (cs.overflowX === 'auto' || cs.overflowX === 'scroll' || cs.overflowX === 'hidden') {
              if (p.scrollWidth > p.clientWidth + 1) { inScroller = true; break }
            }
            p = p.parentElement
          }
          if (inScroller) continue
          const r = el.getBoundingClientRect()
          if (r.right > vw + 1 || r.left < -1) {
            const cls = typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : ''
            offenders.push(`${el.tagName.toLowerCase()}${cls} [${Math.round(r.left)},${Math.round(r.right)}]`)
          }
        }
      }
      return { innerWidth: vw, overflowPx, offenders, title: document.title }
    })

    if (args.measurePrint) {
      await page.evaluate(() => window.scrollTo(0, 0))
      const m = await page.evaluate(() => {
        const pageH = (297 * 96) / 25.4 - (2 * 13 * 96) / 25.4 // exact A4 height minus 13mm top+bottom margins = 1024.25px
        const h = (sel) => Array.from(document.querySelectorAll(sel)).map((el) => {
          const r = el.getBoundingClientRect()
          return { sel, top: +r.top.toFixed(1), height: +r.height.toFixed(1), bottom: +r.bottom.toFixed(1) }
        })
        const sels = ['.about-hero', '.about-chapter', '.about-skills', '.about-now', '.colophon', 'main > section', 'main > *']
        const found = sels.flatMap(h)
        const uniq = []
        const seen = new Set()
        for (const x of found) {
          if (!seen.has(x.sel + ':' + x.top)) { seen.add(x.sel + ':' + x.top); uniq.push(x) }
        }
        return { printableHeightPx: +pageH.toFixed(2), approxPagesByFlow: +(document.documentElement.scrollHeight / pageH).toFixed(2), blocks: uniq.slice(0, 30) }
      })
      console.log('print-measure:', JSON.stringify(m))
    }

    if (!args.measurePrint) {
      await page.screenshot({ path: `${prefix}.png`, animations: 'disabled' })
      if (args.full) await page.screenshot({ path: `${prefix}-full.png`, fullPage: true, animations: 'disabled' })
      for (let i = 0; i < args.selectors.length; i++) {
        const sel = args.selectors[i]
        const loc = page.locator(sel).first()
        if ((await loc.count()) === 0) {
          console.log(`selector missing: ${sel}`)
          continue
        }
        await loc.scrollIntoViewIfNeeded()
        await page.waitForTimeout(120)
        await loc.screenshot({ path: `${prefix}-sel${i + 1}.png`, animations: 'disabled' })
      }
      if (args.pdf) {
        // Never call page.emulateMedia({ media: 'print' }) on the PDF page: Chromium then rasterizes
        // every page into repeated bitmaps (35-50 MB). Native page.pdf() applies print media and
        // fires beforeprint/afterprint on its own; use a fresh unpoisoned page (also isolates --print-media).
        const pdfPage = await browser.newPage({ viewport: { width: 1440, height: 1000 } })
        await pdfPage.goto(args.url, { waitUntil: 'load', timeout: 45000 })
        await pdfPage.addStyleTag({ content: 'astro-dev-toolbar{display:none!important} html{scroll-behavior:auto!important}' })
        await pdfPage.evaluate(async () => {
          for (const img of document.querySelectorAll('img')) img.loading = 'eager'
          const h = document.documentElement.scrollHeight
          for (let y = 0; y < h; y += 600) {
            window.scrollTo(0, y)
            await new Promise((r) => setTimeout(r, 30))
          }
          window.scrollTo(0, 0)
          await document.fonts.ready
          await Promise.all(Array.from(document.querySelectorAll('img')).map((img) => (img.complete ? img.decode().catch(() => {}) : new Promise((r) => { img.onload = r; img.onerror = r }))))
        })
        await pdfPage.waitForTimeout(args.wait)
        await pdfPage.pdf({
          path: args.pdf,
          format: args.paper || 'A4',
          printBackground: true,
          preferCSSPageSize: !!args.preferCssPageSize,
        })
        console.log('pdf:', JSON.stringify({ path: args.pdf, pages: pdfPageCount(args.pdf), bytes: fs.statSync(args.pdf).size }))
        await pdfPage.close()
      }
    }

    console.log('audit:', JSON.stringify({
      status: resp ? resp.status() : null,
      ...audit,
      pageerrors: errs.slice(0, 10),
      savedPrefix: args.measurePrint ? null : prefix,
    }))
  } finally {
    await browser.close()
  }
}

main().catch((e) => {
  console.error(`ERROR: ${e && e.message ? e.message.split('\n')[0] : String(e)}`)
  process.exit(1)
})
