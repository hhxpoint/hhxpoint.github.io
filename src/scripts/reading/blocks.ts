import type { Block, Fragment } from '../../types/reading'

export function blockLength(b: Block): number {
  return b.t === 'v' ? b.lines.length : b.x.length
}

export function blockPlainText(b: Block): string {
  if (b.t === 'v') return [b.title, b.by, ...b.lines].filter(Boolean).join('\n')
  if (b.t === 'd') return `${b.s}：${b.x}`
  return b.x
}

export function renderFragment(frag: Fragment, blocks: Block[]): HTMLElement {
  const b = blocks[frag.b]
  if (!b) {
    const d = document.createElement('p')
    d.className = 'rd-p'
    return d
  }
  switch (b.t) {
    case 'title': {
      const wrap = document.createElement('header')
      wrap.className = 'rd-chaphead'
      const h1 = document.createElement('h1')
      h1.className = 'rd-chaptitle'
      h1.textContent = b.x.slice(frag.start, frag.end)
      wrap.appendChild(h1)
      if (b.sub && frag.start === 0) {
        const sub = document.createElement('p')
        sub.className = 'rd-chapsub'
        sub.textContent = b.sub
        wrap.appendChild(sub)
      }
      const rule = document.createElement('div')
      rule.className = 'rd-chaprule'
      rule.setAttribute('aria-hidden', 'true')
      rule.innerHTML = '<span></span><i></i><span></span>'
      wrap.appendChild(rule)
      return wrap
    }
    case 'h': {
      const h = document.createElement('h2')
      h.className = 'rd-h'
      h.textContent = b.x.slice(frag.start, frag.end)
      return h
    }
    case 'n': {
      const n = document.createElement('div')
      n.className = 'rd-n'
      n.textContent = b.x.slice(frag.start, frag.end)
      return n
    }
    case 'q': {
      const q = document.createElement('div')
      q.className = 'rd-q'
      q.textContent = b.x.slice(frag.start, frag.end)
      return q
    }
    case 'd': {
      const d = document.createElement('div')
      d.className = 'rd-d'
      if (frag.start === 0) {
        const s = document.createElement('span')
        s.className = 'rd-spk'
        s.textContent = b.s
        d.appendChild(s)
      }
      const x = document.createElement('span')
      x.className = 'rd-dtxt'
      x.textContent = b.x.slice(frag.start, frag.end)
      d.appendChild(x)
      return d
    }
    case 'v': {
      const v = document.createElement('figure')
      v.className = 'rd-v'
      if (frag.start === 0 && (b.title || b.by)) {
        if (b.title) {
          const cap = document.createElement('figcaption')
          cap.className = 'rd-vtitle'
          cap.textContent = b.title
          v.appendChild(cap)
        }
        if (b.by) {
          const by = document.createElement('div')
          by.className = 'rd-vby'
          by.textContent = b.by
          v.appendChild(by)
        }
      }
      const body = document.createElement('div')
      body.className = 'rd-vlines'
      for (const line of b.lines.slice(frag.start, frag.end)) {
        const row = document.createElement('div')
        row.className = 'rd-vline'
        row.textContent = line
        body.appendChild(row)
      }
      v.appendChild(body)
      return v
    }
    default: {
      const p = document.createElement('p')
      p.className = 'rd-p'
      p.textContent = (b as { x: string }).x.slice(frag.start, frag.end)
      return p
    }
  }
}
