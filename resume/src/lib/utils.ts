export function uid(prefix = 'i'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function safeUrl(url: string): string | undefined {
  const value = url.trim()
  if (!value) return undefined
  const withProtocol = /^(https?:|mailto:|tel:)/i.test(value)
    ? value
    : /^[\w.-]+@[\w.-]+\.\w+$/.test(value)
      ? `mailto:${value}`
      : value.startsWith('/')
        ? value
        : `https://${value}`
  try {
    const parsed = new URL(withProtocol, typeof window !== 'undefined' ? window.location.href : undefined)
    return ['http:', 'https:', 'mailto:', 'tel:'].includes(parsed.protocol) ? parsed.href : undefined
  } catch {
    return undefined
  }
}

export function hhmmss(timestamp: number): string {
  if (!timestamp) return '尚未保存'
  return new Date(timestamp).toLocaleTimeString('zh-CN', { hour12: false })
}

export function downloadText(filename: string, content: string, mime = 'application/json'): void {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** A4 / Letter 在 96dpi 屏幕下的像素尺寸（1mm ≈ 3.7795px） */
export const PAPER_PX = {
  A4: { width: 794, height: 1123 },
  LETTER: { width: 816, height: 1056 }
} as const
