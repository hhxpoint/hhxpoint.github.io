import { loadAlgorithm } from '../../lib/algo/loaders'
import type { TraceRun } from '../../lib/algo/types'

export interface WorkerRequest {
  reqId: number
  id: string
  stdin: string
}

export type WorkerResponse =
  | { reqId: number; type: 'loaded' }
  | { reqId: number; type: 'result'; ok: true; trace: TraceRun }
  | { reqId: number; type: 'result'; ok: false; error: string }

self.onmessage = async (event: MessageEvent<WorkerRequest>) => {
  const { reqId, id, stdin } = event.data
  try {
    if (stdin.length > 50000) throw new Error('输入过长（上限 50,000 字符），请减小样本规模。')
    const mod = await loadAlgorithm(id)
    ;(self as unknown as Worker).postMessage({ reqId, type: 'loaded' } satisfies WorkerResponse)
    const trace = mod.run(stdin)
    if (!trace || !Array.isArray(trace.steps) || !trace.steps.length) {
      throw new Error('这个输入没有产生任何演示步骤，请检查输入格式。')
    }
    const res: WorkerResponse = { reqId, type: 'result', ok: true, trace }
    ;(self as unknown as Worker).postMessage(res)
  } catch (err) {
    const res: WorkerResponse = {
      reqId,
      type: 'result',
      ok: false,
      error: err instanceof Error ? err.message : String(err)
    }
    ;(self as unknown as Worker).postMessage(res)
  }
}
