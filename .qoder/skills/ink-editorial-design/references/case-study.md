# 三个已上线验证的完整案例拆解（Case Studies）

这三个案例来自同一个 Astro 个人站（作品页、关于页、简历工坊），均经过桌面多宽度 + 手机 390 + PDF 打印真实截图验收与线上部署验证。学它们「为什么这样组织」和「迭代时怎么救场」，不要只抄坐标。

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
- **数据与安全**：本地优先（localStorage 持久化），支持 JSON 导入导出备份；品牌链接与文案域名统一真实域名 `hhxpoint.github.io/resume`（绝不写废弃的 `hhxpoint.io`）。

### 上线前修掉的真实缺陷（上线 checklist 必查）
1. **域名残留**：品牌副标曾写废弃域名，全局 `grep -r "旧域名" public src dist` 清到 **0 匹配**再上线。
2. **移动端 CTA 被裁 + 纸面只露半边**：桌面头部单行 `overflow-x: auto` 在 390 宽下把「导出 PDF 简历」按钮裁在右边（且 `document.scrollWidth` 测不出来）；预览按桌面 `scale` 渲染宽达 650px。修复：窄屏头部 wrap + CTA 独占一行、`matchMedia` 自动计算 fit scale（390 下约 `0.46`）。修完**必须**用 Playwright 在 390 和 360 宽度量 `cta.right <= innerWidth` 与 `frame.width` 并截图亲看。
3. **撤销测试误判**：测试时用 `fill('陈亦然')` 填姓名发现撤销「无效」，查代码才发现默认范例姓名本来就 `陈亦然`，`fill` 同名不触发变更！**测试撤销/重做要用与默认值不同的字符串**（如 `黄测试`），并验证「撤销后消失、重做后恢复」双向断言。
4. **构建链路**：子应用独立 `package.json` + `package-lock.json`；根 `build` 串起 `make-redirects` → `build:resume`（内部先 `npm --prefix resume ci` 再 `vite build`）→ `astro build`；CI `check` 串 `astro check` + `resume tsc`。本地只跑 `tsc --noEmit` 不够，**CI 跑的 `npm run check` 必须本地先跑通**（本次就靠它抓出了 `ArborTree.astro` 里把 `HatchGroup[]` 传给 `path.d` 的 TS2322 错误——那处排线之前在页面上根本没画出来，肉眼只以为是淡）。
