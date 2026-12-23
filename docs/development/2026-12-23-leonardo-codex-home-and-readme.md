# 首页达·芬奇手账与仓库主页改版记录（CODEX DE OFFICINA）

- 日期：2026-12-23
- 范围：`/` 首页（`src/pages/index.astro`、`src/styles/home.css`、纯代码图版组件）、仓库主页 `README.md`、README 头图与界面截图脚本、文档与 `ink-editorial-design` Skill 的衔接
- 原则：纯代码确定性 SVG（零 AI 生图、零素材贴图、图版内不用图标字体凑数）、只用真实数据、不编造历史人物引文、全程真实浏览器截图自比

## 1. 需求与目标

需求原话核心：

> 深度学习达芬奇手稿的审美风格和设计哲学，把主页稳健做好，提高信息密度，界面协调到位；仓库主页也一样，顶级的设计美学。我的理念是做真正匠心的探索、深度思考、稳健可靠、扎实做好，整个界面及时跟踪做好协调，各个信息细节打磨到位。

拆成四条可验收的目标：

1. **审美不是贴皮**：不做“泛黄羊皮纸背景 + 几个齿轮图标 + 花体英文”的表面仿古，而是学手账的**信息组织方式**——一张纸上多尺度并存（总成图、局部细部、几何证明、部件对照表、边注），用同一支笔、同一套墨色纪律统一。
2. **理念可落到器物与数据**：把「真正匠心的探索、深度思考、稳健可靠、扎实做好」转译成 HHX 已经在实践的三条原则（本地优先、AI 可审阅、完成度可复查），每个抽象词都配真实产品、真实数字、真实构件或真实链接。
3. **信息密度提高但不拥挤**：旧首页 Hero 下方留白偏大、卡片只有标题+简介；新首页让首屏一屏半内同时读到定位、账本数据、镜像批注卡、机械总成与三个局部细部，往下每章都有“图版 / 微图 / 参数账本 / 注脚”多层信息。
4. **全局协调**：首页 `CODEX DE OFFICINA`、作品页 `TABULA I`、关于页 `SCHEDA AUCTORIS`、写作页 `FIELD NOTES`、赛事页极坐标截止雷达与全站页脚铜版拼贴（欧几里得 III.31 半圆直角 + 橄榄枝/多立克柱/浑天仪/diff 便签/「可审可验」印章）属于同一套纸墨体系；四个产品官网保持各自品牌色与产品识别，不被手稿风吞掉。

## 2. 手账考据与转译纪律

参考资料：**Victoria and Albert Museum, "Leonardo da Vinci's notebooks"**（<https://www.vam.ac.uk/articles/leonardo-da-vincis-notebooks>）。

从手账实物特征里提取出六条可执行规则：

| 手账特征 | 在本站/头图里的落地 | 明确不做什么 |
| --- | --- | --- |
| 一张纸多尺度研究并存（总图、细部、截面、草算挤在同一页） | 主图版 `700×668` 上半是齿轮—卷筒—配重总成 `Fig. 1`，下半并排 `Fig. 2` 灯笼小齿轮、`Fig. 3` 螺杆纵剖、`Fig. 4` 赵爽弦图；右侧窄栏放 `Legenda` 部件表与镜像注记 | 不把整页塞成没有层级的缩略图拼盘 |
| 铁胆墨 + 单一笔宽纪律 + 左手排线 | 图版统一铁胆墨 `#2a241b`（辅 `#5a4f40` / `#6e6250`），主轮廓 `0.9–1.15px`，细部 `0.4–0.65px`；排线主角度 `58°`（左手笔顺），暗部交叉排线 `-38°`；纸面 `#f5efe1` / `#efe7d4` + 确定性纸粒 | 不用位图纸纹、不用粗糙 `feTurbulence` 把整页字滤糊 |
| 朱红仅用于强调与批注 | `#b73519` / 页面 `--red: #df4726` 只给编号、部件字母索引、极短批注（「拆开来看得清」「量准再下刀」「每个齿都有用处」）与印章 | 不用朱红刷大段正文或大面积底色块（弦图四个三角形仅 `0.06` 极淡朱染） |
| 左手从右向左镜像书写，字形正常 | 整行几何镜像，提供 `<details>`「正读对照 / Leggilo allo specchio」一键展开正读文本；标明 `NOTA A SPECCHIO · 镜像批注` | 不假装普通读者读得懂镜像，也不拿镜像当不可读装饰 |
| 作者边注与引文分清 | 所有镜像批注明确标注「自撰作坊边注，非引文」；唯一历史引用是 V&A 资料中核实的 `Codex Forster II.2`（达·芬奇对永动机幻想的讽刺），用来对照「不画永动机、只画能算清传动比的机构」 | 不伪造拉丁伪引文、不编造 `f. 42r` 之类的真实馆藏页码冒充出处（图版上 `c. 1r` 是本站自命名手稿首页 folio 编号） |
| 标注（Lettering）是图纸的一部分 | 图版部件统一标斜体拉丁字母 `a`–`g`（配细引线与纸色描边 `paint-order="stroke"` 防字压线），与 `Legenda` 表逐项对上：`a` 主动轮 `ruota motrice`、`b` 从动小轮 `pignone`、`c` 卷筒齿轮 `tamburo`、`d` 吊索 `corda`、`e` 配重 `contrappeso`、`f` 木支架 `puntello`、`g` 销柱 | 不让引线落在隔壁零件上、不让标注压断线条 |

## 3. 理念到设计的映射

| 用户理念 | 站内对应原则 | 首页视觉与信息落点 |
| --- | --- | --- |
| 真正匠心的探索 | `Local-first · 本地优先` | 手则一配「燕尾榫木箱与钥匙」器物图（`CraftDiagram kind="local"`，燕尾榫指接、铁箍、锁孔、放在旁边的钥匙，朱批「钥匙在手里」）；四产品卡逐个列出本地数据形态（如栖页 `本地 ONNX`、TokenPanel `0 网络上传`）；账本数据写真实维护产品数 `04` |
| 深度思考 | `Reviewable AI · AI 可审阅` | 手则二配「不等臂天平与铅垂线」：左盘是带朱笔批注的 `diff` 纸页（`diff visus`），右盘是模型输出的方块提案（`proposta`），梁倾斜但挂着铅垂准线，朱批「看清再落笔」；正对应 Gather 的 diff-before-write 审阅模型 |
| 稳健可靠、扎实做好 | `Verified · 完成度可复查` | 手则三配「圆规与刻度尺」：两脚规针尖精确落在带刻度数字的尺面上，配调弦螺母；主图版 `Fig. 4` 用精确的 3-4-5 赵爽弦图证明 `a² + b² = c²`（配朱批「量准再下刀」）；产品卡写真实平台边界、测试数与下载哈希入口 |

## 4. 首页信息架构与密度改动

### 4.1 首屏（`src/pages/index.astro` + `src/components/LeonardoCodex.astro`）

- 眉题行：`CODEX DE OFFICINA · FOLIUM PRIMUM`（红方块 + 大写等宽字距）｜右侧 `2021 — 2026 · MMXXVI · 04 OPERE`。
- 左栏：
  - 小引 `QUADERNI DI MESTIERE — 匠人作坊手账 · 第 I 卷`
  - 大题名 `把复杂，` / `做安静。`（Noto Serif SC 600，`安静` 两字朱砂，句号回墨——避免满句红；单行 `<text>`/行内排版保证词不拆行）
  - 拉丁铭文斜体 `Saper vedere, misurare, provare` + `— 看懂，量准，验证。`
  - 一段 110 字内的自我介绍，把「本地优先」「可审阅」「能拿尺子复查」加粗嵌进句子
  - **四格账本数据带**（顶底手绘线 + 竖分隔线）：`04` 在维护产品 `OPERE`、`09` 公开笔记 `SCRITTI`（运行时统计非 draft 文章，含转载但标明出处）、`33` 跟踪赛事 `RADAR`（读取 `competitions.json` 当前快照）、`2021` 始于 GitHub `AB ANNO`
  - 双按钮 CTA（实心墨块「查看作品目录 →」+ 纸面描边「读最近写作 ↗」）+ 三枚文字快捷链（关于作者 `Scheda` / 简历工坊 `Resume` / 下载与校验 `Download`）
  - **镜像批注卡** `NOTA A SPECCHIO`：三行意大利语自撰边注镜像排布，`<details><summary>` 展开正读文本（无 JS 也可开合，纯 HTML 原生交互）
- 右栏：
  - `LeonardoCodex.astro` 主图版（详见第 5 节）+ 图注 `图 I · 齿轮组、绞盘与配重（附灯笼小齿轮、螺杆纵剖与勾股弦图）` 与右侧 `PENNA E INCHIOSTRO`
- 首屏底部与第 01 章之间只留一条 `1.5px` 墨色通栏手绘线（见 7.1 修复记录），消除双横线夹白带的空隙感。

### 4.2 第 01 章 `Tabula operum · 作品图录`（四台在转的机器）

- 2×2 产品图录卡（桌面）/ 单列（手机）。每张卡有：
  - 顶行元数据：朱色 `FIG.` 编号、`opera-type`（浏览器应用 / 桌面与 CLI 等）、版本、带绿/墨状态点的真实状态、日期
  - 卡名（Noto Serif SC 600）+ 拉丁/英文副题（Instrument Serif italic）+ 摘要
  - 四格事实账本 `dl.opera-facts`：从 `src/data/projects.ts` 与产品页共用的真实参数取值（平台、格式、测试数、许可等），桌面单行省略保护、手机端改为按词换行（`word-break: keep-all`）不截断关键格式
  - 右侧或底部的 **产品微图版** `ProductGlyph.astro`（统一 `120×116` 视口、同纸同色）：
    - `qiye`：摊开的书 + 双圈放大镜 + 朱红书签，拉丁题 `lectio`
    - `gather`：三张错位叠放的折角纸 + 排线阴影蘸水笔尖（笔尖孔与墨缝），题 `scriptio`
    - `pixelsound`：`6×6` 像素山脊矩阵（深色实心墨格、中间调交叉斜线）+ 声源同心声波弧 + 48 段包络波形，题 `imago et vox`
    - `tokenpanel`：带 21 根刻度的台座仪表（针尖指向真实角度）+ `42k` 计数窗 + 五片叠放的圆柱 token 砝码，题 `mensura`
  - 底部链接：产品官网、源码/在线入口
- 下方 **仍在生长的小件账页**：`labProjects` 真实 6 件（简历工坊、Algo Studio、小火苗 · Answer、AI Paper Radar、Pointcode、Research Skills）排成六格细线账页，每格带编号、名称、一句话定位与链接，填掉旧版作品与原则之间的空白。

### 4.3 第 02 章 `Principia · 三条不省事的规矩`

三张等宽手则卡：`CraftDiagram`（`local` / `review` / `verify` 三幅器物素描）+ 朱红序号与标题 + 正文解释 + 对应产品/页面锚点链接 + 底部 `Tabula` 式小注。三张卡的器物、原理、文字一一对应，不挂与文字无关的装饰插画。

### 4.4 经历时间线与第 03 章 `Diario · 写下来的，与正在发生的`

- 经历用 `a. / b. / c. / d.` 字母+年份的四行账页排版（2021、2024、2026、NOW，来自 `src/data/site.ts`）。
- 双栏并排：
  - 左栏「最近写作」：列出非草稿文章（按日期排序），每行显示标题、分类、日期、摘要一行；转载文章渲染 `同步 · {repostAuthor}` 徽标并指向本站已注明 `repostFrom` 的页面。
  - 右栏「赛事雷达」：读 `src/data/competitions.json` 快照，用 `computeStatus`、`nextDeadlineInfo`、`sortByUrgency` 算报名截止/比赛截止最近节点，用 `formatBjShort` 格式化北京时间，赛道标签统一走 `trackLabel(item.tracks[0])` 输出中文（`大模型` / `计算机视觉` / `综合算法` 等），**不直接裸露数据库英文 slug**。
- 末段「工具谱落款」`用什么造，也写在明处。`：把 Astro、手写 CSS、KaTeX、GitHub Actions、自托管字体与纯代码 SVG 引擎列成账页清单。

## 5. 手稿图版的数学与几何实现

### 5.1 齿轮副/轮系：解析中心距 + 线段间隙相位搜索（`LeonardoCodex.astro`）

模数统一 `m = 5`：

| 参数 | 主动轮 A | 从动小轮 B | 卷筒齿轮 C |
| --- | --- | --- | --- |
| 齿数 `N` | `36` | `15` | `26` |
| 分度圆 `RP = mN/2` | `90` | `37.5` | `65` |
| 齿顶圆 `RO = RP + 0.78m` | `93.9` | `40.5` | `68.9` |
| 齿根圆 `RR = RP - 0.95m` | `85.25` | `32.75` | `60.25` |
| 圆心 | `A = (192, 272)` | `B = (317.63, 293.77)`（解算） | `C = (382, 214)` |

1. **小轮 B 圆心用两圆交点求精确解**：已知 `A`、`C` 坐标与中心距 `dAB = RP_A + RP_B = 127.5`、`dBC = RP_B + RP_C = 102.5`、`dAC = hypot(190, -58) ≈ 198.66`，按余弦定理得 `a = (dAB² − dBC² + dAC²) / (2·dAC)`、`h = √(dAB² − a²)`，取位于 `A→C` 连线左上侧的交点，保证两轮啮合分度圆相切、物理上不重叠。
2. **齿形**：`gearShape` 每齿 5 个关键点（齿根 `−0.3·step`、齿顶 `−0.2·step`、齿顶 `+0.2·step` 圆弧 `A`、齿根 `+0.3·step` 齿根圆弧 `A` 到下一齿根），齿顶以圆弧贴合齿顶圆而不是直线尖刺。
3. **啮合相位不做“拍脑袋偏移”**：理论相位 `base = th21 − (u1 + 0.5)·step2` 只给初值；`meshMatePhase` 在 `base ± 0.08·step2` 区间均匀采样 73 个候选相位 `k ∈ [-36..36]`，对每个候选生成完整多边形，取两轮啮合点附近（`min(28, 0.4·RP1, 0.7·RP2)` 半径邻域内）所有轮廓线段的**最短距离 `minClearance`** 最大者：
   - `A→B` 用 `meshMatePhase` 定 `phaseB`，`B→C` 再拿已定相的 `gB` 去定 `phaseC`（逐级链式定相，保证 `A-B` 与 `B-C` 两处都不干涉）。
4. **转向自洽**：主动轮 `moto` 弧形箭头画成逆时针 → 经一次外啮合小轮 `B` 顺时针 → 经第二次外啮合卷筒齿轮 `C` **仍为逆时针** → 右侧切向吊索向上运动 → 配重（`sale`）上升。箭头方向、配重提升语义与奇数次外啮合转向在物理上是一致的。
5. **卷筒与绳系避让**：卷筒（鼓轮）中心 `O = (406, 226)`、半径 `RD = 49`，与齿轮 `C (382, 214)` 偏心固连（鼓轮是包在轴上的绳筒，`RD = 49 < RR_C = 60.25` 收在轮缘内侧）。右侧切向吊索位置 `X_ROPE = OX_D + RD + 2.4 = 457.4`，既贴在鼓轮右切线外 `2.4px`，又比 `C` 轮最右齿顶 `CX_G + RO_C = 450.9` 让出 `6.5px` 净距，绳子**不穿过齿轮牙齿**。配重 `weightCx = X_ROPE`，梯形铸铁锤体 `58°` 主排线 + 右侧 `-38°` 交叉暗部排线 + 底部压圈与铆钉，吊环与双吊索齐全。
6. **轮辐与轴孔**：五辐条按角度函数生成内宽外窄的四边形（带端部榫线 `tenon`），轮辐内填浅纸色遮住背面轮辋排线、只留自身投影排线，中心方轴孔旋转小角度并加钥匙槽细节，层次感来自结构而不是灰色投影。
7. **部件字母标注落位**：`a` 引线指向主动轮外齿缘、`b` 放在小轮 `B` 左下方干净空隙 `(278, 353)` 用短线 `(284, 340)` 直连小轮齿圈（避开上方大轮 `C`）、`c` 在轮 `C` 顶上方、`d` 落在吊索上（纸色光晕字）、`e` 在配重体上、`f` 指向木支架斜撑、`g` 指向灯笼小齿轮销柱。

### 5.2 三个局部细部

- **`Fig. 2 · pignone a lanterna` 灯笼小齿轮**：上下两块圆盘（椭圆透视 + 盘沿厚度线），中间均布若干竖直钢销（`puntelli`，标 `g`），盘面排线与椭圆短轴方向一致，表达木/金属圆盘与圆销的圆柱体积。
- **`Fig. 3 · vite in sezione` 螺杆纵剖**：矩形螺杆外框内画连续的梯形螺纹剖齿（上、下对称），剖面内用 `58°` 等距剖面线（机械制图剖面线规范）填充，两端轴颈留白不剖（实心轴按机械制图惯例纵剖不画剖面线的简化表达），下方标螺纹牙距双箭头 `passo`（螺距）。
- **`Fig. 4 · proporzione` 赵爽弦图（精确 3-4-5）**：
  - 弦正方形边长 `S = c = 88`，左上角 `(532, 494)`；直角边取 `a = 52.8`、`b = 70.4`（`52.8 : 70.4 : 88 = 3 : 4 : 5`）。
  - 外正方形四角逆时针 `V = [[x0, y0+S], [x0+S, y0+S], [x0+S, y0], [x0, y0]]`。对每条边 `A = V[i] → B = V[(i+1)%4]`，单位切向量 `u = (B−A)/S`，向内法向量 `n = (uy, −ux)`，内接点
    `Q[i] = A + u·(b²/S) + n·(a·b/S)`。
  - 四个直角三角形 `[V[i], V[i+1], Q[i]]` 的长直角边是 `|V[i]−Q[i]| = b`、短直角边是 `|V[i+1]−Q[i]| = a`，中间余下四边形 `Q` 恰好是边长 `b − a = 17.6` 的正方形——严格验证 `(b−a)² + 4·(ab/2) = 17.6² + 2·52.8·70.4 = 309.76 + 7434.24 = 7744 = 88² = c²`。
  - 四个三角形内裁切 `58°` 排线 + `0.06` 极淡朱染，中央小正方形填 `#efe7d4` 黄实纸并裁切 `-38°` 反向排线，一眼看出 `c² = 4·(ab/2) + (b−a)²` 的代数拆解。
  - 短边中点标 `a`、长边中点标 `b`（`paint-order: stroke` 纸色描边防压排线），正方形下方标 `c`；下方写 `a² + b² = c²` 与朱批 `量准再下刀`。不用等腰直角三角形糊弄（等腰会退化成“青朱出入图”的特例，看不出一般直角三角形的旋转拼合）。

### 5.3 镜像书写的精确几何

- **SVG 右对齐镜像**（右侧 `Nota a specchio` 栏 `xRight = 670`、左上题记 `xRight = 222`）：
  `<g transform="translate(xRight y) scale(-1 1)"><text x="0" text-anchor="start">…</text></g>`。
  局部坐标系先 `scale(-1,1)` 后文本从 `x=0` 向右画到 `w`，再经矩阵变换后横坐标区间为 `[xRight − w, xRight]`——既左右镜像，又**右边缘严格对齐 `xRight`**。
- **SVG 左对齐镜像**（`Fig. 2` 底部拉丁注 `translate(34 612) scale(-1 1)`）：内层用 `<text x="0" text-anchor="end">`，局部横坐标区间为 `[-w, 0]`，变换后落在 `[xLeft, xLeft + w]`，左边缘齐 `xLeft`。
- **HTML 整行镜像**：`.mirror-line { display: block; text-align: left; transform: scaleX(-1); }` **不设 `transform-origin: left`**（默认 `50%` 中心缩放镜像后文字仍在原行盒内部，且右端对齐原左对齐起点所在行的末端，不会产生横向偏移）。
- 所有镜像块旁都有明确可读的标签或 `<details>` 正读对照，桌面悬停与手机点击都可展开。

## 6. 仓库主页（README）与配套资产

### 6.1 纯代码头图 `docs/readme/codex-hero.svg`

- 生成器：`scripts/make-readme-codex.mjs`（`npm run readme:codex`，Node 直接 `import { sline, hatch, scircle, gearD, rng } from '../src/lib/sketch.ts'`）。
- 尺寸与画布：`viewBox="0 0 1600 460"`（约 3.48:1 横幅），在 GitHub README 约 `1012px` 宽显示时缩到约 `291px` 高——因此**字号和线宽按缩放后仍可读设计**（左主标题 `68px` 缩放后约 `43px`，账本拉丁题 `22px` 缩放后约 `14px`）。带 `role="img"`、`<title>`、`<desc>` 无障碍标签。
- 布局：
  - 底：`paperWarm` 径向暖纸渐变 + 900 个 `rng(20261223)` 确定性纸粒点（透明度 `0.04–0.12`）+ 双层手绘矩形框（`18` 外框 `1.25px`、`26` 内框 `0.6px`）。
  - 通栏眉题：红方块 + `CODEX DE OFFICINA · FOLIUM PRIMUM`｜斜体拉丁 `De motu, pondere et veritate — manu et ingenio`｜右端朱红 `c. 1r` + `STUDIO H. H. XUAN · MMXXVI`，下接手绘通栏线 `y=70`。
  - 左文区（`x=54..792`）：题名 `把复杂，` / `做` + 朱红 `安静` + `。`（单个 `<text>` 包 `<tspan fill={RED}>`，杜绝断行拆开红色词）→ 拉丁/中文铭文 `Saper vedere, misurare, provare — 看懂，量准，验证。` → 署名行 `黄瀚轩 · hhxpoint` + `本地优先的工具 · 可审阅的 AI · 能拿尺子复查的交付` → 右下朱砂方印 `H` → 底部四格账本 `Local-first / Reviewable / Verified / No trackers`（`y=364..422`，顶底线 + 竖线，每格拉丁题 + 中文小注）。
  - 右三联图版（竖向手绘分隔线 `x=830, 1078, 1314`）：
    - `moto et pondus`：模数 `m=4.2` 的 24 齿大轮与 12 齿小轮啮合（中心距沿 `-50°` 连心线，理论相位对齐齿槽，齿圈裁切排线 + 轮辐 + 轴毂 + 旋转方孔），`moto` 弧形箭头、`a`/`b` 引线、朱批「每个齿都有用处」。图题 `FIG. 1 ruote dentate`。
    - `mensura et compasso`：圆规顶环与颈圈、双腿多边形（针尖分别精确落在刻度尺 `y=352` 上）、调弦弧与滚花螺母、`0 1 2 3 4` 刻度尺（41 根刻度线、长短分级）、地面排线，右上朱红双圈 `verificato` 对勾圆章。图题 `FIG. 2 compasso et mensura`。
    - `proportio 弦图`：`S=122`（`a=73.2, b=97.6`）的赵爽弦图（与主页同一套精确公式），朱染排线三角 + 反排线中央方，`a`/`b`/`c` 与 `a² + b² = c²`，底部一行镜像 `prima misura, poi taglia` + 朱批 `量准再下刀`。图题 `FIG. 3 proportione`。
- **字体栈的关键约束**：GitHub README 里的 `<img src="...svg">` 会在严格沙箱 `<img>` 上下文中渲染 SVG，**不能加载网页外部字体，也不继承页面 `@font-face`**。因此脚本里四组字体全部用系统可用字体回退栈：
  - 中文：`Noto Serif SC, Source Han Serif SC, Songti SC, SimSun, serif`
  - 拉丁：`Instrument Serif, Georgia, Times New Roman, serif`
  - 等宽：`JetBrains Mono, Consolas, Courier New, monospace`
  - 朱批：`Ma Shan Zheng, STKaiti, KaiTi, serif`
  验证时也故意在**不注入任何站点字体 CSS**的 `file://` 直接打开 SVG 里截图，模拟 GitHub 的真实渲染环境（Windows 下中文落到宋体、拉丁落到 Georgia、等宽落到 Consolas，依然端正可读，没有字宽溢出）。

### 6.2 README 结构与素材

- 顶部 `<img src="docs/readme/codex-hero.svg" width="100%">`，紧接项目名、一句话定位、理念与徽章（原徽章保留原 URL 样式，新增同风格赛事徽章），首图放全宽桌面 `docs/screenshots/home.png`。
- 「页面与手稿图鉴」用双列图卡表列出其余 10 张桌面截图（`work`、`competitions`、`about`、`writing`、`downloads`、`qiye`、`gather`、`pixelsound`、`tokenpanel`、`resume`），共 **11 张桌面图**；`mobile-home.png` 放在 `<details>` 折叠块里（宽 `320px`），全部 12 张生成截图都被引用、无孤儿文件。
- `docs/readme/hero.webp`（旧页脚铜版拼贴头图）**保留在磁盘上不删**，避免外部旧引用变成 404；新 README 不再引用它。
- `<!-- project-chart:start -->` … `<!-- project-chart:end -->` 区块（含 `assets/project-composition.svg` 与快照行）逐字保留，避免与 `.github/workflows/chart.yml` 冲突。
- 删除旧的 `<!-- deploy ping: ... -->` 标记；MIT 许可与个人内容版权段逐字保留。
- 修正旧 README 已过时的说法：
  - 旧文写「中文标题使用毛笔楷书 Ma Shan Zheng + SVG 位移滤镜墨线抖动」→ 实际现在中文标题与正文用 **Noto Serif SC 400/600**，`Ma Shan Zheng` 只用于极短朱批手写字（图版与标题不再加位移滤镜把字滤糊）。
  - 补齐 `competitions` 赛事雷达、`/resume/` 独立子应用构建链（`resume/vite.config.ts` → `public/resume` → `dist/resume`，`resume-dev-directory-index` 插件，禁止新建 `src/pages/resume.astro`）、Kaggle 源需凭据（未配置 `skipped`）与 ML Contests 聚合关系、赛事 CI `cron '17 */12 * * *'` 链路、`hhxpoint/resume` Pages 必须关闭与一级路径防抢占清单。

### 6.3 截图脚本 `scripts/capture.mjs`

- 默认静态服务端口由 `4321`（与 dev 服务器冲突）改为 `4338`（可用环境变量 `CAPTURE_PORT` 覆盖），从 `dist/` 提供静态文件（要求先 `npm run build`）。
- 桌面 11 个路由（新增 `/competitions/`、`/resume/`）统一 `1440×1050`、`deviceScaleFactor: 1`，手机 `/` 为 `390×844`、`isMobile: true`。
- 页面等待策略：`waitUntil: 'load'` + `await page.evaluate(() => document.fonts.ready)` + 短延时（450ms / 手机 400ms）+ `screenshot({ animations: 'disabled' })`。不用 `networkidle`（在带 dev 客户端或轮询的页面会无谓超时）。

## 7. 真实浏览器三轮自比与缺陷修复记录

### 7.1 首页三轮迭代（Playwright 驱动本机 Chrome，视口 `1440` / `1920` / `390` / `360`）

每轮都同时做**数值断言**（横向溢出、`h2` 左缘对齐、文本出格、链接连通、`<details>` 开合、镜像变换矩阵）和**人工 Read PNG 逐图目检**。

| 轮次 | 发现的问题（截图实证） | 根因 | 修法与复验结果 |
| --- | --- | --- | --- |
| 第 1 轮 | 首屏底部一条细线，第 01 章上方又一条墨线，中间夹一条约 60px 的空白带，像贴了两张没对齐的纸 | `.codex-hero` 有 `border-bottom`，`.home-chapter` 也有 `border-bottom`，而 `.chapter-head` 又有 `border-top` | 去掉 `.codex-hero` 与 `.home-chapter` 的底边框，让每章 `.chapter-head` 的单条 `1.5px` 墨色顶线作为唯一分章线，收紧 `chapter-head` 与 `.home-chapter` 上下 padding（`26–38px` / `30–46px`），双细线带消失 |
| 第 1 轮 | 桌面与手机章题 `h2`（如「四台在转的机器」）比下方产品卡片左边缘缩进了 `40px`（手机）/ `50px`（桌面） | `.chapter-head__title` 用 flex 排列，编号块占左侧一列，右侧 `<div>` 包 `chapter-latin` 与 `h2`，`h2` 被迫排在编号右侧 | 改为 `.chapter-head__title { display: grid; grid-template-columns: auto minmax(0,1fr) }`，中间包裹 `<div>` 设 `display: contents`，让 `.chapter-num`（列 1 行 1）与 `.chapter-latin`（列 2 行 1）并排，`h2` 跨 `grid-column: 1 / -1`（行 2）。复验四个视口 `h2` 左缘与卡片左缘**完全相等**（`160` / `404` / `20` / `20` px） |
| 第 1 轮 | 镜像卡中一块文字上方出现深色圆角浮块遮挡 | Astro 开发模式的 `astro-dev-toolbar` 浮动工具条在截图里出现在页面上 | 截图脚本注入 `astro-dev-toolbar{display:none!important}`（仅 QA 脚本，不改线上） |
| 第 2 轮 | 主图版部件字母 `b` 的引线落在旁边大齿轮 `C` 左齿附近，误导读者以为 `b` 指大轮 | `bPointerTarget` 用 `atan2(134-BY, 244-BX)` 把小轮 B 的引出线指向了左上方大轮 `C` 的方向 | 改为从 B 真实齿圈朝向左下干净口袋的点（`atan2(353-BY, 278-BX)`）引短线到 `(284,340)`，字母 `b` 放在 `(278,353)` 带纸色描边，目检确认引线只碰 B 齿圈 |
| 第 2 轮 | 赛事雷达栏出现 `· cv`、`· general` 原始英文数据库 slug | 模板直接渲染 `{item.tracks[0]}` | 改用 `src/lib/competitions.ts` 导出的 `trackLabel()`，显示 `计算机视觉`、`综合算法`、`大模型`、`自然语言` |
| 第 2 轮 | 手机端（390/360）产品卡 `opera-facts` 出现 `PDF / Word …`、`Windows / Li…` 省略号截断 | `.opera-facts dd` 设了 `white-space: nowrap; text-overflow: ellipsis` | ≤600px 媒体查询改为 `white-space: normal; overflow: visible; text-overflow: clip; word-break: keep-all; line-height: 1.4`，同时微调单元格内边距。复验 `factBad: []`（无文字溢出单元格） |
| 第 2 轮 | 手机端产品卡顶行右侧日期 `time.opera-date` 在 360px 宽掉到第二行，孤零零挂着 | 顶行同时排了 5 个元素（图号、类型、版本、状态、日期），窄屏总宽超限 | ≤600px 收紧 `topline` 内边距与列间距、状态点缩到 `4.5px`、字号微调，去掉 `.opera-status` 的 `margin-left:auto` 改由 `.opera-date { margin-left: auto }` 右对齐。按「垂直中心 `top+height/2` 差 <5px 算同一行」复验 390 与 360 下四张卡顶行均**只有 1 行** |
| 第 3 轮 | 手机全页长截图（`9690 CSS px` 高）在底部莫名重复出现首屏题头和 Hero，像页面复制了一份 | `deviceScaleFactor: 2` 时物理像素高度达 `19380px`，**超出 Chromium 合成器单张纹理约 16384px 的高度上限**，缓冲回绕。DOM 断言确认页面只有 1 个 `h1`、1 个 `.codex-hero` | 方法修正：全页截图一律用 `deviceScaleFactor: 1`（高度约 9700–9870px 远低于上限），DPR 2 只用于视口局部放大截图。复验全页无重复 |
| 第 3 轮 | 脚本统计 `topline` 行数在桌面报 `3 行`，截图实际只有 1 行 | flex `align-items: center` 下不同字号的子元素 `getBoundingClientRect().top` 相差 1–3px，按整数 `top` 分组误拆行 | 改为按垂直中心 `top + height/2` 分组（容差 5px），误报消除 |
| 第 3 轮 | 脚本检查 `<text>` 重叠报 3 处重叠，截图目检文字并不碰 | 中文/拉丁 `<text>` 的 DOM bbox 包含很大的 ascent/descent 字体度量留白，相邻两行上下 bbox 交叠但墨迹不碰 | 规则写入流程：**几何脚本报警只作线索，必须 Read PNG 目检墨迹确认后才改图**，不盲目按 bbox 把字挪开造成新空隙 |

第 3 轮四个视口终态核验：

- 横向溢出 `scrollWidth - clientWidth = 0`（1440、1920、390、360 全为 0）。
- 主 CTA、镜像卡、四张产品卡与六格小件全部在视口内无裁切。
- 首页 23 个不重复内部链接逐一请求全部 `< 400`；`<details>` 点击后正读对照文本展开可见。
- 页面 `pageerror` 为 `0`；与 `/work/`（`TABULA I` 四仪器图版）、`/about/`（`SCHEDA AUCTORIS` 棱镜分光图版）、全局页脚（欧几里得半圆直角图 + `PL. VII` 铜版拼贴）在纸色、墨色、朱批、双细框、拉丁眉题上同源协调。

### 7.2 仓库头图 `codex-hero.svg` 两轮独立渲染自比

在不注入任何网站字体 CSS 的 Chrome 里直接 `file://` 打开 SVG（完全模拟 GitHub `<img>` 环境）：

1. **第 1 轮发现**：
   - 圆规两条腿完全消失：辅助函数 `legPoly()` 返回的是给 `<polygon points>` 用的 `"x,y x,y …"` 坐标串，却塞进了 `<path d="...">`——SVG `d` 属性要求 `M/L/Z` 指令，纯数字串被浏览器判为非法路径直接丢弃。修为 `<polygon points="...">`，腿半宽调为 `4.2`。
   - 圆规顶部的吊环（`hy-19`）与铰链圆（`hy`）悬空脱节：补一个 `7×10` 的颈圈 `<rect>` 画在两个圆下层把它们连成一体。
   - `Fig. 3` 底部挤了两行镜像小字加两行朱批，显乱：精简为一行镜像 `prima misura, poi taglia`（右对齐镜像，落在弦图右下方）+ 一行朱批 `量准再下刀`（`rotate(-4)` 置于左下干净区）。
2. **第 2 轮复验**：`banner-system.png` 目检全部构件齐全、无越界（`outside: []`）、无 `pageerror`，引线清晰；3 处 bbox 重叠报警经目检确认是 CJK 字体上下伸量留白误报（实际墨迹间距 >18px），不改。

### 7.3 截图与预览管线踩坑备忘（下次直接避开）

- **Chromium `fullPage` 高度上限**：物理像素高超过约 `16384px` 会出现顶部瓦片回绕重绘，全页截图用 `DPR=1`。
- **不要在同一轮并行调用里既改 CSS/astro 又跑截图**：文件写入与浏览器读取会竞争，截到半旧状态。先改完、保存，再单独发截图命令。
- **不要在 Vite dev 服务器上用 `networkidle`**：HMR WebSocket 与模块请求会让 `networkidle` 超时；用 `waitUntil: 'load'` + `document.fonts.ready`。
- **README 预览要用纯系统字体测一次**：在站点里测 SVG 会被 Astro 注入的 `@fontsource` 掩盖字体回退问题；直接 `file://` 打开 SVG（或在不引入站点 CSS 的 HTML 里 `<img>`）才等于 GitHub 上的真实效果。
- **Git Bash 下注意路径与脚本位置**：QA 临时脚本统一放在仓库外 `D:\TEMP\codex-shots\`（Playwright 通过 `createRequire('<repo>/package.json')('playwright-core')` 引入），不把临时脚本混进仓库。

## 8. 验收结果

### 8.1 已完成的本地验证（本次会话实测输出）

- `npm run build`（Node `v22.20.0`，链含 `make-redirects.mjs` → `resume` 的 `tsc --noEmit && vite build` → `astro build`）：**退出码 0**。
- `npm run capture`：从 `dist/` 输出 **12 张截图**（11 桌面 + 1 手机）到 `docs/screenshots/`；**12 张全部逐一 Read 目检通过**，其中 `/resume/` 简历工坊在 `capture.mjs` 的简单 `node:http` 静态服务下完整渲染出编辑器与 A4 纸预览（`pathname.endsWith('/')` 拼接 `index.html` 生效）。
- `npm run verify`：`Verified 4101 internal links and 26 required files.`（全部 `dist/**/*.html` 内链与 26 个必需产物通过）。
- `npm run check`（`astro check` + `npm run check:resume`）：**退出码 0**。其中 `astro check` 结果 `Result (87 files): 0 errors, 0 warnings, 97 hints`（hints 为既有的 `document.execCommand('copy')` 弃用提示等 TypeScript hint，非错误非警告）；`resume` 子项目 `tsc --noEmit --pretty false` **0 错误**。
- `README.md` 静态检查：
  - `project-chart` 标记与 `assets/project-composition.svg` 完整保留；许可与版权段完整保留；旧 `deploy ping` 已移除。
  - 12 张截图 + 头图在浏览器 README 预览（`1012px` 内容宽、无站点字体注入）中全部加载（本地图片 `naturalWidth > 0`、无破图；GitHub Actions 徽章在断外网沙箱未返回属外部网络原因）。
  - 所有相对文件/目录链接除本记录文件（写于检查时）外均存在，本文写入后复跑为 `0` 缺失。
  - `README.md`、本文档、`scripts/make-readme-codex.mjs`、`LeonardoCodex.astro`、首页源码中错误短域名（`hhxpoint` 加 `.io` 后缀）与内部私有仓库代号出现次数均为 `0`；`dist/`（937 个文件）中错误短域名与内部私有仓库代号出现次数也均为 `0`。
- 本地开发预览 `http://127.0.0.1:4321/` 持续运行并返回新首页（200）。

### 8.2 发布记录与 Pages 边界

- 本地完成验收后，用户确认「稳健上线」，本批改动提交并推送到 `main`，走 `.github/workflows/deploy.yml`（`npm ci` → `npm run check` → `npm run build` → `npm run verify` → 上传 `dist` → `deploy-pages`）自动构建上线。
- 上线过程中未修改任何 GitHub Pages 仓库设置；同名仓库 `hhxpoint/resume` 的 Pages 保持关闭（已用 `gh api repos/hhxpoint/resume/pages` 核实返回 404）。若日后被误开抢占 `/resume/`，用 `gh api -X DELETE repos/hhxpoint/resume/pages` 关闭。

## 9. 复现命令

```bash
# 建议 Node >= 22.18（实测 v22.20.0），npm ci 后执行
npm run readme:codex            # 重新生成 docs/readme/codex-hero.svg（确定性，字节级可复现）
npm run test:competitions       # 若改过赛事解析，先跑赛事自测
npm run build                   # 重定向 + 简历工坊 + Astro 静态构建到 dist/
npm run verify                  # 必需文件 + 全站内链 + 重定向检查
npm run check                   # astro check + resume tsc 检查
npm run capture                 # 从 dist/ 拍 docs/screenshots/ 下 12 张截图（端口 4338）
npm run dev                     # 本地预览 http://127.0.0.1:4321/（首页新设计实时可看）
```

相关文件索引：

- 首页结构与数据：`src/pages/index.astro`
- 首页样式与打印样式：`src/styles/home.css`
- 主机械图版：`src/components/LeonardoCodex.astro`
- 产品微图版 / 手则器物图：`src/components/ProductGlyph.astro`、`src/components/CraftDiagram.astro`
- 手绘基础库：`src/lib/sketch.ts`
- 仓库头图脚本：`scripts/make-readme-codex.mjs` → `docs/readme/codex-hero.svg`
- 界面截图脚本：`scripts/capture.mjs` → `docs/screenshots/*.png`
- 复用设计 Skill：`ink-editorial-design`（项目内 `.qoder/skills/ink-editorial-design/`，用户级 `~/.qoder-cn/skills/ink-editorial-design/`）
