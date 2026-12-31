import type { TraceRun } from '../../lib/algo/types'
import type { WorkerRequest, WorkerResponse } from './trace.worker'

type RunStage = 'loading-module' | 'running'

interface Pending {
  resolve: (trace: TraceRun) => void
  reject: (err: Error) => void
  onStage?: (stage: RunStage) => void
  timer: number
  moduleLoaded: boolean
}

export class TraceClient {
  private worker: Worker | null = null
  private seq = 0
  private pending = new Map<number, Pending>()
  private cache = new Map<string, TraceRun>()
  private cacheOrder: string[] = []

  private ensureWorker(): Worker {
    if (this.worker) return this.worker
    const w = new Worker(new URL('./trace.worker.ts', import.meta.url), { type: 'module' })
    w.onmessage = (event: MessageEvent<WorkerResponse>) => {
      const data = event.data
      const p = this.pending.get(data.reqId)
      if (!p) return
      if (data.type === 'loaded') {
        window.clearTimeout(p.timer)
        p.moduleLoaded = true
        p.timer = this.armComputeTimeout(data.reqId)
        p.onStage?.('running')
        return
      }
      window.clearTimeout(p.timer)
      this.pending.delete(data.reqId)
      if (data.ok) {
        p.resolve(data.trace)
      } else {
        // Failed during worker chunk import: dispose worker so next run gets a fresh module map.
        if (!p.moduleLoaded && this.pending.size === 0) this.resetWorker()
        p.reject(new Error(data.error))
      }
    }
    w.onerror = (event) => {
      event.preventDefault?.()
      const err = new Error('后台轨迹线程异常中断，已自动重置，请重试。')
      this.pending.forEach((p) => {
        window.clearTimeout(p.timer)
        p.reject(err)
      })
      this.pending.clear()
      w.terminate()
      if (this.worker === w) this.worker = null
    }
    this.worker = w
    return w
  }

  private armComputeTimeout(reqId: number): number {
    return window.setTimeout(() => {
      if (!this.pending.has(reqId)) return
      const p = this.pending.get(reqId)!
      this.pending.delete(reqId)
      this.resetWorker()
      p.reject(new Error('计算超过 8 秒：可能是死循环或输入规模太大。请缩小输入或检查格式后重试。'))
    }, 8000)
  }

  private armModuleTimeout(reqId: number): number {
    return window.setTimeout(() => {
      if (!this.pending.has(reqId)) return
      const p = this.pending.get(reqId)!
      this.pending.delete(reqId)
      this.resetWorker()
      p.reject(new Error('拉取算法模型超时（当前网络较慢），请点击重试或换个网络环境。'))
    }, 60000)
  }

  private resetWorker(): void {
    this.worker?.terminate()
    this.worker = null
  }

  runCustom(id: string, stdin: string, onStage?: (stage: RunStage) => void): Promise<TraceRun> {
    const key = `${id}\u0000${stdin}`
    const cached = this.cache.get(key)
    if (cached) return Promise.resolve(cached)

    onStage?.('loading-module')
    const worker = this.ensureWorker()
    const reqId = ++this.seq
    return new Promise<TraceRun>((resolve, reject) => {
      const timer = this.armModuleTimeout(reqId)
      this.pending.set(reqId, {
        timer,
        onStage,
        moduleLoaded: false,
        resolve: (trace) => {
          this.cache.set(key, trace)
          this.cacheOrder.push(key)
          while (this.cacheOrder.length > 10) {
            const oldest = this.cacheOrder.shift()!
            this.cache.delete(oldest)
          }
          resolve(trace)
        },
        reject
      })
      const msg: WorkerRequest = { reqId, id, stdin }
      worker.postMessage(msg)
    })
  }

  dispose(): void {
    this.pending.forEach((p) => {
      window.clearTimeout(p.timer)
      p.reject(new Error('页面已切换'))
    })
    this.pending.clear()
    this.resetWorker()
    this.cache.clear()
    this.cacheOrder = []
  }
}
