const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

let revealObserver: IntersectionObserver | null = null
let readingController: AbortController | null = null

function setupReveal(): void {
  revealObserver?.disconnect()
  const nodes = Array.from(document.querySelectorAll<HTMLElement>('.reveal:not(.is-in)'))
  if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    nodes.forEach((node) => node.classList.add('is-in'))
    return
  }
  document.documentElement.classList.add('reveal-ready')
  nodes.forEach((node) => node.classList.add('reveal-pending'))
  revealObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-in')
          revealObserver?.unobserve(entry.target)
        }
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.08 }
  )
  nodes.forEach((node) => revealObserver?.observe(node))
}

function setupMenu(): void {
  document.querySelectorAll<HTMLElement>('[data-menu-open]').forEach((trigger) => {
    if (trigger.dataset.bound === 'true') return
    trigger.dataset.bound = 'true'
    trigger.addEventListener('click', () => {
      const dialog = document.querySelector<HTMLDialogElement>('[data-menu-dialog]')
      if (!dialog) return
      if (typeof dialog.showModal === 'function') dialog.showModal()
      else dialog.setAttribute('open', '')
      document.body.style.overflow = 'hidden'
    })
  })

  document.querySelectorAll<HTMLDialogElement>('[data-menu-dialog]').forEach((dialog) => {
    if (dialog.dataset.bound === 'true') return
    dialog.dataset.bound = 'true'
    dialog.addEventListener('close', () => {
      document.body.style.overflow = ''
    })
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) dialog.close()
    })
    dialog.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', () => dialog.close())
    })
  })
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
    const field = document.createElement('textarea')
    field.value = text
    field.style.position = 'fixed'
    field.style.opacity = '0'
    document.body.appendChild(field)
    field.select()
    const copied = document.execCommand('copy')
    field.remove()
    return copied
  } catch {
    return false
  }
}

function setupCopyButtons(): void {
  document.querySelectorAll<HTMLElement>('[data-copy]').forEach((button) => {
    if (button.dataset.bound === 'true') return
    button.dataset.bound = 'true'
    button.addEventListener('click', async () => {
      const value = button.dataset.copy ?? ''
      if (!value) return
      const ok = await copyText(value)
      const original = button.dataset.label ?? button.textContent ?? '复制'
      button.dataset.label = original
      button.textContent = ok ? '已复制' : '复制失败'
      window.setTimeout(() => {
        button.textContent = button.dataset.label ?? original
      }, 1600)
    })
  })

  document.querySelectorAll<HTMLElement>('.prose pre').forEach((pre) => {
    if (pre.querySelector('.code-copy')) return
    pre.classList.add('has-copy')
    const button = document.createElement('button')
    button.type = 'button'
    button.className = 'code-copy'
    button.textContent = '复制'
    button.setAttribute('aria-label', '复制代码')
    button.addEventListener('click', async () => {
      const code = pre.querySelector('code')?.textContent ?? pre.textContent ?? ''
      const ok = await copyText(code)
      button.textContent = ok ? '已复制' : '复制失败'
      window.setTimeout(() => {
        button.textContent = '复制'
      }, 1600)
    })
    pre.appendChild(button)
  })
}

function setupReadingProgress(): void {
  readingController?.abort()
  const bar = document.querySelector<HTMLElement>('[data-reading-bar]')
  if (!bar) return
  readingController = new AbortController()
  const update = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight
    const progress = scrollable > 0 ? Math.min(1, window.scrollY / scrollable) : 0
    bar.style.transform = `scaleX(${progress})`
  }
  update()
  window.addEventListener('scroll', update, { passive: true, signal: readingController.signal })
  window.addEventListener('resize', update, { passive: true, signal: readingController.signal })
}

function setupPrint(): void {
  document.querySelectorAll<HTMLElement>('[data-print]').forEach((button) => {
    if (button.dataset.bound === 'true') return
    button.dataset.bound = 'true'
    button.addEventListener('click', () => window.print())
  })
}

function setupExternalLinks(): void {
  document.querySelectorAll<HTMLAnchorElement>('a[href^="http"]').forEach((link) => {
    if (!link.rel) link.rel = 'noopener noreferrer'
  })
}

function setupHeadingAnchors(): void {
  document.querySelectorAll<HTMLElement>('.prose h2[id], .prose h3[id]').forEach((heading) => {
    if (heading.querySelector('.heading-anchor')) return
    const anchor = document.createElement('a')
    anchor.className = 'heading-anchor'
    anchor.href = `#${heading.id}`
    anchor.setAttribute('aria-label', `链接到「${heading.textContent ?? ''}」`)
    anchor.textContent = '#'
    heading.appendChild(anchor)
  })
}

let tocController: AbortController | null = null

function setupTocSpy(): void {
  tocController?.abort()
  tocController = null
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('.toc a'))
  if (links.length === 0) return
  const byId = new Map<string, HTMLAnchorElement>()
  const headings: HTMLElement[] = []
  links.forEach((link) => {
    const id = decodeURIComponent(link.hash.slice(1))
    const heading = document.getElementById(id)
    if (heading) {
      byId.set(id, link)
      headings.push(heading)
    }
  })
  if (headings.length === 0) return

  const setActive = () => {
    const line = window.innerHeight * 0.28
    let current: HTMLElement | null = null
    for (const heading of headings) {
      if (heading.getBoundingClientRect().top <= line) current = heading
      else break
    }
    links.forEach((link) => link.classList.remove('is-active'))
    if (current) byId.get(current.id)?.classList.add('is-active')
  }
  tocController = new AbortController()
  setActive()
  window.addEventListener('scroll', setActive, { passive: true, signal: tocController.signal })
  window.addEventListener('resize', setActive, { signal: tocController.signal })
}

function init(): void {
  setupReveal()
  setupMenu()
  setupCopyButtons()
  setupReadingProgress()
  setupPrint()
  setupExternalLinks()
  setupHeadingAnchors()
  setupTocSpy()
}

document.addEventListener('astro:page-load', init)
document.addEventListener('DOMContentLoaded', init)
