export class HearthAudio {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private noiseNode: AudioBufferSourceNode | null = null
  private timer: number | null = null
  private enabled = false

  isEnabled(): boolean {
    return this.enabled
  }

  async toggle(): Promise<boolean> {
    if (this.enabled) {
      this.stop()
      return false
    }
    await this.start()
    return this.enabled
  }

  async start(): Promise<void> {
    if (this.enabled) return
    const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctor) return
    try {
      this.ctx = new Ctor()
      await this.ctx.resume()
      const ctx = this.ctx
      this.master = ctx.createGain()
      this.master.gain.value = 0.0001
      this.master.gain.exponentialRampToValueAtTime(0.22, ctx.currentTime + 1.8)
      this.master.connect(ctx.destination)

      // brown noise rumble bed
      const len = ctx.sampleRate * 4
      const buf = ctx.createBuffer(1, len, ctx.sampleRate)
      const data = buf.getChannelData(0)
      let last = 0
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1
        last = (last + 0.02 * white) / 1.02
        data[i] = last * 3.4
      }
      const src = ctx.createBufferSource()
      src.buffer = buf
      src.loop = true
      const lp = ctx.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.value = 340
      lp.Q.value = 0.6
      const bedGain = ctx.createGain()
      bedGain.gain.value = 0.55
      src.connect(lp).connect(bedGain).connect(this.master)
      src.start()
      this.noiseNode = src

      // slow breathing modulation of rumble
      const lfo = ctx.createOscillator()
      lfo.frequency.value = 0.11
      const lfoGain = ctx.createGain()
      lfoGain.gain.value = 0.12
      lfo.connect(lfoGain).connect(bedGain.gain)
      lfo.start()

      this.scheduleCrackles()
      this.enabled = true
    } catch {
      this.stop()
    }
  }

  private scheduleCrackles(): void {
    const tick = () => {
      if (!this.ctx || !this.master || !this.enabled) return
      this.playCrackle()
      const next = 120 + Math.random() * 950 * (Math.random() < 0.18 ? 0.2 : 1)
      this.timer = window.setTimeout(tick, next)
    }
    this.timer = window.setTimeout(tick, 220)
  }

  private playCrackle(): void {
    const ctx = this.ctx
    if (!ctx || !this.master) return
    const count = 1 + Math.floor(Math.random() * 3)
    for (let i = 0; i < count; i++) {
      const t = ctx.currentTime + i * (0.012 + Math.random() * 0.035)
      const dur = 0.006 + Math.random() * 0.018
      const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * dur), ctx.sampleRate)
      const d = buf.getChannelData(0)
      for (let j = 0; j < d.length; j++) d[j] = (Math.random() * 2 - 1) * Math.pow(1 - j / d.length, 2)
      const node = ctx.createBufferSource()
      node.buffer = buf
      const bp = ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 900 + Math.random() * 2800
      bp.Q.value = 1.2
      const g = ctx.createGain()
      g.gain.value = 0.08 + Math.random() * 0.22
      node.connect(bp).connect(g).connect(this.master)
      node.start(t)
    }
  }

  pageTurn(direction: 1 | -1 = 1): void {
    if (!this.enabled || !this.ctx || !this.master) return
    const ctx = this.ctx
    const dur = 0.42
    const len = Math.ceil(ctx.sampleRate * dur)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) {
      const x = i / len
      const env = Math.sin(Math.PI * Math.min(1, x * 1.4)) * Math.exp(-2.2 * x)
      d[i] = (Math.random() * 2 - 1) * env
    }
    const node = ctx.createBufferSource()
    node.buffer = buf
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = 1.4
    const now = ctx.currentTime
    const f0 = direction > 0 ? 700 : 1500
    const f1 = direction > 0 ? 1900 : 650
    bp.frequency.setValueAtTime(f0, now)
    bp.frequency.exponentialRampToValueAtTime(f1, now + dur * 0.85)
    const g = ctx.createGain()
    g.gain.value = 0.26
    node.connect(bp).connect(g).connect(this.master)
    node.start(now)
  }

  stop(): void {
    this.enabled = false
    if (this.timer !== null) {
      clearTimeout(this.timer)
      this.timer = null
    }
    if (this.ctx) {
      try { this.noiseNode?.stop() } catch {}
      this.noiseNode = null
      void this.ctx.close().catch(() => {})
      this.ctx = null
      this.master = null
    }
  }
}
