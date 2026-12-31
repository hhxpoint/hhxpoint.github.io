import { parseHcClassics } from './hc-classics.mjs'
import { parseZhModernExtra } from './zh-modern-extra.mjs'
import { parsePgZhClassics } from './pg-zh-classics.mjs'
import { parsePgZhNovels } from './pg-zh-novels.mjs'
import { parseHcTxtNovels } from './hc-txt-novels.mjs'
import { parseZhuPlays } from './zhu-plays.mjs'
import { parsePgEnBooks } from './pg-en-books.mjs'

export function buildExtraChapters(sourcesRoot) {
  const map = {}
  Object.assign(map, parseHcClassics(sourcesRoot))
  const modern = parseZhModernExtra(sourcesRoot)
  // 《落花生》底本为许地山散文选集，与《空山灵雨》大量重篇，不单列
  delete modern.luohuasheng
  // 《空山灵雨》底本末后附四篇非本集讲演/论文，截去该段只留散文小品
  const cutTitle = '造成伟大民族的条件——对北京大学学生讲'
  for (const c of modern.kongshanlingyu || []) {
    const cut = c.blocks.findIndex(b => b.t === 'h' && b.x === cutTitle)
    if (cut >= 0) {
      c.blocks = c.blocks.slice(0, cut)
      if (c.tocChildren) c.tocChildren = c.tocChildren.filter(x => x !== cutTitle)
      c.sub = (c.tocChildren || []).slice(0, 2).join(' · ')
    }
    for (const b of c.blocks) {
      if (typeof b.x === 'string') b.x = b.x.replace(/\?/g, '？')
      if (Array.isArray(b.lines)) b.lines = b.lines.map(l => l.replace(/\?/g, '？'))
    }
  }
  Object.assign(map, modern)
  Object.assign(map, parsePgZhClassics(sourcesRoot))
  Object.assign(map, parsePgZhNovels(sourcesRoot))
  Object.assign(map, parseHcTxtNovels(sourcesRoot))
  Object.assign(map, parseZhuPlays(sourcesRoot))
  Object.assign(map, parsePgEnBooks(sourcesRoot))

  // 无显式 tocChildren 但含小标题 h 的章，补 h 标题作目录子项（不超过阅读器 120 条上限）
  for (const chapters of Object.values(map)) {
    for (const c of chapters) {
      if (!c.tocChildren) {
        const hs = c.blocks.filter(b => b.t === 'h').map(b => b.x)
        if (hs.length && hs.length <= 120) c.tocChildren = hs
      }
      if (!c.sub && c.tocChildren && c.tocChildren.length) {
        c.sub = c.tocChildren.slice(0, 2).join(' · ')
      }
    }
  }
  return map
}
