import type { ReactNode } from 'react'
import type { ResumeData, SectionKey } from '../../types/resume'
import { SECTION_LABELS } from '../../types/resume'
import { Bullets, DateRange, paperStyle, RichText, SafeLink, SectionHeader, Tag } from './primitives'

/** 模板 2：现代科技 · 硅谷大厂风。清爽单栏、主题色竖线、微标签。 */
export default function ModernTech({ resume }: { resume: ResumeData }) {
  const { personal } = resume
  const titleOf = (key: SectionKey) => key === 'custom' ? (resume.customSections[0]?.title || SECTION_LABELS.custom.zh) : SECTION_LABELS[key].zh

  const block = (key: SectionKey): ReactNode => {
    switch (key) {
      case 'summary':
        if (!resume.summary.text.trim()) return null
        return (
          <div className="modern-summary">
            {resume.summary.tagline && <p className="modern-tagline">{resume.summary.tagline}</p>}
            <RichText value={resume.summary.text} />
          </div>
        )
      case 'experience':
        if (!resume.experience.length) return null
        return (
          <div className="modern-timeline">
            {resume.experience.map((item) => (
              <article className="resume-entry modern-entry" key={item.id}>
                <div className="modern-dot" aria-hidden="true" />
                <div className="entry-head">
                  <div className="entry-title"><strong>{item.role}</strong><span className="entry-sep"> · </span>{item.company}</div>
                  <DateRange start={item.start} end={item.end} current={item.current} className="entry-date" />
                </div>
                <div className="entry-meta">{[item.location, item.kind].filter(Boolean).join(' · ')}</div>
                <Bullets items={item.bullets} />
              </article>
            ))}
          </div>
        )
      case 'projects':
        if (!resume.projects.length) return null
        return (
          <div className="modern-grid">
            {resume.projects.map((item) => (
              <article className="resume-entry modern-card" key={item.id}>
                <div className="entry-head">
                  <div className="entry-title"><strong>{item.name}</strong>{item.role && <span className="entry-sub"> / {item.role}</span>}</div>
                  <DateRange start={item.start} end={item.end} className="entry-date" />
                </div>
                <Bullets items={item.bullets} />
                <div className="modern-tags">
                  {item.stack.map((tech, index) => <Tag key={index}>{tech}</Tag>)}
                </div>
                {item.url && <div className="modern-link"><SafeLink href={item.url} arrow>{item.url}</SafeLink></div>}
              </article>
            ))}
          </div>
        )
      case 'education':
        if (!resume.education.length) return null
        return (
          <div className="modern-grid">
            {resume.education.map((item) => (
              <article className="resume-entry modern-card" key={item.id}>
                <div className="entry-head">
                  <div className="entry-title"><strong>{item.school}</strong>{item.degree && <span className="entry-sub"> · {item.degree}</span>}</div>
                  <DateRange start={item.start} end={item.end} className="entry-date" />
                </div>
                <div className="entry-meta">{[item.major, item.gpa].filter(Boolean).join(' · ')}</div>
                {item.honors.length > 0 && <Bullets items={item.honors} marker="—" />}
                {item.courses.length > 0 && <div className="modern-tags">{item.courses.map((c, i) => <Tag key={i}>{c}</Tag>)}</div>}
              </article>
            ))}
          </div>
        )
      case 'skills':
        if (!resume.skills.groups.length) return null
        return (
          <div className="modern-skills">
            {resume.skills.groups.map((group) => group.items.length > 0 && (
              <div className="modern-skill-row" key={group.id}>
                <span className="modern-skill-title">{group.title}</span>
                <span className="modern-tags">
                  {group.items.map((item, index) => resume.skills.mode === 'badge'
                    ? <Tag key={index}>{item}</Tag>
                    : <span key={index} className="modern-skill-plain">{item}</span>)}
                </span>
              </div>
            ))}
          </div>
        )
      case 'awards':
        if (!resume.awards.length) return null
        return (
          <div className="modern-grid">
            {resume.awards.map((item) => (
              <article className="resume-entry modern-card" key={item.id}>
                <div className="entry-head"><div className="entry-title"><strong>{item.title}</strong></div><DateRange start={item.date} end="" className="entry-date" /></div>
                <div className="entry-meta">{[item.issuer, item.note].filter(Boolean).join(' · ')}</div>
              </article>
            ))}
          </div>
        )
      case 'languages':
        if (!resume.languages.length) return null
        return (
          <div className="modern-tags">
            {resume.languages.map((item) => <Tag key={item.id}>{item.name} · {item.level}</Tag>)}
          </div>
        )
      case 'custom':
        if (!resume.customSections.length) return null
        return (
          <div className="modern-grid">
            {resume.customSections.flatMap((section) => section.entries.map((entry) => (
              <article className="resume-entry modern-card" key={entry.id}>
                <div className="entry-head"><div className="entry-title"><strong>{entry.title}</strong>{entry.subtitle && <span className="entry-sub"> · {entry.subtitle}</span>}</div><DateRange start={entry.date} end="" className="entry-date" /></div>
                <Bullets items={entry.bullets} />
                {entry.url && <div className="modern-link"><SafeLink href={entry.url} arrow>{entry.url}</SafeLink></div>}
              </article>
            )))}
          </div>
        )
      default:
        return null
    }
  }

  const visible = resume.sections.filter((s) => s.visible).map((s) => ({ key: s.key, content: block(s.key) }))
    .filter((s) => s.content !== null)

  return (
    <div className="resume-page template-modern" style={paperStyle(resume)}>
      <header className="modern-header" data-section-key="personal">
        {personal.showAvatar && personal.avatar && (
          <img className={`modern-avatar avatar-${personal.avatarShape}`} src={personal.avatar} alt="" />
        )}
        <div className="modern-header-main">
          <h1 className="modern-name">{personal.name || '你的姓名'}</h1>
          {personal.headline && <p className="modern-headline">{personal.headline}</p>}
          <div className="modern-contacts">
            {[personal.phone, personal.email, personal.location].filter(Boolean).map((value, index) => (
              <span key={index}>{value}</span>
            ))}
            {personal.links.filter((link) => link.url.trim()).map((link) => (
              <SafeLink key={link.id} href={link.url}>{link.label}</SafeLink>
            ))}
          </div>
        </div>
      </header>

      {visible.map((section) => (
        <section className="resume-section modern-section" data-section-key={section.key} key={section.key}>
          <SectionHeader title={titleOf(section.key)} en={SECTION_LABELS[section.key].en} variant="bar" />
          {section.content}
        </section>
      ))}
    </div>
  )
}
