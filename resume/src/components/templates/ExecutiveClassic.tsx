import type { ReactNode } from 'react'
import type { ResumeData, SectionKey } from '../../types/resume'
import { SECTION_LABELS } from '../../types/resume'
import { Bullets, DateRange, InlineList, paperStyle, RichText, SafeLink, SectionHeader } from './primitives'

/** 模板 1：精英经典 · 哈佛 / MBB 风格。单栏、高信息密度、ATS 友好。 */
export default function ExecutiveClassic({ resume }: { resume: ResumeData }) {
  const { personal, sections } = resume
  const titleOf = (key: SectionKey) => {
    const custom = key === 'custom' ? resume.customSections[0] : undefined
    return custom?.title || SECTION_LABELS[key].zh
  }

  const block = (key: SectionKey): ReactNode => {
    switch (key) {
      case 'summary':
        if (!resume.summary.text.trim()) return null
        return <RichText value={resume.summary.text} className="exec-summary" />
      case 'experience':
        if (!resume.experience.length) return null
        return (
          <div className="exec-entries">
            {resume.experience.map((item) => (
              <article className="resume-entry" key={item.id}>
                <div className="entry-head">
                  <div className="entry-title">
                    <strong>{item.company}</strong><span className="entry-sep"> · </span>{item.role}
                    {item.kind && <span className="entry-kind">｜{item.kind}</span>}
                  </div>
                  <DateRange start={item.start} end={item.end} current={item.current} className="entry-date" />
                </div>
                {item.location && <div className="entry-meta">{item.location}</div>}
                <Bullets items={item.bullets} />
              </article>
            ))}
          </div>
        )
      case 'projects':
        if (!resume.projects.length) return null
        return (
          <div className="exec-entries">
            {resume.projects.map((item) => (
              <article className="resume-entry" key={item.id}>
                <div className="entry-head">
                  <div className="entry-title">
                    <strong>{item.name}</strong>
                    {item.role && <><span className="entry-sep"> · </span>{item.role}</>}
                  </div>
                  <DateRange start={item.start} end={item.end} className="entry-date" />
                </div>
                {item.url && <div className="entry-meta"><SafeLink href={item.url}>{item.url}</SafeLink></div>}
                <Bullets items={item.bullets} />
                {item.stack.length > 0 && (
                  <div className="entry-stack"><InlineList items={item.stack} separator="  /  " /></div>
                )}
              </article>
            ))}
          </div>
        )
      case 'education':
        if (!resume.education.length) return null
        return (
          <div className="exec-entries">
            {resume.education.map((item) => (
              <article className="resume-entry" key={item.id}>
                <div className="entry-head">
                  <div className="entry-title">
                    <strong>{item.school}</strong>
                    {item.major && <><span className="entry-sep"> · </span>{item.major}</>}
                    {item.degree && <span className="entry-kind">｜{item.degree}</span>}
                  </div>
                  <DateRange start={item.start} end={item.end} className="entry-date" />
                </div>
                {(item.gpa || item.honors.length > 0) && (
                  <div className="entry-meta">
                    {item.gpa && <span>{item.gpa}</span>}
                    {item.gpa && item.honors.length > 0 && ' · '}
                    <InlineList items={item.honors} />
                  </div>
                )}
                {item.courses.length > 0 && <div className="entry-stack"><InlineList items={item.courses} /></div>}
              </article>
            ))}
          </div>
        )
      case 'skills':
        if (!resume.skills.groups.length) return null
        return (
          <div className="exec-skills">
            {resume.skills.groups.map((group) => group.items.length > 0 && (
              <p key={group.id}><strong>{group.title}：</strong><InlineList items={group.items} /></p>
            ))}
          </div>
        )
      case 'awards':
        if (!resume.awards.length) return null
        return (
          <div className="exec-entries exec-entries--tight">
            {resume.awards.map((item) => (
              <article className="resume-entry entry-row" key={item.id}>
                <strong>{item.title}</strong>
                <span>{item.issuer}{item.note && ` · ${item.note}`}</span>
                <DateRange start={item.date} end="" className="entry-date" />
              </article>
            ))}
          </div>
        )
      case 'languages':
        if (!resume.languages.length) return null
        return (
          <div className="exec-skills">
            <p><InlineList items={resume.languages.map((l) => `${l.name}（${l.level}）`)} /></p>
          </div>
        )
      case 'custom':
        if (!resume.customSections.length) return null
        return (
          <div className="exec-entries">
            {resume.customSections.flatMap((section) => section.entries.map((entry) => (
              <article className="resume-entry" key={entry.id}>
                <div className="entry-head">
                  <div className="entry-title">
                    <strong>{entry.title}</strong>
                    {entry.subtitle && <><span className="entry-sep"> · </span>{entry.subtitle}</>}
                  </div>
                  <DateRange start={entry.date} end="" className="entry-date" />
                </div>
                {entry.url && <div className="entry-meta"><SafeLink href={entry.url}>{entry.url}</SafeLink></div>}
                <Bullets items={entry.bullets} />
              </article>
            )))}
          </div>
        )
      default:
        return null
    }
  }

  const visible = sections.filter((s) => s.visible).map((s) => ({ key: s.key, content: block(s.key) }))
    .filter((s) => s.content !== null)

  const contacts = [
    personal.phone, personal.email, personal.location,
    ...personal.links.filter((link) => link.url.trim()).map((link) => link.label)
  ].filter(Boolean)

  return (
    <div className="resume-page template-executive" style={paperStyle(resume)}>
      <header className="exec-header" data-section-key="personal">
        <h1 className="exec-name">{personal.name || '你的姓名'}</h1>
        {personal.headline && <p className="exec-headline">{personal.headline}</p>}
        {contacts.length > 0 && (
          <p className="exec-contacts">
            {contacts.map((contact, index) => (
              <span key={index}>{index > 0 && <span className="contact-sep"> | </span>}{contact}</span>
            ))}
          </p>
        )}
      </header>

      {visible.map((section) => (
        <section className="resume-section exec-section" data-section-key={section.key} key={section.key}>
          <SectionHeader title={titleOf(section.key)} en={SECTION_LABELS[section.key].en} variant="rule" align="center" />
          {section.content}
        </section>
      ))}
    </div>
  )
}
