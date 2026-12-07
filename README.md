# hhxpoint.github.io

**黄瀚轩（hhxpoint）的个人站**：博客、个人经历，以及栖页、Gather、Pixelsound、TokenPanel 的产品官网与下载入口。

- 线上地址：https://hhxpoint.github.io/
- 栖页：https://hhxpoint.github.io/work/qiye/
- Gather：https://hhxpoint.github.io/work/gather/
- Pixelsound：https://hhxpoint.github.io/work/pixelsound/
- TokenPanel：https://hhxpoint.github.io/work/tokenpanel/
- RSS：https://hhxpoint.github.io/rss.xml
- 简历工坊：https://hhxpoint.github.io/resume/
- 简历工坊：https://hhxpoint.github.io/resume/

![首页](docs/screenshots/home.png)

## 这里有什么

- **写作** — 工程判断、产品边界、学习笔记。旧站文章被重新排版保留，旧链接有静态重定向。
- **经历** — 公开可验证的项目、技术栈与工作方式，不虚构学校或职位。
- **产品官网** — 每个主要项目有独立视觉和完整内容：能力、真实截图、平台限制、下载、校验值。
- **下载中心** — Windows 安装版/便携版、Linux 包、源码与 SHA-256 的统一入口。
- **没有追踪器** — 静态站，自托管字体，不使用第三方脚本或运行时后端。
- **在线工具** — 简历工坊（`/resume/`）：结构化编辑、实时纸张预览与矢量 PDF 导出，数据只存本机。
- **在线工具** — 简历工坊（`/resume/`）：结构化编辑、实时纸张预览与矢量 PDF 导出，数据只存本机。

| 栖页 / QIYE | Gather |
| --- | --- |
| ![栖页官网](docs/screenshots/qiye.png) | ![Gather 官网](docs/screenshots/gather.png) |

| Pixelsound | 写作 |
| --- | --- |
| ![Pixelsound 官网](docs/screenshots/pixelsound.png) | ![写作索引](docs/screenshots/writing.png) |

| 关于 | 下载 |
| --- | --- |
| ![关于页](docs/screenshots/about.png) | ![下载中心](docs/screenshots/downloads.png) |

## 技术栈

- **Astro 5** — 静态输出、内容集合、图片优化
- **Markdown + KaTeX** — 旧站公式与长文重新排版
- **Shiki** — 构建时代码高亮
- **自托管字体** — Manrope / Instrument Serif / JetBrains Mono
- **GitHub Actions → GitHub Pages** — 构建、链接检查与部署
- **手写 CSS** — 无 UI 框架运行时；`prefers-reduced-motion` 与打印样式

## 本地开发

推荐 Node.js 22（最低 20.19）。

```bash
npm ci
npm run dev       # http://localhost:4321
npm run check     # Astro / TypeScript 检查
npm run build     # 生成旧链接重定向并构建静态站
npm run verify    # 检查内部链接与必需文件
npm run capture   # 需要本机 Chrome/Edge，输出 docs/screenshots
```

`npm run build` 会把 11 个旧站链接的重定向写入 `public/`，随后输出到 `dist/`。

### 目录

```text
src/
  pages/           首页、作品、写作、关于、下载、404
  pages/work/      四个项目的产品官网
  content/writing/ 博客 Markdown 内容
  assets/projects/ 真实产品截图
  styles/          全局与页面样式
  components/      导航、卡片、下载、SEO 等
  data/            项目、下载、个人资料
scripts/           品牌图、OG、旧链接、链接检查、截图
public/            favicon、OG、robots、manifest
.github/workflows/ Pages 构建与部署
```

## 内容维护

### 新增文章

在 `src/content/writing/` 新建 Markdown，frontmatter 示例：

```yaml
---
title: "标题"
description: "摘要"
date: 2026-11-29
category: "构建"
tags: ["本地优先"]
featured: false
legacy: false
draft: false
---
```

文章会自动进入写作索引、RSS、站点地图与上一篇/下一篇。`legacy: true` 会显示旧站说明。

### 更新项目下载

编辑 `src/data/projects.ts`：版本、平台、大小、SHA-256 与 GitHub Release 资产地址都在这里。页面会同步更新，下载中心与产品页共用同一份数据。

### 品牌与截图

```bash
npm run brand     # 从脚本生成 favicon 与五张 OG 图
npm run capture   # 构建后启动本地静态服务器并截图（需要 Chrome/Edge）
```

## 部署

仓库使用 GitHub Actions 部署到 GitHub Pages，Pages 的 Source 为 **GitHub Actions**（不是 legacy Jekyll）。每次推送到 `main`：

1. Node 22 + `npm ci`
2. `npm run check`
3. `npm run build`
4. `npm run verify`
5. 上传 `dist/` 并发布

旧站（Hexo + Butterfly）保存在 Git 标签 `legacy-hexo-2026-03`。旧文章路径与新文章 URL 的映射由 `scripts/make-redirects.mjs` 生成。

<!-- project-chart:start -->

## Project Composition

<a href="assets/project-composition.svg"><img src="assets/project-composition.svg" alt="File type composition of hhxpoint/hhxpoint.github.io" width="100%"></a>

<sub>142 files by type · snapshot 2026-12-07</sub>
<!-- project-chart:end -->

## 许可与版权

站点源码以 [MIT License](LICENSE) 开放。**个人经历、文章、个人资料、项目截图与视觉素材除外**：除另有说明，这些内容版权归黄瀚轩所有，未经许可不要重新发布或用于商业用途。项目软件本身的许可以各自仓库和发布页为准。

[黄瀚轩 / hhxpoint](https://github.com/hhxpoint) · 2026
<!-- deploy ping: 2026-12-07T14:13:32.688Z -->
