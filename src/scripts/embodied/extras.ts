import { $, C, MONO_FONT, fitCanvas, type BenchmarkData } from './types'

interface PipeInfo {
  code: string
  title: string
  facts: [string, string][]
  body: string
  bullets: string[]
}

const PIPE_INFO: Record<string, PipeInfo> = {
  obs: {
    code: '01 · OBS · 双相机 + 本体状态',
    title: '观测采集与预处理：转正、缩放与静态输入拷贝',
    facts: [
      ['输入张量', 'agentview + wrist 两路 RGB 图像 + 8 维本体状态'],
      ['视角处理', '策略输入旋转 180°（展示页保留未旋转原图便于人眼阅读）'],
      ['计时归属', 'pre_ms（独立脚本若直接喂 GPU-ready 张量则不含相机渲染）']
    ],
    body: '在 LIBERO 仿真器里，agentview_image 与 robot0_eye_in_hand_image 的原生朝向与模型训练分布相反，策略推理前必须旋转 180°。实录检验台显示的是人眼习惯的原始观测，因此画面方向与送入网络前差 180°。',
    bullets: [
      '控制器频率固定 20 Hz；环境每步接收 7 维动作（Δxyz、Δrpy、夹爪指令）。',
      '状态向量与图像张量按 bf16 精度拷贝进预分配缓冲区，这是 pre_ms 的主要构成。'
    ]
  },
  vis: {
    code: '02 · VISION · DINOv3 视觉骨干',
    title: 'DINOv3：把两路相机画面变成视觉 token',
    facts: [
      ['模块角色', '视觉特征提取主干（0.2B 总参数的重要组成部分）'],
      ['输出', '两路图像对应的 patch 特征序列'],
      ['计时归属', 'gpu_ms（每次重规划都重新计算，不缓存图像特征）']
    ],
    body: '机械臂在场景中移动，每一帧看到的画面都在变化，因此视觉编码必须随新观测实时计算，不能像指令文本那样跨块缓存。CUDA Graph 将这部分视觉前向连同后续层一起纳入图回放，省去逐算子下发开销。',
    bullets: [
      '双视角提供场景全局（agentview）与夹爪局部（eye_in_hand）互补信息。',
      '低时延推理中，视觉 token 序列长度固定，是静态图捕获的理想输入。'
    ]
  },
  txt: {
    code: '03 · TEXT · BERT 指令编码与文本缓存',
    title: '文本嵌入缓存：同一句指令，只算一次 BERT',
    facts: [
      ['优化点', '阶段二方案 B：缓存指令文本嵌入'],
      ['独立脚本效果', 'A·Eager 22.493 ms → B·文本缓存 17.654 ms（P50）'],
      ['等价性', '复用完全相同的嵌入张量，输出 Δ = 0']
    ],
    body: '一个回合里指令（例如 “pick up the alphabet soup and place it in the basket”）从头到尾不变，但朴素实现每个动作块都重新跑一遍 BERT。文本缓存把首次编码结果驻留在显存里，后续块直接读取，省掉约 4.84 ms 的重复编码。',
    bullets: [
      '失效条件：指令字符串改变或换任务时，调用 ensure_instruction 重新计算缓存。',
      '它只减少计算量，不改变任何数值精度或计算顺序，因此天然逐位一致。'
    ]
  },
  fuse: {
    code: '04 · FUSION · 跨模态投影融合',
    title: '把视觉、语言与本体状态拼进同一个条件空间',
    facts: [
      ['输入', '视觉 token + 文本嵌入 + 本体状态投影'],
      ['作用', '让动作专家知道“手在哪、目标是什么、要干什么”'],
      ['计时归属', 'gpu_ms（随动作专家一起进入 CUDA Graph）']
    ],
    body: 'VLA 的核心在于条件生成：同样的视觉画面下，指令是“放进篮子”还是“放到灶台”会产生完全不同的 12 步动作。融合层把三类模态投影到动作专家可消费的统一表示。',
    bullets: [
      '本体状态（末端位姿、关节角等）让策略感知当前构型，减少对纯视觉隐式推断的依赖。',
      '融合层形状固定，适合与前后层一并捕获进 CUDA Graph。'
    ]
  },
  act: {
    code: '05 · GRAPH · 动作专家前向与 CUDA Graph',
    title: 'CUDA Graph：把数百次 kernel 下发压成一次 graph.replay()',
    facts: [
      ['优化点', '阶段二方案 C：在文本缓存之上叠加 CUDA Graph'],
      ['独立脚本效果', 'B·文本缓存 17.654 ms → C·Graph 4.335 ms（P50）'],
      ['同协议总加速', 'A→C 5.19×；相对官方基线脚本 25.017 ms 为 5.77×']
    ],
    body: '0.2B 的小模型在 GPU 上跑单次前向，大量时间消耗在 CPU 向 GPU 逐个提交 kernel 启动命令上。CUDA Graph 在首次捕获时记录整张计算图的 kernel 序列与内存地址，之后每次推理只是重放这张图。',
    bullets: [
      '硬前提：batch=1、输入输出形状固定、张量地址固定（静态输入缓冲区 copy_ 拷贝）。',
      '失败回退：若捕获失败，引擎记录 graph_error、graph_ready=false，回退到非 Graph 路径并在接口如实上报。'
    ]
  },
  post: {
    code: '06 · POST · 后处理与反归一化',
    title: '把归一化输出还原成环境能执行的动作',
    facts: [
      ['输出', '形状 [12, 7] 的动作序列（行=时间步，列=7 自由度）'],
      ['操作', '反归一化、数据类型转换与边界处理'],
      ['计时归属', 'post_ms（实测约 0.36–0.53 ms）']
    ],
    body: '模型训练时输出被归一化到统计分布内，环境需要的是原始动作量纲。后处理把输出映射回环境尺度并转回执行用的数组。虽然只占零点几毫秒，但在 GPU 段已被压到约 4 ms 后，这零点几毫秒连同 pre 段一起决定了端到端加速的上限。',
    bullets: [
      '检验台「12×7 动作矩阵」展示的就是预测出来并经后处理的 act[12][7] 原值。',
      '矩阵末列 Grip 控制夹爪开合，对应物理上的抓取与释放时机。'
    ]
  },
  chunk: {
    code: '07 · CHUNK · 12 × 7 动作块',
    title: '一次推理产出一个 12 步动作块（H = 12）',
    facts: [
      ['时间跨度', '12 步 × (1 / 20 s) = 0.60 s 仿真时间'],
      ['矩阵维度', '12 行（未来 12 步）× 7 列（Δx,Δy,Δz,Δrx,Δry,Δrz,Grip）'],
      ['开环策略', '12 步内不再重新看相机，执行完才触发下一次重规划']
    ],
    body: '动作分块（action chunking）是 ACT / VLA 减少累积误差与推理频率的关键设计：不必每个控制步都跑一次神经网络，而是每次预测一小段连贯轨迹。上面 TABULA I 的矩阵与时间轴色带可以让这一点直接可见。',
    bullets: [
      '在实机端到端检验台里，优化块 total 约 7.1 ms 推理耗时，支撑了随后 0.6 秒的开环运动。',
      '块与块之间是闭环重规划：每 12 步用最新相机画面重新预测。'
    ]
  },
  env: {
    code: '08 · ENV STEP · MuJoCo 开环执行',
    title: '仿真器执行与成功判定：20 Hz 物理世界',
    facts: [
      ['环境', 'LIBERO（MuJoCo 物理 + EGL 离屏渲染）'],
      ['步进频率', '20 Hz 控制频率'],
      ['终止条件', '触发环境 done（任务成功）或达到套件 max_steps 上限']
    ],
    body: '环境步进本身也要花真实 CPU/GPU 仿真时间（实录 env_ms 中位约 15–24 ms/步，因场景与共享负载而异）。因此一段 141 步回合的墙钟时长，远大于“12 次推理 × 7 ms”。检验台把 env.step 耗时单独列出，避免把物理仿真时间误算进模型延迟。',
    bullets: [
      '超过 max_steps 仍未 done 记为未达成（如长程 l10-t8-fail 跑满 520 步）。',
      '所有成功/失败均来自环境原生 reward/done 判定，不由前端猜测。'
    ]
  }
}

export function initPipeline(): void {
  const nodes = document.querySelectorAll<SVGGElement>('.emb-pipe-node[data-pipe]')
  const select = (key: string) => {
    const info = PIPE_INFO[key]
    if (!info) return
    nodes.forEach((n) => n.classList.toggle('is-active', n.dataset.pipe === key))
    $('emb-pipe-code').textContent = info.code
    $('emb-pipe-title').textContent = info.title
    $('emb-pipe-facts').innerHTML = info.facts
      .map(([k, v]) => `<div class="emb-mini-row"><span>${k}</span><b>${v}</b></div>`)
      .join('')
    $('emb-pipe-body').textContent = info.body
    $('emb-pipe-bullets').innerHTML = info.bullets.map((b) => `<li>${b}</li>`).join('')
  }
  nodes.forEach((n) => {
    const key = n.dataset.pipe || 'act'
    n.addEventListener('click', () => select(key))
    n.addEventListener('keydown', (e) => {
      const ke = e as KeyboardEvent
      if (ke.key === 'Enter' || ke.key === ' ') {
        ke.preventDefault()
        select(key)
      }
    })
  })
}

export async function initBenchmark(): Promise<void> {
  const res = await fetch('/embodied/benchmark.json')
  if (!res.ok) return
  const bench = (await res.json()) as BenchmarkData
  const summaryWrap = $('emb-suite-cards')
  summaryWrap.innerHTML = bench.suites
    .map((s) => {
      const delta = s.ftMean - s.offMean
      const cls = delta < -0.01 ? 'emb-delta-neg' : delta > 0.01 ? 'emb-delta-pos' : ''
      return `<div class="emb-suite-card">
        <div class="emb-suite-card-top"><h4>${s.cn} <span class="emb-la" style="font-weight:400;font-size:14px;color:var(--ink-3)">${s.key.replace('libero_', '')}</span></h4><span class="${cls} emb-mono" style="font-size:12px">${delta >= 0 ? '+' : ''}${delta.toFixed(1)} pt</span></div>
        <div class="emb-suite-bars">
          <div class="emb-sbar-row"><span>官方 40k</span><div class="emb-sbar"><i style="width:${s.offMean}%"></i></div><span>${s.offMean.toFixed(1)}%</span></div>
          <div class="emb-sbar-row"><span>自训 20k</span><div class="emb-sbar is-ft"><i style="width:${s.ftMean}%"></i></div><span>${s.ftMean.toFixed(1)}%</span></div>
        </div>
        <div class="emb-mono" style="font-size:10.5px;color:var(--ink-3);margin-top:8px">成功 ${s.offSucc}/500 对 ${s.ftSucc}/500（各 10 任务 × 50）</div>
      </div>`
    })
    .join('')

  let suiteFilter = 'all'
  let sortBy = 'id'
  const tbody = document.querySelector('#emb-bench-table tbody') as HTMLElement

  const renderTable = () => {
    const rows: { suite: string; suiteCn: string; id: number; desc: string; off: number; ft: number; n: number; delta: number }[] = []
    for (const s of bench.suites) {
      if (suiteFilter !== 'all' && s.key !== suiteFilter) continue
      for (const t of s.tasks) {
        const offPct = (t.offSucc / t.n) * 100
        const ftPct = (t.ftSucc / t.n) * 100
        rows.push({ suite: s.key, suiteCn: s.cn, id: t.id, desc: t.desc, off: offPct, ft: ftPct, n: t.n, delta: ftPct - offPct })
      }
    }
    if (sortBy === 'drop') rows.sort((a, b) => a.delta - b.delta)
    else if (sortBy === 'gain') rows.sort((a, b) => b.delta - a.delta)
    else if (sortBy === 'off') rows.sort((a, b) => b.off - a.off || a.id - b.id)
    else rows.sort((a, b) => (a.suite === b.suite ? a.id - b.id : bench.suites.findIndex((s) => s.key === a.suite) - bench.suites.findIndex((s) => s.key === b.suite)))

    tbody.innerHTML = rows
      .map((r) => {
        const dCls = r.delta < -0.01 ? 'emb-delta-neg' : r.delta > 0.01 ? 'emb-delta-pos' : ''
        const dTxt = Math.abs(r.delta) < 0.01 ? '0.0 pt' : `${r.delta > 0 ? '+' : ''}${r.delta.toFixed(1)} pt`
        return `<tr>
          <td class="num" style="font-size:11px;color:var(--ink-2)">${r.suiteCn} · T${String(r.id).padStart(2, '0')}</td>
          <td class="emb-task-desc">${r.desc}</td>
          <td class="num">${r.off.toFixed(1)}% <span style="color:var(--ink-3)">(${Math.round((r.off / 100) * r.n)}/${r.n})</span><span class="emb-task-bar"><i style="width:${r.off}%"></i></span></td>
          <td class="num">${r.ft.toFixed(1)}% <span style="color:var(--ink-3)">(${Math.round((r.ft / 100) * r.n)}/${r.n})</span><span class="emb-task-bar"><i style="width:${r.ft}%;background:var(--red-deep)"></i></span></td>
          <td class="num ${dCls}">${dTxt}</td>
        </tr>`
      })
      .join('')
  }

  document.querySelectorAll<HTMLButtonElement>('#emb-bench-suite-filters [data-suite]').forEach((btn) => {
    btn.addEventListener('click', () => {
      suiteFilter = btn.dataset.suite || 'all'
      document.querySelectorAll('#emb-bench-suite-filters [data-suite]').forEach((b) => b.classList.toggle('is-active', b === btn))
      renderTable()
    })
  })
  $('emb-bench-metric').addEventListener('change', (e) => {
    sortBy = (e.target as HTMLSelectElement).value
    renderTable()
  })
  renderTable()
}

export function initVideo(): void {
  const video = $<HTMLVideoElement>('emb-video')
  const cap = $('emb-video-caption')
  const captions: Record<string, string> = {
    '/media/embodied/demo-hud.mp4':
      '主片：阶段三 B/S 系统录制的 HUD 演示片。片内叠加延迟曲线来自该批次实机录制（基线中位约 26.02 ms、优化中位约 6.88 ms、约 3.78×），与独立脚本批次（25.017→4.335 ms）口径不同，分开标注。',
    '/media/embodied/sample-t00-success.mp4':
      'LIBERO libero_object task0 成功回合（原始 episode 导出片段）。原始 LIBERO 观测上下颠倒，此处已用 FFmpeg 旋转 180° 转正；512×256 画面为双相机横向拼版。',
    '/media/embodied/sample-t05-success.mp4':
      'LIBERO libero_object task5 成功回合（已转正 180°，双相机横拼）。用于观察不同初始物体布局下的抓取与放置轨迹。',
    '/media/embodied/sample-t03-failure.mp4':
      'LIBERO task3 episode 23 真实失败回合（已转正 180°，双相机横拼）。故意保留未达成样本，配合检验台的失败回合取证一起阅读。'
  }
  document.querySelectorAll<HTMLButtonElement>('#emb-playlist .emb-pl-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const src = btn.dataset.video || ''
      const poster = btn.dataset.poster || ''
      document.querySelectorAll('#emb-playlist .emb-pl-item').forEach((b) => b.classList.toggle('is-active', b === btn))
      video.pause()
      video.src = src
      if (poster) video.setAttribute('poster', poster)
      else video.removeAttribute('poster')
      cap.textContent = captions[src] || ''
      video.load()
    })
  })
}

interface LiveChunk {
  chunk: number
  mode: string
  t_ms: number
  total_ms: number
  gpu_ms: number
  pre_ms: number
  post_ms: number
  step: number
}

interface LiveState {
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
  success?: boolean
  elapsed_ms?: number
  chunks?: LiveChunk[]
  frames?: { agent?: string; wrist?: string }
  equiv?: { max_abs_diff?: number; identical?: boolean; graph_ready?: boolean }
  graph_ready?: boolean
  graph_error?: string | null
}

export function initBridge(): () => void {
  const urlInput = $<HTMLInputElement>('emb-bridge-url')
  const connectBtn = $<HTMLButtonElement>('emb-bridge-connect')
  const discBtn = $<HTMLButtonElement>('emb-bridge-disconnect')
  const msgEl = $('emb-bridge-msg')
  const controls = $('emb-bridge-controls')
  const taskSel = $<HTMLSelectElement>('emb-bridge-task')
  const epInput = $<HTMLInputElement>('emb-bridge-ep')
  const modeSel = $<HTMLSelectElement>('emb-bridge-mode')
  const agentImg = $<HTMLImageElement>('emb-live-agent')
  const wristImg = $<HTMLImageElement>('emb-live-wrist')

  let base = ''
  let ws: WebSocket | null = null
  let live = false
  let disposed = false
  let lastMsg: LiveState | null = null

  const setMsg = (text: string) => {
    msgEl.textContent = text
  }

  const drawLiveChart = () => {
    const c = fitCanvas($<HTMLCanvasElement>('emb-live-chart'))
    if (!c) return
    const { ctx, w, h } = c
    ctx.fillStyle = C.paper
    ctx.fillRect(0, 0, w, h)
    const chunks = lastMsg?.chunks || []
    if (!chunks.length) {
      ctx.fillStyle = C.muted
      ctx.font = `11px ${MONO_FONT}`
      ctx.textAlign = 'center'
      ctx.fillText('连接并开始回合后，这里绘制实时块 total_ms 折线（基线墨色 / 优化朱砂）', w / 2, h / 2)
      return
    }
    const list = chunks.slice(-40)
    const maxV = Math.max(35, ...list.map((x) => x.total_ms)) * 1.15
    const xOf = (i: number) => 12 + (i / Math.max(1, list.length - 1)) * (w - 24)
    const yOf = (v: number) => h - 16 - (v / maxV) * (h - 28)
    ctx.strokeStyle = 'rgba(42,36,27,0.16)'
    ctx.beginPath(); ctx.moveTo(10, h - 16); ctx.lineTo(w - 10, h - 16); ctx.stroke()
    ctx.font = `10px ${MONO_FONT}`
    ctx.fillStyle = C.muted
    ctx.textAlign = 'left'
    ctx.fillText(`max ${maxV.toFixed(0)} ms · 最近 ${list.length} 块`, 12, 14)
    for (let i = 1; i < list.length; i++) {
      ctx.strokeStyle = list[i].mode === 'base' ? C.ink : C.red
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(xOf(i - 1), yOf(list[i - 1].total_ms))
      ctx.lineTo(xOf(i), yOf(list[i].total_ms))
      ctx.stroke()
    }
    list.forEach((p, i) => {
      ctx.fillStyle = p.mode === 'base' ? C.ink : C.red
      ctx.beginPath()
      ctx.arc(xOf(i), yOf(p.total_ms), 2.5, 0, Math.PI * 2)
      ctx.fill()
    })
  }

  const setLiveUI = (ok: boolean) => {
    live = ok
    connectBtn.disabled = ok
    discBtn.disabled = !ok
    controls.style.opacity = ok ? '1' : '0.45'
    controls.style.pointerEvents = ok ? 'auto' : 'none'
    const banner = $('emb-bridge-banner')
    banner.classList.toggle('is-live', ok)
    $('emb-bridge-dot').classList.toggle('is-on', ok)
    $('emb-bridge-status-text').textContent = ok ? '实机在线 · 实时数据来自 FastAPI / WebSocket' : '未连接实机 · 当前为离线实录档案'
    if (!ok) {
      agentImg.style.display = 'none'
      wristImg.style.display = 'none'
      agentImg.removeAttribute('src')
      wristImg.removeAttribute('src')
      $('emb-live-ph-a').style.display = 'grid'
      $('emb-live-ph-w').style.display = 'grid'
      $('emb-live-sub').textContent = '等待实机握手'
      $('emb-live-equiv').textContent = 'equiv —'
      $('emb-live-graph').textContent = 'graph —'
      $('emb-live-chart') && drawLiveChart()
    }
  }

  async function postApi(path: string, body?: Record<string, unknown>): Promise<Response> {
    const res = await fetch(`${base}${path}`, {
      method: 'POST',
      headers: body ? { 'Content-Type': 'application/json' } : undefined,
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(8000)
    })
    return res
  }

  const connect = async () => {
    const raw = urlInput.value.trim().replace(/\/+$/, '')
    if (!/^https?:\/\//i.test(raw)) {
      setMsg('请输入以 http:// 或 https:// 开头的后端地址，例如 http://127.0.0.1:18090。')
      return
    }
    base = raw
    connectBtn.disabled = true
    setMsg(`正在连接 ${base}（5 秒超时）…`)
    try {
      const [stRes, tkRes] = await Promise.all([
        fetch(`${base}/api/status`, { signal: AbortSignal.timeout(5000) }),
        fetch(`${base}/api/tasks`, { signal: AbortSignal.timeout(5000) })
      ])
      if (!stRes.ok || !tkRes.ok) throw new Error(`HTTP status=${stRes.status}, tasks=${tkRes.status}`)
      const st = (await stRes.json()) as { suite?: string; mode?: string; graph_ready?: boolean }
      const tk = (await tkRes.json()) as { tasks?: { task_id: number; language: string }[]; suite?: string }
      const tasks = tk.tasks || []
      taskSel.innerHTML = tasks.length
        ? tasks.map((t) => `<option value="${t.task_id}">task ${t.task_id} · ${t.language}</option>`).join('')
        : '<option value="0">task 0（服务端未返回任务列表，使用默认 0）</option>'
      $('emb-bridge-suite-tag').textContent = tk.suite || st.suite || 'libero'

      // Open WebSocket stream
      const wsUrl = base.replace(/^http/i, (m) => (m.toLowerCase() === 'https' ? 'wss' : 'ws')) + '/ws'
      if (ws) ws.close()
      ws = new WebSocket(wsUrl)
      ws.onopen = () => {
        setLiveUI(true)
        setMsg(`已连接 ${base}（WS 实时流已建立）。可以开始一个新回合，或在回合运行中切换基线/优化模式。`)
      }
      ws.onmessage = (ev) => {
        try {
          const m = JSON.parse(String(ev.data)) as LiveState
          if (m.type !== 'state') return
          lastMsg = m
          $('emb-live-sub').textContent = `status: ${m.status || '—'} · ${m.phase || ''}`
          $('emb-live-instruction').textContent = m.instruction ? `"${m.instruction}"` : 'instruction: —'
          $('emb-live-meta').textContent = `step ${m.step ?? 0} / ${m.max_steps ?? 0} · chunk ${m.chunk_idx ?? '—'} · mode ${m.mode ?? '—'} · elapsed ${(m.elapsed_ms ?? 0).toFixed(0)} ms`
          if (m.message) $('emb-bridge-msg').textContent = m.message
          if (m.frames?.agent) {
            const s = m.frames.agent.startsWith('data:') ? m.frames.agent : `data:image/jpeg;base64,${m.frames.agent}`
            agentImg.src = s
            agentImg.style.display = 'block'
            $('emb-live-ph-a').style.display = 'none'
          }
          if (m.frames?.wrist) {
            const s = m.frames.wrist.startsWith('data:') ? m.frames.wrist : `data:image/jpeg;base64,${m.frames.wrist}`
            wristImg.src = s
            wristImg.style.display = 'block'
            $('emb-live-ph-w').style.display = 'none'
          }
          $('emb-live-step-a').textContent = `s=${m.step ?? 0}`
          if (m.equiv) {
            $('emb-live-equiv').textContent = `equiv Δ=${m.equiv.max_abs_diff ?? '—'}`
            $('emb-live-equiv').className = `emb-badge ${m.equiv.identical !== false ? 'emb-badge--ok' : 'emb-badge--fail'}`
          }
          const gr = m.graph_ready ?? m.equiv?.graph_ready
          $('emb-live-graph').textContent = gr ? 'graph ready ✓' : m.graph_error ? 'graph fallback' : 'graph warming'
          drawLiveChart()
        } catch {
          // ignore malformed frame
        }
      }
      ws.onerror = () => {
        if (live) setMsg('WebSocket 出现异常：请检查 SSH 隧道是否仍在运行。')
      }
      ws.onclose = () => {
        if (live && !disposed) {
          setLiveUI(false)
          setMsg('WebSocket 已断开。若远端回合仍在运行，请确认隧道后重新连接。')
        }
      }
    } catch (err) {
      connectBtn.disabled = false
      setLiveUI(false)
      setMsg(
        `未检测到本地实机服务（${err instanceof Error ? err.message : '连接超时或拒绝'}）。请先在本地终端建立隧道（如 ssh -N -L 18090:127.0.0.1:8090 …）并确认远端 /workspace/turbovla-demo 服务已启动；上方离线实录功能不受影响。`
      )
    }
  }

  connectBtn.addEventListener('click', () => void connect())
  discBtn.addEventListener('click', () => {
    if (ws) {
      ws.onclose = null
      ws.close()
      ws = null
    }
    lastMsg = null
    setLiveUI(false)
    setMsg('已手动断开实机连接。离线实录档案继续可用。')
  })

  $('emb-bridge-start').addEventListener('click', async () => {
    if (!live) return
    try {
      const res = await postApi('/api/start', {
        task_id: Number(taskSel.value),
        episode_idx: Number(epInput.value),
        mode: modeSel.value
      })
      const txt = await res.text()
      if (!res.ok) {
        setMsg(res.status === 409 ? `服务端提示（409）：已有回合在运行。请先停止，或直接用「切至优化 / 切至基线」热切换模式。详情：${txt.slice(0, 160)}` : `开始失败 HTTP ${res.status}：${txt.slice(0, 160)}`)
      } else {
        setMsg(`已下发开始指令：task ${taskSel.value} · ep ${epInput.value} · 初始模式 ${modeSel.value}。`)
      }
    } catch (e) {
      setMsg(`开始请求失败：${e instanceof Error ? e.message : '网络错误'}`)
    }
  })
  $('emb-bridge-to-opt').addEventListener('click', async () => {
    if (!live) return
    const r = await postApi('/api/mode', { mode: 'optimized' }).catch(() => null)
    setMsg(r?.ok ? '已请求切换到优化模式（文本缓存 + CUDA Graph）。' : '切换模式请求未成功（可能回合未在运行）。')
  })
  $('emb-bridge-to-base').addEventListener('click', async () => {
    if (!live) return
    const r = await postApi('/api/mode', { mode: 'base' }).catch(() => null)
    setMsg(r?.ok ? '已请求切换到基线 Eager 模式。' : '切换模式请求未成功（可能回合未在运行）。')
  })
  $('emb-bridge-stop').addEventListener('click', async () => {
    if (!live) return
    const r = await postApi('/api/stop').catch(() => null)
    setMsg(r?.ok ? '已发送停止指令。' : '停止请求未成功。')
  })

  $('emb-copy-ssh').addEventListener('click', async () => {
    const cmd = $('emb-ssh-cmd').textContent || ''
    try {
      await navigator.clipboard.writeText(cmd)
      setMsg('已复制 SSH 隧道命令模板，请在本地终端替换私钥、端口与主机后运行。')
    } catch {
      setMsg(`浏览器未允许自动复制，请手动选中上方命令复制：${cmd}`)
    }
  })

  drawLiveChart()

  return () => {
    disposed = true
    if (ws) {
      ws.onclose = null
      try { ws.close() } catch { /* noop */ }
    }
    videoCleanup()
  }
}

function videoCleanup(): void {
  const v = document.getElementById('emb-video') as HTMLVideoElement | null
  if (v) v.pause()
}
