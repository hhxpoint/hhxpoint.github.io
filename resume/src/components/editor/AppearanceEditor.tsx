import { Check, Palette, Ruler, Type } from 'lucide-react'
import { useResumeStore } from '../../store/useResumeStore'
import { ACCENTS, DEFAULT_THEME, FONT_OPTIONS, SECTION_LABELS, TEMPLATE_META, type Density, type PageSize, type TemplateId } from '../../types/resume'
import { Field, Select, Slider, Toggle } from './Field'

const TEMPLATE_IDS: TemplateId[] = ['executive', 'modern', 'swiss', 'editorial']

export default function AppearanceEditor() {
  const theme = useResumeStore((s) => s.resume.theme)
  const setTheme = useResumeStore((s) => s.setTheme)
  const sections = useResumeStore((s) => s.resume.sections)
  const toggleSection = useResumeStore((s) => s.toggleSection)

  function applyDensity(density: Density) {
    const values = {
      compact: { fontSize: 9.2, lineHeight: 1.3, sectionGap: 9, margin: 'compact' as Density },
      standard: { fontSize: 10, lineHeight: 1.42, sectionGap: 16, margin: 'standard' as Density },
      relaxed: { fontSize: 10.8, lineHeight: 1.55, sectionGap: 22, margin: 'relaxed' as Density }
    }[density]
    setTheme({ ...values, fitOnePage: density === 'compact' })
  }

  return (
    <div className="editor-panel-inner">
      <div className="panel-intro">
        <h2>外观与排版</h2>
        <p>模板、字体与留白都按印刷标准调校；所有设置随简历一同保存。</p>
      </div>

      <div className="sub-heading"><Palette size={14} /> 模板风格</div>
      <div className="template-picker">
        {TEMPLATE_IDS.map((id) => {
          const meta = TEMPLATE_META[id]
          const active = theme.template === id
          return (
            <button
              key={id}
              type="button"
              className={`template-card ${active ? 'template-card--active' : ''}`}
              onClick={() => setTheme({ template: id })}
            >
              <span className={`template-preview template-preview--${id}`} aria-hidden="true">
                <i /><i /><i /><i />
              </span>
              <span className="template-card-body">
                <strong>{meta.name}</strong>
                <small>{meta.sub}</small>
                <em>{meta.fit}</em>
              </span>
              {active && <span className="template-check"><Check size={12} /></span>}
            </button>
          )
        })}
      </div>

      <div className="sub-heading"><Palette size={14} /> 主题色</div>
      <div className="color-swatches">
        {ACCENTS.map((accent) => (
          <button
            key={accent.value}
            type="button"
            title={accent.name}
            aria-label={accent.name}
            className={`swatch ${theme.accent.toLowerCase() === accent.value.toLowerCase() ? 'swatch--active' : ''}`}
            style={{ background: accent.value }}
            onClick={() => setTheme({ accent: accent.value })}
          />
        ))}
        <label className="swatch swatch--custom" title="自定义颜色">
          <input type="color" value={theme.accent} onChange={(event) => setTheme({ accent: event.target.value })} />
        </label>
      </div>

      <div className="sub-heading"><Type size={14} /> 字体与字号</div>
      <div className="form-grid">
        <Field label="英文字体"><Select value={theme.enFont} onChange={(v) => setTheme({ enFont: v })} options={FONT_OPTIONS.map((f) => ({ value: f.key, label: f.label }))} /></Field>
        <Field label="中文字体"><Select value={theme.cnFont} onChange={(v) => setTheme({ cnFont: v })} options={FONT_OPTIONS.map((f) => ({ value: f.key, label: f.label }))} /></Field>
      </div>
      <Slider label="正文字号" value={theme.fontSize} min={9} max={11.5} step={0.1} display={`${theme.fontSize.toFixed(1)}pt`} onChange={(v) => setTheme({ fontSize: v })} />
      <Slider label="行高" value={theme.lineHeight} min={1.25} max={1.65} step={0.01} display={theme.lineHeight.toFixed(2)} onChange={(v) => setTheme({ lineHeight: v })} />
      <Slider label="模块间距" value={theme.sectionGap} min={8} max={28} step={1} display={`${theme.sectionGap}px`} onChange={(v) => setTheme({ sectionGap: v })} />

      <div className="sub-heading"><Ruler size={14} /> 页面与留白</div>
      <Field label="纸张尺寸">
        <Select<PageSize> value={theme.pageSize} onChange={(v) => setTheme({ pageSize: v })} options={[{ value: 'A4', label: 'A4 · 210 × 297 mm' }, { value: 'LETTER', label: 'US Letter · 8.5 × 11 in' }]} />
      </Field>
      <Field label="页边距">
        <Select<Density> value={theme.margin} onChange={(v) => setTheme({ margin: v })} options={[{ value: 'compact', label: '紧凑 · 11 / 13 mm' }, { value: 'standard', label: '标准 · 15 / 17 mm' }, { value: 'relaxed', label: '宽松 · 20 / 22 mm' }]} />
      </Field>
      <Toggle label="显示分页辅助线" checked={theme.showGuides} onChange={(v) => setTheme({ showGuides: v })} />

      <div className="sub-heading">一键紧凑度</div>
      <div className="density-buttons">
        <button type="button" onClick={() => applyDensity('compact')}>压缩到一页</button>
        <button type="button" onClick={() => applyDensity('standard')}>推荐排版</button>
        <button type="button" onClick={() => applyDensity('relaxed')}>宽松呼吸</button>
      </div>
      <p className="hint-block">若内容仍略超一页，优先删减低价值条目；压缩字号只是最后手段。导出时请在打印对话框勾选「背景图形」以保留浅色分区。</p>

      <div className="sub-heading">模块显示</div>
      <div className="section-switches">
        {sections.map((section) => (
          <Toggle
            key={section.key}
            label={SECTION_LABELS[section.key].zh}
            checked={section.visible}
            onChange={() => toggleSection(section.key)}
          />
        ))}
      </div>
      <button type="button" className="text-btn" onClick={() => setTheme({ ...DEFAULT_THEME })}>恢复默认外观设置</button>
    </div>
  )
}
