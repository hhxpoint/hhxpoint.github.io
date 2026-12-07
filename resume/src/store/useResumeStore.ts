import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { createDefaultResume, normalizeResume, PRESETS, type PresetId } from '../data/presets'
import type { ResumeData, SectionKey, ThemeConfig } from '../types/resume'

const HISTORY_LIMIT = 50

interface ResumeStore {
  resume: ResumeData
  past: ResumeData[]
  future: ResumeData[]
  savedAt: number
  /** 所有结构化编辑的统一入口：自动记录历史、更新时间戳并触发持久化。 */
  commit: (recipe: (draft: ResumeData) => void) => void
  undo: () => void
  redo: () => void
  setTitle: (title: string) => void
  setTheme: (patch: Partial<ThemeConfig>) => void
  toggleSection: (key: SectionKey) => void
  reorderSections: (from: number, to: number) => void
  loadPreset: (id: PresetId) => void
  reset: () => void
  importJSON: (raw: string) => void
  exportJSON: () => string
  canUndo: () => boolean
  canRedo: () => boolean
}

function clone<T>(value: T): T {
  return typeof structuredClone === 'function'
    ? structuredClone(value)
    : (JSON.parse(JSON.stringify(value)) as T)
}

export const useResumeStore = create<ResumeStore>()(
  persist(
    (set, get) => ({
      resume: createDefaultResume(),
      past: [],
      future: [],
      savedAt: Date.now(),

      commit: (recipe) =>
        set((state) => {
          const draft = clone(state.resume)
          recipe(draft)
          draft.updatedAt = Date.now()
          return {
            resume: draft,
            past: [...state.past, state.resume].slice(-HISTORY_LIMIT),
            future: [],
            savedAt: Date.now()
          }
        }),

      undo: () =>
        set((state) => {
          if (!state.past.length) return state
          const previous = state.past[state.past.length - 1]
          return {
            resume: previous,
            past: state.past.slice(0, -1),
            future: [state.resume, ...state.future].slice(0, HISTORY_LIMIT),
            savedAt: Date.now()
          }
        }),

      redo: () =>
        set((state) => {
          if (!state.future.length) return state
          const next = state.future[0]
          return {
            resume: next,
            past: [...state.past, state.resume].slice(-HISTORY_LIMIT),
            future: state.future.slice(1),
            savedAt: Date.now()
          }
        }),

      setTitle: (title) => get().commit((draft) => { draft.title = title }),

      setTheme: (patch) =>
        get().commit((draft) => {
          draft.theme = { ...draft.theme, ...patch }
        }),

      toggleSection: (key) =>
        get().commit((draft) => {
          const section = draft.sections.find((s) => s.key === key)
          if (section) section.visible = !section.visible
        }),

      reorderSections: (from, to) =>
        get().commit((draft) => {
          if (from === to || from < 0 || to < 0 || from >= draft.sections.length || to >= draft.sections.length) return
          const [moved] = draft.sections.splice(from, 1)
          draft.sections.splice(to, 0, moved)
        }),

      loadPreset: (id) => {
        const preset = PRESETS.find((p) => p.id === id)
        if (!preset) return
        const next = preset.build()
        set((state) => ({
          resume: next,
          past: [...state.past, state.resume].slice(-HISTORY_LIMIT),
          future: [],
          savedAt: Date.now()
        }))
      },

      reset: () => {
        const next = createDefaultResume()
        set((state) => ({
          resume: next,
          past: [...state.past, state.resume].slice(-HISTORY_LIMIT),
          future: [],
          savedAt: Date.now()
        }))
      },

      importJSON: (raw) => {
        const parsed = normalizeResume(JSON.parse(raw))
        set((state) => ({
          resume: parsed,
          past: [...state.past, state.resume].slice(-HISTORY_LIMIT),
          future: [],
          savedAt: Date.now()
        }))
      },

      exportJSON: () => JSON.stringify(get().resume, null, 2),

      canUndo: () => get().past.length > 0,
      canRedo: () => get().future.length > 0
    }),
    {
      name: 'hhxpoint-resume-v1',
      version: 1,
      partialize: (state) => ({ resume: state.resume, savedAt: state.savedAt }),
      merge: (persisted, current) => {
        const saved = persisted as Partial<ResumeStore> | undefined
        if (!saved?.resume) return current
        try {
          return { ...current, resume: normalizeResume(saved.resume), savedAt: saved.savedAt ?? Date.now() }
        } catch {
          return current
        }
      }
    }
  )
)
