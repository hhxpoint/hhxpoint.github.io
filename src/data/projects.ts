import type { ImageMetadata } from 'astro'
import qiyeReader from '../assets/projects/qiye-reader.webp'
import gatherEditor from '../assets/projects/gather-editor.webp'
import gatherIcon from '../assets/projects/gather-icon.png'
import pixelsoundStudio from '../assets/projects/pixelsound-studio.webp'
import pixelsoundIcon from '../assets/projects/pixelsound-icon.svg'
import tokenpanelDashboard from '../assets/projects/tokenpanel-dashboard.webp'
import tokenpanelIcon from '../assets/projects/tokenpanel-icon.png'
import algoStudio from '../assets/projects/algo-studio.webp'
import termscopeOverview from '../assets/projects/termscope-overview.webp'

export type ProductSlug = 'qiye' | 'gather' | 'pixelsound' | 'tokenpanel' | 'termscope'
export type ProductTheme = ProductSlug

export type DownloadKind = 'binary' | 'source' | 'checksum' | 'web'

export interface DownloadItem {
  id: string
  platform: string
  label: string
  url: string
  kind: DownloadKind
  size?: string
  sha256?: string
  note?: string
  primary?: boolean
}

export interface ProductFact {
  label: string
  value: string
}

export interface Product {
  slug: ProductSlug
  order: string
  name: string
  latin: string
  mark: string
  theme: ProductTheme
  type: string
  version: string
  date: string
  status: string
  statusTone: 'live' | 'release' | 'progress'
  license: string | null
  tagline: string
  latinTagline: string
  summary: string
  description: string
  tags: string[]
  image: ImageMetadata
  imageAlt: string
  imagePosition?: string
  logo: ImageMetadata | null
  facts: ProductFact[]
  repo: string
  liveSite?: string
  productSite?: string
  releaseUrl?: string
  downloads: DownloadItem[]
}

const RELEASE_BASE = 'https://github.com/hhxpoint'

export const products: Product[] = [
  {
    slug: 'qiye',
    order: '01',
    name: '栖页',
    latin: 'QIYE',
    mark: '栖',
    theme: 'qiye',
    type: 'Browser app',
    version: '0.1.0',
    date: '2026.11',
    status: '在线预览',
    statusTone: 'live',
    license: 'MIT',
    tagline: '把文献阅读，留在自己的设备里。',
    latinTagline: 'A quieter place to read.',
    summary: '浏览器里运行的文献阅读工作台：本地翻译、原文回查、阅读笔记，以及保留图表的 PDF / Word / Markdown 导出。',
    description:
      '栖页不是一个把论文上传到云端的摘要工具。它把 PDF 解析、翻译、证据和笔记都留在浏览器里，让你能逐段回查原文，也能把整理结果带走。',
    tags: ['Local-first', 'React 19', 'ONNX', 'PDF'],
    image: qiyeReader,
    imageAlt: '栖页阅读工作台：原文、译文与笔记并排展示',
    imagePosition: 'center top',
    logo: null,
    facts: [
      { label: '回归检查', value: '54 项' },
      { label: '导出格式', value: 'PDF / Word / MD' },
      { label: '翻译', value: '本地 ONNX' },
      { label: '许可', value: 'MIT' }
    ],
    repo: `${RELEASE_BASE}/qiye-reader`,
    liveSite: 'https://qiye-library-q5ridqj4azi.qoder.website',
    downloads: [
      {
        id: 'qiye-source',
        platform: 'Source',
        label: '源码 ZIP',
        url: `${RELEASE_BASE}/qiye-reader/archive/refs/heads/main.zip`,
        kind: 'source',
        note: '项目源码；本地运行需要 Node.js 22.13+'
      }
    ]
  },
  {
    slug: 'gather',
    order: '02',
    name: 'Gather',
    latin: 'GATHER',
    mark: 'G',
    theme: 'gather',
    type: 'Desktop + CLI',
    version: '0.1.0',
    date: '2026.11.23',
    status: '已发布',
    statusTone: 'release',
    license: 'AGPL-3.0',
    tagline: '把散落的想法，收拢成一篇。',
    latinTagline: 'A local-first writing workspace.',
    summary: '本地优先的 Markdown 写作工作台。文件留在磁盘，保存前拒绝覆盖外部修改，未保存内容有崩溃恢复快照。',
    description:
      'Gather 不把文稿锁进云端数据库，也不让模型在后台悄悄改写正文。桌面端、CLI 和共享核心围绕同一条审阅边界展开，先把「不丢稿」做成可复查的工程基础。',
    tags: ['Electron', 'CodeMirror 6', 'CLI', 'AGPL'],
    image: gatherEditor,
    imageAlt: 'Gather 编辑器：Markdown 原文、代码块与保存状态',
    imagePosition: 'center top',
    logo: gatherIcon,
    facts: [
      { label: '平台', value: 'Windows / Linux' },
      { label: 'CLI', value: 'doctor / new / export' },
      { label: 'CI 测试', value: '126 项' },
      { label: '许可', value: 'AGPL-3.0' }
    ],
    repo: `${RELEASE_BASE}/gather`,
    productSite: 'https://hhxpoint.github.io/gather/',
    releaseUrl: `${RELEASE_BASE}/gather/releases/tag/v0.1.0`,
    downloads: [
      {
        id: 'gather-win-setup',
        platform: 'Windows',
        label: '安装版 · x64',
        url: `${RELEASE_BASE}/gather/releases/download/v0.1.0/Gather-Setup-0.1.0.exe`,
        kind: 'binary',
        size: '102.2 MiB',
        sha256: '0f1f3f7b6586dfb53137dc53cf87876e959a4235a0ea204f3ca6b7c4e0525ca6',
        note: 'NSIS · 未签名',
        primary: true
      },
      {
        id: 'gather-win-portable',
        platform: 'Windows',
        label: '便携版 · x64',
        url: `${RELEASE_BASE}/gather/releases/download/v0.1.0/Gather-Portable-0.1.0.exe`,
        kind: 'binary',
        size: '92.9 MiB',
        sha256: '5329527a6c4c1517f03b98839d247505a58620bd6fee965518338fa717e0450c',
        note: '单文件 · 未签名'
      },
      {
        id: 'gather-linux-appimage',
        platform: 'Linux',
        label: 'AppImage · x86_64',
        url: `${RELEASE_BASE}/gather/releases/download/v0.1.0/Gather-0.1.0-linux-x86_64.AppImage`,
        kind: 'binary',
        size: '118.7 MiB',
        sha256: '6b46b26277887afd601e53f3c5640e32f898cada964afa19f60caa0533f4756d',
        note: '需 chmod +x · 未签名'
      },
      {
        id: 'gather-linux-deb',
        platform: 'Linux',
        label: 'Debian / Ubuntu',
        url: `${RELEASE_BASE}/gather/releases/download/v0.1.0/Gather-0.1.0-linux-amd64.deb`,
        kind: 'binary',
        size: '92.5 MiB',
        sha256: 'ee5f8881da0c35e3c44c221656de0485cc9ff4488a4e64e9310e658400b7457b',
        note: 'amd64 · 未签名'
      },
      {
        id: 'gather-sha',
        platform: 'All',
        label: 'SHA256SUMS.txt',
        url: `${RELEASE_BASE}/gather/releases/download/v0.1.0/SHA256SUMS.txt`,
        kind: 'checksum',
        size: '377 B'
      }
    ]
  },
  {
    slug: 'pixelsound',
    order: '03',
    name: 'Pixelsound',
    latin: 'PIXELSOUND',
    mark: 'P',
    theme: 'pixelsound',
    type: 'Windows desktop',
    version: '0.1.0',
    date: '2026.11.29',
    status: '已发布',
    statusTone: 'release',
    license: 'MIT',
    tagline: '像素与声，一处精修。',
    latinTagline: 'Craft pixels. Shape sound.',
    summary: '非破坏式图像精修与多格式音频转换。预览是代理，导出回到原文件，队列负责把任务做完。',
    description:
      'Pixelsound 把图像编辑保存为一份配方：方向、裁剪、调色、水印和输出设置。原文件只读，导出时再从原始分辨率重算。音频同样留在本机，由 FFmpeg 完成波形、修剪与七种格式转换。',
    tags: ['Electron', 'Sharp', 'FFmpeg', 'Local-first'],
    image: pixelsoundStudio,
    imageAlt: 'Pixelsound 图像工作室：画布、调色与水印',
    imagePosition: 'center center',
    logo: pixelsoundIcon,
    facts: [
      { label: '平台', value: 'Windows x64' },
      { label: '图像', value: '5 种输出' },
      { label: '音频', value: '7 种输出' },
      { label: '许可', value: 'MIT' }
    ],
    repo: `${RELEASE_BASE}/pixelsound`,
    releaseUrl: `${RELEASE_BASE}/pixelsound/releases/tag/v0.1.0`,
    downloads: [
      {
        id: 'pixelsound-setup',
        platform: 'Windows',
        label: '安装版 · x64',
        url: `${RELEASE_BASE}/pixelsound/releases/download/v0.1.0/Pixelsound-0.1.0-Setup.exe`,
        kind: 'binary',
        size: '145.4 MiB',
        sha256: '91f003386a733de0ef872d8811de8fa06dd8edeae3ae44e593d52c5c416253fe',
        note: 'NSIS · 未签名',
        primary: true
      },
      {
        id: 'pixelsound-portable',
        platform: 'Windows',
        label: '便携版 · x64',
        url: `${RELEASE_BASE}/pixelsound/releases/download/v0.1.0/Pixelsound-0.1.0-Portable.exe`,
        kind: 'binary',
        size: '133.9 MiB',
        sha256: '214daddef54e6a1288564cebcbecde0adddb4ac3c610b65f7ee055b075fc9c15',
        note: '单文件 · 未签名'
      },
      {
        id: 'pixelsound-sha',
        platform: 'All',
        label: 'SHA256SUMS.txt',
        url: `${RELEASE_BASE}/pixelsound/releases/download/v0.1.0/SHA256SUMS.txt`,
        kind: 'checksum',
        size: '189 B'
      }
    ]
  },
  {
    slug: 'tokenpanel',
    order: '04',
    name: 'TokenPanel',
    latin: 'TOKENPANEL',
    mark: 'T',
    theme: 'tokenpanel',
    type: 'Windows desktop',
    version: '0.4.0',
    date: '2026.11.23',
    status: '已发布',
    statusTone: 'release',
    license: null,
    tagline: '这个月，你到底烧了多少 token？',
    latinTagline: 'Every token, on your own machine.',
    summary: '自动检索本机 AI 客户端，把散落在各处的 token 用量与成本汇总成一张可读的面板。',
    description:
      'Claude Code、Codex、OpenCode、dsh、Qoder、WorkBuddy……每家的用量都躺在自己的目录里。TokenPanel 在本机完成发现、解析、去重与计价，不上传会话内容。',
    tags: ['Python', 'Local-only', 'Usage', 'Windows'],
    image: tokenpanelDashboard,
    imageAlt: 'TokenPanel 仪表盘：token 总量、成本与趋势图',
    imagePosition: 'center top',
    logo: tokenpanelIcon,
    facts: [
      { label: '客户端', value: '11 类自动发现' },
      { label: '自检', value: '75 项' },
      { label: '网络上报', value: '0' },
      { label: '平台', value: 'Windows x64' }
    ],
    repo: `${RELEASE_BASE}/tokenpanel`,
    productSite: 'https://hhxpoint.github.io/tokenpanel/',
    releaseUrl: `${RELEASE_BASE}/tokenpanel/releases/tag/v0.4.0`,
    downloads: [
      {
        id: 'tokenpanel-exe',
        platform: 'Windows',
        label: 'TokenPanel.exe',
        url: `${RELEASE_BASE}/tokenpanel/releases/download/v0.4.0/TokenPanel.exe`,
        kind: 'binary',
        size: '10.7 MiB',
        sha256: '58a40045fc6af6617bc5728834f20e9c2d23aafca9659a217c02eeef4607778d',
        note: '单文件 · 不写注册表 · 未签名',
        primary: true
      },
      {
        id: 'tokenpanel-verify',
        platform: 'Windows',
        label: 'verify.bat',
        url: `${RELEASE_BASE}/tokenpanel/releases/download/v0.4.0/verify.bat`,
        kind: 'checksum',
        size: '1.7 KiB',
        note: '与 exe 放在同一目录，双击校验'
      },
      {
        id: 'tokenpanel-sha',
        platform: 'All',
        label: 'SHA256SUMS.txt',
        url: `${RELEASE_BASE}/tokenpanel/releases/download/v0.4.0/SHA256SUMS.txt`,
        kind: 'checksum',
        size: '82 B'
      }
    ]
  },
  {
    slug: 'termscope',
    order: '05',
    name: 'TermScope',
    latin: 'TERMSCOPE',
    mark: 'T',
    theme: 'termscope',
    type: 'Desktop + CLI',
    version: '0.5.0',
    date: '2026.12.28',
    status: '已发布',
    statusTone: 'release',
    license: 'MIT',
    tagline: '多终端并发与系统负载，收进同一座暖铜驾驶舱。',
    latinTagline: 'Consoles in concert, on your own machine.',
    summary: '基于 Rust 与 ConPTY 的多终端资源协同管理系统：单后端多窗口、1/2/4 独立分屏、协同工作区、广播与外部终端双向镜像、资源洞察与持续阈值告警。',
    description:
      '跑 Agent、构建矩阵和本地服务时，窗口常常比思路先乱。TermScope 把进程治理、资源洞察和 1/2/4 路伪控制台放进同一套 Rust 后端：多个窗口共享同一组会话，外部终端也能接进来对照；所有数据留在本机。',
    tags: ['Rust', 'ConPTY', 'Tauri 2', 'React'],
    image: termscopeOverview,
    imageAlt: 'TermScope 暖铜总览驾驶舱：CPU、内存、双 GPU 与负载压力态势带',
    imagePosition: 'center top',
    logo: null,
    facts: [
      { label: '运行拓扑', value: '单后端 · 多窗口' },
      { label: '分屏编排', value: '1–8 路工作区' },
      { label: '单元测试', value: '55 项' },
      { label: '许可', value: 'MIT' }
    ],
    repo: `${RELEASE_BASE}/termscope`,
    releaseUrl: `${RELEASE_BASE}/termscope/releases/tag/v0.5.0`,
    downloads: [
      // TERM_SCOPE_DOWNLOADS_START
      {
        id: 'termscope-win-exe',
        platform: 'Windows',
        label: 'TermScope-windows-x64.exe',
        url: `${RELEASE_BASE}/termscope/releases/download/v0.5.0/TermScope-windows-x64.exe`,
        kind: 'binary',
        size: '11.8 MiB',
        sha256: '1046cdea6b86b5629e79a9d0535dd782bf1db0c297f6db0ce317396300d2ccf0',
        note: '桌面主程序 · 单文件免安装 · 未签名 · 需 WebView2',
        primary: true
      },
      {
        id: 'termscope-cli-exe',
        platform: 'Windows',
        label: 'termscope-cli-windows-x64.exe',
        url: `${RELEASE_BASE}/termscope/releases/download/v0.5.0/termscope-cli-windows-x64.exe`,
        kind: 'binary',
        size: '4.62 MiB',
        sha256: 'ef821c358eb020c826fd72b9b0be6dc5a0a5f8ca5e838003b61dd8d52e25465e',
        note: '命令行与 --console-bridge 桥接配套程序'
      },
      {
        id: 'termscope-sha',
        platform: 'All',
        label: 'SHA256SUMS.txt',
        url: `${RELEASE_BASE}/termscope/releases/download/v0.5.0/SHA256SUMS.txt`,
        kind: 'checksum',
        size: '190 B',
        note: '官方 SHA-256 校验清单'
      }
      // TERM_SCOPE_DOWNLOADS_END
    ]
  }
]

export interface LabProject {
  name: string
  latin: string
  description: string
  status: string
  href: string
  image?: ImageMetadata
}

export const labProjects: LabProject[] = [
  {
    name: '潮汐 · Tide',
    latin: 'TIDE',
    description: '把 Orca 1.4.324 的完整工作区和 openSkydive 的 Dive 验收面板装进同一个 Windows 应用，桌面只留一个 Tide。',
    status: 'v0.3.0 本地预览',
    href: '/work/tide/'
  },
  {
    name: '简历工坊',
    latin: 'RESUME BUILDER',
    description: '在线简历编辑器：四套精品模板、实时纸张预览与可选中文字的矢量 PDF 导出。',
    status: '在线工具',
    href: '/resume/'
  },
  {
    name: 'Algo Studio',
    latin: 'ALGO STUDIO',
    description: '本地优先的算法刷题客户端：题面直连、本地编译、Monaco 编辑与题解同步。',
    status: 'M1 进行中',
    href: `${RELEASE_BASE}/algo-studio`,
    image: algoStudio
  },
  {
    name: '小火苗 · Answer',
    latin: 'ANSWER',
    description: '和重要的人一起养一只小火苗：关系空间、悄悄话、相册、纪念日与语音信箱。',
    status: '微信小程序',
    href: `${RELEASE_BASE}/answer`
  },
  {
    name: 'AI Paper Radar',
    latin: 'PAPER RADAR',
    description: '每天自动精选 AI 论文并中文精读：观点、争议、局限与可追溯来源。',
    status: '持续运行',
    href: `${RELEASE_BASE}/ai-paper-radar`
  },
  {
    name: 'Pointcode',
    latin: 'POINTCODE',
    description: '多模型 AI 编程助手 CLI，支持自定义 Provider、Token 计划、插件与主题。',
    status: 'CLI',
    href: `${RELEASE_BASE}/pointcode`
  },
  {
    name: 'Research Skills',
    latin: 'RESEARCH',
    description: '面向自主科研的 DeepSeek Harness 技能栈，包含研究流程、写作与实验文档。',
    status: 'v0.3.0',
    href: `${RELEASE_BASE}/research`
  }
]

export const getProduct = (slug: ProductSlug): Product => {
  const product = products.find((item) => item.slug === slug)
  if (!product) throw new Error(`Unknown product: ${slug}`)
  return product
}

export const getDownload = (product: Product, id: string): DownloadItem => {
  const download = product.downloads.find((item) => item.id === id)
  if (!download) throw new Error(`Unknown download: ${product.slug}/${id}`)
  return download
}
