import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type RefObject } from 'react'
import { Eye, EyeOff, FileText, Maximize2, Minus, Plus } from 'lucide-react'
import { useResumeStore } from '../../store/useResumeStore'
import { clamp, PAPER_PX } from '../../lib/utils'
import type { SectionKey } from '../../types/resume'
import ResumeDocument from '../templates/ResumeDocument'

export default function PreviewCanvas({
  printRef,
  onFocusSection
}: {
  printRef: RefObject<HTMLDivElement>
  onFocusSection: (key: SectionKey) => void
}) {
  const resume = useResumeStore((s) => s.resume)
  const setTheme = useResumeStore((s) => s.setTheme)
  const canvasRef = useRef<HTMLDivElement>(null)
  const pageRef = useRef<HTMLDivElement>(null)
  const [pages, setPages] = useState(1)

  const { width, height } = PAPER_PX[resume.theme.pageSize]
  const scale = resume.theme.scale

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 820px)')
    const fitNarrow = () => {
      if (!mq.matches || !canvasRef.current) return
      const available = canvasRef.current.clientWidth - 24
      setTheme({ scale: clamp(Math.round((available / width) * 100) / 100, 0.35, 1.2) })
    }
    fitNarrow()
    mq.addEventListener('change', fitNarrow)
    return () => mq.removeEventListener('change', fitNarrow)
  }, [width, setTheme])

  useEffect(() => {
    const element = pageRef.current
    if (!element) return
    const observer = new ResizeObserver(() => {
      setPages(Math.max(1, Math.ceil(element.scrollHeight / height - 0.02)))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [height, resume])

  function fitWidth() {
    const available = (canvasRef.current?.clientWidth ?? width) - 96
    const next = clamp(available / width, 0.35, 1.2)
    setTheme({ scale: Math.round(next * 100) / 100 })
  }

  function handlePreviewClick(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement
    if (target.closest('a')) return
    const section = target.closest<HTMLElement>('[data-section-key]')?.dataset.sectionKey
    if (!section) return
    const key = section as SectionKey | 'personal'
    if (key === 'personal') {
      document.getElementById('editor-personal')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      return
    }
    onFocusSection(key)
    document.getElementById(`editor-${key}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const guides = Array.from({ length: Math.max(0, pages - 1) }, (_, index) => index + 1)

  return (
    <div className="preview-canvas" ref={canvasRef}>
      <div className="preview-controls no-print">
        <div className="zoom-group">
          <button title="缩小" onClick={() => setTheme({ scale: clamp(Math.round((scale - 0.1) * 100) / 100, 0.35, 1.5) })}><Minus size={14} /></button>
          <span>{Math.round(scale * 100)}%</span>
          <button title="放大" onClick={() => setTheme({ scale: clamp(Math.round((scale + 0.1) * 100) / 100, 0.35, 1.5) })}><Plus size={14} /></button>
          <button title="适应宽度" onClick={fitWidth}><Maximize2 size={13} /></button>
        </div>
        <span className="control-divider" />
        <span className="page-count"><FileText size={13} /> 预计 {pages} 页</span>
        <button
          className={`guide-toggle ${resume.theme.showGuides ? 'active' : ''}`}
          title="分页辅助线"
          onClick={() => setTheme({ showGuides: !resume.theme.showGuides })}
        >
          {resume.theme.showGuides ? <Eye size={13} /> : <EyeOff size={13} />} 分页线
        </button>
      </div>

      <div
        className="paper-stage"
        style={{ width: width * scale, height: Math.max(height, pageRef.current?.scrollHeight ?? height) * scale }}
      >
        <div className="stage-marks no-print" aria-hidden="true"><i /><i /><i /><i /></div>
        <div className="print-root" ref={printRef}>
          <div
            className="paper-frame"
            data-size={resume.theme.pageSize}
            style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}
            onClick={handlePreviewClick}
          >
            <div ref={pageRef}>
              <ResumeDocument resume={resume} />
            </div>
            {resume.theme.showGuides && (
              <div className="page-guides" aria-hidden="true" style={{ '--page-h': `${height}px` } as CSSProperties}>
                {guides.map((page) => (
                  <span key={page} className="page-guide-label" style={{ top: `calc(${page} * var(--page-h) + 6px)` }}>PAGE {page + 1}</span>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <p className="preview-note no-print">点击预览中的模块，可快速定位到对应编辑区 · 纸张尺寸：{resume.theme.pageSize}</p>
    </div>
  )
}
