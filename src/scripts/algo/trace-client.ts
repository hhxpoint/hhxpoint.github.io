import type { TraceRun } from '../../lib/algo/types'
import type { WorkerRequest, WorkerResponse } from './trace.worker'

interface Pending {
  resolve: (trace: TraceRun) => void
  reject: (err: Error) => void
  timer: number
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
      window.clearTimeout(p.timer)
      this.pending.delete(data.reqId)
      if (data.ok) {
        p.resolve(data.trace)
      } else {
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

  runCustom(id: string, stdin: string): Promise<TraceRun> {
    const key = `${id}\u0000${stdin}`
    const cached = this.cache.get(key)
    if (cached) return Promise.resolve(cached)

    const worker = this.ensureWorker()
    const reqId = ++this.seq
    return new Promise<TraceRun>((resolve, reject) => {
      const timer = window.setTimeout(() => {
        if (!this.pending.has(reqId)) return
        this.pending.delete(reqId)
        worker.terminate()
        if (this.worker === worker) this.worker = null
        reject(new Error('计算超过 8 秒：可能是死循环或输入规模太大。请缩小输入或检查格式后重试。'))
      }, 8000)
      this.pending.set(reqId, {
        timer,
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
    this.worker?.terminate()
    this.worker = null
    this.cache.clear()
    this.cacheOrder = []
  }
}
