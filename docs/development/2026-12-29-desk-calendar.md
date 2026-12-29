# 右上角案头翻页小台历（2026-12-29）

## 目标与形态

在每页右上角做一个动态翻页小台历，纸墨朱砂体系、纯代码绘制（无 AI 位图、无 emoji 图标），与站内手稿图版同源。

- 组件 `src/components/DeskCalendar.astro`，样式 `src/styles/desk-calendar.css`，脚本 `src/scripts/desk-calendar.ts`；挂在 `BaseLayout.astro` 的 `<SiteHeader />` 后，`<DeskCalendar transition:persist="desk-calendar" />`。
- 三档屏宽自适应（同一组件，不复制 DOM）：
  - `≥1700px`：右上角外侧留白完整展开双环翻页台历（136×194px，`top: header + 22px`、`right: 24px`、`z-index: 79`，根节点 `pointer-events: none`，只有卡片交互）。
  - `981–1699px`：右侧边缘收成 30px 宽书脊书签签（`DEC` / 斜体日期 / 竖排「日历手札」/ 朱砂方印）；悬停展开完整卡片，移开 240ms 收起；键盘聚焦书签签按 Enter 钉住；`×`、Esc、外部点击收起。
  - `≤980px`：书签签隐藏，页眉放 `29 DEC` 日期小印章按钮（`data-cal-toggle`），点开纸签弹层，`×`、Esc、外部点击关闭；`@media print` 全部隐藏。

## 三个内容页片（`pos` 0→1→2 循环）

1. 日期页：`FOL. {doy}`、中文月份 + 年份细线、Instrument Serif 斜体大号日 + 朱砂圆点、`周X Weekday`、Ma Shan Zheng 朱砂「宜 …」批注（16 条按年内日序取模，−3.2° 微倾）。
2. 手札便签 `NOTA`：拉丁格言（Instrument Serif italic）+ 6 字内中文短句（不换行）+ 朱砂 `H` 小印与 `in officina`。
3. 年内比例 `RATIO`：年内第几日 / 365 进度条（朱砂端点）；页脚线上主机（`hhxpoint.github.io`）只读拉 `https://count.hhxpoint.me/stats?path=/` 显示「到访 uv · 访问 pv」（6s 超时、10 分钟刷新，失败回退「还剩 N 天跨年」），本地不请求避免跨域报错。

## 翻页物理与状态机（`desk-calendar.ts`）

- 双铰链纸叶：`.cal-turn`（`transform-origin: 50% 0%`）旋转 `rotateX(360u)` + 微摆 `rotateZ` + `translateZ` 从 `+2px`（纸堆前）过渡到 `−4px`（纸堆后，`u∈[0.42,0.56]`），下半程落到 `.cal-under` 后面由 3D 深度自然遮挡，无透明度过渡跳变。
- 两段纸身弯曲：`.cal-seg1`（上 92px）+ `.cal-seg2`（下 60px，`rotateX(bend)` 惯性滞后角 `−23·4u(1−u)·dir`），折痕阴影与分段光照按角度实时计算；纸纹用 SVG `feTurbulence` data-URI 烘好 alpha，不用 `mix-blend-mode`/`filter`（避免拍平 `preserve-3d`）。
- 缓动：1120ms quintic `smootherstep`；反向 `‹` 从 360° 倒回 0°（正面内容直接放目标页片）；连点队列 `flipQueue`（最多缓存 3 步）逐页消化；点纸面或 `‹ ›`、方向键 `ArrowLeft/ArrowRight` 均可翻。
- 自动翻与日期维护：闲置 15s 自动翻一页（悬停、聚焦、展开、页面隐藏、`prefers-reduced-motion` 时暂停；减弱动画直接瞬时换页无 3D 动画）；跨零点 `00:00:03` 定时器 + `focus` / `visibilitychange` 兜底检查日期 key，跨天自动翻到第 0 片并同步书签签与页眉小印章日期。

## 踩坑与约束（后续改动注意）

- **`transition:persist` 必须写固定字符串**：不写值时 Astro 自动生成 `astro-xxxx-1` / `astro-xxxx-10`（随各页组件序号变化），跨页 ID 不同导致节点被重建、页码归零。同时组件根元素必须透传 `Astro.props`（`{...rest}`），否则指令属性不会落到 DOM。
- 兜底重绑定：文档/窗口级监听都检查 `root.isConnected`（节点若被替换旧监听自动失效），并在 `astro:page-load` 调 `initDeskCalendar()` 为新节点补绑，`cal:sync` 事件做收起与日期同步。
- **悬停弹层不能「盖住触发器后又用触发器监听 mouseenter」**：中屏展开卡片覆盖书签签，`×` 位置恰好落在书签签上方，收起瞬间光标落回书签签会立即重弹。已改为根节点 `pointerover`/`pointerout`（`relatedTarget` 过滤内部移动）+ `suppressHover`（主动关闭后直到指针真正离开 root 前忽略悬停展开）。
- Playwright `page.clock.runFor` 推进虚拟时钟只更新 JS 状态，截图仍抓合成器旧帧；要精确抽帧验证 3D 翻页轨迹，需在 `addInitScript` 接管 `requestAnimationFrame` 队列和 `performance.now()`，每次步进后真实等待约 140ms 让浏览器合成再截图。

## 验证记录

- 本地（`http://127.0.0.1:4325` preview）：
  - 抽帧正反向 19 帧：0°→360° / 360°→0° 连续弯曲、环顶上方翻到背面、落回纸堆遮挡正常，结束 `.cal-turn` `visibility:hidden`。
  - 连点 3 次队列走完落点正确；ClientRouter 跳到 `/writing/` 后 `sameNode: true`、DOM 中仅 1 个 `.desk-cal`、页码保留。
  - 跨零点 mock 时钟：`29`（周二）→ `30`（周三）；4 条格言、16 条「宜」批注、长统计数字排版零横纵溢出。
  - 碰撞审计（含祖先 overflow 裁剪矩形相交）在 8 条路由 × 6 档宽度（1875/1720/1700/1440/1024/981）× 3 个滚动位置全部 0 碰撞、横向 `scrollWidth` 溢出 0、pageerror 0。
  - `prefers-reduced-motion` 瞬时切页；真实悬停 40s 不自动翻、移开 15s 后恢复；中屏悬停展开/移开收起/Enter 钉住/`×` 关闭/Esc 关闭全通过；移动端 390/360 页眉小印章开合、外部点击、Esc、弹层内翻页全通过；打印媒体下台历与小印章 `display:none`。
