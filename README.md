<div align="center">
  <img src="docs/readme/hero.webp" alt="hhxpoint.github.io 页脚的铜版拼贴版画：橄榄枝、多立克柱头、浑天仪与圆规、代码审阅差异单与可审可验印章" width="100%" />
</div>

# hhxpoint.github.io

**黄瀚轩（hhxpoint）的个人站**：博客、个人经历，以及栖页、Gather、Pixelsound、TokenPanel 的产品官网与下载入口。

<div align="center">

[![线上](https://img.shields.io/badge/线上-hhxpoint.github.io-151512?style=flat-square&labelColor=f1eadb)](https://hhxpoint.github.io/)
[![写作](https://img.shields.io/badge/写作-Writing-df4726?style=flat-square&labelColor=f1eadb)](https://hhxpoint.github.io/writing/)
[![作品](https://img.shields.io/badge/作品-Work-151512?style=flat-square&labelColor=f1eadb)](https://hhxpoint.github.io/work/)
[![下载](https://img.shields.io/badge/下载-Downloads-151512?style=flat-square&labelColor=f1eadb)](https://hhxpoint.github.io/downloads/)
[![RSS](https://img.shields.io/badge/RSS-订阅-151512?style=flat-square&labelColor=f1eadb)](https://hhxpoint.github.io/rss.xml)

![Astro](https://img.shields.io/badge/Astro-5-151512?style=flat-square&labelColor=f1eadb)
![GitHub Pages](https://img.shields.io/badge/GitHub%20Pages-静态部署-151512?style=flat-square&labelColor=f1eadb)
![No trackers](https://img.shields.io/badge/无追踪器-无第三方脚本-151512?style=flat-square&labelColor=f1eadb)
[![Deploy](https://github.com/hhxpoint/hhxpoint.github.io/actions/workflows/deploy.yml/badge.svg)](https://github.com/hhxpoint/hhxpoint.github.io/actions/workflows/deploy.yml)

</div>

![首页](docs/screenshots/home.png)

## 这里有什么

- **写作** — 工程判断、产品边界、学习笔记。每篇文章有一张由代码生成的手绘封面，支持标签与分类归档、站内搜索、上一篇/下一篇与目录高亮。旧站文章被重新排版保留，旧链接有静态重定向。
- **经历** — 公开可验证的项目、技术栈与工作方式，不虚构学校或职位。
- **产品官网** — 每个主要项目有独立视觉和完整内容：能力、真实截图、平台限制、下载、校验值。
- **下载中心** — Windows 安装版/便携版、Linux 包、源码与 SHA-256 的统一入口。
- **在线工具** — 简历工坊（`/resume/`）：结构化编辑、实时纸张预览与矢量 PDF 导出，数据只存本机。
- **没有追踪器** — 静态站，自托管字体，不使用第三方脚本或运行时后端。

| 栖页 / QIYE | Gather |
| --- | --- |
| ![栖页官网](docs/screenshots/qiye.png) | ![Gather 官网](docs/screenshots/gather.png) |

| Pixelsound | 写作 |
| --- | --- |
| ![Pixelsound 官网](docs/screenshots/pixelsound.png) | ![写作索引](docs/screenshots/writing.png) |

| 关于 | 下载 |
| --- | --- |
| ![关于页](docs/screenshots/about.png) | ![下载中心](docs/screenshots/downloads.png) |

## 视觉

暖纸色、墨色和一点朱红，像一本被认真编排过的工作册。

- 中文标题使用毛笔楷书（Ma Shan Zheng），配合 SVG 位移滤镜做出墨线抖动；
- 页面分隔线、卡片边框是带抖动的手绘线，不是 1px 直线；
- 文章封面按分类换母题：学习笔记是植物枝叶、构建是等轴测方块、产品是星图轨道、站点是浏览器窗口、算法笔记是生命之树；
- 页脚是一整幅铜版蚀刻风拼贴图版：橄榄枝、多立克柱头、浑天仪与圆规、代码 diff 审阅便签、打孔纸带与「可审可验」朱红印章，手机端单独构图。

**所有插图都由代码生成**（`src/lib/cover.ts`、`src/lib/collage.ts`），仓库里没有位图素材，也不依赖任何图片生成服务。

作品页 `TABULA I` 仪器手稿、关于页 `SCHEDA AUCTORIS` 档案卡与生命之树、简历活字工坊的设计细节、踩坑复盘与上线验收记录见 [2026-12-23 博物学手稿改版与上线记录](docs/development/2026-12-23-editorial-redesign-and-launch.md)；同款设计方法已沉淀为 Skill `ink-editorial-design`（位于 `.qoder/skills/ink-editorial-design/`）。

## 技术栈

- **Astro 5** — 静态输出、内容集合、图片优化
- **Markdown + KaTeX** — 旧站公式与长文重新排版
- **Shiki** — 构建时代码高亮
- **自托管字体** — Manrope / Instrument Serif / JetBrains Mono / Ma Shan Zheng
- **手绘引擎** — 纯 SVG：抖动笔触、排线、半调网点、纸面颗粒、逐笔绘出动画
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
  pages/writing/   写作索引、文章、标签与分类归档、搜索索引
  content/writing/ 博客 Markdown 内容
  lib/             手绘封面引擎、页脚拼贴版画、工具函数
  assets/projects/ 真实产品截图
  styles/          全局与页面样式
  components/      导航、卡片、封面、下载、SEO 等
  data/            项目、下载、个人资料
scripts/           品牌图、文章 OG 图、旧链接、链接检查、截图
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

文章会自动进入写作索引、RSS、站点地图与上一篇/下一篇。封面由标题哈希自动生成，无需准备图片；`legacy: true` 会显示旧站说明。

### 更新项目下载

编辑 `src/data/projects.ts`：版本、平台、大小、SHA-256 与 GitHub Release 资产地址都在这里。页面会同步更新，下载中心与产品页共用同一份数据。

### 品牌、分享图与截图

```bash
npm run brand     # 从脚本生成 favicon 与五张 OG 图
npm run og        # 为每篇文章生成专属分享图（标题、分类、日期）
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

<sub>146 files by type · snapshot 2026-12-14</sub>
<!-- project-chart:end -->

## 许可与版权

站点源码以 [MIT License](LICENSE) 开放。**个人经历、文章、个人资料、项目截图与视觉素材除外**：除另有说明，这些内容版权归黄瀚轩所有，未经许可不要重新发布或用于商业用途。项目软件本身的许可以各自仓库和发布页为准。

[黄瀚轩 / hhxpoint](https://github.com/hhxpoint) · 2026
<!-- deploy ping: 2026-12-07T14:13:32.688Z -->
