export const site = {
  name: '黄瀚轩',
  latin: 'Huang Hanxuan',
  handle: 'hhxpoint',
  role: '计算机专业学生 / 独立开发者',
  title: '黄瀚轩 · hhxpoint — 作品与写作',
  description:
    '黄瀚轩（hhxpoint）的个人站。做本地优先的工具、可审阅的 AI，以及能被验证的产品。栖页、Gather、Pixelsound、TokenPanel、TermScope 的作者。',
  url: 'https://hhxpoint.github.io',
  github: 'https://github.com/hhxpoint',
  siteRepo: 'https://github.com/hhxpoint/hhxpoint.github.io',
  rss: '/rss.xml',
  since: 2021
} as const

export const nav = [
  { label: '作品', en: 'Work', href: '/work/' },
  { label: '具身', en: 'Motus', href: '/embodied/' },
  { label: '游戏', en: 'Ludus', href: '/games/' },
  { label: '简历', en: 'Resume', href: '/resume/' },
  { label: '写作', en: 'Writing', href: '/writing/' },
  { label: '模型', en: 'Modela', href: '/models/' },
  { label: '赛事', en: 'Radar', href: '/competitions/' },
  { label: '论文历', en: 'Codex', href: '/papers/' },
  { label: '文献库', en: 'Bibliotheca', href: '/library/' },
  { label: '算法', en: 'Algo', href: '/algo/' },
  { label: '关于', en: 'About', href: '/about/' }
] as const

export const socialLinks = [
  { label: 'GitHub', href: 'https://github.com/hhxpoint', meta: '@hhxpoint' },
  { label: 'RSS', href: '/rss.xml', meta: '订阅写作' },
  { label: '站点源码', href: 'https://github.com/hhxpoint/hhxpoint.github.io', meta: 'Astro' }
] as const

export const principles = [
  {
    index: '01',
    title: '本地优先',
    latin: 'Local-first',
    body: '文件留在磁盘，数据留在浏览器。网络只做它必须做的事，失败时也不带走你的原文。'
  },
  {
    index: '02',
    title: 'AI 可审阅',
    latin: 'Reviewable AI',
    body: '模型可以提出修改，但写入之前要让你看见差异。接受、拒绝或整次退回，由你决定。'
  },
  {
    index: '03',
    title: '完成度可复查',
    latin: 'Verified delivery',
    body: '测试、边界、真实回读和已知失败，与产品放在一起。不用演示替代证据。'
  }
] as const

export const experience = [
  {
    year: '2021',
    title: '把第一行代码放到 GitHub',
    body: '从 C++、Java 课程练习和小游戏开始，留下了一批早期的工程实验。'
  },
  {
    year: '2024',
    title: '系统整理机器学习笔记',
    body: '写下模式识别、概率模型与经典算法的长文；开始用写作检验自己是否真的理解。'
  },
  {
    year: '2026',
    title: '四件产品，一条底线',
    body: '栖页、Gather、TokenPanel 与 Pixelsound 相继公开或发布。它们都围绕本地优先、可审阅的 AI 与文件安全展开。'
  },
  {
    year: 'NOW',
    title: '继续建造，也继续验证',
    body: '维护已有产品，开发 Algo Studio；研究 LLM Agent、RSI 与评测，把失败和边界写回仓库。'
  }
] as const

export const skillGroups = [
  {
    label: '产品与界面',
    items: ['TypeScript', 'React', 'Electron', 'Astro', 'Vite', 'CSS']
  },
  {
    label: '媒体与文档',
    items: ['Sharp', 'FFmpeg', 'PDF.js', 'CodeMirror 6', 'ONNX Runtime Web']
  },
  {
    label: '模型与实验',
    items: ['Python', 'PyTorch', 'Transformers', 'Kaggle', '可复现评估']
  },
  {
    label: '服务与基础',
    items: ['Node.js', 'Java / Spring', 'SQLite', 'C / C++', 'GitHub Actions']
  }
] as const
