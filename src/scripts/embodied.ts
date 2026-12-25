import { fetchJson, type Manifest } from './embodied/types'
import { initBench, type BenchHandle } from './embodied/bench'
import { initLatency } from './embodied/latency'
import { initBridge, initBenchmark, initPipeline, initVideo } from './embodied/extras'
import { LiveClient } from './embodied/transport'
import { initTerminal } from './embodied/terminal'

let cleanupCurrent: (() => void) | null = null
let bootToken = 0

async function boot(): Promise<void> {
  const root = document.getElementById('embodied-root')
  if (!root) return
  if (root.dataset.mounted === '1') return
  root.dataset.mounted = '1'
  const token = ++bootToken
  const localCleanups: (() => void)[] = []

  try {
    const manifest = await fetchJson<Manifest>('/embodied/manifest.json')
    if (token !== bootToken || !document.getElementById('embodied-root')) return
    const bench: BenchHandle = initBench(manifest)
    const liveClient = new LiveClient()
    localCleanups.push(() => bench.dispose())
    localCleanups.push(() => liveClient.dispose())
    initPipeline()
    initVideo()
    localCleanups.push(initBridge(liveClient))
    localCleanups.push(initTerminal({ bench, manifest, live: liveClient }))

    const autoLive = new URLSearchParams(window.location.search).get('autolive')
    if (autoLive !== null) {
      const target = autoLive && autoLive !== '1' ? autoLive : 'http://127.0.0.1:8090'
      let attempts = 0
      let timer: number | undefined
      const tryConnect = async () => {
        if (token !== bootToken) return
        const r = await liveClient.connect(target)
        attempts++
        if (!r.ok && attempts < 24 && token === bootToken) {
          timer = window.setTimeout(tryConnect, 5000)
        }
      }
      void tryConnect()
      localCleanups.push(() => window.clearTimeout(timer))
    }

    initBenchmark().catch((err) => console.warn('benchmark panel:', err))
    initLatency(bench).catch((err) => console.warn('latency panel:', err))
  } catch (err) {
    console.error('Failed to mount embodied bench:', err)
    root.dataset.mounted = '0'
  }

  cleanupCurrent = () => {
    localCleanups.forEach((fn) => fn())
    root.dataset.mounted = '0'
  }
}

function onBeforeSwap(): void {
  bootToken++
  if (cleanupCurrent) {
    cleanupCurrent()
    cleanupCurrent = null
  }
}

document.addEventListener('astro:page-load', () => void boot())
document.addEventListener('astro:before-swap', onBeforeSwap)
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => void boot(), { once: true })
} else {
  void boot()
}
