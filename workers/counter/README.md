# hhxpoint-counter

`hhxpoint.github.io` 的第一方匿名访问计数：Cloudflare Worker + D1，线上地址 `https://count.hhxpoint.me`。

## 接口

| 路由 | 作用 |
| --- | --- |
| `GET /hit?path=/writing/foo/` | 记一次访问（PV +1，新访客 UV +1），返回最新数字；`path` 缺省或非法返回 400 |
| `GET /stats?path=/writing/foo/` | 只读，不计数 |
| `GET /` | 健康检查，返回 `{ ok: true, service: "hhxpoint-counter" }` |

成功响应：

```json
{ "ok": true, "site": { "pv": 12, "uv": 3 }, "page": { "pv": 4 } }
```

约束与过滤：

- 只允许 `ALLOWED_ORIGINS` 里的 `Origin`（当前仅 `https://hhxpoint.github.io`），其余返回 403；响应带 `Access-Control-Allow-Origin` 与 `Cache-Control: no-store`。
- 常见爬虫 UA（bot / spider / curl / python / headless 等）和 `Sec-Purpose: prefetch` 请求不计数，只返回当前数字。
- 去重：`sha256(VISITOR_SALT | CF-Connecting-IP | User-Agent)`，`visitors` 表只存这个加盐哈希，不存原始 IP / UA，不下发任何 Cookie 或客户端标识。
- 计数用单条 `INSERT … ON CONFLICT DO UPDATE … RETURNING` 原子自增（D1/SQLite），并发下不丢数。

## 数据（D1）

数据库 `hhxpoint-counter`（id `5e066a89-e3fc-4e37-aad5-990282270f98`，WNAM），表结构见 `migrations/0001_init.sql`：

- `site_stats(id=1, pv, uv)` 全站单行计数
- `page_stats(path, pv)` 按路径的访问量（预留给文章阅读数）
- `visitors(hash)` 访客去重

免费额度足够个人站：Workers 10 万请求/天，D1 每天 10 万行写入 / 500 万行读取、5 GB 存储，不需要绑卡。

## 本地开发

```bash
npm install
npx wrangler d1 migrations apply hhxpoint-counter --local   # 初始化本地 SQLite
printf 'VISITOR_SALT=local-dev-salt\n' > .dev.vars          # 本地测试用盐（已 gitignore）
npm run dev                                                  # http://127.0.0.1:8787
npm run typecheck
```

本地测接口（注意 `Origin` 与 `CF-Connecting-IP` 要手动带，模拟真实浏览器与访客）：

```bash
curl -s "http://127.0.0.1:8787/hit?path=/test/" \
  -H "Origin: https://hhxpoint.github.io" \
  -A "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/143.0.0.0 Safari/537.36" \
  -H "CF-Connecting-IP: 1.2.3.4"
```

## 部署

认证用 Cloudflare 全局 API Key（`cfk_` 前缀，`X-Auth-Email` + `X-Auth-Key`），放在本机
`~/.config/hhxpoint/counter.env`（凭据本体另存入私有加密仓库 `hhxpoint/vault`），
wrangler 读取的环境变量：`CLOUDFLARE_API_KEY`、`CLOUDFLARE_EMAIL`、`CLOUDFLARE_ACCOUNT_ID`、`VISITOR_SALT`。

```bash
set -a; source ~/.config/hhxpoint/counter.env; set +a
npx wrangler d1 migrations apply hhxpoint-counter --remote   # 有新 migration 时
printf '%s' "$VISITOR_SALT" | npx wrangler secret put VISITOR_SALT
npx wrangler deploy                                           # 绑定 count.hhxpoint.me（custom_domain）
```

改 `VISITOR_SALT` 会让所有老访客被当成新访客（UV 会重新涨一批），一般不用动。
需要清空重来时：`npx wrangler d1 execute hhxpoint-counter --remote --command "UPDATE site_stats SET pv=0, uv=0 WHERE id=1; DELETE FROM page_stats; DELETE FROM visitors;"`

## 前端接入

`src/components/VisitorCounter.astro` 渲染页脚的 `访客 N · 访问 M`，在 `astro:page-load` 时
调 `/hit?path=<当前路径>`。只在 `hhxpoint.github.io` 上发请求；本地联调时把
`PUBLIC_COUNTER_ENDPOINT=http://127.0.0.1:8787` 传给 `astro dev/build` 即可。
接口失败 / 超时 8s 时数字保持隐藏，不显示 0 或报错。
