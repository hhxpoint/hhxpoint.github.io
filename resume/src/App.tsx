import { useRef, useState } from 'react'
import { useReactToPrint } from 'react-to-print'
import {
  Download, FileDown, FileJson, History, Printer, RotateCcw, Redo2, Undo2, X
} from 'lucide-react'
import { useResumeStore } from './store/useResumeStore'
import { PRESETS, type PresetId } from './data/presets'
import { TEMPLATE_META, type SectionKey, type TemplateId } from './types/resume'
import { downloadText, hhmmss } from './lib/utils'
import EditorPanel from './components/editor/EditorPanel'
import PreviewCanvas from './components/preview/PreviewCanvas'

function safeFilename(value: string): string {
  return value.replace(/[\\/:*?"<>|\n\r]/g, '').trim().slice(0, 60) || '简历'
}

export default function App() {
  const resume = useResumeStore((s) => s.resume)
  const savedAt = useResumeStore((s) => s.savedAt)
  const past = useResumeStore((s) => s.past)
  const future = useResumeStore((s) => s.future)
  const setTitle = useResumeStore((s) => s.setTitle)
  const setTheme = useResumeStore((s) => s.setTheme)
  const undo = useResumeStore((s) => s.undo)
  const redo = useResumeStore((s) => s.redo)
  const reset = useResumeStore((s) => s.reset)
  const loadPreset = useResumeStore((s) => s.loadPreset)
  const importJSON = useResumeStore((s) => s.importJSON)
  const exportJSON = useResumeStore((s) => s.exportJSON)

  const printRef = useRef<HTMLDivElement>(null)
  const [focusKey, setFocusKey] = useState<SectionKey | null>(null)
  const [showPrintHint, setShowPrintHint] = useState(false)
  const [toast, setToast] = useState('')

  const filename = `${safeFilename(resume.personal.name || '姓名')}-${safeFilename(resume.personal.headline || '求职意向')}-简历`

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `${filename}.pdf`,
    pageStyle: `@page { size: ${resume.theme.pageSize === 'A4' ? 'A4' : 'letter'}; margin: 0; } @media print { html, body { margin: 0 !important; padding: 0 !important; } }`,
    onPrintError: (_location, error) => {
      setToast(`打印失败：${error.message}`)
      setShowPrintHint(false)
    },
    onAfterPrint: () => setShowPrintHint(false)
  })

  function notify(message: string) {
    setToast(message)
    window.setTimeout(() => setToast(''), 3200)
  }

  function focusSection(key: SectionKey) {
    setFocusKey(key)
    window.setTimeout(() => setFocusKey(null), 1200)
  }

  function handleImport(file?: File) {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        importJSON(String(reader.result))
        notify('简历数据已导入')
      } catch (error) {
        notify(`导入失败：${error instanceof Error ? error.message : '文件格式错误'}`)
      }
    }
    reader.readAsText(file, 'utf-8')
  }

  function handleReset() {
    if (window.confirm('确定要清空当前简历并恢复默认范例吗？此操作仍可通过撤销恢复。')) {
      reset()
      notify('已恢复默认范例')
    }
  }

  return (
    <div className="app-shell">
      <header className="app-header no-print">
        <a className="brand" href="/" title="返回主站首页">
          <span className="brand-mark" aria-hidden="true">H</span>
          <span className="brand-text"><strong>简历工坊</strong><small>hhxpoint.github.io/resume</small></span>
        </a>

        <div className="doc-meta">
          <input
            className="doc-title"
            value={resume.title}
            onChange={(event) => setTitle(event.target.value)}
            aria-label="简历名称"
            spellCheck={false}
          />
          <span className="save-status"><i /> 已自动保存于 {hhmmss(savedAt)}</span>
        </div>

        <div className="header-actions">
          <label className="preset-select" title="加载高质量范例">
            <span>范例</span>
            <select
              value=""
              onChange={(event) => {
                if (event.target.value) {
                  loadPreset(event.target.value as PresetId)
                  notify('已加载范例，可继续修改')
                }
              }}
            >
              <option value="">选择范例…</option>
              {PRESETS.map((preset) => <option key={preset.id} value={preset.id}>{preset.name} · {preset.detail}</option>)}
            </select>
          </label>

          <select
            className="header-template"
            title="快速切换模板"
            value={resume.theme.template}
            onChange={(event) => setTheme({ template: event.target.value as TemplateId })}
          >
            {(Object.keys(TEMPLATE_META) as TemplateId[]).map((id) => (
              <option key={id} value={id}>{TEMPLATE_META[id].name}</option>
            ))}
          </select>

          <span className="header-divider" />
          <button className="icon-action" title="撤销" disabled={!past.length} onClick={undo}><Undo2 size={16} /></button>
          <button className="icon-action" title="重做" disabled={!future.length} onClick={redo}><Redo2 size={16} /></button>
          <button className="icon-action" title="重置" onClick={handleReset}><RotateCcw size={16} /></button>
          <button className="icon-action" title="导入 JSON" onClick={() => document.getElementById('json-import')?.click()}><FileJson size={16} /></button>
          <input
            id="json-import"
            type="file"
            accept="application/json,.json"
            hidden
            onChange={(event) => { handleImport(event.target.files?.[0]); event.target.value = '' }}
          />
          <button className="icon-action" title="导出 JSON 备份" onClick={() => {
            downloadText(`${safeFilename(resume.title)}.json`, exportJSON())
            notify('JSON 备份已下载')
          }}><Download size={16} /></button>
          <span className="header-divider" />
          <button className="primary-cta" onClick={() => setShowPrintHint(true)}>
            <Printer size={16} /> 导出 PDF 简历
          </button>
        </div>
      </header>

      <main className="workspace">
        <EditorPanel focusKey={focusKey} />
        <PreviewCanvas printRef={printRef} onFocusSection={focusSection} />
      </main>

      {showPrintHint && (
        <div className="modal-backdrop" onClick={() => setShowPrintHint(false)}>
          <div className="modal" onClick={(event) => event.stopPropagation()}>
            <button className="modal-close" onClick={() => setShowPrintHint(false)} title="关闭"><X size={16} /></button>
            <h2>导出矢量 PDF</h2>
            <p>将调用浏览器原生打印引擎，生成<b>文字可选中、可搜索、可被 ATS 解析</b>的 PDF，而不是图片截图。</p>
            <ul>
              <li>目标纸张：<b>{resume.theme.pageSize === 'A4' ? 'A4 · 210 × 297 mm' : 'US Letter'}</b>，页边距已设为 0。</li>
              <li>请在打印对话框中勾选 <b>「背景图形 / Background graphics」</b>，保留主题色与分区底色。</li>
              <li>取消浏览器默认的页眉、页脚与网址（本应用已通过 CSS 抑制）。</li>
              <li>目标选择 <b>「另存为 PDF」</b>，文件名会自动使用 <code>{filename}.pdf</code>。</li>
            </ul>
            <button className="primary-cta modal-cta" onClick={() => { setShowPrintHint(false); handlePrint() }}>
              <FileDown size={16} /> 继续并打印
            </button>
          </div>
        </div>
      )}

      {toast && <div className="toast"><History size={14} /> {toast}</div>}
    </div>
  )
}
