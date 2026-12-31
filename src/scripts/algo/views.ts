import type {
  ArrayView,
  Cell,
  GraphEdgeV,
  GraphView,
  GridView,
  Pointer,
  RectView,
  StripView,
  Tone,
  TreeView,
  View
} from '../../lib/algo/types'

const SVG_NS = 'http://www.w3.org/2000/svg'
let uidCounter = 0

function svg<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {}
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag)
  for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value))
  return el
}

function div(className = ''): HTMLDivElement {
  const el = document.createElement('div')
  if (className) el.className = className
  return el
}

function setTone(el: Element, tone?: Tone): void {
  ;(el as HTMLElement).dataset ? ((el as HTMLElement).dataset.tone = tone || 'normal') : el.setAttribute('data-tone', tone || 'normal')
}

function normCell(input: Cell | string | number): Cell {
  return typeof input === 'object' ? input : { v: input }
}

function setText(el: Element, text: string): void {
  if (el.textContent !== text) el.textContent = text
}

interface MountedView {
  kind: View['kind']
  root: HTMLElement
  update: (view: View, reducedMotion: boolean) => void
}

const viewCache = new WeakMap<HTMLElement, MountedView[]>()

export function renderViews(container: HTMLElement, views: View[], reducedMotion = false): void {
  container.querySelector('.alg-loading')?.remove()
  const cache = viewCache.get(container) ?? []
  viewCache.set(container, cache)
  container.dataset.count = String(Math.min(views.length, 3))

  views.forEach((view, index) => {
    let item = cache[index]
    if (!item || item.kind !== view.kind) {
      item?.root.remove()
      item = mountView(view.kind)
      const anchor = cache[index]?.root ?? null
      container.insertBefore(item.root, anchor)
      cache[index] = item
      if (!cache.includes(item)) cache[index] = item
    }
    item.update(view, reducedMotion)
  })

  while (cache.length > views.length) cache.pop()?.root.remove()

  // Re-append in exact visual order without recreating nodes.
  const ordered = views.map((_, i) => cache[i].root)
  ordered.forEach((node) => container.appendChild(node))
}

function mountView(kind: View['kind']): MountedView {
  const root = div('alg-vpanel')
  root.dataset.kind = kind
  const head = div('alg-vpanel-head')
  const title = document.createElement('span')
  const indexTag = document.createElement('i')
  indexTag.textContent = 'fig.'
  head.append(title, indexTag)
  const body = div('alg-vpanel-body')
  root.append(head, body)

  if (kind === 'array') {
    const update = mountArray(body)
    return {
      kind,
      root,
      update: (v, r) => {
        const av = v as ArrayView
        setText(title, av.title)
        update(av, r)
      }
    }
  }
  if (kind === 'grid') {
    const update = mountGrid(body)
    return {
      kind,
      root,
      update: (v) => {
        const gv = v as GridView
        setText(title, gv.title)
        update(gv)
      }
    }
  }
  if (kind === 'tree') {
    const update = mountTree(body)
    return {
      kind,
      root,
      update: (v) => {
        const tv = v as TreeView
        setText(title, tv.title)
        update(tv)
      }
    }
  }
  if (kind === 'graph') {
    const update = mountGraph(body)
    return {
      kind,
      root,
      update: (v) => {
        const gv = v as GraphView
        setText(title, gv.title)
        update(gv)
      }
    }
  }
  if (kind === 'strip') {
    root.classList.add('alg-vpanel--strip')
    const update = mountStrip(body)
    return {
      kind,
      root,
      update: (v, r) => {
        const sv = v as StripView
        setText(title, sv.title)
        update(sv, r)
      }
    }
  }
  const update = mountRects(body)
  return {
    kind: 'rects',
    root,
    update: (v) => {
      const rv = v as RectView
      setText(title, rv.title)
      update(rv)
    }
  }
}

function mountArray(body: HTMLElement) {
  const cap = div('av-caption')
  const viewport = div('av-viewport')
  const track = div('av-track')
  const bracket = div('av-bracket')
  const bracketText = document.createElement('span')
  bracket.appendChild(bracketText)
  const cellsLayer = div('av-cells')
  const pointerLayer = div('av-pointers')
  track.append(bracket, cellsLayer, pointerLayer)
  viewport.appendChild(track)
  body.append(cap, viewport)

  const cellEls = new Map<string, HTMLElement>()
  const pointerEls = new Map<string, HTMLElement>()
  let cellW = 52

  return (view: ArrayView, _reduced: boolean) => {
    setText(cap, view.caption || `${view.items.length} 个位置`)
    const n = Math.max(1, view.items.length)
    const maxLen = Math.max(1, ...view.items.map((it) => String(it.v).length))
    cellW = view.mode === 'bar' ? 46 : Math.min(112, Math.max(50, maxLen * 8.5 + 22))
    const gap = 9
    const pitch = cellW + gap
    track.style.width = `${n * pitch + 8}px`
    track.dataset.mode = view.mode || 'box'
    track.style.height = view.mode === 'bar' ? '214px' : view.bracket ? '154px' : '134px'

    const nextKeys = new Set<string>()
    const occurrences = new Map<string, number>()
    const numeric = view.items.map((it) => Number(it.v)).filter((v) => Number.isFinite(v))
    const maxVal = Math.max(1, ...numeric)

    view.items.forEach((item, i) => {
      const base = `${String(item.v)}`
      const occ = occurrences.get(base) ?? 0
      occurrences.set(base, occ + 1)
      const key = `${base}#${occ}`
      nextKeys.add(key)
      let el = cellEls.get(key)
      if (!el) {
        el = div('av-cell')
        const tag = div('av-tag')
        const card = div('av-card')
        const val = div('av-val')
        const sub = div('av-sub')
        card.append(val, sub)
        el.append(tag, card)
        cellEls.set(key, el)
        cellsLayer.appendChild(el)
      }
      setTone(el, item.s)
      el.style.width = `${cellW}px`
      el.style.transform = `translateX(${i * pitch}px)`
      const tagEl = el.querySelector<HTMLElement>('.av-tag')!
      const valEl = el.querySelector<HTMLElement>('.av-val')!
      const subEl = el.querySelector<HTMLElement>('.av-sub')!
      setText(tagEl, item.tag || '')
      tagEl.hidden = !item.tag
      setText(valEl, String(item.v))
      setText(subEl, item.sub || String(i))
      subEl.classList.toggle('is-index', !item.sub)
      if (view.mode === 'bar') {
        const num = Number(item.v)
        const ratio = Number.isFinite(num) ? Math.max(0.04, Math.min(1, num / maxVal)) : 0.08
        el.style.setProperty('--bar-h', `${Math.round(ratio * 112)}px`)
      }
    })

    for (const [key, el] of cellEls) {
      if (!nextKeys.has(key)) {
        el.remove()
        cellEls.delete(key)
      }
    }

    if (view.bracket && view.bracket[1] >= view.bracket[0]) {
      const [a, b, label] = view.bracket
      bracket.hidden = false
      bracket.style.left = `${a * pitch}px`
      bracket.style.width = `${(b - a + 1) * pitch - gap}px`
      setText(bracketText, label || `[${a}, ${b}]`)
    } else {
      bracket.hidden = true
    }

    const pointers: Pointer[] = view.pointers || []
    const nextP = new Set<string>()
    pointers.forEach((p, idx) => {
      nextP.add(p.label)
      let el = pointerEls.get(p.label)
      if (!el) {
        el = div('av-pointer')
        el.innerHTML = '<span class="av-pointer-arrow"></span><span class="av-pointer-text"></span>'
        pointerLayer.appendChild(el)
        pointerEls.set(p.label, el)
      }
      el.dataset.pcolor = p.tone || (idx === 0 ? 'red' : 'ink')
      const lane = pointers.filter((q, j) => j < idx && Math.abs(q.at - p.at) < 0.7).length
      const x = (p.at + 0.5) * pitch - gap / 2
      const y = (view.mode === 'bar' ? 192 : view.bracket ? 120 : 92) + lane * 24
      el.style.transform = `translate(${x}px, ${y}px) translateX(-50%)`
      setText(el.querySelector('.av-pointer-text')!, p.label)
    })
    for (const [key, el] of pointerEls) {
      if (!nextP.has(key)) {
        el.remove()
        pointerEls.delete(key)
      }
    }
  }
}

function mountGrid(body: HTMLElement) {
  const cap = div('av-caption')
  const scroller = div('gv-scroller')
  const board = div('gv-board')
  const overlay = svg('svg', { class: 'gv-overlay' })
  scroller.append(board, overlay)
  body.append(cap, scroller)
  const cellEls = new Map<string, HTMLElement>()
  const headerEls = new Map<string, HTMLElement>()
  const markEls = new Map<string, HTMLElement>()
  let uid = ''

  return (view: GridView) => {
    const rows = view.cells.length
    const cols = Math.max(1, ...view.cells.map((r) => r.length))
    const size = cols > 9 ? 29 : cols > 7 ? 33 : 38
    setText(cap, view.caption || `${rows} × ${cols} 网格 · 行列从 0 计`)
    board.style.gridTemplateColumns = `22px repeat(${cols}, ${size}px)`
    board.style.gridTemplateRows = `20px repeat(${rows}, ${size}px)`

    const nextH = new Set<string>()
    for (let c = 0; c < cols; c++) {
      const key = `c${c}`
      nextH.add(key)
      let el = headerEls.get(key)
      if (!el) {
        el = div('gv-index')
        el.style.gridRow = '1'
        el.style.gridColumn = String(c + 2)
        board.appendChild(el)
        headerEls.set(key, el)
      }
      setText(el, String(c))
    }
    for (let r = 0; r < rows; r++) {
      const key = `r${r}`
      nextH.add(key)
      let el = headerEls.get(key)
      if (!el) {
        el = div('gv-index')
        el.style.gridRow = String(r + 2)
        el.style.gridColumn = '1'
        board.appendChild(el)
        headerEls.set(key, el)
      }
      setText(el, String(r))
    }

    const nextCells = new Set<string>()
    view.cells.forEach((row, r) => {
      row.forEach((raw, c) => {
        const item = normCell(raw)
        const key = `${r}:${c}`
        nextCells.add(key)
        let el = cellEls.get(key)
        if (!el) {
          el = div('gv-cell')
          const val = div('gv-val')
          const sub = div('gv-sub')
          el.append(val, sub)
          cellEls.set(key, el)
          board.appendChild(el)
        }
        el.style.gridRow = String(r + 2)
        el.style.gridColumn = String(c + 2)
        el.style.height = `${size}px`
        setTone(el, item.s)
        setText(el.querySelector('.gv-val')!, String(item.v))
        const subEl = el.querySelector<HTMLElement>('.gv-sub')!
        setText(subEl, item.sub || '')
        subEl.hidden = !item.sub
      })
    })
    for (const [key, el] of cellEls) {
      if (!nextCells.has(key)) {
        el.remove()
        cellEls.delete(key)
      }
    }
    for (const [key, el] of headerEls) {
      if (!nextH.has(key)) {
        el.remove()
        headerEls.delete(key)
      }
    }

    if (!uid) uid = `gv${++uidCounter}`
    void uid
    board.querySelectorAll<HTMLElement>('.gv-mark').forEach((el) => {
      el.style.width = `${size}px`
      el.style.height = `${size}px`
    })
    if (!board.querySelector('.gv-mark-layer')) {
      const layer = div('gv-mark-layer')
      layer.className = 'gv-mark-layer'
      board.appendChild(layer)
    }
    const markLayer = board.querySelector<HTMLElement>('.gv-mark-layer')!
    markLayer.style.gridColumn = `1 / ${cols + 3}`
    markLayer.style.gridRow = `1 / ${rows + 3}`
    markLayer.style.pointerEvents = 'none'
    const pitch = size + 2
    const nextM = new Set<string>()
    ;(view.pointers || []).forEach((m) => {
      nextM.add(m.label)
      let el = markEls.get(m.label)
      if (!el) {
        el = div('gv-mark')
        el.innerHTML = '<b></b>'
        markLayer.appendChild(el)
        markEls.set(m.label, el)
      }
      el.dataset.pcolor = m.tone || 'red'
      el.style.width = `${size}px`
      el.style.height = `${size}px`
      el.style.transform = `translate(${22 + m.c * pitch}px, ${20 + m.r * pitch}px)`
      setText(el.querySelector('b')!, m.label)
    })
    for (const [key, el] of markEls) {
      if (!nextM.has(key)) {
        el.remove()
        markEls.delete(key)
      }
    }

    // Draw path connectors in a positioned SVG layer above the grid.
    const w = 22 + cols * pitch - 2
    const h = 20 + rows * pitch - 2
    overlay.setAttribute('width', String(w))
    overlay.setAttribute('height', String(h))
    overlay.setAttribute('viewBox', `0 0 ${w} ${h}`)
    const path = view.path || []
    let poly = overlay.querySelector('polyline')
    if (!poly) {
      poly = svg('polyline', {
        fill: 'none',
        stroke: '#b73519',
        'stroke-width': '2',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        opacity: '0.78'
      })
      overlay.appendChild(poly)
    }
    poly.setAttribute('points', path.map(([r, c]) => `${22 + c * pitch + size / 2},${20 + r * pitch + size / 2}`).join(' '))
    overlay.style.width = `${w}px`
    overlay.style.height = `${h}px`
  }
}

interface NodeGeom {
  x: number
  y: number
  w: number
  h: number
  circle: boolean
}

function computeTreePositions(nodes: TreeNodeVLike[], edges: TreeView['edges']): Map<string, { x: number; y: number }> {
  const result = new Map<string, { x: number; y: number }>()
  const explicit = nodes.filter((n) => n.x !== undefined && n.y !== undefined)
  explicit.forEach((n) => result.set(n.id, { x: n.x!, y: n.y! }))
  const remaining = nodes.filter((n) => !result.has(n.id))
  if (!remaining.length) return result

  const ids = new Set(nodes.map((n) => n.id))
  const children = new Map<string, string[]>()
  const hasParent = new Set<string>()
  for (const e of edges) {
    if (!ids.has(e.from) || !ids.has(e.to)) continue
    if (!children.has(e.from)) children.set(e.from, [])
    children.get(e.from)!.push(e.to)
    hasParent.add(e.to)
  }
  const roots = nodes.filter((n) => !hasParent.has(n.id)).map((n) => n.id)
  const depths = new Map<string, number>()
  const queue = roots.map((id) => ({ id, d: 0 }))
  while (queue.length) {
    const cur = queue.shift()!
    if (depths.has(cur.id)) continue
    depths.set(cur.id, cur.d)
    for (const ch of children.get(cur.id) || []) queue.push({ id: ch, d: cur.d + 1 })
  }
  nodes.forEach((n) => { if (!depths.has(n.id)) depths.set(n.id, 0) })

  let leafX = 0
  const xOf = new Map<string, number>()
  const visit = (id: string, guard: Set<string>) => {
    if (xOf.has(id) || guard.has(id)) return
    guard.add(id)
    const ch = (children.get(id) || []).filter((c) => !guard.has(c))
    if (!ch.length) {
      xOf.set(id, leafX++)
    } else {
      ch.forEach((c) => visit(c, guard))
      xOf.set(id, ch.reduce((sum, c) => sum + (xOf.get(c) ?? 0), 0) / ch.length)
    }
  }
  roots.forEach((r) => visit(r, new Set()))
  nodes.forEach((n) => { if (!xOf.has(n.id)) xOf.set(n.id, leafX++) })
  const span = Math.max(1, leafX)
  nodes.forEach((n) => {
    if (result.has(n.id)) return
    const nx = 50 + ((xOf.get(n.id) ?? 0) + 0.5) / span * 700
    const ny = 44 + (depths.get(n.id) ?? 0) * 78
    result.set(n.id, { x: Math.round(nx), y: Math.round(ny) })
  })
  return result
}

type TreeNodeVLike = TreeView['nodes'][number]

function svgDefs(): SVGDefsElement {
  const uid = `vd${++uidCounter}`
  const defs = svg('defs')
  defs.innerHTML = `
    <marker id="${uid}-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
      <path d="M 0 1 L 9 5 L 0 9 z" fill="context-stroke"></path>
    </marker>`
  defs.dataset.marker = `${uid}-arrow`
  return defs
}

function getOrCreateSvgHost(body: HTMLElement, viewBox: string, keepViewBox = false): { svgEl: SVGSVGElement; defs: SVGDefsElement; gEdges: SVGGElement; gNodes: SVGGElement; gLabels: SVGGElement } {
  let host = body.querySelector<SVGSVGElement>('svg.alg-svg')
  if (!host) {
    host = svg('svg', { class: 'alg-svg', viewBox })
    const defs = svgDefs()
    const gEdges = svg('g', { class: 'svg-edges' })
    const gNodes = svg('g', { class: 'svg-nodes' })
    const gLabels = svg('g', { class: 'svg-labels' })
    host.append(defs, gEdges, gNodes, gLabels)
    body.appendChild(host)
  }
  if (!keepViewBox) host.setAttribute('viewBox', viewBox)
  const defs = host.querySelector('defs') as SVGDefsElement
  return {
    svgEl: host,
    defs,
    gEdges: host.querySelector('.svg-edges') as SVGGElement,
    gNodes: host.querySelector('.svg-nodes') as SVGGElement,
    gLabels: host.querySelector('.svg-labels') as SVGGElement
  }
}

const vbTweens = new WeakMap<SVGSVGElement, number>()

function tweenViewBox(svgEl: SVGSVGElement, target: number[], reduced: boolean) {
  const prevId = vbTweens.get(svgEl)
  if (prevId) cancelAnimationFrame(prevId)
  const apply = (v: number[]) => svgEl.setAttribute('viewBox', v.map((n) => n.toFixed(1)).join(' '))
  if (reduced || !svgEl.dataset.vbInit) {
    svgEl.dataset.vbInit = '1'
    apply(target)
    return
  }
  const from = (svgEl.getAttribute('viewBox') || target.join(' ')).split(/\s+/).map(Number)
  const start = performance.now()
  const dur = 380
  const step = (now: number) => {
    const t = Math.min(1, (now - start) / dur)
    const e = 1 - Math.pow(1 - t, 3)
    apply(target.map((v, i) => from[i] + (v - from[i]) * e))
    if (t < 1) vbTweens.set(svgEl, requestAnimationFrame(step))
    else vbTweens.delete(svgEl)
  }
  vbTweens.set(svgEl, requestAnimationFrame(step))
}

function mountTree(body: HTMLElement) {
  const posCache = new Map<string, NodeGeom>()
  const nodeEls = new Map<string, SVGGElement>()
  const edgeEls = new Map<string, SVGLineElement>()

  return (view: TreeView, reduced = false) => {
    const positions = computeTreePositions(view.nodes, view.edges)
    view.nodes.forEach((n) => {
      const p = positions.get(n.id) || { x: n.x ?? 400, y: n.y ?? 180 }
      const len = String(n.v).length
      const prev = posCache.get(n.id)
      const circle = prev ? prev.circle : len <= 4
      const w = circle ? 50 : Math.min(146, Math.max(60, len * 8.6 + 24))
      const h = circle ? 50 : 40
      posCache.set(n.id, { x: p.x, y: p.y, w, h, circle })
    })

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity
    for (const n of view.nodes) {
      const g = posCache.get(n.id)!
      const subExtra = n.sub ? Math.min(120, Math.max(36, n.sub.length * 6.6 + 14)) + 12 : 0
      minX = Math.min(minX, g.x - g.w / 2)
      maxX = Math.max(maxX, g.x + g.w / 2 + subExtra)
      minY = Math.min(minY, g.y - g.h / 2 - 14)
      maxY = Math.max(maxY, g.y + g.h / 2 + 14)
    }
    if (!view.nodes.length) {
      minX = 0; maxX = 800; minY = 0; maxY = 400
    }
    const contentW = maxX - minX + 36
    const contentH = maxY - minY + 36
    const vbH = Math.max(250, Math.min(640, Math.max(contentH, contentW * 0.5)))
    const vbW = Math.max(vbH * 1.45, contentW, 360)
    const vx = (minX + maxX) / 2 - vbW / 2
    const vy = (minY + maxY) / 2 - vbH / 2
    const host = getOrCreateSvgHost(body, `${vx} ${vy} ${vbW} ${vbH}`, true)
    tweenViewBox(host.svgEl, [vx, vy, vbW, vbH], reduced)
    host.svgEl.dataset.directed = 'false'
    host.defs.querySelectorAll('marker').forEach((m) => {
      const id = host.defs.dataset.marker!
      if (m.id === id) return
      m.id = id
    })

    const nextNodes = new Set<string>()
    for (const n of view.nodes) {
      nextNodes.add(n.id)
      const g = posCache.get(n.id)!
      let el = nodeEls.get(n.id)
      if (!el) {
        el = svg('g', { class: 'svg-node' })
        const shape = g.circle ? svg('circle', { class: 'v-shape', cx: 0, cy: 0, r: g.w / 2 }) : svg('rect', { class: 'v-shape', x: -g.w / 2, y: -g.h / 2, width: g.w, height: g.h, rx: 3 })
        const text = svg('text', { class: 'v-text', x: 0, y: 4.5, 'text-anchor': 'middle' })
        const subG = svg('g', { class: 'v-sub' })
        const subRect = svg('rect', { class: 'v-sub-bg', x: -24, y: -10, width: 48, height: 20, rx: 2 })
        const subText = svg('text', { class: 'v-sub-text', x: 0, y: 4, 'text-anchor': 'middle' })
        subG.append(subRect, subText)
        el.append(shape, text, subG)
        nodeEls.set(n.id, el)
        host.gNodes.appendChild(el)
      }
      el.style.transform = `translate(${g.x}px, ${g.y}px)`
      setTone(el, n.s)
      setText(el.querySelector('.v-text')!, String(n.v))
      const subG = el.querySelector('.v-sub') as SVGGElement
      subG.style.opacity = n.sub ? '1' : '0'
      const subText = subG.querySelector('.v-sub-text')!
      setText(subText, n.sub || '')
      const subW = Math.max(36, Math.min(120, (n.sub || '').length * 6.6 + 14))
      subG.setAttribute('transform', `translate(${g.w / 2 + subW / 2 + 8}, 0)`)
      const subRect = subG.querySelector('.v-sub-bg')!
      subRect.setAttribute('x', String(-subW / 2))
      subRect.setAttribute('width', String(subW))
    }
    for (const [id, el] of nodeEls) {
      if (!nextNodes.has(id)) {
        el.remove()
        nodeEls.delete(id)
      }
    }

    const nextEdges = new Set<string>()
    view.edges.forEach((e, index) => {
      const key = `${e.from}->${e.to}#${index}`
      nextEdges.add(key)
      let line = edgeEls.get(key)
      if (!line) {
        line = svg('line', { class: 'v-edge' })
        edgeEls.set(key, line)
        host.gEdges.appendChild(line)
      }
      const a = posCache.get(e.from)
      const b = posCache.get(e.to)
      if (!a || !b) return
      const dx = b.x - a.x
      const dy = b.y - a.y
      const len = Math.hypot(dx, dy) || 1
      const ra = a.circle ? a.w / 2 : Math.min(a.w / 2, Math.abs(dx) > Math.abs(dy) ? Math.abs(dx / 2 / (dy / len || 1)) : a.h / 2)
      const rb = b.circle ? b.w / 2 + 2 : 23
      line.style.setProperty('x1', String(a.x + dx / len * Math.min(ra, len * 0.2)))
      line.style.setProperty('y1', String(a.y + dy / len * Math.min(ra, len * 0.2)))
      line.style.setProperty('x2', String(b.x - dx / len * rb))
      line.style.setProperty('y2', String(b.y - dy / len * rb))
      setTone(line, e.s)
      line.classList.toggle('is-hidden-edge', e.s === 'hidden')
    })
    for (const [key, line] of edgeEls) {
      if (!nextEdges.has(key)) {
        line.remove()
        edgeEls.delete(key)
      }
    }
  }
}

function mountGraph(body: HTMLElement) {
  const nodeEls = new Map<string, SVGGElement>()
  const edgeEls = new Map<string, SVGLineElement>()
  const labelEls = new Map<string, SVGGElement>()

  return (view: GraphView) => {
    const host = getOrCreateSvgHost(body, '0 0 800 380')
    const positions = new Map<string, { x: number; y: number }>()
    view.nodes.forEach((n) => positions.set(n.id, { x: n.x, y: n.y }))

    const nextNodes = new Set<string>()
    for (const n of view.nodes) {
      nextNodes.add(n.id)
      let el = nodeEls.get(n.id)
      if (!el) {
        el = svg('g', { class: 'svg-node' })
        const circle = svg('circle', { class: 'v-shape', cx: 0, cy: 0, r: 23 })
        const text = svg('text', { class: 'v-text', x: 0, y: 5, 'text-anchor': 'middle' })
        const subG = svg('g', { class: 'v-sub' })
        const subRect = svg('rect', { class: 'v-sub-bg', x: -28, y: -15, width: 56, height: 18, rx: 2 })
        const subText = svg('text', { class: 'v-sub-text', x: 0, y: -2, 'text-anchor': 'middle' })
        subG.append(subRect, subText)
        subG.setAttribute('transform', 'translate(0, -38)')
        el.append(circle, text, subG)
        nodeEls.set(n.id, el)
        host.gNodes.appendChild(el)
      }
      el.style.transform = `translate(${n.x}px, ${n.y}px)`
      setTone(el, n.s)
      setText(el.querySelector('.v-text')!, n.label)
      const subG = el.querySelector('.v-sub') as SVGGElement
      subG.style.opacity = n.sub ? '1' : '0'
      setText(subG.querySelector('.v-sub-text')!, n.sub || '')
      const subW = Math.max(36, Math.min(124, (n.sub || '').length * 6.2 + 12))
      const subRect = subG.querySelector('.v-sub-bg')!
      subRect.setAttribute('x', String(-subW / 2))
      subRect.setAttribute('width', String(subW))
    }
    for (const [id, el] of nodeEls) {
      if (!nextNodes.has(id)) {
        el.remove()
        nodeEls.delete(id)
      }
    }

    const markerId = host.defs.dataset.marker!
    const nextEdges = new Set<string>()
    const seenPair = new Map<string, number>()
    const reciprocal = new Set<string>()
    view.edges.forEach((e) => reciprocal.add(`${e.from}|${e.to}`))

    view.edges.forEach((e, index) => {
      const pairKey = `${e.from}|${e.to}`
      const occ = seenPair.get(pairKey) ?? 0
      seenPair.set(pairKey, occ + 1)
      const key = `${pairKey}#${occ}`
      nextEdges.add(key)
      let line = edgeEls.get(key)
      let label = labelEls.get(key)
      if (!line) {
        line = svg('line', { class: 'v-edge' })
        edgeEls.set(key, line)
        host.gEdges.appendChild(line)
      }
      if (!label) {
        label = svg('g', { class: 'v-edge-label' })
        const bg = svg('rect', { x: -20, y: -9, width: 40, height: 18, rx: 2, class: 'v-edge-label-bg' })
        const text = svg('text', { x: 0, y: 4, 'text-anchor': 'middle', class: 'v-edge-label-text' })
        label.append(bg, text)
        labelEls.set(key, label)
        host.gLabels.appendChild(label)
      }
      const a = positions.get(e.from)
      const b = positions.get(e.to)
      if (!a || !b) return
      let dx = b.x - a.x
      let dy = b.y - a.y
      const len = Math.hypot(dx, dy) || 1
      const ux = dx / len
      const uy = dy / len
      let offset = 0
      if (occ > 0) offset = occ * 8
      if (reciprocal.has(`${e.to}|${e.from}`)) offset = e.from < e.to ? -6 : 6
      const ox = -uy * offset
      const oy = ux * offset
      const startPad = 4
      const endPad = e.directed || view.directed ? 27 : 23
      const x1 = a.x + ux * startPad + ox
      const y1 = a.y + uy * startPad + oy
      const x2 = b.x - ux * endPad + ox
      const y2 = b.y - uy * endPad + oy
      line.style.setProperty('x1', String(x1))
      line.style.setProperty('y1', String(y1))
      line.style.setProperty('x2', String(x2))
      line.style.setProperty('y2', String(y2))
      setTone(line, e.s)
      line.style.markerEnd = e.directed || view.directed ? `url(#${markerId})` : 'none'
      void index

      const lx = (x1 + x2) / 2 - uy * (offset ? 10 : 8)
      const ly = (y1 + y2) / 2 + ux * (offset ? 10 : 8)
      label.style.transform = `translate(${lx}px, ${ly}px)`
      const hasLabel = e.label !== undefined && e.label !== ''
      label.style.opacity = hasLabel ? '1' : '0'
      setText(label.querySelector('.v-edge-label-text')!, hasLabel ? String(e.label) : '')
      const w = Math.max(22, String(e.label || '').length * 6.5 + 10)
      const bg = label.querySelector('.v-edge-label-bg')!
      bg.setAttribute('x', String(-w / 2))
      bg.setAttribute('width', String(w))
    })
    for (const [key, line] of edgeEls) {
      if (!nextEdges.has(key)) {
        line.remove()
        edgeEls.delete(key)
        labelEls.get(key)?.remove()
        labelEls.delete(key)
      }
    }
  }
}

function mountStrip(body: HTMLElement) {
  const list = div('strip-list')
  const empty = div('strip-empty')
  empty.textContent = '（空）'
  const cap = div('av-caption')
  body.append(list, empty, cap)
  const els = new Map<string, HTMLElement>()
  const order: HTMLElement[] = []

  return (view: StripView, reducedMotion: boolean) => {
    setText(cap, view.caption || (view.stack ? '右端为栈顶' : '从左到右保持队列顺序'))
    const before = new Map<HTMLElement, DOMRect>()
    if (!reducedMotion) {
      els.forEach((el) => before.set(el, el.getBoundingClientRect()))
    }
    const nextKeys = new Set<string>()
    const occMap = new Map<string, number>()
    const nextOrder: HTMLElement[] = []

    view.items.forEach((item, i) => {
      const base = item.label
      const occ = occMap.get(base) ?? 0
      occMap.set(base, occ + 1)
      const key = `${base}#${occ}`
      nextKeys.add(key)
      let el = els.get(key)
      if (!el) {
        el = div('strip-chip')
        el.innerHTML = '<div class="strip-label"></div><div class="strip-sub"></div>'
        els.set(key, el)
      }
      setTone(el, item.s)
      setText(el.querySelector('.strip-label')!, item.label)
      const sub = el.querySelector<HTMLElement>('.strip-sub')!
      const subText = item.sub || (view.stack && i === view.items.length - 1 ? 'TOP' : '')
      setText(sub, subText)
      sub.hidden = !subText
      el.classList.toggle('is-top', Boolean(view.stack && i === view.items.length - 1))
      nextOrder.push(el)
    })
    for (const [key, el] of els) {
      if (!nextKeys.has(key)) {
        el.remove()
        els.delete(key)
      }
    }
    nextOrder.forEach((el) => list.appendChild(el))
    empty.hidden = view.items.length > 0

    if (!reducedMotion) {
      nextOrder.forEach((el) => {
        const oldRect = before.get(el)
        if (!oldRect) return
        const now = el.getBoundingClientRect()
        const dx = oldRect.left - now.left
        const dy = oldRect.top - now.top
        if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) {
          el.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'translate(0, 0)' }],
            { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
          )
        }
      })
    }
    order.length = 0
    order.push(...nextOrder)
  }
}

function mountRects(body: HTMLElement) {
  const rectEls = new Map<string, SVGGElement>()
  const host = getOrCreateSvgHost(body, '0 0 800 360')
  const frame = svg('rect', { class: 'rect-outer-frame', fill: 'none' })
  host.gEdges.appendChild(frame)

  return (view: RectView) => {
    const padX = 42
    const padY = 34
    const scale = Math.min((800 - padX * 2) / Math.max(1, view.width), (360 - padY * 2) / Math.max(1, view.height))
    const ox = (800 - view.width * scale) / 2
    const oy = (360 - view.height * scale) / 2
    frame.setAttribute('x', String(ox - 3))
    frame.setAttribute('y', String(oy - 3))
    frame.setAttribute('width', String(view.width * scale + 6))
    frame.setAttribute('height', String(view.height * scale + 6))

    const nextKeys = new Set<string>()
    view.rects.forEach((r, index) => {
      const key = `${index}:${r.label || ''}`
      nextKeys.add(key)
      let g = rectEls.get(key)
      if (!g) {
        g = svg('g', { class: 'rect-item' })
        const box = svg('rect', { class: 'v-shape' })
        const text = svg('text', { class: 'v-text', 'text-anchor': 'middle' })
        g.append(box, text)
        rectEls.set(key, g)
        host.gNodes.appendChild(g)
      }
      g.style.transform = `translate(${ox + r.x * scale}px, ${oy + r.y * scale}px)`
      const box = g.querySelector('rect')!
      const w = Math.max(0.5, r.w * scale)
      const h = Math.max(0.5, r.h * scale)
      box.setAttribute('width', String(w))
      box.setAttribute('height', String(h))
      setTone(g, r.s)
      setText(g.querySelector('text')!, r.label || '')
      const textEl = g.querySelector('text')!
      textEl.setAttribute('x', String(w / 2))
      textEl.setAttribute('y', String(h / 2 + 4))
      textEl.style.opacity = w > 24 && h > 16 ? '1' : '0'
      void index
    })
    for (const [key, g] of rectEls) {
      if (!nextKeys.has(key)) {
        g.remove()
        rectEls.delete(key)
      }
    }
  }
}
