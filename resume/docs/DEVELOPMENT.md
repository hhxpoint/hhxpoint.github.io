# 开发记录 · 简历工坊

日期：2026-12-07

## 部署排障记录（上线当天）

首次推送后 Actions 连续失败，定位并修复两处 CI 集成问题：

1. **根 `tsconfig.json` 误扫子应用**：`include: ["**/*"]` 把 `resume/src/**/*.tsx` 纳入 Astro 类型检查，根配置无 React JSX 与相应类型，报 `TS7006`/`TS2741`/`TS7026`。修复：`exclude` 增加 `"resume"`，Astro 只检查主站源码。
2. **CI 未安装子应用依赖**：根 `check:resume` 原本是 `npm --prefix resume run check`，但工作流只执行了根 `npm ci`，导致 `resume/node_modules` 缺失，`@vitejs/plugin-react` 与 React 类型解析失败。修复：改为 `npm --prefix resume ci && npm --prefix resume run check`（与 `build:resume` 一致）。

修复后 run `47839779118`：Check and build 与 Deploy 均 success；`resume` 构建 1.61s，整站 18 页、553 个内链、21 个必需文件（含 `./resume/index.html`）校验通过，Pages 已发布 `https://hhxpoint.io/resume/`。

另修复同步重试造成的重复写入：`src/data/site.ts` 导航项、`scripts/verify-site.mjs` 必需文件各重复一次；`.gitignore` 补 `public/resume/` 与 `*.tsbuildinfo`。

## 0. 需求确认与前置调研

- 确认用户选择：**集成进 `hhxpoint.github.io` 仓库**、访问路径 `/resume/`、**完整开发日志同步**。
- 调研现有站点：Astro 5 静态站、GitHub Actions → Pages、自托管字体、无运行时后端、手写 CSS；因此子应用必须纯静态、`base: '/resume/'`、不引入第三方运行时脚本。
- GitHub 直连克隆被网络重置，改用 `gh api` 同步文件；本地构建与截图验证不受影响。

## 1. 架构决策

| 决策 | 选择 | 理由 |
| --- | --- | --- |
| 框架 | Vite + React 18 + TypeScript | 与主站 Astro 解耦，独立热更新；静态产物可被 Astro 原样复制 |
| 状态 | Zustand + persist | 实时自动保存、无需后端；历史栈自行维护 50 步 |
| 拖拽 | @dnd-kit | 模块顺序、条目顺序统一 `SortableList` 封装，键盘可操作 |
| PDF | react-to-print | 浏览器原生分页，输出矢量文字；明确拒绝 html2canvas 位图方案 |
| 样式 | Tailwind + 手写 CSS | 表单区用原子类，纸张排版用精确 CSS 变量与 `@media print` |
| 字体 | 自托管 woff2 | 打印不依赖外网；符合主站「无第三方运行时」规范 |

## 2. 阶段实现

### 阶段 A · 数据与状态

- `types/resume.ts` 定义 8 类内容模块 + `ThemeConfig` + `ResumeData`，共 30+ 字段。
- `presets.ts` 写 4 份真实感范例（前端 / 产品 / 咨询 / 设计），全部带具体量化指标；`normalizeResume()` 对导入 JSON 做结构补齐。
- `useResumeStore.ts` 用 `commit(recipe)` 作为唯一编辑入口：结构化克隆 → 修改 → 记录历史 → 更新时间戳 → 持久化。撤销/重做、预设切换、JSON 导入导出、重置均走同一条边界。

### 阶段 B · 四套模板

- 共享原语：`RichText`（轻量内联标记）、`Bullets`、`SectionHeader`、`DateRange`、`Tag`、`SafeLink`、`paperStyle`。
- 四套模板各自独立文件，不共享布局组件，避免「一套模板改坏四套」：
  - Executive：居中页眉、`|` 分隔联系方式、贯穿细线标题、右对齐日期。
  - Modern：3px 主题色竖线、时间轴圆点、双列卡片、浅灰微标签。
  - Swiss：独立全高侧栏（`#F8FAFC`）、32/68 网格、侧栏与正文各自按用户顺序渲染。
  - Editorial：衬线大标题、左 26% 日期列、项目外链 `↗`、极细分割线。
- 空数据统一返回 `null`，外层过滤后再渲染，避免空模块留下边框/空行。

### 阶段 C · 编辑器与画布

- 内容面板：基本信息 + 8 个可排序/可隐藏手风琴；每个条目支持增删改与拖拽；头像上传先压缩到 360px。
- 外观面板：4 模板卡片、8 组调配色 + 取色器、5 种字体配对、字号/行高/模块间距滑杆、三档紧凑度、纸张尺寸、分页线开关。
- 预览画布：50%–150% 缩放、适应宽度、A4/Letter 切换、ResizeObserver 估算页数、点击预览模块反向定位编辑区。
- 顶部栏：重命名、自动保存时间、范例切换、模板快切、撤销/重做/重置、JSON 导入导出、PDF 导出弹窗。

### 阶段 D · 打印严谨性

- `@page { size: A4; margin: 0 }` 由 `pageStyle` 按纸张动态注入；容器 `padding` 精确控制页边距，规避浏览器页眉页脚。
- `.resume-entry` / `.modern-card` / `.swiss-side-entry` / `li` 设置 `break-inside: avoid`；`.section-heading` 设置 `break-after: avoid`。
- 打印时强制 `transform: none`、`box-shadow: none`、`print-color-adjust: exact`；分页线、工具条、提示一律隐藏。
- 长 URL 与技能标签 `overflow-wrap: anywhere`；日期 `font-variant-numeric: tabular-nums`。

## 3. 验证记录

- `npx tsc -b --pretty false`：通过，0 错误。
- `npm run build`：通过；产物写入 `public/resume/`，JS 293 KB / gzip 92 KB，CSS 35 KB / gzip 8 KB。
- `node scripts/visual-check.mjs`：用系统 Edge 截图四套模板；无 JS 运行时错误（仅本地静态服务器缺 favicon 的 404）。
- `node scripts/print-check.mjs`：按 print 媒体生成 PDF 并用 pdfjs 提取文字；对象为**一页 A4**，能读到「陈亦然」「48 万 / 78%」等文本，证明是矢量文字而非图片。
- 默认主题经过实测收敛：9.2pt / 1.28 行高 / 7px 模块间距 / 紧凑页边距，默认范例完整落在一页；用户仍可一键切换「推荐排版 / 宽松呼吸」。
- 修复记录：
  1. `SectionState` 无 `id`，拖拽列表接入时改为 `{ id: key, ...section }` 映射。
  2. 手风琴 `open` 状态允许 `null`，否则点击预览定位后无法收起。
  3. fontsource 默认 CSS 同时打包 woff + woff2，产物 17 MB；改为自定义 `@font-face` 仅引 woff2，降到 6 MB。
  4. `normalizeResume` 对 `ResumeData` 的索引赋值需要显式 `unknown` 中转以满足 TS。

## 4. 集成到主站

- 根 `package.json`：新增 `build:resume` / `check:resume`，`build` 与 `check` 串联执行。
- `scripts/verify-site.mjs`：必需文件加入 `resume/index.html`。
- `src/data/projects.ts`：Lab 列表加入「简历工坊」入口。
- `src/data/site.ts`：主导航加入「简历 / Resume」，移动菜单序号顺延。
- `.gitignore`：忽略构建产物 `public/resume/`。
- README：补充在线入口与子应用说明。

## 5. 后续可选项（未做，避免范围膨胀）

- 云端账号同步 / 多简历管理（当前只做本机单简历 + JSON 备份）。
- 更多模板（如两栏 Dedication、作品集式 Portfolio）。
- 基于用户上传字体的子集化，进一步压缩中文字体体积。
