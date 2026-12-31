import fs from 'node:fs'
import path from 'node:path'
import { t2s } from './sources.mjs'

const CN_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九']
function cnNum(n) {
  if (n <= 10) return n === 10 ? '十' : CN_DIGITS[n]
  if (n < 20) return '十' + (n % 10 ? CN_DIGITS[n % 10] : '')
  if (n < 100) {
    const tens = Math.floor(n / 10)
    const ones = n % 10
    return CN_DIGITS[tens] + '十' + (ones ? CN_DIGITS[ones] : '')
  }
  if (n === 100) return '一百'
  return String(n)
}

export const HC_TXT_NOVELS = [
  { slug: 'rulin-waishi', dir: '儒林外史', unit: '回', expect: 55 },
  { slug: 'fengshen-yanyi', dir: '封神演义', unit: '回', expect: 100 },
  { slug: 'yushi-mingyan', dir: '喻世明言', unit: '卷', expect: 40 },
  { slug: 'jingshi-tongyan', dir: '警世通言', unit: '卷', expect: 40 },
  { slug: 'xingshi-hengyan', dir: '醒世恒言', unit: '卷', expect: 40 },
  { slug: 'chuke-paian', dir: '初刻拍案惊奇', unit: '卷', expect: 39 },
  { slug: 'erke-paian', dir: '二刻拍案惊奇', unit: '卷', expect: 40 },
]

function cleanLine(s) {
  return t2s(String(s).replace(/^﻿/, '').trim())
    .replace(/[\uE000-\uF8FF]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

export function parseHcTxtNovels(sourcesRoot) {
  const out = {}
  for (const spec of HC_TXT_NOVELS) {
    const dirPath = path.join(sourcesRoot, 'hc', spec.dir)
    const files = fs.readdirSync(dirPath).filter(f => f.endsWith('.txt')).sort()
    const chapters = []
    for (const f of files) {
      const numPrefix = Number((f.match(/^\d+/) || ['0'])[0])
      const raw = fs.readFileSync(path.join(dirPath, f), 'utf8')
      const lines = raw.split(/\r?\n/)
      const head = cleanLine(lines[0] || '')
      let title
      let sub
      if (head.includes('：')) {
        const [h, ...rest] = head.split('：')
        title = h.trim()
        sub = rest.join('：').trim()
      } else {
        const sp = head.indexOf(' ')
        const rest = sp > 0 ? head.slice(sp + 1).trim() : ''
        title = head.split(/\s+/)[0]
        sub = rest
      }
      if (spec.unit === '卷') title = `第${cnNum(numPrefix)}卷`
      else if (numPrefix > 0) title = `第${cnNum(numPrefix)}回`
      if (sub.length % 2 === 0 && sub.slice(0, sub.length / 2) === sub.slice(sub.length / 2)) {
        sub = sub.slice(0, sub.length / 2)
      }
      const blocks = []
      for (const line of lines.slice(1)) {
        const t = cleanLine(line)
        if (!t) continue
        blocks.push({ t: 'p', x: t.replace(/\?/g, '□') })
      }
      chapters.push({ title, sub, blocks })
    }
    if (chapters.length !== spec.expect) {
      throw new Error(`${spec.slug}: expected ${spec.expect} chapters, got ${chapters.length}`)
    }
    out[spec.slug] = chapters
  }
  return out
}
