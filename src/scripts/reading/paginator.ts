import type { Block, ChapterJson, Fragment, PageModel } from '../../types/reading'
import { blockLength, renderFragment } from './blocks'

export interface PaginateOptions {
  pageWidth: number
  pageHeight: number
  fontSize: number
}

function sliceFragmentText(b: Block, start: number, end: number): string {
  return b.t === 'v' ? b.lines.slice(start, end).join('') : b.x.slice(start, end)
}

export function paginateChapter(chapter: ChapterJson, opts: PaginateOptions): PageModel[] {
  const { pageWidth, pageHeight, fontSize } = opts
  if (pageWidth < 120 || pageHeight < 160) {
    return fallbackPages(chapter)
  }
  const host = document.createElement('div')
  host.className = 'rd-measure-root'
  host.style.cssText = `position:fixed;left:-99999px;top:0;visibility:hidden;pointer-events:none;width:${pageWidth}px;`
  const flow = document.createElement('div')
  flow.className = 'rd-page-inner rd-measure-flow'
  flow.style.width = `${pageWidth}px`
  host.appendChild(flow)
  document.body.appendChild(host)
  flow.dataset.fontSize = String(fontSize)
  flow.style.fontSize = `${fontSize}px`

  const pages: PageModel[] = []
  let cur: Fragment[] = []

  const measureFlow = (): number => {
    if (!flow.firstElementChild) return 0
    const first = flow.getBoundingClientRect().top
    const last = flow.lastElementChild!.getBoundingClientRect().bottom
    const cs = getComputedStyle(flow)
    return last - first + parseFloat(cs.paddingBottom || '0') + parseFloat(cs.paddingTop || '0')
  }

  const isKeepNext = (b: Block): boolean => b.t === 'title' || b.t === 'h' || b.t === 'n'

  const flush = () => {
    if (!cur.length) return
    pages.push({ pi: pages.length, ch: chapter.i, frags: cur, isChapterStart: pages.length === 0 })
    cur = []
  }

  const fits = (candidate: Fragment[]): boolean => {
    flow.innerHTML = ''
    for (const f of candidate) flow.appendChild(renderFragment(f, chapter.blocks))
    return measureFlow() <= pageHeight + 1.5
  }

  try {
    const n = chapter.blocks.length
    for (let bi = 0; bi < n; bi++) {
      const b = chapter.blocks[bi]
      const len = blockLength(b)
      if (len === 0) continue
      const fullFrag: Fragment = { b: bi, start: 0, end: len }
      let candidate = [...cur, fullFrag]
      if (fits(candidate)) {
        if (isKeepNext(b) && bi + 1 < n) {
          // ensure at least a slice of next block also fits
          const nb = chapter.blocks[bi + 1]
          const nl = blockLength(nb)
          const probe: Fragment = { b: bi + 1, start: 0, end: Math.min(nl, nb.t === 'v' ? 2 : Math.min(28, nl)) }
          if (!fits([...candidate, probe])) {
            flush()
          }
        }
        cur.push(fullFrag)
        continue
      }

      // does not fit whole; find max prefix
      let lo = 0, hi = len
      while (lo < hi) {
        const mid = Math.ceil((lo + hi) / 2)
        const frag: Fragment = { b: bi, start: 0, end: mid }
        if (fits([...cur, frag])) lo = mid
        else hi = mid - 1
      }

      if (lo === 0) {
        // cannot fit even 1 line on current page
        if (cur.length) {
          flush()
          bi--
          continue
        }
        // empty page still doesn't fit single unit (giant unbreakable element): force page
        cur.push(fullFrag)
        continue
      }

      let cut = lo
      if (lo < len) {
        // widow guard: avoid tiny tail on next page
        flow.innerHTML = ''
        flow.appendChild(renderFragment({ b: bi, start: 0, end: len - lo }, chapter.blocks))
        const tailH = measureFlow()
        const minChunk = b.t === 'v' ? 3 : 34
        if (len - lo < minChunk || (b.t !== 'v' && tailH < 74)) {
          const back = Math.max(1, Math.floor((lo * 0.22)))
          cut = Math.max(1, lo - back)
        }
        // keep-with-next: if the next block is a heading chain and page break falls right before a tiny chunk, leave clean
      }

      const headFrag: Fragment = { b: bi, start: 0, end: cut }
      if (isKeepNext(b) && cur.length && !fits([...cur, { b: bi, start: 0, end: Math.min(len, cut) }])) {
        flush()
        bi--
        continue
      }
      if (!fits([...cur, headFrag]) && cur.length) {
        flush()
        bi--
        continue
      }
      cur.push(headFrag)
      if (cut < len) {
        flush()
        // re-insert remaining tail at bi by mutating a virtual copy via splice-free approach:
        // handle remaining text by processing remainder through a local loop
        let remStart = cut
        while (remStart < len) {
          let rLo = 0, rHi = len - remStart
          while (rLo < rHi) {
            const mid = Math.ceil((rLo + rHi) / 2)
            const f: Fragment = { b: bi, start: remStart, end: remStart + mid }
            if (fits([...cur, f])) rLo = mid
            else rHi = mid - 1
          }
          if (rLo === 0) {
            if (cur.length) { flush(); continue }
            rLo = Math.min(len - remStart, 8)
          }
          const remEnd = remStart + rLo
          if (remEnd < len) {
            const restLen = len - remEnd
            if (restLen < (b.t === 'v' ? 3 : 34) && remEnd - remStart > restLen) {
              const shift = Math.ceil(restLen / 2)
              const f: Fragment = { b: bi, start: remStart, end: remEnd - shift }
              cur.push(f)
            } else {
              cur.push({ b: bi, start: remStart, end: remEnd })
            }
          } else {
            cur.push({ b: bi, start: remStart, end: remEnd })
          }
          // determine actual end pushed
          const lastF = cur[cur.length - 1]
          remStart = lastF.end
          if (remStart < len) flush()
        }
      }
    }
    flush()
  } finally {
    host.remove()
  }

  if (!pages.length) pages.push({ pi: 0, ch: chapter.i, frags: [], isChapterStart: true })

  verifyLossless(chapter, pages)
  return pages
}

function verifyLossless(chapter: ChapterJson, pages: PageModel[]): void {
  const covered = new Array(chapter.blocks.length).fill(0)
  for (const p of pages) {
    for (const f of p.frags) {
      if (covered[f.b] !== f.start) {
        throw new Error(`Paginator lossless check failed at block ${f.b}: expected start ${covered[f.b]}, got ${f.start}`)
      }
      covered[f.b] = f.end
    }
  }
  chapter.blocks.forEach((b, i) => {
    if (covered[i] !== blockLength(b)) {
      throw new Error(`Paginator incomplete block ${i}: ${covered[i]} != ${blockLength(b)}`)
    }
  })
}

function fallbackPages(chapter: ChapterJson): PageModel[] {
  return [{
    pi: 0,
    ch: chapter.i,
    frags: chapter.blocks.map((b, i) => ({ b: i, start: 0, end: blockLength(b) })),
    isChapterStart: true,
  }]
}

export { sliceFragmentText }
