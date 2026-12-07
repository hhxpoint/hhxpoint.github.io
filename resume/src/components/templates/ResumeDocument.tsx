import type { ResumeData } from '../../types/resume'
import ExecutiveClassic from './ExecutiveClassic'
import ModernTech from './ModernTech'
import SwissAsymmetric from './SwissAsymmetric'
import EditorialMinimalist from './EditorialMinimalist'

/** 模板调度：同一份数据，四种截然不同的印刷排版。 */
export default function ResumeDocument({ resume }: { resume: ResumeData }) {
  switch (resume.theme.template) {
    case 'modern':
      return <ModernTech resume={resume} />
    case 'swiss':
      return <SwissAsymmetric resume={resume} />
    case 'editorial':
      return <EditorialMinimalist resume={resume} />
    case 'executive':
    default:
      return <ExecutiveClassic resume={resume} />
  }
}
