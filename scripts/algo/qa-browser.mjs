import { chromium } from 'playwright-core'
import { existsSync, mkdirSync } from 'node:fs'
import path from 'node:path'

const baseUrl = process.argv[2] || process.env.ALGO_QA_URL || 'http://127.0.0.1:4327'
const outDir = process.argv[3] || path.join(process.env.TEMP || '/tmp', 'algo-qa')
mkdirSync(outDir, { recursive: true })

function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    process.env.USERPROFILE && `${process.env.USERPROFILE}\\AppData\\Local\\ms-playwright\\chromium-1223\\chrome-win64\\chrome.exe`,
    'C:\\Users\\卒星轩\\AppData\\Local\\ms-playwright\\chromium-1223\\chrome-win64\\chrome.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe'
  ].filter(Boolean)
  return candidates.find((p) => existsSync(p))
}

const browser = await chromium.launch({
  executablePath: findChrome(),
  headless: true,
  args: ['--no-sandbox', '--disable-gpu', '--no-zygote', ...(process.env.QA_PROXY ? [`--proxy-server=${process.env.QA_PROXY}`] : [])]
})

const report = { checks: [], failures: [], errors: [] }
const check = (name, ok, detail = '') => {
  report.checks.push({ name, ok, detail })
  if (!ok) report.failures.push(`${name}: ${detail}`)
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ` — ${detail}` : ''}`)
}

async function auditOverflow(page, label) {
  const info = await page.evaluate(() => {
    const docW = document.documentElement.scrollWidth
    return { docW, innerW: window.innerWidth, overflow: docW - window.innerWidth }
  })
  check(`${label} 无横向溢出`, info.overflow <= 1, JSON.stringify(info))
}

const QA_STYLE = 'astro-dev-toolbar{display:none!important}'

async function openScene(w, h, label, urlPath, selector) {
  const context = await browser.newContext({
    serviceWorkers: 'block',
    viewport: { width: w, height: w < 500 ? h : Math.max(h, 1280) },
    deviceScaleFactor: w < 500 ? 2 : 1
  })
  const page = await context.newPage()
  page.on('pageerror', (err) => report.errors.push(`${label} pageerror: ${err.message}`))
  page.on('console', (msg) => {
    if (msg.type() === 'error') report.errors.push(`${label} console.error: ${msg.text()}`)
  })
  await page.goto(`${baseUrl}${urlPath}`, { waitUntil: 'commit', timeout: 60000 })
  await page.addStyleTag({ content: QA_STYLE }).catch(() => {})
  if (selector) await page.waitForSelector(selector, { timeout: 60000 })
  await page.waitForTimeout(500)
  await page.addStyleTag({ content: QA_STYLE }).catch(() => {})
  return { page, context }
}

async function closeScene(ctx) {
  await Promise.race([ctx.close(), new Promise((r) => setTimeout(r, 2500))]).catch(() => {})
}

async function shotLabShell(page, file) {
  await page.addStyleTag({ content: `${QA_STYLE}.alg-modebar{position:static!important}` }).catch(() => {})
  await page.evaluate(() => {
    const el = document.querySelector('[data-lab-shell]')
    if (el) window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 14)
  })
  await page.waitForTimeout(300)
  await page.screenshot({ path: path.join(outDir, file) })
}

try {
  // 1. Desktop map + drawer + lab interactions on a single page (SPA clicks only, no full reload).
  {
    const { page, context } = await openScene(1440, 1000, 'desktop', '/algo/', '.rm-node[data-id="min-stack"]')
    await page.screenshot({ path: path.join(outDir, '01-map-fold-1440.png') })
    await page.screenshot({ path: path.join(outDir, '01b-map-full-1440.png'), fullPage: true })
    await auditOverflow(page, '1440 路线图')

    await page.click('.rm-node[data-id="min-stack"]')
    await page.waitForSelector('[data-drawer].is-open')
    await page.waitForSelector('[data-drawer-notes] .dr-pattern', { timeout: 10000 })
    await page.waitForTimeout(350)
    await page.screenshot({ path: path.join(outDir, '02-drawer.png') })
    check('抽屉讲义加载完整', true)

    await page.click('[data-drawer-lab]')
    await page.waitForSelector('[data-code-list] li', { timeout: 15000 })
    await page.waitForSelector('.alg-vpanel', { timeout: 15000 })
    await page.waitForTimeout(450)
    check('从抽屉进入最小栈实验室', (await page.textContent('[data-lab-title]')).includes('最小栈'))

    await shotLabShell(page, '03-lab-cpp-minstack.png')

    const c1 = await page.textContent('[data-step-counter]')
    for (let i = 0; i < 3; i++) await page.click('[data-transport="next"]')
    const c4 = await page.textContent('[data-step-counter]')
    check('单步前进计数变化', c1 !== c4, `${c1} -> ${c4}`)

    await page.click('[data-lang-btn="py"]')
    await page.waitForTimeout(450)
    const activePy = await page.locator('.alg-code-line.is-active').count()
    check('切 Python 保持当前步并映射高亮行', activePy >= 1, `active lines=${activePy}, counter=${await page.textContent('[data-step-counter]')}`)
    await shotLabShell(page, '04-lab-py-minstack.png')
    await page.click('[data-lang-btn="cpp"]')
    await page.waitForTimeout(300)

    const lineCount = await page.locator('.alg-code-line').count()
    let jumpFound = false
    for (let i = 0; i < Math.min(lineCount, 45); i++) {
      await page.locator('.alg-code-line').nth(i).click()
      await page.waitForTimeout(50)
      if (await page.locator('[data-line-jump]').isVisible()) {
        await page.click('[data-line-next]')
        const txt2 = await page.textContent('[data-line-jump-text]')
        if (txt2 && /第 \d+ \/ [2-9]\d* 次/.test(txt2)) {
          check('点代码行循环跳转「第 k/n 次」', true, txt2)
          await shotLabShell(page, '05-line-jump.png')
          jumpFound = true
          break
        }
        await page.click('[data-line-next]')
        const txt3 = await page.textContent('[data-line-jump-text]')
        if (txt2 !== txt3) {
          check('点代码行循环跳转「第 k/n 次」', true, `${txt2} -> ${txt3}`)
          await shotLabShell(page, '05-line-jump.png')
          jumpFound = true
          break
        }
      }
    }
    if (!jumpFound) check('点代码行循环跳转「第 k/n 次」', false, '未找到多步命中的代码行')

    await page.click('[data-custom-toggle]')
    await page.fill('[data-custom-input]', 'push 9\npush 4\nmin\npop\nmin\n')
    await page.click('[data-custom-run]')
    await page.waitForFunction(() => {
      const btn = document.querySelector('[data-custom-run]')
      return btn && !btn.disabled
    }, undefined, { timeout: 60000 })
    await page.waitForTimeout(150)
    await page.keyboard.press('End')
    await page.waitForTimeout(300)
    check('自定义输入无报错提示', await page.locator('[data-custom-error]').isHidden())
    const customRes = (await page.textContent('[data-step-result] code'))?.trim()
    check('自定义输入 Worker 生成轨迹且输出正确', customRes?.replace(/\s+/g, '') === '49', `got="${customRes}"`)

    await page.click('[data-transport="next"]').catch(() => {})
    const url = new URL(page.url())
    check('实验室深链同步 URL', url.searchParams.get('view') === 'lab' && url.searchParams.get('a') === 'min-stack', url.search)
    await page.click('[data-lab-fullscreen]')
    check('全屏开启', await page.locator('[data-lab-shell].is-fullscreen').isVisible())
    await page.screenshot({ path: path.join(outDir, '05b-lab-fullscreen.png') })
    await page.keyboard.press('Escape')
    check('Esc 退出全屏', (await page.locator('[data-lab-shell].is-fullscreen').count()) === 0)

    // ClientRouter round-trip via header links (SPA transitions).
    await page.click('a.header-link[href="/writing/"]')
    await page.waitForURL('**/writing/**', { timeout: 15000 })
    await page.waitForSelector('a.header-link[href="/algo/"]')
    await page.click('a.header-link[href="/algo/"]')
    await page.waitForURL('**/algo/**', { timeout: 15000 })
    await page.waitForSelector('.rm-node[data-id="prefix-sum"]', { timeout: 15000 })
    await page.click('.rm-node[data-id="prefix-sum"]')
    await page.waitForSelector('[data-drawer].is-open')
    check('ClientRouter 离开再回来后路线图仍可交互', true)
    await closeScene(context)
  }

  // 2. Tree lab via fresh deep link.
  {
    const { page, context } = await openScene(1440, 1000, 'tree-lab', '/algo/?view=lab&a=max-depth&lang=cpp', '.alg-vpanel')
    for (let i = 0; i < 12; i++) await page.click('[data-transport="next"]')
    await page.waitForTimeout(500)
    await shotLabShell(page, '06-tree-maxdepth.png')
    await auditOverflow(page, '1440 树实验室')
    await closeScene(context)
  }

  // 3. Grid lab via fresh deep link.
  {
    const { page, context } = await openScene(1440, 1000, 'grid-lab', '/algo/?view=lab&a=grid-bfs&lang=py', '.alg-vpanel')
    for (let i = 0; i < 10; i++) await page.click('[data-transport="next"]')
    await page.waitForTimeout(400)
    await shotLabShell(page, '07-grid-bfs.png')
    await closeScene(context)
  }

  // 4. Wide 1920 map + DP lab.
  {
    const { page, context } = await openScene(1920, 1080, 'wide', '/algo/', '.rm-node')
    await page.screenshot({ path: path.join(outDir, '08-map-1920.png') })
    await closeScene(context)
  }
  {
    const { page, context } = await openScene(1920, 1080, 'wide-dp', '/algo/?view=lab&a=knapsack-01&lang=cpp', '.alg-vpanel')
    for (let i = 0; i < 9; i++) await page.click('[data-transport="next"]')
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(outDir, '09-lab-1920.png') })
    await auditOverflow(page, '1920 实验室')
    await closeScene(context)
  }

  // 5. Mobile 390 & 360.
  for (const w of [390, 360]) {
    const { page, context } = await openScene(w, 844, `mobile-${w}`, '/algo/', '.rm-node')
    await page.screenshot({ path: path.join(outDir, `10-mobile-map-${w}.png`), fullPage: w === 390 })
    await auditOverflow(page, `${w} 路线图`)
    await page.click('.rm-node[data-id="sliding-window"]')
    await page.waitForSelector('[data-drawer].is-open')
    await page.waitForTimeout(350)
    if (w === 390) await page.screenshot({ path: path.join(outDir, '11-mobile-drawer.png') })
    await closeScene(context)

    const labScene = await openScene(w, 844, `mobile-lab-${w}`, '/algo/?view=lab&a=sliding-window&lang=cpp', '.alg-vpanel')
    await labScene.page.locator('[data-lab-shell]').scrollIntoViewIfNeeded()
    await labScene.page.waitForTimeout(300)
    await labScene.page.screenshot({ path: path.join(outDir, `12-mobile-lab-${w}.png`) })
    await auditOverflow(labScene.page, `${w} 实验室`)
    await closeScene(labScene.context)
  }

  // 6. Homepage integration.
  {
    const { page, context } = await openScene(1440, 1000, 'home', '/', '#ch-algo')
    await page.locator('#ch-algo').scrollIntoViewIfNeeded()
    await page.waitForTimeout(400)
    await page.screenshot({ path: path.join(outDir, '13-home-algo-chapter.png') })
    check('首页算法章节与顶栏入口存在', (await page.locator('a.header-link[href="/algo/"]').count()) === 1)
    await auditOverflow(page, '首页')
    await closeScene(context)
  }
  // 7. Chunk-loading resilience: transient failure auto-retry, manual retry without refresh, idle prefetch.
  async function openFaultPage(label) {
    const context = await browser.newContext({
    serviceWorkers: 'block', viewport: { width: 1440, height: 1280 } })
    const page = await context.newPage()
    page.on('pageerror', (err) => report.errors.push(`${label} pageerror: ${err.message}`))
    return { context, page }
  }

  // 7a. First request for the tree chunk fails; app auto-reloads once and reopens the drawer with notes.
  {
    const { context, page } = await openFaultPage('resil-auto')
    let abortsLeft = 1
    const pattern = /^\/_astro\/tree\.[^/]+\.js$/
    await page.route((url) => pattern.test(url.pathname), async (route) => {
      if (abortsLeft > 0) {
        abortsLeft--
        await route.abort('failed')
      } else {
        await route.continue()
      }
    })
    await page.goto(`${baseUrl}/algo/`, { waitUntil: 'commit', timeout: 30000 })
    await page.waitForSelector('.rm-node[data-id="max-depth"]', { timeout: 20000 })
    await page.click('.rm-node[data-id="max-depth"]').catch(() => {})
    await page.waitForSelector('[data-drawer-notes] .dr-notes-grid', { timeout: 30000 })
    const hasRetryErr = (await page.locator('[data-notes-retry]').count()) > 0
    const drawerStillOpen = await page.locator('[data-drawer].is-open').count()
    check('分包首次断网后自动整页恢复并回到原讲义抽屉', abortsLeft === 0 && !hasRetryErr && drawerStillOpen === 1, `abortsLeft=${abortsLeft}`)
    await closeScene(context)
  }

  // 7b. First load fails and the single auto-reload also fails -> loop guard stops, manual button recovers.
  {
    const { context, page } = await openFaultPage('resil-manual')
    let abortsLeft = 2
    const pattern = /^\/_astro\/backtrack\.[^/]+\.js$/
    await page.route((url) => pattern.test(url.pathname), async (route) => {
      if (abortsLeft > 0) {
        abortsLeft--
        await route.abort('failed')
      } else {
        await route.continue()
      }
    })
    await page.goto(`${baseUrl}/algo/?view=lab&a=n-queens&lang=cpp`, { waitUntil: 'commit', timeout: 30000 })
    await page.waitForSelector('[data-lab-retry]', { timeout: 30000 })
    check('连续两次拉取失败后停止自动重载并给出恢复按钮（防死循环）', abortsLeft === 0, `abortsLeft=${abortsLeft}`)
    await page.click('[data-lab-retry]')
    await page.waitForSelector('.alg-vpanel', { timeout: 20000 })
    const counter = await page.locator('[data-step-counter]').count()
    check('点「重新加载」后直接恢复到本算法实验室', counter === 1)
    await closeScene(context)
  }

  // 7c. Idle prefetch loads all 9 main-thread group chunks in the background.
  {
    const context = await browser.newContext({
    serviceWorkers: 'block', viewport: { width: 1440, height: 1280 } })
    const page = await context.newPage()
    page.on('pageerror', (err) => report.errors.push(`prefetch pageerror: ${err.message}`))
    const seen = new Set()
    const groupRe = /^\/_astro\/(linear|stack-heap-hash|sort-string|tree|graph-base|graph-opt|backtrack|dp|greedy-math)\.[^/]+\.js$/
    page.on('request', (req) => {
      const m = new URL(req.url()).pathname.match(groupRe)
      if (m) seen.add(m[1])
    })
    await page.goto(`${baseUrl}/algo/`, { waitUntil: 'commit', timeout: 30000 })
    const deadline = Date.now() + 22000
    while (seen.size < 9 && Date.now() < deadline) {
      await page.waitForTimeout(400)
    }
    check('空闲后台预取全部 9 编分包', seen.size === 9, `warmed=${seen.size}/9`)
    await closeScene(context)
  }
} finally {
  await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 3000))])
}

console.log('\n=== QA SUMMARY ===')
console.log(`checks=${report.checks.length} failures=${report.failures.length} runtimeErrors=${report.errors.length}`)
if (report.errors.length) console.log('ERRORS:\n' + report.errors.slice(0, 20).join('\n'))
if (report.failures.length) {
  console.log('FAILURES:\n' + report.failures.join('\n'))
  process.exit(1)
} else if (report.errors.length) {
  process.exit(2)
}
process.exit(0)
