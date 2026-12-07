import type { ReactNode } from 'react'

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="field">
      <span className="field-label">{label}</span>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </label>
  )
}

export function TextInput({
  value, onChange, placeholder, type = 'text'
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <input
      className="input"
      type={type}
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

export function TextArea({
  value, onChange, placeholder, rows = 3
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
}) {
  return (
    <textarea
      className="input textarea"
      rows={rows}
      value={value}
      placeholder={placeholder}
      onChange={(event) => onChange(event.target.value)}
    />
  )
}

export function Toggle({
  checked, onChange, label
}: {
  checked: boolean
  onChange: (value: boolean) => void
  label: string
}) {
  return (
    <button
      type="button"
      className="toggle-row"
      aria-pressed={checked}
      onClick={() => onChange(!checked)}
    >
      <span>{label}</span>
      <span className={`toggle ${checked ? 'toggle--on' : ''}`}><span /></span>
    </button>
  )
}

export function Slider({
  label, value, min, max, step, onChange, display
}: {
  label: string
  value: number
  min: number
  max: number
  step: number
  onChange: (value: number) => void
  display?: string
}) {
  return (
    <label className="slider-field">
      <span className="slider-head"><span>{label}</span><b>{display ?? value}</b></span>
      <input
        type="range" min={min} max={max} step={step} value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  )
}

export function Select<T extends string>({
  value, onChange, options
}: {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
}) {
  return (
    <select className="input select" value={value} onChange={(event) => onChange(event.target.value as T)}>
      {options.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
  )
}

export function MiniButton({
  children, onClick, title, danger = false, disabled = false
}: {
  children: ReactNode
  onClick: () => void
  title?: string
  danger?: boolean
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      className={`mini-btn ${danger ? 'mini-btn--danger' : ''}`}
      title={title}
      onClick={onClick}
      disabled={disabled}
    >
      {children}
    </button>
  )
}

export const STAR_HINT = 'STAR 法则：动词 + 核心动作 + 量化结果。例：通过重构缓存机制，将首屏加载耗时降低 42%。'
