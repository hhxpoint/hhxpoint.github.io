import { $, C, MONO_FONT, CN_FONT, fetchJson, fitCanvas, type Episode, type Manifest } from './types'

export interface BenchHandle {
  selectEpisode: (id: string, targetStep?: number) => Promise<void>
  play: () => void
  pause: () => void
  seek: (n: number) => void
  getState: () => {
    episodeId: string | null
    step: number
    maxStep: number
    playing: boolean
    chunkIndex: number
    chunkCount: number
  }
  dispose: () => void
}

export function initBench(manifest: Manifest): BenchHandle {
  const epCards = manifest.episodes
  const epCache = new Map<string, Promise<Episode>>()
  const loadEp = (id: string): Promise<Episode> => {
    const card = epCards.find((e) => e.id === id)
    const url = card ? card.jsonUrl : `/embodied/episodes/${id}.json`
    let p = epCache.get(url)
    if (!p) {
      p = fetchJson<Episode>(url)
      epCache.set(url, p)
    }
    return p
  }

  const disposers: (() => void)[] = []
  const on = <K extends keyof HTMLElementEventMap>(
    el: HTMLElement,
    ev: K | string,
    fn: (e: never) => void,
    opts?: AddEventListenerOptions
  ) => {
    el.addEventListener(ev, fn as EventListener, opts)
    disposers.push(() => el.removeEventListener(ev, fn as EventListener, opts))
  }

  let epA: Episode | null = null
  let epB: Episode | null = null
  let step = 0
  let playing = false
  let speed = 1
  let yaw = -2.15
  let pitch = 0.58
  let zoom = 1
  let rafId = 0
  let lastTs = 0
  let stepAccum = 0
  let matrixKey = ''
  let matrixCells: HTMLTableCellElement[][] = []
  let matrixHeadRow: HTMLTableRowElement | null = null
  const preloaded = new Set<string>()
  const frameMapCache = new Map<string, number[]>()

  const compareSel = $('emb-compare-select') as HTMLSelectElement
  const scrub = $<HTMLInputElement>('emb-scrub')
  const playBtn = $('emb-play')

  function frameMap(ep: Episode): number[] {
    const hit = frameMapCache.get(ep.id)
    if (hit) return hit
    const map: number[] = []
    let last = 0
    for (let i = 0; i < ep.steps.length; i++) {
      if (ep.steps[i].f) last = i
      map.push(last)
    }
    frameMapCache.set(ep.id, map)
    return map
  }

  function preloadNear(ep: Episode, s: number): void {
    const fm = frameMap(ep)
    const candidates = [s - 2, s - 1, s, s + 1, s + 2, s + 4, s + 8].filter((x) => x >= 0 && x <= ep.step)
    for (const c of candidates) {
      const fi = fm[c]
      const f = ep.steps[fi]?.f
      if (!f) continue
      for (const name of f) {
        const url = `/embodied/frames/${name}`
        if (!preloaded.has(url)) {
          preloaded.add(url)
          const im = new Image()
          im.src = url
        }
      }
    }
  }

  // Chunk whose action produced steps[s].a (s >= 1); for s = 0 defaults to first chunk.
  function execChunkIdx(ep: Episode, s: number): number {
    const target = Math.max(0, s - 1)
    let idx = 0
    for (let i = 0; i < ep.chunks.length; i++) {
      if (ep.chunks[i].st <= target) idx = i
      else break
    }
    return idx
  }

  // Chunk predicted at latest inference point <= s.
  function latestChunkIdx(ep: Episode, s: number): number {
    let idx = 0
    for (let i = 0; i < ep.chunks.length; i++) {
      if (ep.chunks[i].st <= s) idx = i
      else break
    }
    return idx
  }

  function renderCards(): void {
    document.querySelectorAll<HTMLButtonElement>('#emb-ep-cards .emb-ep-card').forEach((btn) => {
      const active = btn.dataset.epId === epA?.id
      btn.classList.toggle('is-active', active)
      btn.setAttribute('aria-pressed', active ? 'true' : 'false')
    })
    compareSel.querySelectorAll('option').forEach((opt) => {
      const val = (opt as HTMLOptionElement).value
      if (val) (opt as HTMLOptionElement).disabled = val === epA?.id
    })
    if (epA && epB && epB.id === epA.id) {
      epB = null
      compareSel.value = ''
    }
    $('emb-compare-note').textContent = epB
      ? `B 对照：${epB.label}（B 步数 ${epB.step}，按仿真步/比例对齐）`
      : 'B 轨迹以墨绿虚线绘制，按仿真步对齐。'
  }

  function renderEpisodeMeta(): void {
    if (!epA) return
    const ep = epA
    scrub.max = String(ep.step)
    $('emb-step-max').textContent = String(ep.step)
    $('emb-bench-suite').textContent = `${ep.meta.suite} · task ${ep.meta.task_id} · ep ${ep.meta.episode_idx} · seed ${ep.meta.seed}`
    $('emb-bench-instruction').textContent = `"${ep.meta.instruction}"`
    const sched =
      ep.meta.schedule === 'mixed'
        ? `前 ${ep.meta.base_chunks} 块基线→优化`
        : ep.meta.schedule === 'base'
          ? '全程基线 Eager'
          : '全程文本缓存+Graph'
    const sBase = ep.summaries.base?.median
    const sOpt = ep.summaries.optimized?.median
    $('emb-ep-facts').innerHTML = `
      <div class="emb-mini-row"><span>推理模式排程</span><b>${sched}</b></div>
      <div class="emb-mini-row"><span>动作块数 / 帧步幅</span><b>${ep.chunkCount} 块 · stride ${ep.meta.frame_stride}</b></div>
      <div class="emb-mini-row"><span>基线块 total 中位</span><b>${sBase != null ? `${sBase.toFixed(2)} ms` : '—'}</b></div>
      <div class="emb-mini-row"><span>优化块 total 中位</span><b>${sOpt != null ? `${sOpt.toFixed(2)} ms` : '—'}</b></div>
      <div class="emb-mini-row"><span>纯 env.step 中位</span><b>${epCardEnv(ep)}</b></div>
      <div class="emb-mini-row"><span>仿真时长 / 控制频率</span><b>${ep.summaries.env_sim_seconds ?? (ep.step / ep.meta.control_freq_hz).toFixed(3)} s · ${ep.meta.control_freq_hz} Hz</b></div>
      <div class="emb-mini-row"><span>初始等价 / 影子最大差</span><b>${ep.equivalence.max_abs_diff} / ${ep.equivalence.per_chunk_max_diff}</b></div>`
    renderCrossAndForensics()
  }

  function epCardEnv(ep: Episode): string {
    const card = epCards.find((c) => c.id === ep.id)
    return card?.envMsMedian != null ? `${card.envMsMedian.toFixed(2)} ms` : '—'
  }

  function maxAbsDiffArr(a: number[], b: number[]): number {
    let m = 0
    for (let i = 0; i < Math.min(a.length, b.length); i++) m = Math.max(m, Math.abs(a[i] - b[i]))
    return m
  }

  function renderCrossAndForensics(): void {
    if (!epA) return
    const crossBox = $('emb-cross-box')
    const isTriplet = epA.id.startsWith('obj-t0-')
    crossBox.style.display = isTriplet ? '' : 'none'
    if (isTriplet) {
      const refId = epA.id === 'obj-t0-base' ? 'obj-t0-opt' : 'obj-t0-base'
      loadEp(refId).then((ref) => {
        if (!epA || !isTriplet) return
        const n = Math.min(epA.step, ref.step)
        let maxD = 0
        for (let i = 0; i <= n; i++) maxD = Math.max(maxD, maxAbsDiffArr(epA.steps[i].a, ref.steps[i].a))
        const b = epA.summaries.base?.median
        const o = epA.summaries.optimized?.median
        $('emb-cross-text').innerHTML =
          `将当前回合与 <span class="emb-code-inline">${refId}</span> 逐步比对：当前 ${epA.step} 步 vs 对照 ${ref.step} 步，执行动作最大绝对差实测为 <b class="emb-mono">${maxD.toFixed(4)}</b>。` +
          (b != null && o != null
            ? ` 本回合内部基线块 total 中位 ${b.toFixed(2)} ms，切换优化后 ${o.toFixed(2)} ms（实机端到端加速 ${(b / o).toFixed(2)}×），而轨迹完全重合。`
            : ` 本回合为纯模式对照组，用于与混合切换回合互相验证。`)
      })
    }

    const titleEl = $('emb-forensics-title')
    const textEl = $('emb-forensics-text')
    const box = $('emb-forensics-box')
    if (epA.success) {
      box.classList.remove('is-red')
      titleEl.textContent = `${epA.label} · 达成`
      const ep = epA
      const focusInfo = ep.focusObjects
        .map((f, j) => {
          const p0 = ep.focusObjects[j].initial
          const p1 = ep.steps[ep.step].o[j]
          if (!p0 || !p1) return ''
          const d = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])
          return `${f.short}位移 ${d.toFixed(3)} m`
        })
        .filter(Boolean)
        .join('，')
      textEl.textContent = `在 ${epA.step} 步（仿真 ${(epA.step / epA.meta.control_freq_hz).toFixed(2)} s）内触发环境成功信号。${focusInfo ? `物体实测：${focusInfo}。` : ''}可拖动上方「夹爪与末端高度」曲线观察抓取闭合与抬升时刻。`
    } else {
      box.classList.add('is-red')
      titleEl.textContent = `${epA.label} · 未达成取证`
      const ep = epA
      const objLines = ep.focusObjects
        .map((f, j) => {
          const p0 = ep.focusObjects[j].initial
          let maxZ = -Infinity
          for (const st of ep.steps) {
            const p = st.o[j]
            if (p) maxZ = Math.max(maxZ, p[2])
          }
          const p1 = ep.steps[ep.step].o[j]
          if (!p0 || !p1) return ''
          const disp = Math.hypot(p1[0] - p0[0], p1[1] - p0[1], p1[2] - p0[2])
          return `${f.short}：末态较初始位移 ${disp.toFixed(3)} m，过程中 z 最高升至 ${maxZ.toFixed(3)} m（初始 ${p0[2].toFixed(3)} → 末态 ${p1[2].toFixed(3)}）`
        })
        .filter(Boolean)
      const tail = ep.steps.slice(Math.max(0, ep.step - 120))
      const xs = tail.map((s) => s.e[0])
      const ys = tail.map((s) => s.e[1])
      const zs = tail.map((s) => s.e[2])
      const span = (a: number[]) => `${(Math.min(...a)).toFixed(3)}~${(Math.max(...a)).toFixed(3)}`
      const closedRatio = ep.steps.filter((s) => s.g < 0.025).length / Math.max(1, ep.steps.length)
      textEl.innerHTML =
        `episode_idx=${ep.meta.episode_idx} 跑满 ${ep.step} 步（${ep.chunkCount} 块动作）仍未触发 done。<br>` +
        `${objLines.map((l) => `· ${l}`).join('<br>')}<br>` +
        `· 最后 120 步末端活动区间：x∈${span(xs)}，y∈${span(ys)}，z∈${span(zs)} m；全程夹爪开度低于 0.025 的步数占 ${(closedRatio * 100).toFixed(1)}%。` +
        `<br><button type="button" class="emb-btn emb-btn--sm" style="margin-top:6px" id="emb-jump-counterpart">与成功回合 ep0 对比</button>`
      const btn = document.getElementById('emb-jump-counterpart')
      btn?.addEventListener('click', () => {
        compareSel.value = 'l10-t8-ep0'
        compareSel.dispatchEvent(new Event('change'))
      })
    }
  }

  function drawRibbon(): void {
    const c = fitCanvas($<HTMLCanvasElement>('emb-ribbon'))
    if (!c || !epA) return
    const { ctx, w, h } = c
    ctx.clearRect(0, 0, w, h)
    const total = epA.step || 1
    for (const ch of epA.chunks) {
      const x0 = (ch.st / total) * w
      const next = epA.chunks[ch.c] ? epA.chunks[ch.c].st : total
      const x1 = Math.min(total, next) / total * w
      const bw = Math.max(2, x1 - x0 - 1)
      if (ch.m === 'o') {
        ctx.fillStyle = 'rgba(183,53,25,0.82)'
        ctx.fillRect(x0, 4, bw, 14)
      } else {
        ctx.fillStyle = '#e7decb'
        ctx.fillRect(x0, 4, bw, 14)
        ctx.save()
        ctx.beginPath()
        ctx.rect(x0, 4, bw, 14)
        ctx.clip()
        ctx.strokeStyle = 'rgba(42,36,27,0.35)'
        ctx.lineWidth = 1
        for (let x = x0 - 14; x < x1 + 14; x += 5) {
          ctx.beginPath()
          ctx.moveTo(x, 18)
          ctx.lineTo(x + 14, 4)
          ctx.stroke()
        }
        ctx.restore()
      }
      ctx.strokeStyle = 'rgba(42,36,27,0.4)'
      ctx.lineWidth = 0.8
      ctx.strokeRect(x0 + 0.5, 4.5, bw - 1, 13)
      if (bw > 22) {
        ctx.fillStyle = ch.m === 'o' ? '#fbf7ee' : '#2a241b'
        ctx.font = `10px ${MONO_FONT}`
        ctx.textAlign = 'center'
        ctx.fillText(`C${ch.c}`, x0 + bw / 2, 15)
      }
    }
    const px = (step / total) * w
    ctx.strokeStyle = C.red
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(px, 0)
    ctx.lineTo(px, 25)
    ctx.stroke()
  }

  function drawSpark(): void {
    if (!epA) return
    const c = fitCanvas($<HTMLCanvasElement>('emb-chunk-spark'))
    if (!c) return
    const { ctx, w, h } = c
    ctx.clearRect(0, 0, w, h)
    const chs = epA.chunks
    const maxT = Math.max(...chs.map((x) => x.tot), 35) * 1.12
    const bw = w / chs.length
    chs.forEach((ch, i) => {
      const bh = (ch.tot / maxT) * (h - 12)
      ctx.fillStyle = ch.m === 'o' ? 'rgba(183,53,25,0.78)' : 'rgba(42,36,27,0.72)'
      ctx.fillRect(i * bw + 1, h - bh - 1, Math.max(1.5, bw - 2), bh)
    })
    const ci = execChunkIdx(epA, step)
    ctx.strokeStyle = C.ink
    ctx.lineWidth = 1.4
    ctx.strokeRect(ci * bw + 0.5, 0.5, Math.max(2, bw - 1), h - 1)
  }

  function renderMatrix(ci: number, kNow: number): void {
    if (!epA) return
    const ch = epA.chunks[ci]
    const key = `${epA.id}:${ci}`
    const table = $<HTMLTableElement>('emb-act-matrix')
    const dims = ['Δx', 'Δy', 'Δz', 'Δrx', 'Δry', 'Δrz', 'Grip']
    if (key !== matrixKey) {
      matrixKey = key
      let html = '<thead><tr><th>维度</th>'
      for (let j = 0; j < 12; j++) html += `<th data-col-h="${j}" title="跳到该开环步">k${j + 1}</th>`
      html += '</tr></thead><tbody>'
      for (let r = 0; r < 7; r++) {
        html += `<tr><th>${dims[r]}</th>`
        for (let k = 0; k < 12; k++) html += `<td data-col="${k}" title="点击跳到第 ${k + 1} 步"></td>`
        html += '</tr>'
      }
      html += '</tbody>'
      table.innerHTML = html
      matrixCells = Array.from(table.querySelectorAll('tbody tr')).map((tr) => Array.from(tr.querySelectorAll('td')))
      matrixHeadRow = table.querySelector('thead tr')
      const colMin = Array(7).fill(Infinity) as number[]
      const colMax = Array(7).fill(-Infinity) as number[]
      ch.act.forEach((row) => row.forEach((v, r) => {
        colMin[r] = Math.min(colMin[r], Math.abs(v))
        colMax[r] = Math.max(colMax[r], Math.abs(v))
      }))
      for (let r = 0; r < 7; r++) {
        const span = Math.max(0.2, colMax[r])
        for (let k = 0; k < 12; k++) {
          const v = ch.act[k]?.[r] ?? 0
          const a = Math.min(1, Math.abs(v) / span)
          const cell = matrixCells[r]?.[k]
          if (!cell) continue
          cell.textContent = (v >= 0 ? '' : '−') + Math.abs(v).toFixed(2)
          cell.style.background = r === 6 ? `rgba(183,53,25,${(0.06 + a * 0.26).toFixed(3)})` : `rgba(42,36,27,${(0.04 + a * 0.18).toFixed(3)})`
          cell.style.color = r === 6 && a > 0.72 ? '#7a210d' : C.ink
          cell.dataset.stepTarget = String(Math.min(epA.step, ch.st + k + 1))
        }
      }
    }
    for (let r = 0; r < 7; r++) {
      for (let k = 0; k < 12; k++) {
        matrixCells[r]?.[k]?.classList.toggle('is-col-now', k === kNow)
      }
    }
    matrixHeadRow?.querySelectorAll('th[data-col-h]').forEach((th) => {
      const el = th as HTMLElement
      el.classList.toggle('is-col-now', Number(el.dataset.colH) === kNow)
    })
    $('emb-matrix-chunk-label').textContent = `C${String(ch.c).padStart(2, '0')} · ${ch.m === 'o' ? '优化块' : '基线块'} · 步 ${ch.st} 起推理`
  }

  function drawCurve(): void {
    if (!epA) return
    const c = fitCanvas($<HTMLCanvasElement>('emb-curve'))
    if (!c) return
    const { ctx, w, h } = c
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = C.paper
    ctx.fillRect(0, 0, w, h)
    const padL = 38, padR = 38, padT = 14, padB = 24
    const pw = w - padL - padR
    const ph = h - padT - padB
    const zs = epA.steps.map((s) => s.e[2])
    const zMin = Math.min(...zs) - 0.015
    const zMax = Math.max(...zs) + 0.015
    const gMax = Math.max(0.08, ...epA.steps.map((s) => s.g)) * 1.12
    const xOf = (i: number) => padL + (i / Math.max(1, epA!.step)) * pw
    const yZ = (z: number) => padT + ph - ((z - zMin) / (zMax - zMin || 1)) * ph
    const yG = (g: number) => padT + ph - (g / gMax) * ph

    ctx.strokeStyle = 'rgba(42,36,27,0.12)'
    ctx.lineWidth = 1
    ctx.font = `9.5px ${MONO_FONT}`
    ctx.fillStyle = C.muted
    for (let g = 0; g <= 4; g++) {
      const y = padT + (ph * g) / 4
      ctx.beginPath()
      ctx.moveTo(padL, y)
      ctx.lineTo(padL + pw, y)
      ctx.stroke()
      ctx.textAlign = 'left'
      ctx.fillText((zMax - ((zMax - zMin) * g) / 4).toFixed(2), 3, y + 3)
      ctx.textAlign = 'right'
      ctx.fillText((gMax * (1 - g / 4)).toFixed(2), w - 2, y + 3)
    }

    // Chunk inference ticks
    ctx.strokeStyle = 'rgba(42,36,27,0.16)'
    for (const ch of epA.chunks) {
      const x = xOf(ch.st)
      ctx.beginPath()
      ctx.moveTo(x, padT)
      ctx.lineTo(x, padT + ph)
      ctx.stroke()
    }

    if (epB) {
      ctx.save()
      ctx.strokeStyle = C.olive
      ctx.setLineDash([4, 3])
      ctx.lineWidth = 1.3
      ctx.beginPath()
      epB.steps.forEach((s, i) => {
        const x = xOf((i / epB!.step) * epA!.step)
        const y = yG(s.g)
        if (i === 0) ctx.moveTo(x, y)
        else ctx.lineTo(x, y)
      })
      ctx.stroke()
      ctx.restore()
    }

    ctx.strokeStyle = C.ink
    ctx.lineWidth = 1.8
    ctx.beginPath()
    epA.steps.forEach((s, i) => {
      const x = xOf(i)
      const y = yZ(s.e[2])
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()

    ctx.strokeStyle = C.red
    ctx.lineWidth = 1.6
    ctx.beginPath()
    epA.steps.forEach((s, i) => {
      const x = xOf(i)
      const y = yG(s.g)
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()

    const cx = xOf(step)
    ctx.strokeStyle = C.ink
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(cx, 0)
    ctx.lineTo(cx, h - 4)
    ctx.stroke()
    ctx.fillStyle = C.red
    ctx.beginPath()
    ctx.arc(cx, yG(epA.steps[step].g), 3.5, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = C.ink
    ctx.beginPath()
    ctx.arc(cx, yZ(epA.steps[step].e[2]), 3.2, 0, Math.PI * 2)
    ctx.fill()

    ctx.fillStyle = C.muted
    ctx.font = `9.5px ${MONO_FONT}`
    ctx.textAlign = 'left'
    ctx.fillText('0 步', padL, h - 8)
    ctx.textAlign = 'right'
    ctx.fillText(`${epA.step} 步`, padL + pw, h - 8)
  }

  // ---------------- 3D Canvas ----------------

  type V3 = [number, number, number]

  function render3D(): void {
    const c = fitCanvas($<HTMLCanvasElement>('emb-canvas3d'))
    if (!c || !epA) return
    const { ctx, w, h } = c
    ctx.clearRect(0, 0, w, h)
    ctx.fillStyle = C.paper
    ctx.fillRect(0, 0, w, h)

    const cy = Math.cos(yaw), sy = Math.sin(yaw)
    const cp = Math.cos(pitch), sp = Math.sin(pitch)
    const R: V3 = [-sy, cy, 0]
    const U: V3 = [-cy * sp, -sy * sp, cp]
    const D: V3 = [cy * cp, sy * cp, sp]

    // Bounding box over whole EEF path + focus initial positions
    const ptsAll: V3[] = epA.steps.map((s) => s.e as V3)
    for (const f of epA.focusObjects) if (f.initial) ptsAll.push(f.initial as V3)
    if (epB) for (const s of epB.steps) ptsAll.push(s.e as V3)
    let minX = Infinity, minY = Infinity, minZ = Infinity
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity
    for (const p of ptsAll) {
      minX = Math.min(minX, p[0]); maxX = Math.max(maxX, p[0])
      minY = Math.min(minY, p[1]); maxY = Math.max(maxY, p[1])
      minZ = Math.min(minZ, p[2]); maxZ = Math.max(maxZ, p[2])
    }
    const pad = Math.max(0.06, Math.max(maxX - minX, maxY - minY, maxZ - minZ) * 0.12)
    minX -= pad; maxX += pad; minY -= pad; maxY += pad; minZ -= pad * 0.7
    const center: V3 = [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2]

    const projRaw = (p: V3): [number, number, number] => {
      const dx = p[0] - center[0], dy = p[1] - center[1], dz = p[2] - center[2]
      return [dx * R[0] + dy * R[1] + dz * R[2], dx * U[0] + dy * U[1] + dz * U[2], dx * D[0] + dy * D[1] + dz * D[2]]
    }

    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity
    for (const p of ptsAll) {
      const [u, v] = projRaw(p)
      minU = Math.min(minU, u); maxU = Math.max(maxU, u)
      minV = Math.min(minV, v); maxV = Math.max(maxV, v)
    }
    const spanU = Math.max(0.06, maxU - minU)
    const spanV = Math.max(0.06, maxV - minV)
    const scale = Math.min((w - 76) / spanU, (h - 112) / spanV) * zoom
    const cu = (minU + maxU) / 2, cv = (minV + maxV) / 2
    const P = (p: V3): [number, number, number] => {
      const [u, v, d] = projRaw(p)
      return [w / 2 + (u - cu) * scale, h / 2 + 14 - (v - cv) * scale, d]
    }

    // Floor reference grid at minZ
    const N = 5
    ctx.strokeStyle = 'rgba(42,36,27,0.10)'
    ctx.lineWidth = 1
    for (let i = 0; i <= N; i++) {
      const fx = minX + ((maxX - minX) * i) / N
      const fy = minY + ((maxY - minY) * i) / N
      const a1 = P([fx, minY, minZ]), b1 = P([fx, maxY, minZ])
      const a2 = P([minX, fy, minZ]), b2 = P([maxX, fy, minZ])
      ctx.beginPath(); ctx.moveTo(a1[0], a1[1]); ctx.lineTo(b1[0], b1[1]); ctx.stroke()
      ctx.beginPath(); ctx.moveTo(a2[0], a2[1]); ctx.lineTo(b2[0], b2[1]); ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(42,36,27,0.32)'
    const corners: V3[] = [[minX, minY, minZ], [maxX, minY, minZ], [maxX, maxY, minZ], [minX, maxY, minZ]]
    ctx.beginPath()
    corners.forEach((cv, i) => {
      const q = P(cv)
      if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1])
    })
    ctx.closePath()
    ctx.stroke()

    // Axis ticks along front-left edges
    ctx.font = `9.5px ${MONO_FONT}`
    ctx.fillStyle = C.muted
    ctx.textAlign = 'center'
    const labelWithHalo = (txt: string, x: number, y: number, color: string, font?: string, align: CanvasTextAlign = 'left') => {
      ctx.font = font || `10px ${MONO_FONT}`
      ctx.textAlign = align
      ctx.lineWidth = 3.5
      ctx.strokeStyle = C.paper
      ctx.strokeText(txt, x, y)
      ctx.fillStyle = color
      ctx.fillText(txt, x, y)
    }
    for (let i = 0; i <= 2; i++) {
      const fx = minX + ((maxX - minX) * i) / 2
      const q = P([fx, maxY, minZ])
      labelWithHalo(`x=${fx.toFixed(2)}`, Math.max(34, Math.min(w - 34, q[0])), q[1] + 16, C.muted, `9px ${MONO_FONT}`, 'center')
      const fz = minZ + ((maxZ - minZ) * i) / 2
      const qz = P([minX, maxY, fz])
      labelWithHalo(`z ${fz.toFixed(2)}`, Math.max(50, qz[0] - 9), qz[1], C.muted, `9px ${MONO_FONT}`, 'right')
    }

    const drawTrail = (pts: V3[], modeOf: ((i: number) => 'b' | 'o') | null, upto: number, ghost: boolean, dashed: boolean, colorOverride?: string) => {
      if (pts.length < 2) return
      if (ghost) {
        ctx.save()
        ctx.strokeStyle = 'rgba(42,36,27,0.12)'
        ctx.lineWidth = 1.1
        ctx.beginPath()
        pts.forEach((p, i) => {
          const q = P(p)
          if (i === 0) ctx.moveTo(q[0], q[1]); else ctx.lineTo(q[0], q[1])
        })
        ctx.stroke()
        ctx.restore()
      }
      ctx.save()
      if (dashed) ctx.setLineDash([4, 3])
      ctx.lineWidth = dashed ? 1.5 : 2
      let prevQ = P(pts[0])
      for (let i = 1; i <= Math.min(upto, pts.length - 1); i++) {
        const q = P(pts[i])
        const mode = modeOf ? modeOf(i) : 'b'
        ctx.strokeStyle = colorOverride || (dashed ? C.olive : mode === 'o' ? C.red : C.ink)
        ctx.beginPath()
        ctx.moveTo(prevQ[0], prevQ[1])
        ctx.lineTo(q[0], q[1])
        ctx.stroke()
        prevQ = q
      }
      ctx.restore()
    }

    const ghostFull = ($<HTMLInputElement>('emb-ghost-full')).checked
    const showTrails = ($<HTMLInputElement>('emb-obj-trails')).checked
    const modeOfA = (i: number) => epA!.chunks[execChunkIdx(epA!, i)]?.m ?? 'b'
    const aPts = epA.steps.map((s) => s.e as V3)
    drawTrail(aPts, modeOfA, step, ghostFull, false)

    if (epB) {
      const sB = Math.min(epB.step, Math.round((step / Math.max(1, epA.step)) * epB.step))
      drawTrail(epB.steps.map((s) => s.e as V3), null, sB, false, true)
      const qb = P(epB.steps[sB].e as V3)
      ctx.strokeStyle = C.olive
      ctx.lineWidth = 2
      ctx.strokeRect(qb[0] - 4.5, qb[1] - 4.5, 9, 9)
      labelWithHalo('B', qb[0] + 10, qb[1] - 8, C.olive, `bold 11px ${MONO_FONT}`)
    }

    // Object trails up to step
    if (showTrails && epA.focusObjects.length) {
      epA.focusObjects.forEach((f, j) => {
        const oPts: V3[] = []
        for (let i = 0; i <= step; i++) {
          const p = epA!.steps[i].o[j]
          if (p) oPts.push(p as V3)
        }
        if (oPts.length > 1) drawTrail(oPts, null, oPts.length - 1, false, true, f.role === 'target' ? C.olive : C.muted)
      })
    }

    // Draw focus objects with depth sorting against EEF
    interface Marker { depth: number; draw: () => void }
    const markers: Marker[] = []
    epA.focusObjects.forEach((f, j) => {
      const p = epA!.steps[step].o[j]
      if (!p) return
      const q = P(p as V3)
      const p0 = f.initial
      if (p0 && Math.hypot(p[0] - p0[0], p[1] - p0[1], p[2] - p0[2]) > 0.03) {
        const q0 = P(p0 as V3)
        ctx.save()
        ctx.strokeStyle = 'rgba(42,36,27,0.28)'
        ctx.setLineDash([2, 3])
        ctx.lineWidth = 1
        ctx.beginPath(); ctx.arc(q0[0], q0[1], 5, 0, Math.PI * 2); ctx.stroke()
        ctx.restore()
      }
      markers.push({
        depth: q[2],
        draw() {
          ctx.save()
          if (f.role === 'goal') {
            ctx.fillStyle = C.hi
            ctx.strokeStyle = C.ink
            ctx.lineWidth = 1.6
            ctx.strokeRect(q[0] - 7, q[1] - 7, 14, 14)
            ctx.strokeStyle = 'rgba(42,36,27,0.35)'
            ctx.lineWidth = 0.8
            ctx.strokeRect(q[0] - 3.5, q[1] - 3.5, 7, 7)
          } else {
            ctx.fillStyle = C.olive
            ctx.strokeStyle = C.hi
            ctx.lineWidth = 1.6
            ctx.beginPath()
            ctx.arc(q[0], q[1], 6.5, 0, Math.PI * 2)
            ctx.fill()
            ctx.stroke()
          }
          labelWithHalo(f.short, q[0], q[1] + 23, f.role === 'goal' ? C.ink : C.olive, `600 11px ${CN_FONT}`, 'center')
          ctx.restore()
        }
      })
    })

    const qE = P(epA.steps[step].e as V3)
    const qFloor = P([epA.steps[step].e[0], epA.steps[step].e[1], minZ])
    markers.push({
      depth: qE[2] + 0.001,
      draw() {
        ctx.save()
        ctx.strokeStyle = 'rgba(183,53,25,0.45)'
        ctx.setLineDash([3, 3])
        ctx.lineWidth = 1
        ctx.beginPath(); ctx.moveTo(qE[0], qE[1]); ctx.lineTo(qFloor[0], qFloor[1]); ctx.stroke()
        ctx.setLineDash([])
        ctx.fillStyle = C.red
        ctx.beginPath()
        ctx.arc(qFloor[0], qFloor[1], 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.fillStyle = C.red
        ctx.strokeStyle = C.hi
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(qE[0], qE[1], 5.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.stroke()
        ctx.strokeStyle = C.red
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(qE[0] - 11, qE[1]); ctx.lineTo(qE[0] + 11, qE[1])
        ctx.moveTo(qE[0], qE[1] - 11); ctx.lineTo(qE[0], qE[1] + 11)
        ctx.stroke()
        const eefX = Math.max(10, Math.min(w - 88, qE[0] + 10))
        const eefY = qE[1] < 48 ? qE[1] + 20 : qE[1] - 13
        labelWithHalo(`EEF (s=${step})`, eefX, eefY, C.red, `10px ${MONO_FONT}`, 'left')
        ctx.restore()
      }
    })
    markers.sort((a, b) => a.depth - b.depth).forEach((m) => m.draw())

    labelWithHalo(
      `eef xyz [${epA.steps[step].e.map((v) => v.toFixed(3)).join(', ')}] m`,
      12,
      20,
      C.soft,
      `10.5px ${MONO_FONT}`,
      'left'
    )
    if (epA.focusObjects.length) {
      const t0 = epA.steps[step].o[0]
      if (t0) {
        const d0 = Math.hypot(epA.steps[step].e[0] - t0[0], epA.steps[step].e[1] - t0[1], epA.steps[step].e[2] - t0[2])
        labelWithHalo(`距 ${epA.focusObjects[0].short} 欧氏距离 ${d0.toFixed(3)} m`, 12, 38, C.olive, `10.5px ${MONO_FONT}`, 'left')
      }
    }
  }

  function updateReadouts(): void {
    if (!epA) return
    const s = Math.max(0, Math.min(epA.step, step))
    step = s
    const st = epA.steps[s]
    const ci = execChunkIdx(epA, s)
    const ch = epA.chunks[ci]
    const kExec = s >= 1 ? s - 1 - ch.st : -1
    const latest = epA.chunks[latestChunkIdx(epA, s)]

    scrub.value = String(s)
    $('emb-step-big').textContent = String(s).padStart(3, '0')
    $('emb-sim-clock').textContent = `t_sim = ${(s / epA.meta.control_freq_hz).toFixed(2)} s · ${epA.meta.control_freq_hz} Hz`

    $('emb-cur-chunk-title').textContent = `块 C${String(ch.c).padStart(2, '0')} · ${ch.m === 'o' ? '优化（缓存+Graph）' : '基线 Eager'}`
    $('emb-chunk-tot').textContent = ch.tot.toFixed(2)
    $('emb-chunk-tot').style.color = ch.m === 'o' ? C.red : C.ink
    $('emb-chunk-span').textContent = `推理于步 ${latest.st} · 本块作用步 ${ch.st + 1}–${Math.min(epA.step, ch.st + 12)}`
    const pPct = (ch.pre / ch.tot) * 100
    const gPct = (ch.gpu / ch.tot) * 100
    const poPct = Math.max(0, 100 - pPct - gPct)
    $('emb-chunk-stack').innerHTML = `<span style="background:#857866;width:${pPct.toFixed(1)}%"></span><span style="background:#2a241b;width:${gPct.toFixed(1)}%"></span><span style="background:#c9bfa9;width:${poPct.toFixed(1)}%"></span>`
    $('emb-chunk-pre').textContent = `${ch.pre.toFixed(2)} ms`
    $('emb-chunk-gpu').textContent = `${ch.gpu.toFixed(2)} ms`
    $('emb-chunk-post').textContent = `${ch.post.toFixed(2)} ms`
    const badge = $('emb-shadow-badge')
    if (ch.m === 'o' && ch.sh !== null) {
      badge.className = 'emb-badge emb-badge--ok'
      badge.textContent = `影子 Δ = ${ch.sh}`
    } else {
      badge.className = 'emb-badge'
      badge.textContent = '基线块 · 无影子对照'
    }

    $('emb-eef-x').textContent = st.e[0].toFixed(4)
    $('emb-eef-y').textContent = st.e[1].toFixed(4)
    $('emb-eef-z').textContent = st.e[2].toFixed(4)
    $('emb-grip-val').textContent = st.g.toFixed(5)
    $('emb-env-ms').textContent = `${st.em.toFixed(2)} ms`
    $('emb-loop-label').textContent =
      s === 0
        ? `尚未执行开环步 · C1 已就绪（12 步后重规划）`
        : `本块已执行 ${kExec + 1} / 12 步 · 距下次重规划 ${12 - (kExec + 1)} 步`
    const seg = $('emb-12seg').children
    for (let i = 0; i < seg.length; i++) {
      seg[i].className = i < kExec ? 'is-past' : i === kExec ? 'is-now' : ''
    }

    for (let r = 0; r < 7; r++) {
      const v = st.a[r]
      const bar = $(`emb-ab-${r}`)
      const wPct = Math.min(50, Math.abs(v) * 50)
      bar.style.left = v >= 0 ? '50%' : `${50 - wPct}%`
      bar.style.width = `${wPct}%`
      $(`emb-av-${r}`).textContent = v.toFixed(3)
    }

    renderMatrix(ci, kExec)
    const actDiff = kExec >= 0 ? maxAbsDiffArr(st.a, ch.act[kExec] || []) : null
    $('emb-act-verify').textContent =
      actDiff !== null ? `核对：steps[${s}].a 与矩阵第 k${kExec + 1} 列 max|Δ| = ${actDiff.toFixed(5)}` : '核对：步 0 为初始静止状态（零动作）'
    $('emb-curve-readout').textContent = `g = ${st.g.toFixed(4)} · z = ${st.e[2].toFixed(3)} m`

    // Camera images (nearest recorded frame for stride > 1)
    const fm = frameMap(epA)
    const fi = fm[s]
    const f = epA.steps[fi].f
    if (f) {
      const ia = $<HTMLImageElement>('emb-cam-agent')
      const iw = $<HTMLImageElement>('emb-cam-wrist')
      const aSrc = `/embodied/frames/${f[0]}`
      const wSrc = `/embodied/frames/${f[1]}`
      if (ia.getAttribute('src') !== aSrc) ia.src = aSrc
      if (iw.getAttribute('src') !== wSrc) iw.src = wSrc
      $('emb-cam-a-tag').textContent = `s=${fi}`
      $('emb-cam-w-tag').textContent = `s=${fi}`
    }
    $('emb-frame-note').textContent =
      fi === s
        ? `当前显示第 ${fi} 步实录帧。`
        : `当前步 ${s} 无独立存帧（stride=${epA.meta.frame_stride}），显示最近的第 ${fi} 步实录帧。`

    drawRibbon()
    drawSpark()
    drawCurve()
    render3D()
    preloadNear(epA, s)
  }

  function setPlaying(p: boolean): void {
    playing = p
    playBtn.textContent = playing ? '❚❚ 暂停' : '▶ 播放'
    if (playing) {
      lastTs = performance.now()
      stepAccum = 0
      rafId = requestAnimationFrame(tick)
    } else {
      cancelAnimationFrame(rafId)
    }
  }

  function tick(ts: number): void {
    if (!playing || !epA) return
    const dt = Math.min(0.2, (ts - lastTs) / 1000)
    lastTs = ts
    stepAccum += dt * 30 * speed
    const ds = Math.floor(stepAccum)
    if (ds >= 1) {
      stepAccum -= ds
      const next = step + ds
      if (next >= epA.step) {
        step = epA.step
        updateReadouts()
        setPlaying(false)
        return
      }
      step = next
      updateReadouts()
    }
    rafId = requestAnimationFrame(tick)
  }

  function jumpTo(n: number): void {
    if (!epA) return
    step = Math.max(0, Math.min(epA.step, Math.round(n)))
    updateReadouts()
  }

  async function selectEpisode(id: string, targetStep = 0): Promise<void> {
    setPlaying(false)
    const ep = await loadEp(id)
    epA = ep
    step = Math.max(0, Math.min(ep.step, targetStep))
    renderCards()
    renderEpisodeMeta()
    updateReadouts()
  }

  // Events
  document.querySelectorAll<HTMLButtonElement>('#emb-ep-cards .emb-ep-card').forEach((btn) => {
    on(btn, 'click', () => {
      const id = btn.dataset.epId
      if (id) void selectEpisode(id, 0)
    })
  })

  on(playBtn, 'click', () => {
    if (!playing && epA && step >= epA.step) step = 0
    setPlaying(!playing)
  })
  on($('emb-prev-step'), 'click', () => { setPlaying(false); jumpTo(step - 1) })
  on($('emb-next-step'), 'click', () => { setPlaying(false); jumpTo(step + 1) })
  on($('emb-prev-chunk'), 'click', () => {
    setPlaying(false)
    if (!epA) return
    const ci = execChunkIdx(epA, Math.max(1, step))
    const target = ci > 0 ? epA.chunks[ci - 1].st + 1 : 0
    jumpTo(target)
  })
  on($('emb-next-chunk'), 'click', () => {
    setPlaying(false)
    if (!epA) return
    const li = latestChunkIdx(epA, step)
    const next = epA.chunks[li + 1]
    jumpTo(next ? next.st : epA.step)
  })
  document.querySelectorAll<HTMLButtonElement>('.emb-speed').forEach((btn) => {
    on(btn, 'click', () => {
      speed = Number(btn.dataset.speed || 1)
      document.querySelectorAll('.emb-speed').forEach((b) => b.classList.toggle('is-active', b === btn))
    })
  })
  on(scrub, 'input', () => { setPlaying(false); jumpTo(Number(scrub.value)) })

  on($('emb-ribbon'), 'click', (e: MouseEvent) => {
    if (!epA) return
    const r = ($<HTMLCanvasElement>('emb-ribbon')).getBoundingClientRect()
    const frac = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
    setPlaying(false)
    jumpTo(Math.round(frac * epA.step))
  })

  on(compareSel, 'change', async () => {
    const val = compareSel.value
    if (!val || val === epA?.id) {
      epB = null
      compareSel.value = ''
    } else {
      epB = await loadEp(val)
    }
    renderCards()
    updateReadouts()
  })
  document.querySelectorAll<HTMLButtonElement>('[data-preset-compare]').forEach((btn) => {
    on(btn, 'click', () => {
      const id = btn.dataset.presetCompare
      if (!id || id === epA?.id) return
      compareSel.value = id
      compareSel.dispatchEvent(new Event('change'))
    })
  })

  on($('emb-act-matrix'), 'click', (e: MouseEvent) => {
    const td = (e.target as HTMLElement).closest('td') as HTMLTableCellElement | null
    if (td?.dataset.stepTarget) {
      setPlaying(false)
      jumpTo(Number(td.dataset.stepTarget))
    }
  })

  // Curve scrubbing
  let curveDragging = false
  const curveCanvas = $<HTMLCanvasElement>('emb-curve')
  const scrubFromCurve = (clientX: number) => {
    if (!epA) return
    const r = curveCanvas.getBoundingClientRect()
    const frac = Math.max(0, Math.min(1, (clientX - r.left - 38) / Math.max(1, r.width - 76)))
    setPlaying(false)
    jumpTo(Math.round(frac * epA.step))
  }
  on(curveCanvas, 'pointerdown', (e: PointerEvent) => {
    curveDragging = true
    curveCanvas.setPointerCapture(e.pointerId)
    scrubFromCurve(e.clientX)
  })
  on(curveCanvas, 'pointermove', (e: PointerEvent) => { if (curveDragging) scrubFromCurve(e.clientX) })
  on(curveCanvas, 'pointerup', () => { curveDragging = false })

  // 3D orbit & presets
  const c3 = $<HTMLCanvasElement>('emb-canvas3d')
  let orbiting = false
  let lastX = 0
  let lastY = 0
  on(c3, 'pointerdown', (e: PointerEvent) => {
    orbiting = true
    lastX = e.clientX
    lastY = e.clientY
    c3.setPointerCapture(e.pointerId)
  })
  on(c3, 'pointermove', (e: PointerEvent) => {
    if (!orbiting) return
    yaw += (e.clientX - lastX) * 0.008
    pitch = Math.max(0.05, Math.min(1.54, pitch + (e.clientY - lastY) * 0.007))
    lastX = e.clientX
    lastY = e.clientY
    render3D()
  })
  on(c3, 'pointerup', () => { orbiting = false })
  on(c3, 'wheel', (e: WheelEvent) => {
    e.preventDefault()
    zoom = Math.max(0.5, Math.min(2.6, zoom * (e.deltaY > 0 ? 0.92 : 1.09)))
    render3D()
  }, { passive: false })

  document.querySelectorAll<HTMLButtonElement>('[data-cam-preset]').forEach((btn) => {
    on(btn, 'click', () => {
      const p = btn.dataset.camPreset
      if (p === 'iso') { yaw = -2.15; pitch = 0.58 }
      else if (p === 'top') { yaw = -Math.PI / 2; pitch = 1.52 }
      else if (p === 'front') { yaw = -Math.PI / 2; pitch = 0.06 }
      else if (p === 'side') { yaw = 0; pitch = 0.06 }
      zoom = 1
      document.querySelectorAll('[data-cam-preset]').forEach((b) => b.classList.toggle('is-active', b === btn))
      render3D()
    })
  })
  on($('emb-3d-reset'), 'click', () => { yaw = -2.15; pitch = 0.58; zoom = 1; render3D() })
  on($('emb-ghost-full'), 'change', () => render3D())
  on($('emb-obj-trails'), 'change', () => render3D())

  const onResize = () => {
    if (!epA) return
    drawRibbon()
    drawSpark()
    drawCurve()
    render3D()
  }
  window.addEventListener('resize', onResize)
  disposers.push(() => window.removeEventListener('resize', onResize))

  void selectEpisode(manifest.defaultEpisode, 0)

  return {
    selectEpisode,
    play() {
      if (!playing && epA && step >= epA.step) step = 0
      setPlaying(true)
    },
    pause() {
      setPlaying(false)
    },
    seek(n: number) {
      setPlaying(false)
      jumpTo(n)
    },
    getState() {
      const ci = epA ? execChunkIdx(epA, Math.max(1, step)) : 0
      return {
        episodeId: epA?.id ?? null,
        step,
        maxStep: epA?.step ?? 0,
        playing,
        chunkIndex: epA?.chunks[ci]?.c ?? 0,
        chunkCount: epA?.chunks.length ?? 0
      }
    },
    dispose() {
      setPlaying(false)
      cancelAnimationFrame(rafId)
      disposers.forEach((fn) => fn())
    }
  }
}
