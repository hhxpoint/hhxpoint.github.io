# 页脚第一方访客计数：Cloudflare Worker + D1（2026-12-29）

## 目标与结论

给 hhxpoint.github.io 加「访问人数计数」，要求动态更新（不重新构建站点）、稳健自建（用户有 Cloudflare 账号）。落地为**自建 Cloudflare Worker + D1 的第一方匿名计数**，页脚显示 `访客 N · 访问 M`：

- 接口：`https://count.hhxpoint.me`（Worker `hhxpoint-counter`，自定义域绑在已有的 `hhxpoint.me` 上。`*.workers.dev` 在大陆基本不通，不能用来统计国内访客，所以一开始就排除）。
- 存储：D1 数据库 `hhxpoint-counter`（WNAM）。免费额度足够：Workers 10 万请求/天；D1 每天 500 万行读 / 10 万行写、5 GB 存储；不用绑卡。
- 不选不蒜子 / Vercount 托管版：第三方脚本、数据不在自己手里，且与站点「无第三方追踪」的原则冲突。
- 文案对齐：页脚 `Built with Astro · No trackers` → `No third-party trackers`；README 徽章「无追踪器-无第三方脚本」→「无第三方追踪-匿名访问计数」；README 条目改为如实描述第一方匿名计数（不设 Cookie、不存原始 IP/UA、只留加盐哈希去重、接口不可达时自动隐藏）。

## Worker（`workers/counter/`）

| 路由 | 行为 |
| --- | --- |
| `GET /hit?path=/writing/foo/` | 记一次访问（PV +1；新访客 UV +1），返回 `{ok, site:{pv,uv}, page:{pv}}` |
| `GET /stats?path=…` | 只读，不计数 |
| `GET /` | 健康检查 `{ok:true, service:"hhxpoint-counter"}` |

关键设计：

- **原子自增**：`INSERT INTO site_stats … ON CONFLICT(id) DO UPDATE SET pv = pv + 1, uv = uv + ? RETURNING pv, uv`（单条 SQL，D1/SQLite 原子）；`page_stats` 同法按路径记 PV（预留给文章阅读数）。
- **UV 去重**：`hash = sha256(VISITOR_SALT | CF-Connecting-IP | User-Agent)`，`INSERT OR IGNORE INTO visitors(hash)`，看 `meta.changes` 是否新访客再决定 `uv + 1`。`visitors` 表只存这个加盐哈希（盐是 Worker secret，不随库泄露），**不存原始 IP / UA，不下发 Cookie**。
- **过滤**：常见爬虫 UA（bot / crawl / spider / curl / python / headless / lighthouse…）与 `Sec-Purpose: prefetch` 请求不计数，只返回当前数字。
- **Origin 白名单**：`ALLOWED_ORIGINS` 只有 `https://hhxpoint.github.io`，其余 403；响应带 `Access-Control-Allow-Origin`、`Cache-Control: no-store`、`Vary: Origin`；OPTIONS 预检 204。
- **输入校验**：`path` 必须 `/` 开头、≤200 字符，去掉 query/hash、合并重复斜杠，否则 400；非 GET/OPTIONS 405。
- `wrangler.jsonc`：`workers_dev: false`、`preview_urls: false`；`routes: [{ pattern: "count.hhxpoint.me", custom_domain: true }]`；D1 binding `DB`；`vars.ALLOWED_ORIGINS`。`tsconfig.json` 独立（`@cloudflare/workers-types`），根 `tsconfig.json` 的 `exclude` 加了 `workers`（否则 `astro check` 会去扫 worker 的 node_modules 与 Worker 全局类型）。

表结构（`migrations/0001_init.sql`）：`site_stats(id=1, pv, uv)` 单行、`page_stats(path PK, pv)`、`visitors(hash PK)`。

## 前端（`src/components/VisitorCounter.astro`）

- 在 `.footer-meta` 里渲染 `<span class="footer-count" data-visitor-counter data-endpoint="https://count.hhxpoint.me" hidden>访客 <b data-visitor-uv>0</b> · 访问 <b data-visitor-pv>0</b></span>`，插在「前身 point_xuan · 2021—NOW」与「Built with Astro…」之间。
- 脚本挂在 `astro:page-load`（Astro 5 ClientRouter 初次用 window `load` 派发、之后每次站内导航后派发，都晚于模块脚本执行）；`window.__hhxpointCounter` 防重复注册，站内跳转后自动重计。
- 只在 `location.hostname === 'hhxpoint.github.io'` 发请求；本地联调时把 `PUBLIC_COUNTER_ENDPOINT=http://127.0.0.1:8787` 传给 `astro dev/build` 才会请求本机（防止本地开发污染线上数字）。
- `AbortController` 8s 超时 + `keepalive`；任何失败（接口不通 / 非 200 / `ok:false`）都保持 `hidden`，**不显示 0 或报错**；成功才填数字并取消隐藏。
- CSS：`.footer-count` 等宽数字 `tabular-nums`、`white-space: nowrap`，数字 `var(--ink-2)` 略深于标签；`.footer-count[hidden]{display:none}`（防作者样式覆盖 hidden）。移动端自动折行，`scrollWidth - innerWidth = 0`。

## 验证记录

- `astro check`：0 errors / 0 warnings；worker `tsc --noEmit` 通过；`npm run build` 103 页；`npm run verify` 5749 内链 + 91 必备文件通过。
- 本地 curl 10 项：首访 `pv1/uv1/page1` → 同访客再访 `pv2/uv1` → 新 IP `pv3/uv2` → 爬虫 UA 不涨 → 非法 Origin 403 → `/stats` 只读 → prefetch 不涨 → 空 path 400 → OPTIONS 204（带 CORS 头）→ POST 405。
- 本地 Playwright E2E（`wrangler dev` + 指向本机的 preview 构建）：首页 `访客 4 · 访问 5` → 刷新 `访问 6` → ClientRouter 点导航到 `/writing/` `访问 7`，UV 保持 4。
  - 踩坑：Playwright 无头 Chrome 的 UA 含 `HeadlessChrome`，被爬虫过滤挡掉（第一次 E2E 数字不涨），测试里覆盖成真实 Chrome UA 后通过——顺带证明过滤生效。
- 断网降级：停掉 `wrangler dev` 后刷新，计数器保持 `hidden`（computed `display: none`），无 pageerror。
- 线上（部署后真实 Chrome，线上 D1 先清零）：首页 `访客 1 · 访问 1` → 刷新 `1 · 2` → 站内跳转 `/writing/` `1 · 3`，三次 `/hit` 均 200；D1 行与显示完全一致（`site_stats 3/1`、`page_stats / 2、/writing/ 1`、`visitors 1`）；随后把远端三表清零，干净开张。

## 运维

- 认证：Cloudflare 全局 API Key（`cfk_` 前缀，用 `X-Auth-Email` + `X-Auth-Key`；wrangler 读 `CLOUDFLARE_API_KEY` / `CLOUDFLARE_EMAIL` / `CLOUDFLARE_ACCOUNT_ID`）。凭据不入库：本机 `~/.config/hhxpoint/counter.env`，加密备份在私有仓库 `hhxpoint/vault` 的 `cloudflare/global-api-key.txt`。
- 部署（在 `workers/counter/` 下）：`npm install` → `npx wrangler d1 migrations apply hhxpoint-counter --remote`（有新 migration 时）→ `printf '%s' "$VISITOR_SALT" | npx wrangler secret put VISITOR_SALT` → `npx wrangler deploy`。详见 `workers/counter/README.md`。
- 清零：`npx wrangler d1 execute hhxpoint-counter --remote --command "UPDATE site_stats SET pv=0, uv=0 WHERE id=1; DELETE FROM page_stats; DELETE FROM visitors;"`。
- 注意：同一 IP+UA 只算 1 个访客；更换 `VISITOR_SALT` 会让所有访客被重新计为新人（UV 回涨一批），平时不要动。
- 之后要显示「本文阅读数」：`page_stats` 已经在按路径记 PV，前端补一个字段即可。
