import { useEffect, useState, type ReactNode } from 'react'
import {
  Award, Briefcase, ChevronDown, Eye, EyeOff, FileText, FolderKanban,
  GraduationCap, Languages, Layers, Plus, Trash2, Upload, User, Wrench
} from 'lucide-react'
import { useResumeStore } from '../../store/useResumeStore'
import { SECTION_LABELS, type AwardItem, type CustomSection, type EducationItem, type ExperienceItem, type LanguageItem, type LinkItem, type ProjectItem, type SectionKey, type SectionState, type SkillGroup } from '../../types/resume'
import { uid } from '../../lib/utils'
import { Field, MiniButton, Select, STAR_HINT, TextArea, TextInput, Toggle } from './Field'
import RichTextarea from './RichTextarea'
import SortableList from './SortableList'

const ICONS: Record<SectionKey, ReactNode> = {
  summary: <FileText size={15} />,
  experience: <Briefcase size={15} />,
  projects: <FolderKanban size={15} />,
  education: <GraduationCap size={15} />,
  skills: <Wrench size={15} />,
  awards: <Award size={15} />,
  languages: <Languages size={15} />,
  custom: <Layers size={15} />
}

function SectionCard({
  id, title, icon, open, onToggle, visible, onToggleVisible, meta, children
}: {
  id: string
  title: string
  icon: ReactNode
  open: boolean
  onToggle: () => void
  visible: boolean
  onToggleVisible: () => void
  meta?: string
  children: ReactNode
}) {
  return (
    <section className={`editor-card ${open ? 'editor-card--open' : ''} ${visible ? '' : 'editor-card--hidden'}`} id={`editor-${id}`}>
      <div className="editor-card-header">
        <span className="editor-card-icon">{icon}</span>
        <button type="button" className="editor-card-title" onClick={onToggle} aria-expanded={open}>
          <span>{title}</span>{meta && <small>{meta}</small>}
        </button>
        <button type="button" className="icon-btn" title={visible ? '隐藏该模块' : '显示该模块'} onClick={onToggleVisible}>
          {visible ? <Eye size={15} /> : <EyeOff size={15} />}
        </button>
        <button type="button" className="icon-btn" title={open ? '收起' : '展开'} onClick={onToggle}>
          <ChevronDown size={15} className={open ? 'rotate-180' : ''} />
        </button>
      </div>
      {open && <div className="editor-card-body">{children}</div>}
    </section>
  )
}

function SubCard({ title, onRemove, children }: { title: string; onRemove: () => void; children: ReactNode }) {
  return (
    <div className="sub-card">
      <div className="sub-card-head"><strong>{title}</strong><MiniButton title="删除" danger onClick={onRemove}><Trash2 size={13} /></MiniButton></div>
      <div className="sub-card-body">{children}</div>
    </div>
  )
}

function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button type="button" className="add-btn" onClick={onClick}><Plus size={14} />{children}</button>
}

function BulletsEditor({ items, onChange }: { items: string[]; onChange: (value: string[]) => void }) {
  return (
    <div className="bullets-editor">
      {items.map((item, index) => (
        <div className="bullet-row" key={index}>
          <RichTextarea
            value={item}
            rows={2}
            placeholder={STAR_HINT}
            onChange={(value) => onChange(items.map((old, i) => (i === index ? value : old)))}
          />
          <MiniButton title="删除这条" danger onClick={() => onChange(items.filter((_, i) => i !== index))}><Trash2 size={13} /></MiniButton>
        </div>
      ))}
      <AddButton onClick={() => onChange([...items, ''])}>添加一条成果</AddButton>
    </div>
  )
}

function ImageUpload({ onData }: { onData: (data: string) => void }) {
  function readFile(file?: File) {
    if (!file || !file.type.startsWith('image/')) return
    const reader = new FileReader()
    reader.onload = () => {
      const image = new Image()
      image.onload = () => {
        const size = 360
        const scale = Math.min(size / image.width, size / image.height, 1)
        const canvas = document.createElement('canvas')
        canvas.width = Math.round(image.width * scale)
        canvas.height = Math.round(image.height * scale)
        canvas.getContext('2d')?.drawImage(image, 0, 0, canvas.width, canvas.height)
        onData(canvas.toDataURL('image/jpeg', 0.86))
      }
      image.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  }
  return (
    <label className="upload-btn">
      <Upload size={14} /> 上传头像
      <input type="file" accept="image/*" hidden onChange={(event) => readFile(event.target.files?.[0])} />
    </label>
  )
}

function PersonalForm() {
  const resume = useResumeStore((s) => s.resume)
  const commit = useResumeStore((s) => s.commit)
  const p = resume.personal
  return (
    <>
      <div className="form-grid">
        <Field label="姓名"><TextInput value={p.name} onChange={(v) => commit((d) => { d.personal.name = v })} placeholder="张三" /></Field>
        <Field label="求职意向 / Headline"><TextInput value={p.headline} onChange={(v) => commit((d) => { d.personal.headline = v })} placeholder="高级前端工程师" /></Field>
        <Field label="手机"><TextInput value={p.phone} onChange={(v) => commit((d) => { d.personal.phone = v })} placeholder="+86 138 0000 0000" /></Field>
        <Field label="邮箱"><TextInput value={p.email} onChange={(v) => commit((d) => { d.personal.email = v })} placeholder="name@example.com" /></Field>
        <Field label="所在地"><TextInput value={p.location} onChange={(v) => commit((d) => { d.personal.location = v })} placeholder="上海 · 中国" /></Field>
      </div>
      <div className="sub-heading">头像</div>
      <Toggle label="在简历中显示头像（欧美 / 大厂规范通常隐藏）" checked={p.showAvatar} onChange={(v) => commit((d) => { d.personal.showAvatar = v })} />
      <div className="row gap-8 mt-8">
        <ImageUpload onData={(data) => commit((d) => { d.personal.avatar = data; d.personal.showAvatar = true })} />
        {p.avatar && <MiniButton onClick={() => commit((d) => { d.personal.avatar = '' })}>移除头像</MiniButton>}
        <Select
          value={p.avatarShape}
          onChange={(v) => commit((d) => { d.personal.avatarShape = v })}
          options={[{ value: 'circle', label: '圆形' }, { value: 'rounded', label: '圆角' }, { value: 'square', label: '方形' }]}
        />
      </div>
      <div className="sub-heading">链接</div>
      <SortableList
        items={p.links}
        onReorder={(from, to) => commit((d) => {
          const [moved] = d.personal.links.splice(from, 1)
          d.personal.links.splice(to, 0, moved)
        })}
        renderItem={(link: LinkItem) => (
          <SubCard title={link.label || '新链接'} onRemove={() => commit((d) => { d.personal.links = d.personal.links.filter((l) => l.id !== link.id) })}>
            <div className="form-grid">
              <Field label="展示文字"><TextInput value={link.label} onChange={(v) => commit((d) => { const target = d.personal.links.find((l) => l.id === link.id); if (target) target.label = v })} placeholder="GitHub / 个人网站" /></Field>
              <Field label="URL"><TextInput value={link.url} onChange={(v) => commit((d) => { const target = d.personal.links.find((l) => l.id === link.id); if (target) target.url = v })} placeholder="https://..." /></Field>
            </div>
          </SubCard>
        )}
      />
      <AddButton onClick={() => commit((d) => { d.personal.links.push({ id: uid(), label: '', url: '' }) })}>添加链接</AddButton>
    </>
  )
}

function SummaryForm() {
  const resume = useResumeStore((s) => s.resume)
  const commit = useResumeStore((s) => s.commit)
  return (
    <>
      <Field label="定位标语（可选，部分模板展示）" hint="一句话说明你想被怎样记住。">
        <TextInput value={resume.summary.tagline} onChange={(v) => commit((d) => { d.summary.tagline = v })} placeholder="把复杂系统做成安静的体验。" />
      </Field>
      <Field label="个人总结" hint="3-4 行高密度定位：年限 × 领域 × 方法 × 代表结果。">
        <RichTextarea value={resume.summary.text} rows={5} onChange={(v) => commit((d) => { d.summary.text = v })} placeholder="7 年前端工程经验，专注大型 B 端平台与设计系统建设，主导过..." />
      </Field>
    </>
  )
}

function ExperienceForm() {
  const items = useResumeStore((s) => s.resume.experience)
  const commit = useResumeStore((s) => s.commit)
  return (
    <>
      <SortableList
        items={items}
        onReorder={(from, to) => commit((d) => {
          const [moved] = d.experience.splice(from, 1)
          d.experience.splice(to, 0, moved)
        })}
        renderItem={(item: ExperienceItem) => (
          <SubCard title={item.company || item.role || '新经历'} onRemove={() => commit((d) => { d.experience = d.experience.filter((i) => i.id !== item.id) })}>
            <div className="form-grid">
              <Field label="公司"><TextInput value={item.company} onChange={(v) => commit((d) => { const t = d.experience.find((i) => i.id === item.id); if (t) t.company = v })} /></Field>
              <Field label="职位"><TextInput value={item.role} onChange={(v) => commit((d) => { const t = d.experience.find((i) => i.id === item.id); if (t) t.role = v })} /></Field>
              <Field label="城市"><TextInput value={item.location} onChange={(v) => commit((d) => { const t = d.experience.find((i) => i.id === item.id); if (t) t.location = v })} /></Field>
              <Field label="类型标签"><TextInput value={item.kind} onChange={(v) => commit((d) => { const t = d.experience.find((i) => i.id === item.id); if (t) t.kind = v })} placeholder="全职 / 实习" /></Field>
              <Field label="开始"><TextInput value={item.start} onChange={(v) => commit((d) => { const t = d.experience.find((i) => i.id === item.id); if (t) t.start = v })} placeholder="2022.04" /></Field>
              <Field label="结束"><TextInput value={item.end} onChange={(v) => commit((d) => { const t = d.experience.find((i) => i.id === item.id); if (t) t.end = v })} placeholder="2025.06" /></Field>
            </div>
            <Toggle label="至今" checked={item.current} onChange={(v) => commit((d) => { const t = d.experience.find((i) => i.id === item.id); if (t) t.current = v })} />
            <div className="sub-heading">职责与量化成果</div>
            <BulletsEditor items={item.bullets} onChange={(v) => commit((d) => { const t = d.experience.find((i) => i.id === item.id); if (t) t.bullets = v })} />
          </SubCard>
        )}
      />
      <AddButton onClick={() => commit((d) => { d.experience.push({ id: uid(), company: '', role: '', location: '', start: '', end: '', current: true, kind: '', bullets: [''] }) })}>添加工作经历</AddButton>
    </>
  )
}

function ProjectsForm() {
  const items = useResumeStore((s) => s.resume.projects)
  const commit = useResumeStore((s) => s.commit)
  return (
    <>
      <SortableList
        items={items}
        onReorder={(from, to) => commit((d) => {
          const [moved] = d.projects.splice(from, 1)
          d.projects.splice(to, 0, moved)
        })}
        renderItem={(item: ProjectItem) => (
          <SubCard title={item.name || '新项目'} onRemove={() => commit((d) => { d.projects = d.projects.filter((i) => i.id !== item.id) })}>
            <div className="form-grid">
              <Field label="项目名称"><TextInput value={item.name} onChange={(v) => commit((d) => { const t = d.projects.find((i) => i.id === item.id); if (t) t.name = v })} /></Field>
              <Field label="担任角色"><TextInput value={item.role} onChange={(v) => commit((d) => { const t = d.projects.find((i) => i.id === item.id); if (t) t.role = v })} /></Field>
              <Field label="开始"><TextInput value={item.start} onChange={(v) => commit((d) => { const t = d.projects.find((i) => i.id === item.id); if (t) t.start = v })} placeholder="2023.01" /></Field>
              <Field label="结束"><TextInput value={item.end} onChange={(v) => commit((d) => { const t = d.projects.find((i) => i.id === item.id); if (t) t.end = v })} placeholder="至今" /></Field>
              <Field label="项目链接"><TextInput value={item.url} onChange={(v) => commit((d) => { const t = d.projects.find((i) => i.id === item.id); if (t) t.url = v })} placeholder="https://github.com/..." /></Field>
            </div>
            <Field label="技术栈（逗号分隔）"><TextInput value={item.stack.join(', ')} onChange={(v) => commit((d) => { const t = d.projects.find((i) => i.id === item.id); if (t) t.stack = v.split(/[,，]/).map((s) => s.trim()).filter(Boolean) })} placeholder="React, TypeScript, Node.js" /></Field>
            <BulletsEditor items={item.bullets} onChange={(v) => commit((d) => { const t = d.projects.find((i) => i.id === item.id); if (t) t.bullets = v })} />
          </SubCard>
        )}
      />
      <AddButton onClick={() => commit((d) => { d.projects.push({ id: uid(), name: '', role: '', start: '', end: '', url: '', stack: [], bullets: [''] }) })}>添加项目</AddButton>
    </>
  )
}

function EducationForm() {
  const items = useResumeStore((s) => s.resume.education)
  const commit = useResumeStore((s) => s.commit)
  return (
    <>
      <SortableList
        items={items}
        onReorder={(from, to) => commit((d) => {
          const [moved] = d.education.splice(from, 1)
          d.education.splice(to, 0, moved)
        })}
        renderItem={(item: EducationItem) => (
          <SubCard title={item.school || '新教育经历'} onRemove={() => commit((d) => { d.education = d.education.filter((i) => i.id !== item.id) })}>
            <div className="form-grid">
              <Field label="学校"><TextInput value={item.school} onChange={(v) => commit((d) => { const t = d.education.find((i) => i.id === item.id); if (t) t.school = v })} /></Field>
              <Field label="专业"><TextInput value={item.major} onChange={(v) => commit((d) => { const t = d.education.find((i) => i.id === item.id); if (t) t.major = v })} /></Field>
              <Field label="学历"><TextInput value={item.degree} onChange={(v) => commit((d) => { const t = d.education.find((i) => i.id === item.id); if (t) t.degree = v })} placeholder="本科 / 硕士" /></Field>
              <Field label="GPA / 排名"><TextInput value={item.gpa} onChange={(v) => commit((d) => { const t = d.education.find((i) => i.id === item.id); if (t) t.gpa = v })} /></Field>
              <Field label="开始"><TextInput value={item.start} onChange={(v) => commit((d) => { const t = d.education.find((i) => i.id === item.id); if (t) t.start = v })} placeholder="2015.09" /></Field>
              <Field label="结束"><TextInput value={item.end} onChange={(v) => commit((d) => { const t = d.education.find((i) => i.id === item.id); if (t) t.end = v })} placeholder="2019.06" /></Field>
            </div>
            <Field label="荣誉奖项（每行一条）"><TextArea rows={2} value={item.honors.join('\n')} onChange={(v) => commit((d) => { const t = d.education.find((i) => i.id === item.id); if (t) t.honors = v.split('\n').filter(Boolean) })} /></Field>
            <Field label="核心课程（每行一条）"><TextArea rows={2} value={item.courses.join('\n')} onChange={(v) => commit((d) => { const t = d.education.find((i) => i.id === item.id); if (t) t.courses = v.split('\n').filter(Boolean) })} /></Field>
          </SubCard>
        )}
      />
      <AddButton onClick={() => commit((d) => { d.education.push({ id: uid(), school: '', major: '', degree: '', start: '', end: '', gpa: '', honors: [], courses: [] }) })}>添加教育经历</AddButton>
    </>
  )
}

function SkillsForm() {
  const skills = useResumeStore((s) => s.resume.skills)
  const commit = useResumeStore((s) => s.commit)
  return (
    <>
      <Field label="展示方式">
        <Select value={skills.mode} onChange={(v) => commit((d) => { d.skills.mode = v })} options={[{ value: 'badge', label: '极简标签 Badge' }, { value: 'text', label: '纯文字列表' }]} />
      </Field>
      <SortableList
        items={skills.groups}
        onReorder={(from, to) => commit((d) => {
          const [moved] = d.skills.groups.splice(from, 1)
          d.skills.groups.splice(to, 0, moved)
        })}
        renderItem={(group: SkillGroup) => (
          <SubCard title={group.title || '新分组'} onRemove={() => commit((d) => { d.skills.groups = d.skills.groups.filter((g) => g.id !== group.id) })}>
            <Field label="分组名称"><TextInput value={group.title} onChange={(v) => commit((d) => { const t = d.skills.groups.find((g) => g.id === group.id); if (t) t.title = v })} placeholder="核心技术栈" /></Field>
            <Field label="技能项（逗号或换行分隔）"><TextArea rows={2} value={group.items.join(', ')} onChange={(v) => commit((d) => { const t = d.skills.groups.find((g) => g.id === group.id); if (t) t.items = v.split(/[,，\n]/).map((s) => s.trim()).filter(Boolean) })} /></Field>
          </SubCard>
        )}
      />
      <AddButton onClick={() => commit((d) => { d.skills.groups.push({ id: uid(), title: '', items: [] }) })}>添加技能分组</AddButton>
    </>
  )
}

function AwardsForm() {
  const items = useResumeStore((s) => s.resume.awards)
  const commit = useResumeStore((s) => s.commit)
  return (
    <>
      <SortableList
        items={items}
        onReorder={(from, to) => commit((d) => {
          const [moved] = d.awards.splice(from, 1)
          d.awards.splice(to, 0, moved)
        })}
        renderItem={(item: AwardItem) => (
          <SubCard title={item.title || '新奖项'} onRemove={() => commit((d) => { d.awards = d.awards.filter((i) => i.id !== item.id) })}>
            <div className="form-grid">
              <Field label="名称"><TextInput value={item.title} onChange={(v) => commit((d) => { const t = d.awards.find((i) => i.id === item.id); if (t) t.title = v })} /></Field>
              <Field label="颁发机构"><TextInput value={item.issuer} onChange={(v) => commit((d) => { const t = d.awards.find((i) => i.id === item.id); if (t) t.issuer = v })} /></Field>
              <Field label="时间"><TextInput value={item.date} onChange={(v) => commit((d) => { const t = d.awards.find((i) => i.id === item.id); if (t) t.date = v })} placeholder="2024.04" /></Field>
              <Field label="备注"><TextInput value={item.note} onChange={(v) => commit((d) => { const t = d.awards.find((i) => i.id === item.id); if (t) t.note = v })} /></Field>
            </div>
          </SubCard>
        )}
      />
      <AddButton onClick={() => commit((d) => { d.awards.push({ id: uid(), title: '', issuer: '', date: '', note: '' }) })}>添加奖项 / 证书</AddButton>
    </>
  )
}

function LanguagesForm() {
  const items = useResumeStore((s) => s.resume.languages)
  const commit = useResumeStore((s) => s.commit)
  return (
    <>
      <SortableList
        items={items}
        onReorder={(from, to) => commit((d) => {
          const [moved] = d.languages.splice(from, 1)
          d.languages.splice(to, 0, moved)
        })}
        renderItem={(item: LanguageItem) => (
          <SubCard title={item.name || '新语言'} onRemove={() => commit((d) => { d.languages = d.languages.filter((i) => i.id !== item.id) })}>
            <div className="form-grid">
              <Field label="语言"><TextInput value={item.name} onChange={(v) => commit((d) => { const t = d.languages.find((i) => i.id === item.id); if (t) t.name = v })} /></Field>
              <Field label="熟练度"><TextInput value={item.level} onChange={(v) => commit((d) => { const t = d.languages.find((i) => i.id === item.id); if (t) t.level = v })} placeholder="流利 / Native" /></Field>
            </div>
          </SubCard>
        )}
      />
      <AddButton onClick={() => commit((d) => { d.languages.push({ id: uid(), name: '', level: '' }) })}>添加语言</AddButton>
    </>
  )
}

function CustomForm() {
  const sections = useResumeStore((s) => s.resume.customSections)
  const commit = useResumeStore((s) => s.commit)
  return (
    <>
      <SortableList
        items={sections}
        onReorder={(from, to) => commit((d) => {
          const [moved] = d.customSections.splice(from, 1)
          d.customSections.splice(to, 0, moved)
        })}
        renderItem={(section: CustomSection) => (
          <SubCard title={section.title || '自定义模块'} onRemove={() => commit((d) => { d.customSections = d.customSections.filter((s) => s.id !== section.id) })}>
            <Field label="模块标题"><TextInput value={section.title} onChange={(v) => commit((d) => { const t = d.customSections.find((s) => s.id === section.id); if (t) t.title = v })} placeholder="开源贡献 / 发表论文" /></Field>
            <SortableList
              items={section.entries}
              onReorder={(from, to) => commit((d) => {
                const t = d.customSections.find((s) => s.id === section.id)
                if (t) { const [moved] = t.entries.splice(from, 1); t.entries.splice(to, 0, moved) }
              })}
              renderItem={(entry) => (
                <SubCard title={entry.title || '新条目'} onRemove={() => commit((d) => { const t = d.customSections.find((s) => s.id === section.id); if (t) t.entries = t.entries.filter((e) => e.id !== entry.id) })}>
                  <div className="form-grid">
                    <Field label="标题"><TextInput value={entry.title} onChange={(v) => commit((d) => { const e = d.customSections.find((s) => s.id === section.id)?.entries.find((x) => x.id === entry.id); if (e) e.title = v })} /></Field>
                    <Field label="副标题"><TextInput value={entry.subtitle} onChange={(v) => commit((d) => { const e = d.customSections.find((s) => s.id === section.id)?.entries.find((x) => x.id === entry.id); if (e) e.subtitle = v })} /></Field>
                    <Field label="时间"><TextInput value={entry.date} onChange={(v) => commit((d) => { const e = d.customSections.find((s) => s.id === section.id)?.entries.find((x) => x.id === entry.id); if (e) e.date = v })} /></Field>
                    <Field label="链接"><TextInput value={entry.url} onChange={(v) => commit((d) => { const e = d.customSections.find((s) => s.id === section.id)?.entries.find((x) => x.id === entry.id); if (e) e.url = v })} /></Field>
                  </div>
                  <BulletsEditor items={entry.bullets} onChange={(v) => commit((d) => { const e = d.customSections.find((s) => s.id === section.id)?.entries.find((x) => x.id === entry.id); if (e) e.bullets = v })} />
                </SubCard>
              )}
            />
            <AddButton onClick={() => commit((d) => {
              const t = d.customSections.find((s) => s.id === section.id)
              if (t) t.entries.push({ id: uid(), title: '', subtitle: '', date: '', url: '', bullets: [''] })
            })}>添加条目</AddButton>
          </SubCard>
        )}
      />
      <AddButton onClick={() => commit((d) => { d.customSections.push({ id: uid(), title: '', entries: [] }) })}>添加自定义模块</AddButton>
    </>
  )
}

const FORMS: Record<SectionKey, () => JSX.Element> = {
  summary: SummaryForm,
  experience: ExperienceForm,
  projects: ProjectsForm,
  education: EducationForm,
  skills: SkillsForm,
  awards: AwardsForm,
  languages: LanguagesForm,
  custom: CustomForm
}

export default function ContentEditor({ focusKey }: { focusKey: SectionKey | null }) {
  const sections = useResumeStore((s) => s.resume.sections)
  const toggleSection = useResumeStore((s) => s.toggleSection)
  const reorderSections = useResumeStore((s) => s.reorderSections)
  const resume = useResumeStore((s) => s.resume)
  const [open, setOpen] = useState<SectionKey | 'personal' | null>('personal')

  useEffect(() => {
    if (focusKey) setOpen(focusKey)
  }, [focusKey])

  function metaFor(key: SectionKey): string | undefined {
    switch (key) {
      case 'experience': return `${resume.experience.length} 段`
      case 'projects': return `${resume.projects.length} 个`
      case 'education': return `${resume.education.length} 段`
      case 'skills': return `${resume.skills.groups.length} 组`
      case 'awards': return `${resume.awards.length} 项`
      case 'languages': return `${resume.languages.length} 门`
      case 'custom': return `${resume.customSections.length} 个`
      default: return undefined
    }
  }

  return (
    <div className="editor-panel-inner">
      <div className="panel-intro">
        <h2>内容编辑</h2>
        <p>拖动左侧手柄调整模块顺序；点击眼睛图标控制显示。所有修改实时保存到本机。</p>
      </div>

      <section className={`editor-card ${open === 'personal' ? 'editor-card--open' : ''}`} id="editor-personal">
        <div className="editor-card-header">
          <span className="editor-card-icon"><User size={15} /></span>
          <button type="button" className="editor-card-title" onClick={() => setOpen('personal')}><span>基本信息</span><small>必填</small></button>
        </div>
        {open === 'personal' && <div className="editor-card-body"><PersonalForm /></div>}
      </section>

      <SortableList
        items={sections.map((section) => ({ id: section.key, ...section }))}
        onReorder={(from, to) => reorderSections(from, to)}
        renderItem={(section: SectionState & { id: string }) => {
          const Form = FORMS[section.key]
          const isOpen = open === section.key
          return (
            <SectionCard
              id={section.key}
              title={SECTION_LABELS[section.key].zh}
              icon={ICONS[section.key]}
              meta={metaFor(section.key)}
              open={isOpen}
              onToggle={() => setOpen(isOpen ? null : section.key)}
              visible={section.visible}
              onToggleVisible={() => toggleSection(section.key)}
            >
              <Form />
            </SectionCard>
          )
        }}
      />
    </div>
  )
}
