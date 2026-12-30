export type Block =
  | { t: 'title'; x: string; sub?: string }
  | { t: 'h'; x: string }
  | { t: 'p'; x: string }
  | { t: 'q'; x: string }
  | { t: 'd'; s: string; x: string }
  | { t: 'n'; x: string }
  | { t: 'v'; title?: string; by?: string; lines: string[] }

export interface TocChild {
  label: string
  ch: number
  b: number
}

export interface TocItem {
  label: string
  sub?: string
  ch: number
  b: number
  children?: TocChild[]
}

export interface BookMeta {
  slug: string
  title: string
  originalTitle?: string
  subtitle?: string
  author: string
  translator?: string
  lang: 'zh' | 'en'
  category: string
  yearLabel: string
  intro: string
  color: string
  pattern: number
  spineFactor: number
  wordCount: number
  chapterCount: number
  readMinutes: number
  sourceNote: string
  sourceUrl?: string
  toc: TocItem[]
}

export interface Fragment {
  b: number
  start: number
  end: number
}

export interface PageModel {
  pi: number
  ch: number
  frags: Fragment[]
  isChapterStart: boolean
}

export interface ChapterJson {
  i: number
  title: string
  sub: string
  blocks: Block[]
}

export interface Loc {
  ch: number
  pi: number
}

export type PaperTheme = 'warm' | 'white' | 'candle'
export type ReadingMode = 'book' | 'scroll'
