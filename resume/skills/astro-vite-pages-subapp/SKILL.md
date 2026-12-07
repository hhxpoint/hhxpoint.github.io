---
name: astro-vite-pages-subapp
description: 在已有 Astro 静态站（如 GitHub Pages 个人站）的某个路径下挂载一个 Vite + React + TypeScript 子应用并稳定部署时使用该技能。涵盖子应用构建产物接入宿主站、根配置避免误扫子应用、CI 中子应用依赖安装、工作流验证器接线、打印/PDF 与自托管字体，以及 GitHub 直连受限时用 gh api 可靠同步文件（重试、SHA、幂等）的完整排坑流程。适用于「把前端工具挂到我的 github.io 某个路径」「Astro + 子应用部署失败」「gh api 推送后没生效」「Actions 类型检查报一堆 implicitly any」等场景。
agent_created: true
---

# Astro 站挂载 Vite 子应用并部署到 GitHub Pages

## 概述

在既有 Astro 静态站（典型如 `hhxpoint.github.io`）下，以 `/subapp/` 路径挂载一个独立的 Vite + React + TS 工具应用，复用宿主站现有的 GitHub Actions → Pages 工作流，不引入后端。本技能记录一条已实战验证可上线的路径，以及一批会让本地构建通过、却让 CI 失败或让同步"假成功"的坑。

## 工作流决策树

- 需要新增前端工具并挂到个人站子路径 → 走 **一、架构接线**
- CI（Actions）报类型错误 / 缺模块 / 部署后 404 → 走 **二、CI 必查清单**
- 无法 `git clone` / push，只能用 `gh api` 写文件 → 走 **三、gh api 可靠同步**
- 需要本地看效果 → 走 **四、本地预览**
- 遇到具体诡异现象 → 查 `references/pitfalls.md` 的故障速查表

## 一、架构接线（一次做对）

1. **子应用独立于宿主站**，放在宿主仓库下的 `subapp/` 目录。Vite 配置：
   - `base: '/subapp/'`（否则资源绝对路径 404）
   - `build.outDir: '../public/subapp'`，`emptyOutDir: true`（产物直接写进 Astro 的 `public/`，Astro build 原样复制到 `dist/subapp/`）
   - 不要在宿主站 `src/pages/` 建同名路由，让静态文件直接落地。
2. **宿主根 `package.json` 串联命令**（关键范式）：
   ```json
   "build": "node scripts/make-redirects.mjs && npm run build:subapp && astro build",
   "build:subapp": "npm --prefix subapp ci && npm --prefix subapp run build",
   "check": "astro check && npm run check:subapp",
   "check:subapp": "npm --prefix subapp ci && npm --prefix subapp run check"
   ```
   `check:subapp` **必须**像 `build:subapp` 一样先 `npm --prefix subapp ci`，否则 CI 只装了根依赖、子应用 `node_modules` 缺失，类型检查会爆 `Cannot find module`。
3. **宿主根 `tsconfig.json`** 的 `include` 常为 `["**/*"]`，会把子应用的 `.tsx` 也扫进 `astro check`，因根配置无 React JSX 支持而报海量 `TS7006/TS2741/TS7026`。在 `exclude` 加上 `"subapp"`。
4. **`.gitignore`** 加 `public/subapp/`（构建产物）与 `*.tsbuildinfo`。
5. **宿主接线处都要补入口**：导航 `src/data/site.ts`、作品列表 `src/data/projects.ts`、验证器 `scripts/verify-site.mjs` 的 `required` 数组加 `'subapp/index.html'`。
6. **字体**：用 `@fontsource` 时，默认 CSS 同时打包 woff + woff2 导致体积翻倍；改为自定义 `@font-face` 只引 woff2，产物可从 ~17 MB 降到 ~6 MB。

## 二、CI 必查清单（部署失败时逐条核对）

按顺序核对，每项都对应一个真实踩过的失败：

1. `astro check` 是否误扫子应用 → 根 tsconfig `exclude` 含 `subapp`。
2. `check:subapp` / `build:subapp` 是否带 `npm --prefix subapp ci`。
3. 验证器必需文件是否含 `subapp/index.html`；否则 `npm run verify` 不覆盖，部署内容缺失也不会报错。
4. Actions 日志定位法：先取失败的 run → jobs → 失败 step 名 → 下载该 job 日志 grep `error TS|##[error]`。失败在 `astro check` step 还是 `npm --prefix subapp run check` step，决定了改 tsconfig 还是改 package.json（日志里路径是否带 `subapp/` 前缀可区分）。
5. 修改后无需单独"空提交触发"——任何 push 到 main 都会触发；真正要触发时用改文件的方式，不要构造 git commit 对象（`-f parents=` 传数组会 422）。

## 三、gh api 可靠同步（git 不可用时）

当 `git clone`/`push` 被网络阻断但 `gh api` 可用时，用 `scripts/sync-gh-files.mjs` 作为模板。铁律：

- **MCP 的 `create_or_update_file` 可能返回成功但根本没落库**（权限不足）。写完必须回读校验，或直接用 `gh api --method PUT`。以 Git tree / contents 的实际结果为准，不信调用返回值。
- **代理与直连交替重试**：`gh api` 偶发 502/timeout；重试时奇数次清掉 `HTTPS_PROXY/HTTP_PROXY/https_proxy/http_proxy`。封装一个 `retry(fn)` 循环 12–24 次。
- **SHA 分开读**：不要用 `.content + "|" + .sha` 拼接再 `lastIndexOf('|')` 解析，base64 内容里可能出现分隔符导致错位。分别两次调用取 `.content` 和 `.sha`，并 `.trim()`。
- **base64 保留 padding**：`Buffer.toString('base64')` 的尾部 `=` 不要 strip，否则 422 `content is not valid Base64`。
- **写入带 sha**：PUT 更新已有文件必须带 `sha`，否则 409。
- **幂等**：重试式写入会造成同一行被插入两次（导航、required 数组）。写前先判断目标文本是否已存在或是否已修正，已是最新则跳过。
- **大 tarball 会被截断**：`gh api tarball` 下载 6 MB 文件常见 `unexpected end of file`。改为用 Git tree 拿路径列表，逐文件 `contents/{path}?ref=main` 拉取。
- **校验一致性**：本地文件与远程用 `git hash-object <file>` 对照 tree 里的 blob sha，可一次性发现漏同步/错同步。注意二进制或含换行差异的静态资源会误报，需人工确认。

## 四、本地预览

Vite 子应用产物在 `public/subapp/`，用 `file://` 打开 `index.html` 会因 `base: '/subapp/'` 的绝对路径找不到资源而白屏。起一个静态服务器把 `public/` 作为根，访问 `http://127.0.0.1:PORT/subapp/`。`/scripts/serve-static.mjs` 是可用模板。

## 五、打印 / 矢量 PDF（若子应用含导出）

- 用 `react-to-print` + `@media print`，`@page { size: A4; margin: 0 }` 由容器 padding 控制页边距，避免浏览器页眉页脚。
- 每条独立条目加 `break-inside: avoid`，模块标题加 `break-after: avoid`。
- 校验"是矢量文字而非图片"：生成 PDF 后用 `pdfjs-dist` 提取文本，能读到姓名/数字即通过；同时确认页数（默认范例应力争收敛到一页，通过字号/行高/模块间距调节）。
- 导出文件名用 `{姓名}-{求职意向}-简历.pdf` 形式在 `documentTitle` 里设置。

## 资源

- `references/pitfalls.md`：逐条故障现象 → 根因 → 修复的完整排坑记录（含本次实战日志线索）。
- `scripts/sync-gh-files.mjs`：带重试、SHA、幂等保护的 gh api 文件同步模板。
- `scripts/serve-static.mjs`：本地预览用静态服务器模板。
