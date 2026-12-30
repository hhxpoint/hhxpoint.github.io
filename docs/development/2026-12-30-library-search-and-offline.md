# 文献库混合检索、RAG 与本地离线兜底记录（2026-12-30）

接 [2026-12-29-library-bibliotheca.md](2026-12-29-library-bibliotheca.md)。这一轮给文献库加上了 12 组 74 叶领域细分（LLM 拆预训练/后训练/评测等、多模态拆语音/图像/视频生成、具身智能等）、OpenAlex 引用指标、15 家实验室技术博客与报告（Officinae，1,797 条，不混入正式论文引用统计）、云端混合检索 + Llama 3.3 70B RAG 综述，以及**掐断服务器后也能真用的本地离线兜底**。后端架构与 Cloudflare 免费额度细节另见数据仓文档 [search-and-cloud-architecture.md](https://github.com/hhxpoint/ai-paper-library/blob/main/docs/search-and-cloud-architecture.md)，本文聚焦前端、本地 Web Worker、离线包设计与实测踩坑。

## 1. 当前规模与数据口径（诚实红线）

- 正式录用论文 `totalPapers = 171,100`（主轨道 151,845），索引总条数 `count = 172,897`（多出的是 1,797 条博客/报告）。
- 引用来自 OpenAlex 单一 work 被引数，覆盖 145,043 / 171,100（84.77%，统计日期 2026-12-30）；未收录的显示「引用未收录」，绝不写假 `0`。Officinae 博客/报告 `c: null`，不进引用统计。
- arXiv 精确映射 `ax` 覆盖 121,079（70.77%），前端 PDF 阅读优先 `https://arxiv.org/pdf/<ax>`，拿不到 arXiv 才回退官方 proceedings PDF / DOI / 主页，不再一律直跳易 404 的裸 PDF。
- 奖项与等级：`aw` 只放官方出处奖项（Best/Outstanding 共 411 篇），`p`/`flags` 放 Oral/Spotlight/Highlight（共 10,831 篇）。统计和筛选两处都要看。

## 2. 本地两段式索引加载（`src/scripts/lib/library-search.worker.mjs`）

慢网（国内直连 GitHub Pages）下，一次性拉完所有索引才能搜等于不可用。现在把本地检索拆成两段：

- **Stage 1（5.89MB gz 核心）**：只拉 `lex`、`meta`、`tags`、`coarse`、`cvec`、`concepts` 等非向量文件。就绪后立即 post `phase: 'ready', vecReady: false`，页面状态显示「BM25 就绪 · 向量精排后台补载中」，本地 BM25、74 叶标签筛选、年份/会议/奖项筛选立刻可用。
- **Stage 2（6 个 `vec-*.bin.gz` 约 18MB）**：等**第一次本地搜索已经把 `result` 消息发回主线程之后**再延迟 1.5s 启动（若 20s 内用户一直没搜，兜底定时器自动启动），并发压到 **2** 下载。完成后挂载 `bundle.vec` 并 post `phase: 'vec-ready'`，主线程更新为「BM25 + 向量混合检索全部就绪」；若当前页面停在本地结果上，用当前 `bench.gen` 静默重搜一次升级排序，不闪 loading。
- **为什么不在 `ready` 后马上拉向量**：实测第一版 Stage 2 和首屏卡片水合同时抢 GitHub Pages 直连带宽与浏览器 HTTP/1.1 并发连接（6 个连接被大文件占满），首屏结果反而超时。先出结果再后台补向量，体感差距是「20 秒卡住」和「几秒就能搜」的区别。
- `hybrid-core.mjs` 中 `vecWeight: (qVec && vec) ? 1.0 : 0`、`pureBrowse = !hasBm && !(qVec && vec) && hasFilter`：向量包没到时绝不把权重分给空向量，纯筛选查询（如 `iclr oral`）走全量精确过滤并按引用排序。

## 3. 离线卡片水合演进：分片 JSON → `cm` 包 → HTTP Range `cards.dat`

本地检索只产出文档下标 `d`，要渲染标题、作者、奖项、PDF/arXiv 链接、摘要片段还得水合卡片字段。试了三代方案：

1. **直接拉主分片 JSON（`shards/<v>/<y>.json`）**：一页 20 张卡分散在十几个年份分片，要下几十 MB，完全不可用。
2. **紧凑分片包 `cm/<si>.json.gz`**：构建期把每分片压成 13 字段紧凑数组再 gzip，平均 ~289KB/片。比主分片小很多，但冷缓存下一页 20 张卡分散在 15 个分片时仍要拉约 4MB 压缩包。
3. **当前主路径：`cards.dat` + HTTP Range 按字节取单卡**：
   - 构建脚本 `scripts/prepare-library-index.mjs` 按 docIdx `d = 0..172896` 顺序生成未压缩 UTF-8 文件 `public/library-index/cards.dat`（172,897 行，约 79.8MB，平均每行 478 字节）和 `card-offsets.bin.gz`（`Uint32Array(N+1)` 字节偏移表 gzip，线上约 565KB，首次水合时拉一次并缓存）。
   - 每行 11 个 Tab 分隔字段：`t, a, p, aw(\x01 分隔), pdf, url, ax, tr, lab, ab180, pid`。所有字段先经 `.replace(/[\x00-\x1f]+/g, ' ')` 清洗，杜绝标题/摘要里夹换行或 Tab 破坏列对齐。
   - 映射 `d` 时用 `meta.bin.gz` 的 `MetaArrays` 里 `sidx`/`row` 建 `(si,row) -> d` 反查表（抽样 50 条对源分片 0 mismatch），保证按 docIdx 排列和检索下标严格一致。
   - Worker 水合时对每张卡只发 `Range: bytes=start-end` 请求到**同源** `https://hhxpoint.github.io/library-index/cards.dat`（或本地同源测试服务），一页 20 张卡 HTTP/2 多路复用只传约 10KB。
   - **必须校验 `res.status === 206`**：如果遇到不支持 Range 的静态服务器返回 `200`，立刻 `res.body.cancel()` 中止下载，防止把 80MB 整文件拉下来，然后回退 `cm` 包；`cm` 也失败再回退 `ctx`（Pages 已不打包主分片 JSON，省掉约 73MB，`dist` 约 494MB，在 GitHub Pages 1GB 限额内）。
   - 引用数 `c` 直接取本地 `meta.cit[d]`（`0xffffffff` 记为 `null` 即未收录），标签 `f` 由本地 `tags` 的 `docLeafIds(d)` 得出，不额外发请求。
   - 摘要展开优先请求 `.abs.json`（在线时走 Worker `/shard` 代理拿完整摘要），离线 404/失败后用 `cards.dat` 自带的 `ab180`（180 字摘要片段）兜底，用户断网也能看到真实摘要开头而不是报错。

## 4. 云端优先与降级状态机（`src/scripts/library.ts`）

- 页面加载先探云端健康（`/health` 或 `/manifest`），成功点亮 `#lib-cloud-badge.is-up`，模式徽标 `#lib-mode-badge` 显示「云端混合检索 · 本地随时兜底」。此时 `/search` 传 `hydrateCount: 20`，云端直接返回检索结果和服务端水合好的 `cards`，一次请求出整页卡片。
- 云端请求失败、超时或健康检查不过：徽标切「云端不可用」，模式徽标切「本地离线兜底」，走本地 Worker 检索；摘要框如实显示「本地离线检索（BM25 · 向量补载中）」或「本地离线混合检索」。
- RAG 按钮 `#lib-rag-mode` 防抢跑：读点击瞬间 `#lib-q` 当前值，`cloudRagInFlight` + `#lib-rag-panel[data-rag-state]` 管理状态，避免本地搜索预览把云端综述的完成态覆盖掉。云端 `/ask` 返回 `mode: 'retrieve'`（超时/超额/模型失败降级）时如实展示统计综述，不冒充 LLM。
- **CSS 坑**：`.lib-off-grid` 等 class 自带 `display: grid/flex` 会覆盖 HTML `hidden` 属性（浏览器默认 UA 样式优先级低于作者 class 规则）。必须加 `.lib-page [hidden]{display:none!important}`，否则离线面板关不掉。
- **打印坑**：打印名录容器 `#lib-print-list` 放在 `.lib-bench` 外面并在 SSR 时预填真实条目；`beforeprint` 里若 `bench.currentCards` 为空要保留 SSR 名录不要清空。测 `page.pdf()` 必须用**全新开的 page**（禁止先 `emulateMedia('print')` 再导 PDF，否则 Chromium 会把整页光栅化成几十 MB 位图）。

## 5. 跨仓一致性约束

- `src/scripts/lib/hybrid-core.mjs`（主站）与 `ai-paper-library/workers/library-api/src/hybrid-core.mjs`（Worker）是同一份混合检索核心，**修改后必须两边同步且字节一致**。
- 数据索引 pin 提交 SHA（当前 `0041ac4c9c5cc86da4d197ac8acf15bd79a07a7b`）同时出现在 `src/data/library/source.json` 和 Worker `wrangler.toml` 的 `INDEX_REF`。本地离线包按 `d` 寻址、`row` 与 `d` 的映射按这份数据构建，三者不锁同一个 commit 就会出现「云端搜到的 row 和本地 `d` 对不上号」的串卡事故。
- 部署流水线 `.github/workflows/deploy.yml` 在 `Install dependencies` 之后、`Astro type check` 之前运行 `node scripts/prepare-library-index.mjs`（本地有 sibling 数据仓 `data/` 时优先读本地，`.files.json` marker 记录期望文件数与 sha，文件列表变了会自动重建）。`public/library-index/`、`public/library-shards/` 均在 `.gitignore`。

## 6. 测试断言的血泪教训（别写假阳性 E2E）

1. **页面自带约 18 张 SSR 静态 `.lib-pcard`**：测试只写 `waitForSelector('.lib-pcard')` 或断言卡片数 `>= 15`，在 Worker 还没返回时就会「秒过」。必须同时等 `#lib-result-summary` 文本包含 `本页`（且包含 `本地离线` 或 `耗时`）并且不以 `正在准备` 开头。
2. **`正在准备本地离线索引并检索…` 本身就含子串「本地离线」**：用 `.includes('本地离线')` 等结果完成会误判。完成态要匹配 `耗时` 或 `BM25 候选` 等只有真实结果才有的字段。
3. **离线测试掐网要掐全**：同时 `route.abort` 掉 `biblio-api.hhxpoint.me`、`*.jsdelivr.net`、`raw.githubusercontent.com`；测本地摘要展开时 `.abs.json` 请求 404 后走 `ab180` 兜底是设计内回退，**统计失败请求时要排除 `.abs.json`**，别把兜底回退当成主分片拉取失败。
4. **本地静态测试服务器默认不支持 Range**：Node 手写的 `http.createServer` 如果只回 `200` 全文件，Worker 会因为非 `206` 全部回退 `cm`，让你误以为 Range 生效了。测试服务器要解析 `req.headers.range` 回 `206` + `Content-Range`，并在测试里断言 206 响应次数和总字节数（验证一页 20 卡只传几 KB 到几十 KB）。
5. **Playwright 路由延迟向量包**：用 `ctx.route('**/library-index/vec-*.bin.gz', ...)` 把响应 `setTimeout` 20 秒再 fulfill，可以稳定复现「BM25 先可用、向量后到」的真实慢网窗口。

## 7. 实测验收数字（真实浏览器 Playwright）

- **本地两阶段 E2E（向量人为延迟 20s）**：Stage 1 核心 9.67s（热缓存）就绪；向量未到时搜「具身智能 机器人抓取」出 20 张带真实作者和 arXiv PDF 链接的卡；`iclr oral` 走纯筛选精确出结果；80 次 Range 206 请求总共只传 **40.3KB**，`ctx/*.json` 和主分片 JSON 请求均为 **0**；向量补载完成后自动重搜升级「本地离线混合检索」，0 pageerror。
- **线上云端**：`https://hhxpoint.github.io/library/` 云端徽标 `is-up`，搜「具身智能 预训练」2.42s 返回 20 张云水合卡片、60 个 arXiv PDF 链接（含卡片内多链接），RAG 正常返回 `is-rag` 且引用编号合法。
- **线上断服务器实测（掐断 Worker API + jsDelivr + raw）**：
  - 国内直连慢速 Pages：5.89MB 核心 110.0s 就绪、121.0s 出首批本地结果；随后搜「具身智能 预训练」返回 20 卡，20 次 Range 206 只传 **10.4KB**（检索计算 458ms），徽标如实显示「本地离线兜底」，18MB 向量在剩余窗口内未下完但 BM25 全程可用。
  - 正常带宽（代理）：31.1s 核心就绪、37.3s 首批结果、50.9s 向量全部补完自动升级混合检索，0 pageerror。
- 桌面 1440 与手机 390/360 横向溢出均为 0；A4 打印 PDF 19 页纯矢量约 2.63MB；`gh api repos/hhxpoint/library/pages` 保持 404（无同名仓库 Pages 抢 `/library/` 路由）。
- 已知小现象：Playwright 在全页刚加载完时截 `page.screenshot()` 偶发截到纯纸色（滚动位置/入场过渡时序），DOM 断言全过、延时截图正常，不是页面空白 bug。

## 8. 域名到期风险与永久免费备用域名（2026-12-30 实操记录）

背景：`biblio-api.hhxpoint.me` 是付费域名 `hhxpoint.me` 的子域名，主域名到期不续费会导致 Worker 自定义域解析失效（页面 `hhxpoint.github.io/library/` 与本地离线检索本身不受影响，只是失去云端 bge-m3 和 Llama 综述）。用户担心以后续费预算不稳定，要求加一个不依赖续费的永久免费备用入口。

### 已完成（2026-12-30）

- **Cloudflare 预建 $0 Free Zone**：`biblio-hhxpoint.cn.eu.org`（Zone ID `a0306de4276783e1c70af95db0f3c643`，状态 `pending`，DNSSEC `disabled`）。注意 Cloudflare 的 NS **按 Zone 分配**：这个 Zone 分到 `bart.ns.cloudflare.com` 和 `rosa.ns.cloudflare.com`，与账号下其他 Zone 不同，必须按 Zone 自己的 `name_servers` 填。
- **EU.org 域名申请已提交入库**：联系人 Handle 验证通过后（注意 EU.org 官方明确警告不要用 Gmail，QQ/Outlook 等非 Gmail 邮箱可用），在 `/arf/en/domain/new/` 提交 `biblio-hhxpoint.cn.eu.org`，`level=3`（推荐档：查 NS 名 + SOA + NS 应答），`f1/f2` 填上述两个 NS，`i1/i2`（glue IP）留空。官方 12 个 NS 节点（IPv4/IPv6）SOA serial 一致、NS 查询全 `ok`，返回请求号 `20261230134618-arf-46196`，当前等待人工审核（几天到 1–4 周），永久 0 元无年度续期。
- **域名选型经验**：EU.org 直申根域 `xxx.eu.org` 受 `top-policy.html` 非扩张条款约束（国家子域能满足就会拒根下申请），所以国内项目选 `xxx.cn.eu.org` 更稳。备选 DigitalPlat `dpdns.org`（新版后台在 `dashboard.digitalplat.org`）注册快但需每 365 天在到期前 180 天内手动免费续期，可作为第二备胎。详细渠道对比与字段说明见数据仓文档 [search-and-cloud-architecture.md 第 6 节](https://github.com/hhxpoint/ai-paper-library/blob/main/docs/search-and-cloud-architecture.md#6-域名依赖关系与域名到期怎么办)。

### 待域名审核通过后上线的前端改动（尚未实施，勿当作已上线）

- Worker `wrangler.toml` 的 `routes` 同时保留 `biblio-api.hhxpoint.me` 并加挂 `biblio-hhxpoint.cn.eu.org`（两条 `custom_domain = true`）；Worker 代码无需改（CORS 看 Origin `https://hhxpoint.github.io`，内部缓存键固定）。
- `src/scripts/library.ts` 把单一 `API_BASE` 改为 `API_BASES` 列表（主域名优先，备用域名其次）：健康检查或 `/search` / `/ask` 遇到 DNS/连接失败、超时、5xx 时，先切下一个远端 base 重试，全部失败才进入本地离线兜底；当前优选地址缓存在 `sessionStorage`。
- 验收标准：Playwright 拦截并掐断 `biblio-api.hhxpoint.me`（模拟 `hhxpoint.me` 到期）而不拦备用域名时，云端徽标仍为云端可用、`/search` 和 `/ask` 正常返回结果，且 0 pageerror。
