/**
 * 简历数据模型 —— 所有字段均可序列化为 JSON，便于 localStorage 持久化与备份。
 * 约定：id 使用短随机串；时间统一用 "2024.03" / "至今" 这类可打印字符串，
 * 避免日期本地化导致的排版漂移。
 */

export type TemplateId = 'executive' | 'modern' | 'swiss' | 'editorial'
export type FontKey = 'inter' | 'notoSans' | 'notoSerif' | 'sourceSerif' | 'mono'
export type PageSize = 'A4' | 'LETTER'
export type Density = 'compact' | 'standard' | 'relaxed'
export type AvatarShape = 'circle' | 'rounded' | 'square'
export type SkillMode = 'text' | 'badge'

export interface LinkItem {
  id: string
  label: string
  url: string
}

export interface PersonalInfo {
  name: string
  headline: string
  avatar: string
  avatarShape: AvatarShape
  showAvatar: boolean
  phone: string
  email: string
  location: string
  links: LinkItem[]
}

export interface Summary {
  text: string
  /** 额外的一行定位标语，仅部分模板使用 */
  tagline: string
}

export interface ExperienceItem {
  id: string
  company: string
  role: string
  location: string
  start: string
  end: string
  current: boolean
  kind: string
  bullets: string[]
}

export interface ProjectItem {
  id: string
  name: string
  role: string
  start: string
  end: string
  url: string
  stack: string[]
  bullets: string[]
}

export interface EducationItem {
  id: string
  school: string
  major: string
  degree: string
  start: string
  end: string
  gpa: string
  honors: string[]
  courses: string[]
}

export interface SkillGroup {
  id: string
  title: string
  items: string[]
}

export interface Skills {
  mode: SkillMode
  groups: SkillGroup[]
}

export interface AwardItem {
  id: string
  title: string
  issuer: string
  date: string
  note: string
}

export interface LanguageItem {
  id: string
  name: string
  level: string
}

export interface CustomEntry {
  id: string
  title: string
  subtitle: string
  date: string
  url: string
  bullets: string[]
}

export interface CustomSection {
  id: string
  title: string
  entries: CustomEntry[]
}

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'projects'
  | 'education'
  | 'skills'
  | 'awards'
  | 'languages'
  | 'custom'

export interface SectionState {
  key: SectionKey
  visible: boolean
}

export interface ThemeConfig {
  template: TemplateId
  accent: string
  cnFont: FontKey
  enFont: FontKey
  fontSize: number
  lineHeight: number
  margin: Density
  sectionGap: number
  pageSize: PageSize
  showGuides: boolean
  scale: number
  /** 一键适配一页时记录的紧凑档位，仅作为提示，实际排版由字号/行高/间距决定 */
  fitOnePage: boolean
}

export interface ResumeData {
  version: 1
  id: string
  title: string
  personal: PersonalInfo
  summary: Summary
  experience: ExperienceItem[]
  projects: ProjectItem[]
  education: EducationItem[]
  skills: Skills
  awards: AwardItem[]
  languages: LanguageItem[]
  customSections: CustomSection[]
  sections: SectionState[]
  theme: ThemeConfig
  updatedAt: number
}

export const SECTION_LABELS: Record<SectionKey, { zh: string; en: string }> = {
  summary: { zh: '个人总结', en: 'Profile' },
  experience: { zh: '工作经历', en: 'Experience' },
  projects: { zh: '核心项目', en: 'Projects' },
  education: { zh: '教育背景', en: 'Education' },
  skills: { zh: '专业技能', en: 'Skills' },
  awards: { zh: '荣誉与证书', en: 'Awards' },
  languages: { zh: '语言能力', en: 'Languages' },
  custom: { zh: '自定义模块', en: 'More' }
}

export const TEMPLATE_META: Record<TemplateId, { name: string; sub: string; fit: string }> = {
  executive: { name: '精英经典', sub: 'Executive Classic', fit: '金融 · 咨询 · 学术' },
  modern: { name: '现代科技', sub: 'Modern Tech', fit: '研发 · 产品 · AI' },
  swiss: { name: '瑞士网格', sub: 'Swiss Asymmetric', fit: '设计 · 品牌 · 全栈' },
  editorial: { name: '极简美学', sub: 'Editorial Minimalist', fit: '创意 · 架构 · 独立开发' }
}

export const ACCENTS: { name: string; value: string }[] = [
  { name: '石墨黑', value: '#1F2937' },
  { name: '深海蓝', value: '#1E3A5F' },
  { name: '勃艮第', value: '#7C3A3A' },
  { name: '鼠尾草', value: '#4F6B5A' },
  { name: '暖赭石', value: '#9A6B4F' },
  { name: '午夜靛', value: '#3730A3' },
  { name: '钢青', value: '#356C7A' },
  { name: '灰紫', value: '#6B5B75' }
]

export const FONT_OPTIONS: { key: FontKey; label: string; sample: string }[] = [
  { key: 'inter', label: 'Inter / 思源黑体', sample: 'Inter · 思源黑体' },
  { key: 'notoSans', label: '思源黑体', sample: '思源黑体 · Noto Sans SC' },
  { key: 'notoSerif', label: '思源宋体', sample: '思源宋体 · Noto Serif SC' },
  { key: 'sourceSerif', label: 'Source Serif 4', sample: 'Source Serif 4 · 思源宋体' },
  { key: 'mono', label: 'JetBrains Mono', sample: 'JetBrains Mono · 等宽' }
]

export const DEFAULT_THEME: ThemeConfig = {
  template: 'executive',
  accent: '#1F2937',
  cnFont: 'inter',
  enFont: 'inter',
  fontSize: 9.6,
  lineHeight: 1.36,
  margin: 'standard',
  sectionGap: 12,
  pageSize: 'A4',
  showGuides: true,
  scale: 0.82,
  fitOnePage: false
}
