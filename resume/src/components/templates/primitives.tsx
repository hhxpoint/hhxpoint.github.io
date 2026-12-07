import type { CSSProperties, ReactNode } from 'react'
import type { FontKey, ResumeData } from '../../types/resume'
import { safeUrl } from '../../lib/utils'

/* ------------------------------------------------------------------ *
 * 共享排版原语：所有模板复用，保证打印语义与断点行为一致。
 * 轻量内联格式：**加粗**、_斜体_、[文字](https://链接)
 * ------------------------------------------------------------------ */

const INLINE = /(\*\*[^*]+\*\*|_[^_]+_|\[[^\]]+\]\([^)]+\))/g

function inline(text: string, keyPrefix: string): ReactNode[] {
  const pieces = text.split(INLINE).filter((piece) => piece !== '')
  return pieces.map((piece, index) => {
    const key = `${keyPrefix}-${index}`
    if (piece.startsWith('**') && piece.endsWith('**') && piece.length > 4) {
      return <strong key={key}>{piece.slice(2, -2)}</strong>
    }
    if (piece.startsWith('_') && piece.endsWith('_') && piece.length > 2) {
      return <em key={key}>{piece.slice(1, -1)}</em>
    }
    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(piece)
    if (link) {
      const href = safeUrl(link[2])
      return href
        ? <a key={key} href={href} target="_blank" rel="noreferrer noopener">{link[1]}</a>
        : <span key={key}>{link[1]}</span>
    }
    return <span key={key}>{piece}</span>
  })
}

export function RichText({ value, className = '' }: { value: string; className?: string }) {
  if (!value.trim()) return null
  const lines = value.split('\n')
  return (
    <div className={`rich-text ${className}`}>
      {lines.map((line, index) => (
        <span key={index}>
          {index > 0 && <br />}
          {inline(line, `l${index}`)}
        </span>
      ))}
    </div>
  )
}

export function Bullets({
  items,
  className = '',
  marker = '•'
}: {
  items: string[]
  className?: string
  marker?: string
}) {
  const filled = items.filter((item) => item.trim())
  if (!filled.length) return null
  return (
    <ul className={`resume-bullets ${className}`} style={{ '--bullet': `"${marker}"` } as CSSProperties}>
      {filled.map((item, index) => (
        <li key={index}><RichText value={item} /></li>
      ))}
    </ul>
  )
}

export function InlineList({ items, separator = ' · ' }: { items: string[]; separator?: string }) {
  const filled = items.filter((item) => item.trim())
  if (!filled.length) return null
  return (
    <span>
      {filled.map((item, index) => (
        <span key={index}>{index > 0 && separator}{item}</span>
      ))}
    </span>
  )
}

export function SafeLink({
  href,
  children,
  className = '',
  arrow = false
}: {
  href: string
  children: ReactNode
  className?: string
  arrow?: boolean
}) {
  const url = safeUrl(href)
  if (!url) return <span className={className}>{children}</span>
  return (
    <a href={url} target="_blank" rel="noreferrer noopener" className={className}>
      {children}{arrow && <span aria-hidden="true" className="external-arrow"> ↗</span>}
    </a>
  )
}

export function SectionHeader({
  title,
  en,
  variant = 'rule',
  align = 'left',
  accent
}: {
  title: string
  en?: string
  variant?: 'rule' | 'bar' | 'sidebar' | 'serif'
  align?: 'left' | 'center'
  accent?: string
}) {
  if (!title.trim()) return null
  return (
    <h2
      className={`section-heading section-heading--${variant} ${align === 'center' ? 'text-center' : ''}`}
      style={accent ? ({ '--accent': accent } as CSSProperties) : undefined}
    >
      <span>{title}</span>
      {en && <span className="section-heading__en">{en}</span>}
    </h2>
  )
}

export function DateRange({
  start,
  end,
  current,
  className = ''
}: {
  start: string
  end: string
  current?: boolean
  className?: string
}) {
  const right = current ? '至今' : end
  if (!start && !right) return null
  return (
    <span className={`date-range tabular ${className}`}>
      {start}{start && right && ' — '}{right}
    </span>
  )
}

export function Tag({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <span className={`resume-tag ${className}`}>{children}</span>
}

const FONT_STACK: Record<FontKey, string> = {
  inter: "'Inter Variable', 'Noto Sans SC', system-ui, sans-serif",
  notoSans: "'Noto Sans SC', system-ui, sans-serif",
  notoSerif: "'Noto Serif SC', 'Source Serif 4', Georgia, serif",
  sourceSerif: "'Source Serif 4', 'Noto Serif SC', Georgia, serif",
  mono: "'JetBrains Mono', 'Noto Sans SC', ui-monospace, monospace"
}

const MARGIN = {
  compact: { y: '11mm', x: '13mm' },
  standard: { y: '15mm', x: '17mm' },
  relaxed: { y: '20mm', x: '22mm' }
} as const

export function paperStyle(resume: ResumeData): CSSProperties {
  const { theme } = resume
  const margin = MARGIN[theme.margin]
  return {
    '--accent': theme.accent,
    '--resume-fs': `${theme.fontSize}pt`,
    '--resume-lh': `${theme.lineHeight}`,
    '--section-gap': `${theme.sectionGap}px`,
    '--paper-pad-y': margin.y,
    '--paper-pad-x': margin.x,
    '--font-en': FONT_STACK[theme.enFont],
    '--font-cn': FONT_STACK[theme.cnFont]
  } as CSSProperties
}
