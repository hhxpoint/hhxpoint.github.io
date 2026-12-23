# 博物学手稿改版、简历工坊修复与正式上线记录（2026-12-23）

## 0. 一句话结论

这一轮把作品页、关于页、简历工坊、写作阅读体验、页脚铜版画和赛事雷达统一收敛到「纸墨朱砂 + 博物学手稿」的审美里；修掉了本地开发服务器点导航「简历」进 404 的问题；清理了废弃旧域名；把整套视觉方法沉淀成了可直接调用的 Qoder Skill `ink-editorial-design`；并通过了完整的构建检查、Playwright 真机截图与 PDF 打印验收后合并进 `main` 部署到 GitHub Pages。

线上地址：

- 站点首页：`https://hhxpoint.github.io/`
- 简历工坊：`https://hhxpoint.github.io/resume/`
- 作品页（`TABULA I`）：`https://hhxpoint.github.io/work/`
- 关于页（`SCHEDA AUCTORIS`）：`https://hhxpoint.github.io/about/`

---

## 1. 本轮做了什么（按模块列清楚）

### 1.1 作品页：`TABULA I` 四仪器博物学手稿

- 新增纯代码 SVG 组件 `src/components/TabulaSketch.astro` 与几何工具 `src/lib/sketch.ts`。
- 画面是一本摊开的实验笔记跨页（左右页码 `f. 41.` / `f. 42.`、朱砂 `TABULA I`、拉丁斜体 `Instrumenta quatuor, ad nat. del.`），中央书脊折痕、四角套准十字、双线手绘细框，象限之间只用极淡铅笔虚线与作图辅助圆分隔。
- 四个产品各翻译成一台实体仪器，每个象限再配一个局部放大窗和一句朱批：
  1. **Fig. 1 栖页 QIYE**：摊开书页（沿贝塞尔曲线排布的手写行）+ 黄铜放大镜（镜片内放大纸纤维排线与墨粒）+ 放大窗 `a.` + 朱批「原文留在本地」。把「本地优先存储」画成放大镜下看得见的纸纤维。
  2. **Fig. 2 Gather**：带墨迹与 diff 批注的手稿纸 + 钢直尺 + 圆规（滚花螺母、调距螺杆、针尖扎孔与淡淡圆规轨迹）+ 螺纹局部放大窗 `sec. b.`（按机械制图惯例螺杆不剖，画中心链线）+ 朱批「先审后写」。
  3. **Fig. 3 Pixelsound**：铅笔坐标格 + 声呐式波形排线 + 采样点 + 等轴测像素方块 + 440 Hz 音叉 + 像素格放大窗 `c.` + 朱批「原图不覆盖」。
  4. **Fig. 4 TokenPanel**：复古黄铜表盘（刻度、斜体数字、`per hora` 字标、指针阴影、表蒙反光弧）+ 三根连通毛细管（左管空置代表零外泄，画弯月面）+ 啮合齿轮放大窗 `d.` + 朱批「零上报」。把「配额与用量」画成流体力学连通器，而不是普通柱状图。
- 重写 `src/pages/work/index.astro` 与 `src/styles/work.css`：上方左文右图版，下面接产品档案条目（`NO. 01`、版本号、在线预览/下载入口），手机端图版完整等比缩放入屏。

### 1.2 关于页：`SCHEDA AUCTORIS` 档案卡与生命之树

- 新增 `src/components/PrismStudy.astro`（棱镜色散图版）与 `src/components/ArborTree.astro`（技能生命之树），重写 `src/pages/about.astro` 与 `src/styles/about.css`。
- 页面分五章加 Colophon：
  1. **Hero 非对称双栏**：左侧标题「在模型与工具之间，做可检查的作品。」（「可检查」朱砂）+ 自我介绍 + 打印按钮；右侧 `SCHEDA AUCTORIS` 档案卡，顶部嵌棱镜分光图版（朱批「拆开来，才看得清」、夫琅禾费谱线字母 `B C D E F G H K`、拉丁 `de compositione lucis`），中部是 `dl` 事实表（身份 / 自 / 在做 / 关注），底部是毛笔朱批座右铭 + `del. H. H. Xuan` 签名 + 方形 `H` 印章。
  2. **01 Why I build (`Causa operandi`)**：左章节 rail + 右正文，首字朱砂下沉，写真实动机，不喊口号。
  3. **02 Experience (`Series temporum`) + 03 Principles (`Lex triplex`)**：`2021 a. / 2024 b. / 2026 c. / NOW d.` 时间线（NOW 用朱砂实心点）+ 三张顶部打孔标本签（`No. 01–03`、拉丁斜体副题、`obs. verificata` 底签）。只写可核实的经历，不编学校职位。
  4. **04 Tools (`Arbor studiorum`)**：`TABULA II` 生命之树（`ArborTree`），四条主枝 `ramus I–IV` 对应产品与界面、媒体与文档、模型与实验、服务与基础；存活枝写技术名，学过但不精的用灭绝枝小叉 `×` 表示；配左侧朱批弯箭头、图例、底部时间刻度轴（`2021 / 2024 / 2026 / hodie`），右侧配 4 个小仪器图鉴栏，下方排 4 列技能标签索引。
  5. **05 Now + Colophon**：联系链接卡 + `FIELD LOG` 近况卡（右上角斜置 `IN HODIE` 印章框）+ fleuron 花饰线与 `COLOPHON` 小字。
- 打印本页可直接存成 **3 页 A4 PDF**（13mm 页边距，白底无纸纹，印章与座右铭同行，定点分页不溢出）。

### 1.3 简历工坊：活字印刷车间外壳 + 移动端修复

- 修改 `resume/` 子应用（`src/App.tsx`、`src/components/preview/PreviewCanvas.tsx`、`src/styles/app.css`、`index.html`、`README.md` 等）：
  - 色板统一为工作台纸 `#f2eee5`、预览垫台 `#e8e3d8`、墨 `#171612`，朱砂 `#b73519` 只给主按钮「导出 PDF 简历」和 focus 环。
  - 顶栏左侧品牌块改为 `<a href="/">`，带印章小方块与 `hhxpoint.github.io/resume` mono 副标，点击回主站。
  - 预览区顶部控制条支持缩放、`预计 N 页`（`ResizeObserver` 实测高度估算）、`分页线` 开关、四角印刷裁切线；点击纸面模块平滑定位到对应编辑表单。
  - 导出 PDF 弹窗说明矢量导出注意事项，`@media print` 隐藏整个外壳只输出 `.paper-frame`。
- **移动端（≤ 820px）四处关键修复**：
  1. 头部允许换行，「导出 PDF 简历」按钮 `flex: 1 1 100%` 独占一整行（修掉桌面 `overflow-x: auto` 把 CTA 裁在屏幕右侧、而 `document.scrollWidth` 测不出来的问题）。
  2. 去掉桌面 `height: 100vh; overflow: hidden` 和编辑器 `max-height: 68vh` 内嵌滚动框，改成上下自然流排列，预览放在编辑器下方。
  3. 纸张预览缩放改用 `matchMedia('(max-width: 820px)')` + `clientWidth - 24` 动态计算（390 宽实测缩放到约 `0.46`，整纸完整入屏），不再写死桌面 `0.82`。
  4. 窄屏隐藏四角裁切线、缩放控制条改为普通流内定位、文案去掉「左侧」方位词。

### 1.4 写作与阅读体验、页脚与赛事雷达

- **写作页**（`src/pages/writing/`、`src/styles/writing.css`、`src/lib/notebook.ts`、`src/content.config.ts`、`src/scripts/site.ts`）：
  - 文章页顶部加达尔文式 Notebook B 手稿封面（`notebook.ts` 纯代码生成）；
  - 内容集合新增 `repostFrom` / `repostAuthor` 出处字段，同步的三篇旧博文（`ai-collab-dev-workflow.md`、`cs336-notes.md`、`pattern-recognition.md`）补上出处信息；
  - 阅读排版：小字号衬线、约 700px 版心、正文与目录共版心消除中间空沟、隐藏原生滚动条并加边缘渐隐、目录滚动跟随高亮（`site.ts`）。
- **页脚铜版拼贴**（`SiteFooter.astro`、`CollageBackdrop.astro`、`src/lib/collage.ts`、`global.css`）：橄榄枝、多立克柱头、浑天仪与圆规、代码 diff 审阅便签、打孔纸带、「可审可验」朱红印章与欧几里得几何小品；手机端单独构图；README 头图 `docs/readme/hero.webp` 同步更新。
- **赛事雷达打磨**（`CompetitionCard.astro`、`RaceArt.astro`、`src/lib/race-art.ts`、`src/pages/competitions/*`、`competitions.ts`、`competitions.css`）：卡片与详情页视觉精修，保持每 12 小时自动同步数据的 `competitions.yml` 工作流不变。

---

## 2. 域名结论与清理

- 旧 `.io` 个人域名早已废弃、打不开；`.me` 域名是 HHXPOINT OJ 评测站，不是博客。
- 博客唯一正式域名是 **`https://hhxpoint.github.io`**。
- 处理：简历品牌副标、canonical/og、README 与代码中的旧 `.io` 引用全部改为真实域名或站内相对路径（`/resume/`、`/about/`、`/work/`）。
- 验收方式：`grep -rl "hhxpoint\.io" dist public/resume | wc -l` 输出 **`0`**（构建产物零残留）。注意 grep 后面接 `|| true` 会让 `$?` 恒为 0，要数匹配行数不能看退出码。

---

## 3. 重点故障复盘：为什么点「简历」会 404，怎么彻底修好的

### 3.1 现象

本地开发预览 `http://127.0.0.1:4321` 里点击顶部导航「简历 02」，落到 `ERROR / NOT FOUND 这一页，还没写。` 404 页（或 `/resume` 的英文 `404: Not Found`）。

### 3.2 根因（读了 Astro 5 源码确认，不是猜的）

简历工坊是独立的 React + Vite 子应用，配置 `base: '/resume/'`，构建产物写到 `public/resume/`（`.gitignore` 忽略，`astro build` 时原样复制到 `dist/resume/`）。

这条链路在 **GitHub Pages 线上本来就是通的**（线上请求 `/resume/` 直接映射到 `resume/index.html`，返回 200），问题出在 **Astro 本地 dev server**：

1. `/resume/`：Vite 静态中间件在 `public/` 下找不到名叫 `resume/` 的文件（它找的是 `resume` 目录本身，不做目录 `index.html` 兜底），请求掉进 Astro 路由表；`src/pages/` 里没有 `resume` 路由，于是渲染站点自定义 404（「这一页，还没写。」）。
2. `/resume`（不带斜杠）：更早被 Astro 的 `trailingSlashMiddleware` 拦截。读 `node_modules/astro/dist/vite-plugin-astro-server/plugin.js` 可以看到它在 `configureServer` 的 post 钩子里用 `middlewares.stack.unshift(...)` 把 `baseMiddleware` 和 `trailingSlashMiddleware` **塞到整个中间件栈的最顶上**。而 `trailing-slash.js` 里的逻辑是：`trailingSlash === 'always'` 且路径不以 `/` 结尾、没有文件扩展名时，**直接写回 404 响应，根本不调 `next()`**。所以任何普通 `configureServer` 插件（哪怕 `enforce: 'pre'`）都排在它后面，拦不到 `/resume`，也同样拦不到 `/about`、`/work`（它们不带斜杠在 dev 下也是 404，全站统一行为）。

### 3.3 修复方案与取舍

- **导航链接统一带斜杠 `/resume/`**：`Header` 等站内链接写 `/resume/`。线上 GitHub Pages 收到 `/resume` 也会 301 到 `/resume/`，所以带斜杠两边都稳。
- **dev-only 插件让本地 `/resume/` 和 `/resume` 行为与线上完全一致**：在 `astro.config.mjs` 的 `vite.plugins` 里注册 `resume-dev-directory-index`（`enforce: 'post'`），在 `configureServer` 里**返回一个 post hook**，在 hook 内调用 `server.middlewares.stack.unshift({ route: '', handle })`。
  - 为什么这样写才能同时修好带斜杠和不带斜杠：Vite 在 `createServer` 里按 `getSortedPluginHooks`（`pre` → normal → `post`）顺序调用 `configureServer` 收集返回的 post hook，再统一 `postHooks.forEach(fn => fn())`。`astro:server` 是普通优先级，它的 post hook 先执行（把 `trailingSlashMiddleware` `unshift` 到栈顶）；我们的插件声明 `enforce: 'post'`，post hook **在 `astro:server` 之后执行**，这时再 `unshift` 就插到了**索引 0**（在 `trailingSlashMiddleware` 上面）。对比之下，普通 `server.middlewares.use` 或 `enforce: 'pre'`（连 pre 插件返回的 post hook 也会先于 `astro:server` 的 post hook 跑）都会被 Astro 随后的 `unshift` 压在下面。
  - hook 内行为：`pathname === '/resume/'` 且 `public/resume/index.html` 存在 → 直接以 `text/html; charset=utf-8` 返回文件内容（200）；`pathname === '/resume'` 且文件存在 → 301 跳转到 `/resume/`（和线上 GitHub Pages 一模一样）；文件还没构建或路径不匹配 → `next()` 放行。
  - 全程只改 dev server 中间件，不影响 `astro build` 产物与线上行为；不修改全站 `trailingSlash` 设置。
- **运维提醒（本次实测踩到）**：本地 dev server（4321）长时间开着时执行 `git switch` 切到旧分支再 `git merge` 回来，`astro.config.mjs` 会在一秒内连续变动，Vite 可能停在「不含新插件的旧配置」重启状态（表现为 `/resume/index.html` 200 但 `/resume/` 仍是 Astro 404）。遇到这种情况把 4321 的 `astro dev` 进程干净重启即可。验收本地环境不要只看 `curl` 状态码，要用 Playwright 从 `/about/` 真实点击导航并断言 `.paper-frame` 与姓名渲染出来。
- **明确不做的三件事**：
  - 不加 `src/pages/resume.astro`——会和 `dist/resume/index.html` 在构建时打架或覆盖 React 入口；
  - 不加 Astro `redirects`——线上本来就有真实内容，跳走是多此一举；
  - 不改 `trailingSlash` 全局配置——不影响既有 URL 规则。

### 3.4 线上救场：CI 全绿但 `/resume/` 还是旧页面——同名项目仓库 Pages 抢占了路径

这是本次上线最关键的一次排查，**「GitHub Actions 绿灯 + 产物构建正确」不等于「线上 URL 就是你部署的内容」**。

- **现象**：第一次推送 `8e47e2c` 后，`deploy.yml` 全流程绿灯（run `51282549796`，build + deploy 全成功）。线上 `/about/`、`/work/` 已经是新版手稿页面，但 Playwright 在 `https://hhxpoint.github.io/resume/` 等不到 `.paper-frame`。
- **证据**：
  - `curl -sI https://hhxpoint.github.io/resume/` 返回 200，但 `Last-Modified: Sat, 12 Dec 2026 13:21:49 GMT`（11 天前），HTML `<title>` 是 `简历与模板 · hhxpoint`，内容是「3 套可编辑 PPT 模板 + 在线简历编辑器」的旧静态展示页（还链着废弃的 `.io` 域名）。
  - `gh api repos/hhxpoint/resume/pages` 查到：`hhxpoint/resume` 这个独立仓库开着 GitHub Pages（`build_type: workflow`，`html_url: https://hhxpoint.github.io/resume/`）。
- **根因（GitHub Pages 官方路由优先级）**：对于用户主页站点 `https://<owner>.github.io/` 的子路径 `/<repo>/`，只要 `<owner>/<repo>` 这个同名仓库自己开启了 GitHub Pages，**项目 Pages 站点会优先于用户主页站点接管整个 `/<repo>/` 命名空间**。所以无论 `hhxpoint.github.io` 的 `dist/resume/` 构建得多正确、部署多少次，GitHub 边缘路由都会把 `/resume/` 发给 `hhxpoint/resume` 仓库的 Pages 部署。CI 里的 `verify-site.mjs` 虽然检查了 `dist/resume/index.html` 存在，但它管不到 GitHub 平台层的另一个仓库路由。
- **处置前安全检查**：先确认旧 Pages 站点没有在提供不可断的资源——抓取旧页全部 `href/src` 与脚本，确认它只是静态展示页（3 张预览图 + 指向 GitHub 仓库源码的链接），`.pptx` 文件只存在仓库 `templates/` 目录里、页面没有直链下载。且 `hhxpoint/resume` 的 `builder/` 源码与现在的 `resume/` 子应用是同一编辑器的新旧两代。
- **修复步骤（可逆、零代码丢失）**：
  1. 关闭旧仓库的 Pages 发布（**只关 Pages 服务，不删仓库、不删任何文件和 PPT 模板**，随时可重新开启）：`gh api -X DELETE repos/hhxpoint/resume/pages` → 返回 `204`，复查 `gh api repos/hhxpoint/resume --jq .has_pages` 为 `false`。
  2. **必须重新发布一次主站 Pages**：关闭旧 Pages 后立刻 `curl` `/resume/` 仍是旧标题（除了 CDN `Cache-Control: max-age=600`，还因为用户站点的 Pages 子路径路由表不会自动把新释放的路径认领回来）。执行 `gh workflow run deploy.yml --ref main` 触发主站重新部署（run `51283766092`）后，`https://hhxpoint.github.io/resume/` 立即变为 `<title>简历工坊 · hhxpoint</title>`，从线上 `/about/` 点击导航「简历」也直达简历工坊。
- **以后防再犯**：
  - **不要给名字与主站路径撞车的仓库开启 GitHub Pages**（例如 `resume`、`work`、`about`、`writing`、`competitions`、`downloads` 等）。旧工具仓库若只是存档源码，保持 `has_pages: false`，入口统一由主站提供。
  - 每次上线后用真实浏览器访问线上 URL 检查 `<title>` 和 `Last-Modified`（或直接看 `X-GitHub-Request-Id` / 页面特有标记），并用 Playwright **点击线上页面的真实导航链接**验证落地页，绝不只看 Actions 绿灯。

---

## 4. 图版与前端技法踩坑 → 修复对照（可复用经验）

| 环节 | 看到的毛病 | 根因 | 修法 |
| --- | --- | --- | --- |
| 树枝 v1 | 枝干交接处露白缝、子枝像贴上去的 | 用两段胶囊近似，没有纸色底遮挡 | 改成精确左右缘多边形 `poly`；画每根枝条先铺底色 `PAPER` 填充，再画裁剪排线与轮廓，让后画枝条自然盖住接口 |
| 树枝 v2 | 子枝根部一圈「封口横刺」，像 T 字钉子 | 子枝轮廓从根部中点开始画，横截面线露在父枝表面 | `trimLeading` + `pointInPoly` + 22 次二分求父枝外精确交点；子枝起点沿父枝切线回缩 `backOff` 且宽度连续 `childW0 = fw` |
| 排线 | 暗部像梳齿/条形码，或糊成死灰块 | 等距短横齿、无层次 | `hatch()` 双笔压桶 + 起止 trim + 法向微弯；双层 `clipPath`（枝干体 ∩ 波浪阴影带），粗枝 `w0 >= 5.5` 叠交叉排线与点刻 |
| 枝端 / 叶柄 | 枝端多出小横线；叶片悬空露缝 | `tipD` 未检查后续遮挡；叶柄从枝边缘起步 | `tipD` 检查 `laterLimbs` 遮挡再决定是否画；叶柄向枝内埋入 `translate(-2.6 0)` |
| 枝头标签 | 字被细枝穿过看不清；四组标签错位 | 细枝线穿字；`labelY` 参考点不统一 | 文字加 `paint-order: stroke` 纸色光晕（`stroke-width: 3.5px`）；统一取最小 `y` 基准偏移、对齐 `labelX` |
| CI 类型检查 | `npm run check` 报 TS2322 | `ArborTree.astro` 把 `flaskShade`（`HatchGroup[]` 数组）直接传给 `<path d={...}>` | 外层套 `<g clip-path>`，内部 `flaskShade.map((h) => <path d={h.d} ... />)`。**这处排线之前在页面上根本没渲染出来**，肉眼只以为颜色淡——说明 `tsc --noEmit` 不够，必须跑含 `astro check` 的 `npm run check` |
| 打印底色 | 第 3 页正文下方一大片米色块 | 只把 `body` 改白，`html` 还是 `--paper` 米色，`body::after` 纸纹还在 | `@media print { html, body { background: #fff !important; min-height: 0 !important } body::after { display: none !important } }` |
| 打印标签列 | `CodeMirror 6` 断行；改 `nowrap` 后整串跨列压字 | inline span 上加 nowrap 连 `::before` 分隔符一起失去换行机会 | `.items span { display: inline-block; white-space: nowrap }`——标签内部不拆，标签之间正常换行 |
| 打印印章 | 印章掉到座右铭下一行 | 打印列窄 + `flex-wrap: wrap` + 座右铭字大 | `flex-wrap: nowrap` + 座右铭 `11pt` + 印章 `svg` 缩到 `28px` |
| 打印页数 | Colophon 溢到第 4 页 | 各章屏幕 padding 太大、树图太高 | 定点两处分页（Experience 前、Skills 前 `break-before: page`），每章 `padding-block: 8–12px`，树图打印限宽 `80%`，稳定 3 页 |
| 打印纸型 | 同一 CSS 导出 PDF 变 4 页 | `@page` 只写 `margin: 13mm` 没写 `size`，`preferCSSPageSize: true` 让纸型回退成 Letter（比 A4 短 17.6mm） | 脚本默认 `format: 'A4', preferCSSPageSize: false`，并在 `pdf()` 前重新 `emulateMedia({ media: 'print' })` 等 250ms |
| Playwright | 直接 `goto('file:///...svg')` 超时 | Chrome 对顶层 SVG 文档的 `load` 处理特殊 | 检测本地 `.svg` 文件时读内容内联进 HTML 用 `page.setContent` |
| 撤销测试 | `fill('陈亦然')` 后点撤销「无效」 | 默认范例姓名本来就是「陈亦然」，填同名不触发变更 | 测撤销/重做要用与默认值不同的字符串（如「黄测试」），断言「撤销后消失、重做后恢复」双向成立 |

---

## 5. 验证矩阵（全部真实跑过）

以下命令均在本地 Node `v22.20.0` 下执行通过：

| 检查项 | 命令 / 方法 | 实测结果 |
| --- | --- | --- |
| 类型与模板检查（与 CI 一致） | `npm run check`（`astro check` + `npm run check:resume`） | 0 errors，`resume` tsc 通过 |
| 完整构建（与 CI 一致） | `npm run build`（`make-redirects` → `build:resume` → `astro build`） | exit 0，`dist/resume/index.html` 正常生成 |
| 链接与必需文件校验 | `npm run verify` | 通过（4098 个链接 / 26 个文件） |
| 废弃域名残留 | `grep -rl "hhxpoint\.io" dist public/resume \| wc -l` | `0` |
| 静态产物（`dist`）桌面 1440 | 本地静态服务器 + Playwright 访问 `/`、`/work/`、`/about/` | 全部 HTTP 200，`scrollWidth - innerWidth = 0` |
| 静态产物手机 390（dpr 2） | Playwright 访问 `/`、`/work/`、`/about/`、`/resume/` | 全部 HTTP 200，`overflow = 0`，截图目检 CTA 完整 |
| 静态产物真实点击导航 | 从 `/about/` 点击 `a[href="/resume/"]` | 落到 `/resume/`，标题 `简历工坊 · hhxpoint`，`.paper-frame` 与「陈亦然」存在 |
| 本地 dev（4321）点击导航 | 从 `/about/` 点击 `a[href="/resume/"]` | 落到 `http://127.0.0.1:4321/resume/`，渲染简历工坊，`is404 = false` |
| About 打印 PDF | Playwright `page.pdf`（A4、13mm margin、printBackground） | 3 页，逐页 Read 目检：白底、无跨页断字、印章同行 |
| 页面运行时错误 | 监听 `pageerror` | `[]`（0 报错） |

线上部署后还会用同一套 Playwright 脚本对 `https://hhxpoint.github.io` 做「真实点击导航 + 手机 390 + 图版存在」复验，结果补记在第 7 节。

---

## 6. 沉淀的设计 Skill：`ink-editorial-design`

为了下次做任何新页面/新图版都能直接复用这套审美和方法，已经把验证过的规则、代码和踩坑记录打包成标准 Qoder Skill。

### 6.1 安装位置（两处内容一致）

- **项目级（随仓库走，协作者 clone 下来就能用）**：`.qoder/skills/ink-editorial-design/`
- **用户级（本机所有项目都能调用）**：`C:\Users\卒星轩\.qoder-cn\skills\ink-editorial-design\`

### 6.2 目录与内容

```text
ink-editorial-design/
├── SKILL.md                        # 触发描述 + 不可妥协底线 + 7 步标准工作流
├── scripts/
│   ├── sketch.mjs                  # 零依赖纯代码钢笔画 SVG 图元库 + 生命之树枝干几何（含 --self-test / --demo）
│   └── shot.mjs                    # Playwright 截图 / 溢出与报错审计 / 打印块高测量 / A4 PDF 导出
└── references/
    ├── aesthetics.md               # 精确 hex 色板、字体分工、朱砂 3–6% 纪律、母题配方、纸纹滤镜参数
    ├── svg-plates.md               # 双桶排线、双层 clipPath、画家算法、棱镜不交叉色散、书页弯曲文字、Astro 模板坑
    ├── qa-print-mobile.md          # 截图闭环纪律、伪影辨别、A4 1024.25px 预算与定点分页、390 工具壳四修法、/resume/ 路由坑
    └── case-study.md               # TABULA I、SCHEDA AUCTORIS、简历工坊三个完整蓝图与失败→修复对照表
```

### 6.3 以后怎么用

1. 重开一个 Qoder 会话（或在当前会话运行 `/skills reload`）。
2. 三种触发方式任选：
   - 显式输入 `/ink-editorial-design`；
   - 直接说人话，比如「帮我把这个项目页做成博物学手稿 / 达尔文手绘图版风」「用钢笔画排线和纸墨朱砂风做一张产品原理图」「做一个活字印刷感的工具页」——description 里已配好中英文触发词；
   - 用 `/skills list` 确认它已被加载。
3. 脚本可直接单独用（不依赖 Skill 触发）：
   ```bash
   # 排线/枝干/图元库自测 + 生成一张演示图版 SVG
   node .qoder/skills/ink-editorial-design/scripts/sketch.mjs --self-test
   node .qoder/skills/ink-editorial-design/scripts/sketch.mjs --demo /tmp/demo.svg

   # 真实浏览器截图 + 溢出审计（--cwd 指向有 playwright-core 的项目根）
   node .qoder/skills/ink-editorial-design/scripts/shot.mjs --cwd . --url http://127.0.0.1:4321/work/ --out /tmp/work --selector .plate-svg

   # 手机 390 全页截图 / 打印块高测量 / A4 PDF
   node .qoder/skills/ink-editorial-design/scripts/shot.mjs --cwd . --url http://127.0.0.1:4321/about/ --out /tmp/m --width 390 --height 844 --dpr 2 --full
   node .qoder/skills/ink-editorial-design/scripts/shot.mjs --cwd . --url http://127.0.0.1:4321/about/ --out /tmp/p --measure-print
   node .qoder/skills/ink-editorial-design/scripts/shot.mjs --cwd . --url http://127.0.0.1:4321/about/ --out /tmp/pdf --pdf /tmp/about.pdf
   ```

---

## 7. 部署与上线验收记录

### 7.1 部署链路

- 分支策略：本轮工作在 `feat/competitions` 分支分 4 个语义化 commit 提交（页脚与赛事卡、写作阅读改版、作品/关于/简历与 dev 路由、文档与 Skill），随后 `git switch main && git merge --ff-only feat/competitions` 快进合并到 `main` 并推送 `origin main`。
- GitHub Actions：`.github/workflows/deploy.yml` 在 push 到 `main` 时自动执行 `npm ci` → `npm run check` → `npm run build`（内部先 `npm --prefix resume ci && vite build` 生成 `public/resume/`，再 `astro build` 复制进 `dist/resume/`）→ `npm run verify` → 上传 `dist` → 部署到 GitHub Pages。
- 定时任务兼容：赛事雷达的 `competitions.yml` 每 12 小时由 bot 向 `main` 推数据（带 `[skip ci]`）。若推送时遇到远端被 bot 抢先更新导致 non-fast-forward，先 `git pull --rebase origin main` 再 push，绝不强推。

### 7.2 线上真实浏览器验收

- **CI 记录**：
  - push `8e47e2c` 触发 run `51282549796`：`Check and build`（`npm ci` / `npm run check` / `npm run build` / `npm run verify` / 上传 artifact）与 `Deploy` 全部 success，总耗时 `1m59s`（其中 `Deploy` 17s）。
  - 关闭旧 `hhxpoint/resume` Pages 后手动触发 run `51283766092`（`workflow_dispatch`）：success，`https://hhxpoint.github.io/resume/` 正确切换到新版简历工坊。
- **线上 Playwright 实测（对 `https://hhxpoint.github.io`，带防缓存时间戳）**：

| 场景 | 实测结果 |
| --- | --- |
| 桌面 1440：`/`、`/work/`、`/about/`、`/writing/`、`/competitions/`、`/resume/` | 全部 HTTP 200，`overflow = 0`，`is404 = false`，标题正确；作品页含 `TABULA I` 手稿 SVG，关于页含 `SCHEDA AUCTORIS` 棱镜档案卡，简历页含 `.paper-frame`（含范例姓名「陈亦然」） |
| 线上从 `/about/` 点导航「简历」 | 落到 `https://hhxpoint.github.io/resume/`，标题 `简历工坊 · hhxpoint`，`.paper-frame` 渲染，`is404: false`，`overflow: 0` |
| 线上从 `/work/` 点导航「简历」 | 同样直达 `https://hhxpoint.github.io/resume/` 简历工坊 |
| 线上访问 `/resume`（不带斜杠） | 自动跳转到 `/resume/`（最终 200，简历工坊正常挂载） |
| 手机 390（dpr 2）：`/work/`、`/about/`、`/resume/` | 全部 HTTP 200，`overflow = 0`；简历页 `ctaRight = 376 <= 390`，纸面 `frameRight = 377 <= 390`，「导出 PDF 简历」独占一行完整可见（截图已目检） |
| 冷缓存首屏可交互时间（等到 `.paper-frame` 出现，`domcontentloaded` 后实测） | 桌面 1440 约 `2.4s`、手机 390 约 `1.7s`（自托管中文字库带 `font-display: swap` 后台渐进替换，不阻塞正文显示） |
| 运行时 JS 错误 | `pageerrors: []`（全程 0 报错） |

- **本地预览（`http://127.0.0.1:4321`）同步验收**：重启干净的 dev server 后，`/resume/` 直接 200；`/resume` 不带斜杠 301 到 `/resume/` 后 200；从 `/about/` 点击导航「简历」Playwright 实测落地 `/resume/`、`.paper-frame` 含「陈亦然」、`is404: false`、`overflow: 0`。
