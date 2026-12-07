import type { ReactNode } from 'react'
import type { ResumeData, SectionKey } from '../../types/resume'
import { SECTION_LABELS } from '../../types/resume'
import { Bullets, DateRange, InlineList, paperStyle, RichText, SafeLink, SectionHeader, Tag } from './primitives'

/** 模板 3：瑞士网格 · 32% 冷灰侧栏 + 68% 主栏，基线严格对齐。 */
export default function SwissAsymmetric({ resume }: { resume: ResumeData }) {
  const { personal } = resume
  const sidebarKeys: SectionKey[] = ['education', 'skills', 'languages', 'awards']
  const titleOf = (key: SectionKey) => key === 'custom' ? (resume.customSections[0]?.title || SECTION_LABELS.custom.zh) : SECTION_LABELS[key].zh

  const block = (key: SectionKey): ReactNode => {
    switch (key) {
      case 'summary':
        if (!resume.summary.text.trim()) return null
        return (
          <div className="swiss-summary">
            {resume.summary.tagline && <p className="swiss-tagline">{resume.summary.tagline}</p>}
            <RichText value={resume.summary.text} />
          </div>
        )
      case 'experience':
        if (!resume.experience.length) return null
        return resume.experience.map((item) => (
          <article className="resume-entry swiss-entry" key={item.id}>
            <div className="entry-head">
              <div className="entry-title"><strong>{item.role}</strong></div>
              <DateRange start={item.start} end={item.end} current={item.current} className="entry-date" />
            </div>
            <div className="swiss-org">{item.company}{item.location && ` · ${item.location}`}{item.kind && ` · ${item.kind}`}</div>
            <Bullets items={item.bullets} />
          </article>
        ))
      case 'projects':
        if (!resume.projects.length) return null
        return resume.projects.map((item) => (
          <article className="resume-entry swiss-entry" key={item.id}>
            <div className="entry-head">
              <div className="entry-title"><strong>{item.name}</strong>{item.role && <span className="entry-sub"> · {item.role}</span>}</div>
              <DateRange start={item.start} end={item.end} className="entry-date" />
            </div>
            <Bullets items={item.bullets} />
            <div className="swiss-tags">{item.stack.map((tech, index) => <Tag key={index}>{tech}</Tag>)}</div>
            {item.url && <div className="swiss-link"><SafeLink href={item.url} arrow>{item.url}</SafeLink></div>}
          </article>
        ))
      case 'education':
        if (!resume.education.length) return null
        return resume.education.map((item) => (
          <article className="resume-entry swiss-side-entry" key={item.id}>
            <strong>{item.school}</strong>
            <div className="entry-sub">{item.degree} · {item.major}</div>
            <DateRange start={item.start} end={item.end} className="entry-date" />
            {item.gpa && <div className="entry-meta">{item.gpa}</div>}
            {item.honors.length > 0 && <div className="entry-meta"><InlineList items={item.honors} /></div>}
            {item.courses.length > 0 && <div className="entry-meta swiss-courses"><InlineList items={item.courses} separator=", " /></div>}
          </article>
        ))
      case 'skills':
        if (!resume.skills.groups.length) return null
        return resume.skills.groups.map((group) => group.items.length > 0 && (
          <div className="swiss-skill-group" key={group.id}>
            <h3>{group.title}</h3>
            {resume.skills.mode === 'badge'
              ? <div className="swiss-tags">{group.items.map((item, index) => <Tag key={index}>{item}</Tag>)}</div>
              : <div><InlineList items={group.items} separator=" · " /></div>}
          </div>
        ))
      case 'awards':
        if (!resume.awards.length) return null
        return resume.awards.map((item) => (
          <article className="resume-entry swiss-side-entry" key={item.id}>
            <strong>{item.title}</strong>
            {(item.issuer || item.note) && <div className="entry-sub">{[item.issuer, item.note].filter(Boolean).join(' · ')}</div>}
            <DateRange start={item.date} end="" className="entry-date" />
          </article>
        ))
      case 'languages':
        if (!resume.languages.length) return null
        return <div className="swiss-languages">{resume.languages.map((item) => (
          <div key={item.id}><span>{item.name}</span><span>{item.level}</span></div>
        ))}</div>
      case 'custom':
        if (!resume.customSections.length) return null
        return resume.customSections.flatMap((section) => section.entries.map((entry) => (
          <article className="resume-entry swiss-entry" key={entry.id}>
            <div className="entry-head">
              <div className="entry-title"><strong>{entry.title}</strong>{entry.subtitle && <span className="entry-sub"> · {entry.subtitle}</span>}</div>
              <DateRange start={entry.date} end="" className="entry-date" />
            </div>
            <Bullets items={entry.bullets} />
            {entry.url && <div className="swiss-link"><SafeLink href={entry.url} arrow>{entry.url}</SafeLink></div>}
          </article>
        )))
      default:
        return null
    }
  }

  const rendered = resume.sections.filter((s) => s.visible).map((s) => ({ key: s.key, content: block(s.key) }))
    .filter((s) => s.content !== null)
  const main = rendered.filter((s) => !sidebarKeys.includes(s.key))
  const side = rendered.filter((s) => sidebarKeys.includes(s.key))
  const render = (s: { key: SectionKey; content: ReactNode }, variant: 'main' | 'side') => (
    <section className="resume-section swiss-section" data-section-key={s.key} key={s.key}>
      <SectionHeader title={titleOf(s.key)} en={SECTION_LABELS[s.key].en} variant={variant === 'side' ? 'sidebar' : 'rule'} />
      {s.content}
    </section>
  )

  const contacts = [
    personal.phone, personal.email, personal.location,
    ...personal.links.filter((link) => link.url.trim()).map((link) => link.label)
  ].filter(Boolean)

  return (
    <div className="resume-page template-swiss" style={paperStyle(resume)}>
      <header className="swiss-header" data-section-key="personal">
        <div>
          {personal.showAvatar && personal.avatar && (
            <img className={`swiss-avatar avatar-${personal.avatarShape}`} src={personal.avatar} alt="" />
          )}
          <h1 className="swiss-name">{personal.name || '你的姓名'}</h1>
          {personal.headline && <p className="swiss-headline">{personal.headline}</p>}
        </div>
        <div className="swiss-header-index">CURRICULUM VITAE<br /><span>{new Date().getFullYear()}</span></div>
      </header>
      <div className="swiss-columns">
        <aside className="swiss-sidebar">
          <div className="swiss-contact-block" data-section-key="personal">
            {contacts.map((contact, index) => <div key={index}>{contact}</div>)}
          </div>
          {side.map((s) => render(s, 'side'))}
        </aside>
        <main className="swiss-main">{main.map((s) => render(s, 'main'))}</main>
      </div>
    </div>
  )
}
