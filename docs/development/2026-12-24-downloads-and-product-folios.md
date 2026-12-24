# 2026-12-24 下载中心与四册作品分册改版记录

> 状态说明：本文记录的下载中心与四册作品分册改版已提交为本地 commit `02e680f`，并与合并 `origin/main` 论文修订的 `5b017e7` 一起，随 2026-12-25 游戏图录与 3D 游戏批次一并推送到 `main` 部署上线。所有验收均在本地 dev（`http://127.0.0.1:4321`）与本地 `dist/` 构建产物上完成。线上规范域名唯一为 `https://hhxpoint.github.io`，全站没有 `.io` 短域名；`hhxpoint/resume` 同名仓库 Pages 保持关闭，未做任何改动。

## 1. 目标与范围

把下载相关的全部页面统一升级进「纸墨朱砂 · 博物学手稿与活字编辑」体系，与首页 `CODEX DE OFFICINA`、作品总览 `TABULA I`、关于页 `SCHEDA AUCTORIS`、简历工坊同一视觉语言，并做到信息密度高、真实数据零造假、移动端与 A4 打印稳健可用。

范围（5 个页面 + 共用组件）：

- 下载中心 `/downloads/`（`src/pages/downloads.astro` + `src/styles/downloads.css` + `src/scripts/downloads.ts`）
- 四个作品详情页 `/work/qiye/`、`/work/gather/`、`/work/pixelsound/`、`/work/tokenpanel/`（`src/pages/work/*.astro` + `src/styles/product.css` + `src/layouts/ProductLayout.astro`）
- 共用交付账本组件 `src/components/DownloadBlock.astro` + 样式 `src/styles/download-block.css`
- 纯代码下载行器物图标 `src/components/DownloadMark.astro`
- 次级分册页眉 `src/components/ProductHeader.astro` 与页脚 `src/components/ProductFooter.astro`
- 打印预载补丁 `src/scripts/site.ts`（`beforeprint` 把懒图 `loading` 改为 `eager`）

## 2. 视觉与图版蓝图

### 2.1 下载中心 `TABULA TRADITIONIS`

1. **Hero 非对称双栏**
   - 左栏：朱砂 mono 眉题 `TABULA TRADITIONIS · 交付图版` → 大标题「交到你手里，/ 先校验，再运行。」（第二行朱砂 `#b73519`）→ 拉丁斜体 `Traditio cum probatione` → 分发诚实说明（只走 GitHub Releases 官方分发，本站不托管不镜像任何二进制）→ 墨底主按钮「查看全部下载」+ 线框「校验方法与须知」→ 四格 `dl` 账本事实（桌面构建 `7`、附 SHA-256 `7`、本站托管二进制 `0`、分发形态 `Web · Win · Linux`）。
   - 右栏：`TraditioPlate` 交付四步图版（`src/components/TraditioPlate.astro`）。
2. **`TraditioPlate`：交付的四个物理步骤**（viewBox 内 2×2 四格，铅笔淡辅助线分隔而非生硬墨格，配拉丁题注 `de traditione et probatione`、比例尺 `SCALA` 与签名 `del. H. H. Xuan` + 方印 `H`）
   - `a. 封装 · Capsa lignea`（木箱与箱板包装）：安装包封装落盘。图外/图内朱批「分量如实」。
   - `b. 称重 · Ponderatio in MiB`（黄铜托盘天平称量软件包砝码）：文件体积公开可核，与账本 MiB 数一致。
   - `c. 字盘指纹 · Typi et digestum`（十六进制活字字盘 + 放大镜 + `64` 位十六进制标注）：SHA-256 逐字符比对。朱批「一字不差」。
   - `d. 验讫 · Probatium et signaculum`（验讫证书纸卷盖朱砂圆印 + 印台）：核对一致才运行。朱批「验讫放行」。
   - 图注在像素框外：`Tab. A` 朱砂斜体 + 中文说明，与右下签名分置两端。
3. **`01 Index · 交付目录` + 四份分册 `.dl-folio`（`SCHEDA I–IV`）**
   - 顶部 4 列档案签（`No. 01–04` + 版本斜体 + 状态空心圆 + 作品名）作为索引入口。
   - 每份分册为「左档案侧栏 + 右交付账本」两栏：
     - 侧栏：mono `SCHEDA I` → 双线框 glyph 小图 → 直立衬线中文名 + 斜体拉丁小名 → 状态点（栖页朱砂点「在线预览」，其余墨点「已发布」）→ `版本 / 更新 / 许可 / 形态` 四行 `dl` → 底部「作品分册页 →」与 GitHub / Release / 独立站链接。
     - 右侧 `DownloadBlock`：版本与更新日期、Release/GitHub 链接、按平台分组的下载行（`DownloadMark` 纯代码器物小图标 + 标题 + `推荐` 朱砂细框徽标 + `SHA-256` 小注 + 文件名 mono + 右侧 `tabular-nums` 大小 + 下载按钮）、`<details>` 折叠的完整 SHA-256 账本（单行 64 位 + 一键复制）、朱砂左边线 `N.B.` SmartScreen 说明。
   - 栖页 `SCHEDA I` 不画假下载按钮与假哈希：显示「在线使用」真实链接（`https://qiye-library-q5ridqj4azi.qoder.website`）、「源码快照」`main.zip`，以及三行诚实账本（模型权重首次从 `hf-mirror.com` 获取约 290 MB、文献与笔记在浏览器 `IndexedDB` 可能被清理需自行导出备份、本地运行需 `Node.js 22.13+`），明确提示第三方流传的「栖页安装包」均非官方。
4. **平台筛选（全部 / Windows / Linux）**
   - 原生 `hidden` 属性驱动，按钮带 `aria-pressed`，有 `role="status"` 计数文本。
   - Pixelsound 与 TokenPanel 仅有 Windows 构建：筛到 `Linux` 时不留空壳，显示「仅发布 Windows x64 构建」可用性说明与「查看 Windows 版本 / 全部」入口。
5. **`02 Ars probandi · 校验之法`**
   - 三步卡：`a. fons officialis`（只从官方条目取文件，警惕网盘转存与二次打包）、`b. computatio`（本地计算哈希）、`c. collatio`（64 位逐位比对，不一致立即删除重下）。
   - 三张命令卡带真实「复制」按钮：Windows `certutil -hashfile .\TokenPanel.exe SHA256`（取真实可执行文件名）、Linux/Git Bash `sha256sum --ignore-missing -c SHA256SUMS.txt`、AppImage `chmod +x Gather-0.1.0-linux-x86_64.AppImage`（从真实文件名生成）。
   - 栖页防骗提示卡 + 双细线朱砂左边 `N.B.` SmartScreen 卡（「既不能证明文件被篡改，也不能证明它安全」）+ 毛笔朱批「先核对，再放行」。
6. **`03 Appendix · 实验室附录` + Colophon**
   - `L·01`–`L·06`：简历工坊（在线工具）、Algo Studio（M1 进行中）、小火苗·Answer（微信小程序）、AI Paper Radar（持续运行）、Pointcode（CLI）、Research Skills（v0.3.0）。不打包安装包的项目按各自真实形态进入。
   - 底部 fleuron 花饰线 + `COLOPHON / 交付与校验` + 共用账本说明 + 签名方印。

### 2.2 四个作品分册页 `SCHEDA I–IV`

- **非吸顶 `ProductHeader`（`.pf-rh`）**：`position: static`。全局 `SiteHeader` 已吸顶，若子栏再吸顶会出现双层吸顶、压缩移动端视口并让锚点偏移计算失准。左侧返回作品总图版 + `SCHEDA N · NAME`，中间章节导航（概览/机理/能力/边界/下载或栖页「使用」），右侧版本号与 GitHub。
- **Hero**：`SCHEDA N · NAME` mono 眉题 + 直立大标题 + 斜体拉丁副题 + tagline + 正文 + 主 CTA（「下载 Gather ↓」锚到本页 `#download`；栖页为「打开栖页 ↗」外链）+ tags；右侧真实截图装双线细框图版（框顶 `FIG. 1 · REAL BUILD` / `REAL DATA` + 拉丁斜体，框底 `Tab. B` 图注在像素外）+ 四栏朱砂左竖线指标条。
- **`01 Mechanismus · 作用机理`：四张 `MechanismPlate`**（骨架 `src/components/MechanismPlate.astro` + 四张物理子图 `src/components/plates/{Qiye,Gather,Pixelsound,TokenPanel}Mechanism.astro` + 共享笔触库 `src/lib/plateInk.ts`；图下 `a/b/c` 斜体字母图例卡 + 右下毛笔朱批）：

| 分册 | 中文论点 | 拉丁题注 | 物理隐喻与画面要点 | 朱批 |
| --- | --- | --- | --- | --- |
| 栖页 | 本机之内，自成回路。 | `Circulus localis` / `de lectione locali` | 玻璃本机边界盒 `CAMERA LOCALIS` 内：原文 PDF → 本地 ONNX 翻译圆盘（Worker）→ 译文与笔记 → IndexedDB 三屉柜；朱砂虚线沿证据回查原 PDF；唯一穿墙进机的是上方公开模型权重管（`hf-mirror.com`），外部正文上传箭头被朱砂 `×` 阻断 | 正文不出机 |
| Gather | 落盘之前，四道闸门。 | `Via atomica` / `de custela scripturae` | 文稿小车依次过 `I` 指纹核对 `sha` → `II` 临时文件 `.tmp` → `III` `fsync` 落盘 → `IV` 原子 `rename` 四道闸柱成为 `v2`；右侧棘轮棘爪挡住外部写入（朱叉标「外部改动不覆盖」），下方接「恢复快照」保险盒；台面上 CLI 小窗 `gather doctor / new / export` | 不丢稿是底线 |
| Pixelsound | 原图只读，重算在导出。 | `Origo inviolata` / `de origine inviolata` | 暗房放大机（皮腔、镜头、手轮立柱）从挂锁只读底片盒取光，光锥不交叉地投到相纸全分辨率重算（附 EXIF 清理说明），顶左光圈叶片放大窗 `a.`；右半波形 + `t0–t1` 游标卡尺量出保留区间 + `Opus` 固定 `48 kHz` 标签 | 原图不覆盖 |
| TokenPanel | 进机有度，出门无路。 | `Mensura sincera` / `de mensura sincera` | 左侧 6 根客户端细管汇入总管（标「自动发现 11 类客户端」）→ 玻璃转子浮子流量计按实读数托起柱子 → 账单纸卷与 `CSV · UTF-8 BOM` 印戳；最右「云端源」管被朱叉与常闭闸阀 + 盲板封死，挂牌「留白」并弯箭连回朱批 | 测不到，就留白 |

- **`02` 能力/特性区**：两列特性登记表（`a.`–`f.` 斜体字母 + 右侧 mono 分类标签 + 直立标题 + 正文 + 底线）+ 两组图文 `.pf-split`（真实构建截图 `Tab. C` / `Tab. D`，文字与清单交错排布）+ 居中引言块（中文直立衬线、拉丁副题单独斜体）。
- **`03 Boundaries · 边界`**：三列编号网格（`01`–`05`），写真实限制（未签名、Windows-only、Opus 48 kHz、HEIC 取决于引擎、没有本地记录不估算、栖页扫描件不做 OCR 等），不拿营销话术掩盖。
- **`04 Traditio · 交付与校验`**：正式双语章头 + 一句导语 + 完整模式 `DownloadBlock`（含「交付总目 →」内部回链、Release/GitHub/独立站外链、条件脚注 `hasBat`——仅 TokenPanel 显示 `verify.bat` 说明）。
- **编号纪律**：左侧章节轨用单数字 `01–04`，右标签双语不带第二遍编号；`#download` 不再叠三层眉题。

## 3. 数据与交互契约（真实可信是底线）

- **单一数据源 `src/data/projects.ts`**：7 个桌面构建、7 个 64 位 SHA-256（Gather 4：NSIS 安装版 / 便携版 / AppImage / deb；Pixelsound 2：安装版 / 便携版；TokenPanel 1：`TokenPanel.exe`）。页面、组件、命令卡、OG 全部引用同一处；栖页 0 哈希、绝不伪造。
- **复制全部格式**：`<sha256>  <filename>`（两个空格的标准 `sha256sum` 清单格式），直接粘贴保存为 `SHA256SUMS.txt` 即可 `sha256sum -c` 批量核对。已用 Playwright 真实剪贴板读回断言：Gather 4 行、Pixelsound 2 行、TokenPanel 1 行。
- **`[data-copy]` 与 `src/scripts/site.ts` 的契约**：`setupCopyButtons()` 自动接管 `[data-copy]`，点击后把按钮 `textContent` 改为 `已复制` / `复制失败` 并在 1600ms 后恢复 `dataset.label`，并用 `dataset.bound` 防重复绑定。因此：
  - `[data-copy]` 按钮内部**只放纯文本**，必须写 `data-label="复制"`，不放 SVG（会被 `textContent` 清掉）；
  - 自定义脚本（如 `DownloadBlock` 的打印状态脚本）使用独立的 `dataset.dlbPrintBound`，绝不占用 `dataset.bound`。
- **字体纪律**：Noto Serif SC 仅 `400`/`600`、中文正立；拉丁/`Fig.`/数字用 `'Instrument Serif'` 斜体（混排题注把拉丁包进 `.la`，不整行 `italic` 以免中文被连带假斜体）；眉题 mono `'JetBrains Mono Variable'`；毛笔 `'Ma Shan Zheng'` 仅用于 4–8 字、倾斜 `-2°`～`-5°` 的朱砂短批注；全局 `.btn--solid:hover` 旧橙色在局部显式覆盖为 `#b73519 !important`。
- **锚点**：全站唯一 `html { scroll-padding-top: calc(var(--header-h) + 24px) }`（桌面 `102px`、移动端 `92px`），组件一律不再加 `scroll-margin-top`。
- **优先级**：组件基础 `p/h*/ul` margin 重置用 `:where()` 零优先级，避免被外层作用域 `p { margin-top: 0 }` 压掉段距。
- **OG 分享图（`scripts/make-brand.mjs`）**：
  - 四张产品 OG（`public/og/{qiye,gather,pixelsound,tokenpanel}.png`）从旧的绿/深绿金/紫/橙渐变叠图统一改为暖纸双细线框 + 左侧衬线标题/拉丁斜体 gloss/朱砂 accent + 右侧真实截图双细线图版 + `形态`/`校验` 小账本 + `SCHEDA I–IV` 落款；图注用单个 `<text>` 内的 `<tspan dx="10">` 自动排距，不靠手估 `x` 偏移。
  - 新增下载中心专属 OG `public/og/downloads.png`（`TABULA TRADITIONIS` 标题 + 4 张 `SCHEDA` 小卡），`/downloads/` 的 `BaseLayout image` 从 `/og/default.png` 指向 `/og/downloads.png`。
  - 刻意不改 `favicon.svg`、`site.webmanifest` 与共享 `public/og/default.png`：`npm run brand` 后这三者字节未变（`git status` 无记录）。

## 4. 打印架构与五条实测铁律

目标：用户在 `/downloads/` 或任一产品页按 `Ctrl+P`（或点打印）能得到一份可直接留档的矢量 A4 手册——哈希自动展开、平台筛选打印全量、打完恢复用户屏幕状态，且图版清晰、不黑底、不串版。

### 实现要点
- **`beforeprint` / `afterprint`（挂在 `window` 上，兼容 ClientRouter）**：`beforeprint` 记录当前筛选按钮与原本闭合的 `<details.dlb-hashes>`，点击「全部」筛选按钮并展开所有哈希账本；`afterprint` 点击原筛选按钮恢复用户选择、把原本闭合的 `<details>` 重新关上。实测探针序列：`["beforeprint:pressed=all", "afterprint:pressed=linux"]`（打印前选 `linux`，打印中变 `all`，打印后精确恢复 `linux` 且 `<details>` 重新闭合）。
- **纯 CSS 无 JS 兜底**：即使事件未触发或禁用 JS，打印规则也强制 `.dlb-row[hidden] { display: grid !important }`、`.dlb-group[hidden] { display: block !important }`、`.dlb-hashes__body { display: block !important }`、`.reveal.reveal-pending { opacity: 1 !important; transform: none !important }`。
- **懒图预载**：`site.ts` 监听 `beforeprint` 把所有 `img` 的 `loading` 改为 `eager`（用 `dataset.printImgBound` 防重复挂 `load` 监听）。
- **下载中心分页**：每个 `.dl-folio` `break-inside: avoid`（在 695.4px 真实内容宽下展开全部哈希高度分别为栖页 `520px`、Gather `914px`、Pixelsound `759px`、TokenPanel `734px`，单页预算 `1020.47px`，各自完整落在一页）；第 5 页 TokenPanel 后接 `02` 章头与三张步骤卡，附录自然流动到第 7 页 fleuron Colophon 收尾，共 7 页。
- **产品页分页**：`#mechanism` 整章 `break-inside: avoid`（高 `589px`），完整落在第 2 页上半并接 `02` 开头；下载区高度 `735–1016px` 允许外层跨页（`break-inside: auto`），行/卡/哈希/账本内部 `break-inside: avoid !important`、组标签 `break-after: avoid`。各产品 PDF 均为 5 页。

### 五条铁律（每条都是 A/B 实验定位出的硬根因）
1. **Playwright 的 `emulateMedia('print')` 会「毒化」同一页面后续的 `page.pdf()`**：只要调用过（哪怕随后切回 `'screen'`），之后 `page.pdf()` 会被 Chromium 整页光栅化——每页重复嵌入完全相同的 `846×1241` RGB + SMask 位图（单份约 2.28 MB），5–7 页 PDF 膨胀到 35–50 MB。不调 `emulateMedia` 的干净页面直接 `page.pdf()` 走原生矢量打印管线，同内容仅 **0.54–0.86 MB**（这也是真实用户 `Ctrl+P` 的路径）。因此导出 PDF 的页只做纯 JS 懒图预载；测量打印高度放到另一个一次性 context（`794×1123` 视口 + `emulateMedia('print')`）里测完即关。
2. **真实 A4 `page.pdf()` 的媒体查询 `width` 按纸框宽 `210mm = 793.7px` 算，而不是内容宽 `695.43px`（`184mm`）**：`@media (max-width: 820px/860px/1080px)` 会在打印中命中，把移动端侧栏 `display: grid` 与子元素 `grid-column` 泄进纸面（曾造成 Gather 名称越界压正文、`栖页`/`已发布` 竖排单字、meta 变两列）。修法：所有窄屏断点统一改为 `@media screen and (max-width: ...)`——屏幕端语义完全等价，打印零泄漏。测量视口固定 `794px` 并给容器注入 `width: 695.4px`，避免误触发 `< 760px` 断点造成测量与纸面不一致。
3. **打印 `svg * { filter: none !important }` 会把无 `fill` 的纸纹 `rect` 变成黑块**：图版纸纹层写的是 `<rect width="..." height="..." filter="url(#uid-grain)" opacity="0.9" />`，默认 `fill` 为黑色，屏幕靠 `feTurbulence` 滤镜输出纸纹；去掉滤镜后就成了 90% 黑矩形盖住整张图版。正确做法：打印保留 `filter: none !important`（去掉位移/光栅滤镜让矢量线条锐利）并加 `.page svg rect[filter] { display: none !important; }`，且只写在打印块，屏幕纸纹完全不动。
4. **`emulateMedia` 不派发 `beforeprint`/`afterprint`，`beforeprint` 回调里 `window.innerWidth` 仍是屏幕宽**：验证事件与恢复逻辑必须用真实 `page.pdf()`（内部经 CDP `Page.printToPDF` 才会走完整打印生命周期）并注入事件 trace 探针；不能靠在 `beforeprint` 里量 `innerWidth` 判断纸宽。
5. **卡片 `break-inside` 必须列全类名，短网格容器也加**：栖页 `05` 的三张入口卡曾因为 `.pf-access-card` 漏在 `break-inside: avoid` 名单外，在第 4 页底留下上半截空卡框、第 5 页顶才是文字。补上 `.pf-access-card` 并对 `.pf-access-grid` / `.pf-steps` 容器本身加 `break-inside: avoid !important` 后，整章 `05`（章头 + 导语 + 三卡 + 脚注）连同交付账本干净落到第 5 页。

## 5. 失败 → 修复对照总表（屏幕 / 交互 / 打印 / 资产）

| 环节 | 毛病 | 根因 | 修复与验证 |
| --- | --- | --- | --- |
| 哈希折叠 | 用卡片网格思维藏哈希导致窄屏挤压或折行 | 64 位 mono 在窄列放不下多行标签+哈希同行 | `<details>` 全宽账本行，桌面三列 `label / code / copy`，移动两列 `code` 跨整行；打印固定 `110px minmax(0,1fr)` + `nowrap` |
| 复制按钮 | 图标消失或监听不触发 | `site.ts` 用 `textContent` 改文案并占用 `dataset.bound` | 纯文本 + `data-label`；自定义脚本用 `dataset.dlbPrintBound` |
| 锚点落点 | `#dl-gather` 落在 `top=202` | 全局 `scroll-padding-top` 与组件 `scroll-margin-top` 叠加 | 删除组件 `scroll-margin-top`，实测落点精确 `top=102`、`headerBottom=78` |
| 移动菜单 | 窄屏弹窗无法关 | 菜单 dialog 关闭逻辑缺失 | `site.ts` 补关闭按钮与 `Escape` 关闭；390 实测开/关/Escape 全过 |
| CJK 字体审计误报 | `document.fonts.check` 报毛笔/宋体未加载 | Fontsource 按 `unicode-range` 分包懒加载，固定测试字不在已加载分包 | 改为用页面真实 `.dl-rubric` / `.pf-rubric` 元素自身文字与 fontSize 测，全绿 |
| 截图伪影 | 吸顶头重复印在分区截图上、底部拼出纯色带 | `locator.screenshot()` 超视口拼接与 fixed/sticky 交互 | 截图脚本用 `visibility: hidden !important` 隐藏 `.site-header` 保留占位，并按目标高度临时加高视口滚到 `absTop - 120` 拍摄 |
| PDF 体积 | 35–50 MB 位图 PDF | `emulateMedia('print')` 毒化后续 `page.pdf()` | 独立干净页原生 `page.pdf()`，全部降到 0.59–0.84 MB 矢量 PDF |
| PDF 图版黑底 | 图版变成黑块 | `filter: none` 暴露默认黑色 `rect[filter]` | 打印 `svg rect[filter] { display: none !important }`，目检恢复暖纸墨线 |
| PDF 侧栏串版 | 名称越界压正文、状态竖排 | 纸框宽 `793.7px` 命中 `max-width: 820px` 移动断点 | 窄屏断点全部加 `screen and`，目检全部横排单列整齐 |
| PDF 卡片切片 | 栖页三入口卡跨页只剩上半空框 | `.pf-access-card` 与 `.pf-access-grid` 未禁断 | 补 `break-inside: avoid !important`，整章干净落第 5 页 |
| OG 图注重叠 | `Tab. B` 压住后面的中文图注 | 两个独立 `<text>` 硬编码 `x` 间距小于拉丁实际字宽 | 合并为 `<tspan>` + `dx="10"` 自动排距，重生成后逐张 Read PNG 确认零重叠 |

## 6. 验收数据汇总（全部本地实测）

### 屏幕端
- 5 个页面 × 4 个宽度（`1440` / `1920` / `390` / `360`）共 **20 个渲染**（含 Round 3、Round 4 迭代与修复后 Round 5 回归），Round 5 全部满足：`overflow=0`、`offenders=0`、`badCtas=0`（CTA 右缘不越视口）、`badType=0`（中文标题 400/600 无 700）、`italicCjk=0`（无中文假斜体）、`emCn=0`（无 `<em>` 中文）、`brokenImg=0`、`fonts=true`、`pageErrors=0`。
- 交互与剪贴板自动化（Playwright 真实 Chrome + 剪贴板权限）：`FAILURES: 0`、`PAGEERRORS: 0`。覆盖：
  - `windows` / `linux` / `all` 筛选行与组显隐、`aria-pressed`、计数文本、Windows-only 可用性提示；
  - 7 个 64 位 SHA-256 与 `projects.ts` 完全一致，栖页 0 哈希；
  - 单哈希复制、4/2/1 行双空格 `复制全部`、3 条校验命令复制精确写入系统剪贴板并在 1600ms 恢复文案；产品页复制同样生效；
  - `#dl-gather`、`#download` 锚点落点 `top=102`；`ProductHeader` `position=static`；ClientRouter 前进后退后筛选状态与监听正常；
  - 390 移动菜单 dialog 打开、关闭按钮、`Escape` 关闭；360/390/1440 展开哈希零内部横向溢出。

### A4 打印（原生 `page.pdf()`，A4 + `printBackground`）
- 下载中心：`downloads-a4.pdf` 7 页，603 KB（打印自动全量；`downloads-a4-all.pdf` 同为 7 页 603 KB 属预期）。
- 栖页 `qiye-a4.pdf`：5 页，642 KB。
- Gather `gather-a4.pdf`：5 页，702 KB。
- Pixelsound `pixelsound-a4.pdf`：5 页，862 KB。
- TokenPanel `tokenpanel-a4.pdf`：5 页，646 KB。
- 全部 PDF 逐份用 Read 工具按页渲染目检：无黑底图版、无侧栏串版、哈希全部单行完整、截图全部加载、无孤儿章头与切片卡片。

### CI 与构建校验（便携 Node v22.20.0）
- `npm run check`：退出码 `0`，`astro check` 结果 **0 errors / 0 warnings**（102 hints 全为预存 `ts(6133)` 未使用参数与 `execCommand` 弃用提示），`check:resume`（`tsc --noEmit`）通过。
- `npm run build`：退出码 `0`，`make-redirects` → `build:resume`（`npm ci` + `tsc --noEmit` + `vite build`）→ `astro build` 共 **92 个页面**（约 35s）。
- `npm run verify`：退出码 `0`，`Verified 4195 internal links and 26 required files.`
- `npm run brand`：退出码 `0`，四张产品 OG + 新 `downloads.png` 已 Read 目检；`favicon`、`manifest`、`default.png` 零字节变动。
- `npm run capture`：退出码 `0`，刷新 12 张 `docs/screenshots/`（其中 5 张目标页已 Read 目检，其余页面截图仅约 ±300 字节级亚像素差异）。
- 禁用字符串扫描：`src`、`public`、`dist`、`README.md` 与两份 skill 目录正则扫描零匹配。
- Skill 沉淀：`ink-editorial-design` 用户级与项目级目录下 `SKILL.md`、`case-study.md`（新增 Case D）、`qa-print-mobile.md`（新增打印五条铁律并修正旧的 `emulateMedia` 建议）、`scripts/shot.mjs`（`--pdf` 改为在全新未 `emulateMedia` 的干净页面导出并预载懒图）共 4 个文件同步更新并验证 SHA-256 一致；`sketch.mjs --self-test` 16 项通过；修复后的 `shot.mjs --pdf` 实测栖页导出 5 页 642 KB 矢量 PDF。

## 7. 审阅入口与后续上线注意

- 本地 dev 预览（保持运行）：`http://127.0.0.1:4321/downloads/`、`/work/qiye/`、`/work/gather/`、`/work/pixelsound/`、`/work/tokenpanel/`、`/resume/`。
- 本次按用户当前要求**没有 commit、没有 push**。后续上线时需正常走 commit → push `main` → GitHub Actions `deploy.yml` → 线上真实点击导航验收（尤其 `/resume/` 不能被同名仓库 Pages 抢占，继续保持 `hhxpoint/resume` Pages 关闭）。
