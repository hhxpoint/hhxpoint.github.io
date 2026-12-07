import { useRef } from 'react'
import { Bold, Italic, Link2 } from 'lucide-react'

/** 轻量内联格式：**加粗**、_斜体_、[文字](链接)。纯文本存储，导入导出无损。 */
export default function RichTextarea({
  value,
  onChange,
  placeholder,
  rows = 3
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  rows?: number
}) {
  const ref = useRef<HTMLTextAreaElement>(null)

  function wrap(before: string, after: string, fallback: string, selectAfter = false) {
    const el = ref.current
    if (!el) return
    const start = el.selectionStart
    const end = el.selectionEnd
    const selected = value.slice(start, end) || fallback
    const next = value.slice(0, start) + before + selected + after + value.slice(end)
    onChange(next)
    requestAnimationFrame(() => {
      el.focus()
      const from = start + before.length
      const to = selectAfter ? from + selected.length : from + fallback.length
      el.setSelectionRange(from, to)
    })
  }

  return (
    <div className="rich-editor">
      <div className="rich-toolbar no-print">
        <button type="button" title="加粗重点数据" onClick={() => wrap('**', '**', '关键指标')}><Bold size={13} /></button>
        <button type="button" title="斜体" onClick={() => wrap('_', '_', '斜体文字')}><Italic size={13} /></button>
        <button type="button" title="插入链接" onClick={() => wrap('[', '](https://)', '链接文字', true)}><Link2 size={13} /></button>
        <span>**加粗** · _斜体_ · [文字](链接)</span>
      </div>
      <textarea
        ref={ref}
        className="input textarea"
        rows={rows}
        value={value}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  )
}
