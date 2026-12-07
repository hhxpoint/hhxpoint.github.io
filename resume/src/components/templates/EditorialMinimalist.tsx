import type { ReactNode } from 'react'
import type { ResumeData, SectionKey } from '../../types/resume'
import { SECTION_LABELS } from '../../types/resume'
import { Bullets, DateRange, InlineList, paperStyle, RichText, SafeLink, SectionHeader } from './primitives'

/** 模板 4：极简美学 · 高端杂志式衬线标题 + 不对称留白。 */
export default function EditorialMinimalist({ resume }: { resume: ResumeData }) {
  const { personal } = resume
  const titleOf = (key: SectionKey) => key === 'custom' ? (resume.customSections[0]?.title || SECTION_LABELS.custom.zh) : SECTION_LABELS[key].zh

  const block = (key: SectionKey): ReactNode => {
    switch (key) {
      case 'summary':
        if (!resume.summary.text.trim()) return null
        return (
          <div className="editorial-summary">
            {resume.summary.tagline && <p className="editorial-tagline">“{resume.summary.tagline}”</p>}
            <RichText value={resume.summary.text} />
          </div>
        )
      case 'experience':
        if (!resume.experience.length) return null
        return resume.experience.map((item) => (
          <article className="resume-entry editorial-entry" key={item.id}>
            <div className="editorial-entry-left">
              <DateRange start={item.start} end={item.end} current={item.current} className="entry-date" />
              {item.location && <div className="entry-meta">{item.location}</div>}
            </div>
            <div className="editorial-entry-right">
              <h3>{item.role}<span className="entry-sub"> — {item.company}</span></h3>
              {item.kind && <div className="entry-meta entry-kind">{item.kind}</div>}
              <Bullets items={item.bullets} marker="—" />
            </div>
          </article>
        ))
      case 'projects':
        if (!resume.projects.length) return null
        return resume.projects.map((item) => (
          <article className="resume-entry editorial-entry" key={item.id}>
            <div className="editorial-entry-left">
              <DateRange start={item.start} end={item.end} className="entry-date" />
            </div>
            <div className="editorial-entry-right">
              <h3>
                {item.name}
                {item.url && <SafeLink href={item.url} className="editorial-arrow" arrow> </SafeLink>}
              </h3>
              {item.role && <div className="entry-meta entry-kind">{item.role}</div>}
              <Bullets items={item.bullets} marker="—" />
              {item.stack.length > 0 && <div className="editorial-stack"><InlineList items={item.stack} separator=" · " /></div>}
            </div>
          </article>
        ))
      case 'education':
        if (!resume.education.length) return null
        return resume.education.map((item) => (
          <article className="resume-entry editorial-entry" key={item.id}>
            <div className="editorial-entry-left"><DateRange start={item.start} end={item.end} className="entry-date" /></div>
            <div className="editorial-entry-right">
              <h3>{item.school}<span className="entry-sub"> — {item.major}</span></h3>
              <div className="entry-meta entry-kind">{[item.degree, item.gpa].filter(Boolean).join(' · ')}</div>
              {item.honors.length > 0 && <Bullets items={item.honors} marker="—" />}
              {item.courses.length > 0 && <div className="editorial-stack"><InlineList items={item.courses} separator=" · " /></div>}
            </div>
          </article>
        ))
      case 'skills':
        if (!resume.skills.groups.length) return null
        return (
          <div className="editorial-skills">
            {resume.skills.groups.map((group) => group.items.length > 0 && (
              <div key={group.id}><h4>{group.title}</h4><p><InlineList items={group.items} separator=" / " /></p></div>
            ))}
          </div>
        )
      case 'awards':
        if (!resume.awards.length) return null
        return resume.awards.map((item) => (
          <article className="resume-entry editorial-entry" key={item.id}>
            <div className="editorial-entry-left"><DateRange start={item.date} end="" className="entry-date" /></div>
            <div className="editorial-entry-right"><h3>{item.title}</h3><div className="entry-meta entry-kind">{[item.issuer, item.note].filter(Boolean).join(' · ')}</div></div>
          </article>
        ))
      case 'languages':
        if (!resume.languages.length) return null
        return <div className="editorial-skills"><p><InlineList items={resume.languages.map((l) => `${l.name} ${l.level}`)} separator=" · " /></p></div>
      case 'custom':
        if (!resume.customSections.length) return null
        return resume.customSections.flatMap((section) => section.entries.map((entry) => (
          <article className="resume-entry editorial-entry" key={entry.id}>
            <div className="editorial-entry-left"><DateRange start={entry.date} end="" className="entry-date" /></div>
            <div className="editorial-entry-right">
              <h3>{entry.title}{entry.subtitle && <span className="entry-sub"> — {entry.subtitle}</span>}</h3>
              <Bullets items={entry.bullets} marker="—" />
              {entry.url && <SafeLink href={entry.url} className="editorial-link" arrow>{entry.url}</SafeLink>}
            </div>
          </article>
        )))
      default:
        return null
    }
  }

  const visible = resume.sections.filter((s) => s.visible).map((s) => ({ key: s.key, content: block(s.key) }))
    .filter((s) => s.content !== null)

  return (
    <div className="resume-page template-editorial" style={paperStyle(resume)}>
      <header className="editorial-header" data-section-key="personal">
        <div className="editorial-header-left">
          {personal.showAvatar && personal.avatar && (
            <img className={`editorial-avatar avatar-${personal.avatarShape}`} src={personal.avatar} alt="" />
          )}
          <h1 className="editorial-name">{personal.name || '你的姓名'}</h1>
          {personal.headline && <p className="editorial-headline">{personal.headline}</p>}
        </div>
        <div className="editorial-contact">
          {[personal.phone, personal.email, personal.location].filter(Boolean).map((value, index) => <div key={index}>{value}</div>)}
          {personal.links.filter((link) => link.url.trim()).map((link) => <div key={link.id}><SafeLink href={link.url}>{link.label}</SafeLink></div>)}
        </div>
      </header>
      <div className="editorial-rule" />

      {visible.map((section) => (
        <section className="resume-section editorial-section" data-section-key={section.key} key={section.key}>
          <SectionHeader title={titleOf(section.key)} en={SECTION_LABELS[section.key].en} variant="serif" />
          {section.content}
        </section>
      ))}
    </div>
  )
}
