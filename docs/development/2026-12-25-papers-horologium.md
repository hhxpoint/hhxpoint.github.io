# 论文历首屏天文钟星盘 HOROLOGIUM 改版记录（2026-12-25）

## 目标与结论

用户给出线上 `/papers/` 首屏截图，圈出右侧图版（FIG. 1）要求「大气一点、动态一点、超级细节、落落大方且协调」。上一轮首屏虽已放大标题，但星盘图版内圆盘屏幕直径只有约 244px，主体偏小、四周留白松散、缺乏真实机械运动。

本轮把 FIG. 1 重构为一台纯代码矢量的**桌面天文钟（`CODEX DE TEMPORIBUS · HOROLOGIUM`）**：圆盘外径在 1874 / 1920 / 1440 桌面宽度下分别达到 **413 / 413 / 410 px**（旧版 244px，放大约 1.7 倍），左侧标题栏与右侧图版高度差仅 **7px**（左 718px / 图版 725px），图例栏与 SVG 等高（440px），屏幕四档宽度横向溢出全部为 0。

唯一业务改动文件是 `public/papers/index.html`（内联 CSS + SVG JS，数据仍严格来自内嵌的 CCF 第七版已核验数据，未新增编造日期），另外更新了 `docs/screenshots/papers.png`、`scripts/capture.mjs` 启动参数、README 一行说明与 `ink-editorial-design` skill（项目级与用户级两份同步）。

## 星盘结构（viewBox `0 0 860 772`）

外向内同心层级：

1. **外盘与 365 日分度**：滚花齿纹边圈、365 根日刻线（逢 5 加长、月初加重）、朱砂色刻度标点。
2. **真实月份环**：按 12 个月真实天数（28/30/31）分配弧长的罗马字 `I–XII` 与拉丁月名弧字（`<textPath>` 沿圆弧排布），日界严格不等长。
3. **24 节气环与季节经线**：用视太阳黄经 `sunLonDeg(ms)` 配合 36 次二分求根解算每个节气交节时刻（亚秒精度），二分和二分二至（春分/夏至/秋分/冬至）用朱砂强调；节气中文标签沿切向微转。9 点钟左侧轨道铭牌用轨道色斜体 `A / B / C`。
4. **三轨截稿层（A / B / C）**：主轨道半径 `226 / 186 / 146`（间距 40 与 40，带内外圈线 `240/213`、`202/170`、`162/130`）。全文截稿珠点半径 `A 6.2 / B 5.0 / C 4.2`，同角邻域（`<0.11 rad`）内偏置限制在 `[-6.5, 0, 6.5, -10, 10]` 内；摘要日期统一放在半径 `TRACK - 12.5` 的专用内卫星虚线环上画小菱点。这样三条轨道层次干净、不跨轨混杂（旧版偏置 ±17 侵入邻轨的问题已消除）。
5. **下一场截稿朱环**：距离现在最近的一场截稿画朱砂弧与缓慢呼吸光环（`beforeprint` 与打印样式隐藏）。
6. **中央机械机芯**：
   - 三齿轮真实啮合系：`meshPhase` 初始对齿对隙，`θ2 = ph2 - θ1*(n1/n2)` 反向等比传动，黄铜渐变、轮辐、倒角刻线、红宝石轴承轴眼。
   - 摆轮与游丝：摆轮 2.2Hz 往复摆动，游丝半径同步呼吸缩放。
   - 月相小副盘：位于 `(cx - 8, cy + 80)`，夜空窗半径 14.8、月亮 11.8（新月到满月按朔望月 `29.530588853` 天计算盈亏明暗路径），下标 `LUNATIO`；四角小星避开月盘边缘。
   - 机雕纹（guilloché 细玫瑰线）与上弧铭文 `HOROLOGIUM ASTRARIUM · CAL. VII`。
7. **今日线与秒针**：顶部 `HODIE` 今日朱砂指针（标今日子夜位置）与走秒的细秒针。
8. **四角博物志边注**：`a. Limbus graduum`、`b. Termini solares`、`c. Orbitae tripartitae`、`d. Motus horologicus` 细引线（`stroke-opacity .32`）指向对应圈层，标题 Instrument Serif italic、中文小注不压轨道。
9. **右侧 144px 图例与天象栏**：三轨开关（显示轨道色点、`CCF-A/B/C` 粗体、`ORBITA PRIMA / SECVNDA / TERTIA` 拉丁小注、右侧斜体计数，点击切换该轨显隐）；摘要菱点与朱环小图标图例；`CAELVM · 天象今览`（实时月相小图 + 月名/月龄、当前节气第几天与次候交节日期）；底部毛笔字「时不我待」与 `del. H. H. Xuan · MMXXVI` 签名。
10. **底部三格小图**：`FIG. 2 DENSITAS` 逐月截稿柱状密度、`FIG. 3 ANALEMMA` NOAA 均时差+赤纬真太阳日行迹「8」字并标今日太阳红点、`FIG. 4 SIGILLVM` 第七版印章。图题改为紧凑左对齐（`gap: 8px`），避免 `space-between` 让中文名漂到下一格拉丁名旁边。

## 坐标映射经验（关键坑）

外层统一用一个静态父组缩放包裹全部绘制：

```js
const cx = 450, cy = 400;
const VB_W = 860, DIAL_S = 0.985, DIAL_OX = 430, DIAL_OY = 386;
// s = defs.join('') 之后立即打开父组，所有静态/动态元素都在组内生成
s += `<g transform="translate(${DIAL_OX},${DIAL_OY}) scale(${DIAL_S}) translate(${-cx},${-cy})">`;
// ... 内部动态元素仍按局部 (cx, cy) 用 setAttribute('transform', 'rotate(...)') 旋转，父子变换相乘互不覆盖
svg.innerHTML = s + '</g>';
```

副作用：HTML `viewBox` 必须与这个映射一致（`0 0 860 772`）；鼠标悬停浮卡 `showTip` 从局部坐标 `(it._bx, it._by)` 换算屏幕位置时，也必须走同一公式：

```js
const unit = svgRect.width / VB_W;
const bx = svgRect.left - wrapRect.left + (DIAL_OX + (it._bx - cx) * DIAL_S) * unit;
const by = svgRect.top - wrapRect.top + (DIAL_OY + (it._by - cy) * DIAL_S) * unit;
```

SVG 内 `<defs>` 必须在 `let s = defs.join('')` 之前注入、或直接内联进 `s`（早期把 `<path id="cham-arc">` push 进 `defs` 数组时 `s` 已拼接完，导致 `textPath` 引用空路径不显示）。

## 交互与性能

- **悬停读数**：指针靠近任一论文珠点（命中半径按屏幕距离归一化）即高亮珠点并弹出纸色小卡（会议缩写、CCF 等级、领域、截稿北京时间、摘要时间、点击提示），同时下方读数条更新为该会议；点击珠点平滑滚动到对应标本卡并闪高亮。鼠标移出恢复默认 `HODIE` 读数。
- **三轨显隐**：图例按钮 `aria-pressed` 切换 `.tier-dim` 透明度；B 轨点击后 37 颗 B 级珠点全部降显，再点恢复 0 颗。
- **机芯开关**：「暂停机芯 / 启动机芯」冻结齿轮、摆轮、秒针推进（时间基准平移补偿，恢复时不跳帧）。
- **巡天一周**：「巡天」开关（`aria-pressed`）启动一根铜色放大镜指针按真实圈层巡览未来截稿，自动找最近的会议并实时刷新读数条；再点或打印即停。
- **无障碍与性能**：每帧只更新约 8–10 个元素的 `transform` 字符串与一处 `opacity`；`IntersectionObserver` 离屏暂停、`document.hidden` 跳过、`prefers-reduced-motion: reduce` 直接静态渲染并禁用动画按钮。
- **移动端（≤680px）**：图例改为三列小卡片并隐藏拉丁副标题与计数、隐藏 `FIG. 1` 旁的 `pt-latin` 拉丁题字避免折行，读数条标题与副行自动换行块级排列、右倒计时横排，底部小图保留 2 格。390px 实测圆盘外径 268px、溢出 0。

## 打印 A4 修复（踩坑与定稿参数）

第一版导出 PDF（8 页 / 1.97MB，纯矢量未栅格化）时第 1 页图版很差：`.hero-grid` 在打印里仍是 `1.06fr / .94fr` 双栏，A4 正文宽 703px 里右图版只有约 325px，内部 88px 图例栏文字疯狂折行（`ORBITA SECVNDA`、`时不我待`、签名全断行），把 `.plate-body` 撑到约 640px 高而 SVG 居中后上下大段空白；底部 `FIG.2/3/4` 图题 `nowrap` 互相重叠。

定稿方案（全部在 `@media print` 内 `!important`）：

- `.hero-grid` 改为 `1fr` 单栏，`gap: 10px`，`.hero-title` 34px 且 `br { display: none !important }` 收成单行标题。
- 左栏紧凑排布后，下方 `.plate--astro` 整宽展示：内部 `minmax(0,1fr) 126px` 双栏（图例给足 126px 不折行），`.astrolabe-wrap` `max-width: 432px` 居中，图例 `ORBITA` 小字 7.2px `nowrap`（实测三行高均为 9px 单行）。
- 图例栏在打印里显式恢复 `flex-direction: column`、`border-left`、`display:block` 覆盖窄屏断点规则（注意源码中原有 `@media (max-width: 680px)` 未加 `screen`，新增屏幕断点应写 `@media screen and (...)`）。
- 底部三小图保持三列 `1.15fr 1.1fr .95fr`，图题字号 7.5px / 中文 9px 紧凑左对齐。
- 隐藏 `.plate-toolbar`、`.astro-tip`、`#tour-layer`、`.astro-halo`，保留纸色填充但隐藏 `body::before/after` 纸纹伪元素，SVG `filter: none !important` 与 `rect[filter] { display: none !important }` 防滤镜把矢量盘栅格化。

最终验证：**8 页、2,068,115 字节（约 2.07MB）纯矢量 PDF**；第 1 页完整放下「单行标题 + 导语统计 + PROXIMA 提示 + 星盘图版 + 三小图 + 三十日急报 6 条」，第 2 页干净从 `LIBER I · 截稿图谱` 双列标本卡开始，已逐页 Read 目检第 1–2 页。

## 测试工具坑：Windows 无头 Chrome 整浏览器崩溃

在 Windows headless Chrome 下连续执行 `locator.screenshot()` / `hover()` 时，浏览器进程多次直接退出（`Target page, context or browser has been closed`）。二分排查确认与业务 JS（`showTip` / `setReadout` / `is-active`）无关，根因是 Chrome 默认开启的 `CDPScreenshotNewSurface` 特性。

修复：所有自写脚本、`scripts/capture.mjs` 以及 skill 的 `scripts/shot.mjs` 统一加启动参数：

```js
args: ['--disable-dev-shm-usage', '--disable-features=CDPScreenshotNewSurface']
```

修复后连续跑完 4 档截图 + hover + 轨道开关 + 机芯暂停 + 巡天，以及多次 PDF 导出，`pageerror` 全为 `[]`。

另外曾疑虑机芯月相小盘「白环黑心」，经 `getPointAtLength` 采样、`Path2D.isPointInPath`（多点均在圆盘内）、`getComputedStyle`（fill 米白、fill-rule nonzero）和 4 倍局部隔离截图四重验证，确认路径本身正确，观感来自小尺寸下秒针扫过重叠；本轮直接把月盘半径从 10.6 放大到 11.8、夜空窗从 13.2 放大到 14.8，并把 `LUNATIO` 文字贴近盘沿，视觉更清楚。

## 本地验收数字

- `npm run check`：`astro check` 99 files，**0 errors / 0 warnings**（31 hints，与基线一致）；`resume` `tsc --noEmit` 通过。
- `npm run build`：99 pages built，`dist/papers/index.html` 与源文件一致；`dist` 伺服实测 `overflow: 0`、`#astrolabe` 与 `#pf-analemma svg` 均存在。
- `npm run verify`：**5216 internal links、55 required files** 全部通过。
- Playwright `shot2.mjs`（1874 / 1920 / 1440 / 390 四档）：
  - overflow 全 0；`leftH / plateH` = 718/725（1874、1920）与 715/722（1440）；图例高 = SVG 高 = 440px；圆盘屏幕外径 413 / 413 / 410 / 268px。
  - 悬停浮卡可见（约 196×116px）；B 轨显隐 `37 → 0`；机芯暂停 `gA === gB`、恢复后角度变化；巡天 `aria-pressed="true"`、`opacity="1"` 且角度推进、读数刷新到最近截稿（如 SIGKDD 2027）；`errors: []`。
- `docs/screenshots/papers.png` 已用 `dist` 在 1440×1050 重新拍摄，README 预览同步为新版首屏。
