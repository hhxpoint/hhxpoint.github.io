# 真实浏览器自比闭环、打印分页与移动端验收（QA / Print / Mobile）

**铁律：没有亲眼看过真实浏览器截图/PDF 并和参考图逐项对比，就不算做完。** 代码审查、`tsc` 通过、DOM 存在都不能证明「好看」。

## 1. Playwright 截图闭环纪律

### 工具脚本 `scripts/shot.mjs`
在项目根目录（或传 `--cwd <项目根>`）运行，脚本通过 `createRequire(package.json)` 解析项目里的 `playwright-core`，用本机 Chrome/Edge（默认依次探测 `C:/Program Files/Google/Chrome/Application/chrome.exe`、`(x86)`、Edge，或 `--chrome` / `CHROME_PATH` 指定）。

常用命令：
```bash
# 桌面整页 + 指定图版局部截图 + 溢出与报错审计
node scripts/shot.mjs --url http://127.0.0.1:4321/about/ --out D:/tmp/about --selector .arbor-svg --selector .prism-svg

# 移动端 390（dpr 2）+ 全页长截图
node scripts/shot.mjs --url http://127.0.0.1:4321/ --out D:/tmp/m390 --width 390 --height 844 --dpr 2 --full

# 打印仿真下测量各章节高度（不改屏幕宽度文件，输出 printableHeightPx 与每块 top/bottom/height）
node scripts/shot.mjs --url http://127.0.0.1:4321/about/ --out D:/tmp/x --measure-print

# 导出 A4 PDF（默认 format A4 + printBackground + preferCSSPageSize false，正确应用 CSS @page margin）
node scripts/shot.mjs --url http://127.0.0.1:4321/about/ --out D:/tmp/p --pdf D:/tmp/about.pdf

# 若页面自己写了完整 @page { size: ... } 并希望按它走，再显式加 --prefer-css-page-size
```

### 为什么脚本内置这些设置（每一条都踩过坑）
- **`waitUntil: 'load'` 而不是 `'networkidle'`**：本地 dev server 有 Vite HMR WebSocket 与持续轮询，`networkidle` 极易超时或拖慢 10 倍。
- **注入 `astro-dev-toolbar{display:none!important} html{scroll-behavior:auto!important}`**：不隐藏 dev 工具栏，截图右下角多个 Astro 徽标；不禁平滑滚动，`scrollIntoView` 在截图瞬间还在动画中途导致拍歪。
- **`await page.evaluate(() => document.fonts.ready)` + 短 `waitForTimeout`**：中文衬线/毛笔体未加载完时截图，行宽和断行全假。
- **`screenshot({ animations: 'disabled' })`**：冻结入场 CSS 动画在终态，避免拍到半透明半成品。
- **本地 `.svg` 文件直接 `goto` 会超时**：Chrome 对顶层 `.svg` 文档的 `load` 处理特殊；脚本已自动读文件内联进 HTML `<body>` 再 `setContent`，顺便让 `--selector` 能选中 SVG 内部节点。
- **PDF 纸型坑**：`@page` 只写 `margin: 13mm` 没写 `size` 时，`preferCSSPageSize: true` 会让纸型回退到 Letter（短 17.6mm），同一份 CSS 从 3 页变 4 页。所以脚本默认 `format: 'A4', preferCSSPageSize: false`。
- **PDF 导出绝不在 `pdf()` 前调 `emulateMedia({ media: 'print' })`**：原生 `page.pdf()` 自己会切到 print 媒体并触发 `beforeprint`/`afterprint`；一旦先调 `emulateMedia('print')`（即使之后再调回 `'screen'`），该页面之后的 `page.pdf()` 会被 Chromium 整页光栅化成每页重复的 `846×1241` RGB+SMask 位图（一份 5 页 PDF 从 0.6 MB 膨胀到 35–50 MB）。因此 `shot.mjs` 在 `--pdf` 时另开一个从未调用过 `emulateMedia` 的干净页面（同时兼容同命令里的 `--measure-print`/`--print-media`），预载懒图与字体后再 `page.pdf()`。
- **Windows 无头 Chrome 连拍崩溃**：Chrome 默认开启 `--enable-features=CDPScreenshotNewSurface`，在 Windows headless 下连续 `locator.screenshot()` / hover / `page.pdf` 时极易让整个浏览器进程直接退出（报 `Target page, context or browser has been closed` / `browser disconnected`），看起来像页面 JS 崩溃但其实业务 JS 完全无辜。`scripts/shot.mjs` 已内置 `args: ['--disable-dev-shm-usage', '--disable-features=CDPScreenshotNewSurface']`；自己手写 Playwright 脚本或改项目 `scripts/capture.mjs` 时也必须带上这两个参数。
- **执行顺序隔离**：先完成所有 Edit/Write 工具调用，在**下一个独立 Bash 调用**里跑截图/PDF 脚本。绝不把「改 CSS 的 Edit」和「生成 PDF 的 Bash」放在同一个并行工具批次里——Bash 可能先执行，拍到旧代码。
- 截图/测试产物放系统临时目录（如 `D:\TEMP\...`），**不要**留在仓库工作区里被误提交。

### 怎么辨别「页面真越界」和「截图伪影」
1. `shot.mjs` 会输出 `audit.overflowPx = document.documentElement.scrollWidth - innerWidth` 和 `offenders` 列表（已排除 SVG 元素与位于 `overflow-x: auto/scroll/hidden` 容器内的子元素——例如 `.arbor-inner` 横向滑动图版容器内部超宽是设计预期，不算页面横向滚动）。
2. 用 `locator.screenshot()` 拍包含 `position: fixed` / `sticky` 元素的区域时，Playwright 多段拼接截图常把吸顶头、浮动按钮重复印在同一局部图上，或把屏幕顶部的 skip-link 拍进来。
   - 验证方法：在 `page.evaluate` 里查该元素的 `getBoundingClientRect()` 与 `document.activeElement`（如 `.skip-link` 未聚焦时 `rect.top ≈ -50`、`rect` 在视口外，就是正常的隐藏态），并用整页 `page.screenshot()` 复核。
   - 别因为 `locator.screenshot()` 的拼接伪影去乱改正常 CSS。
3. `overflowPx === 0` 不代表按钮没被裁：按钮放在 `overflow-x: auto` 的 flex 行里，容器自己滚动、页面 `scrollWidth` 不变，但「导出 PDF」按钮右侧在首屏被裁掉一半。检查 CTA 的 `getBoundingClientRect().right <= innerWidth`。

### 自比迭代清单（每次截图后按顺序问）
1. **构图与重心**：左右是否平衡？中间有没有一条尴尬的空白竖沟？主体是否够大、占据视觉锚点（图版宽度和文字栏宽度比例是否协调）？
2. **纸墨关系**：图版与页面背景色差是否舒服？纸色遮挡（树枝交界处）用的色值是否和图版底色完全一致（不一致会露出明显补丁色块）？
3. **排线质感**：暗部是否有体积层次，还是灰蒙蒙一片/梳齿感？轮廓线交接处有没有封口横刺、断缝、悬空叶柄？
4. **字体与字号层级**：拉丁斜体、中文正立衬线、mono 眉题、朱砂手写批注是否各归其位？枝头标签是否被树枝排线穿过（加 `paint-order:stroke` 纸色描边）？
5. **朱砂克制度**：红是不是太多了？每处红是不是都有「批注/强调/印章」的理由？
6. **细节落点**：箭头尖是否真的指向被批注的细节，还是指到空气里？`ramus I` 标签是否紧贴本列标题，还是跑到上一列尾巴上（用 `justify-content: flex-start; gap: 8px` 而不是 `space-between`）？

一般迭代 3–6 轮达到可交付水准。每一轮只改最刺眼的 2–4 个问题，改完重拍对比。

## 2. A4 打印 CSS：定点分页方法论

适用：个人档案页（About / CV）、作品说明书等需要「打印本页 / 存为 PDF」的页面。

### 基础规则
```css
@page { margin: 13mm 13mm; }

@media print {
  html, body { background: #fff !important; min-height: 0 !important; }
  body::after { display: none !important; } /* 关掉屏幕端纸纹固定层，否则 PDF 露灰底 */
  .site-header, .site-footer, .print-hide, .skip-link { display: none !important; }
  .page-shell { background: #fff !important; padding-bottom: 0; }
}
```
- **`html` 背景一定要改成白**：只改 `body` 背景为白时，最后一页正文结束后的剩余空间会露出 `html` 的米色背景，形成一块突兀的大米色块（真实踩坑）。
- 纸张几何：A4 高 `297mm = 1122.52px`，13mm 上下边距共 `98.27px`，**单页可打印高度精确为 `1024.25px`**。页眉页脚默认不输出（Playwright `displayHeaderFooter` 默认 false；若用户浏览器手动勾选页眉页脚，底部留白需更宽裕，所以分页预算控制在 **≤ 960px/页**，不要顶着 1024px 塞满）。

### 定点分页步骤（比全靠 CSS 自动断页稳得多）
1. 用 `shot.mjs --measure-print`（内部把视口设为 `794×1123` 并 `emulateMedia({ media: 'print' })`）量出各章节自然流高度和 `top/bottom`。
2. 按章节语义组合成 2–3 页，给每组起始章节加**显式分页**：
   - 第 1 页：Hero + Why（不强制 `break-before`，自然开头）
   - 第 2 页：Experience + Principles → 给 experience 章节 `break-before: page; padding-top: 4px !important;`，章节头加 `break-after: avoid; break-inside: avoid`，卡片区 `break-inside: avoid`。
   - 第 3 页：Skills/Arbor + Now + Colophon → 给 skills 章节 `break-before: page; padding-top: 4px !important;`。
3. **每页留白预算**：
   - 屏幕样式常带 `padding-block: 48–80px`，打印时收为 `padding-block: 8–12px`（不要留 `!important` 巨型 padding）。
   - 大插图打印限宽：如 `.arbor-svg { width: 80% !important; display: block; margin-inline: auto; }`，给后面的技能列和 Now 留位置。
   - 打印隐藏非必要交互装饰：`filter: none !important`，hover 阴影归零。
4. **不可断词的 inline 标签列**（如 `CodeMirror 6`、`C / C++` 用 `·` 分隔的横排列表）：
   - 错误做法：给 `span + span` 或所有文字加 `white-space: nowrap` 但父级是 inline span → 分隔符 `::before` 的换行机会消失，一整串变成超长单行**跨列重叠压字**。
   - 正确做法：`.items span { display: inline-block; white-space: nowrap }`——`inline-block` 之间浏览器仍可正常换行，而每个标签内部（`CodeMirror` 和 `6` 之间）绝不拆开。中文短标签再单独降 0.5–1pt 防挤压。
5. **页脚签名+印章单行排列**：档案卡底部「座右铭 + 签名 + 印章」flex 容器改 `flex-wrap: nowrap; align-items: flex-end; gap: 10px`，座右铭降到 `11pt`/行高 `1.35`，印章 `svg` 缩到 `26–28px`——否则印章会掉到下一行孤零零挂着。
6. **验收闭环**：
   - 导出后用二进制正则读真实页数：`buf.toString('latin1').match(/\/Type\s*\/Pages[\s\S]{0,200}?\/Count\s+(\d+)/)`（`shot.mjs` 已自动打印 `pages`）。
   - 用 Read 工具直接读 PDF（指定 `pages: "1-3"`）**逐页目检**：白底、无灰块、无跨页断字、印章在同一行、Colophon 收在最后一页内。不要用超范围页码去读，会报 `Invalid PDF page range`。

### 打印五条铁律（2026-12-24 下载中心与四册作品分册 A4 实战根因）

这五条全部经过 A/B 对照实验定位，DOM 数值检查曾经全部通过但 PDF 页面是坏的——**最后一步必须 Read PDF 页面用眼睛看**：

1. **`emulateMedia('print')` 毒化 `page.pdf()`**：只要某页调用过 `emulateMedia({ media: 'print' })`（哪怕随后恢复 `'screen'`），之后该页的 `page.pdf()` 会被整页光栅化：每页重复嵌入同一张 `846×1241` RGB + SMask 位图（单份 ~2.28 MB），7 页 PDF 膨胀到 35–50 MB。不预调 `emulateMedia` 的干净页直接 `page.pdf()` 走原生矢量打印管线，同内容只有 **0.54–0.86 MB**，与用户按 Ctrl+P 完全一致。做法：PDF 导出页只做纯 JS 准备（`img.loading='eager'`、分段滚动触发懒加载/IntersectionObserver、`await img.decode()`），高度测量放到另一个独立一次性 `browser.newPage()`（794×1123 视口 + `emulateMedia('print')`）里测完即 `context.close()`。
2. **真实 A4 `page.pdf()` 的媒体查询宽度是纸框宽 `793.7px`，不是内容宽 `695.43px`**：`@page { margin: 13mm 13mm 14mm }` 下纸框 `210mm = 793.7px`、内容区 `184mm = 695.43px`、可打印高 `270mm = 1020.47px`。因此窄屏断点 `@media (max-width: 820px)`、`860px`、`1080px` **会在打印中命中**，把移动端侧栏 `display: grid` / 图例两列布局泄进纸面，造成侧栏名称越界压正文、`QIYE` 竖排单字、`已发布` 碎行。修法：**所有窄屏断点统一写 `@media screen and (max-width: ...)`**，让打印完全由基础样式 + `@media print` 决定（屏幕上语义完全等价，零回归）。测高度时用 `794px` 视口（不触发 `< 760px` 断点）+ 给内容容器临时注入 `width: 695.4px; max-width: 695.4px; padding-inline: 0` 模拟真实内容宽。
3. **打印 `svg * { filter: none !important }` 会把纸纹层变成黑块**：手绘图版纸纹层常写 `<rect width="100%" height="100%" filter="url(#uid-grain)" opacity="0.9" />`——它**没有 `fill`（SVG 默认黑色）**，屏幕上靠 `feTurbulence` 滤镜输出纸纹。一旦打印去掉滤镜，这个 `rect` 就画成 90% 不透明的纯黑矩形盖住整张图版（当时 PDF 第 1 页图版整版变黑）。正确写法是保留矢量锐利化（去 `feTurbulence`/`feDisplacementMap` 滤镜）并同时隐藏滤镜矩形：
   ```css
   .page svg, .page svg * { filter: none !important; }
   .page svg rect[filter] { display: none !important; } /* 只藏纸纹/阴影滤镜 rect，不动 fill */
   ```
   屏幕端完全不写这条 `rect[filter]` 规则，屏幕纸纹不受影响。
4. **`emulateMedia` 不触发 `beforeprint`/`afterprint`，且 `beforeprint` 回调里 `innerWidth` 仍是屏幕宽**：真实 `page.pdf()` 才派发这两个事件（实测 `beforeprint` → `afterprint` 间隔约 1.1s）。需要在打印时展开闭合 `<details>`、把平台筛选复位为「全部」、把懒图改 `loading='eager'` 的逻辑：
   - 挂在 `window` 的 `beforeprint` / `afterprint` 上（不要用 `dataset.bound` 占用站点通用脚本给 `[data-copy]` 的绑定标记——自定义脚本用独立标记如 `dataset.dlbPrintBound`）；
   - `beforeprint` 里保存用户当前筛选值与原本就闭合的 `<details>` 列表，再切到全量并展开；`afterprint` 里点击原筛选按钮恢复用户选择、把原本闭合的 `<details>` 重新 `open = false`（恢复 DOM 时按钮/筛选状态要一致，天然兼容 ClientRouter DOM 替换）。实测探针：`beforeprint:pressed=all` → `afterprint:pressed=linux`，打印后页面仍停留在用户选的 `linux`。
   - 同时写**纯 CSS 无 JS 兜底**：`.row[hidden] { display: grid !important }`、`.group[hidden] { display: block !important }`、闭合 `<details>` 的内容容器在打印 `display: block !important`、`.reveal.reveal-pending { opacity: 1 !important; transform: none !important }`。这样在禁用 JS 或未触发事件的环境也绝不漏印。
   - 隐藏复制按钮（`.dlb-copy`）、打印主 CTA（下载按钮链接在纸上点不了，保留文字与文件名/大小/哈希即可），哈希 `code` 用 `white-space: nowrap; font-size: 9.5px`（在 `110px minmax(0,1fr)` 列里 64 位 mono 约 370px，远小于内容列宽，单行不折行不裁切）。
5. **网格卡片跨页切片与孤儿标题**：只给部分卡片类写 `break-inside: avoid` 会漏网——实战漏了 `.pf-access-card`，结果第 4 页底部留下三张卡的上半截空卡框（连 2px 边框一起切断），第 5 页才出现文字。做法：
   - 所有卡片类（`.pf-feature, .pf-step, .pf-access-card, .pf-boundary, .pf-split, .dlb-row, .dlb-hash-row, .dlb-nb` 等）统一 `break-inside: avoid !important`；
   - 高度 ≤ 300px 的短多列网格容器本身（如三列入口卡 `.pf-access-grid`、`.pf-steps`）也加 `break-inside: avoid !important`——整行一起移到下一页，比同一行三张卡分别断页干净得多；
   - `.dlb-group__label, .dlb-hashes summary, .chapter-head { break-after: avoid }` 防孤儿标签/章头；长下载区（> 950px）允许外层跨页（`break-inside: auto`），让断点落在行与行之间，侧边框延续反而像连续账页。

## 3. 移动端（360 / 390px）检查清单

### 手稿页面
- `overflowPx === 0`（且排除横向滑动图版容器内部元素）。图版若细节多，窄屏允许「容器内横向滑动 + 微缩放」，但要给滑动提示或默认聚焦左半主体；或让 SVG 等比缩小 + 标签字号在 viewBox 内本来就够大（viewBox 宽 1200 的图缩到 390 宽时，9px 的图内字只剩 3px——**所以枝头标签在 viewBox 里要画到 `12–14px`**，或窄屏隐藏次要 `fig.` 小注只留主标签）。
- 章节 rail（`01 / Why I build / Causa operandi`）在窄屏改为横向一行 eyebrow 或堆叠在正文上方，不挤占 60% 宽度。
- 标本签卡片从 3–4 列变 1–2 列，字号不用缩得太小（正文 ≥ 14px）。

### 工具型外壳（如简历编辑器）
窄屏（`max-width: 820px`）必须解决的四件事（全部在简历工坊实测验证）：
1. **头部换行 + 主 CTA 独占一行**：`.app-header { height: auto; flex-wrap: wrap }`、`.header-actions { width: 100%; flex-wrap: wrap; overflow-x: visible }`、主按钮 `.primary-cta { flex: 1 1 100%; height: 36px }`、模板下拉 `flex: 1 1 110px; min-width: 100px`、图标按钮缩到 `32px`。隐藏非关键 select（如预设文案）和分隔竖线。不要靠 `overflow-x: auto` 把 CTA 藏起来。
2. **取消桌面内嵌滚动框**：桌面 `.app-shell { height: 100vh; overflow: hidden }` + `.editor-scroll { max-height: 68vh; overflow: auto }` 在手机上会变成「页面滚不动、里面又套一个小滚动框」的地狱。窄屏改 `.app-shell { height: auto; min-height: 100vh; overflow: visible }`、`.workspace { display: flex; flex-direction: column }`、`.editor-scroll { max-height: none; overflow: visible; scroll-behavior: auto }`，预览区放到编辑器下面自然流排列。
3. **预览纸张自适应缩放**：桌面写死的 `scale: 0.82` 会让 A4 纸（794px）在 390 屏幕上宽达 650px 只露半边。用 `matchMedia('(max-width: 820px)')` effect 计算 `available = canvasEl.clientWidth - 24`，`setScale(clamp(round(available/paperWidth*100)/100, 0.35, 1.2))`，并监听 `mq.addEventListener('change', ...)`。实测 390 宽缩放到 `0.46` 左右整纸完整入屏。
4. **细节清理**：四角裁切标记（`.stage-marks`）在窄屏隐藏；缩放控制条 `position: static`（不吸顶压住纸面）；文案去掉「点击左侧编辑」这类方位词（窄屏是上下布局，改成「点击预览中的模块，可快速定位到对应编辑区」）；纸张阴影调浅。

### 工具外壳打印（如简历 PDF）
`@media print` 里隐藏整个 App 外壳（header、editor、controls、note），只留 `.paper-frame`（且 `transform: none !important` 或按纸张 1:1 输出），`@page { margin: 0 }`（纸张内边距由简历模板自己控制）。用 Playwright 导出的 PDF 验证：单页 A4、文字可选中（矢量 PDF，不是截图位图）、四模板切换正常。

## 4. 子应用目录路由与 `/resume/` 404 教训（Astro + GitHub Pages 通用）

场景：主站 Astro（`trailingSlash: 'always'`），独立 React/Vite 子应用构建到 `public/resume/`（`base: '/resume/'`，`outDir: '../public/resume'`，`.gitignore` 忽略 `public/resume/`，CI 先 `build:resume` 再 `astro build` 原样复制到 `dist/resume/`）。

- **线上 GitHub Pages**：请求 `/resume/` 会原生映射到 `resume/index.html`（200），请求 `/resume` 会 301 到 `/resume/`。已用静态服务器实测 `dist/` 下 `/resume/` 200 且 React 正常挂载。
- **高危大坑：同名项目仓库 Pages 会抢占主站子路径（CI 全绿也白搭）**：
  - GitHub Pages 路由规则：若 `<owner>` 下存在一个与用户站子路径**同名的独立仓库** `<owner>/<dir>`（如 `hhxpoint/resume`）且它自己开了 Pages，**项目 Pages 会接管 `https://<owner>.github.io/<dir>/` 整个路径**，优先级高于用户站仓库（`<owner>.github.io`）部署的 `dist/<dir>/`。
  - 真实症状：主站 `deploy.yml` 全绿、`dist/resume/index.html` 也在 artifact 里，线上 `/about/` 已是新版，但 `/resume/` 仍是另一个仓库 11 天前部署的旧页（HTTP 200，`Last-Modified` 很旧，`<title>` 不对，等不到子应用挂载节点）。
  - 排查命令：`gh api repos/<owner>/<dir> --jq '{has_pages, html_url}'` 和 `gh api repos/<owner>/<dir>/pages`；同时 `curl -sI` 看 `Last-Modified`、`curl -s` 看 `<title>`。
  - 修法（先确认旧 Pages 没有正在提供必须保留的直链下载/资源）：
    1. `gh api -X DELETE repos/<owner>/<dir>/pages` 关闭旧仓库 Pages（返回 `204`，**仓库代码和文件完全不删**，`has_pages` 变 `false`，随时可重开，无损可逆）；
    2. **必须再重新部署一次用户主站**（`gh workflow run deploy.yml --ref main` 或推一个 commit）——只关掉旧 Pages 不够，主站 Pages 路由表要重新发布才会认领回这个子路径（另注意 CDN `Cache-Control: max-age=600`）；
    3. 以后不要给名字等于主站目录名的仓库开 Pages。
  - **线上验收铁律**：CI 绿灯后必须用 Playwright 在**线上域名**从 `/about/` 等页面**真实点击导航** `a[href="/<dir>/"]`，断言 URL、`<title>`、挂载节点（如 `.paper-frame`）与 `is404 === false`，不能只看 `gh run` 绿灯或本地 `dist`。
- **本地 Astro dev（4321）**：
  - `/resume/index.html` 直接命中 `public/` 文件 → 200；
  - `/resume/` 找不到同名文件后进入 Astro 路由表 → **404（显示「这一页，还没写。」）**；
  - `/resume`（不带斜杠无扩展名）更早被 `trailingSlash: 'always'` 触发的 `trailingSlashMiddleware` 拦截并直接写回 404——它在 `astro:server`（`vite-plugin-astro-server`）的 **post hook** 里用 `middlewares.stack.unshift` 放到栈顶（`trailing-slash.js` 里直接 `writeHtmlResponse(res, 404, ...)` 不调 `next()`），所以普通 `server.middlewares.use(...)`、`enforce: 'pre'` 甚至 pre 插件返回的 post hook（排在普通插件 `astro:server` 的 post hook 之前执行）全都排在它后面，拦不到。这也是 `/about`、`/work` 不带斜杠在 dev 下都 404 的原因。
- **修法（只对 dev 生效，绝不影响构建产物，连 `/resume` 不带斜杠也能修好）**：利用 Vite `createServer` 中 `postHooks.forEach(fn => fn())` 按 `getSortedPluginHooks`（`pre` → normal → `post`）顺序执行的规则，让插件 **`enforce: 'post'` 并在 `configureServer` 里返回 post hook**，这样它**晚于 `astro:server` 的 post hook 执行**，此时调用 `server.middlewares.stack.unshift({ route: '', handle })` 会插到整个中间件栈真正的栈顶（索引 0），排在 `trailingSlashMiddleware` 和 `baseMiddleware` 之前：
  - `pathname === '/resume/'` 且 `fs.existsSync(resumeIndexFile)`：以 `text/html; charset=utf-8` 返回 `public/resume/index.html` 内容并 `res.end()`；
  - `pathname === '/resume'` 且文件存在：`res.statusCode = 301; res.setHeader('Location', '/resume/'); res.end()`（与线上 GitHub Pages 的 301 行为完全一致）；
  - `fs.existsSync` 不满足（还没跑 `build:resume`）或其他路径：一律 `next()` 放行给后续 `servePublicMiddleware` / Astro 处理。
  - 切勿写 `enforce: 'pre'` + 普通 `server.middlewares.use`，也切勿 `enforce: 'pre'` + post hook 里 `unshift`——两者都会被 `astro:server` 随后的 `unshift` 压在 `trailingSlashMiddleware` 下面。
- **千万不要做的事**：
  - 不要加 `src/pages/resume.astro`（会和 `dist/resume/index.html` 在 `astro build` 时冲突或覆盖掉 React 入口 HTML）；
  - 不要加 Astro `redirects` 跳走（线上本来就有内容，跳走是多此一举）；
  - 不要只告诉用户「本地请访问 `/resume/index.html`」——用户点的是导航栏「简历」，验收时必须用 Playwright 从 `/about/` 或首页**真实点击 `a[href="/resume/"]`**，断言落地后 URL 为 `/resume/`、`.paper-frame` 存在、标题为简历工坊、`is404 === false`，部署后再对线上 `https://.../resume/` 做同样点击验证。

### 动态图版的打印版式补充（2026-12-25 论文历星盘）
- **别把屏幕的双栏 hero 按比例缩进 A4**：A4 左右 12mm 边距后正文只有 ~703px 宽，若 print 仍用 `1.06fr / .94fr` 双栏，右侧图版只剩 ~325px、内部 88px 图例栏疯狂折行（`ORBITA SECVNDA`、`时不我待`、签名全断行），反而把图版撑到 640px 高，星盘居中后上下留两大块空白。正确做法是 `@media print` 把 `.hero-grid` 改成 `1fr` 单栏（标题 `<br>` 用 `display:none !important` 收成单行），图版整宽放下，左侧图例栏给足 126px，星盘容器 `max-width: 432px` 居中——首屏标题 + 星盘 + 底部三小图 + 三十日急报恰好放进一页 1024px 预算内。
- **打印规则要和窄屏媒体查询隔离**：写 `@media (max-width: 680px)` 不加 `screen` 时，打印宽度若落在阈值内也会命中它。面向屏幕的响应式断点一律写 `@media screen and (max-width: ...)`，打印覆盖规则用更高特异度（`.plate--astro .plate-body`）加 `!important`，并用 `display: flex/block !important` 还原被窄屏断点改掉的 grid/flex 方向。
- **月相副盘等微小元素用隔离验证排除误判**：低分辨率缩略图里「亮环黑心」常被旋转秒针扫过造成的视觉重叠误导，先看整盘大图或单独把该 `<g>` 克隆到空白页渲染，确认路径闭合与填充正常后再改几何，别盲改。
