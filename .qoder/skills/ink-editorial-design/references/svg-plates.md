# 纯代码钢笔图版：排线、几何与画家算法（SVG Plates）

所有图版用**纯代码 SVG** 生成。不贴 AI 位图、不用外链插图。原因：矢量无限缩放不糊、可精确控制遮挡与打印、同种子每次构建完全一致、仓库无图片体积负担。

配套脚本 `scripts/sketch.mjs` 是零依赖纯 ESM，既可在 Node 脚本里调用，也可直接 `import { hatch, sline, makeLimb, renderLimbSvg } from '.../sketch.mjs'` 放进 Astro frontmatter（Vite 会把它打进 SSR bundle）。

## 1. 排线明暗（为什么不用「一排竖线」）

失败做法对比：
- **密等距直竖线**：出来是一块均匀灰板，没有体积、没有手温，像 Excel 底纹。
- **短齿横排线贴在轮廓内侧**：像鱼骨梳齿，近看一格一格扎眼（本次第一版树枝踩坑实录）。
- **整段粗线直接画长轮廓**：子枝根部出现一圈封口横刺（T 字接头）或边缘断缝。

正确做法（`sketch.mjs` 已封装）：

### `hatch(x, y, w, h, angleDeg, spacing, seed, baseW, baseO)` 的四层细节
1. **法向投影裁盒**：在旋转坐标系里求每条线与包围盒的 `slab` 交集（`lo`/`hi`），只留线段在盒内的部分。
2. **间距抖动**：法向偏移 `off = s + (r()-0.5)*spacing*0.34` —— 相邻线不完全等距，但节奏稳定。
3. **起笔落笔修剪（trim）**：两端各随机缩进 `0..min(1.1, len*0.2)`，模拟笔尖在形体内部落下与抬起，不在边缘整齐对齐。
4. **微弯弓度（bow）**：中点沿法向偏 `(r()-0.5)*1.1`，用 `Q` 二次曲线而非直线。
5. **笔压双桶合并**：62% 进桶 0（线宽 `baseW`、不透明度 `baseO`），38% 进桶 1（线宽 `×1.3`、不透明度 `×1.2` 封顶 `0.92`）。只输出 **2 个 `<path>`**（把同桶几十条线的 `M...Q...` 拼在一个 `d` 里），DOM 极小又有粗细变化。
- `stroke-linecap="round"`、`fill="none"`。对象类型 `HatchGroup = { d: string, w: number, o: number }`。
- **渲染时永远展开成 `<path>`**：`{hatchGroups.map((h) => <path d={h.d} stroke={INK} stroke-width={h.w} opacity={h.o} fill="none" stroke-linecap="round" />)}`。别把数组塞进 `d={hatchGroups}`（会产生 `[object Object]` 且 `astro check` 报 TS2322）。

### 枝干明暗：双层 clipPath（形体 ∩ 波浪阴影带）
不要只用一条轮廓 clipPath 把排线铺满整根树枝——那会让树枝一半黑一半白分界生硬。正确结构：
1. 外 clipPath：精确枝干多边形 `fillD`（管「不出界」）。
2. 内 clipPath：沿背光侧生成的**波浪内缘阴影带** `bandOuterD`（`fInner(t) = -0.2 + 0.15*sin(t*12+seed)`，即阴影内边界在 -0.2hw 附近波浪起伏；外侧 `+1.08hw` 伸到轮廓外由外层裁掉）。
   - `w0 >= 2.7` 画外层阴影带：`hatch(..., tanDeg + 56, spacing = w0>=6 ? 1.75 : 2.1, ..., baseW=0.3, baseO = w0>=6 ? 0.5 : 0.4)`（顺枝干斜 56°）。
   - `w0 >= 5.5` 再叠核心深暗带 `bandCoreD`（`fInner(t) = 0.3 + 0.12*sin(t*17 + seed*1.3)`，范围 `t ∈ [0.06, 0.93]`）+ **反向交叉排线** `tanDeg - 38`（`spacing 2.2, baseW 0.28, baseO 0.32`）。交叉方向一正一反，暗部才有铜版画深度。
   - `w0 >= 4` 在暗侧（法向偏移 `0.3hw ~ 0.88hw`）撒稀疏点刻 `stippleD`（点半径 `0.24–0.42`），opacity `0.32`，做过渡柔和。
3. 嵌套顺序：`<g clip-path="body">` 里先 `bo` 组再 `bc` 组再点刻，全部在 `fill={PAPER}` 纸色填充之后、墨线轮廓之前画。

## 2. 分枝与树根：画家算法完整规则（`makeLimb` + `renderLimbSvg`）

**核心原则**：不要画「线条叠加」的树，要画「一条条有体积的纸色管状体按前后顺序贴上去」的树。每根枝条是一个封闭多边形：

### 几何（`makeLimb(rawPts, w0, w1, seed, id?)`）
- 中心线先做包络为 `sin(t*π)` 的微弯抖动（根 `t=0` 和梢 `t=1` 处抖动严格为 0，**保证分叉接口不错位**）：`amp = min(2.1, w0*0.13)`。
- 每点法向两侧偏移半宽 `hw = w0/2*(1-t) + w1/2*t` 加极小 `wob`（`0.12` 量级）得左缘 `up`、右缘 `lo`。
- 闭合多边形 `poly = [...up, ...lo.reverse()]`，`fillD` 首尾闭合 `Z`。
- 宽度 taper **必须连续**：分叉处子枝根部宽度 `childW0` 等于父枝在该点的宽度（或按分叉比例），不能父枝剩 8px 子枝突然从 20px 起。回缩重长技巧：子枝起点沿父枝切线往回缩 `backOff = min(7, max(2.2, fw*1.35))`，并从回缩点按父枝该处宽度 `fw` 起算，这样子枝根部完全埋在父枝身体内部。

### 绘制顺序（Painter's Pass）
严格按 **根须 → 主干 → 主枝（按分叉从上到下或空间顺序）→ 冠层细枝（按起点 x 从左到右 `sort((a,b)=>a.x-b.x)`，保证重叠处右枝自然压左枝或统一方向）→ 灭绝枝** 依次 push。
对第 `i` 根枝条，调用 `renderLimbSvg(g, { uid, paper, ink, kind, drawnBefore: geoms.slice(0,i), laterLimbs: geoms.slice(i+1) })`，它内部完成：

1. **纸色遮挡**：先画 `<path d={fillD} fill={PAPER} />`。这一笔把后面/前面已画的下层枝条在交界处「擦」干净，不需要手工剪接口。
2. **排线与点刻**：画在上一步纸色填充之上、墨线轮廓之下（都在自己的双层 clipPath 内，所以排线永远不会越界压到别的枝条——因为本枝条排线画完后，如果还有更晚的枝条覆盖它，更晚枝条会先画自己的纸色填充盖住它）。
3. **前导段裁剪 `trimLeading`**（消灭根部封口横刺的关键）：
   - 沿 `up` / `lo` 从起点往后找，若点落在 `drawnBefore` 任一多边形内（射线法 `pointInPoly`）就跳过；
   - 找到第一个落在体外的前点 `k` 后，在 `arr[k-1]` 与 `arr[k]` 之间做 **22 次二分**，求到「恰好离开已画枝条身体」的精确交点 `crossPt`；
   - 轮廓线只从 `crossPt` 画起。这样枝条从父枝身体里长出来，根部**没有封口横线**，只有两条侧边从交点处自然伸出。
   - 注意 `trimLeading` **只裁前导段**，不裁中间穿过其他枝条的段——那些交叉由后画者的纸色填充负责遮挡，逻辑才自洽。
4. **尖端封口 `tipD`**（二次曲线把左右缘末端圆滑连到尖端点）：仅当尖端点不被 `drawnBefore` 或 `laterLimbs` 覆盖、且左右缘都非空时画，否则枝端会露出一条多余横线。
5. **局部细复笔 `retraceD`**：在背光缘 `loOut` 的 `0.08–0.46`（或 `0.5–0.88`）区间画一条 `stroke-width=0.42`、`opacity=0.55`、向上偏 `0.35px` 的细线（模拟手绘回描加重暗侧），`w0 < 3.4` 的细枝不画。
6. **墨线宽度分级**：主干上缘 `0.95`、下缘 `1.3`（下缘背光更粗！）；普通枝上 `0.72`、下 `0.92`；细枝上 `0.72`、下 `0.55`（细枝收细）；根须上 `0.72`、下 `0.92`。永远 `stroke-linecap="round" stroke-linejoin="round"`。

### 叶片与灭绝枝细节
- 叶子画成双叶曲线（尖椭圆变体），**叶柄向枝内多埋 2.6px**：用 `transform="translate(-2.6 0)"` 或把叶柄起点放进枝条宽度内，否则叶子会悬在半空露出小缝。
- 枝端顶芽：一个小梭形闭合曲线 + 中间一道细棱线。
- 达尔文式「灭绝枝」（extinct branch）末端打极细小叉 `×`（`±2.7px`）而不是圆点；存活枝末端留芽或小圆点；可在图例里标 `ramuli exst.`（已灭绝细枝）与 `vita` 对照。

## 3. 其他图版题材的物理正确性（物理对了才像真图纸）

### 三棱镜色散（`PrismStudy` 范式）
- 正面三角形顶点如 `A(222,88) B(164,216) C(280,216)`，侧面厚度往后上方偏移形成立体棱镜（画顶面平行四边形与右侧面平行四边形，右侧面加 `hatch` 暗面）。
- 准直狭缝（collimator）出 3 条平行入射线 `lux` 射到左腰。
- **红最上、紫最下**（红光折射率最小、偏折最小）：出射点沿右腰 `outYs` 严格递增，打到弧形白屏上的落点 `specTargets` 也必须严格递增 `[126,139,...,212]`。**只要两组 y 序列都单调递增，内部扇与外部扇就绝不交叉**。违反这一点物理老师一眼看穿。
- 色散角刻意夸张时标拉丁小注 `dispersio aucta`（色散经夸大），诚实又专业。
- 光谱屏旁标夫琅禾费吸收线字母 `['B','C','D','E','F','G','H','K']`，屏上红线画朱砂 `#b73519`、其余画墨线、整体扇束可加极淡暖色 wash（opacity 0.08–0.12）但**不要画成霓虹彩虹**。
- 玻璃体阴影：两组交叉排线（`56°` 与 `-36°`）分别 clip 到玻璃下部多边形，加 70 颗微小点刻（r `0.32–0.6`）表现玻璃暗部浑浊感；最后画一道白色玻璃高光条 `stroke="#fff"` `stroke-width="1.8"` `opacity="0.9"`（玻璃高光要排在最后保持干净）。
- 玻璃表面点刻/红墨水液面：液面画两条弯曲线（主弯液面 `stroke-width 0.75` + 下方 `0.9px` 偏移的次线 `stroke-width 0.35, opacity 0.55`），液体填充用朱砂 `opacity=0.1` 极淡晕染，**不要铺 100% 饱和红**。

### 书页、仪器、齿轮、波形（`TABULA I` 范式）
- **摊开书页曲面**：用 `bezMapper([x0,x1,x2,x3],[y0,y1,y2,y3])` 把三次贝塞尔上下边缘转成 `yAt(x)` 查询函数，文字行用 `curveRow(x0, x1, (x) => top(x)+(bot(x)-top(x))*frac, seed, 0.86)` 沿弧度排 12 行（`frac = 0.14 + i*0.066`）——书页文字必须弯，画成直线矩形立刻假。
- **纸堆厚度**：上页下方画 3–5 条递减偏移的页边线（offset 1.2, 2.4, 3.6px），书脊中缝处画几道竖向渐淡阴影线。
- **放大镜**：黄铜圈外缘排线 + 画完排线后**最后**补一段白色/纸色高光弧 `stroke="#fffdf6"`，否则高光被排线弄脏；镜片玻璃只加一层极淡折射边阴影与反光弧，内部放大图（纤维排线 + 墨粒点刻）画在镜片 clipPath 里。
- **圆规/齿轮**：圆规两腿一长带铅笔芯（铅芯深墨 `#2a241b` 加纸色反光条），铰链螺母画细齿线；小齿轮直接用 `gearD(cx, cy, rOut, rRoot, teeth, phase)`，配轴心圆与 4 个辐条孔。
- **模拟笔迹 `handRow` / `curveRow`**：在图纸角落写「手写笔记」时，不要放真实 Lorem ipsum 小字（缩小后像脏像素），用 `handRow` 生成带词间空格、上伸（17% 概率）下延（13% 概率）的连续草书波形线，`stroke-width 0.55–0.7`、`opacity 0.65–0.75`。
- **达尔文手稿页（Notebook B 范式）**：横格线 `#7d93a0` `stroke-opacity="0.25"` 间距 21px + 左侧两条朱砂边线（`x=56` opacity 0.36、`x=59` opacity 0.2）+ 斜置 `I think`（`Instrument Serif` italic 34px，`rotate(-5)` 下加手绘下划线）+ 铁胆墨褐 `#3a3126` 树叉与一条朱砂存活主线 + `A/B/C/D` 标签带纸色描边光晕（`style="paint-order:stroke;stroke:#f7f1e3;stroke-width:3.5px"`，保证字压树枝时字清晰可读）+ `N.B.` 红框与 `see p. 27` 引线 + 右下角 Theodorus 螺旋小几何图。

## 4. 标签不压线的通用技巧
- 任何压在复杂排线上的文字（树枝拉丁名、√2 √3 几何角标、图内字母）都加 `paint-order:stroke` 光晕：
  `style="paint-order:stroke;stroke:#f5efe1;stroke-width:3.5px" stroke-linejoin="round"`（颜色用该图底色）。
  这比在文字底下塞白矩形高级得多，光晕边缘柔和。
- 引线用 `sline(x0,y0,x1,y1,seed,0.3,2)` 微抖细线（`stroke-width 0.5–0.6`），末端不用粗圆点，可画极小空心圆或尖箭头。

## 5. 工程与框架坑（都踩过，别再踩）

1. **`uid` 命名空间**：组件接收 `uid?: string`（默认如 `'arbor'`），所有 `<clipPath id>` / `<filter id>` / `<radialGradient id>` 都写成 `id={`${uid}-body-${r.id}`}`，引用写 `clip-path={`url(#${uid}-body-${r.id})`}`。同一页放两个同组件或打印克隆 DOM 时不会互相抢 ID。
2. **Astro 属性里写 `url(#...)` 必须用模板字符串**：`fill={`url(#${uid}-vig)`}`，不要写 `fill="url(#${uid}-vig)"`（字符串字面量不插值，渐变直接失效）。
3. **`<clipPath>` 可以放在使用该引用的 `<g>` 内部**（SVG 规范允许，浏览器全支持），方便封装成单个自包含 `<g>` 片段（`renderLimbSvg` 就是这么做的）。放 `<defs>` 里也可以，保持一处统一。
4. **Astro frontmatter（`---` 之间）是 TS 不是 JSX**：不要写 `<g>...</g>` 字面量赋值；要么在 frontmatter 算纯数据/path 字符串，要么在模板区写 JSX 表达式。`renderLimbSvg` 返回的是 HTML/SVG 字符串，在 Astro 模板里要用 `<Fragment set:html={svgString} />`（或把 `renderLimbSvg` 的数据部分 `inkLimb` 拿出来在模板里写 `<path>`，优先用数据 API 更安全）。在 React/Vue 里对应 `dangerouslySetInnerHTML` / `v-html`。
5. **`import type` 只放顶部一次**：不要在函数中间插 `import type { X } from ...`，部分编译器会报重复声明。
6. **性能与文件体积**：单张精细图版 path 数控制在 300–800 个元素以内（`hatch` 双桶合并后一个区域的排线只占 2 个 `<path>`，这就是为什么文件可以精细到几千条线却只有几十 KB）。坐标统一 `Math.round(n*10)/10` 保留 1 位小数（`f1`），别把 16 位浮点数写进 `d`。
7. **无障碍**：`<svg role="img" aria-labelledby={`${uid}-title`}>` 配 `<title id={`${uid}-title`}>中文描述</title>`。装饰性细线不需要单独标题。

## 6. 动态机械星盘与天文图版（HOROLOGIUM 范式，2026-12-25 论文历实战）

适合做「把日期/时间刻度画成天体仪器」的首屏主图版（参考 `public/papers/index.html` 的 `#astrolabe`，viewBox `0 0 860 772`）。

1. **数据诚实优先于装饰**：日期角度 = 年内日序 / 365（或真实月份天数不等长分度）；24 节气交节时刻用视太阳黄经 + 二分求根（30–36 次迭代即达亚秒精度）；月相用朔望月 `29.530588853` 天与基准朔 `2000-01-06 18:14 UTC` 计算；真太阳日行迹（analemma）用均时差 `eot` 与赤纬 `decl` 画「8」字，并用小圆点标今日太阳。算不出的日期宁可留白，绝不编造。
2. **多层同心环的信息层级**：外向内依次是滚花边与 365 日精密分度（外宽内细、逢 5 加长）→ 12 个月罗马字/拉丁弧字环（弧字用 `<textPath>` 沿顶部顺时针圆弧）→ 24 节气环（二分二至用朱砂，其余墨色，中文节气名随环微旋）→ 三条主轨道（间距 ≥38 局部单位）+ 摘要卫星内环。摘要标记统一放在该轨道内侧固定半径（如 `TRACK - 12.5`）的虚线卫星轨上，论文全文珠点用 `[-6.5, 0, 6.5, -10, 10]` 小偏置，避免跨轨道互相侵入显脏。
3. **动态旋转的「静态父组缩放」模式**：外层写死一个固定变换 `<g transform="translate(OX,OY) scale(S) translate(-cx,-cy)">` 包裹全部绘制，JS 动画只在内层元素上 `setAttribute("transform", "rotate(...)")`，两者矩阵相乘互不覆盖。JS 侧所有角度计算仍在原始局部坐标 `(cx, cy)` 里做，浮卡定位（`getBoundingClientRect` 差值）必须套用同一映射公式 `OX + (bx - cx)*S`，否则会偏几十像素。设 `viewBox` 后删掉 CSS `overflow: visible`，防止引线字跑出容器压侧栏。
4. **机芯物理可信才耐看**：三齿轮啮合要算初始对齿相位（`meshPhase` 使一轮齿峰对准另一轮齿谷），转速比严格 `θ2 = ph2 - θ1*(n1/n2)` 反向等比；摆轮做 `sin(2π·2.2Hz·t)` 往复振荡 + 游丝缩放呼吸；齿轮中心嵌红宝石轴眼、轴承用黄铜渐变；月相小副盘的亮面路径 `M0 -mr A mr mr 0 0 outerSw 0 mr A rx mr 0 0 termSw 0 -mr Z` 中 `rx = mr*|cos(2π·phase)|`，`outerSw = phase < 0.5 ? 1 : 0`（新月附近两弧同向闭合、满月为整圆），小盘半径至少 ~15 局部单位，低于 10 在整屏里会读成一个小圆圈。
5. **动效节奏与克制**：只动少量 `transform` 字符串（齿轮、摆轮、秒针、下一场截稿呼吸光环 `opacity`），不每帧改 path `d`；离屏用 `IntersectionObserver` 暂停、`document.hidden` 跳过、`prefers-reduced-motion` 静态降级；巡天（指针环绕巡览）默认关闭，开启时 `aria-pressed` 同步并实时更新读数条；`beforeprint` 停巡天与浮卡，`@media print` 再兜底 `#tour-layer, .astro-halo, .astro-tip, .plate-toolbar { display: none !important }`。
6. **图例窄栏不折行**：桌面侧栏图例宽度 140–150px 时用「圆点 + `<b>CCF-A</b><em>ORBITA PRIMA</em>` + 右侧计数」一行 flex，长拉丁铭文 `letter-spacing` ≤.07em、必要时 `white-space: nowrap`；打印侧栏若缩到 <120px 优先放大侧栏（126px）而不是硬塞，`em` 降到 7.2px 即可保证 `ORBITA SECVNDA` 不折行。
