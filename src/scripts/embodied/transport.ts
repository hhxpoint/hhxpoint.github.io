export interface LiveTask {
  task_id: number
  language: string
}

export interface LiveChunk {
  chunk?: number
  mode: string
  t_ms?: number
  total_ms: number
  gpu_ms?: number
  pre_ms?: number
  post_ms?: number
  wall_ms?: number
  step?: number
}

export interface LiveState {
  type: string
  status?: string
  phase?: string
  message?: string
  task_id?: number
  episode_idx?: number
  instruction?: string
  step?: number
  max_steps?: number
  chunk_idx?: number
  mode?: string
  success?: boolean | null
  error?: string | null
  elapsed_ms?: number
  chunks?: LiveChunk[]
  summaries?: Record<string, { median?: number | null; mean?: number | null; n?: number } | null | undefined>
  frames?: { agent?: string; wrist?: string }
  equiv?: { max_abs_diff?: number; identical?: boolean; graph_ready?: boolean }
  graph_ready?: boolean
  graph_error?: string | null
}

export interface ConnSnapshot {
  live: boolean
  connecting: boolean
  base: string
  suite: string
  tasks: LiveTask[]
}

type StateFn = (m: LiveState) => void
type ConnFn = (c: ConnSnapshot) => void
type MsgFn = (text: string) => void

export class LiveClient {
  base = ''
  live = false
  connecting = false
  suite = ''
  tasks: LiveTask[] = []
  lastMsg: LiveState | null = null

  private ws: WebSocket | null = null
  private stateFns = new Set<StateFn>()
  private connFns = new Set<ConnFn>()
  private msgFns = new Set<MsgFn>()
  private disposed = false

  onState(fn: StateFn): () => void {
    this.stateFns.add(fn)
    return () => this.stateFns.delete(fn)
  }

  onConn(fn: ConnFn): () => void {
    this.connFns.add(fn)
    return () => this.connFns.delete(fn)
  }

  onMsg(fn: MsgFn): () => void {
    this.msgFns.add(fn)
    return () => this.msgFns.delete(fn)
  }

  private emitMsg(text: string): void {
    this.msgFns.forEach((f) => f(text))
  }

  private emitConn(): void {
    const snap: ConnSnapshot = {
      live: this.live,
      connecting: this.connecting,
      base: this.base,
      suite: this.suite,
      tasks: this.tasks
    }
    this.connFns.forEach((f) => f(snap))
  }

  async postApi(path: string, body?: Record<string, unknown>): Promise<Response> {
    if (!this.base) throw new Error('尚未连接实机后端')
    const res = await fetch(`${this.base}${path}`, {
      method: 'POST',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(8000)
    })
    return res
  }

  async connect(url: string): Promise<{ ok: true; tasks: number; suite: string } | { ok: false; error: string }> {
    const raw = url.trim().replace(/\/+$/, '')
    if (!/^https?:\/\//i.test(raw)) {
      const msg = '请输入以 http:// 或 https:// 开头的后端地址，例如 http://127.0.0.1:8090。'
      this.emitMsg(msg)
      return { ok: false, error: msg }
    }
    this.disconnect(true)
    this.base = raw
    this.connecting = true
    this.emitConn()
    this.emitMsg(`正在连接 ${raw}（5 秒超时）…`)

    try {
      const [stRes, tkRes] = await Promise.all([
        fetch(`${raw}/api/status`, { signal: AbortSignal.timeout(5000) }),
        fetch(`${raw}/api/tasks`, { signal: AbortSignal.timeout(5000) })
      ])
      if (!stRes.ok || !tkRes.ok) throw new Error(`HTTP status=${stRes.status}, tasks=${tkRes.status}`)
      const st = (await stRes.json()) as { suite?: string; mode?: string; graph_ready?: boolean }
      const tk = (await tkRes.json()) as { tasks?: LiveTask[]; suite?: string }
      if (this.disposed) return { ok: false, error: '已销毁' }

      this.tasks = tk.tasks || []
      this.suite = tk.suite || st.suite || 'libero'
      this.emitMsg(`已连接 ${raw}（suite=${this.suite}，任务数 ${this.tasks.length}），正在建立 WebSocket…`)

      const wsUrl = raw.replace(/^http/i, (m) => (m.toLowerCase() === 'https' ? 'wss' : 'ws')) + '/ws'
      const ws = new WebSocket(wsUrl)
      this.ws = ws
      ws.onopen = () => {
        if (this.ws !== ws || this.disposed) return
        this.connecting = false
        this.live = true
        this.emitConn()
        this.emitMsg(`已连接 ${raw}（WS 实时流已建立）。`)
      }
      ws.onmessage = (ev) => {
        if (this.ws !== ws) return
        try {
          const m = JSON.parse(String(ev.data)) as LiveState
          if (m.type !== 'state') return
          this.lastMsg = m
          this.stateFns.forEach((f) => f(m))
        } catch {
          // ignore malformed frame
        }
      }
      ws.onerror = () => {
        if (this.live && !this.disposed) this.emitMsg('WebSocket 出现异常：请检查本地服务或 SSH 隧道是否仍在运行。')
      }
      ws.onclose = () => {
        if (this.ws !== ws) return
        const wasLive = this.live
        this.ws = null
        this.live = false
        this.connecting = false
        if (wasLive && !this.disposed) {
          this.emitConn()
          this.emitMsg('WebSocket 已断开。离线实录档案继续可用。')
        }
      }

      await new Promise<void>((resolve, reject) => {
        const timer = window.setTimeout(() => reject(new Error('WebSocket 握手超时（5s）')), 5000)
        const prevOpen = ws.onopen
        ws.onopen = (ev) => {
          window.clearTimeout(timer)
          if (prevOpen) prevOpen.call(ws, ev)
          resolve()
        }
        const prevClose = ws.onclose
        ws.onclose = (ev) => {
          window.clearTimeout(timer)
          if (prevClose) prevClose.call(ws, ev)
          reject(new Error(`WebSocket 握手前关闭（code=${ev.code}）`))
        }
      })

      return { ok: true, tasks: this.tasks.length, suite: this.suite }
    } catch (err) {
      if (this.ws) {
        this.ws.onclose = null
        try { this.ws.close() } catch { /* noop */ }
        this.ws = null
      }
      this.connecting = false
      this.live = false
      this.emitConn()
      const detail = err instanceof Error ? err.message : '连接超时或拒绝'
      this.emitMsg(`未检测到实机服务（${detail}）。请确认本地 Docker/后端已启动，或已建立 SSH 隧道。`)
      return { ok: false, error: detail }
    }
  }

  disconnect(silent = false): void {
    if (this.ws) {
      this.ws.onclose = null
      try { this.ws.close() } catch { /* noop */ }
      this.ws = null
    }
    const had = this.live || this.connecting
    this.live = false
    this.connecting = false
    this.lastMsg = null
    this.emitConn()
    if (!silent && had) this.emitMsg('已手动断开实机连接。离线实录档案继续可用。')
  }

  dispose(): void {
    this.disposed = true
    this.disconnect(true)
    this.stateFns.clear()
    this.connFns.clear()
    this.msgFns.clear()
  }
}
