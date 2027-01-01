/* 模型脉络馆 · 活演示引擎。零依赖，IntersectionObserver 懒加载后逐实例初始化。 */

const INK = '#2a241b'
const SOFT = '#5a4f40'
const RED = '#b73519'
const SEPIA = '#857866'
const PAPER = '#fbf7ee'

type Ctx = CanvasRenderingContext2D

function h<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag)
  if (cls) el.className = cls
  if (text !== undefined) el.textContent = text
  return el
}

function rng(seed: number): () => number {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function normal(rand: () => number): number {
  const u = Math.max(rand(), 1e-9)
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * rand())
}

function makeCanvas(parent: HTMLElement, w: number, hgt: number): { cv: HTMLCanvasElement; ctx: Ctx } {
  const cv = h('canvas', 'dm-canvas')
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  cv.width = w * dpr
  cv.height = hgt * dpr
  cv.style.aspectRatio = `${w} / ${hgt}`
  const ctx = cv.getContext('2d')!
  ctx.scale(dpr, dpr)
  parent.appendChild(cv)
  return { cv, ctx }
}

function control(parent: HTMLElement, label: string, min: number, max: number, step: number, val: number, fmt: (v: number) => string): { input: HTMLInputElement; value: () => number } {
  const wrap = h('label', 'dm-ctl')
  const top = h('span', 'dm-ctl-label')
  top.append(h('span', '', label))
  const num = h('span', 'dm-ctl-num', fmt(val))
  top.append(num)
  const input = h('input')
  input.type = 'range'
  input.min = String(min)
  input.max = String(max)
  input.step = String(step)
  input.value = String(val)
  input.addEventListener('input', () => { num.textContent = fmt(Number(input.value)) })
  wrap.append(top, input)
  parent.appendChild(wrap)
  return { input, value: () => Number(input.value) }
}

function btn(parent: HTMLElement, label: string, onClick: (b: HTMLButtonElement) => void): HTMLButtonElement {
  const b = h('button', 'dm-btn', label)
  b.type = 'button'
  b.addEventListener('click', () => onClick(b))
  parent.appendChild(b)
  return b
}

function row(parent: HTMLElement, cls = 'dm-row'): HTMLDivElement {
  const r = h('div', cls)
  parent.appendChild(r)
  return r
}

function bars(parent: HTMLElement, entries: { label: string; value: number; hot?: boolean }[], maxOverride?: number): void {
  const max = maxOverride ?? Math.max(...entries.map((e) => e.value), 1e-9)
  const wrap = h('div', 'dm-bars')
  for (const e of entries) {
    const r = h('div', 'dm-bar-row' + (e.hot ? ' is-hot' : ''))
    r.append(h('span', 'dm-bar-label', e.label))
    const track = h('span', 'dm-bar-track')
    const fill = h('span', 'dm-bar-fill')
    fill.style.width = `${Math.max(1.5, (Math.abs(e.value) / max) * 100)}%`
    track.append(fill)
    r.append(track)
    r.append(h('span', 'dm-bar-num', e.value >= 1 ? e.value.toFixed(2) : e.value.toFixed(3)))
    wrap.append(r)
  }
  parent.appendChild(wrap)
}

/* ── n-gram ─────────────────────────────────────────────── */
function initNgram(stage: HTMLElement): void {
  const corpus = '大 模 型 是 一 种 语 言 模 型 。 语 言 模 型 学 习 文 本 的 规 律 。 大 模 型 学 会 了 推 理 。 小 模 型 学 习 简 单 的 规 律 。 模 型 越 大 数 据 越 多 。 数 据 是 模 型 的 食 粮 。 语 言 是 智 能 的 载 体 。'.split(' ')
  const ctls = row(stage, 'dm-ctls')
  const nCtl = control(ctls, 'n（看前 n−1 字）', 2, 4, 1, 2, (v) => `${v}`)
  const gen = row(stage)
  const out = h('p', 'dm-text-out', '模 型')
  gen.append(out)
  const acts = row(stage, 'dm-ctls')
  const cand = h('div')
  stage.append(cand)

  function counts(ctx: string[]): Map<string, number> {
    const m = new Map<string, number>()
    const k = ctx.length
    for (let i = k; i < corpus.length; i++) {
      if (ctx.every((c, j) => corpus[i - k + j] === c)) {
        m.set(corpus[i], (m.get(corpus[i]) ?? 0) + 1)
      }
    }
    return m
  }

  let history: string[] = ['模', '型']
  function render(): void {
    const n = nCtl.value()
    const ctx = history.slice(-(n - 1))
    const m = counts(ctx)
    const total = [...m.values()].reduce((a, b) => a + b, 0)
    out.textContent = history.join(' ')
    cand.replaceChildren()
    const title = h('p', 'dm-note', `上下文「${ctx.join(' ')}」在语料中的后继分布（共 ${total} 次）`)
    cand.append(title)
    if (total === 0) {
      cand.append(h('p', 'dm-note', '这个上下文从未出现——这就是数据稀疏，n 越大越常见。'))
      return
    }
    bars(cand, [...m.entries()].sort((a, b) => b[1] - a[1]).map(([w, c]) => ({ label: w, value: c / total })))
  }

  btn(acts, '采样下一个字', () => {
    const n = nCtl.value()
    const m = counts(history.slice(-(n - 1)))
    const entries = [...m.entries()]
    if (!entries.length) return
    const total = entries.reduce((a, [, c]) => a + c, 0)
    let r = Math.random() * total
    for (const [w, c] of entries) {
      r -= c
      if (r <= 0) { history.push(w); break }
    }
    if (history.length > 26) history = history.slice(-26)
    render()
  })
  btn(acts, '重来', () => { history = ['模', '型']; render() })
  nCtl.input.addEventListener('input', render)
  render()
}

/* ── 词向量算术 ─────────────────────────────────────────── */
function initEmbed(stage: HTMLElement): void {
  const words: Record<string, [number, number]> = {
    国王: [0.95, 0.9], 王后: [-0.85, 0.92], 王子: [0.9, 0.55], 公主: [-0.9, 0.58],
    男人: [1.0, 0.1], 女人: [-1.0, 0.12],
    猫: [0.15, -0.75], 狗: [0.05, -0.85], 老虎: [0.35, -0.6],
    苹果: [-0.2, -1.15], 香蕉: [-0.35, -1.05],
    巴黎: [-1.3, -0.2], 法国: [-1.25, 0.25], 北京: [-0.6, -0.25], 中国: [-0.55, 0.3],
    跑: [1.3, -0.35], 走: [1.15, -0.5], 游泳: [1.05, -0.9]
  }
  const names = Object.keys(words)
  const ctls = row(stage, 'dm-ctls dm-embed-ctls')
  const sels: HTMLSelectElement[] = []
  const signs = ['A', '− B', '+ C']
  for (let i = 0; i < 3; i++) {
    const lab = h('label', 'dm-ctl')
    lab.append(h('span', 'dm-ctl-label', signs[i]))
    const s = h('select', 'dm-select')
    for (const w of names) {
      const o = h('option', '', w)
      o.value = w
      s.append(o)
    }
    s.value = i === 0 ? '国王' : i === 1 ? '男人' : '女人'
    lab.append(s)
    ctls.append(lab)
    sels.push(s)
  }
  const result = h('p', 'dm-big-result')
  stage.append(result)
  const { ctx } = makeCanvas(stage, 560, 300)

  function render(): void {
    const [a, b, c] = sels.map((s) => s.value)
    const v: [number, number] = [
      words[a][0] - words[b][0] + words[c][0],
      words[a][1] - words[b][1] + words[c][1]
    ]
    const scored = names
      .filter((w) => w !== a && w !== b && w !== c)
      .map((w) => {
        const u = words[w]
        const cos = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(...u) * Math.hypot(...v) || 1)
        return { w, cos }
      })
      .sort((p, q) => q.cos - p.cos)
    result.textContent = `${a} − ${b} + ${c} ≈ ${scored[0].w}（次近：${scored[1].w}、${scored[2].w}）`
    const W = 560, H = 300
    ctx.clearRect(0, 0, W, H)
    const px = (x: number) => W / 2 + x * 190
    const py = (y: number) => H / 2 - y * 110
    ctx.strokeStyle = 'rgba(42,36,27,0.18)'
    ctx.lineWidth = 0.6
    ctx.beginPath(); ctx.moveTo(20, H / 2); ctx.lineTo(W - 20, H / 2); ctx.stroke()
    ctx.beginPath(); ctx.moveTo(W / 2, 16); ctx.lineTo(W / 2, H - 16); ctx.stroke()
    for (const w of names) {
      const [x, y] = words[w]
      ctx.fillStyle = INK
      ctx.beginPath(); ctx.arc(px(x), py(y), 2.4, 0, 7); ctx.fill()
      ctx.font = '11px "Noto Serif SC", serif'
      ctx.fillStyle = SOFT
      ctx.fillText(w, px(x) + 6, py(y) + 4)
    }
    ctx.fillStyle = RED
    ctx.beginPath(); ctx.arc(px(v[0]), py(v[1]), 4, 0, 7); ctx.fill()
    ctx.fillText('算术结果', px(v[0]) + 8, py(v[1]) - 6)
    const best = words[scored[0].w]
    ctx.strokeStyle = RED
    ctx.setLineDash([4, 4])
    ctx.beginPath(); ctx.moveTo(px(v[0]), py(v[1])); ctx.lineTo(px(best[0]), py(best[1])); ctx.stroke()
    ctx.setLineDash([])
  }
  sels.forEach((s) => s.addEventListener('change', render))
  render()
}

/* ── MLP 决策边界（反向传播可视化） ─────────────────────── */
function initMlp(stage: HTMLElement): void {
  const rand = rng(7)
  const N = 160
  const X: number[][] = []
  const Y: number[] = []
  for (let i = 0; i < N; i++) {
    const r = i < N / 2 ? 0.32 + rand() * 0.1 : 0.68 + rand() * 0.14
    const a = rand() * Math.PI * 2
    X.push([Math.cos(a) * r, Math.sin(a) * r])
    Y.push(i < N / 2 ? 0 : 1)
  }
  const ctls = row(stage, 'dm-ctls')
  const hCtl = control(ctls, '隐藏神经元', 2, 24, 1, 8, (v) => `${v}`)
  const lrCtl = control(ctls, '学习率', 0.05, 2, 0.05, 0.6, (v) => v.toFixed(2))
  const acts = row(stage, 'dm-ctls')
  const { ctx } = makeCanvas(stage, 560, 300)
  const lossCv = h('canvas', 'dm-loss')
  stage.append(lossCv)
  const status = h('p', 'dm-note')
  stage.append(status)

  let H = 8
  let W1: number[][], b1: number[], W2: number[], b2: number
  let step = 0
  let running = false
  let losses: number[] = []

  function reset(): void {
    H = hCtl.value()
    const r = rng(11)
    W1 = Array.from({ length: H }, () => [normal(r) * 1.2, normal(r) * 1.2])
    b1 = new Array(H).fill(0)
    W2 = Array.from({ length: H }, () => normal(r))
    b2 = 0
    step = 0
    losses = []
    draw()
  }

  function trainStep(): number {
    const lr = lrCtl.value()
    const gW1 = W1.map(() => [0, 0]); const gb1 = new Array(H).fill(0)
    const gW2 = new Array(H).fill(0); let gb2 = 0
    let loss = 0
    for (let i = 0; i < N; i++) {
      const z1 = W1.map((w, j) => w[0] * X[i][0] + w[1] * X[i][1] + b1[j])
      const a1 = z1.map(Math.tanh)
      const z2 = a1.reduce((s, a, j) => s + a * W2[j], b2)
      const p = 1 / (1 + Math.exp(-z2))
      loss += -(Y[i] * Math.log(p + 1e-9) + (1 - Y[i]) * Math.log(1 - p + 1e-9)) / N
      const dz2 = (p - Y[i]) / N
      for (let j = 0; j < H; j++) {
        gW2[j] += a1[j] * dz2
        const dz1 = dz2 * W2[j] * (1 - a1[j] * a1[j])
        gW1[j][0] += dz1 * X[i][0]
        gW1[j][1] += dz1 * X[i][1]
        gb1[j] += dz1
      }
      gb2 += dz2
    }
    for (let j = 0; j < H; j++) {
      W1[j][0] -= lr * gW1[j][0]; W1[j][1] -= lr * gW1[j][1]
      b1[j] -= lr * gb1[j]; W2[j] -= lr * gW2[j]
    }
    b2 -= lr * gb2
    return loss
  }

  function predict(x: number, y: number): number {
    let z2 = b2
    for (let j = 0; j < H; j++) {
      z2 += Math.tanh(W1[j][0] * x + W1[j][1] * y + b1[j]) * W2[j]
    }
    return 1 / (1 + Math.exp(-z2))
  }

  function draw(): void {
    const W = 560, Hh = 300
    ctx.clearRect(0, 0, W, Hh)
    const grid = 56
    const cw = W / grid, ch = Hh / grid
    for (let gy = 0; gy < grid; gy++) {
      for (let gx = 0; gx < grid; gx++) {
        const x = (gx / grid) * 2 - 1
        const y = 1 - (gy / grid) * 2
        const p = predict(x, y)
        const conf = Math.abs(p - 0.5) * 2
        ctx.fillStyle = p > 0.5 ? `rgba(42,36,27,${0.03 + conf * 0.16})` : `rgba(183,53,25,${0.02 + conf * 0.1})`
        ctx.fillRect(gx * cw, gy * ch, cw + 0.5, ch + 0.5)
      }
    }
    for (let i = 0; i < N; i++) {
      const px = (X[i][0] + 1) * W / 2
      const py = (1 - X[i][1]) * Hh / 2
      ctx.beginPath()
      ctx.arc(px, py, 2.6, 0, 7)
      ctx.fillStyle = Y[i] ? INK : PAPER
      ctx.fill()
      ctx.strokeStyle = Y[i] ? INK : RED
      ctx.lineWidth = 1
      ctx.stroke()
    }
    lossCv.width = 560; lossCv.height = 56
    const lc = lossCv.getContext('2d')!
    lc.clearRect(0, 0, 560, 56)
    lc.strokeStyle = RED; lc.lineWidth = 1.4
    lc.beginPath()
    losses.forEach((l, i) => {
      const x = (i / Math.max(losses.length - 1, 1)) * 552 + 4
      const y = 50 - Math.min(l, 1.2) / 1.2 * 44
      i ? lc.lineTo(x, y) : lc.moveTo(x, y)
    })
    lc.stroke()
    status.textContent = `步数 ${step} · 当前损失 ${losses.length ? losses[losses.length - 1].toFixed(4) : '—'}（红圈 = 内圈类，墨点 = 外圈类）`
  }

  function loop(): void {
    if (!running) return
    for (let k = 0; k < 3; k++) { losses.push(trainStep()); step++ }
    if (losses.length > 220) losses = losses.slice(-220)
    draw()
    requestAnimationFrame(loop)
  }

  const runBtn = btn(acts, '开始训练', (b) => {
    running = !running
    b.textContent = running ? '暂停' : '继续训练'
    if (running) requestAnimationFrame(loop)
  })
  btn(acts, '重置', () => { running = false; runBtn.textContent = '开始训练'; reset() })
  hCtl.input.addEventListener('input', () => { running = false; runBtn.textContent = '开始训练'; reset() })
  reset()
}

/* ── 自注意力热力图 ─────────────────────────────────────── */
function initAttention(stage: HTMLElement): void {
  const tokens = ['我', '把', '书', '递给', '她', '因为', '她', '爱', '学习']
  const n = tokens.length
  const d = 24
  const rand = rng(42)
  const E = tokens.map((_, i) => Array.from({ length: d }, () => normal(rand) + Math.sin(i * 1.3)))
  const Wq = Array.from({ length: d }, () => Array.from({ length: d }, () => normal(rand) * 0.4))
  const Wk = Array.from({ length: d }, () => Array.from({ length: d }, () => normal(rand) * 0.4))
  const proj = (v: number[], W: number[][]) => W.map((row) => row.reduce((s, w, j) => s + w * v[j], 0))
  const Q = E.map((v) => proj(v, Wq))
  const K = E.map((v) => proj(v, Wk))
  const ctls = row(stage, 'dm-ctls')
  const sharp = control(ctls, '缩放倍率（1/√d 的手动版）', 0.1, 3, 0.05, 1, (v) => `×${v.toFixed(2)}`)
  const causal = h('label', 'dm-check')
  const cb = h('input'); cb.type = 'checkbox'
  causal.append(cb, h('span', '', '因果掩码（不看未来）'))
  ctls.append(causal)
  const { cv, ctx } = makeCanvas(stage, 560, 330)
  const detail = h('div')
  stage.append(detail)
  let selected = 6

  function weights(i: number): number[] {
    const s = K.map((_, j) => {
      const dot = Q[i].reduce((acc, q, k) => acc + q * K[j][k], 0)
      return dot / Math.sqrt(d) * sharp.value()
    })
    const masked = s.map((v, j) => (cb.checked && j > i ? -1e9 : v))
    const mx = Math.max(...masked)
    const ex = masked.map((v) => Math.exp(v - mx))
    const sum = ex.reduce((a, b) => a + b, 0)
    return ex.map((v) => v / sum)
  }

  function render(): void {
    const A = Q.map((_, i) => weights(i))
    const W = 560, Hh = 330
    ctx.clearRect(0, 0, W, Hh)
    const cell = 26, ox = 130, oy = 40
    ctx.font = '12px "Noto Serif SC", serif'
    tokens.forEach((t, j) => {
      ctx.fillStyle = SOFT
      ctx.fillText(t, ox + j * cell + 4, oy - 12)
      ctx.fillText(t, ox - 40, oy + j * cell + 17)
    })
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const v = A[i][j]
        const masked = cb.checked && j > i
        ctx.fillStyle = masked ? 'rgba(42,36,27,0.04)' : `rgba(42,36,27,${Math.min(v * 1.6, 0.92)})`
        ctx.fillRect(ox + j * cell, oy + i * cell, cell - 2, cell - 2)
        if (i === selected) {
          ctx.strokeStyle = RED
          ctx.lineWidth = 1
          ctx.strokeRect(ox + j * cell + 0.5, oy + i * cell + 0.5, cell - 3, cell - 3)
        }
      }
    }
    ctx.fillStyle = SEPIA
    ctx.font = 'italic 12px "Instrument Serif", serif'
    ctx.fillText(`query =「${tokens[selected]}」（点格子所在行切换）· 列 = key`, ox, oy + n * cell + 24)
    detail.replaceChildren()
    bars(detail, tokens.map((t, j) => ({ label: t, value: A[selected][j] })))
  }

  cv.addEventListener('click', (e) => {
    const rect = cv.getBoundingClientRect()
    const y = (e.clientY - rect.top) * (330 / rect.height)
    const i = Math.floor((y - 40) / 26)
    if (i >= 0 && i < n) { selected = i; render() }
  })
  sharp.input.addEventListener('input', render)
  cb.addEventListener('change', render)
  render()
}

/* ── RoPE 旋转 ──────────────────────────────────────────── */
function initRope(stage: HTMLElement): void {
  const ctls = row(stage, 'dm-ctls')
  const mCtl = control(ctls, 'query 位置 m', 0, 32, 1, 3, (v) => `${v}`)
  const nCtl = control(ctls, 'key 位置 n', 0, 32, 1, 9, (v) => `${v}`)
  const { ctx } = makeCanvas(stage, 560, 300)
  const out = h('p', 'dm-note')
  stage.append(out)

  function render(): void {
    const W = 560, Hh = 300
    const m = mCtl.value(), n = nCtl.value()
    const theta = 0.42
    const q: [number, number] = [1, 0.25]
    const k: [number, number] = [0.9, -0.35]
    const rot = (v: [number, number], a: number): [number, number] =>
      [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a)]
    const qm = rot(q, m * theta)
    const kn = rot(k, n * theta)
    const dot = qm[0] * kn[0] + qm[1] * kn[1]
    ctx.clearRect(0, 0, W, Hh)
    const cx = 150, cy = 150, R = 110
    ctx.strokeStyle = 'rgba(42,36,27,0.3)'
    ctx.lineWidth = 0.8
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, 7); ctx.stroke()
    ctx.beginPath(); ctx.arc(cx, cy, R * 0.66, 0, 7); ctx.stroke()
    const arrow = (v: [number, number], color: string, label: string) => {
      const x = cx + v[0] * R, y = cy - v[1] * R
      ctx.strokeStyle = color; ctx.lineWidth = 1.6
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke()
      ctx.fillStyle = color
      ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill()
      ctx.font = 'italic 14px "Instrument Serif", serif'
      ctx.fillText(label, x + 8, y - 6)
    }
    arrow(qm, INK, `q @ m=${m}`)
    arrow(kn, RED, `k @ n=${n}`)
    ctx.fillStyle = SEPIA
    ctx.font = 'italic 12px "Instrument Serif", serif'
    ctx.fillText('⟨R_m q, R_n k⟩ = q^T R_{n−m} k', 300, 40)
    ctx.strokeStyle = INK
    ctx.lineWidth = 1.2
    ctx.beginPath()
    for (let x = 0; x <= 240; x++) {
      const dist = (x / 240) * 32
      const val = q[0] * (k[0] * Math.cos(dist * theta) - k[1] * Math.sin(dist * theta)) +
                  q[1] * (k[0] * Math.sin(dist * theta) + k[1] * Math.cos(dist * theta))
      const y = 190 - val * 60
      x ? ctx.lineTo(300 + x, y) : ctx.moveTo(300 + x, y)
    }
    ctx.stroke()
    const cur = Math.abs(n - m)
    const curVal = q[0] * (k[0] * Math.cos(cur * theta) - k[1] * Math.sin(cur * theta)) +
                   q[1] * (k[0] * Math.sin(cur * theta) + k[1] * Math.cos(cur * theta))
    ctx.fillStyle = RED
    ctx.beginPath(); ctx.arc(300 + (cur / 32) * 240, 190 - curVal * 60, 4, 0, 7); ctx.fill()
    ctx.fillStyle = SEPIA
    ctx.fillText('相对距离 n−m →', 380, 268)
    out.textContent = `当前相对距离 ${n - m}，注意力点积 ${dot.toFixed(3)}。拖滑块可见：点积只随「距离」变化，与绝对位置无关。`
  }
  mCtl.input.addEventListener('input', render)
  nCtl.input.addEventListener('input', render)
  render()
}

/* ── 温度与核采样 ───────────────────────────────────────── */
function initTemperature(stage: HTMLElement): void {
  const cands: [string, number][] = [
    ['散射', 5.2], ['阳光', 4.4], ['大气', 3.9], ['光线', 3.1],
    ['因为', 2.6], ['蓝色', 2.2], ['眼睛', 1.4], ['天空', 1.1], ['苹果', 0.2], ['的', -0.4]
  ]
  stage.append(h('p', 'dm-note', '提示：「天空为什么是蓝色的？因为」——下面是模型对下一个词的原始 logits。'))
  const ctls = row(stage, 'dm-ctls')
  const tCtl = control(ctls, '温度 T', 0.1, 2.5, 0.05, 1, (v) => v.toFixed(2))
  const pCtl = control(ctls, '核采样 top-p', 0.3, 1, 0.01, 0.95, (v) => v.toFixed(2))
  const chart = h('div')
  stage.append(chart)
  const acts = row(stage, 'dm-ctls')
  const out = h('p', 'dm-big-result', '尚未采样')
  stage.append(out)

  function dist(): { label: string; p: number; keep: boolean }[] {
    const T = tCtl.value()
    const z = cands.map(([, l]) => Math.exp(l / T - 5.2 / T))
    const sum = z.reduce((a, b) => a + b, 0)
    const probs = z.map((v) => v / sum)
    const order = probs.map((p, i) => [p, i] as const).sort((a, b) => b[0] - a[0])
    const keep = new Set<number>()
    let acc = 0
    for (const [p, i] of order) {
      acc += p
      keep.add(i)
      if (acc >= pCtl.value()) break
    }
    return cands.map(([w], i) => ({ label: w, p: probs[i], keep: keep.has(i) }))
  }

  function render(): void {
    const d = dist()
    chart.replaceChildren()
    bars(chart, d.map((e) => ({ label: e.label + (e.keep ? '' : ' ✕'), value: e.p, hot: e.keep })))
  }

  btn(acts, '按当前分布采样', () => {
    const d = dist().filter((e) => e.keep)
    const sum = d.reduce((a, e) => a + e.p, 0)
    let r = Math.random() * sum
    for (const e of d) {
      r -= e.p
      if (r <= 0) { out.textContent = `采样结果：「${e.label}」`; return }
    }
  })
  tCtl.input.addEventListener('input', render)
  pCtl.input.addEventListener('input', render)
  render()
}

/* ── 分词器 ─────────────────────────────────────────────── */
function initTokenizer(stage: HTMLElement): void {
  const vocab = ('语言 模型 大模型 神经 网络 注意 注意力 机制 训练 数据 学习 深度 智能 人工 人工智能 生成 预训练 微调 推理 思维 思考 世界 知识 文本 序列 向量 参数 计算 算力  token tokenizer the a an is are of to and in on cat sat mat transformer attention sky blue because light scatter').split(' ')
  const sorted = [...new Set(vocab)].sort((a, b) => b.length - a.length)
  const area = h('textarea', 'dm-textarea')
  area.value = '大模型的注意力机制在学习语言，the cat sat on the mat，天空是 blue 的。'
  area.rows = 3
  stage.append(area)
  const chips = h('div', 'dm-chips')
  stage.append(chips)
  const stat = h('p', 'dm-note')
  stage.append(stat)

  function tokenize(text: string): string[] {
    const out: string[] = []
    let i = 0
    while (i < text.length) {
      const ch = text[i]
      if (/\s/.test(ch)) { i++; continue }
      let hit = ''
      for (const w of sorted) {
        if (text.startsWith(w, i)) { hit = w; break }
      }
      if (!hit) {
        const ascii = text.slice(i).match(/^[a-zA-Z]+/)
        if (ascii && ascii[0].length > 1 && !sorted.includes(ascii[0])) {
          // 生僻英文词：模拟 BPE 拆成子词片段
          const w = ascii[0]
          for (let j = 0; j < w.length; j += 2) out.push(w.slice(j, j + 2))
          i += w.length
          continue
        }
        hit = ch
      }
      out.push(hit)
      i += hit.length
    }
    return out
  }

  function render(): void {
    const text = area.value
    const toks = tokenize(text)
    chips.replaceChildren()
    toks.forEach((t, i) => {
      const c = h('span', 'dm-chip' + (i % 2 ? ' alt' : ''), t)
      c.title = `token #${1000 + (Array.from(t).reduce((a, ch) => a + ch.charCodeAt(0), 0) % 9000)}`
      chips.append(c)
    })
    const chars = text.replace(/\s/g, '').length
    stat.textContent = `${chars} 个字符 → ${toks.length} 个 token（压缩比 ${(chars / Math.max(toks.length, 1)).toFixed(2)} 字符/token）。把鼠标悬在色块上看 token id；试试输入生僻英文词，看它被子词拆开。`
  }
  area.addEventListener('input', render)
  render()
}

/* ── 缩放定律 ───────────────────────────────────────────── */
function initScaling(stage: HTMLElement): void {
  const ctls = row(stage, 'dm-ctls')
  const nCtl = control(ctls, '参数量 N（log10）', 6, 11.7, 0.1, 9.2, (v) => `10^${v.toFixed(1)}`)
  const dCtl = control(ctls, '数据量 D（log10 token）', 8, 13, 0.1, 11, (v) => `10^${v.toFixed(1)}`)
  const { ctx } = makeCanvas(stage, 560, 300)
  const out = h('p', 'dm-note')
  stage.append(out)
  const E = 1.69, A = 406.4, B = 410.7, alpha = 0.34, beta = 0.28

  function loss(N: number, D: number): number {
    return E + A / Math.pow(N, alpha) + B / Math.pow(D, beta)
  }

  function render(): void {
    const N = Math.pow(10, nCtl.value())
    const D = Math.pow(10, dCtl.value())
    const W = 560, Hh = 300
    ctx.clearRect(0, 0, W, Hh)
    const drawCurve = (ox: number, fn: (lg: number) => number, lo: number, hi: number, cur: number, label: string) => {
      const pw = 240, ph = 220, oy = 30
      let mn = Infinity, mx = -Infinity
      const pts: [number, number][] = []
      for (let i = 0; i <= 100; i++) {
        const lg = lo + (i / 100) * (hi - lo)
        const L = fn(lg)
        mn = Math.min(mn, L); mx = Math.max(mx, L)
        pts.push([lg, L])
      }
      const py = (L: number) => oy + ph - ((L - mn) / (mx - mn || 1)) * ph
      const px = (lg: number) => ox + ((lg - lo) / (hi - lo)) * pw
      ctx.strokeStyle = 'rgba(42,36,27,0.25)'
      ctx.lineWidth = 0.7
      ctx.strokeRect(ox, oy, pw, ph)
      ctx.strokeStyle = INK
      ctx.lineWidth = 1.5
      ctx.beginPath()
      pts.forEach(([lg, L], i) => { i ? ctx.lineTo(px(lg), py(L)) : ctx.moveTo(px(lg), py(L)) })
      ctx.stroke()
      const cL = fn(cur)
      ctx.fillStyle = RED
      ctx.beginPath(); ctx.arc(px(cur), py(cL), 4.5, 0, 7); ctx.fill()
      ctx.fillStyle = SEPIA
      ctx.font = 'italic 12px "Instrument Serif", serif'
      ctx.fillText(label, ox + 8, oy + ph + 20)
      return { cL }
    }
    drawCurve(30, (lg) => loss(Math.pow(10, lg), D), 6, 11.7, nCtl.value(), `L 随 N（固定 D）· 当前 L=${loss(N, D).toFixed(3)}`)
    drawCurve(300, (lg) => loss(N, Math.pow(10, lg)), 8, 13, dCtl.value(), 'L 随 D（固定 N）')
    const ratio = D / N
    out.textContent = `当前 D/N = ${ratio.toFixed(1)} token/参数。Chinchilla 算力最优约 20：${ratio < 15 ? '数据偏少，同算力下应减小模型、多喂数据。' : ratio > 60 ? '远超训练最优——若在意推理成本，这是划算的「过喂」。' : '接近 Chinchilla 训练最优配比。'}`
  }
  nCtl.input.addEventListener('input', render)
  dCtl.input.addEventListener('input', render)
  render()
}

/* ── RLHF 偏好学习 ──────────────────────────────────────── */
function initRlhf(stage: HTMLElement): void {
  const feats = ['信息量大', '简洁', '礼貌', '套话多']
  const cands = [
    { name: '回答 A', text: '直接给出步骤与公式，干脆利落。', f: [0.9, 0.9, 0.3, 0.05] },
    { name: '回答 B', text: '「作为一个 AI…」铺垫三段，最后才到重点。', f: [0.4, 0.15, 0.8, 0.9] },
    { name: '回答 C', text: '内容正确但冗长，附带大量免责与客套。', f: [0.75, 0.3, 0.9, 0.45] }
  ]
  let w = [0.3, 0.3, 0.5, 0.1]
  let rounds = 0
  stage.append(h('p', 'dm-note', '你是人类标注员：每次在两个回答里选更好的那个，奖励模型用 Bradley–Terry 更新权重，再看重排结果。'))
  const pairBox = row(stage, 'dm-rag-cards')
  const weightBox = h('div')
  const rankBox = h('div')
  stage.append(weightBox, rankBox)
  let pair: [number, number] = [0, 1]

  function score(f: number[]): number {
    return f.reduce((s, v, i) => s + v * w[i], 0)
  }

  function renderPair(): void {
    pairBox.replaceChildren()
    for (const idx of pair) {
      const c = cands[idx]
      const card = h('button', 'dm-choice')
      card.type = 'button'
      card.append(h('strong', '', c.name), h('span', '', c.text), h('em', '', '我更好 →'))
      card.addEventListener('click', () => choose(idx))
      pairBox.append(card)
    }
  }

  function renderWeights(): void {
    weightBox.replaceChildren()
    weightBox.append(h('p', 'dm-note', `奖励模型权重（已标注 ${rounds} 轮）`))
    bars(weightBox, feats.map((f, i) => ({ label: f, value: w[i] })), 1.2)
    rankBox.replaceChildren()
    rankBox.append(h('p', 'dm-note', '当前排序'))
    const ranked = [...cands].sort((a, b) => score(b.f) - score(a.f))
    bars(rankBox, ranked.map((c) => ({ label: c.name, value: Math.max(score(c.f), 0) })))
  }

  function choose(winner: number): void {
    const loser = pair[0] === winner ? pair[1] : pair[0]
    const fw = cands[winner].f, fl = cands[loser].f
    const diff = score(fw) - score(fl)
    const sig = 1 / (1 + Math.exp(-diff))
    const lr = 0.6
    w = w.map((wi, i) => Math.max(0, wi + lr * (1 - sig) * (fw[i] - fl[i])))
    rounds++
    const remaining = [0, 1, 2].filter((i) => i !== winner)
    pair = [winner, remaining[Math.floor(Math.random() * remaining.length)]]
    renderPair()
    renderWeights()
  }

  renderPair()
  renderWeights()
}

/* ── MoE 路由 ───────────────────────────────────────────── */
function initMoe(stage: HTMLElement): void {
  const tokens = ['我', '用', 'Python', '写', '诗', '和', '微分', '方程']
  const experts = ['代码专家', '文学专家', '数学专家', '通用专家']
  const rand = rng(5)
  const affinity = [
    [0.1, 0.6, 0.1, 0.9], [0.2, 0.4, 0.2, 0.8], [2.4, 0.1, 0.3, 0.4],
    [0.9, 0.5, 0.2, 0.7], [0.1, 2.3, 0.1, 0.5], [0.3, 0.6, 0.3, 0.9],
    [0.1, 0.1, 2.2, 0.5], [0.2, 0.2, 1.6, 0.6]
  ]
  const jitter = tokens.map(() => experts.map(() => rand() * 0.2))
  const ctls = row(stage, 'dm-ctls')
  const tCtl = control(ctls, '路由温度', 0.2, 2.5, 0.1, 0.8, (v) => v.toFixed(1))
  const tokRow = row(stage, 'dm-chips')
  const routeBox = h('div')
  const expBox = row(stage, 'dm-rag-cards')
  stage.append(routeBox, expBox)
  let sel = 2
  const loads = [0, 0, 0, 0]

  function probs(t: number): number[] {
    const T = tCtl.value()
    const z = affinity[t].map((a, i) => Math.exp((a + jitter[t][i]) / T))
    const s = z.reduce((a, b) => a + b, 0)
    return z.map((v) => v / s)
  }

  function render(): void {
    tokRow.replaceChildren()
    tokens.forEach((t, i) => {
      const c = h('button', 'dm-chip dm-chip-btn' + (i === sel ? ' alt' : ''), t)
      c.type = 'button'
      c.addEventListener('click', () => { sel = i; render() })
      tokRow.append(c)
    })
    const p = probs(sel)
    const top2 = p.map((v, i) => [v, i] as const).sort((a, b) => b[0] - a[0]).slice(0, 2).map(([, i]) => i)
    top2.forEach((i) => loads[i]++)
    routeBox.replaceChildren()
    routeBox.append(h('p', 'dm-note', `token「${tokens[sel]}」的路由分布，top-2 专家被激活（朱砂）`))
    bars(routeBox, experts.map((e, i) => ({ label: e, value: p[i], hot: top2.includes(i) })))
    expBox.replaceChildren()
    experts.forEach((e, i) => {
      const card = h('div', 'dm-doc' + (top2.includes(i) ? ' is-top' : ''))
      card.append(h('strong', '', e), h('span', '', top2.includes(i) ? `已激活 · 权重 ${p[i].toFixed(2)}` : '本步休眠，不消耗算力'))
      expBox.append(card)
    })
  }
  tCtl.input.addEventListener('input', render)
  render()
}

/* ── 扩散：加噪与去噪 ───────────────────────────────────── */
function initDiffusion(stage: HTMLElement): void {
  const rand = rng(3)
  const N = 420
  const base: [number, number][] = []
  for (let i = 0; i < N; i++) {
    const t = i / N
    if (i % 2 === 0) {
      const a = t * Math.PI * 3.2
      base.push([Math.cos(a) * (0.15 + t * 0.75), Math.sin(a) * (0.15 + t * 0.75)])
    } else {
      const a = t * Math.PI * 2
      base.push([0.42 + Math.cos(a) * 0.2 + normal(rand) * 0.02, -0.3 + Math.sin(a) * 0.2 + normal(rand) * 0.02])
    }
  }
  const noise: [number, number][] = base.map(() => [normal(rand), normal(rand)])
  const ctls = row(stage, 'dm-ctls')
  const tCtl = control(ctls, '时间步 t（0=原图，1000=纯噪声）', 0, 1000, 5, 350, (v) => `${v}`)
  const acts = row(stage, 'dm-ctls')
  const { ctx } = makeCanvas(stage, 560, 320)
  const ab = (t: number): number => {
    // 线性 β 调度下的累积 ᾱ 近似
    const b0 = 0.0001, b1 = 0.02
    const T = 1000
    const beta = b0 + (b1 - b0) * (t / T)
    return Math.exp(-(b0 * t + (b1 - b0) * t * t / (2 * T)) - beta * 0)
  }

  function draw(t: number): void {
    const a = Math.sqrt(ab(t))
    const b = Math.sqrt(1 - ab(t))
    const W = 560, Hh = 320
    ctx.clearRect(0, 0, W, Hh)
    for (let i = 0; i < N; i++) {
      const x = a * base[i][0] + b * noise[i][0]
      const y = a * base[i][1] + b * noise[i][1]
      ctx.fillStyle = `rgba(42,36,27,${0.35 + 0.4 * a})`
      ctx.beginPath()
      ctx.arc(W / 2 + x * 200, Hh / 2 - y * 130, 1.5, 0, 7)
      ctx.fill()
    }
    ctx.fillStyle = SEPIA
    ctx.font = 'italic 13px "Instrument Serif", serif'
    ctx.fillText(`x_t = ${a.toFixed(3)}·x0 + ${b.toFixed(3)}·ε`, 20, 26)
  }

  let anim = 0
  btn(acts, '▶ 反向去噪（理想轨迹）', () => {
    cancelAnimationFrame(anim)
    let t = 1000
    const tick = () => {
      t -= 14
      tCtl.input.value = String(Math.max(t, 0))
      tCtl.input.dispatchEvent(new Event('input'))
      if (t > 0) anim = requestAnimationFrame(tick)
    }
    tick()
  })
  btn(acts, '▶ 前向加噪', () => {
    cancelAnimationFrame(anim)
    let t = 0
    const tick = () => {
      t += 14
      tCtl.input.value = String(Math.min(t, 1000))
      tCtl.input.dispatchEvent(new Event('input'))
      if (t < 1000) anim = requestAnimationFrame(tick)
    }
    tick()
  })
  tCtl.input.addEventListener('input', () => draw(tCtl.value()))
  draw(tCtl.value())
  stage.append(h('p', 'dm-note', '注：此处演示前向加噪的闭式过程与「已知原图」的理想逆向轨迹；真实扩散模型用神经网络预测 ε，一步步把同样的逆过程走出来。'))
}

/* ── RAG 迷你检索 ───────────────────────────────────────── */
function initRag(stage: HTMLElement): void {
  const docs = [
    'Transformer 用自注意力让任意两个 token 直接交互，2017 年由 Vaswani 等人提出。',
    'GPT 系列只保留解码器，通过预测下一个词做生成式预训练。',
    'BERT 使用掩码语言模型，遮住 15% 的词让模型根据左右文猜测。',
    '扩散模型通过逐步加噪再学习逆过程来生成图像，DDPM 发表于 2020 年。',
    'RLHF 用人类偏好训练奖励模型，再用 PPO 优化策略，InstructGPT 是代表。',
    'Chinchilla 指出参数与数据应等比扩张，算力最优约为每参数 20 个 token。'
  ]
  const dim = 96
  function embed(text: string): number[] {
    const v = new Array(dim).fill(0)
    const chars = text.replace(/\s/g, '')
    for (let i = 0; i < chars.length; i++) {
      const bi = chars.slice(i, i + 2)
      let hv = 0
      for (const c of bi) hv = (hv * 131 + c.charCodeAt(0)) >>> 0
      v[hv % dim] += 1
    }
    const norm = Math.hypot(...v) || 1
    return v.map((x) => x / norm)
  }
  const D = docs.map(embed)
  const input = h('input', 'dm-input')
  input.value = 'BERT 是怎么训练的？'
  stage.append(input)
  const list = h('div')
  const prompt = h('pre', 'dm-prompt')
  stage.append(list, prompt)

  function render(): void {
    const q = embed(input.value)
    const scored = docs.map((d, i) => ({ d, s: D[i].reduce((acc, v, j) => acc + v * q[j], 0) }))
    const ranked = [...scored].sort((a, b) => b.s - a.s)
    const top = ranked.slice(0, 3)
    list.replaceChildren()
    bars(list, ranked.map((r) => ({ label: r.d.slice(0, 14) + '…', value: Math.max(r.s, 0), hot: top.includes(r) })))
    prompt.textContent = `依据以下资料回答，并注明出处：\n${top.map((r, i) => `[${i + 1}] ${r.d}`).join('\n')}\n\n问题：${input.value}`
  }
  input.addEventListener('input', render)
  render()
}

const registry: Record<string, (stage: HTMLElement) => void> = {
  ngram: initNgram,
  embed: initEmbed,
  mlp: initMlp,
  attention: initAttention,
  rope: initRope,
  temperature: initTemperature,
  tokenizer: initTokenizer,
  scaling: initScaling,
  rlhf: initRlhf,
  moe: initMoe,
  diffusion: initDiffusion,
  rag: initRag
}

export function initDemo(root: HTMLElement): void {
  const kind = root.dataset.demo
  const stage = root.querySelector<HTMLElement>('[data-stage]')
  if (!kind || !stage || root.dataset.ready) return
  const fn = registry[kind]
  if (!fn) return
  root.dataset.ready = '1'
  stage.replaceChildren()
  try {
    fn(stage)
  } catch (err) {
    stage.append(h('p', 'dm-note', '演示初始化失败，请刷新重试。'))
    console.error(`[models demo ${kind}]`, err)
  }
}
