# 文献库 Bibliotheca 上线记录（2026-12-29）

## 1. 定位与边界

- 路径 `/library/`，导航放在「论文历 Codex」之后、「关于」之前，共 9 个一级导航项。
- 数据源是独立公开仓 `hhxpoint/ai-paper-library`（**不开 GitHub Pages**），GitHub Actions `daily.yml`（UTC 02:37）每天全量检索 15 个 CCF-A/B 顶会正式录用论文：
  - `neurips, icml, iclr, cvpr, iccv, eccv, acl, emnlp, naacl, aaai, ijcai, kdd, www, acmmm, siggraph`
  - 分片落在 `data/shards/<v>/<y>.json`（外层带 `v,y`，单条含 `i,t,a,p,pr,tr,aw,pdf,url,doi` 等短键）；摘要单独存 `<y>.abs.json` 侧车，前端点「摘要」才按需加载。
  - 主分片按 `(-有奖, -presRank, title.lower())` 排序，保证首屏先看到 Best / Outstanding / Oral。
- 主站只提交压缩后的 `src/data/library/{manifest.json,featured.json,source.json}` 三份小快照；全量分片留在数据仓，浏览器按锁定的 40 位 `source.commit` 走 jsDelivr + raw.githubusercontent 双镜像拉取。

## 2. 数据诚实性红线

- 只收正式录用论文；严禁混入 Reject / Withdraw / Desk Reject / Workshop / Journal Track / Front Matter / 重复海报条目。
- 标签只写来源明确给出的 Best / Outstanding / Honorable Mention / Oral / Spotlight / Highlight 等；`tr` 记录 Findings、Industry、KDD ADS / Datasets & Benchmarks / AI for Sciences / Blue Sky Ideas 等非主轨道，「仅主轨道」一键排除。
- 无可靠 PDF 链接时不伪造 PDF 按钮：显示真实主页/DOI 与 arXiv 标题检索链接；ACM DL / OpenReview / AAAI OJS 首次访问的人机验证在 UI 中提前说明。

## 3. 前端实现要点（`src/scripts/library.ts`）

- `export {}` + `declare global { interface Window { __LIB_MANIFEST__?: ManifestData } }` 保证 `tsc --strict` 把文件当模块处理。
- Astro `<ClientRouter />` 兼容：入口 `initLibrary(root)` 用 `root.dataset.libBound` 幂等，`AbortController` 在 `astro:before-swap` 清理全部监听；监听 `astro:page-load` 重挂。
- 分片队列：`loadShard` / `loadAbs` Promise 去重，`enqueue` 优先加载与当前筛选相关的年份，`ensureRelevantLoaded` 支撑筛选/搜索时的定向补载，`startBackgroundLoad` 闲时补齐剩余分片。镜像请求超时 12s / 22s 两轮重试。
- BibTeX key 与转义规则和 Python 端一致：key = 第一作者末 token 字母小写 + 年份 + 标题首个非停用词字母；`bibEscape` 去掉 `\{}` 并转义 `% & # _`。
- 打印：`beforeprint` 把当前筛选结果填入 `#lib-print-list`（无筛选/未加载完时回退 SSR 卡片快照），交互台 `.lib-bench` 在打印态隐藏。

## 4. 踩坑与根因（这次真踩过的）

1. **Node 20.18 跑 `npm run check` 崩在 `ERR_REQUIRE_ESM`**：`@astrojs/language-server` CJS 里 `require('@astrojs/astro2tsx')`（ESM）。Node 22.12+ 原生支持 `require(ESM)`，且 Node 22.15+ 才有 `zlib.createZstdDecompress`。本机默认 `C:\Program Files\nodejs` 是 v20.18.0，改用 Node `v22.23.4`（`D:\workbuddy\.workbuddy\binaries\node\versions\22.23.4-6`）后 `check` / `build` / `verify` 全绿。CI `setup-node` 固定 `node-version: 22`。
2. **主站 `undici` v7 在 Node 20 下报 `createZstdDecompress.bind is undefined`**：`scripts/sync-library.mjs` 不再依赖 `undici` 包。直连用原生 `fetch`，回退用系统 `curl`（Windows 为 `curl.exe`，Linux 为 `curl`），代理只在显式配置了 `HTTPS_PROXY/HTTP_PROXY`（或本机 Windows 默认 `127.0.0.1:7897`）时追加 `-x`，避免 Ubuntu CI 误连不存在的 7897。
3. **纯代码 SVG 抽屉柜漏画**：`drawerClosed(...)` 返回字符串没 `out.push(...)`，导致图版只剩外框和空位。修复后用 Playwright 路由本地 `@fontsource` 字体离线渲染 OG 卡 `public/og/library.png`，比 `sharp` 可靠（主站未装 `sharp`），Windows ESM 动态 import 记得用 `pathToFileURL`。
4. **KDD 2026 官网 `/papers/` 不是静态表格**：内嵌 `const cycle1Papers = [...]` / `cycle2Papers = [...]` JS 数组，字符串里含裸换行导致 `json.loads` 失败。数据仓 `sources_kdd.py` 用状态机只把引号内的 `\n` 转义成 `\\n`，再 `raw_decode`；解析出 1408 篇、100% 带 `10.1145` DOI 与 PDF，含 AI for Sciences / Blue Sky Ideas 独立 `tr`。
5. **SIGGRAPH PaperCopilot `status=Poster` 是跨场次重复条目**（380 行只有 76 个唯一标题）：`pc_is_accepted` 只收 `Technical Paper` 与 `TOG Paper`，链接取 `url_paper` 日程页。
6. **Crossref 限流下的假阴性**：瞬时 429/超时不写 `{"miss":true}`，只有完整响应且精确标题匹配不到才缓存 miss；GitHub Actions 干净直连 IP 跑全量补齐剩余 DOI 最快，本机代理批量查标题又慢又易触发 429。
7. **链接率守卫 85% 的用意**：防的是「解析错位导致整批没链接」（如 links=0 的 KDD 2023/2024 未补 DOI 前），不是苛求早年 SIGGRAPH 89.5% 的日程链接覆盖率；真实坏年份仍被拦下并保留上一版分片。
8. **Crossref 填充在链接守卫之前**：守卫在 `build.py` `_finish_build`（约 619 行）按 `pdf or url` 统计链接率，而 Phase 2 `fill_missing` 会写入 `doi` 并回填 `url=https://doi.org/...`、对 `10.1145/` 派生官方 `dl.acm.org/doi/pdf/` 链接。因此 KDD 2023/2024 社区名单本地 `--skip-doi-fill` 时 `links=0` 被拒是预期，线上带 Crossref 跑即可过守卫；`_apply` 每 200 条落盘一次 `cache/title_doi.json`，瞬时失败只记 `failed_queries` 不写假 miss。
9. **数据仓每日全量构建必须持久化 HTTP 缓存**：`HttpClient` 默认缓存 `.cache/http`（TTL 24h）但 `.gitignore` 忽略该目录，Actions 每次全新 checkout 会重抓全部历史网页，逼近 120 分钟 `timeout-minutes` 上限。`daily.yml` 已加 `actions/cache/restore` 与 `if: always()` 的 `cache/save`（key 用 `${{ github.run_id }}` 保证每次可保存、前缀 restore-keys 复用最近一次），且手动触发支持 `venues` / `skip_doi` 输入做分组补跑（partial run 会保留其他会场 manifest 条目与分片）。主站 `sync-library.mjs` 的 GitHub API 请求在 CI 下带 `secrets.GITHUB_TOKEN`，避免共享出口 IP 匿名限流。

## 5. 日常运维命令

```bash
# 本地（Node >= 22）
node scripts/sync-library.mjs --sha <40位commit>   # 锁定数据仓版本
node scripts/sync-library.mjs                       # 取数据仓 main 最新
npm run check && npm run build && npm run verify
node scripts/qa-library.mjs D:/tmp/bib-qa           # 4 尺寸截图 + 交互断言 + A4 PDF
node scripts/make-library-og.mjs                    # 重生成 OG 图（改了图版后）
```
