# 四个完整验证的案例拆解（Case Studies）

这四个案例来自同一个 Astro 个人站（作品总览页、关于页、简历工坊、下载中心与四个作品分册页）。案例 A–C 已通过线上部署验证；案例 D 在本地 dev 通过桌面 1440/1920 + 手机 390/360 全绿审计、真实剪贴板/交互测试与逐页 A4 PDF 目检（未随本次会话上线）。学它们「为什么这样组织」和「迭代时怎么救场」，不要只抄坐标。

## 案例 A：作品页 `TABULA I` —— 一页四器的博物学仪器手稿（`TabulaSketch.astro`）

### 设计任务
作品页原本只是常规项目卡片列表，用户要求「像达尔文手稿一样，笔触精细、素描感、深度思考构建」。四个产品（栖页 QIYE、Gather、Pixelsound、TokenPanel）各自有不同的产品逻辑，不能套同一张通用科技插图。

### 核心创意：一页对折实验笔记，四个象限各画一台「仪器」
- **画面骨架**：一本摊开的实验笔记跨页（viewBox 宽约 780，高约 600），中央书脊折痕阴影，四角套准十字，双线手绘细框。顶部眉题：朱砂 `TABULA I` + 拉丁斜体 `Instrumenta quatuor, ad nat. del.` + 左右页码 `f. 41.` / `f. 42.` / `Cahier d'expériences`。
- **象限之间不用墨线分隔**：用极淡铅笔虚线与淡淡辅助圆（圆规作图没擦干净的痕迹），这是「手稿」与「四宫格海报」的本质区别。
- **每个象限 = 一件真实仪器素描 + 一个局部放大窗 + 一句产品哲学的朱批**：
  1. **Fig. 1 · QIYE（栖页，本地 Markdown 笔记）**：摊开书页（`bezMapper` 弯曲文字行 12 行、右侧页面内嵌小折线图表）+ 黄铜放大镜压在书页上（镜片内放大纸纤维排线与墨粒）+ 放大窗 `a.` + 朱批「原文留在本地」/ 拉丁 `textus in dispositivo`。产品逻辑「数据在本地」变成了「放大镜下看得见的纸纤维原文」。
  2. **Fig. 2 · GATHER（收集/审阅工具，先审后写）**：带墨迹与 diff 批注的手稿纸 + 钢直尺 + 圆规（铅笔芯腿、铰链滚花螺母、调距螺杆、圆规针尖在桌面扎的小孔与淡淡圆规轨迹）+ 螺纹局部放大窗 `sec. b.`（螺杆按机械制图惯例不剖，画中心链线）+ 朱批「先审后写」。
  3. **Fig. 3 · PIXELSOUND（像素声音）**：淡铅笔坐标格 + 波形图（基线到波形之间竖向排线做声呐图感）+ 采样竖线与采样点 + 等轴测像素方块 + 叠加曲线 + 音叉（440 Hz 标注）+ 像素格放大窗 `c.` + 朱批「原图不覆盖」。
  4. **Fig. 4 · TOKENPANEL（Token 用量仪表盘）**：复古黄铜表盘（底座脚、刻度与斜体数字、`per hora` 与 `NO. IV` 字标、带指针阴影的指针、表蒙玻璃反光弧）+ **三根连通毛细管**（左管空置代表零外泄，液面弯月面与刻度线清晰）+ 啮合齿轮放大窗 `d.`（`gearD` 两个齿轮按齿比啮合，相位错开半齿）。产品逻辑「配额与消耗」变成了流体力学连通管——比画一个柱状图高级十倍。
- **图注格式统一**：`Fig. 1.`（朱砂斜体）+ `QIYE`（mono 大写 letter-spacing 1.6）+ 拉丁斜体副题（`folia et lens ad lucem` 等，opacity 偏淡）。三个字体层级一行排开， museum 图版感立刻出来。

### 可迁移方法论
- 把每个抽象软件功能**翻译成一件实体仪器/物理过程**（原文→纸纤维、审阅→圆规螺杆、像素→晶体与声波、配额→毛细管连通器）。先写一句话物理隐喻，再画几何。
- 每张图配 `a/b/c/d` 放大窗：既填补构图空隙，又把「精细感」聚焦在一个小圆里展示给观众看。

---

## 案例 B：关于页 `SCHEDA AUCTORIS` —— 棱镜档案卡 + 生命之树技能谱系（`PrismStudy.astro`、`ArborTree.astro`）

### 页面结构（五章 + Colophon）
1. **Hero 非对称双栏**：
   - 左栏：眉题 `TABULA PERSONAE · SCHEDA AUCTORIS` / `EST. 2021 · MMXXVI` → 大标题「在模型与工具之间，做可检查的作品。」（「可检查」三字朱砂）→ 拉丁斜体副题 → 简短自我介绍 → 按钮（实心墨底 + 线框打印按钮）→ 三个小方块符号标签（Local-first / Reviewable AI / Verified delivery）。
   - 右栏：档案卡（SCHEDA AUCTORIS）：顶部嵌 **`PrismStudy` 棱镜分光图版**（呼应「把黑盒拆开看」的个人信条），下面接档案表格 `dl`（身份 / 自 / 在做 / 关注），卡底一行：朱砂毛笔座右铭「先做可验证的闭环，再谈更大的叙事。」+ 姓名与 `del. H. H. Xuan` + 方形朱砂 `H` 印章。
2. **01 · Why I build (`Causa operandi`)**：左 rail + 右正文，首段「我」朱砂首字下沉。内容写真实动机（论文读完就忘、Markdown 被锁、修图覆盖原图），不喊口号。
3. **02 · Experience (`Series temporum`) + 03 · Principles (`Lex triplex`)**：时间线 `2021 a. / 2024 b. / 2026 c. / NOW d.`（NOW 朱砂实心点）+ 三张**顶部打孔标本签**卡片（No.01/02/03 + 小线描图标 + 拉丁/英文斜体副题 + `obs. verificata` / `sig. H. H. Xuan` 底签）。明确写「不包含虚构的学校、职位或职位时间」——诚实是审美的一部分。
4. **04 · Tools (`Arbor studiorum`)**：**`ArborTree` 生命之树技能图版**（`TABULA II`）：
   - 树干分 4 大主枝对应 4 个 `ramus`（产品与界面 `ramus I`、媒体与文档 `ramus II`、模型与实验 `ramus III`、服务与基础 `ramus IV`），枝头直接写技术名（TypeScript、React、Sharp、PyTorch……），未成熟的用灭绝枝小叉 `×` 表示「学过但不冒充精通」。
   - 图版左侧配达尔文式朱批「从课程练习里长出来」+ 弯曲红箭头指向主干根部，左下角小图例（存活枝 vs 灭绝枝符号说明），底部时间刻度轴（`2021` / `2024` / `2026` / `hodie`）与 `tempus →`。
   - 右侧配 4 个竖向分隔的小仪器/图鉴小图标栏（显示器/书页/`fig.1`、芯片文档、烧瓶 `fig.3`、齿轮组 `fig.4`，配 `fig.` 编号），图版下方对齐排 4 列纯文字技能索引（`产品与界面 ramus I` + 标签流，标签用 `inline-block + nowrap`）。
5. **05 · Now + Colophon**：左侧「继续建造，也继续验证。」+ 联系链接卡（GitHub / RSS / 站点源码）；右侧 `FIELD LOG · PAGINA HODIERNA` 表格卡（Maintaining / Building / Researching / Contact），右上角盖斜置朱砂 `IN HODIE` 印章框，底部手写体「记于案头」与拉丁 `ad verum, non promissum`。最底 fleuron 花饰线 + `COLOPHON` 小字段落。

### 关键迭代踩坑 → 修复对照（这部分比成品更值得学）
| 轮次 | 看到的毛病 | 根因 | 修复 |
| --- | --- | --- | --- |
| v1 树枝 | 枝干交接处断开白缝、子枝像贴上去的 | 用两段平行线/胶囊近似，无纸色底遮挡，接口不对齐 | 改为精确左右缘多边形 `poly`；绘制每根枝条先铺 `PAPER` 纸色填充再画线，让后画枝条自己盖住接口 |
| v2 树枝 | 子枝根部有一圈「封口横刺」，像 T 字钉子 | 子枝左右轮廓线从根部中点开始画，根部横截线在父枝表面露出 | `trimLeading` + `pointInPoly` + 22 次二分求父枝外精确交点，前导段从父枝体表外长出来；子枝起点沿父枝切线回缩 `backOff` 且宽度连续 `childW0 = fw` |
| v3 排线 | 暗部像梳子齿/条形码，或糊成死灰块 | 固定长度短横齿、等距直线、无交叉层次 | `hatch()` 双笔压桶 + 起止 trim + 法向微弯；双层 clipPath（枝干体 ∩ 波浪阴影带），粗枝 `w0>=5.5` 叠 `tanDeg-38°` 交叉排线与点刻 |
| 枝端/叶端 | 部分枝端多出小横线；叶片悬空露缝 | `tipD` 在枝端已被后续枝条覆盖时仍画；叶柄从枝边缘起步 | `tipD` 增加 `laterLimbs` 遮挡检查；叶柄向枝内埋入 `translate(-2.6 0)` |
| 枝头标签 | 标签字被细枝排线穿过看不清；四组标签与枝头错位 | 细枝线穿过文字；`labelY` 取错参考点 | 文字加 `paint-order:stroke` 纸色光晕（`stroke-width:3.5px`）；`labelY` 在 `338<=x<=412` 区间取最小 `y` 后统一偏移（`-26` 主名、`-11` ramus 拉丁小标），四组 `labelX` 对齐到同一竖线 |
| 打印第 3 页 | 正文下方露出大片米色块 | `body` 打印改白但 `html` 仍是 `--paper` 米色，`body::after` 纸纹也在 | `@media print { html, body { background:#fff !important; min-height:0 !important } body::after { display:none !important } }` |
| 打印技能列 | `CodeMirror 6` 断开；改 `nowrap` 后各标签连成一行跨列压字 | inline 元素 nowrap 连 `::before` 分隔符一起失去断行机会 | `.items span { display:inline-block; white-space:nowrap }`，再用 `break-before: page` 定点把技能章放到第 3 页，技能列 `inline-block` 正常换行 |
| 打印档案卡 | 印章掉到座右铭下一行 | 打印列变窄 + `flex-wrap: wrap` + motto 字号大 | `nowrap` + motto `11pt` + 印章 `svg` `28px` |
| 打印页数 | Colophon 单独溢到第 4 页 | 各章 padding 太大、树图太高 | `.arbor-svg` 打印 `width:80%`、章节 `padding-block` 收 8–12px，定点两处分页后稳定 3 页 |

---

## 案例 C：简历工坊外壳 —— 活字印刷工坊里的工具 App（`resume/` 子应用）

### 定位
简历工具不能用常规 SaaS 后台蓝紫配色，它是「排字车间里的一张工作台」。用户在主站点「简历」进来，应该感觉进入了同一栋楼的工坊，只是换上了围裙和铅字。

### 视觉与交互契约
- **色板**：`--paper: #f2eee5`（工作台纸）+ `--mat: #e8e3d8`（预览垫台）+ 墨 `#171612` + 朱砂 `--red: #b73519` 仅用于主 CTA（`导出 PDF 简历`）和 focus 环。纸张阴影是淡暖灰投影，不用黑色重阴影。
- **顶部工坊工具栏**：左侧品牌块（印章式小方块标 + `简历工坊` 衬线大字 + `hhxpoint.github.io/resume` 小号 mono 副标，整组包在 `<a href="/">` 里点击回主站）；中间模板选择 `select`（精英经典 / 现代科技 / 瑞士网格 / 极简美学）与纸张/预设控制；右侧撤销 `↺`、重做 `↻`、重置、导入/导出 JSON 细线图标按钮 + 分隔竖线 + 朱砂主 CTA。
- **三态纸张预览（`PreviewCanvas`）**：
  - 顶部浮一条胶囊形/细框控制条（缩小 `−` / 百分比 / 放大 `＋` / 适应宽度图标 + 分隔点 + `预计 N 页` + `分页线` 开关），`ResizeObserver` 实时测量 `scrollHeight / paperHeight` 估算页数并画 `PAGE 2` 分页辅助线。
  - 纸张四角有细裁切线（`.stage-marks` 四个 `<i>`，像印刷裁切标记），纸内点击任意模块（`[data-section-key]`）平滑定位并聚焦到左侧对应编辑表单——「看纸改字」直觉交互。
  - 导出 PDF 弹窗说明矢量导出要点（文字可选中、4 条注意事项、按钮 `继续并打印` 调 `react-to-print`），`@media print` 隐藏全部外壳只输出 `.paper-frame`。
- **数据与安全**：本地优先（localStorage 持久化），支持 JSON 导入导出备份；品牌链接与文案域名统一真实域名 `hhxpoint.github.io/resume`（绝不写没有 GitHub Pages 归属的 `.io` 短域名）。

### 上线前修掉的真实缺陷（上线 checklist 必查）
1. **域名残留**：品牌副标曾写废弃域名，全局 `grep -r "旧域名" public src dist` 清到 **0 匹配**再上线。
2. **移动端 CTA 被裁 + 纸面只露半边**：桌面头部单行 `overflow-x: auto` 在 390 宽下把「导出 PDF 简历」按钮裁在右边（且 `document.scrollWidth` 测不出来）；预览按桌面 `scale` 渲染宽达 650px。修复：窄屏头部 wrap + CTA 独占一行、`matchMedia` 自动计算 fit scale（390 下约 `0.46`）。修完**必须**用 Playwright 在 390 和 360 宽度量 `cta.right <= innerWidth` 与 `frame.width` 并截图亲看。
3. **撤销测试误判**：测试时用 `fill('陈亦然')` 填姓名发现撤销「无效」，查代码才发现默认范例姓名本来就 `陈亦然`，`fill` 同名不触发变更！**测试撤销/重做要用与默认值不同的字符串**（如 `黄测试`），并验证「撤销后消失、重做后恢复」双向断言。
4. **构建链路**：子应用独立 `package.json` + `package-lock.json`；根 `build` 串起 `make-redirects` → `build:resume`（内部先 `npm --prefix resume ci` 再 `vite build`）→ `astro build`；CI `check` 串 `astro check` + `resume tsc`。本地只跑 `tsc --noEmit` 不够，**CI 跑的 `npm run check` 必须本地先跑通**（本次就靠它抓出了 `ArborTree.astro` 里把 `HatchGroup[]` 传给 `path.d` 的 TS2322 错误——那处排线之前在页面上根本没画出来，肉眼只以为是淡）。

---

## 案例 D：下载中心 `TABULA TRADITIONIS` 与四册 `SCHEDA I–IV` 作品分册（`downloads.astro`、`work/*.astro`、`DownloadBlock.astro`）

### 设计任务
把「下载页」从普通的按钮列表升级为博物学家的**交付图版与分册档案**，与首页 `CODEX DE OFFICINA`、作品总览 `TABULA I`、关于页 `SCHEDA AUCTORIS`、简历工坊同一体系：纯代码图版 + 真实账本数据 + 可信赖的校验仪式 + 打印出来像一本可留档的产品交付手册。覆盖 5 个页面（`/downloads/`、`/work/{qiye,gather,pixelsound,tokenpanel}/`）与共用组件 `DownloadBlock`、`ProductHeader`、`ProductFooter`。

### 蓝图 1：下载中心 `TABULA TRADITIONIS`
- **Hero 非对称双栏**：左栏朱砂 mono 眉题 `TABULA TRADITIONIS · 交付图版` + 大标题「交到你手里，/ 先校验，再运行。」（第二行朱砂）+ 拉丁斜体 `Traditio cum probatione` + 事实表 `dl`（桌面构建 `7`、附 SHA-256 `7`、本站托管二进制 `0`、分发形态 `Web · Win · Linux`）；右栏 **`TraditioPlate` 交付四步图版**。
- **`TraditioPlate`（`Traditio` 物理四步，一页四格 2×2）**：
  - `a. Capsa lignea · 封装`：木箱与包装纸板（产品封进箱子）——批注「分量如实」；
  - `b. Ponderatio in MiB · 称重`：黄铜托盘天平称量安装包——体量真实可查（`102.2 MiB` 等真实大小）；
  - `c. Typi et digestum · 字盘指纹`：活字盘与放大镜逐格比对十六进制字模 + 红色封印——批注「一字不差」；
  - `d. Probatium et signaculum · 验讫`：验讫证书纸卷盖朱砂圆印 + 印台——批注「验讫放行」。
  - 拉丁题注 `de traditione et probatione`、页脚签名 `del. H. H. Xuan` + 方印 `H`；图注在像素框外（`Tab. A` 朱砂斜体 + 说明）。
- **`01 Index · 交付目录`**：4 张档案签页签（`SCHEDA I–IV` + `No. 01–04` + 版本斜体 + 纯代码 glyph 小图 + 名称），点击/键盘切到对应分册或滚动定位（锚点落点精确 `top = 102px` = 吸顶头 `78px` + 全局 `scroll-padding-top` 余量 `24px`，**组件自己绝不再加 `scroll-margin-top`**，否则叠加成 `top=202`）。
- **四张分册（`.dl-folio` = 左侧 `150–236px` 档案侧栏 rail + 右侧账本正文）**：
  - 侧栏：mono `SCHEDA I` → 双线框 glyph 小图 → 直立衬线名称 + 拉丁/英文斜体小名 → 状态点（朱砂点 `在线预览` / 墨点 `已发布`）→ 四行 `dl`（版本、更新日期、许可、形态）→ 底部 `作品分册页 →`（墨底按钮）与外链。
  - 右侧：`DownloadBlock`（compact 模式透明无框）：分组标签 `Windows · x64`（拉丁 `pro Windows` 斜体）+ 下载行（`DownloadMark` 纯代码线性器物小图标 + 标题 + `推荐` 朱砂细框徽标 + `SHA-256` 小注 + 文件名 mono + 右侧大小 tabular-nums + `下载` 墨框按钮）+ `SHA-256 完整校验值` 折叠 `<details>` 账本 + 朱砂左边线 `N.B.` SmartScreen 说明。
  - 平台筛选条（`全部` / `Windows` / `Linux`，`aria-pressed`）：用原生 `hidden` 属性隐藏行与空组；Windows-only 的 Pixelsound/TokenPanel 在筛 `Linux` 时显示「仅发布 Windows x64 构建」诚实提示与计数 `status` 文本。
- **`02 Ars probandi · 校验之法`**：三张步骤卡（`a. fons officialis` 只从官方条目取文件 / `b. computatio` 本地计算哈希 / `c. collatio` 逐位比对再运行）+ 三张命令卡（Windows `certutil -hashfile`、Linux/Git Bash `sha256sum --ignore-missing -c SHA256SUMS.txt`、AppImage `chmod +x`，每条带真实「复制」按钮与 `已复制` 1600ms 恢复）+ 栖页防骗提示卡（「栖页是浏览器应用，没有官方桌面安装包」）+ `N.B.` SmartScreen 说明（明确写「既不能证明文件被篡改，也不能证明它安全」）+ 朱砂毛笔小批注「先核对，再放行」。
- **`03 Appendix · 实验室附录`**：未打包安装包的小工具账本行（简历工坊、Algo Studio、小火苗·Answer、AI Paper Radar、Pointcode、Research Skills，`L·01`–`L·06` mono 编号 + 状态签 + 链接），底部 fleuron 花饰分隔线 + `COLOPHON` + 签名方印。

### 蓝图 2：四个作品分册页（`ProductLayout` + `ProductHeader` + `MechanismPlate`）
- **`ProductHeader`（`.pf-rh`）**：`position: static`（**非吸顶**！因为站点 `SiteHeader` 已吸顶，子栏再吸顶会叠两层并吃掉移动端高度，也会让锚点 `scroll-padding-top` 计算失准），左返回链接、右分册编号/版本、中间拉丁斜体 gloss；打印时隐藏右侧交互导航保留一行 running head。
- **Hero**：左侧 `SCHEDA N · NAME` mono 眉题 + 大名称 + 朱砂/斜体拉丁副题 + 中文 tagline + 正文 + 行动链接 + tags；右侧真实截图包在**双线细框图版框**内（框顶 `FIG. 1 · REAL BUILD` mono + 拉丁斜体，框底 `Tab. B` + 图注在像素外），下方 4 栏竖线指标条（左侧朱砂细竖线 + 大数值 + 标签）。
- **`01 Mechanismus · 作用机理`：四张 `MechanismPlate` 各讲一个物理论点**（图版下配 `a/b/c` 三条斜体字母图例卡 + 右下角 4–8 字毛笔朱批，与 `TraditioPlate` 一样共享 `plateInk.ts` 的排线/手绘线/纸纹滤镜工具函数）：
  1. **栖页 Qiye · 「本机之内，自成回路。」**（`Circulus localis` / `de lectione locali`）：玻璃边界盒 `CAMERA LOCALIS`（本机边界）内放原文 PDF 纸页 → 本地 ONNX 翻译圆盘（Worker）→ 译文与笔记 → IndexedDB 三屉抽屉柜；朱砂虚线沿证据回到原 PDF 页（回查出处）；**唯一从外部穿墙进来的是头顶云朵落下的公开模型权重管**（`hf-mirror.com`），左侧外部上传箭头被朱砂 `×` 阻断，批注「正文不出机」。**图版诚实反映真实架构**（模型权重首次需联网下载，正文本地处理）。
  2. **Gather · 「落盘之前，四道闸门。」**（`Via atomica` / `de custela scripturae`）：文稿小车依次穿过四道标号闸柱（`I` 指纹核对 sha / `II` 临时文件 `.tmp` / `III` `fsync` 落盘 / `IV` 原子 `rename`）变成带勾的 `v2` 成稿；右侧**棘轮与棘爪机构**挡住外部写入齿轮（朱砂 `×` 标注「外部改动不覆盖」），下方接「恢复快照」双格保险盒（crash recovery）；批注「不丢稿是底线」。下方小终端窗写 `gather doctor / new / export`。
  3. **Pixelsound · 「原图只读，重算在导出。」**（`Origo inviolata` / `de origine inviolata`）：左半暗房放大机（皮腔风箱、镜头、立柱手轮）从挂锁封存的「原文件·只读」底片盒取光，**光锥不交叉**地投到右侧相纸输出全分辨率副本（卡片写 `EXIF` 清理与 `Rec.709`），顶左光圈叶片放大窗 `a.`；右半波形图与**游标卡尺**（`t0–t1` 保留区间刻度尺，剪去部分只在外侧淡去）+ `Opus 固定采样率 48 kHz` 标签框；右下毛笔朱批「原图不覆盖」。
  4. **TokenPanel · 「进机有度，出门无路。」**（`Mensura sincera` / `de mensura sincera`）：左侧 6 根细管（Claude Code / Codex / OpenCode / dsh / Qoder / WorkBuddy，标「自动发现 11 类客户端」）汇入黄铜总管 → 中间玻璃转子**浮子流量计**（下进上出，浮子位置读数决定柱子高度，账页只画能确认的柱子）→ 右侧账单纸卷（按客户端与模型分行排线柱 + `CSV · UTF-8 BOM` 印戳）；最右「云端源」上报管路被朱砂 `×` 与常闭闸阀 + 盲板封死，管口挂牌「留白」，弯箭头连回毛笔批注「测不到，就留白」。把「不估算」画成了流体力学上的物理断路。
- **后续章节**：`02` 特性登记表（2 列 `a.`–`f.` 斜体编号 + 右侧 mono 分类小标 + 标题 + 正文 + 底部细线）+ 两组 `图版左/右 + 文字右/左` `.pf-split`（真实构建截图 `Tab. C` / `Tab. D`）+ 居中引言块（纯拉丁副题斜体，如 `origo manet, editio recalculatur`）；`03 Boundaries · 边界`（`01–04` 编号三列网格：编号 / 标题 / 解释，写真实限制）；`04 Traditio · 交付与校验`（正式章头 + 一句导语 + 完整模式 `DownloadBlock`：含标题版本号、更新日期、交付总目内部链接、Release/GitHub 外链、哈希 `<details>`、条件脚注——如 `verify.bat` 只在 `hasBat` 为真时出现在脚注里）。
  - **注意章节轨与编号不重复**：左侧章节轨用单数字 `01`–`04`，右侧标签写双语 `Mechanismus · 作用机理` 不带第二个编号；`#download` 章头直接写 `04 Traditio · 交付与校验`，组件自身 compact 眉题只在 compact 或特定模式渲染，避免「眉题叠三层」。

### 共用数据与交互纪律（真实可信是审美底线）
- **单一数据源 `src/data/projects.ts`**：全站 7 个桌面构建、7 个 64 位 SHA-256（Gather 4、Pixelsound 2、TokenPanel 1）只在这里维护，`DownloadBlock`、产品页、下载中心、校验命令、OG 卡全部引用同一份；栖页 0 个哈希、绝不伪造，展示真实在线链接与本地账本（`hf-mirror.com`、IndexedDB、`Node.js 22.13+`）。
- **`[data-copy]` 与 `site.ts` 契约**：站点脚本自动接管所有 `[data-copy]` 按钮（写剪贴板 → `textContent` 改「已复制」→ 1600ms 恢复 `dataset.label`），所以这些按钮必须是**纯文本 + `data-label="复制"`**，不要在里面放 SVG 图标（会被 `textContent` 清掉），也不要再写一套点击监听或占用 `dataset.bound`。
- **哈希复制格式**：`复制全部` 生成 `<sha256>  <filename>`（哈希与文件名之间**两个空格**，标准 `sha256sum` 格式）逐行拼接，可直接存成 `SHA256SUMS.txt` 用 `sha256sum -c` 核对——复制按钮的实测断言必须读**真实剪贴板**（Playwright context 开 `clipboard-read`/`clipboard-write` 权限后 `navigator.clipboard.readText()`）。
- **全局 hover 样式覆盖**：全局 `.btn--solid:hover` 若还是旧橙色，必须在新样式表里显式覆盖为朱砂 `#b73519 !important`。
- **零优先级重置**：组件 CSS 用 `:where(.dlb, .dlb *)` 或 `:where()` 包一层基础 `p/h2/ul` margin reset，防止外层 `.scope p { margin-top: 0 }` 优先级更高把组件段距压没。
- **字体角色与检查**：Noto Serif SC 只用 `400`/`600`（绝不 700），中文绝不包 `<em>`，混排题注不要整行 `font-style: italic`（会把里面中文一起斜体），拉丁部分单独包 `<span class="la">` 用 `'Instrument Serif'` 斜体。Fontsource 的 CJK 按 `unicode-range` 拆成上百个小包懒加载，`document.fonts.check('600 13px "Noto Serif SC"', text)` 必须用页面上 `.dl-rubric` / `.pf-rubric` 元素**自身的 textContent 和计算 fontSize** 去测，拿固定测试字符串测会误报 `false`。

### 案例 D 失败 → 修复对照表（新增坑点，含金量最高）
| 轮次/场景 | 看到的毛病 | 根因 | 修复 |
| --- | --- | --- | --- |
| 打印 PDF 体积 | 导出 5–7 页 A4 PDF 高达 35–50 MB，内容是同一张位图每页重复 | 页面先调过 `page.emulateMedia({ media: 'print' })`（即使随后恢复 `screen`），Chromium 后续 `page.pdf()` 退化为整页光栅化（每页嵌同一张 `846×1241` RGB+SMask 位图） | PDF 导出页绝不调 `emulateMedia`，只做纯 JS 懒图预载后原生 `page.pdf()`（得到 0.54–0.86 MB 矢量 PDF，与用户 Ctrl+P 一致）；打印高度测量另开一次性 context 页面测完关闭 |
| 打印图版黑底 | PDF 里 `TraditioPlate` / `MechanismPlate` 变成黑底盖掉线稿 | 打印写了 `svg * { filter: none !important }`，而无 `fill`（默认黑）的纸纹 `<rect filter="url(#grain)" opacity="0.9">` 失去滤镜后显示纯黑 | 保留 `filter: none`（矢量线条更锐利），追加 `.page svg rect[filter] { display: none !important; }`；只放打印块，屏幕纸纹不动 |
| 打印侧栏串版 | Gather/Pixelsound 名称跨出侧栏压住正文，`栖页`/`已发布` 竖排单字，meta 变双列；移动布局混入纸面 | 真实 A4 `page.pdf()` 媒体查询宽度按纸框 `210mm = 793.7px` 算，命中了 `@media (max-width: 820px/860px/1080px)` 的移动 grid 规则，而打印只覆盖了 `grid-template-columns` 没覆盖 `display` 与子项定位 | 所有窄屏断点改为 `@media screen and (max-width: ...)`（屏幕端语义不变，打印零泄漏） |
| 打印测量误判 | 在 `695px` 视口测哈希 `code` 高 48.8px 掉到第二行，误判打印哈希折行 | `695px` 视口触发了 `max-width: 760px` 的 `code { grid-column: 1 / -1 }`，而真实纸框 `793.7px` 不触发 | 测量视口固定 `794px` + 容器锁 `695.4px` 宽模拟真实内容区；最终以 Read PDF 目检为准 |
| 卡片跨页切片 | 栖页 PDF 第 4 页底只剩三张卡的上半截空框，第 5 页顶才是文字 | `break-inside: avoid` 名单漏了 `.pf-access-card`，容器 `.pf-access-grid` 也没禁止跨页 | `.pf-access-card` 加入 `break-inside: avoid !important`，短三列网格容器本身也加 `break-inside: avoid !important`，整行移到第 5 页 |
| 打印筛选/折叠状态 | 用户筛了 `linux` 再打印只印 Linux；或打印后用户筛选丢失；闭合 `<details>` 里的哈希漏印；未滚到的懒截图空白 | `emulateMedia` 不发 `beforeprint`；打印时 `hidden` 与 `<details open>` 限制 | `window` 监听 `beforeprint`（存状态 → 点「全部」→ 展开 `<details>`）/`afterprint`（恢复原筛选点击、还原 `<details>` 开合）+ 纯 CSS 兜底（`[hidden]` 打印强制 `display`、`.reveal-pending` 强制可见）；`site.ts` 在 `beforeprint` 把 `img.loading` 置 `eager` |
| 复制按钮丢图标/不触发 | 按钮内 SVG 图标消失或两套监听抢状态 | `site.ts` 的 `setupCopyButtons()` 用 `textContent` 改「已复制」并占用 `dataset.bound` | `[data-copy]` 按钮只放纯文本 + `data-label`；自定义脚本用别的标记（`dataset.dlbPrintBound`） |
| 吸顶叠加/锚点过深 | 锚点跳转后标题被压在 `top=202` 或被双层头遮 | 全局 `scroll-padding-top`（102px）与组件 `scroll-margin-top`（100px）叠加；`ProductHeader` 若吸顶则与 SiteHeader 双层吸顶 | `ProductHeader` 保持 `position: static`；删掉组件 `scroll-margin-top`，只用全局 `html { scroll-padding-top: calc(var(--header-h) + 24px) }` |
| Playwright 截图伪影 | 元素截图里吸顶头重复出现/盖住内容，底部拼出一条纯色带；把 `position: absolute` 改到吸顶头上导致内容上移被盖 | `locator.screenshot()` 超视口拼接与 fixed/sticky 元素的已知伪影 | 截图前用 `visibility: hidden !important` 隐藏 `.site-header`（保留占位不位移），把视口高度临时设为 `元素高度 + 余量` 后滚到 `absTop - 120` 再整视口截图 |
| OG 图文字重叠 | `sharp` 渲染 SVG 时 `Tab. B` 图注压住后面中文 | 两个独立 `<text>` 用固定 `x=736` 和 `x=784` 硬编码间距，不同字体实际 advance 宽度大于手估值 | 合并为一个 `<text>` 用 `<tspan font-family="...">Tab. B</tspan><tspan dx="10">中文</tspan>` 让排版引擎按真实字宽排距；生成后必须 Read PNG 目检 |

### 案例 D 验收数字（本地 dev 实测）
- 屏幕：5 页 × 4 宽度（1440/1920/390/360）共 20 个渲染 `overflow=0, offenders=0, badCtas=0, badType=0, italicCjk=0, emCn=0, brokenImg=0, fonts=true, pageErrors=0`；平台筛选、ClientRouter 前进后退状态一致性、锚点 `top=102`、真实剪贴板（单哈希与 4/2/1 行双空格 `sha256sum` 格式 `复制全部`）、移动 390 菜单 dialog 与 Escape 全 PASS。
- 打印：`beforeprint`/`afterprint` 状态保存恢复 PASS；`downloads-a4` 7 页（约 603 KB），四个产品页各 5 页（0.63–0.84 MB），全部矢量无黑块、无侧栏串版、哈希单行完整、截图全加载。
