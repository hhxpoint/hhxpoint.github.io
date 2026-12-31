import type { BookMeta, ChapterJson, Loc, PageModel, PaperTheme, ReadingMode, TocItem } from '../../types/reading'
import { blockLength, renderFragment } from './blocks'
import { paginateChapter } from './paginator'
import { Hearth } from './hearth'
import { HearthAudio } from './audio'

interface ChapterCache {
  data: ChapterJson
  pages: PageModel[]
}

interface SavedState {
  ch?: number
  b?: number
  ts?: number
  off?: number
  fontSize?: number
  theme?: PaperTheme
  mode?: ReadingMode
  marks?: Array<{ ch: number; b: number; off: number; label: string; ts: number }>
}

const FONT_MIN = 13
const FONT_MAX = 22
const DEFAULT_FONT_ZH = 17
const DEFAULT_FONT_EN = 16.5

function clamp(v: number, a: number, b: number): number {
  return Math.max(a, Math.min(b, v))
}

function readSaved(slug: string): SavedState {
  try {
    const raw = localStorage.getItem(`weilu:progress:v1:${slug}`)
    if (!raw) return {}
    const parsed = JSON.parse(raw)
    return parsed && typeof parsed === 'object' ? (parsed as SavedState) : {}
  } catch {
    return {}
  }
}

export function initReader(): (() => void) | null {
  const root = document.querySelector<HTMLElement>('[data-reader-root]') as HTMLElement
  if (!root) return null
  const prevCleanup = (root as HTMLElement & { __rdCleanup?: () => void }).__rdCleanup
  if (prevCleanup) prevCleanup()

  const meta: BookMeta = JSON.parse(document.getElementById('rd-book-meta')?.textContent || '{}')
  const lang = meta.lang || 'zh'
  const aborter = new AbortController()
  const { signal } = aborter

  const els = {
    leftPage: root.querySelector<HTMLElement>('[data-rd-left-page]')!,
    rightPage: root.querySelector<HTMLElement>('[data-rd-right-page]')!,
    leftContent: root.querySelector<HTMLElement>('[data-rd-left-content]')!,
    rightContent: root.querySelector<HTMLElement>('[data-rd-right-content]')!,
    leftNum: root.querySelector<HTMLElement>('[data-rd-left-pnum]')!,
    rightNum: root.querySelector<HTMLElement>('[data-rd-right-pnum]')!,
    rightHead: root.querySelector<HTMLElement>('[data-rd-right-head]')!,
    spread: root.querySelector<HTMLElement>('[data-rd-spread]')!,
    leaf: root.querySelector<HTMLElement>('[data-rd-leaf]')!,
    leafFront: root.querySelector<HTMLElement>('[data-rd-leaf-front]')!,
    leafBack: root.querySelector<HTMLElement>('[data-rd-leaf-back]')!,
    leafShade: root.querySelector<HTMLElement>('[data-rd-leaf-shade]')!,
    prevBtn: root.querySelector<HTMLButtonElement>('[data-rd-prev]')!,
    nextBtn: root.querySelector<HTMLButtonElement>('[data-rd-next]')!,
    mPrevBtn: root.querySelector<HTMLButtonElement>('[data-rd-m-prev]')!,
    mNextBtn: root.querySelector<HTMLButtonElement>('[data-rd-m-next]')!,
    stage: root.querySelector<HTMLElement>('[data-rd-stage]')!,
    scrollWrap: root.querySelector<HTMLElement>('[data-rd-scroll]')!,
    scrollCol: root.querySelector<HTMLElement>('[data-rd-scroll-col]')!,
    curCh: root.querySelector<HTMLElement>('[data-rd-cur-ch]')!,
    progressLabel: root.querySelector<HTMLElement>('[data-rd-progress-label]')!,
    percent: root.querySelector<HTMLElement>('[data-rd-percent]')!,
    range: root.querySelector<HTMLInputElement>('[data-rd-progress]')!,
    tocDrawer: root.querySelector<HTMLElement>('[data-rd-toc]')!,
    tocList: root.querySelector<HTMLElement>('[data-rd-toc-list]')!,
    tocFilter: root.querySelector<HTMLInputElement>('[data-rd-toc-filter]')!,
    marksList: root.querySelector<HTMLElement>('[data-rd-marks-list]')!,
    markCount: root.querySelector<HTMLElement>('[data-rd-mark-count]')!,
    marksTab: root.querySelector<HTMLButtonElement>('[data-toc-tab="marks"]')!,
    tocTab: root.querySelector<HTMLButtonElement>('[data-toc-tab="toc"]')!,
    settings: root.querySelector<HTMLElement>('[data-rd-settings]')!,
    fontLabel: root.querySelector<HTMLElement>('[data-rd-font-label]')!,
    soundBtn: root.querySelector<HTMLButtonElement>('[data-rd-sound]')!,
    bookmarkBtn: root.querySelector<HTMLButtonElement>('[data-rd-bookmark]')!,
    ribbon: root.querySelector<HTMLElement>('[data-rd-ribbon]')!,
    hearthCanvas: root.querySelector<HTMLCanvasElement>('[data-rd-hearth]')!,
    toast: root.querySelector<HTMLElement>('[data-rd-toast]')!,
  }

  const saved = readSaved(meta.slug)
  let fontSize = clamp(saved.fontSize || (lang === 'zh' ? DEFAULT_FONT_ZH : DEFAULT_FONT_EN), FONT_MIN, FONT_MAX)
  let theme: PaperTheme = saved.theme === 'white' || saved.theme === 'candle' ? saved.theme : 'warm'
  let mode: ReadingMode = saved.mode === 'scroll' ? 'scroll' : 'book'
  let marks: NonNullable<SavedState['marks']> = Array.isArray(saved.marks) ? saved.marks!.slice(0, 80) : []

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const hearth = new Hearth(els.hearthCanvas, reducedMotion)
  hearth.start()
  const audio = new HearthAudio()

  const dataCache = new Map<number, Promise<ChapterJson>>()
  const pageCache = new Map<number, ChapterCache>()
  let fontEpoch = 0

  let spreadLeft: Loc = { ch: 0, pi: 0 }
  let curAnchor: { ch: number; b: number; off: number } = { ch: saved.ch || 0, b: saved.b ?? 0, off: saved.off ?? 0 }
  let turning = false
  let destroyed = false
  let toastTimer: number | null = null
  let saveTimer: number | null = null
  let scrollBuilt = false
  let scrollChapters = 0
  let scrollLoading = false

  const isSingle = () => window.innerWidth < 860

  function toast(msg: string): void {
    els.toast.textContent = msg
    els.toast.classList.add('is-show')
    if (toastTimer !== null) clearTimeout(toastTimer)
    toastTimer = window.setTimeout(() => els.toast.classList.remove('is-show'), 2000)
  }

  async function loadChapterData(ch: number): Promise<ChapterJson> {
    if (ch < 0 || ch >= meta.chapterCount) throw new Error('Chapter out of range: ' + ch)
    if (!dataCache.has(ch)) {
      dataCache.set(ch, fetch(`/reading-data/${meta.slug}/ch-${ch}.json`)
        .then(r => {
          if (!r.ok) throw new Error('HTTP ' + r.status)
          return r.json() as Promise<ChapterJson>
        })
        .catch(err => { dataCache.delete(ch); throw err }))
    }
    return dataCache.get(ch)!
  }

  async function getChapterCache(ch: number): Promise<ChapterCache> {
    const hit = pageCache.get(ch)
    if (hit) return hit
    const data = await loadChapterData(ch)
    if (pageCache.has(ch)) return pageCache.get(ch)!
    // measure against exact page content box width/height
    const probe = isSingle() ? els.leftPage : els.rightPage
    const contentProbe = isSingle() ? els.leftContent : els.rightContent
    const width = Math.max(200, contentProbe.clientWidth || probe.clientWidth - 56)
    const height = Math.max(260, contentProbe.clientHeight || probe.clientHeight - 110)
    const pages = paginateChapter(data, { pageWidth: width, pageHeight: height, fontSize })
    const entry = { data, pages }
    pageCache.set(ch, entry)
    return entry
  }

  async function nextLocSync(loc: Loc): Promise<Loc | null> {
    const cur = await getChapterCache(loc.ch)
    if (loc.pi + 1 < cur.pages.length) return { ch: loc.ch, pi: loc.pi + 1 }
    if (loc.ch + 1 >= meta.chapterCount) return null
    await getChapterCache(loc.ch + 1)
    return { ch: loc.ch + 1, pi: 0 }
  }

  async function prevLoc(loc: Loc): Promise<Loc | null> {
    if (loc.pi - 1 >= 0) return { ch: loc.ch, pi: loc.pi - 1 }
    if (loc.ch - 1 < 0) return null
    const prevCh = await getChapterCache(loc.ch - 1)
    return { ch: loc.ch - 1, pi: prevCh.pages.length - 1 }
  }

  // Right page of a spread never mixes chapters: chapter-end odd page sits alone.
  async function spreadRightOf(loc: Loc): Promise<Loc | null> {
    const entry = await getChapterCache(loc.ch)
    return loc.pi + 1 < entry.pages.length ? { ch: loc.ch, pi: loc.pi + 1 } : null
  }

  function fillPageSlot(slot: HTMLElement, contentEl: HTMLElement, numEl: HTMLElement, page: Loc | null, endpaperTitle?: string): void {
    contentEl.innerHTML = ''
    if (!page) {
      slot.classList.add('rd-endpaper')
      const end = document.createElement('div')
      end.className = 'rd-colophon'
      end.innerHTML = endpaperTitle
        ? `<div class="rd-colophon-mark"></div><p class="rd-colophon-end">${endpaperTitle}</p><p class="rd-colophon-sub">${meta.title} · ${meta.author}</p><a class="rd-colophon-link" href="/reading/">回围炉书房，挑下一本 →</a>`
        : `<div class="rd-colophon-orn">❦</div><p class="rd-colophon-sub">围炉 · 留一页空白，等炉火慢下来</p>`
      contentEl.appendChild(end)
      numEl.textContent = ''
      return
    }
    slot.classList.remove('rd-endpaper')
    const entry = pageCache.get(page.ch)
    if (!entry) return
    const pm = entry.pages[page.pi]
    const frag = document.createDocumentFragment()
    for (const f of pm.frags) frag.appendChild(renderFragment(f, entry.data.blocks))
    contentEl.appendChild(frag)
    numEl.textContent = String(page.pi + 1)
    if (contentEl === els.rightContent) {
      els.rightHead.textContent = entry.data.title
    } else {
      els.leftPage.querySelector<HTMLElement>('[data-rd-left-head]')!.textContent = entry.data.title
    }
  }

  function applyThemeAndFont(): void {
    root.dataset.theme = theme
    root.dataset.mode = mode
    root.classList.toggle('rd-single', isSingle())
    els.fontLabel.textContent = String(Math.round(fontSize))
    document.documentElement.style.setProperty('--rd-font-size', `${fontSize}px`)
    document.body.classList.toggle('rd-scroll-active', mode === 'scroll')
    els.stage.hidden = mode === 'scroll'
    els.scrollWrap.hidden = mode !== 'scroll'
    document.documentElement.classList.toggle('rd-long-scroll', mode === 'scroll')
    root.querySelectorAll<HTMLElement>('[data-rd-theme-btn]').forEach(b => b.classList.toggle('is-on', b.dataset.rdThemeBtn === theme))
    root.querySelectorAll<HTMLElement>('[data-rd-mode-btn]').forEach(b => b.classList.toggle('is-on', b.dataset.rdModeBtn === mode))
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'candle' ? '#1d1812' : '#efe8da')
  }

  function currentLeftAnchor(): { ch: number; b: number; off: number } {
    const entry = pageCache.get(spreadLeft.ch)
    const pm = entry?.pages[spreadLeft.pi]
    if (pm && pm.frags.length) {
      const f = pm.frags[0]
      return { ch: spreadLeft.ch, b: f.b, off: f.start }
    }
    return { ...curAnchor }
  }

  function bookProgressInfo(left: Loc): { frac: number; label: string } {
    const entry = pageCache.get(left.ch)
    const count = entry ? entry.pages.length : 1
    const chFrac = (left.pi + 0.5) / count
    const frac = clamp((left.ch + chFrac) / meta.chapterCount, 0, 1)
    const title = entry?.data.title || ''
    return { frac, label: `第 ${left.ch + 1} / ${meta.chapterCount} 章 · ${title}` }
  }

  function updateChrome(left: Loc | null): void {
    if (left) {
      const entry = pageCache.get(left.ch)
      els.curCh.textContent = entry?.data.title || meta.title
      const info = bookProgressInfo(left)
      els.progressLabel.textContent = info.label
      const pct = Math.round(info.frac * 100)
      els.percent.textContent = `${pct}%`
      els.range.value = String(Math.round(info.frac * 1000))
      const markHere = marks.some(m => m.ch === curAnchor.ch && m.b === curAnchor.b)
      els.bookmarkBtn.classList.toggle('is-on', markHere)
      // highlight active toc item
      els.tocList.querySelectorAll<HTMLElement>('[data-toc-ch]').forEach(li => {
        li.classList.toggle('is-current', Number(li.dataset.tocCh) === left.ch)
      })
    }
    // prev/next disabled state
    if (pageCache.has(spreadLeft.ch)) {
      els.prevBtn.disabled = spreadLeft.ch === 0 && spreadLeft.pi === 0
      els.nextBtn.disabled = false
      els.mPrevBtn.disabled = els.prevBtn.disabled
      els.mNextBtn.disabled = false
    }
  }

  async function renderSpreadStatic(left: Loc): Promise<void> {
    spreadLeft = left
    await getChapterCache(left.ch)
    let right: Loc | null = null
    if (!isSingle()) {
      right = await spreadRightOf(left)
    }
    fillPageSlot(els.leftPage, els.leftContent, els.leftNum, left)
    if (!isSingle()) {
      fillPageSlot(els.rightPage, els.rightContent, els.rightNum, right, right === null && left.ch + 1 >= meta.chapterCount ? '全书完' : undefined)
    }
    curAnchor = { ...currentLeftAnchor() }
    updateChrome(left)
    scheduleSave()
    // prefetch neighbors quietly
    void getChapterCache(left.ch + 1).catch(() => {})
    void getChapterCache(left.ch - 1).catch(() => {})
  }

  function scheduleSave(): void {
    if (saveTimer !== null) clearTimeout(saveTimer)
    saveTimer = window.setTimeout(flushSave, 220)
  }

  function flushSave(): void {
    if (destroyed) return
    try {
      const a = mode === 'scroll' ? curAnchor : currentLeftAnchor()
      curAnchor = { ...a }
      const payload: SavedState = { ch: a.ch, b: a.b, off: a.off, fontSize, theme, mode, marks, ts: Date.now() }
      localStorage.setItem(`weilu:progress:v1:${meta.slug}`, JSON.stringify(payload))
    } catch {}
  }

  function buildToc(): void {
    els.tocList.innerHTML = ''
    meta.toc.forEach((item: TocItem, idx: number) => {
      const li = document.createElement('li')
      li.dataset.tocCh = String(item.ch)
      li.dataset.search = `${item.label} ${item.sub || ''} ${(item.children || []).map(c => c.label).join(' ')}`.toLowerCase()
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = 'rd-toc-item'
      btn.innerHTML = `<span class="rd-toc-label">${escapeHtml(item.label)}</span>${item.sub ? `<small class="rd-toc-sub">${escapeHtml(item.sub)}</small>` : ''}`
      btn.addEventListener('click', () => { void jumpToAnchor({ ch: item.ch, b: item.b, off: 0 }); closeDrawers() }, { signal })
      li.appendChild(btn)
      if (item.children && item.children.length) {
        const subList = document.createElement('div')
        subList.className = 'rd-toc-children'
        for (const chItem of item.children.slice(0, 120)) {
          const cb = document.createElement('button')
          cb.type = 'button'
          cb.className = 'rd-toc-child'
          cb.textContent = chItem.label
          cb.addEventListener('click', () => { void jumpToAnchor({ ch: chItem.ch, b: chItem.b, off: 0 }); closeDrawers() }, { signal })
          subList.appendChild(cb)
        }
        li.appendChild(subList)
      }
      els.tocList.appendChild(li)
      void idx
    })
    renderMarks()
  }

  function escapeHtml(s: string): string {
    return s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch] || ch))
  }

  function renderMarks(): void {
    els.markCount.textContent = String(marks.length)
    els.marksList.innerHTML = ''
    if (!marks.length) {
      const empty = document.createElement('li')
      empty.className = 'rd-marks-empty'
      empty.textContent = '还没有红丝带书签。点顶栏「书签」或按 B 夹入一枚。'
      els.marksList.appendChild(empty)
      return
    }
    marks.slice().reverse().forEach(m => {
      const li = document.createElement('li')
      const go = document.createElement('button')
      go.type = 'button'
      go.className = 'rd-mark-go'
      go.innerHTML = `<strong>${escapeHtml(m.label)}</strong><small>第 ${m.ch + 1} 章 · ${new Date(m.ts).toLocaleDateString('zh-CN')}</small>`
      go.addEventListener('click', () => { void jumpToAnchor({ ch: m.ch, b: m.b, off: m.off }); closeDrawers() }, { signal })
      const del = document.createElement('button')
      del.type = 'button'
      del.className = 'rd-mark-del'
      del.setAttribute('aria-label', '删除书签')
      del.textContent = '×'
      del.addEventListener('click', () => {
        marks = marks.filter(x => !(x.ch === m.ch && x.b === m.b && x.off === m.off))
        renderMarks()
        renderSpreadBookmarksOnly()
        scheduleSave()
      }, { signal })
      li.append(go, del)
      els.marksList.appendChild(li)
    })
  }

  function renderSpreadBookmarksOnly(): void {
    const has = marks.some(m => m.ch === curAnchor.ch && m.b === curAnchor.b)
    els.bookmarkBtn.classList.toggle('is-on', has)
    els.ribbon.classList.toggle('is-bookmarked', has)
  }

  function toggleBookmark(): void {
    const a = curAnchor
    const existing = marks.findIndex(m => m.ch === a.ch && m.b === a.b)
    if (existing >= 0) {
      marks.splice(existing, 1)
      toast('已取下红丝带书签')
    } else {
      const entry = pageCache.get(a.ch)
      const label = entry?.data.title || meta.toc[a.ch]?.label || `第 ${a.ch + 1} 章`
      marks.push({ ch: a.ch, b: a.b, off: a.off, label, ts: Date.now() })
      if (marks.length > 80) marks = marks.slice(-80)
      toast('已夹入红丝带书签')
    }
    renderMarks()
    renderSpreadBookmarksOnly()
    flushSave()
  }

  function locatePageForAnchor(entry: ChapterCache, b: number, off: number): number {
    for (const p of entry.pages) {
      for (const f of p.frags) {
        if (f.b > b || (f.b === b && f.end > off)) return p.pi
      }
    }
    return Math.max(0, entry.pages.length - 1)
  }

  async function jumpToAnchor(a: { ch: number; b: number; off: number }): Promise<void> {
    const entry = await getChapterCache(clamp(a.ch, 0, meta.chapterCount - 1))
    const pi = locatePageForAnchor(entry, a.b, a.off)
    curAnchor = { ...a, ch: entry.data.i }
    if (mode === 'book') {
      const targetPi = isSingle() ? pi : pi - (pi % 2)
      await renderSpreadStatic({ ch: entry.data.i, pi: targetPi })
    } else {
      ensureScrollBuilt()
      const el = els.scrollCol.querySelector<HTMLElement>(`[data-scroll-ch="${a.ch}"]`)
      if (el) {
        const blocks = el.querySelectorAll<HTMLElement>('[data-b-idx]')
        const targetEl = blocks[a.b] || el
        window.scrollTo({ top: targetEl.getBoundingClientRect().top + window.scrollY - 84, behavior: reducedMotion ? 'auto' : 'smooth' })
      }
    }
  }

  async function turn(direction: 1 | -1): Promise<void> {
    if (turning || destroyed || mode !== 'book') return
    turning = true
    try {
      const single = isSingle()
      const curEntry = await getChapterCache(spreadLeft.ch)
      let targetLeft: Loc | null = null
      if (direction === 1) {
        if (single) {
          targetLeft = await nextLocSync(spreadLeft)
        } else {
          const nextPi = spreadLeft.pi + 2
          if (nextPi < curEntry.pages.length) targetLeft = { ch: spreadLeft.ch, pi: nextPi }
          else if (spreadLeft.ch + 1 < meta.chapterCount) targetLeft = { ch: spreadLeft.ch + 1, pi: 0 }
        }
      } else {
        if (single) {
          targetLeft = await prevLoc(spreadLeft)
        } else if (spreadLeft.pi >= 2) {
          targetLeft = { ch: spreadLeft.ch, pi: spreadLeft.pi - 2 }
        } else if (spreadLeft.ch > 0) {
          const prevCh = await getChapterCache(spreadLeft.ch - 1)
          const lastEven = prevCh.pages.length - 1 - ((prevCh.pages.length - 1) % 2)
          targetLeft = { ch: spreadLeft.ch - 1, pi: Math.max(0, lastEven) }
        }
      }

      if (!targetLeft) {
        if (direction === 1) toast('已到全书最后一页')
        return
      }

      // ensure target pages cached before animation
      await getChapterCache(targetLeft.ch)
      if (!single) await spreadRightOf(targetLeft)

      const oldLeft = spreadLeft
      const oldRight = single ? null : await spreadRightOf(oldLeft)
      // target right page (what sits underneath leaf while turning)
      const underLeft = targetLeft
      const underRight = single ? null : await spreadRightOf(underLeft)

      // set bottom pages under leaf
      fillPageSlot(els.leftPage, els.leftContent, els.leftNum, single ? targetLeft : underLeft)
      if (!single) fillPageSlot(els.rightPage, els.rightContent, els.rightNum, underRight)

      if (reducedMotion) {
        await renderSpreadStatic(targetLeft)
        return
      }

      audio.pageTurn(direction)
      const leaf = els.leaf
      const singleW = els.leftPage.clientWidth
      const originLeft = single ? true : direction === 1
      const angleFrom = single && direction === -1 ? -180 : 0
      const angleTo = direction === 1 ? -180 : 180
      const leafLeftPx = single ? els.leftPage.offsetLeft : (direction === 1 ? els.rightPage.offsetLeft : els.leftPage.offsetLeft)
      const resolvedLeafLeft = leafLeftPx

      const buildFace = (host: HTMLElement, pageLoc: Loc | null, halfWidth: number) => {
        host.innerHTML = ''
        const inner = document.createElement('div')
        inner.className = 'rd-leaf-inner'
        const hd = document.createElement('div')
        hd.className = 'rd-running-head'
        hd.textContent = pageLoc ? (pageCache.get(pageLoc.ch)?.data.title || '') : ''
        const bd = document.createElement('div')
        bd.className = 'rd-page-content rd-page-inner'
        const ft = document.createElement('div')
        ft.className = 'rd-running-foot'
        if (pageLoc) {
          const ent = pageCache.get(pageLoc.ch)!
          const pm = ent.pages[pageLoc.pi]
          if (pm) for (const f of pm.frags) bd.appendChild(renderFragment(f, ent.data.blocks))
          ft.textContent = String(pageLoc.pi + 1)
        }
        inner.append(hd, bd, ft)
        host.appendChild(inner)
        host.style.width = `${halfWidth}px`
      }

      leaf.style.width = `${single ? singleW : els.leftPage.offsetWidth}px`
      leaf.style.left = `${resolvedLeafLeft}px`
      leaf.style.transformOrigin = originLeft ? 'left center' : 'right center'
      leaf.style.transform = `rotateY(${angleFrom}deg)`
      leaf.classList.add('is-turning')

      try {
        if (single) {
          fillPageSlot(els.leftPage, els.leftContent, els.leftNum, direction === 1 ? targetLeft : oldLeft)
          buildFace(els.leafFront, direction === 1 ? oldLeft : targetLeft, singleW)
          buildFace(els.leafBack, targetLeft, singleW)
        } else if (direction === 1) {
          fillPageSlot(els.leftPage, els.leftContent, els.leftNum, oldLeft)
          fillPageSlot(els.rightPage, els.rightContent, els.rightNum, underRight)
          const pw = els.leftPage.offsetWidth
          buildFace(els.leafFront, oldRight, pw)
          buildFace(els.leafBack, targetLeft, pw)
        } else {
          const prevRight = await spreadRightOf(targetLeft)
          fillPageSlot(els.leftPage, els.leftContent, els.leftNum, targetLeft)
          fillPageSlot(els.rightPage, els.rightContent, els.rightNum, oldRight)
          const pw = els.leftPage.offsetWidth
          buildFace(els.leafFront, oldLeft, pw)
          buildFace(els.leafBack, prevRight || targetLeft, pw)
        }

        const dur = 820
        const t0 = performance.now()
        await new Promise<void>(resolve => {
          const step = (now: number) => {
            if (destroyed) { resolve(); return }
            const p = clamp((now - t0) / dur, 0, 1)
            const e = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2
            const ang = angleFrom + (angleTo - angleFrom) * e
            leaf.style.transform = `rotateY(${ang}deg)`
            const shade = Math.sin(Math.PI * p) * 0.26
            els.leafShade.style.opacity = String(shade)
            els.spread.style.setProperty('--rd-fold-shadow', (Math.sin(Math.PI * p) * 0.14).toFixed(3))
            if (p < 1) requestAnimationFrame(step)
            else resolve()
          }
          requestAnimationFrame(step)
        })
      } finally {
        leaf.classList.remove('is-turning')
        leaf.style.transform = ''
        els.leafShade.style.opacity = '0'
        els.spread.style.setProperty('--rd-fold-shadow', '0')
        if (!destroyed) await renderSpreadStatic(targetLeft)
      }
    } finally {
      turning = false
    }
  }

  // Drag to flip & tap zones
  let dragState: { startX: number; startY: number; active: boolean; cancelled: boolean } | null = null
  els.spread.addEventListener('pointerdown', (e: PointerEvent) => {
    if (mode !== 'book' || turning) return
    if ((e.target as HTMLElement).closest('a, button')) return
    dragState = { startX: e.clientX, startY: e.clientY, active: true, cancelled: false }
  }, { signal })
  window.addEventListener('pointermove', (e: PointerEvent) => {
    if (!dragState || !dragState.active) return
    const dx = e.clientX - dragState.startX
    const dy = e.clientY - dragState.startY
    if (!dragState.cancelled && Math.abs(dx) > 24 && Math.abs(dx) > Math.abs(dy) * 1.3) {
      dragState.cancelled = true
      const dir = dx < 0 ? 1 : -1
      const startLeft = spreadLeft
      void turn(dir).then(() => {
        // if turn cancelled? turn always completes on release; check threshold handled below
        void startLeft
      })
    }
  }, { signal })
  window.addEventListener('pointerup', () => { dragState = null }, { signal })

  // Corner peel hover
  const cornerNext = root.querySelector<HTMLElement>('[data-rd-corner-next]')!
  const cornerPrev = root.querySelector<HTMLElement>('[data-rd-corner-prev]')!
  cornerNext.addEventListener('mouseenter', () => { els.spread.classList.add('rd-hover-next') }, { signal })
  cornerNext.addEventListener('mouseleave', () => { els.spread.classList.remove('rd-hover-next') }, { signal })
  cornerPrev.addEventListener('mouseenter', () => { els.spread.classList.add('rd-hover-prev') }, { signal })
  cornerPrev.addEventListener('mouseleave', () => { els.spread.classList.remove('rd-hover-prev') }, { signal })
  cornerNext.addEventListener('click', () => { void turn(1) }, { signal })
  cornerPrev.addEventListener('click', () => { void turn(-1) }, { signal })
  els.ribbon.addEventListener('click', toggleBookmark, { signal })

  // Long-scroll mode
  function renderFullChapter(ch: ChapterJson): HTMLElement {
    const sec = document.createElement('section')
    sec.className = 'rd-scroll-chapter'
    sec.dataset.scrollCh = String(ch.i)
    ch.blocks.forEach((b, i) => {
      const el = renderFragment({ b: i, start: 0, end: blockLength(b) }, ch.blocks)
      el.dataset.bIdx = String(i)
      sec.appendChild(el)
    })
    return sec
  }

  function ensureScrollBuilt(): void {
    if (scrollBuilt) return
    scrollBuilt = true
    els.scrollCol.innerHTML = ''
    scrollChapters = 0
    void appendScrollChapters(3)
    const sentinel = document.createElement('div')
    sentinel.className = 'rd-scroll-sentinel'
    els.scrollWrap.appendChild(sentinel)
    const io = new IntersectionObserver(entries => {
      if (entries.some(en => en.isIntersecting)) void appendScrollChapters(1)
    }, { rootMargin: '800px 0px' })
    io.observe(sentinel)
    signal.addEventListener('abort', () => io.disconnect(), { once: true })
  }

  async function appendScrollChapters(n: number): Promise<void> {
    if (scrollLoading || scrollChapters >= meta.chapterCount) return
    scrollLoading = true
    try {
      for (let k = 0; k < n && scrollChapters < meta.chapterCount; k++) {
        const ch = await loadChapterData(scrollChapters)
        els.scrollCol.appendChild(renderFullChapter(ch))
        scrollChapters++
      }
    } finally {
      scrollLoading = false
    }
  }

  // Settings changes
  async function setFontSize(next: number): Promise<void> {
    fontSize = clamp(next, FONT_MIN, FONT_MAX)
    fontEpoch++
    pageCache.clear()
    applyThemeAndFont()
    if (mode === 'book') {
      // keep anchor by re-finding page
      await jumpToAnchor(curAnchor)
    }
    scheduleSave()
  }

  async function switchMode(nextMode: ReadingMode): Promise<void> {
    if (mode === nextMode) return
    mode = nextMode
    applyThemeAndFont()
    if (mode === "scroll") {
      ensureScrollBuilt()
      const targetCh = curAnchor.ch
      while (scrollChapters <= targetCh && scrollChapters < meta.chapterCount) await appendScrollChapters(1)
      requestAnimationFrame(() => {
        const el = els.scrollCol.querySelector<HTMLElement>(`[data-scroll-ch="${targetCh}"] [data-b-idx="${curAnchor.b}"]`)
        if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 80, behavior: "auto" })
        else window.scrollTo({ top: 0, behavior: "auto" })
      })
    } else {
      window.scrollTo({ top: 0, behavior: "auto" })
      await jumpToAnchor(curAnchor)
    }
    scheduleSave()
  }

  function closeDrawers(): void {
    els.tocDrawer.hidden = true
    els.settings.hidden = true
    root.classList.remove('rd-drawer-open')
  }

  // Wire controls
  els.prevBtn.addEventListener('click', () => { void turn(-1) }, { signal })
  els.nextBtn.addEventListener('click', () => { void turn(1) }, { signal })
  els.mPrevBtn.addEventListener('click', () => { void turn(-1) }, { signal })
  els.mNextBtn.addEventListener('click', () => { void turn(1) }, { signal })
  root.querySelector('[data-rd-toc-toggle]')?.addEventListener('click', () => {
    const willOpen = els.tocDrawer.hidden
    closeDrawers()
    els.tocDrawer.hidden = !willOpen
    root.classList.toggle('rd-drawer-open', willOpen)
    if (willOpen) {
      if (!els.tocTab.classList.contains('is-on')) els.tocTab.click()
      els.tocFilter.focus()
    }
  }, { signal })
  root.querySelector('[data-rd-toc-close]')?.addEventListener('click', closeDrawers, { signal })
  root.querySelector('[data-rd-settings-toggle]')?.addEventListener('click', () => {
    const willOpen = els.settings.hidden
    closeDrawers()
    els.settings.hidden = !willOpen
  }, { signal })
  root.querySelector('[data-rd-settings-close]')?.addEventListener('click', () => { els.settings.hidden = true }, { signal })

  els.tocFilter.addEventListener('input', () => {
    const q = els.tocFilter.value.trim().toLowerCase()
    els.tocList.querySelectorAll<HTMLElement>('li').forEach(li => {
      const text = (li.dataset.search || '') + ' ' + li.textContent!.toLowerCase()
      li.hidden = q.length > 0 && !text.includes(q)
    })
  }, { signal })

  els.tocTab.addEventListener('click', () => {
    els.tocTab.classList.add('is-on')
    els.marksTab.classList.remove('is-on')
    els.tocList.hidden = false
    els.marksList.hidden = true
    els.tocFilter.parentElement!.hidden = false
  }, { signal })
  els.marksTab.addEventListener('click', () => {
    els.marksTab.classList.add('is-on')
    els.tocTab.classList.remove('is-on')
    els.tocList.hidden = true
    els.marksList.hidden = false
    els.tocFilter.parentElement!.hidden = true
    renderMarks()
  }, { signal })

  els.bookmarkBtn.addEventListener('click', toggleBookmark, { signal })
  els.soundBtn.addEventListener('click', async () => {
    const on = await audio.toggle()
    els.soundBtn.setAttribute('aria-pressed', String(on))
    els.soundBtn.classList.toggle('is-on', on)
    els.soundBtn.querySelector('span')!.textContent = on ? '炉火声 · 开' : '炉火声 · 关'
  }, { signal })

  root.querySelectorAll<HTMLElement>('[data-rd-font-btn]').forEach(btn => {
    btn.addEventListener('click', () => {
      const delta = Number(btn.dataset.rdFontBtn || 0)
      void setFontSize(fontSize + delta * 1)
    }, { signal })
  })
  root.querySelectorAll<HTMLElement>('[data-rd-theme-btn]').forEach(btn => {
    btn.addEventListener('click', () => {
      theme = (btn.dataset.rdThemeBtn as PaperTheme) || 'warm'
      applyThemeAndFont()
      scheduleSave()
    }, { signal })
  })
  root.querySelectorAll<HTMLElement>('[data-rd-mode-btn]').forEach(btn => {
    btn.addEventListener('click', () => { void switchMode(btn.dataset.rdModeBtn as ReadingMode) }, { signal })
  })

  els.range.addEventListener('change', () => {
    const frac = Number(els.range.value) / 1000
    const ch = clamp(Math.floor(frac * meta.chapterCount), 0, meta.chapterCount - 1)
    void jumpToAnchor({ ch, b: 0, off: 0 })
  }, { signal })

  window.addEventListener('keydown', (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
      if (e.key === 'Escape') { (e.target as HTMLElement).blur(); closeDrawers() }
      return
    }
    if (e.key === 'ArrowRight' || e.key === 'PageDown' || (e.key === ' ' && mode === 'book' && !e.shiftKey)) { e.preventDefault(); void turn(1) }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp' || (e.key === ' ' && mode === 'book' && e.shiftKey)) { e.preventDefault(); void turn(-1) }
    else if (e.key === 't' || e.key === 'T') { const btn = root.querySelector<HTMLButtonElement>('[data-rd-toc-toggle]'); btn?.click() }
    else if (e.key === 'b' || e.key === 'B') { toggleBookmark() }
    else if (e.key === 'Escape') { closeDrawers() }
    else if (e.key === '+' || e.key === '=') { void setFontSize(fontSize + 1) }
    else if (e.key === '-') { void setFontSize(fontSize - 1) }
  }, { signal })

  let resizeTimer: number | null = null
  window.addEventListener('resize', () => {
    if (resizeTimer !== null) clearTimeout(resizeTimer)
    resizeTimer = window.setTimeout(() => {
      const wasSingle = root.classList.contains('rd-single')
      applyThemeAndFont()
      pageCache.clear()
      if (mode === 'book' && wasSingle !== isSingle()) void jumpToAnchor(curAnchor)
      else if (mode === 'book') void jumpToAnchor(curAnchor)
    }, 220)
  }, { signal })

  const onHide = () => flushSave()
  window.addEventListener('pagehide', onHide, { signal })
  document.addEventListener('astro:before-swap', onHide, { signal })
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushSave() }, { signal })

  // scroll mode anchor tracking
  let scrollTick = false
  window.addEventListener('scroll', () => {
    if (mode !== 'scroll' || scrollTick) return
    scrollTick = true
    requestAnimationFrame(() => {
      scrollTick = false
      const secs = els.scrollCol.querySelectorAll<HTMLElement>('[data-scroll-ch]')
      for (const sec of secs) {
        const r = sec.getBoundingClientRect()
        if (r.bottom > 140) {
          const chIdx = Number(sec.dataset.scrollCh)
          const nodes = sec.querySelectorAll<HTMLElement>('[data-b-idx]')
          let bestB = 0
          for (const n of nodes) {
            if (n.getBoundingClientRect().top <= 180) bestB = Number(n.dataset.bIdx)
            else break
          }
          curAnchor = { ch: chIdx, b: bestB, off: 0 }
          els.curCh.textContent = pageCache.get(chIdx)?.data.title || meta.toc[chIdx]?.label || ''
          els.progressLabel.textContent = `第 ${chIdx + 1} / ${meta.chapterCount} 章 · 长卷`
          els.percent.textContent = `${Math.round(((chIdx + 1) / meta.chapterCount) * 100)}%`
          scheduleSave()
          break
        }
      }
    })
  }, { signal, passive: true })

  const cleanup = (): void => {
    if (destroyed) return
    flushSave()
    destroyed = true
    aborter.abort()
    hearth.destroy()
    audio.stop()
    document.body.classList.remove('rd-scroll-active')
    document.documentElement.classList.remove('rd-long-scroll')
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', '#f3efe7')
    if (toastTimer !== null) clearTimeout(toastTimer)
    if (saveTimer !== null) clearTimeout(saveTimer)
    if (resizeTimer !== null) clearTimeout(resizeTimer)
  }
  ;(root as HTMLElement & { __rdCleanup?: () => void }).__rdCleanup = cleanup

  // Boot
  applyThemeAndFont()
  els.ribbon.classList.add('is-init')
  buildToc()
  renderMarks()

  void (async () => {
    try {
      if (document.fonts && document.fonts.ready) await document.fonts.ready
      const ch = clamp(saved.ch ?? 0, 0, meta.chapterCount - 1)
      const b = saved.b ?? 0
      const off = saved.off ?? 0
      if (mode === 'book') {
        await jumpToAnchor({ ch, b, off })
      } else {
        ensureScrollBuilt()
        document.documentElement.classList.add('rd-long-scroll')
        await appendScrollChapters(Math.min(2, ch + 1))
        const entry = await getChapterCache(ch)
        void entry
        requestAnimationFrame(() => {
          const el = els.scrollCol.querySelector<HTMLElement>(`[data-scroll-ch="${ch}"] [data-b-idx="${b}"]`)
          if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 84, behavior: 'auto' })
        })
      }
      renderSpreadBookmarksOnly()
    } catch (err) {
      console.error('[reading] boot error', err)
      toast('书页加载失败，请刷新重试')
    }
  })()

  return cleanup
}
