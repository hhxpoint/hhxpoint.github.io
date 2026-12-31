# 算法栏目（/algo/）：TABULA ALGORITHMORUM 设计与验证记录

日期：2026-12-31

## 1. 目标与取舍

参考 labuladong 速成路线图 + 右侧讲义抽屉 + 左代码右可视化调试器的三段式体验，做成本站纸墨朱砂（Ink Editorial）风格的手绘博物学图志，而不是照搬其 UI，也不是题单目录。

- **只给 C++17 与 Python 3**：代码刻意写得直白（普通数组、显式 `Node` 结构体、清晰变量名），每行用 `@@tag|code` 标注语义锚点，切语言时保持当前步序号和「该行第 k/n 次执行」的语义位置。
- **凝练而非堆量**：9 编 79 个核心模型、241 组内置样本。每个模型必须带四件套讲义（`idea` 一句话直觉 / `pattern` 朱砂口诀 / `invariant` 核心不变量 / `pitfalls` 朱批避坑 ≥2 条）与 ≥2 道真实习题链接（LeetCode 等）。
- **纯代码图形**：路线图、Hero 图版、六类可视化视图全部由 SVG / DOM 代码生成，不用位图插画、不用 emoji，朱砂只用于当前活跃状态与批注（约 3–6% 面积）。
- **学习闭环**：路线图（可拖拽/缩放/搜索/筛选/收藏/标记已掌握，`localStorage` 持久化）→ 点纸签开讲义抽屉 → 「进实验室拆一遍」→ 单步调试台（单步、自动播放 0.5×–4×、进度条、行点击循环跳「第 k/n 次」、变量表、递归调用栈签、自定义输入、全屏、深链 `?view=lab&a=...&lang=...`）。

## 2. 目录与数据流

- `src/pages/algo/index.astro`：页面骨架、纸墨图版 SVG、抽屉与实验室 DOM 容器。
- `src/styles/algo.css`：栏目全部样式；视图网格 2 栏并排，`strip` 视图独占一行。
- `src/lib/algo/`：
  - `types.ts`：`Lang`、`GroupId`、`View`（`array | grid | tree | graph | strip | rects`）、`TraceStep`、`TraceRun`、`Algorithm`。
  - `builder.ts`：`parseSource` 解析 `@@tag|`（顶格标记，`|` 后保留缩进）返回 `{ code, tags: Record<string, number> }`；`Tracer`（`push(at, note, views, extra)` / `done(...)`）与视图构造器。
  - `catalog.ts`：79 个条目的轻量目录（标题、拉丁/英文名、编组、难度、时空复杂度、前置 `prereq`、`spine` 主线标记、搜索标签），首屏路线图不加载任何算法实现。
  - `loaders.ts`：按 9 个编组做动态 `import()` 分包与 Promise 缓存，首次点开某编讲义才拉该编代码。
  - `groups/*.ts`：9 个文件实现全部 79 个 `Algorithm`。每个模型提供 `code.cpp` / `code.py`、`run(stdin)`（产出带语义 tag 的 `steps` 和 `stdout`）与 `presets`。
- `src/scripts/algo-app.ts`：状态机与交互编排；`astro:page-load` 幂等初始化（`root.dataset.bound`），`astro:before-swap` 用 `AbortController` 清理监听与 Worker。
- `src/scripts/algo/`：
  - `roadmap.ts`：纯 SVG 3×3 卷轴卡片地图，每编 2 列纸签 chip，章节进度环与「已掌握」脚注，前置依赖汇总成编间贝塞尔箭头 + 主线朱砂虚线。
  - `trace.worker.ts` + `trace-client.ts`：自定义输入在 Web Worker 里执行 `run(stdin)` 并缓存 Promise，避免卡主线程；缓存 key 用 `` `${id}\u0000${stdin}` ``（源码写转义，不写原始 NUL 字节）。
  - `views.ts`：六类视图的键控持久 DOM 复用渲染与 CSS transition 过渡；树视图按节点包围盒计算目标 viewBox，用 rAF `tweenViewBox` 平滑移动相机，返回值纸签 `sub` 放节点右侧避免压父子边。
  - `highlight.ts`：轻量 C++/Python 语法着色（不引重型编辑器内核，控制包体）。

## 3. 三方一致性验证（`npm run verify:algo`）

`scripts/algo/verify.mjs` 用 esbuild 把 `src/lib/algo/groups/*.ts` 打成临时 bundle 后在 Node 中执行，并对每个模型：

1. 校验四件套讲义、习题数、`inputHint`、样本数与标签唯一性；`prereq` 全部指向存在的目录 ID、无自依赖、目录无孤儿条目（有 `--group` 过滤时跳过孤儿全量断言）。
2. 解析 `@@tag` 确认无残留标记、C++ 含可执行 `main`；每个样本的每一步都命中非空 `tag`（且该 tag 在 C++ 与 Python 源码里都存在）、步数在 3..3000、视图数 1..3、`note` 非空、序列化无 `NaN`/`undefined`、末步 `result` 与期望输出一致。
3. 跑 JS `run(stdin)` 比对 `stdout`。
4. 用 `g++ -O2 -std=c++17` 真编译每个模型的 C++ 程序并执行全部样本比对 stdout。
5. 用 `python -X utf8 main.py` 真执行全部 Python 样本比对 stdout（stdout 比较统一去 `\r` 再 trim，兼容 Windows CRLF）。
   支持单编过滤（如 `node scripts/algo/verify.mjs tree --skip-cpp`）和 `--skip-cpp` / `--syntax-only`。已接入 `.github/workflows/deploy.yml`（`Astro type check` 之后、`Build static site` 之前，`timeout-minutes: 12`）。

实测全量结果（本地 Windows，Node 22）：

```
[algo-verify] C++ compiled 79 programs (executed all presets)
[algo-verify] Python executed 79 programs across all presets
[algo-verify] ALL PASSED: {"algorithms":79,"presets":241,"cppPrograms":79,"pyPrograms":241,"steps":10257}
real 4m6s
```

## 4. 浏览器 QA 与截图迭代

`scripts/algo/qa-browser.mjs [baseUrl] [outDir]` 用 `playwright-core` 驱动本机 Playwright 缓存的 Chromium 1223，覆盖 19 项断言：路线图溢出、抽屉讲义、抽屉进实验室、单步计数、切 Python 行映射、点行循环跳「第 k/n 次」、Worker 自定义输入（`push 9 / push 4 / min / pop / min` 期望 `4\n9`）、深链 URL、全屏/Esc、ClientRouter 去 `/writing/` 再回 `/algo/` 重绑交互、深链 `max-depth` / `grid-bfs` / `knapsack-01`、1440/1920/390/360 四档横向溢出、首页 `#ch-algo` 与顶栏「算法」入口。

- 视觉自比共做 3 轮：R1 定抽屉与实验室骨架；R2 改地图 2 列纸签、树动态取景与右侧返回值签、手机一卡宽横拖；R3 确认双栏视图、调用栈 chips、抽屉状态按钮单行排列与顶栏单行省略号。
- 最终结果：dev server 与生产构建 `astro preview` 上均为 `checks=19 failures=0 runtimeErrors=0`，1440/1920/390/360 横向溢出均为 0。
- 整站验证：`npm run build`（含 `build:resume`）与 `npm run verify` 通过（7234 条内链、109 个必需文件，130 个页面）。

## 5. 踩过的坑与根因（复用防再犯）

1. **本机环境变量污染导致 sharp/Astro 挂起**：默认 shell 带 `VIPSHOME` 与 `NODE_PATH` 时，Astro/sharp 会加载错误 DLL 或模块而卡死。本机跑 Astro 必须：
   `export PATH="/d/workbuddy/.workbuddy/binaries/node/versions/22.23.4-6:$PATH"` 并 `env -u VIPSHOME -u NODE_PATH ASTRO_TELEMETRY_DISABLED=1 ...`。
2. **g++ 链接 `ld returned 116` exit**：Git Bash 默认 PATH 的 `/mingw64` 与 `collect2` 找到的 `ld` 冲突。`verify.mjs` 在 `win32` 下自动把 `C:\msys64\ucrt64\bin` 前置到 `PATH` 并设 `COMPILER_PATH=C:/msys64/ucrt64/bin`。
3. **Vite Worker 生产构建报 `Invalid value "iife" for option "worker.format"`**：`new Worker(new URL(...), { type: 'module' })` 默认按 iife 打包，遇到代码分包直接失败；dev 模式不打包所以只在 `astro build` 暴露。修复：`astro.config.mjs` 的 `vite.worker.format = 'es'`。
4. **手写模板字符串里嵌入原始 `\x00` 字节**：文件被 `grep` / git 识别为 binary。改用 `\\u0000` 转义。
5. **视图嵌套数组 `[makeViews()]`**：`Tracer.push` 第三个参数是扁平 `View[]`，多包一层数组会导致 TypeScript 报 `View[][]` 不匹配，运行时也会渲染出空白 panel（`graph-base.ts` 曾有 34 处，已全部解包并复验）。
6. **SVG 地图拖拽吞点击**：对 `.rm-node` 调 `svg.setPointerCapture` 会把随后的 click 重定向到 `svg`，纸签点不开抽屉。处理：鼠标按下起点在 `.rm-node` 内则不启动拖拽；`pointerup` 显式释放 capture；click 检查 `dragMoved`；触屏允许在卡片空白处拖动平移。
7. **Playwright Windows 稳定性三件套**：
   - launch 参数加 `'--no-sandbox', '--disable-gpu', '--no-zygote'`，否则 headless 偶发崩溃；
   - `--no-zygote` 下同一 tab 第二次跨文档 `page.goto` 会挂起 30s，改为每个测试场景新建 browser context/page 并用 `waitUntil: 'commit'`；
   - `locator.screenshot()` 对超出视口下半部的元素会画出「下半截被整齐裁掉、填背景色」的假象，实验室截图改为滚动定位后截整视口（视口高 1280，临时把 sticky modebar 设为 static）。
   - `astro-dev-toolbar` 注入隐藏样式避免挡画面。
8. **Astro 模板内裸 `{}`**：SVG `<text>` 里的 C++ 代码含 `{` `}` 会被当模板表达式解析报错，需写 `&#123;` / `&#125;`。
9. **路由安全**：未创建 `hhxpoint/algo` 或 `hhxpoint/algorithms` 同名子仓（已确认均 404），不会开 Pages 抢占用户站 `hhxpoint.github.io/algo/` 路由；未触碰 `/oj/` redirects、Cloudflare 访客计数与 `bibliotheca-api`。
10. **MinGW 能编过 ≠ Linux 能编过**：`tree.ts` 的 `CPP_WIN_IO` 常量未包 `#ifdef _WIN32` 就写了 `<io.h>` 和无宏保护的 `_setmode(_fileno(stdout), _O_BINARY)`，本地 MinGW 全过，CI ubuntu `g++` 首轮拦下 3 个模型（`bst-search-insert` / `segment-tree` / `fenwick-tree`）。`_setmode` 只是把 Windows stdout 的 `\n` 转成二进制不变成 `\r\n`，而验证脚本 `normOut` 本来就归一化换行，故把全部 28 个 `#ifdef _WIN32` 头文件块、31 处 `_setmode` 与 `CPP_WIN_IO` 一并从展示代码中删除，C++ 只留 `#include <bits/stdc++.h>` 纯标准写法。清理后本地全量三方复验仍 79/79 全过；CI ubuntu 上全量 C++ 编译+执行约 25 秒、Python 全量约 1 秒，整个 `verify:algo` 步骤约 33 秒。

## 6. 发布与线上实测记录

- CI：首次 run `52914611249` 被上述 `<io.h>` 问题拦下；清理后 run `52915282371` 全绿（`Check and build` 2m05s，其中 `verify:algo` 约 33s；`Deploy` 28s）。
- 线上地址：`https://hhxpoint.github.io/algo/` 返回 HTTP 200，标题 `算法图版 · Codex Algorithmorum — hhxpoint`；`hhxpoint/algo` 与 `hhxpoint/algorithms` 仓库均不存在（404），无同名 Pages 抢路由。首页顶栏第 09 项「算法」与首页第 05 章节「算法：拆开黑盒，看每一步」均上线。
- 线上浏览器 QA：`QA_PROXY=http://127.0.0.1:7897 node scripts/algo/qa-browser.mjs https://hhxpoint.github.io D:/tmp/algo-qa-live2` → `checks=20 failures=0 runtimeErrors=0`（新增「自定义输入无报错提示」检查）。
- 线上实测经验：大陆直连 GitHub Pages 不走代理时，首次动态 import 懒加载分组 chunk 可能耗时约 25s（诊断实测 `max-depth` 深链直连 24.95s 出面板，走代理 8.44s），全程无 `pageerror` / `requestfailed`。因此 `qa-browser.mjs` 支持 `QA_PROXY` 环境变量，`openScene` 选择器超时放宽到 60s，自定义输入测试由固定 `waitForTimeout(1000)` 改为 `waitForFunction` 等 `[data-custom-run]` 的 `disabled` 恢复 `false`（真实完成状态），避免慢网络下读到旧 trace 的结果误判失败。

## 7. 间歇性「算法模块加载失败」根因与彻底修复（2026-12-31 第二阶段）

### 根因（不只是「第一次要缓存一下」）

1. **分包懒加载 + GitHub Pages HTTP 缓存只有 10 分钟**：模型代码按 9 编拆成 `groups/*.ts` 动态 `import()`，首次点开某编才拉对应 chunk；GitHub Pages 响应头是 `Cache-Control: max-age=600`。大陆跨境直连慢或抖动时首拉容易失败；每次重新部署后旧 hash 文件被替换，10 分钟外旧页面引用的旧文件名直接 404。
2. **失败后内存 Promise 缓存把 rejected Promise 永久留下**：原 `loadGroup` 把第一次失败的 Promise 存进 `Map` 不清掉，导致同页再点这个编永远走同一个失败 Promise。
3. **更底层的铁证——Chromium 文档模块表（module map）会记住失败的 `import()` URL**：本地 `astro preview` 用 Playwright 拦截 `tree.CkmFZIQ3.js` 实验，在 `loadGroup` 里做 3 次页面内 `import()` 重试，三次全部 reject 但网络层请求计数只有 `1`（第 2、3 次根本没发网络请求，被模块表直接判失败）。另外实测 Vite 对 `.ts` 写 `?url` 只会返回 `data:video/mp2t;base64,...`（原始 TS 源码），不能拿来做绕过模块表的替代 URL。

### 修复方案

- **提前预热，让失败少发生**：
  - 地图加载完成后空闲后台预取全部 9 编（总量约 150KB gzip，间隔 1.1s 渐进拉，页面隐藏时顺延，离开页面清理定时器）。
  - 鼠标悬停 / 键盘聚焦地图纸签时立即 `prefetchGroup(item.group)`。
- **失败不再永久记在内存**：`loadGroup` 失败时从 `cache` 删除该 rejected Promise。
- **主线程分包拉取失败走「带状态还原的一次性整页恢复」**（放弃无效的同 URL 页面内重试）：
  - `algo-app.ts` 的 `autoRecoverChunk(kind, id)` 用 `sessionStorage` 记录 `key = kind:id` 与时间戳，2 分钟内同一目标最多自动 `location.reload()` 一次（防断网死循环刷新）。
  - 实验室刷新前把 `view=lab&a=<id>&lang=<lang>` 写进 URL，刷新后深链自动打开该实验室。
  - 抽屉刷新前把算法 ID 写入 `sessionStorage`（`hhx-algo-reopen-drawer-v1`），刷新后 boot 消费并清除该 key、自动 `openDrawer(reopenId)` 回到原讲义抽屉。
  - 若自动恢复后仍然失败（例如真的断网），错误框给出「点此重新拉取 / 重新加载」按钮，点击同样走带状态还原的刷新恢复。
- **自定义输入 Worker 分两步计时 + 干净重启**：
  - Worker 拉模块成功后先发 `{ type: 'loaded' }`，客户端据此把 60s「拉取模型超时」切换为 8s「计算超时」，按钮阶段文案在「拉取模型中…」与「正在生成轨迹…」间切换（带 token 防旧请求覆盖新状态）。
  - 模块下载阶段就失败（`moduleLoaded === false`）时客户端 `resetWorker()` 销毁旧 Worker；下次运行新建 `Worker` 获得全新模块表，能真正重新联网拉分包，不需要刷新整页。

### 自动化回归（`scripts/algo/qa-browser.mjs` 第 7 组故障注入）

- 7a：路由拦截 `tree.<hash>.js`（注意主线程分包文件名是点号分隔，Worker 分包是连字符）仅第一次 abort：验证页面自动刷新一次后讲义抽屉自动重开且 `.dr-notes-grid` 完整加载。
- 7b：拦截 `backtrack.<hash>.js` 连续 2 次 abort（首次加载失败 → 自动刷新 1 次仍失败）：验证防循环守卫生效、出现 `[data-lab-retry]`，随后网络恢复点击按钮直接回到 N 皇后实验室。
- 7c：验证空闲后台预取 22s 内把 9 个主线程分组 chunk 全部拉齐。

本地生产构建（`astro build` + `astro preview`）实测结果：

- `scripts/algo/qa-browser.mjs`：`checks=24 failures=0 runtimeErrors=0`（20 项基础 + 7a 1 项 + 7b 2 项 + 7c 1 项）。
- 7a 抽屉讲义首次分包断网后页面自动刷新一次、抽屉自动重开且讲义完整；7b 连续两次失败防循环守卫生效，网络恢复后点「重新加载」直接进入实验室。
- Worker 自定义输入额外验证：路由 abort Worker 分包 `stack-heap-hash-<hash>.js` 一次 → 首次「生成轨迹」报错，不刷新整页再点一次「生成轨迹」→ 新建 Worker 重新拉包成功，末步结果 `49`、错误提示清空、`pageErrors=0`。
- `astro check` 0 错误；`node scripts/verify-site.mjs` 通过（7234 条内链、109 个必需文件）。

线上发布与实测（提交 `27dc1f9`）：

- CI run `52923193520` 全绿（Astro type check、三方 `verify:algo`、build、link verify、Deploy 29s）。
- `https://hhxpoint.github.io/algo/` HTTP 200；线上浏览器 QA（走 `QA_PROXY`）`checks=24 failures=0 runtimeErrors=0`，含 7a/7b 线上真实故障注入恢复与 7c 空闲 9 编预取全部通过。
