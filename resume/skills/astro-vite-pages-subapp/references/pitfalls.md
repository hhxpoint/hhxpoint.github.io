# 实战排坑记录（hhxpoint.io/resume 上线）

本文记录一次真实上线过程中遇到的全部故障，按"现象 → 根因 → 修复"组织。子应用为 `resume/`，宿主站为 Astro `hhxpoint.github.io`，部署走 GitHub Actions → Pages。

## A. CI / 部署类

### A1. Actions `Astro type check` step 失败，报大量 TS7006 / TS2741 / TS7026
- **现象**：日志行形如 `resume/src/components/editor/ContentEditor.tsx:283 - error ts(7006): Parameter 'g' implicitly has an 'any' type.` 以及 `JSX element implicitly has type 'any' because no interface 'JSX.IntrinsicElements' exists.`。
- **根因**：宿主根 `tsconfig.json` 为 `{"include":["**/*"]}`，`astro check` 把 `resume/src/**/*.tsx` 也纳入检查，而根配置基于 `astro/tsconfigs/strict`，不含 React JSX 运行时类型；本地 `npm run build` 用子应用自己的 tsconfig 所以不报错。
- **修复**：根 tsconfig `exclude` 从 `["dist","node_modules"]` 改为 `["dist","node_modules","resume"]`。

### A2. 修完 A1 后 `npm --prefix resume run check` step 仍失败
- **现象**：日志路径**不带** `resume/` 前缀（如 `src/store/useResumeStore.ts(93,31): error TS7006`），并有 `vite.config.ts(2,19): error TS2307: Cannot find module '@vitejs/plugin-react'`。
- **根因**：工作流只执行了根 `npm ci`，没装子应用依赖；`check:resume` 原本是 `npm --prefix resume run check`，直接跑 tsc 时 `resume/node_modules` 不存在，所有参数推断退化为 `any`，第三方模块也找不到。
- **区分技巧**：路径带 `resume/` 前缀 = 根 `astro check` 误扫（A1）；路径不带前缀 = 子应用自身 check（A2）。
- **修复**：`check:resume` 改为 `npm --prefix resume ci && npm --prefix resume run check`，与 `build:resume` 保持一致。

### A3. 部署成功但访问 `/resume/` 404
- **根因排查顺序**：① 验证器 `scripts/verify-site.mjs` 的 `required` 是否含 `resume/index.html`（不含则产物缺失也无感知）；② Vite `base` 是否为 `/resume/`；③ `outDir` 是否写入宿主 `public/resume/`；④ Actions 日志确认 `Upload Pages artifact` path 为 `dist`。
- **本项目验证通过的日志特征**：`✓ built in 1.61s`（resume）、`18 page(s) built`、`Verified 553 internal links and 21 required files.`、`./resume/index.html` 出现在上传清单。

### A4. 用 git commit 对象触发空部署失败
- **现象**：`gh api -f parents=<sha>` 返回 422 `For 'properties/parents', "xxx" is not an array.`
- **根因**：`-f` 无法表达 JSON 数组。
- **修复**：不要构造空提交；改一个文件（哪怕 README 加注释）push 即触发。tsconfig/package.json 的修复本身已是 push，会自动触发。

## B. gh api 同步类（网络受限）

### B1. MCP `create_or_update_file` 返回成功但远程无变化
- **现象**：调用显示 ok，但 Git tree / contents 里文件仍是旧内容或根本不存在。
- **根因**：集成侧权限不足，写调用被静默拒绝。
- **修复**：改用 `gh api --method PUT repos/{owner}/{repo}/contents/{path}`；并且**任何写操作后都回读校验**，绝不凭返回值判断成功。

### B2. `gh api` 偶发 502 / timeout
- **修复**：封装 retry，循环里奇偶次切换代理/直连：
  ```js
  const env = direct ? {...process.env, HTTPS_PROXY:'',HTTP_PROXY:'',https_proxy:'',http_proxy:''} : process.env
  ```
  单次失败不抛错，重试 12–24 次；仍失败再报 `last.stderr`。

### B3. 读 content + sha 解析错位
- **现象**：拼 `".content + '|' + .sha"` 后 `lastIndexOf('|')` 切分，偶发 409 `does not match <sha>`。
- **根因**：base64 字符串里可能出现 `|`，切分点错误。
- **修复**：两次独立调用取 `.content` 与 `.sha`，各自 `.trim()`；sha 去掉包裹的引号。

### B4. 422 `content is not valid Base64`
- **根因**：把 `Buffer.toString('base64')` 尾部的 `=` 用 `replace(/=+$/,'')` 去掉了。
- **修复**：保留完整 base64 padding。

### B5. 重复写入造成重复插入
- **现象**：`src/data/site.ts` 导航里"简历"出现两次；`verify-site.mjs` 的 `resume/index.html` 出现两次。
- **根因**：同步脚本重试时，前一次实际已落库但返回被判失败，重试再次执行 `replace` 插入。
- **修复**：写入前判断目标是否已存在或已修正；`if (body.includes(marker)) skip`。这是幂等性问题，务必处理。

### B6. 大 tarball 下载截断
- **现象**：`gh api repos/.../tarball/main` 得到 6.1 MB 文件，`tar -xzf` 报 `gzip: stdin: unexpected end of file`。
- **修复**：不用 tarball。用 `git/trees/main?recursive=1` 拿 blob 路径列表，逐文件 `contents/{path}?ref=main --jq .content` 拉取并 base64 解码写盘。

### B7. 校验本地与远程一致性
- **方法**：对 Git tree 每个 blob，`git hash-object <local>` 与 tree 里的 `sha` 对比。本次 101 个文件仅 `assets/project-composition.svg` 因本地快照 2 字节换行差误报，非本次改动，人工确认即可。

### B8. 本地 curl 访问线上域名失败
- **现象**：`hhxpoint.io` 返回 `CONNECT tunnel failed 502`，`github.io` 返回 `CRYPT_E_REVOCATION_OFFLINE`。
- **判断**：这是本机代理/证书问题，不是站点故障。用 WebFetch 从外部读页面标题确认已上线（SPA 页面 body 为空但 `<title>` 可读）。

## C. 子应用实现类

### C1. file:// 打开产物白屏
- **根因**：Vite `base: '/resume/'` 生成绝对路径 `/resume/assets/...`，file:// 下解析到文件系统根。
- **修复**：起静态服务器以 `public/` 为根，访问 `http://127.0.0.1:PORT/resume/`。

### C2. 字体产物体积翻倍
- **根因**：`@fontsource` 的 `chinese-simplified-400.css` 等默认同时 `@font-face` 引入 woff 与 woff2。
- **修复**：写自定义 `fonts.css`，`src` 只保留 `.woff2` 文件（引用 `node_modules/@fontsource/*/files/` 下具体文件名），main.tsx 改为 import 该 css。

### C3. 默认排版超出一页
- **现象**：默认范例导出为 2 页，第 2 页只有零星内容。
- **修复**：逐步收紧主题参数（字号 9.2pt / 行高 1.28 / 模块间距 7px / 紧凑页边距），用 `print-check.mjs` 生成 PDF + pdfjs 提取文本确认 `pages: 1` 且含关键姓名/数字。

### C4. 编辑面板拖拽 / 手风琴类型细节
- `SectionState` 无 `id`，接入 dnd-kit 时映射 `{ id: key, ...section }`。
- 手风琴 `open` state 需允许 `null`，否则从预览定位后无法收起。
- `normalizeResume` 对 `ResumeData` 的索引赋值需经 `unknown` 中转以满足 TS。
