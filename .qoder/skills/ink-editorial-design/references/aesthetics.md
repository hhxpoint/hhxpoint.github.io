# 纸墨朱砂 · 视觉契约（Aesthetics Contract）

核心气质：**19 世纪博物学手稿 / 铜版图版 + 活字印刷工坊**。像一本被主人反复翻阅、批注、盖过章的工作册，不像 SaaS 模板，也不像古风皮肤。

## 1. 色板（精确 hex）

### 图版与纸面主色（手稿图版内用这一套）
| 角色 | Hex | 用法 |
| --- | --- | --- |
| 纸底 `PAPER` | `#f5efe1` | 图版底色、枝干纸色遮挡填充（必须与底色一致或极接近） |
| 高光纸 | `#fbf7ee` / `#fbf8f0` | 纸页正面、玻璃/金属受光面、镜片、标签纸 |
| 次纸面 | `#f7f2e7` / `#f3ecdc` | 金属卡箍、底座台阶、书页厚度侧面 |
| 主墨 `INK` | `#2a241b` | 墨线轮廓、排线、正文深色字（不是纯黑 `#000`） |
| 淡墨 `INK_SOFT` | `#5a4f40` | 次轮廓、地面线、辅助标注（配合 opacity 0.3–0.65） |
| 灰褐 `SEPIA` | `#6e6250` / `#857866` | 页码 `f. 43.`、拉丁小注、图注副行 |
| 朱砂 `RED` | `#b73519` | 朱批短句、印章、`Fig.` 编号、存活谱系线、关键细引线 |
| 深朱砂 `RED_DEEP` | `#9b2b12` / `#9a2a12` | 印章按压深色边、hover 状态 |
| 纸边暗角 | `#c8b48a` / `#b89d68` | 径向渐变 `stop-opacity` 从 `0`（70% 处）到 `0.13`（100% 处） |

### 工具外壳色（简历工坊等 App 外壳用这一套，比图版略冷半度）
- `--paper: #f2eee5`，`--paper-hi: #faf7f0`，`--paper-input: #fffdf9`，`--paper-deep: #e6dfd2`，工作台垫 `--mat: #e8e3d8`
- 墨 `--ink: #171612`，`--ink-2: #4d483e`，`--ink-3: #857d6f`，`--ink-4: #b3ab9c`
- 分隔线不用实色灰，用墨色 alpha：`rgba(23,22,18,0.14)`（`--line`）/ `0.28`（强分隔）/ `0.075`（软分隔）
- 朱砂沿用 `--red: #b73519`，仅用于主 CTA、focus ring、关键状态；橄榄绿 `--olive: #506049` 仅作极少量语义点缀

### 朱砂纪律（最容易做砸的一条）
- 朱砂面积控制在**视觉笔墨量的 3%–6%**。它是批注和印章的颜色，不是品牌主题色刷大块背景。
- 只用于：朱批短句 + 手绘红箭头、`Fig. 1` / `ramus I` 编号、印章 / `N.B.` 方框 / 页边增删竖线（双竖线 `M x1 y1 V y2 M x2 y1 V y2`，stroke `1.5`，opacity `0.72`）、存活主线（一条就够）、焦点环与主按钮。
- 禁止：朱砂大色块 banner、红色渐变按钮、红色发光阴影。

## 2. 字体纪律（错位使用比字体本身更毁气质）

| 场景 | 字体栈 | 要点 |
| --- | --- | --- |
| 中文标题、枝头物种/技能标签 | `'Noto Serif SC', 'Songti SC', serif`（400 / 700） | **正立（不 italic）**，不跟风刷成毛笔字 |
| 拉丁学名、数字、年份、副标题、图注 | `'Instrument Serif', Georgia, serif` + `font-style="italic"` | 全部斜体！年份 `2021` 也用它，配斜体小标 `a.` `b.` |
| 朱批中文短句、印章落款、N.B. 批注 | `'Ma Shan Zheng', serif` | 仅限 4–8 字短句，常加 `transform="rotate(-3 x y)"` 微倾（-2° 到 -5°） |
| 编号、眉题 eyebrow、mono 标签 | `'JetBrains Mono Variable', monospace` | 字号 `8–10px`，`letter-spacing: 1.2–2px`，常全大写 |
| 正文 | `'Manrope', sans-serif`（项目原栈）或 `Noto Serif SC` | 正文保持清晰易读，不要整页用手写体 |

自托管包（npm `@fontsource`）：`@fontsource/noto-serif-sc`（**很大**，只引 `400.css`/`700.css` 实际用到的子集或由 bundler 分包）、`@fontsource/instrument-serif`（引 `400-italic.css` 与 `400.css`）、`@fontsource/ma-shan-zheng`（只引 `400.css`）、`@fontsource-variable/jetbrains-mono`。构建后用 Playwright `await page.evaluate(() => document.fonts.ready)` 再截图，避免 FOUT 假排版。

## 3. 版式母题清单（让页面「像真纸」的零件）

- **双线细框**：外框 `stroke-width: 0.9`、内框退 `4px`（如外框 x=14 宽 492，内框 x=18 宽 484）`stroke-width: 0.4`、`opacity: 0.5`。不是粗边框。
- **图版眉题行**：左 `TABULA I`（朱砂 mono 9.5px，letter-spacing 2）+ 紧邻拉丁斜体题名（`Instrumenta quatuor, ad nat. del.`）；右 `f. 41.` + 斜体法文/拉丁注 + 页码。
- **铅笔草稿线**：象限之间不用墨线分隔，用极淡铅笔线（`stroke="#8c806d"`、`stroke-width="0.45"`、`opacity="0.3"`、虚线 `stroke-dasharray="5 5"` 或徒手细线）加淡淡辅助圆（圆规未擦掉的圆）。
- **套准十字（registration cross）**：图版四角外 8px 处画 `M-4 0H4M0 -4V4`，`stroke-width="0.5"`，增强版画制版感。
- **打孔标本签 / 原则卡**：双线或单细框，顶部居中一个小圆孔（外圈淡墨 `r=2.6`、内孔纸深色 `r=1.6`），卡内左上 `No. 01`（朱砂 mono）、右上小图（齿轮/天平/放大镜纯 SVG）、标题 + 斜体英文副题、正文、底部签名线 `obs. verificata` / `sig. H. H. Xuan`。
- **章节轨道（chapter rail）**：左侧窄栏放 `01`（Instrument Serif 大数字）/ `WHY I BUILD`（mono 小字）/ `Causa operandi`（斜体灰褐）；右侧放主文。窄屏收为上下排列。
- **首字下沉（Drop cap）**：正文第一段首字放大（中文如 `我` 用 Noto Serif SC 700 或朱砂色、2.8–3.4 倍行高浮动左对齐）。中文首字下沉用朱砂很出彩，但一页只做一次。
- **时间线 `a. b. c. d.`**：竖向细线串空心圆节点，当前节点改朱砂实心圆 + `NOW` 斜体；每条右侧紧跟斜体拉丁小标 `a.` `b.` `c.` `d.`。
- **朱批三件套**：`Ma Shan Zheng` 朱砂中文短句（如「拆开来，才看得清」「原文留在本地」「先审后写」「原图不覆盖」）+ 下面一行 `Instrument Serif` italic 拉丁小注（`singula inspecta`、`textus in dispositivo`，opacity 0.78）+ 手绘弯曲红箭头（两段 path：弯杆 `stroke-width="0.9"` + 小箭头尖 `M-4 -3 L0 0 L3 -4`，杆尾靠近批注、箭头指向被解释的细节）。
- **手绘放大窗（callout）**：小引线连到圆形或方角放大镜局部，标 `a.` / `sec. b.` / `c.` / `d.`，里面画纤维排线、螺纹中心链线（长划-点 `stroke-dasharray="8 2 1.5 2"`）、像素格、啮合齿轮（`gearD`）。**注意：螺纹剖面里螺杆按惯例不剖（画外形+牙底线，不画剖面线）**，中心线用细点划线。
- **Colophon 收尾**：顶部一条居中花饰线（fleuron，约 104–140px 宽，手绘曲线 + 小菱形节点），下排 mono `COLOPHON / 本站` 与两三行 `8–9pt` 小字说明技术栈与版权，末尾作者签名 `del. H. H. Xuan`（拉丁刻版师署名惯例）+ 一枚小 `H` 方印章。

## 4. 纸面质感参数（克制，别做成脏滤镜）

在 `<defs>` 放滤镜并叠一个全尺寸 `<rect filter="url(#...)" />`：
```xml
<filter id="paper-grain" x="0" y="0" width="100%" height="100%">
  <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" seed="17" />
  <feColorMatrix type="matrix" values="0 0 0 0 0.45  0 0 0 0 0.37  0 0 0 0 0.24  0 0 0 0.045 0" />
</filter>
```
- alpha 系数 `0.045`（0.04–0.06 区间）刚好有纸纤维感，绝不超过 0.08。
- 再叠一层暖色径向暗角（70% 处 `stop-opacity=0`，100% 处 `#b89d68` `stop-opacity=0.13`）。顺序：纸底 → 纸纹 rect → 暗角 rect → 图版内容（暗角也可放最后做整体微暗角，二选一别重复）。
- **打印时必须关掉**：`filter` 与固定纸纹伪元素（如 `body::after`）在 PDF 上会变灰底、浪费墨且容易跨页溢出。`@media print { body::after { display: none !important; } .arbor-svg { filter: none !important } }`。

## 5. 动效与交互分寸

- 入场只做轻微上浮（10–16px）+ 淡入（400–600ms，`cubic-bezier(0.22, 1, 0.36, 1)`），卡片 stagger 50–70ms。不做弹跳、不做花哨视差。
- 悬停：边框墨色加深一点、轻微位移（`-2px`）或朱砂小标记显现，不用彩色大阴影。
- 必须支持 `@media (prefers-reduced-motion: reduce)` 关闭位移与过渡。
- 按钮 focus-visible 用 `1.5px solid #b73519; outline-offset: 2px`，清晰可键盘访问。

## 6. 一票否决（看到就改）
1. 位图 AI 插画、emoji 图标、通用 lucide 图标堆在图版里冒充手绘（外壳 UI 图标可用极细线性图标，图版内部一律自己画 SVG）。
2. 纯黑 `#000` 墨线 + 纯白 `#fff` 背景（屏幕上图版）→ 一定偏暖偏墨褐；纯白只留给打印输出和输入框。
3. 圆角卡片 + 玻璃拟态（backdrop-blur）+ 彩色渐变大按钮混进手稿风页面。图版与标本签圆角为 `0` 或 `1–2px`。
4. 整页统一等宽网格卡片（3×2 一模一缺）。改成主图版 + 侧栏档案卡 + 不同高度的章节组合。
