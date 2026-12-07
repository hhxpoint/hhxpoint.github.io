import { DEFAULT_THEME, type ResumeData, type SectionKey, type TemplateId } from '../types/resume'
import { uid } from '../lib/utils'

const allSections: SectionKey[] = [
  'summary', 'experience', 'projects', 'education', 'skills', 'awards', 'languages', 'custom'
]

function base(title: string, template: TemplateId, accent: string): ResumeData {
  return {
    version: 1,
    id: uid('resume'),
    title,
    personal: {
      name: '', headline: '', avatar: '', avatarShape: 'circle', showAvatar: false,
      phone: '', email: '', location: '',
      links: []
    },
    summary: { text: '', tagline: '' },
    experience: [], projects: [], education: [],
    skills: { mode: 'badge', groups: [] },
    awards: [], languages: [], customSections: [],
    sections: allSections.map((key) => ({ key, visible: true })),
    theme: { ...DEFAULT_THEME, template, accent },
    updatedAt: Date.now()
  }
}

const BEATS = [
  '主导 **设计系统** 从 0 到 1 建设，沉淀 120+ 组件与 4 套主题，跨 9 条业务线复用率 **78%**。',
  '通过重构渲染链路与虚拟列表，将核心列表首屏耗时从 2.4s 降至 **1.1s（-54%）**。',
  '推动 TypeScript 迁移与 CI 类型门禁，线上类型相关缺陷下降 **63%**，发布频率提升 2.1 倍。'
]

function frontend(): ResumeData {
  const r = base('高级前端工程师 · 中文范例', 'modern', '#1E3A5F')
  r.personal = {
    name: '陈亦然', headline: '高级前端工程师 · Senior Frontend Engineer',
    avatar: '', avatarShape: 'circle', showAvatar: false,
    phone: '+86 138 0013 8000', email: 'yiran.chen@example.com', location: '上海 · 中国',
    links: [
      { id: uid(), label: 'github.com/yiran-chen', url: 'https://github.com/yiran-chen' },
      { id: uid(), label: 'yiran.design', url: 'https://yiran.design' }
    ]
  }
  r.summary = {
    tagline: '把复杂系统做成安静的体验。',
    text: '7 年前端工程经验，专注大型 B 端平台与设计系统建设。擅长在性能、可维护性与设计表达之间取得平衡；主导过百万行代码库的架构演进，习惯用**可量化结果**描述工程价值。'
  }
  r.experience = [
    {
      id: uid(), company: '星野科技', role: '高级前端工程师 / 前端负责人', location: '上海',
      start: '2022.04', end: '', current: true, kind: '全职',
      bullets: [
        '负责数据平台前端架构，带领 6 人小组交付 3 个核心产品，月活从 **12 万增长至 48 万**。',
        ...BEATS,
        '建立性能预算与监控看板，LCP P75 连续 8 个月稳定在 **1.5s** 以内。'
      ]
    },
    {
      id: uid(), company: '云枢网络', role: '前端工程师', location: '杭州',
      start: '2019.07', end: '2022.03', current: false, kind: '全职',
      bullets: [
        '独立负责可视化搭建引擎的编辑器内核，支持 **200+** 组件Schema 与拖拽编排。',
        '将构建时间由 4min 压缩至 **52s**（Webpack 缓存 + 增量编译），每日节省约 6 人时。',
        '推动无障碍改造，核心流程通过 WCAG 2.1 AA 审核。'
      ]
    }
  ]
  r.projects = [
    {
      id: uid(), name: 'Aurora Design System', role: '发起人 / 核心维护者',
      start: '2023.01', end: '至今', url: 'https://github.com/yiran-chen/aurora',
      stack: ['React', 'TypeScript', 'Radix UI', 'Storybook', 'Figma Tokens'],
      bullets: [
        '统一 **9 条业务线** 的视觉语言，组件复用率 78%，新页面平均交付周期缩短 **35%**。',
        '设计令牌与 Figma 双向同步，设计走查问题下降 **71%**。'
      ]
    },
    {
      id: uid(), name: 'Canvas 实时协作白板', role: '前端负责人',
      start: '2024.03', end: '2024.11', url: '',
      stack: ['React', 'CRDT', 'Canvas', 'WebSocket'],
      bullets: [
        '基于 CRDT 实现多人并发编辑，冲突率降至 **0.02%**，支撑 **500 人** 同时在线。',
        '增量渲染与离屏缓存将帧率稳定在 **60fps**。'
      ]
    }
  ]
  r.education = [
    {
      id: uid(), school: '同济大学', major: '软件工程', degree: '本科',
      start: '2015.09', end: '2019.06', gpa: 'GPA 3.7 / 4.0',
      honors: ['校级优秀毕业生', 'ACM-ICPC 亚洲区域赛银奖'],
      courses: ['数据结构', '操作系统', '人机交互', '编译原理']
    }
  ]
  r.skills = {
    mode: 'badge',
    groups: [
      { id: uid(), title: '核心技术栈', items: ['React', 'TypeScript', 'Node.js', 'Next.js', 'Vite'] },
      { id: uid(), title: '工程化与性能', items: ['Monorepo', 'Webpack', 'Rollup', 'CI/CD', 'Web Vitals'] },
      { id: uid(), title: '设计与协作', items: ['Figma', 'Design Tokens', 'Storybook', '技术写作'] }
    ]
  }
  r.awards = [
    { id: uid(), title: '公司年度技术突破奖', issuer: '星野科技', date: '2024.12', note: '设计系统项目' },
    { id: uid(), title: '前端架构师认证', issuer: 'OpenJS Foundation', date: '2023.08', note: '' }
  ]
  r.languages = [
    { id: uid(), name: '中文', level: '母语' },
    { id: uid(), name: '英语', level: '流利 · CET-6 620' }
  ]
  r.customSections = [
    {
      id: uid(), title: '开源与技术写作',
      entries: [
        {
          id: uid(), title: 'aurora-ui', subtitle: '2.4k Stars · MIT 许可', date: '2023 — 至今',
          url: 'https://github.com/yiran-chen/aurora',
          bullets: ['维护者之一，累计合并 **86** 个社区 PR。']
        }
      ]
    }
  ]
  return r
}

function product(): ResumeData {
  const r = base('产品经理 · 双语范例', 'swiss', '#4F6B5A')
  r.personal = {
    name: '林知遥', headline: '高级产品经理 · Senior Product Manager',
    avatar: '', avatarShape: 'rounded', showAvatar: false,
    phone: '+86 139 0027 6100', email: 'zhiyao.lin@example.com', location: '北京 · 中国',
    links: [
      { id: uid(), label: 'LinkedIn', url: 'https://www.linkedin.com/in/zhiyao-lin' },
      { id: uid(), label: '产品案例集', url: 'https://zhiyao.pm' }
    ]
  }
  r.summary = {
    tagline: '从用户问题出发，用数据与判断做减法。',
    text: '8 年 B 端与增长产品经验，覆盖从 0 到 1 验证与规模化增长全周期。主导 3 款产品从概念到百万级用户，擅长把模糊需求拆成**可验证的假设**与执行路径。'
  }
  r.experience = [
    {
      id: uid(), company: '澜序科技', role: '高级产品经理', location: '北京',
      start: '2021.06', end: '', current: true, kind: '全职',
      bullets: [
        '负责企业协同产品线，注册企业数从 **1.2 万增长至 8.6 万**，付费转化率提升 **4.2pp**。',
        '重构 onboarding 流程，7 日激活率由 31% 提升至 **58%**。',
        '建立实验平台与指标字典，每月支撑 **40+** A/B 实验，决策周期缩短 60%。'
      ]
    },
    {
      id: uid(), company: '知行科技', role: '产品经理', location: '深圳',
      start: '2018.03', end: '2021.05', current: false, kind: '全职',
      bullets: [
        '主导数据看板产品从 0 到 1，首年 **ARR 突破 1200 万元**。',
        '通过 32 场用户访谈重新定义信息架构，关键任务完成率提升 **27%**。'
      ]
    }
  ]
  r.projects = [
    {
      id: uid(), name: '增长实验平台', role: '产品负责人', start: '2022.09', end: '2023.08', url: '',
      stack: ['实验设计', '指标体系', 'SQL', '埋点治理'],
      bullets: [
        '统一埋点口径，数据可信度投诉下降 **85%**。',
        '沉淀 120 个可复用实验模板，实验上线周期从 5 天缩短至 **8 小时**。'
      ]
    }
  ]
  r.education = [
    {
      id: uid(), school: '中山大学', major: '工商管理', degree: '本科',
      start: '2014.09', end: '2018.06', gpa: 'GPA 3.8 / 4.0',
      honors: ['国家奖学金', '校级优秀学生干部'], courses: ['消费者行为', '统计分析', '商业策略']
    }
  ]
  r.skills = {
    mode: 'text',
    groups: [
      { id: uid(), title: '产品能力', items: ['需求分析', '用户研究', 'A/B 实验', '路线图规划'] },
      { id: uid(), title: '数据与工具', items: ['SQL', 'Mixpanel', 'Amplitude', 'Figma', 'Axure'] },
      { id: uid(), title: '语言', items: ['中文（母语）', '英语（工作语言）'] }
    ]
  }
  r.awards = [
    { id: uid(), title: '年度最佳产品负责人', issuer: '澜序科技', date: '2024.01', note: '' }
  ]
  r.languages = [
    { id: uid(), name: '中文', level: '母语' },
    { id: uid(), name: '英语', level: '商务流利' }
  ]
  return r
}

function consultant(): ResumeData {
  const r = base('Consultant · English Resume', 'executive', '#7C3A3A')
  r.personal = {
    name: 'Alexandra Wen', headline: 'Management Consultant | Strategy & Operations',
    avatar: '', avatarShape: 'circle', showAvatar: false,
    phone: '+1 415 555 0142', email: 'alexandra.wen@example.com', location: 'San Francisco, CA',
    links: [
      { id: uid(), label: 'linkedin.com/in/alexandra-wen', url: 'https://www.linkedin.com/in/alexandra-wen' }
    ]
  }
  r.summary = {
    tagline: 'Turning ambiguous problems into executable strategy.',
    text: 'Management consultant with 6+ years across **strategy, commercial due diligence and post-merger integration**. Delivered 30+ engagements for Fortune 500 clients, combines rigorous analysis with pragmatic execution.'
  }
  r.experience = [
    {
      id: uid(), company: 'Meridian Partners', role: 'Engagement Manager', location: 'San Francisco',
      start: '2021.08', end: '', current: true, kind: 'Full-time',
      bullets: [
        'Led **14 engagements** across SaaS and industrials, generating $9.2M in incremental fees.',
        'Designed a post-merger operating model that captured **$34M** of run-rate synergies within 12 months.',
        'Built forecasting models adopted as the standard by the client CFO office across **6 business units**.',
        'Coached 9 associates; 5 promoted to senior consultant within two review cycles.'
      ]
    },
    {
      id: uid(), company: 'Northbridge Advisory', role: 'Senior Consultant', location: 'New York',
      start: '2018.07', end: '2021.07', current: false, kind: 'Full-time',
      bullets: [
        'Owned market sizing and competitive analysis for 20+ commercial due diligence cases.',
        'Reduced analysis cycle time by **42%** by standardising research templates.'
      ]
    }
  ]
  r.projects = [
    {
      id: uid(), name: 'Fortune 100 Growth Strategy', role: 'Workstream Lead',
      start: '2023.02', end: '2023.09', url: '',
      stack: ['Market sizing', 'Pricing', 'Operating model'],
      bullets: [
        'Identified **$180M** addressable revenue opportunity; roadmap approved by the board.',
        'Aligned 7 stakeholder groups around a single prioritised initiative portfolio.'
      ]
    }
  ]
  r.education = [
    {
      id: uid(), school: 'University of Chicago, Booth', major: 'MBA', degree: 'MBA',
      start: '2016.09', end: '2018.05', gpa: 'Top 15%',
      honors: ['Dean’s List'], courses: ['Corporate Strategy', 'Financial Accounting']
    },
    {
      id: uid(), school: 'UC Berkeley', major: 'Economics', degree: 'B.A.',
      start: '2012.09', end: '2016.05', gpa: ' magna cum laude',
      honors: ['Phi Beta Kappa'], courses: []
    }
  ]
  r.skills = {
    mode: 'text',
    groups: [
      { id: uid(), title: 'Expertise', items: ['Corporate strategy', 'Commercial due diligence', 'Value creation plans'] },
      { id: uid(), title: 'Toolkit', items: ['Financial modelling', 'SQL', 'Tableau', 'Python (pandas)'] }
    ]
  }
  r.awards = [
    { id: uid(), title: 'Firm Excellence Award', issuer: 'Meridian Partners', date: '2024.03', note: '' }
  ]
  r.languages = [
    { id: uid(), name: 'English', level: 'Native' },
    { id: uid(), name: 'Mandarin', level: 'Fluent' }
  ]
  return r
}

function designer(): ResumeData {
  const r = base('创意设计师 · 双语范例', 'editorial', '#6B5B75')
  r.personal = {
    name: '苏见微', headline: 'Product Designer / Art Director',
    avatar: '', avatarShape: 'rounded', showAvatar: false,
    phone: '+86 137 0088 2200', email: 'jianwei.su@example.com', location: '杭州 · 可远程',
    links: [
      { id: uid(), label: 'Portfolio', url: 'https://jianwei.design' },
      { id: uid(), label: 'Dribbble', url: 'https://dribbble.com/jianwei' }
    ]
  }
  r.summary = {
    tagline: 'Design is how it works, not how it looks.',
    text: '9 年数字产品设计经验，横跨品牌系统、交互设计与设计工程。相信**克制的形式**来自对问题的理解；作品曾获 iF 与 Red Dot 等国际奖项。'
  }
  r.experience = [
    {
      id: uid(), company: '留白工作室', role: '设计总监 / 联合创始人', location: '杭州',
      start: '2020.02', end: '', current: true, kind: '合伙',
      bullets: [
        '带领 8 人团队服务 20+ 品牌客户，项目续约率 **82%**。',
        '主导金融与消费电子领域 4 个品牌重塑项目，其中 2 个获 iF Design Award。',
        '建立设计工程流程，交付还原度从 78% 提升至 **96%**。'
      ]
    },
    {
      id: uid(), company: '微光设计', role: '高级产品设计师', location: '上海',
      start: '2017.05', end: '2020.01', current: false, kind: '全职',
      bullets: [
        '负责阅读类产品体验设计，日活用户从 30 万增长至 **110 万**。',
        '设计无障碍阅读模式，被 Apple App Store 编辑推荐。'
      ]
    }
  ]
  r.projects = [
    {
      id: uid(), name: '山与海 · 品牌系统', role: '创意总监', start: '2023.04', end: '2023.12',
      url: 'https://jianwei.design/work/mountain-sea',
      stack: ['品牌策略', '视觉识别', '动态设计', '设计系统'],
      bullets: [
        '为新一代茶饮品牌建立完整视觉体系，开业首月社交媒体曝光 **2600 万+**。',
        '可变字体与动态图形系统适配 12 类触点，物料制作成本下降 **31%**。'
      ]
    }
  ]
  r.education = [
    {
      id: uid(), school: '中国美术学院', major: '视觉传达设计', degree: '本科',
      start: '2013.09', end: '2017.06', gpa: '专业前 5%',
      honors: ['毕业设计年度最佳'], courses: ['字体设计', '品牌系统', '交互设计']
    }
  ]
  r.skills = {
    mode: 'badge',
    groups: [
      { id: uid(), title: '设计', items: ['品牌系统', '交互设计', '字体排印', '动效'] },
      { id: uid(), title: '工具', items: ['Figma', 'Illustrator', 'After Effects', 'CSS / SVG'] }
    ]
  }
  r.awards = [
    { id: uid(), title: 'iF Design Award 2024', issuer: 'iF International Forum Design', date: '2024.04', note: '品牌识别类' },
    { id: uid(), title: 'Red Dot: Best of the Best', issuer: 'Red Dot GmbH', date: '2022.06', note: '' }
  ]
  r.languages = [
    { id: uid(), name: '中文', level: '母语' },
    { id: uid(), name: '英语', level: '流利' }
  ]
  return r
}

export type PresetId = 'frontend' | 'product' | 'consultant' | 'designer'

export const PRESETS: { id: PresetId; name: string; detail: string; build: () => ResumeData }[] = [
  { id: 'frontend', name: '高级前端工程师', detail: '中文 · 现代科技', build: frontend },
  { id: 'product', name: '高级产品经理', detail: '中文 · 瑞士网格', build: product },
  { id: 'consultant', name: '金融 / 咨询顾问', detail: 'English · 精英经典', build: consultant },
  { id: 'designer', name: '创意设计师', detail: '双语 · 极简美学', build: designer }
]

export function createDefaultResume(): ResumeData {
  return frontend()
}

/** 导入 JSON 时补齐缺失字段，避免因旧版本或手工编辑导致崩溃。 */
export function normalizeResume(input: unknown): ResumeData {
  if (!input || typeof input !== 'object') throw new Error('JSON 根节点必须是对象')
  const raw = input as Partial<ResumeData>
  const fallback = createDefaultResume()
  const merged: ResumeData = {
    ...fallback,
    ...raw,
    version: 1,
    id: typeof raw.id === 'string' ? raw.id : uid('resume'),
    title: typeof raw.title === 'string' ? raw.title : '未命名简历',
    personal: { ...fallback.personal, ...(raw.personal ?? {}) },
    summary: { ...fallback.summary, ...(raw.summary ?? {}) },
    skills: { ...fallback.skills, ...(raw.skills ?? {}) },
    theme: { ...fallback.theme, ...(raw.theme ?? {}) },
    sections: Array.isArray(raw.sections) && raw.sections.length
      ? raw.sections.filter((s) => allSections.includes(s?.key))
      : fallback.sections
  }
  for (const key of ['experience', 'projects', 'education', 'awards', 'languages', 'customSections'] as const) {
    if (!Array.isArray(merged[key])) (merged as unknown as Record<string, unknown>)[key] = fallback[key]
  }
  if (!Array.isArray(merged.skills.groups)) merged.skills.groups = []
  for (const section of merged.sections) {
    if (!allSections.includes(section.key)) continue
  }
  const missing = allSections.filter((key) => !merged.sections.some((s) => s.key === key))
  merged.sections = [...merged.sections, ...missing.map((key) => ({ key, visible: true }))]
  return merged
}
