import { $, C, MONO_FONT, LA_FONT, getSeriesColor, median, quantile, type LatencyData, type LatSeries } from './types'
import type { BenchHandle } from './bench'

function esc(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

export async function initLatency(bench: BenchHandle): Promise<void> {
  const data = await fetch('/embodied/latency.json').then((r) => {
    if (!r.ok) throw new Error('latency.json load failed')
    return r.json() as Promise<LatencyData>
  })

  const tipShow = makeTipShower()
  const visible = new Set<string>(['eager', 'text_cache', 'cuda_graph'])
  let mode: 'scatter' | 'hist' | 'cdf' = 'scatter'
  let blockFilter: 'all' | 1 | 2 = 'all'
  let showQLines = true
  let showPaperRef = false

  const svg = $<SVGElement>('emb-lat-svg') as unknown as SVGSVGElement

  function filtered(s: LatSeries) {
    const samples = blockFilter === 'all' ? s.samples : s.samples.filter((p) => p.b === blockFilter)
    return samples.map((p) => p.ms)
  }

  function filteredSamples(s: LatSeries) {
    return blockFilter === 'all' ? s.samples : s.samples.filter((p) => p.b === blockFilter)
  }

  function renderStats(actives: LatSeries[], valsByKey: Map<string, number[]>) {
    const eagerVals = valsByKey.get('eager')
    const hasEager = Boolean(eagerVals?.length)
    const baseP50 = hasEager
      ? quantile([...(eagerVals || [])].sort((a, b) => a - b), 0.5)
      : median(actives.flatMap((a) => valsByKey.get(a.key) || []))
    const tbody = document.querySelector('#emb-lat-stats tbody') as HTMLElement
    tbody.innerHTML = actives
      .map((s) => {
        const arr = [...(valsByKey.get(s.key) || [])].sort((a, b) => a - b)
        const p50 = quantile(arr, 0.5)
        const mean = arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length)
        const spCell = hasEager ? `${(baseP50 / p50).toFixed(2)}×` : '—'
        return `<tr class="${s.key === 'cuda_graph' ? 'is-red' : ''}"><td>${s.short}</td><td>${p50.toFixed(3)}</td><td>${mean.toFixed(3)}</td><td>${spCell}</td></tr>`
      })
      .join('')

    let detail = document.getElementById('emb-lat-stats-detail')
    if (!detail) {
      detail = document.createElement('div')
      detail.id = 'emb-lat-stats-detail'
      detail.style.cssText = 'margin-top:10px;display:grid;gap:8px;font-size:11.5px;color:var(--ink-2)'
      tbody.closest('table')?.after(detail)
    }
    detail.innerHTML = actives
      .map((s) => {
        const arr = [...(valsByKey.get(s.key) || [])].sort((a, b) => a - b)
        const mean = arr.reduce((a, b) => a + b, 0) / Math.max(1, arr.length)
        const std = Math.sqrt(arr.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, arr.length))
        const p50 = quantile(arr, 0.5)
        const p95 = quantile(arr, 0.95)
        const hz = 1000 / Math.max(0.001, p50)
        const spOff = s.key === 'official' || !hasEager ? '同协议基准组' : `${(baseP50 / p50).toFixed(2)}× vs Eager`
        return `<div style="border:1px solid var(--line);padding:7px 9px;background:#f7f2e7">
          <div style="display:flex;justify-content:space-between"><b style="color:${getSeriesColor(s.tone)}">${s.label}</b><span class="emb-mono">n=${arr.length}</span></div>
          <div class="emb-mono" style="font-size:11px;margin-top:3px">mean ${mean.toFixed(2)} ± ${std.toFixed(2)} · P95 ${p95.toFixed(2)}</div>
          <div class="emb-mono" style="font-size:11px">min–max ${(arr[0] ?? 0).toFixed(2)}–${(arr[arr.length - 1] ?? 0).toFixed(2)} ms · ${hz.toFixed(0)} Hz · ${spOff}</div>
        </div>`
      })
      .join('')
  }

  function renderSynth(): void {
    const actives = data.synthetic.filter((s) => visible.has(s.key))
    const valsByKey = new Map(actives.map((s) => [s.key, filtered(s)]))
    renderStats(actives, valsByKey)

    const W = 860, H = 470
    const ml = 62, mr = 26, mt = 44, mb = 58
    const pw = W - ml - mr, ph = H - mt - mb
    let maxV = 30
    actives.forEach((s) => {
      const arr = valsByKey.get(s.key) || []
      if (arr.length) maxV = Math.max(maxV, Math.max(...arr))
    })
    if (showPaperRef) maxV = Math.max(maxV, data.referencePaper.base4090_ms)
    const yMax = Math.ceil(maxV * 1.08 / 10) * 10 || 40
    const yScale = (v: number) => mt + ph - (v / yMax) * ph

    let out = `<rect x="0" y="0" width="${W}" height="${H}" fill="${C.paper}"/>`
    // Grid lines & Y labels
    const stepMs = yMax > 50 ? 10 : 5
    for (let v = 0; v <= yMax + 0.01; v += stepMs) {
      const y = yScale(v)
      out += `<line x1="${ml}" y1="${y}" x2="${ml + pw}" y2="${y}" stroke="${v === 0 ? C.ink : 'rgba(42,36,27,0.11)'}" stroke-width="${v === 0 ? 1.2 : 0.8}"/>`
      out += `<text x="${ml - 10}" y="${y + 3.5}" text-anchor="end" font-family="${MONO_FONT}" font-size="10.5" fill="${C.soft}">${v}</text>`
    }
    out += `<text x="16" y="${mt + 14}" font-family="${LA_FONT}" font-style="italic" font-size="14" fill="${C.soft}" transform="rotate(-90 16 ${mt + 14})" text-anchor="end">chunk latency (ms)</text>`

    // Paper reference lines
    if (showPaperRef) {
      out += `<line x1="${ml}" y1="${yScale(data.referencePaper.base4090_ms)}" x2="${ml + pw}" y2="${yScale(data.referencePaper.base4090_ms)}" stroke="${C.muted}" stroke-width="1.2" stroke-dasharray="6 4"/>`
      out += `<text x="${ml + pw - 6}" y="${yScale(data.referencePaper.base4090_ms) - 5}" text-anchor="end" font-family="${MONO_FONT}" font-size="10" fill="${C.soft}">论文 RTX 4090 基线 31.2 ms（非本平台实测）</text>`
      out += `<line x1="${ml}" y1="${yScale(data.referencePaper.opt4090_ms)}" x2="${ml + pw}" y2="${yScale(data.referencePaper.opt4090_ms)}" stroke="${C.red}" stroke-width="1" stroke-dasharray="3 3"/>`
      out += `<text x="${ml + pw - 6}" y="${yScale(data.referencePaper.opt4090_ms) - 5}" text-anchor="end" font-family="${MONO_FONT}" font-size="10" fill="${C.red}">论文优化参考 7.42 ms</text>`
    }

    if (!actives.length) {
      out += `<text x="${ml + pw / 2}" y="${mt + ph / 2}" text-anchor="middle" font-family="${MONO_FONT}" font-size="13" fill="${C.muted}">请在上方勾选至少一个延迟系列</text>`
      svg.innerHTML = out
      return
    }

    const bandW = Math.min(190, (pw - 30) / actives.length)
    const centers = actives.map((_, i) => ml + pw / 2 + (i - (actives.length - 1) / 2) * (bandW + 26))

    if (mode === 'scatter') {
      actives.forEach((s, idx) => {
        const cx = centers[idx]
        const col = getSeriesColor(s.tone)
        const raw = filteredSamples(s)
        const arr = [...(valsByKey.get(s.key) || [])].sort((a, b) => a - b)
        const q1 = quantile(arr, 0.25), p50 = quantile(arr, 0.5), q3 = quantile(arr, 0.75)
        const mn = arr[0], mx = arr[arr.length - 1]
        // Box + whiskers
        out += `<line x1="${cx}" y1="${yScale(mn)}" x2="${cx}" y2="${yScale(mx)}" stroke="${C.ink}" stroke-width="1"/>`
        out += `<line x1="${cx - 16}" y1="${yScale(mn)}" x2="${cx + 16}" y2="${yScale(mn)}" stroke="${C.ink}" stroke-width="1.2"/>`
        out += `<line x1="${cx - 16}" y1="${yScale(mx)}" x2="${cx + 16}" y2="${yScale(mx)}" stroke="${C.ink}" stroke-width="1.2"/>`
        out += `<rect x="${cx - 38}" y="${yScale(q3)}" width="76" height="${Math.max(2, yScale(q1) - yScale(q3))}" fill="${C.hi}" stroke="${C.ink}" stroke-width="1.2"/>`
        out += `<line x1="${cx - 38}" y1="${yScale(p50)}" x2="${cx + 38}" y2="${yScale(p50)}" stroke="${col}" stroke-width="2.6"/>`
        // Points
        raw.forEach((p, i) => {
          const j = Math.sin((i + 1) * 12.9898 + s.key.length * 7.13) * 43758.5453
          const frac = j - Math.floor(j)
          const x = cx + (frac * 2 - 1) * 52
          const y = yScale(p.ms)
          const tip = `${s.label} · Block ${p.b} 第 ${p.i} 次\n实测 ${p.ms.toFixed(3)} ms`
          out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.2" fill="${col}" fill-opacity="0.55" stroke="${col}" stroke-width="0.4" style="cursor:crosshair" data-tip="${esc(tip)}"/>`
        })
        out += `<text x="${cx}" y="${mt + ph + 24}" text-anchor="middle" font-family="${MONO_FONT}" font-size="12" fill="${C.ink}">${esc(s.short)}</text>`
        out += `<text x="${cx}" y="${mt + ph + 42}" text-anchor="middle" font-family="${LA_FONT}" font-style="italic" font-size="15" fill="${col}">P50 ${p50.toFixed(2)} ms</text>`
      })
      if (showQLines) {
        const cv = valsByKey.get('cuda_graph')
        const ev = valsByKey.get('eager')
        if (ev?.length) {
          const p = quantile([...ev].sort((a, b) => a - b), 0.5)
          out += `<line x1="${ml}" y1="${yScale(p)}" x2="${ml + pw}" y2="${yScale(p)}" stroke="${C.soft}" stroke-width="1" stroke-dasharray="4 4" opacity="0.55"/>`
        }
        if (cv?.length) {
          const p = quantile([...cv].sort((a, b) => a - b), 0.5)
          out += `<line x1="${ml}" y1="${yScale(p)}" x2="${ml + pw}" y2="${yScale(p)}" stroke="${C.red}" stroke-width="1.2" stroke-dasharray="5 4" opacity="0.8"/>`
          out += `<text x="${ml + 4}" y="${yScale(p) - 6}" font-family="${MONO_FONT}" font-size="10.5" fill="${C.red}">C P50 = ${p.toFixed(3)} ms</text>`
        }
      }
    } else if (mode === 'hist') {
      const bwMs = 2
      const nb = Math.ceil(yMax / bwMs)
      const plotW = pw
      const xS = (ms: number) => ml + (ms / yMax) * plotW
      for (let b = 0; b <= nb; b += 2) {
        const ms = b * bwMs
        const x = xS(ms)
        out += `<line x1="${x}" y1="${mt}" x2="${x}" y2="${mt + ph}" stroke="rgba(42,36,27,0.08)"/>`
        out += `<text x="${x}" y="${mt + ph + 18}" text-anchor="middle" font-family="${MONO_FONT}" font-size="10" fill="${C.soft}">${ms}ms</text>`
      }
      actives.forEach((s) => {
        const arr = valsByKey.get(s.key) || []
        const counts = Array(nb).fill(0) as number[]
        arr.forEach((v) => {
          const bi = Math.min(nb - 1, Math.max(0, Math.floor(v / bwMs)))
          counts[bi]++
        })
        const col = getSeriesColor(s.tone)
        let d = `M${ml} ${mt + ph}`
        for (let b = 0; b < nb; b++) {
          const x0 = xS(b * bwMs), x1 = xS((b + 1) * bwMs)
          const y = mt + ph - (counts[b] / Math.max(1, arr.length)) * ph
          d += `L${x0.toFixed(1)} ${y.toFixed(1)}L${x1.toFixed(1)} ${y.toFixed(1)}`
        }
        d += `L${ml + plotW} ${mt + ph}Z`
        out += `<path d="${d}" fill="${col}" fill-opacity="0.06" stroke="${col}" stroke-width="2"/>`
        for (let b = 0; b < nb; b++) {
          const x0 = xS(b * bwMs), x1 = xS((b + 1) * bwMs)
          const share = (counts[b] / Math.max(1, arr.length)) * 100
          out += `<rect x="${x0}" y="${mt}" width="${x1 - x0}" height="${ph}" fill="transparent" data-tip="${esc(`${s.short} · ${b * bwMs}–${(b + 1) * bwMs} ms 区间：${counts[b]} / ${arr.length} 次（${share.toFixed(1)}%）`)}"/>`
        }
        out += `<rect x="${ml + 8}" y="${mt + 10 + actives.indexOf(s) * 22}" width="10" height="10" fill="${col}"/>`
        out += `<text x="${ml + 24}" y="${mt + 19 + actives.indexOf(s) * 22}" font-family="${MONO_FONT}" font-size="11" fill="${C.ink}">${esc(s.label)}</text>`
      })
    } else {
      // CDF
      for (const qv of [0.25, 0.5, 0.75, 0.9]) {
        const y = mt + ph - qv * ph
        out += `<line x1="${ml}" y1="${y}" x2="${ml + pw}" y2="${y}" stroke="rgba(42,36,27,0.12)" stroke-dasharray="3 3"/>`
        out += `<text x="${ml + 4}" y="${y - 4}" font-family="${MONO_FONT}" font-size="9.5" fill="${C.muted}">P${Math.round(qv * 100)}</text>`
      }
      for (let ms = 0; ms <= yMax; ms += 5) {
        const x = ml + (ms / yMax) * pw
        out += `<text x="${x}" y="${mt + ph + 18}" text-anchor="middle" font-family="${MONO_FONT}" font-size="10" fill="${C.soft}">${ms}ms</text>`
      }
      actives.forEach((s, idx) => {
        const arr = [...(valsByKey.get(s.key) || [])].sort((a, b) => a - b)
        const col = getSeriesColor(s.tone)
        let d = ''
        arr.forEach((v, i) => {
          const x = ml + (Math.min(yMax, v) / yMax) * pw
          const y = mt + ph - ((i + 1) / arr.length) * ph
          d += i === 0 ? `M${x.toFixed(1)} ${y.toFixed(1)}` : `L${x.toFixed(1)} ${y.toFixed(1)}`
        })
        d += `L${ml + pw} ${mt + 0}`
        out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="2.2"/>`
        out += `<rect x="${ml + pw - 178}" y="${mt + 10 + idx * 22}" width="10" height="10" fill="${col}"/>`
        out += `<text x="${ml + pw - 162}" y="${mt + 19 + idx * 22}" font-family="${MONO_FONT}" font-size="11" fill="${C.ink}">${esc(s.short)}</text>`
        arr.forEach((v, i) => {
          if (i % 4 !== 0) return
          const x = ml + (Math.min(yMax, v) / yMax) * pw
          const y = mt + ph - ((i + 1) / arr.length) * ph
          out += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="6" fill="transparent" data-tip="${esc(`${s.label} · 第 ${i + 1} / ${arr.length} 个有序样本\nms = ${v.toFixed(3)} ms · 累计占比 ${(((i + 1) / arr.length) * 100).toFixed(1)}%`)}"/>`
        })
      })
    }

    svg.innerHTML = out
  }

  function makeTipShower() {
    const tip = $('emb-tip')
    return {
      show(text: string, x: number, y: number) {
        tip.textContent = text
        tip.classList.add('is-visible')
        const r = tip.getBoundingClientRect()
        tip.style.left = `${Math.min(window.innerWidth - r.width - 10, x + 14)}px`
        tip.style.top = `${Math.min(window.innerHeight - r.height - 10, y + 14)}px`
      },
      hide() {
        tip.classList.remove('is-visible')
      }
    }
  }

  svg.addEventListener('pointermove', (e) => {
    const t = (e.target as Element | null)?.closest('[data-tip]')
    if (t) tipShow.show(t.getAttribute('data-tip') || '', e.clientX, e.clientY)
    else tipShow.hide()
  })
  svg.addEventListener('pointerleave', () => tipShow.hide())

  document.querySelectorAll<HTMLInputElement>('#emb-series-toggles input[data-series]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const k = cb.dataset.series || ''
      if (cb.checked) visible.add(k)
      else visible.delete(k)
      renderSynth()
    })
  })
  document.querySelectorAll<HTMLButtonElement>('[data-lat-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      mode = (btn.dataset.latMode as 'scatter' | 'hist' | 'cdf') || 'scatter'
      document.querySelectorAll('[data-lat-mode]').forEach((b) => b.classList.toggle('is-active', b === btn))
      renderSynth()
    })
  })
  document.querySelectorAll<HTMLButtonElement>('[data-lat-block]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const v = btn.dataset.latBlock || 'all'
      blockFilter = v === 'all' ? 'all' : (Number(v) as 1 | 2)
      document.querySelectorAll('[data-lat-block]').forEach((b) => b.classList.toggle('is-active', b === btn))
      renderSynth()
    })
  })
  $('emb-lat-quantile-lines').addEventListener('change', (e) => {
    showQLines = (e.target as HTMLInputElement).checked
    renderSynth()
  })
  $('emb-lat-paper-ref').addEventListener('change', (e) => {
    showPaperRef = (e.target as HTMLInputElement).checked
    renderSynth()
  })

  // Latency tab switching
  document.querySelectorAll<HTMLButtonElement>('[data-lat-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const t = btn.dataset.latTab
      document.querySelectorAll('[data-lat-tab]').forEach((b) => {
        const on = b === btn
        b.classList.toggle('is-active', on)
        b.setAttribute('aria-selected', on ? 'true' : 'false')
      })
      $('emb-lat-synth').hidden = t !== 'synth'
      $('emb-lat-rollout').hidden = t !== 'rollout'
      if (t !== 'synth') tipShow.hide()
    })
  })

  // ---------------- Rollout stack + Amdahl ----------------

  let currentRolloutEp = 'obj-t0-mixed'
  const epSelect = $<HTMLSelectElement>('emb-rollout-ep-select')
  epSelect.value = currentRolloutEp

  const stackSvg = $<SVGSVGElement>('emb-stack-svg')
  stackSvg.style.cursor = 'pointer'

  function renderStacks(): void {
    const stacks = data.rolloutStacks.filter((s) => s.ep === currentRolloutEp).sort((a, b) => a.c - b.c)
    const W = 860, H = 330, ml = 52, mr = 20, mt = 28, mb = 46
    const pw = W - ml - mr, ph = H - mt - mb
    const maxTot = Math.max(...stacks.map((s) => s.tot), 40) * 1.12
    const yS = (v: number) => mt + ph - (v / maxTot) * ph
    let out = `<rect width="${W}" height="${H}" fill="${C.paper}"/>`
    for (let i = 0; i <= 4; i++) {
      const v = (maxTot * i) / 4
      const y = yS(v)
      out += `<line x1="${ml}" y1="${y}" x2="${ml + pw}" y2="${y}" stroke="${i === 0 ? C.ink : 'rgba(42,36,27,0.11)'}" stroke-width="${i === 0 ? 1.2 : 0.8}"/>`
      out += `<text x="${ml - 8}" y="${y + 3.5}" text-anchor="end" font-family="${MONO_FONT}" font-size="10" fill="${C.soft}">${v.toFixed(0)}</text>`
    }
    const slot = pw / Math.max(1, stacks.length)
    const bw = Math.max(4, Math.min(34, slot * 0.74))
    stacks.forEach((s, i) => {
      const cx = ml + slot * (i + 0.5)
      const x = cx - bw / 2
      const yPre0 = mt + ph, yPre1 = yS(s.pre)
      const yGpu1 = yS(s.pre + s.gpu)
      const yTot = yS(s.tot)
      out += `<g style="cursor:pointer" data-roll-chunk="${s.c}" data-tip="${esc(`块 C${s.c} · ${s.m === 'o' ? '优化块' : '基线块'}\ntotal ${s.tot.toFixed(2)} ms = pre ${s.pre.toFixed(2)} + gpu ${s.gpu.toFixed(2)} + post ${s.post.toFixed(2)}\n点击联动上方 TABULA I 到该块`)}">`
      out += `<rect x="${x}" y="${yPre1}" width="${bw}" height="${Math.max(0.5, yPre0 - yPre1)}" fill="#857866"/>`
      out += `<rect x="${x}" y="${yGpu1}" width="${bw}" height="${Math.max(0.5, yPre1 - yGpu1)}" fill="${s.m === 'o' ? '#b73519' : '#2a241b'}"/>`
      out += `<rect x="${x}" y="${yTot}" width="${bw}" height="${Math.max(0.5, yGpu1 - yTot)}" fill="#efe8d8"/>`
      out += `<rect x="${x}" y="${yTot}" width="${bw}" height="${Math.max(0.5, yPre0 - yTot)}" fill="none" stroke="rgba(42,36,27,0.35)" stroke-width="0.6"/>`
      out += `</g>`
      if (stacks.length <= 20 || i % 2 === 0) {
        out += `<text x="${cx}" y="${mt + ph + 16}" text-anchor="middle" font-family="${MONO_FONT}" font-size="9.5" fill="${s.m === 'o' ? C.red : C.soft}">C${s.c}</text>`
      }
    })
    out += `<text x="${ml}" y="16" font-family="${MONO_FONT}" font-size="10" fill="${C.muted}">total_ms = pre + gpu + post（单位 ms，点击柱条联动 TABULA I）</text>`
    stackSvg.innerHTML = out

    const baseCh = stacks.filter((s) => s.m === 'b')
    const optCh = stacks.filter((s) => s.m === 'o')
    const bTot = baseCh.length ? median(baseCh.map((s) => s.tot)) : null
    const oTot = optCh.length ? median(optCh.map((s) => s.tot)) : null
    $('emb-rollout-ep-stats').textContent =
      `块数 ${stacks.length} · 基线 total 中位 ${bTot != null ? `${bTot.toFixed(2)} ms` : '—'} · 优化 total 中位 ${oTot != null ? `${oTot.toFixed(2)} ms` : '—'}`

    // Amdahl defaults from measured mean pre/post of optimized (or base)
    const pool = optCh.length ? optCh : stacks
    const cpuMean = pool.reduce((a, s) => a + s.pre + s.post, 0) / Math.max(1, pool.length)
    const cpuSlider = $<HTMLInputElement>('emb-amdahl-cpu')
    cpuSlider.value = cpuMean.toFixed(1)
    renderAmdahl()
  }

  function renderAmdahl(): void {
    const s = Number(($<HTMLInputElement>('emb-amdahl-s')).value)
    const cpu = Number(($<HTMLInputElement>('emb-amdahl-cpu')).value)
    $('emb-amdahl-s-out').textContent = `${s.toFixed(1)}×`
    $('emb-amdahl-cpu-out').textContent = `${cpu.toFixed(1)} ms`
    // Use measured base GPU segment of current episode if present, else A·Eager synth 19.8 ms
    const stacks = data.rolloutStacks.filter((x) => x.ep === currentRolloutEp && x.m === 'b')
    const tGpu0 = stacks.length ? median(stacks.map((x) => x.gpu)) : data.synthetic.find((x) => x.key === 'eager')?.summary.mean || 20
    const t0 = cpu + tGpu0
    const ts = cpu + tGpu0 / s
    const sInf = t0 / cpu
    $('emb-amdahl-tot').textContent = `${ts.toFixed(2)} ms`
    $('emb-amdahl-sp').textContent = `${(t0 / ts).toFixed(2)}×`
    $('emb-amdahl-inf').textContent = `${sInf.toFixed(2)}×`
    $('emb-amdahl-explain').textContent =
      `以当前回合基线 GPU 段中位 T_gpu = ${tGpu0.toFixed(2)} ms 为起点：若 GPU 前向本身再快 ${s.toFixed(1)} 倍，而 pre+post 固定为 ${cpu.toFixed(1)} ms，端到端块耗时只从 ${t0.toFixed(1)} ms 降到 ${ts.toFixed(2)} ms。这就是阶段二里「文本缓存把 GPU 段压到 4 ms 后，CPU pre 段成为下一个瓶颈」的直观含义——单纯继续压 GPU，收益会被固定 CPU 开销迅速吃掉。`
  }

  epSelect.addEventListener('change', () => {
    currentRolloutEp = epSelect.value
    renderStacks()
  })
  stackSvg.addEventListener('pointermove', (e) => {
    const t = (e.target as Element | null)?.closest('[data-tip]')
    if (t) tipShow.show(t.getAttribute('data-tip') || '', e.clientX, e.clientY)
    else tipShow.hide()
  })
  stackSvg.addEventListener('pointerleave', () => tipShow.hide())
  stackSvg.addEventListener('click', (e) => {
    const g = (e.target as Element | null)?.closest('[data-roll-chunk]')
    if (!g) return
    const cn = Number(g.getAttribute('data-roll-chunk'))
    void bench.selectEpisode(currentRolloutEp, Math.max(0, (cn - 1) * 12))
    document.querySelectorAll('.emb-toast').forEach((n) => n.remove())
    const msg = document.createElement('div')
    msg.className = 'emb-toast'
    msg.innerHTML = `已联动 TABULA I 至 ${esc(currentRolloutEp)} 块 C${cn} <a href="#examen">跳到检验台 ↑</a>`
    document.body.appendChild(msg)
    setTimeout(() => msg.remove(), 6000)
  })
  $('emb-amdahl-s').addEventListener('input', renderAmdahl)
  $('emb-amdahl-cpu').addEventListener('input', renderAmdahl)

  renderSynth()
  renderStacks()
}
