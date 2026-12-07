# 简历工坊 · Resume Builder

挂在个人站 `/resume/` 路径下的在线简历编辑器：**左侧结构化编辑、右侧真实纸张实时预览、浏览器原生矢量 PDF 导出**。所有数据只存本机 `localStorage`，不上传、无后端、无追踪器。

线上：`https://hhxpoint.github.io/resume/`（自定义域 `hhxpoint.io/resume/`）

## 快速开始

```bash
# 只开发这个子应用（http://localhost:5173/resume/）
cd resume
npm ci
npm run dev

# 类型检查 / 构建
npm run check
npm run build      # 产物写入仓库 public/resume/，由 Astro 一起发布

# 从仓库根目录构建整站（CI 使用）
npm run build      # 先构建 resume，再 astro build
npm run check      # astro check + resume tsc
npm run verify     # 校验 /resume/ 产物与站内链接
```

Node.js 22 推荐（最低 20.19）。视觉自检：`cd resume && node scripts/visual-check.mjs`（需要本机 Edge/Chrome）。

## 架构

```text
resume/
  src/
    types/resume.ts              完整数据模型、模板/字体/颜色常量
    data/presets.ts              4 套高质量中英文范例 + JSON 归一化
    store/useResumeStore.ts      Zustand persist + 撤销/重做 + 导入导出
    lib/utils.ts                 URL 安全校验、uid、纸张像素常量
    components/
      editor/                    手风琴表单、富文本、拖拽列表、外观面板
      templates/                 4 套模板 + 共享排版原语 + 模板调度
      preview/                   缩放/分页线/点击联动的纸张画布
    styles/
      app.css                    工作台 UI（浅色主题）
      resume.css                 纸张排版 + @media print 分页规则
      fonts.css                  仅 woff2 的自托管字体
  scripts/visual-check.mjs       本地截图自检（不参与构建）
  docs/DEVELOPMENT.md            分阶段开发记录
```

### 关键决策

1. **PDF 必须是矢量文本**：使用 `react-to-print` 克隆纸张节点到打印 iframe，配合 `@page { size: A4; margin: 0 }` 与 `@media print`。**没有**使用 `html2canvas + jsPDF`，因此文字可选中、可搜索、可被 ATS 解析。打印对话框需勾选「背景图形」以保留浅色分区。
2. **防截断**：每个经历条目 `break-inside: avoid`；模块标题 `break-after: avoid`；页边距由纸张容器 `padding` 控制，不依赖浏览器默认页边距。
3. **真实纸张比例**：A4 = 210 × 297 mm，Letter = 216 × 279 mm（96dpi 像素近似）；画布用 CSS `transform: scale()` 缩放，打印时强制 `transform: none`。
4. **本地优先**：Zustand `persist` 实时写入 `hhxpoint-resume-v1`，刷新不丢；JSON 导入/导出作为可移植备份；历史栈最多 50 步。
5. **字体**：Inter / Noto Sans SC / Noto Serif SC / Source Serif 4 / JetBrains Mono 全部自托管，只打包 woff2；打印不依赖外网。中文子集约 4.3 MB，是产物体积的主要来源。
6. **内联格式**：`**加粗**`、`_斜体_`、`[文字](链接)` 以纯文本存储，编辑器工具栏包裹选区，渲染器安全过滤协议（`http/https/mailto/tel`）。

## 四套模板

| ID | 名称 | 排版特征 | 适用 |
| --- | --- | --- | --- |
| `executive` | 精英经典 | 居中姓名、贯穿细线标题、日期右对齐、无装饰 | 金融 / 咨询 / 学术 |
| `modern` | 现代科技 | 主题色竖线、时间轴、微圆角标签、双列卡片 | 研发 / 产品 / AI |
| `swiss` | 瑞士网格 | 32% 冷灰侧栏 + 68% 主栏、基线对齐 | 设计 / 品牌 / 全栈 |
| `editorial` | 极简美学 | 大号衬线标题、杂志式不对称留白、细分割线 | 创意 / 架构 / 独立开发 |

## 数据与安全

- 简历 JSON 版本固定为 `version: 1`；导入时 `normalizeResume()` 补齐缺失字段，旧备份不会导致白屏。
- 头像压缩到 360px JPEG 后再存 localStorage，避免超大 data URL 挤爆配额。
- 所有外链经过白名单协议校验，`target="_blank" rel="noopener noreferrer"`。
- 模块可单独隐藏；空模块不渲染，不留下空行或分割线。

## 已知边界

- 数据只在当前浏览器；换设备请用 JSON 备份迁移，不做云同步。
- 浏览器原生打印的每个 PDF 由用户确认保存位置；文件名取 `姓名-求职意向-简历.pdf`。
- 若内容超过一页，分页辅助线给出提示；导出前建议用「压缩到一页」或删减低价值条目。
## 上线踩坑与复用

本子应用从零到 GitHub Pages 上线过程中的全部故障、根因与修复，已沉淀为可复用 skill：`skills/astro-vite-pages-subapp/`（含 `SKILL.md`、`references/pitfalls.md` 排坑表、`scripts/` 同步与预览模板）。本地安装可用 WorkBuddy 的 skill-creator 初始化脚本将该目录装入 `~/.workbuddy/skills/`。
