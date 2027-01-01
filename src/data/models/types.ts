export type Level = 'L0' | 'L1' | 'L2' | 'L3'

export interface ModelNode {
  id: string
  chapter: string
  title: string
  en: string
  year: number
  yearLabel?: string
  lane: string
  level: Level[]
  gist: string
  rubric?: string
  intuition: string[]
  math?: { caption: string; tex: string; note?: string }[]
  code?: { title: string; lang: string; body: string }
  demo?: string
  papers: { title: string; meta: string; url: string }[]
  courses: { title: string; meta: string; url?: string }[]
  question: { q: string; a: string }
  prev?: string[]
}

export interface Chapter {
  id: string
  no: string
  title: string
  latin: string
  intro: string
  rubric: string
}

export interface Lane {
  id: string
  title: string
  latin: string
}
