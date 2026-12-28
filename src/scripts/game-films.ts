// Games use native video controls. Rebind only the new nodes on an Astro page swap.
const attached = new WeakSet<HTMLVideoElement>()
const selector = '.game-video-box video'

function initFilms() {
  for (const video of document.querySelectorAll<HTMLVideoElement>(selector)) {
    if (attached.has(video)) continue
    attached.add(video)

    // Chromium can reject a media source parsed in the router’s detached document.
    // Retry in the active document, preserving the existing preload policy.
    if (video.error || video.networkState === video.NETWORK_NO_SOURCE) video.load()

    const rail = video.parentElement?.querySelector<HTMLElement>('.film-stops')
    if (!rail) continue
    const buttons = Array.from(rail.querySelectorAll('button'))
    const times = buttons.map((button) => Number(button.dataset.at))
    let current = -1
    const sync = () => {
      const next = times.findIndex((time) => time > video.currentTime)
      const index = next === -1 ? buttons.length - 1 : next - 1
      if (current === index) return
      buttons[current]?.removeAttribute('aria-current')
      buttons[index]?.setAttribute('aria-current', 'time')
      current = index
    }
    buttons.forEach((button, i) => {
      button.addEventListener('click', () => {
        video.currentTime = times[i]
        // Keep native controls usable if the browser requires a second interaction.
        void video.play().catch(() => {})
      })
    })
    video.addEventListener('timeupdate', sync)
    video.addEventListener('seeked', sync)
    sync()
    rail.hidden = false
  }
}

initFilms()
document.addEventListener('astro:page-load', initFilms)
document.addEventListener('astro:before-swap', () => {
  document.querySelectorAll<HTMLVideoElement>(selector).forEach((video) => video.pause())
})

let printing: HTMLVideoElement[] = []
window.addEventListener('beforeprint', () => {
  printing = Array.from(document.querySelectorAll<HTMLVideoElement>(`${selector}[controls]`))
  printing.forEach((video) => { video.controls = false })
})
window.addEventListener('afterprint', () => {
  printing.forEach((video) => { video.controls = true })
  printing = []
})
