import { useState } from 'react'
import { Paintbrush, PenLine } from 'lucide-react'
import type { SectionKey } from '../../types/resume'
import ContentEditor from './ContentEditor'
import AppearanceEditor from './AppearanceEditor'

export default function EditorPanel({ focusKey }: { focusKey: SectionKey | null }) {
  const [tab, setTab] = useState<'content' | 'appearance'>('content')

  return (
    <aside className="editor-panel no-print">
      <div className="editor-tabs">
        <button type="button" className={tab === 'content' ? 'active' : ''} onClick={() => setTab('content')}>
          <PenLine size={15} /> 内容编辑
        </button>
        <button type="button" className={tab === 'appearance' ? 'active' : ''} onClick={() => setTab('appearance')}>
          <Paintbrush size={15} /> 外观与排版
        </button>
      </div>
      <div className="editor-scroll">
        {tab === 'content' ? <ContentEditor focusKey={focusKey} /> : <AppearanceEditor />}
      </div>
    </aside>
  )
}
