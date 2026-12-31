import { CATALOG, GROUPS } from '../../lib/algo/catalog'
import type { GroupId } from '../../lib/algo/types'

const NS = 'http://www.w3.org/2000/svg'
const CARD_W = 456
const CARD_H = 318
const COL_X = [40, 532, 1024]
const ROW_Y = [84, 438, 792]
const VB_W = 1520
const VB_H = 1136

export type RoadmapFilter = 'all' | 'spine' | 'todo' | 'starred'

export interface RoadmapHandlers {
  onSelect: (id: string) => void
  onOpenLab: (id: string, autoplay?: boolean) => void
}

export interface RoadmapController {
  refreshProgress: (statusOf: (id: string) => string, starred: Set<string>) => void
  setSearch: (query: string) => void
  setFilter: (filter: RoadmapFilter) => void
  focusGroup: (group: GroupId) => void
  focusNode: (id: string) => void
  zoomBy: (factor: number) => void
  resetView: () => void
  setEdgesVisible: (visible: boolean) => void
  destroy: () => void
}

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number> = {}
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(NS, tag)
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v))
  return node
}

function shortTitle(title: string): string {
  const clean = title.split('（')[0].split('(')[0].replace(/\s+/g, ' ').trim()
  return clean.length > 12 ? `${clean.slice(0, 12)}…` : clean
}

export function createRoadmap(svg: SVGSVGElement, handlers: RoadmapHandlers): RoadmapController {
  svg.innerHTML = ''
  svg.setAttribute('viewBox', `0 0 ${VB_W} ${VB_H}`)
  const uid = `rm${Math.random().toString(36).slice(2, 7)}`

  const defs = el('defs')
  defs.innerHTML = `
    <pattern id="${uid}-hatch" width="7" height="7" patternTransform="rotate(38)" patternUnits="userSpaceOnUse">
      <line x1="0" y1="0" x2="0" y2="7" stroke="#506049" stroke-width="1.4" opacity="0.42"></line>
    </pattern>
    <pattern id="${uid}-paper" width="16" height="16" patternUnits="userSpaceOnUse">
      <circle cx="3" cy="5" r="0.55" fill="#2a241b" opacity="0.08"></circle>
      <circle cx="11" cy="12" r="0.4" fill="#2a241b" opacity="0.07"></circle>
    </pattern>
    <marker id="${uid}-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0.8 1.2 L 9 5 L 0.8 8.8" fill="none" stroke="#514c42" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"></path>
    </marker>
    <marker id="${uid}-arrow-red" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
      <path d="M 0.8 1.2 L 9 5 L 0.8 8.8" fill="none" stroke="#b73519" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"></path>
    </marker>`
  svg.appendChild(defs)

  const bg = el('rect', { class: 'rm-bg', x: -2000, y: -2000, width: 5520, height: 5040, fill: 'transparent' })
  svg.appendChild(bg)

  const root = el('g', { class: 'rm-world' })
  svg.appendChild(root)
  const edgesLayer = el('g', { class: 'rm-edges' })
  const cardsLayer = el('g', { class: 'rm-cards' })
  const notesLayer = el('g', { class: 'rm-notes' })
  root.append(edgesLayer, cardsLayer, notesLayer)

  // Hand-drawn compass rose in the top margin.
  const compass = el('g', { class: 'rm-compass', transform: 'translate(1450, 36)' })
  compass.innerHTML = `
    <circle r="19" fill="none" stroke="#2a241b" stroke-width="0.8" opacity="0.55"></circle>
    <circle r="14" fill="none" stroke="#2a241b" stroke-width="0.5" opacity="0.4"></circle>
    <path d="M 0 -24 L 4 0 L 0 24 L -4 0 Z M -24 0 L 0 -4 L 24 0 L 0 4 Z" fill="none" stroke="#2a241b" stroke-width="0.8"></path>
    <text x="0" y="-28" text-anchor="middle" class="rm-compass-t">N</text>`
  notesLayer.appendChild(compass)

  const caption = el('text', { x: 40, y: 40, class: 'rm-caption' })
  caption.textContent = 'TABULA ALGORITHMORUM · 九编知识卷轴 · 点击纸签看讲义，点右侧小标直接进实验室'
  notesLayer.appendChild(caption)

  interface GroupBox { x: number; y: number; groupIndex: number }
  const boxes = new Map<GroupId, GroupBox>()
  const nodeInfo = new Map<string, { el: SVGGElement; text: SVGTextElement; dot: SVGCircleElement; ring: SVGCircleElement; group: GroupId; x: number; y: number }>()
  const cardFooters = new Map<GroupId, SVGTextElement>()
  const cardProgressArcs = new Map<GroupId, SVGCircleElement>()
  const groupCounts = new Map<GroupId, number>()

  GROUPS.forEach((group, gi) => {
    const col = gi % 3
    const row = Math.floor(gi / 3)
    const x = COL_X[col]
    const y = ROW_Y[row]
    boxes.set(group.id, { x, y, groupIndex: gi })
    groupCounts.set(group.id, 0)

    const items = CATALOG.filter((c) => c.group === group.id)
    groupCounts.set(group.id, items.length)
    const g = el('g', { class: 'rm-card', 'data-group': group.id, transform: `translate(${x}, ${y})` })

    const shadow = el('rect', { x: 5, y: 6, width: CARD_W, height: CARD_H, fill: '#e7e0d3', opacity: '0.55' })
    const outer = el('rect', { x: 0, y: 0, width: CARD_W, height: CARD_H, rx: 2, class: 'rm-card-outer' })
    const inner = el('rect', { x: 4, y: 4, width: CARD_W - 8, height: CARD_H - 8, rx: 1, class: 'rm-card-inner' })
    const tex = el('rect', { x: 0, y: 0, width: CARD_W, height: CARD_H, fill: `url(#${uid}-paper)`, 'pointer-events': 'none' })
    g.append(shadow, outer, inner, tex)

    const stage = el('text', { x: 18, y: 25, class: 'rm-stage' })
    stage.textContent = `${group.stage}  ·  ${String(gi + 1).padStart(2, '0')}`
    const latin = el('text', { x: CARD_W - 20, y: 25, class: 'rm-latin', 'text-anchor': 'end' })
    latin.textContent = group.latin

    const title = el('text', { x: 18, y: 50, class: 'rm-title' })
    title.textContent = group.title
    const en = el('text', { x: 18, y: 68, class: 'rm-en' })
    en.textContent = group.en

    const arcBg = el('circle', { cx: CARD_W - 34, cy: 44, r: 13, fill: 'none', stroke: 'rgba(21,21,18,0.15)', 'stroke-width': 2.5 })
    const arc = el('circle', {
      cx: CARD_W - 34,
      cy: 44,
      r: 13,
      fill: 'none',
      stroke: '#506049',
      'stroke-width': 2.5,
      'stroke-dasharray': '0 82',
      transform: `rotate(-90 ${CARD_W - 34} 44)`
    })
    cardProgressArcs.set(group.id, arc)
    g.append(stage, latin, title, en, arcBg, arc)

    const rule = el('line', { x1: 18, y1: 78, x2: CARD_W - 18, y2: 78, stroke: 'rgba(21,21,18,0.22)', 'stroke-width': 0.8 })
    g.appendChild(rule)

    const cols = 2
    const chipW = 204
    const chipH = 31
    const gapX = 12
    const gapY = 7
    const startX = 18
    const startY = 86

    items.forEach((item, ii) => {
      const ic = ii % cols
      const ir = Math.floor(ii / cols)
      const nx = startX + ic * (chipW + gapX)
      const ny = startY + ir * (chipH + gapY)
      const ng = el('g', {
        class: 'rm-node',
        transform: `translate(${nx}, ${ny})`,
        tabindex: '0',
        role: 'button',
        'data-id': item.id,
        'aria-label': `${item.title}，查看讲义`
      })
      if (item.spine) ng.classList.add('is-spine')
      const bgRect = el('rect', { class: 'rm-node-bg', width: chipW, height: chipH, rx: 2 })
      const dot = el('circle', { class: 'rm-status-dot', cx: 13, cy: chipH / 2, r: 4.4 })
      const ring = el('circle', { class: 'rm-status-ring', cx: 13, cy: chipH / 2, r: 7 })
      const text = el('text', { class: 'rm-node-text', x: 24, y: chipH / 2 + 4 })
      text.textContent = shortTitle(item.title)
      const spineMark = el('path', {
        class: 'rm-spine-mark',
        d: `M ${chipW - 12} 3 L ${chipW - 3} 3 L ${chipW - 3} 12 Z`
      })
      const play = el('g', { class: 'rm-node-play', 'data-act': 'play', transform: `translate(${chipW - 17}, ${chipH / 2})` })
      play.innerHTML = `<circle r="10.5" class="rm-play-bg"></circle><path d="M -2.5 -4 L 4 0 L -2.5 4 Z" class="rm-play-tri"></path>`
      ng.append(bgRect, ring, dot, spineMark, text, play)
      g.appendChild(ng)
      nodeInfo.set(item.id, { el: ng, text, dot, ring, group: group.id, x: x + nx + chipW / 2, y: y + ny + chipH / 2 })
    })

    const footerY = CARD_H - 14
    const line = el('line', { x1: 18, y1: footerY - 14, x2: CARD_W - 18, y2: footerY - 14, stroke: 'rgba(21,21,18,0.14)', 'stroke-width': 0.7 })
    const foot = el('text', { x: 18, y: footerY, class: 'rm-footer' })
    foot.textContent = `${items.length} 个模型 · 已掌握 0`
    cardFooters.set(group.id, foot)
    const openLabBtn = el('g', { class: 'rm-open-lab', 'data-act': 'open-group', transform: `translate(${CARD_W - 116}, ${footerY - 15})` })
    openLabBtn.innerHTML = `
      <rect width="98" height="20" rx="2" class="rm-open-bg"></rect>
      <text x="49" y="14" text-anchor="middle" class="rm-open-text">首题实验室 →</text>`
    g.append(line, foot, openLabBtn)

    openLabBtn.addEventListener('click', (ev) => {
      ev.stopPropagation()
      if (dragMoved) return
      const target = items.find((it) => it.spine) || items[0]
      if (target) handlers.onOpenLab(target.id, false)
    })

    cardsLayer.appendChild(g)
  })

  // Aggregate prerequisites into group-to-group flows and intra-chapter hints.
  const flowMap = new Map<string, number>()
  for (const item of CATALOG) {
    for (const preId of item.prereq) {
      const pre = CATALOG.find((c) => c.id === preId)
      if (!pre || pre.group === item.group) continue
      const key = `${pre.group}>${item.group}`
      flowMap.set(key, (flowMap.get(key) || 0) + 1)
    }
  }
  flowMap.forEach((weight, key) => {
    const [from, to] = key.split('>') as [GroupId, GroupId]
    const a = boxes.get(from)!
    const b = boxes.get(to)!
    const ac = { cx: a.x + CARD_W / 2, cy: a.y + CARD_H / 2 }
    const bc = { cx: b.x + CARD_W / 2, cy: b.y + CARD_H / 2 }
    let x1: number, y1: number, x2: number, y2: number, c1x: number, c1y: number, c2x: number, c2y: number
    if (Math.abs(a.x - b.x) < 5) {
      const down = b.y > a.y
      x1 = ac.cx
      y1 = down ? a.y + CARD_H : a.y
      x2 = bc.cx
      y2 = down ? b.y : b.y + CARD_H
      c1x = x1; c1y = y1 + (down ? 28 : -28)
      c2x = x2; c2y = y2 + (down ? -28 : 28)
    } else {
      const right = b.x > a.x
      x1 = right ? a.x + CARD_W : a.x
      y1 = ac.cy
      x2 = right ? b.x : b.x + CARD_W
      y2 = bc.cy
      c1x = x1 + (right ? 34 : -34); c1y = y1
      c2x = x2 + (right ? -34 : 34); c2y = y2
    }
    const path = el('path', {
      d: `M ${x1} ${y1} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${x2} ${y2}`,
      fill: 'none',
      class: 'rm-flow-edge',
      'stroke-width': Math.min(2.6, 0.9 + weight * 0.2),
      'marker-end': `url(#${uid}-arrow)`
    })
    edgesLayer.appendChild(path)
  })

  // Dashed primary spine chain between neighboring chapters in learning order.
  for (let i = 0; i < GROUPS.length - 1; i++) {
    const a = boxes.get(GROUPS[i].id)!
    const b = boxes.get(GROUPS[i + 1].id)!
    if (a.y === b.y) continue
    const path = el('path', {
      d: `M ${a.x + CARD_W - 10} ${a.y + CARD_H} C ${a.x + CARD_W - 10} ${a.y + CARD_H + 18}, ${b.x + 10} ${b.y - 18}, ${b.x + 10} ${b.y}`,
      fill: 'none',
      class: 'rm-spine-link',
      'marker-end': `url(#${uid}-arrow-red)`
    })
    edgesLayer.appendChild(path)
  }

  let scale = 1
  let tx = 0
  let ty = 0
  let vbW = VB_W
  let vbH = VB_H
  const applyTransform = () => {
    root.setAttribute('transform', `translate(${tx}, ${ty}) scale(${scale})`)
  }
  const fitToView = () => {
    const rect = svg.getBoundingClientRect()
    if (rect.width < 700) {
      vbW = 480
      vbH = Math.round((vbW * (rect.height || 440)) / Math.max(1, rect.width))
      tx = -20
      ty = -44
    } else {
      vbW = VB_W
      vbH = VB_H
      tx = 0
      ty = 0
    }
    svg.setAttribute('viewBox', `0 0 ${vbW} ${vbH}`)
    scale = 1
    applyTransform()
  }

  // Pan & wheel zoom (only Ctrl/Cmd + wheel so normal page scroll is untouched).
  let dragging = false
  let dragMoved = false
  let startX = 0
  let startY = 0
  let origTx = 0
  let origTy = 0

  const onPointerDown = (e: PointerEvent) => {
    if (e.button !== 0) return
    const target = e.target as Element
    if (target.closest('[data-act]')) return
    if (e.pointerType === 'mouse' && target.closest('.rm-node')) return
    dragging = true
    dragMoved = false
    startX = e.clientX
    startY = e.clientY
    origTx = tx
    origTy = ty
    svg.setPointerCapture(e.pointerId)
    svg.classList.add('is-panning')
  }
  const onPointerMove = (e: PointerEvent) => {
    if (!dragging) return
    const rect = svg.getBoundingClientRect()
    const unit = vbW / Math.max(1, rect.width)
    const dx = (e.clientX - startX) * unit
    const dy = (e.clientY - startY) * unit
    if (Math.abs(e.clientX - startX) + Math.abs(e.clientY - startY) > 5) dragMoved = true
    tx = origTx + dx
    ty = origTy + dy
    applyTransform()
  }
  const onPointerUp = (e: PointerEvent) => {
    dragging = false
    svg.classList.remove('is-panning')
    try {
      if (svg.hasPointerCapture(e.pointerId)) svg.releasePointerCapture(e.pointerId)
    } catch {
      // Pointer already released by the browser.
    }
  }
  const onWheel = (e: WheelEvent) => {
    if (!e.ctrlKey && !e.metaKey) return
    e.preventDefault()
    const rect = svg.getBoundingClientRect()
    const mx = (e.clientX - rect.left) * (vbW / rect.width)
    const my = (e.clientY - rect.top) * (vbH / rect.height)
    const factor = e.deltaY < 0 ? 1.12 : 0.89
    const nextScale = Math.min(2.8, Math.max(0.55, scale * factor))
    const k = nextScale / scale
    tx = mx - (mx - tx) * k
    ty = my - (my - ty) * k
    scale = nextScale
    applyTransform()
  }

  svg.addEventListener('pointerdown', onPointerDown)
  svg.addEventListener('pointermove', onPointerMove)
  svg.addEventListener('pointerup', onPointerUp)
  svg.addEventListener('pointercancel', onPointerUp)
  svg.addEventListener('wheel', onWheel, { passive: false })
  fitToView()

  svg.querySelectorAll<SVGGElement>('.rm-node').forEach((node) => {
    const id = node.dataset.id!
    node.addEventListener('click', (e) => {
      e.stopPropagation()
      if (dragMoved) return
      const target = e.target as Element
      if (target.closest('[data-act="play"]')) handlers.onOpenLab(id, true)
      else handlers.onSelect(id)
    })
    node.addEventListener('dblclick', (e) => {
      e.preventDefault()
      handlers.onOpenLab(id, false)
    })
    node.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        if (e.shiftKey) handlers.onOpenLab(id, false)
        else handlers.onSelect(id)
      }
    })
  })

  let currentQuery = ''
  let currentFilter: RoadmapFilter = 'all'
  let starredSet = new Set<string>()
  let statusFn: (id: string) => string = () => 'todo'

  const applyVisibility = () => {
    const q = currentQuery.trim().toLowerCase()
    CATALOG.forEach((item) => {
      const info = nodeInfo.get(item.id)!
      const matchText = !q || `${item.title} ${item.en} ${item.id} ${item.tags.join(' ')}`.toLowerCase().includes(q)
      const matchFilter =
        currentFilter === 'all' ||
        (currentFilter === 'spine' && Boolean(item.spine)) ||
        (currentFilter === 'todo' && statusFn(item.id) !== 'mastered') ||
        (currentFilter === 'starred' && starredSet.has(item.id))
      const show = matchText && matchFilter
      info.el.classList.toggle('is-dim', !show)
      info.el.classList.toggle('is-match', Boolean(q) && matchText)
    })
    GROUPS.forEach((group) => {
      const card = cardsLayer.querySelector<SVGGElement>(`.rm-card[data-group="${group.id}"]`)
      if (!card) return
      const anyMatch = CATALOG.some((item) => item.group === group.id && !nodeInfo.get(item.id)!.el.classList.contains('is-dim'))
      card.classList.toggle('is-dim-card', !anyMatch && Boolean(q))
    })
  }

  return {
    refreshProgress(statusOf, starred) {
      statusFn = statusOf
      starredSet = starred
      for (const item of CATALOG) {
        const info = nodeInfo.get(item.id)!
        const st = statusOf(item.id)
        info.el.dataset.status = st
        info.el.classList.toggle('is-starred', starred.has(item.id))
      }
      for (const group of GROUPS) {
        const items = CATALOG.filter((c) => c.group === group.id)
        const done = items.filter((c) => statusOf(c.id) === 'mastered').length
        const total = items.length || 1
        cardFooters.get(group.id)!.textContent = `${items.length} 个模型 · 已掌握 ${done} / ${total}`
        const arc = cardProgressArcs.get(group.id)!
        const circumference = 2 * Math.PI * 13
        arc.setAttribute('stroke-dasharray', `${(done / total) * circumference} ${circumference}`)
      }
      applyVisibility()
    },
    setSearch(query) {
      currentQuery = query
      applyVisibility()
    },
    setFilter(filter) {
      currentFilter = filter
      applyVisibility()
    },
    focusGroup(groupId) {
      const box = boxes.get(groupId)
      if (!box) return
      scale = vbW < VB_W ? 1 : 1.25
      tx = vbW / 2 - (box.x + CARD_W / 2) * scale
      ty = vbH / 2 - (box.y + CARD_H / 2) * scale
      applyTransform()
      cardsLayer.querySelectorAll('.rm-card').forEach((c) => c.classList.remove('is-focused'))
      cardsLayer.querySelector(`.rm-card[data-group="${groupId}"]`)?.classList.add('is-focused')
    },
    focusNode(id) {
      const info = nodeInfo.get(id)
      if (!info) return
      scale = 1.55
      tx = vbW / 2 - info.x * scale
      ty = vbH / 2 - info.y * scale
      applyTransform()
    },
    zoomBy(factor) {
      const nextScale = Math.min(2.8, Math.max(0.55, scale * factor))
      const k = nextScale / scale
      tx = vbW / 2 - (vbW / 2 - tx) * k
      ty = vbH / 2 - (vbH / 2 - ty) * k
      scale = nextScale
      applyTransform()
    },
    resetView() {
      fitToView()
      cardsLayer.querySelectorAll('.rm-card').forEach((c) => c.classList.remove('is-focused'))
    },
    setEdgesVisible(visible) {
      edgesLayer.style.display = visible ? '' : 'none'
    },
    destroy() {
      svg.removeEventListener('pointerdown', onPointerDown)
      svg.removeEventListener('pointermove', onPointerMove)
      svg.removeEventListener('pointerup', onPointerUp)
      svg.removeEventListener('pointercancel', onPointerUp)
      svg.removeEventListener('wheel', onWheel)
    }
  }
}
