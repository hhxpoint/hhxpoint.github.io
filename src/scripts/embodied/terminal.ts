import { $, fetchJson, fmt, type BenchmarkData, type Episode, type Manifest } from './types'
import type { BenchHandle } from './bench'
import type { LiveClient } from './transport'

type LineKind = 'cmd' | 'out' | 'ok' | 'err' | 'dim' | 'info'

interface TermLine {
  text: string
  kind: LineKind
}

interface ExecCtx {
  bench: BenchHandle
  manifest: Manifest
  live: LiveClient
  scrollTo: (id: string) => void
}

interface Flags {
  pos: string[]
  ep: number | null
  mode: string | null
  live: boolean
  rawFlags: string[]
}

const COMMANDS = [
  'help', 'ls', 'run', 'replay', 'exec', 'seek', 'play', 'pause', 'switch',
  'inspect', 'matrix', 'bench', 'status', 'connect', 'disconnect', 'stop', 'open', 'clear', 'about'
]

const EP_ALIASES: Record<string, string> = {
  default: 'obj-t0-mixed',
  mixed: 'obj-t0-mixed',
  base: 'obj-t0-base',
  opt: 'obj-t0-opt',
  optimized: 'obj-t0-opt',
  fail: 'l10-t8-fail',
  l10: 'l10-t8-ep0',
  goal: 'goal-t7-opt',
  obj4: 'obj-t4-opt'
}

const SUITE_ALIASES: Record<string, string> = {
  object: 'libero_object',
  obj: 'libero_object',
  spatial: 'libero_spatial',
  goal: 'libero_goal',
  l10: 'libero_10',
  '10': 'libero_10',
  long: 'libero_10',
  libero_object: 'libero_object',
  libero_spatial: 'libero_spatial',
  libero_goal: 'libero_goal',
  libero_10: 'libero_10'
}

const SECTION_ALIASES: Record<string, string> = {
  replay: 'examen', examen: 'examen', bench1: 'examen',
  latency: 'latentia', lat: 'latentia', latentia: 'latentia',
  pipe: 'catena', matrix: 'catena', catena: 'catena',
  archivum: 'archivum', bench: 'archivum',
  video: 'imagines', imagines: 'imagines',
  term: 'terminus', terminus: 'terminus', terminal: 'terminus',
  bridge: 'pontem', pontem: 'pontem', live: 'pontem',
  nota: 'nota', data: 'nota'
}

function pad(s: string | number, n: number): string {
  const str = String(s)
  return str.length >= n ? str : str + ' '.repeat(n - str.length)
}

function padLeft(s: string | number, n: number): string {
  const str = String(s)
  return str.length >= n ? str : ' '.repeat(n - str.length) + str
}

function tokenize(input: string): string[] {
  const out: string[] = []
  let cur = ''
  let q: string | null = null
  for (const ch of input.trim()) {
    if (q) {
      if (ch === q) q = null
      else cur += ch
    } else if (ch === '"' || ch === "'") {
      q = ch
    } else if (/\s/.test(ch)) {
      if (cur) { out.push(cur); cur = '' }
    } else {
      cur += ch
    }
  }
  if (cur) out.push(cur)
  return out
}

function parseFlags(tokens: string[]): Flags {
  const pos: string[] = []
  const rawFlags: string[] = []
  let ep: number | null = null
  let mode: string | null = null
  let live = false
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i]
    if (t === '--live' || t === '-l') live = true
    else if (t.startsWith('--ep=')) ep = Number(t.slice(5))
    else if (t === '--ep' || t === '-e') ep = Number(tokens[++i])
    else if (t.startsWith('--mode=')) mode = normMode(t.slice(7))
    else if (t === '--mode' || t === '-m') mode = normMode(tokens[++i])
    else if (t.startsWith('--')) rawFlags.push(t)
    else pos.push(t)
  }
  return { pos, ep, mode, live, rawFlags }
}

function normMode(m: string | undefined): string | null {
  if (!m) return null
  const v = m.toLowerCase()
  if (v === 'base' || v === 'eager') return 'base'
  if (v === 'opt' || v === 'optimized' || v === 'graph') return 'optimized'
  return m
}

function resolveEp(manifest: Manifest, target: string): string | null {
  const t = target.trim()
  if (!t) return null
  if (manifest.episodes.some((e) => e.id === t)) return t
  const lower = t.toLowerCase()
  if (EP_ALIASES[lower]) return EP_ALIASES[lower]
  const prefixed = t.match(/^(?:live|replay):(.+)$/i)
  if (prefixed) return resolveEp(manifest, prefixed[1])
  const byLabel = manifest.episodes.find((e) => e.id.toLowerCase() === lower)
  return byLabel ? byLabel.id : null
}

function printMatrix(rows: number[][]): string[] {
  const lines: string[] = []
  lines.push(`      act0    act1    act2    act3    act4    act5    grip`)
  rows.slice(0, 12).forEach((r, i) => {
    const vals = [0, 1, 2, 3, 4, 5].map((k) => padLeft((r[k] ?? 0).toFixed(4), 8)).join('')
    const g = padLeft((r[6] ?? 0).toFixed(4), 8)
    lines.push(`${padLeft(String(i).padStart(2, '0'), 4)}  ${vals}${g}`)
  })
  return lines
}

const HELP_LINES: string[] = [
  '指令台 · 同一套命令驱动「离线实录回放」与「实机 FastAPI / WebSocket」',
  '',
  '  回放与实机调度',
  '  run <id|别名|taskId> [--ep N] [--mode base|opt] [--live]',
  '                 默认加载并播放离线实录；--live 或数值目标在实机起回合',
  '  replay <id|别名> [step]   强制离线回放指定实录（支持别名 mixed/base/opt/fail/l10/goal）',
  '  exec <taskId> [--ep N] [--mode base|opt]  在已连接实机上真跑一个新回合',
  '  switch <base|opt>   实机：推理模式热切换；离线：切到 obj-t0 同起点对照回合',
  '  seek <step> / play / pause / stop     时间轴跳转、播放暂停、停止（离线 stop=pause）',
  '',
  '  数据查询',
  '  ls [replay|tasks|live]     7 组实录清单 / 40 任务评测 / 实机后端任务列表',
  '  inspect [chunk N]          打印指定动作块的 12×7 矩阵与 pre/gpu/post 耗时',
  '  matrix [N]                 同 inspect，并滚动到页面矩阵核对区',
  '  bench [suite|all] [task]   四套件成功率统计（可接 object/spatial/goal/libero_10）',
  '  status                     当前连接、回放与实机推理状态汇总',
  '',
  '  连接与会话',
  '  connect [url|local|tunnel] 连接实机（local=http://127.0.0.1:8090，tunnel=http://127.0.0.1:18090）',
  '  disconnect                 断开实机，回到纯离线实录模式',
  '  open <replay|latency|matrix|bench|video|bridge|nota>  滚动到指定章节',
  '  clear                      清空终端输出（Ctrl+L 同效）',
  '',
  '  快捷键：Tab 补全 · ↑/↓ 历史 · Ctrl+L 清屏 · Esc 清空输入框'
]

export async function executeCommand(rawInput: string, ctx: ExecCtx): Promise<TermLine[]> {
  const lines: TermLine[] = []
  const out = (text: string, kind: LineKind = 'out') => lines.push({ text, kind })
  const trimmed = rawInput.trim()
  if (!trimmed) return lines
  const tokens = tokenize(trimmed)
  const cmd = (tokens[0] || '').toLowerCase()
  const rest = tokens.slice(1)
  const f = parseFlags(rest)
  const { bench, manifest, live } = ctx

  switch (cmd) {
    case 'help': {
      HELP_LINES.forEach((l) => out(l, l.startsWith('  ') && l.includes('  ') ? 'out' : 'dim'))
      return lines
    }

    case 'about': {
      out('CODEX MOTUS · TERMINALIA', 'info')
      out('模型 TurboVLA 0.2B（DINOv3 ViT-B/16 + BERT + ACT 解码器）· 官方权重 bf16')
      out('本终端不伪造推理：离线模式驱动真实录制轨迹与 JSON；connect 之后直连后端 FastAPI/WS。', 'dim')
      return lines
    }

    case 'clear':
      out('__CLEAR__')
      return lines

    case 'open': {
      const key = (f.pos[0] || '').toLowerCase()
      const id = SECTION_ALIASES[key] || (document.getElementById(key) ? key : null)
      if (!id) {
        out(`未知章节「${key || '—'}」。可选：replay, latency, matrix, bench, video, bridge, nota`, 'err')
        return lines
      }
      ctx.scrollTo(id)
      out(`已滚动到章节 #${id}。`, 'ok')
      return lines
    }

    case 'ls': {
      const sub = (f.pos[0] || 'replay').toLowerCase()
      if (sub === 'replay' || sub === 'ep' || sub === 'episodes') {
        out(`共 ${manifest.episodes.length} 组真实 LIBERO 实录（点击 run <id> 或输入 run <id> 播放）`, 'info')
        out(`${pad('ID', 14)} ${padLeft('STEP', 4)} ${padLeft('B-MS', 7)} ${padLeft('O-MS', 7)} ${pad('RES', 4)}`, 'dim')
        for (const e of manifest.episodes) {
          out(
            `${pad(e.id, 14)} ${padLeft(e.step, 4)} ${padLeft(fmt(e.baseMedian, 2), 7)} ${padLeft(fmt(e.optMedian, 2), 7)} ${pad(e.success ? 'OK' : 'FAIL', 4)}`,
            e.success ? 'out' : 'err'
          )
        }
        out('B-MS / O-MS = 基线 / 优化块延迟中位数（ms）；suite 含 object、goal、libero_10。', 'dim')
        return lines
      }
      if (sub === 'live') {
        if (!live.live) {
          out('当前未连接实机。输入 connect local（本机 :8090）或 connect http://127.0.0.1:18090（SSH 隧道）后再试。', 'err')
          return lines
        }
        out(`实机后端 ${live.base} · suite=${live.suite} · ${live.tasks.length} 个任务`, 'info')
        live.tasks.forEach((t) => out(`  task ${padLeft(t.task_id, 2)}  ${t.language}`))
        return lines
      }
      if (sub === 'tasks' || sub === 'bench') {
        const benchData = await fetchJson<BenchmarkData>('/embodied/benchmark.json')
        const filter = f.pos[1] ? SUITE_ALIASES[f.pos[1].toLowerCase()] || f.pos[1] : null
        out(`LIBERO 评测任务清单（官方 40k 对 自训 20k 成功率）${filter ? ` · 过滤 ${filter}` : ''}`, 'info')
        out(`${pad('SUITE', 15)} ${pad('ID', 3)} ${pad('40K', 6)} ${pad('20K', 6)}  INSTRUCTION`, 'dim')
        for (const s of benchData.suites) {
          if (filter && s.key !== filter) continue
          for (const t of s.tasks) {
            out(`${pad(s.key, 15)} ${padLeft(t.id, 3)} ${padLeft((t.offSucc / t.n * 100).toFixed(0) + '%', 6)} ${padLeft((t.ftSucc / t.n * 100).toFixed(0) + '%', 6)}  ${t.desc}`)
          }
        }
        return lines
      }
      out(`ls 支持：ls replay（默认）| ls tasks [suite] | ls live`, 'err')
      return lines
    }

    case 'replay':
    case 'run':
    case 'exec': {
      const target = f.pos[0]
      if (!target) {
        out(
          cmd === 'exec'
            ? '用法：exec <taskId 0..9> [--ep N] [--mode base|opt]（在已连接实机上真跑一个回合）。'
            : '用法：run <实录id或别名> [--ep N] [--mode base|opt]，或实机模式下 run <taskId> --live。输入 ls replay 查看可选 id。',
          'err'
        )
        return lines
      }

      const explicitLive = f.live || cmd === 'exec'
      const liveTaskArg = target
      const numericTarget = /^\d+$/.test(liveTaskArg)
      const livePrefix = liveTaskArg.toLowerCase().startsWith('live:')
      const offId = cmd === 'replay' ? resolveEp(manifest, target) : resolveEp(manifest, liveTaskArg.replace(/^replay:/i, ''))

      if (explicitLive || (livePrefix && live.live)) {
        if (!live.live) {
          out('该指令需要实机后端（当前未连接）。先输入 connect local（本机 Docker :8090）或 connect <url>，连接成功后重试。', 'err')
          return lines
        }
        const taskIdStr = livePrefix ? liveTaskArg.slice(5) : liveTaskArg
        const taskId = Number(taskIdStr)
        if (!Number.isInteger(taskId) || taskId < 0 || taskId >= (live.tasks.length || 10)) {
          out(`实机 task_id 无效：${taskIdStr || '—'}（当前后端共 ${live.tasks.length || 10} 个任务，输入 ls live 查看）。`, 'err')
          return lines
        }
        const epIdx = f.ep ?? 0
        const mode = f.mode || 'optimized'
        if (mode !== 'base' && mode !== 'optimized') {
          out(`mode 只能是 base 或 optimized（收到 ${f.mode}）`, 'err')
          return lines
        }
        const res = await live.postApi('/api/start', { task_id: taskId, episode_idx: epIdx, mode }).catch((e) => e as Error)
        if (res instanceof Error) {
          out(`实机开始请求失败：${res.message}`, 'err')
          return lines
        }
        if (!res.ok) {
          const txt = await res.text()
          out(`实机拒绝开始（HTTP ${res.status}）：${txt.slice(0, 220)}`, 'err')
          if (res.status === 409) out('提示：已有回合在运行。可输入 switch base / switch opt 热切换，或输入 stop 停止当前回合。', 'dim')
          return lines
        }
        ctx.scrollTo('pontem')
        out(`已在实机 ${live.base} 下发新回合：task ${taskId} · episode_idx ${epIdx} · 初始模式 ${mode}`, 'ok')
        out('已滚动到 TABULA VI 实机连接桥；双路画面、equiv 与块延迟曲线由 WebSocket 实时推送。', 'dim')
        return lines
      }

      if (cmd === 'run' && numericTarget && live.live) {
        const r = await executeCommand(`exec ${liveTaskArg} ${f.ep !== null ? `--ep ${f.ep}` : ''} ${f.mode ? `--mode ${f.mode}` : ''}`, ctx)
        return r
      }

      if (!offId) {
        const known = manifest.episodes.map((e) => e.id).join(', ')
        out(`未找到实录「${target || '—'}」。可选：${known}`, 'err')
        out('若要在实机跑新任务：connect local 后输入 run 0 --live 或 exec 0。', 'dim')
        return lines
      }
      const card = manifest.episodes.find((e) => e.id === offId)!
      const epData = await fetchJson<Episode>(card.jsonUrl)
      await bench.selectEpisode(offId, 0)
      bench.play()
      ctx.scrollTo('examen')
      out(`回放实录 ${card.id} · suite=${card.suite} · task=${card.taskId} · ep=${card.episodeIdx}`, 'ok')
      out(`instruction: "${card.instruction}"`, 'info')
      out(`步数 ${card.step}（上限 ${card.maxSteps}）· 结果 ${card.success ? 'SUCCESS' : '未成功（如实保留）'} · 模式排布 ${card.schedule}`, 'out')
      out(`延迟中位：base ${fmt(card.baseMedian, 2)} ms → opt ${fmt(card.optMedian, 2)} ms（实机端到端块口径，非独立脚本）· 影子核对 ${card.nShadowChecks} 块 max|Δ|=${card.shadowMaxDiff}`, 'dim')
      if (epData.chunks.length) out(`正在从头播放（共 ${epData.chunks.length} 块动作；seek <step> 可跳转，pause 暂停）。`, 'dim')
      return lines
    }

    case 'seek': {
      const st = bench.getState()
      if (!st.episodeId) {
        out('回放台尚未加载实录。', 'err')
        return lines
      }
      const n = Number(f.pos[0])
      if (!Number.isFinite(n)) {
        out('用法：seek <0..maxStep 整数步号>，例如 seek 60', 'err')
        return lines
      }
      bench.seek(n)
      const next = bench.getState()
      out(`已定位到步 s=${next.step}（共 ${next.maxStep} 步，执行块 #${next.chunkIndex}）。`, 'ok')
      return lines
    }

    case 'play': {
      bench.play()
      ctx.scrollTo('examen')
      const st = bench.getState()
      out(`离线回放开始播放：${st.episodeId} 从 s=${st.step} 继续。`, 'ok')
      return lines
    }

    case 'pause': {
      bench.pause()
      const st = bench.getState()
      out(`已暂停在 ${st.episodeId || '—'} 的 s=${st.step}。`, 'ok')
      return lines
    }

    case 'stop': {
      if (live.live) {
        const r = await live.postApi('/api/stop').catch(() => null)
        out(r?.ok ? '已向实机后端发送停止指令。' : '停止指令发送失败（请检查连接）。', r?.ok ? 'ok' : 'err')
      } else {
        bench.pause()
        out('未连接实机：已暂停当前离线回放。', 'ok')
      }
      return lines
    }

    case 'switch': {
      const m = normMode(f.pos[0])
      if (m !== 'base' && m !== 'optimized') {
        out('用法：switch base 或 switch opt（在线切推理模式，离线切同起点对照回合）', 'err')
        return lines
      }
      if (live.live) {
        const res = await live.postApi('/api/mode', { mode: m }).catch(() => null)
        out(res?.ok ? `实机推理模式已请求切换为 ${m}。` : '实机切换模式请求失败。', res?.ok ? 'ok' : 'err')
        ctx.scrollTo('pontem')
        return lines
      }
      const st = bench.getState()
      const family = ['obj-t0-mixed', 'obj-t0-base', 'obj-t0-opt']
      if (st.episodeId && family.includes(st.episodeId)) {
        const targetId = m === 'base' ? 'obj-t0-base' : 'obj-t0-opt'
        await bench.selectEpisode(targetId, st.step)
        bench.play()
        ctx.scrollTo('examen')
        out(`离线对照切换：${st.episodeId} → ${targetId}（保持步位置 s=${st.step} 继续播放）。`, 'ok')
        out('说明：这两条纯基线/纯优化回合与混合回合的已执行动作经 crossChecks 核验 max|Δ|=0，因此同帧对照公平。', 'dim')
      } else {
        out(`当前实录 ${st.episodeId || '—'} 没有对应的纯 ${m} 对照组。可输入 run obj-t0-mixed 切到带三种模式对照的主回合。`, 'info')
      }
      return lines
    }

    case 'inspect':
    case 'matrix': {
      const st = bench.getState()
      if (!st.episodeId) {
        out('当前无回放回合。输入 ls replay 后 run <id> 加载。', 'err')
        return lines
      }
      const card = manifest.episodes.find((e) => e.id === st.episodeId)
      const ep = await fetchJson<Episode>(card ? card.jsonUrl : `/embodied/episodes/${st.episodeId}.json`)
      const chPos = f.pos[0] === 'chunk' || f.pos[0] === 'c' ? 1 : 0
      const reqN = f.pos[chPos] !== undefined ? Number(f.pos[chPos]) : null
      const idx = reqN !== null && Number.isFinite(reqN)
        ? ep.chunks.findIndex((c) => c.c === reqN)
        : ep.chunks.findIndex((c) => c.c === st.chunkIndex)
      const ci = idx >= 0 ? idx : Math.min(ep.chunks.length - 1, Math.max(0, st.chunkIndex - 1))
      const c = ep.chunks[ci]
      if (!c) {
        out('未找到对应动作块。', 'err')
        return lines
      }
      out(`回合 ${ep.id} · chunk #${c.c}（索引 ${ci}）· 起始步 st=${c.st} · 模式 ${c.m === 'b' ? 'base' : 'optimized'}`, 'info')
      out(`pre ${fmt(c.pre, 2)} ms · gpu ${fmt(c.gpu, 2)} ms · post ${fmt(c.post, 2)} ms · total ${fmt(c.tot, 2)} ms${c.sh !== null ? ` · 影子复核 Δ=${c.sh}` : ''}`, 'ok')
      printMatrix(c.act).forEach((l) => out(l))
      if (cmd === 'matrix') ctx.scrollTo('catena')
      return lines
    }

    case 'bench': {
      const benchData = await fetchJson<BenchmarkData>('/embodied/benchmark.json')
      const arg = (f.pos[0] || 'all').toLowerCase()
      if (arg === 'all') {
        out(`四套件总均值：官方 40k ${benchData.overall.offMean.toFixed(2)}%（论文报告 ${benchData.overall.paperReported}%） · 自训 20k ${benchData.overall.ftMean.toFixed(2)}%`, 'info')
        out(`${pad('SUITE', 15)} ${pad('40K', 8)} ${pad('20K', 8)} ${pad('ΔPT', 8)} COUNT`, 'dim')
        for (const s of benchData.suites) {
          const d = s.ftMean - s.offMean
          out(`${pad(s.key, 15)} ${padLeft(s.offMean.toFixed(1) + '%', 8)} ${padLeft(s.ftMean.toFixed(1) + '%', 8)} ${padLeft((d >= 0 ? '+' : '') + d.toFixed(1), 8)} ${s.offSucc}/500 vs ${s.ftSucc}/500`, d < -1 ? 'err' : 'out')
        }
        out('注：阶段二优化输出 Δ=0，故未重跑 50-trials；成功率为权重评测口径，非延迟优化项带来的差异。', 'dim')
        return lines
      }
      const suiteKey = SUITE_ALIASES[arg] || (arg.startsWith('libero_') ? arg : null)
      const matches: string[] = []
      for (const s of benchData.suites) {
        if (suiteKey && s.key !== suiteKey) continue
        for (const t of s.tasks) {
          const numFilter = f.pos[1] !== undefined ? Number(f.pos[1]) : (suiteKey ? null : /^\d+$/.test(arg) ? Number(arg) : null)
          if (numFilter !== null && t.id !== numFilter) continue
          const offP = (t.offSucc / t.n) * 100
          const ftP = (t.ftSucc / t.n) * 100
          matches.push(`${pad(s.key, 15)} T${padLeft(t.id, 2)}  40k ${offP.toFixed(1)}%  20k ${ftP.toFixed(1)}%  Δ${(ftP - offP).toFixed(1)}pt  ${t.desc}`)
        }
      }
      if (!matches.length) {
        out(`未匹配到任务（收到 ${arg}）。suite 可选 object / spatial / goal / libero_10 / all。`, 'err')
      } else {
        matches.forEach((m) => out(m))
      }
      return lines
    }

    case 'status': {
      const bst = bench.getState()
      out('— 连接状态 —', 'info')
      if (live.live) {
        const m = live.lastMsg
        out(`实机在线：${live.base}（suite=${live.suite}，任务 ${live.tasks.length}）`, 'ok')
        if (m) {
          out(`回合：status=${m.status} phase=${m.phase} step=${m.step}/${m.max_steps} chunk=${m.chunk_idx} mode=${m.mode} graph_ready=${m.graph_ready}`)
          if (m.equiv) out(`等价性：max_abs_diff=${m.equiv.max_abs_diff} identical=${m.equiv.identical}`, 'ok')
          const lastC = m.chunks?.[m.chunks.length - 1]
          if (lastC) out(`最近一块 total=${lastC.total_ms} ms（pre ${lastC.pre_ms} / gpu ${lastC.gpu_ms} / post ${lastC.post_ms}）`)
          out(`成功状态：${m.success === null || m.success === undefined ? '进行中/未结算' : m.success ? 'SUCCESS' : '未成功'} · ${m.message || ''}`, 'dim')
        }
      } else {
        out('实机未连接（离线实录档案模式）。输入 connect local 或 connect <url> 可接本机/隧道后端。', 'dim')
      }
      out('— 离线回放台 —', 'info')
      out(`当前回合 ${bst.episodeId || '—'} · s=${bst.step}/${bst.maxStep} · 执行块 #${bst.chunkIndex}/${bst.chunkCount} · ${bst.playing ? '播放中' : '暂停'}`)
      return lines
    }

    case 'connect': {
      const rawArg = f.pos[0] || ''
      const urlInput = $('emb-bridge-url') as HTMLInputElement
      let url = rawArg
      if (!rawArg) url = urlInput.value.trim()
      else if (rawArg.toLowerCase() === 'local') url = 'http://127.0.0.1:8090'
      else if (rawArg.toLowerCase() === 'tunnel') url = 'http://127.0.0.1:18090'
      const r = await live.connect(url)
      if (r.ok) {
        out(`已连接 ${live.base} · ${live.tasks.length} 个任务 · suite=${live.suite}`, 'ok')
        out('现在可用：ls live、run <taskId> --live、exec <taskId>、switch opt、switch base、stop。', 'dim')
        ctx.scrollTo('pontem')
      } else {
        out(`连接失败：${r.error}。离线实录功能不受影响；可用 run mixed 离线体验。`, 'err')
      }
      return lines
    }

    case 'disconnect': {
      live.disconnect()
      out('已断开实机连接。终端回到离线实录模式。', 'ok')
      return lines
    }

    default: {
      const near = COMMANDS.filter((c) => c.startsWith(cmd[0] || '')).slice(0, 5)
      out(`未知命令：${cmd}。输入 help 查看全部命令${near.length ? `；相近命令：${near.join(', ')}` : ''}。`, 'err')
      return lines
    }
  }
}

function completeToken(line: string, epIds: string[]): { completed: string; candidates: string[] } {
  const trimmedLeft = line.replace(/^\s+/, '')
  const parts = trimmedLeft.split(/\s+/)
  const lastIdx = parts.length - 1
  const cur = parts[lastIdx]
  let pool: string[] = []
  if (lastIdx === 0) pool = COMMANDS
  else {
    const head = parts[0].toLowerCase()
    if ((head === 'run' || head === 'replay') && lastIdx === 1) pool = [...epIds, 'mixed', 'base', 'opt', 'fail', 'l10', 'goal', 'obj4', ...Array.from({ length: 10 }, (_, i) => String(i))]
    else if (head === 'switch' && lastIdx === 1) pool = ['base', 'opt', 'optimized']
    else if (head === 'connect' && lastIdx === 1) pool = ['local', 'tunnel', 'http://127.0.0.1:8090', 'http://127.0.0.1:18090']
    else if (head === 'bench' && lastIdx === 1) pool = ['all', 'object', 'spatial', 'goal', 'libero_10']
    else if (head === 'ls' && lastIdx === 1) pool = ['replay', 'tasks', 'live']
    else if (head === 'open' && lastIdx === 1) pool = ['replay', 'latency', 'matrix', 'bench', 'video', 'bridge', 'nota']
    else if (cur.startsWith('--')) pool = ['--live', '--ep', '--mode']
  }
  const hits = pool.filter((p) => p.startsWith(cur) && cur.length > 0)
  if (hits.length === 1) {
    parts[lastIdx] = hits[0] + ' '
    return { completed: parts.join(' '), candidates: hits }
  }
  if (hits.length > 1) {
    let prefix = hits[0]
    for (const h of hits) {
      while (!h.startsWith(prefix)) prefix = prefix.slice(0, -1)
    }
    if (prefix.length > cur.length) parts[lastIdx] = prefix
    return { completed: parts.join(' '), candidates: hits }
  }
  return { completed: line, candidates: [] }
}

export function initTerminal(opts: { bench: BenchHandle; manifest: Manifest; live: LiveClient }): () => void {
  const root = $('emb-term')
  if (!root) return () => {}
  const logEl = $<HTMLDivElement>('emb-term-log')
  const input = $<HTMLInputElement>('emb-term-input')
  const form = $<HTMLFormElement>('emb-term-form')
  const hintEl = $('emb-term-hint')
  const modeBadge = $('emb-term-mode')

  const history: string[] = []
  let hIdx = 0
  let busy = false
  let disposed = false

  const scrollBottom = () => {
    logEl.scrollTop = logEl.scrollHeight
  }

  const appendLines = (items: TermLine[]) => {
    for (const item of items) {
      if (item.text === '__CLEAR__') {
        logEl.innerHTML = ''
        continue
      }
      const div = document.createElement('div')
      const isPre = /^( {6}act0| {2}\d{2} {2}-?\d)/.test(item.text)
      div.className = `emb-term-line emb-term-line--${item.kind}${isPre ? ' emb-term-line--pre' : ''}`
      div.textContent = item.text || ' '
      logEl.appendChild(div)
    }
    while (logEl.children.length > 600) logEl.removeChild(logEl.firstChild!)
    scrollBottom()
  }

  const printBanner = () => {
    appendLines([
      { text: 'CODEX MOTUS · TERMINALIA  —  具身指令台（纸墨实录 / 实机双模）', kind: 'info' },
      { text: '离线模式直接驱动真实录制轨迹与评测数据，不伪造推理；输入 connect local 可接本机 4060 引擎。', kind: 'dim' },
      { text: '输入 help 查看命令，或直接点下方快捷指令芯片。', kind: 'dim' },
      { text: '', kind: 'out' }
    ])
  }

  const runLine = async (raw: string) => {
    const text = raw.trim()
    if (!text || busy) return
    appendLines([{ text: `motus:~$ ${text}`, kind: 'cmd' }])
    if (history[history.length - 1] !== text) history.push(text)
    if (history.length > 100) history.shift()
    hIdx = history.length
    busy = true
    try {
      const res = await executeCommand(text, {
        ...opts,
        scrollTo: (id: string) => {
          const el = document.getElementById(id)
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
        }
      })
      appendLines(res)
    } catch (err) {
      appendLines([{ text: `命令执行异常：${err instanceof Error ? err.message : String(err)}`, kind: 'err' }])
    } finally {
      busy = false
      hintEl.textContent = ''
    }
  }

  const syncMode = () => {
    modeBadge.textContent = opts.live.live ? `LIVE · 实机在线` : 'OFFLINE · 离线实录'
    modeBadge.classList.toggle('is-live', opts.live.live)
  }
  const unsubConn = opts.live.onConn(syncMode)
  syncMode()

  const onSubmit = (e: Event) => {
    e.preventDefault()
    const v = input.value
    input.value = ''
    void runLine(v)
  }
  form.addEventListener('submit', onSubmit)

  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowUp') {
      e.preventDefault()
      if (history.length) {
        hIdx = Math.max(0, hIdx - 1)
        input.value = history[hIdx] || ''
      }
    } else if (e.key === 'ArrowDown') {
      e.preventDefault()
      hIdx = Math.min(history.length, hIdx + 1)
      input.value = history[hIdx] || ''
    } else if (e.key === 'Tab') {
      e.preventDefault()
      const r = completeToken(input.value, opts.manifest.episodes.map((e) => e.id))
      input.value = r.completed
      hintEl.textContent = r.candidates.length > 1 ? `候选：${r.candidates.join('  ')}` : ''
    } else if (e.key === 'l' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      logEl.innerHTML = ''
    } else if (e.key === 'Escape') {
      input.value = ''
      hintEl.textContent = ''
    }
  }
  input.addEventListener('keydown', onKeydown)

  const chipBtns = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-term-cmd]'))
  const chipHandlers = chipBtns.map((btn) => {
    const fn = () => {
      const cmd = btn.dataset.termCmd || ''
      void runLine(cmd)
      input.focus()
    }
    btn.addEventListener('click', fn)
    return () => btn.removeEventListener('click', fn)
  })

  const clearBtn = $('emb-term-clear')
  const onClear = () => {
    logEl.innerHTML = ''
    printBanner()
  }
  clearBtn.addEventListener('click', onClear)

  const onLogClick = () => input.focus({ preventScroll: true })
  logEl.addEventListener('click', onLogClick)

  printBanner()
  if (disposed) return () => {}

  return () => {
    disposed = true
    unsubConn()
    form.removeEventListener('submit', onSubmit)
    input.removeEventListener('keydown', onKeydown)
    clearBtn.removeEventListener('click', onClear)
    logEl.removeEventListener('click', onLogClick)
    chipHandlers.forEach((u) => u())
  }
}
