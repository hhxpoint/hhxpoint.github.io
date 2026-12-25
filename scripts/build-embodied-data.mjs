import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
import { createRequire } from 'node:module'

const root = process.cwd()
const corpusDir = process.env.EMBODIED_CORPUS_DIR || 'D:/TEMP/embodied-corpus'
const thesisDir = process.env.TURBOVLA_THESIS_DIR || 'D:/00-Workspace/Academic/毕设-TurboVLA'

if (!fs.existsSync(path.join(corpusDir, 'manifest.json'))) {
  console.error(`Corpus manifest not found in ${corpusDir}. Pull /workspace/turbovla-demo/corpus first or set EMBODIED_CORPUS_DIR.`)
  process.exit(1)
}

const outDir = path.join(root, 'public/embodied')
const framesOut = path.join(outDir, 'frames')
const epsOut = path.join(outDir, 'episodes')
fs.rmSync(outDir, { recursive: true, force: true })
fs.mkdirSync(framesOut, { recursive: true })
fs.mkdirSync(epsOut, { recursive: true })

const mediaOut = path.join(root, 'public/media/embodied')
fs.mkdirSync(mediaOut, { recursive: true })

// ---------------------------------------------------------------- frames dedup + webp
const frameHashMap = new Map() // sha16 -> filename
const pendingWebp = new Map() // filename -> source path

function registerFrame(epDir, rel) {
  if (!rel) return null
  const abs = path.join(epDir, rel)
  const buf = fs.readFileSync(abs)
  const h = crypto.createHash('sha256').update(buf).digest('hex').slice(0, 12)
  const name = `${h}.webp`
  if (!frameHashMap.has(h)) {
    frameHashMap.set(h, name)
    pendingWebp.set(name, abs)
  }
  return name
}

const focusSpecFor = (taskId, suite, instruction) => {
  if (suite === 'libero_object' && taskId === 0) {
    return [
      { key: 'alphabet_soup_1_pos', label: '字母汤罐', short: '汤罐', role: 'target' },
      { key: 'basket_1_pos', label: '收纳篮', short: '篮', role: 'goal' }
    ]
  }
  if (suite === 'libero_object' && taskId === 4) {
    return [
      { key: 'ketchup_1_pos', label: '番茄酱瓶', short: '番茄酱', role: 'target' },
      { key: 'basket_1_pos', label: '收纳篮', short: '篮', role: 'goal' }
    ]
  }
  if (suite === 'libero_10' && taskId === 8) {
    return [
      { key: 'moka_pot_1_pos', label: '摩卡壶 1', short: '壶1', role: 'target' },
      { key: 'moka_pot_2_pos', label: '摩卡壶 2', short: '壶2', role: 'target' }
    ]
  }
  void instruction
  return []
}

const manifestRaw = JSON.parse(fs.readFileSync(path.join(corpusDir, 'manifest.json'), 'utf8'))
const manifestCards = []
const allRolloutStacks = []
let totalSteps = 0
let totalShadowChecks = 0

for (const card of manifestRaw.episodes) {
  const ep = JSON.parse(fs.readFileSync(path.join(corpusDir, card.id, 'episode.json'), 'utf8'))
  const epDir = path.join(corpusDir, card.id)
  const focus = focusSpecFor(card.meta ? card.meta.task_id : ep.meta.task_id, ep.meta.suite, ep.meta.instruction).filter(
    (f) => ep.meta.obj_keys.includes(f.key)
  )
  const steps = ep.steps.map((s) => ({
    s: s.step,
    e: s.eef,
    q: s.quat,
    g: s.grip,
    j: s.joints,
    a: s.action,
    em: s.env_ms,
    o: focus.map((f) => s.objs[f.key] || null),
    f: s.agent ? [registerFrame(epDir, s.agent), registerFrame(epDir, s.wrist)] : null
  }))
  const chunks = ep.chunks.map((c) => ({
    c: c.chunk,
    m: c.mode === 'base' ? 'b' : 'o',
    st: c.step,
    tot: c.total_ms,
    gpu: c.gpu_ms,
    pre: c.pre_ms,
    post: c.post_ms,
    sh: c.shadow_diff ?? null,
    act: c.actions
  }))
  for (const c of ep.chunks) {
    allRolloutStacks.push({ ep: card.id, c: c.chunk, m: c.mode === 'base' ? 'b' : 'o', pre: c.pre_ms, gpu: c.gpu_ms, post: c.post_ms, tot: c.total_ms })
  }
  totalShadowChecks += ep.chunks.filter((c) => c.shadow_diff !== null && c.shadow_diff !== undefined).length
  totalSteps += ep.step

  const epJson = {
    id: card.id,
    label: card.label,
    note: card.note,
    success: ep.success,
    step: ep.step,
    chunkCount: ep.chunk_count,
    meta: {
      suite: ep.meta.suite,
      task_id: ep.meta.task_id,
      episode_idx: ep.meta.episode_idx,
      instruction: ep.meta.instruction,
      seed: ep.meta.seed,
      max_steps: ep.meta.max_steps,
      control_freq_hz: ep.meta.control_freq_hz,
      schedule: ep.meta.schedule,
      base_chunks: ep.meta.base_chunks,
      frame_stride: ep.meta.frame_stride,
      checkpoint: ep.meta.checkpoint
    },
    focusObjects: focus.map((f) => ({ ...f, initial: ep.meta.initial_objs[f.key] || null })),
    initialObjs: ep.meta.initial_objs,
    equivalence: {
      max_abs_diff: ep.equivalence.max_abs_diff,
      per_chunk_max_diff: ep.equivalence.per_chunk_max_diff
    },
    graph_ready: ep.graph_ready,
    mode_events: ep.mode_events,
    summaries: ep.summaries,
    chunks,
    steps
  }
  fs.writeFileSync(path.join(epsOut, `${card.id}.json`), JSON.stringify(epJson))

  const s = ep.summaries
  manifestCards.push({
    id: card.id,
    label: card.label,
    note: card.note,
    success: ep.success,
    step: ep.step,
    chunkCount: ep.chunk_count,
    suite: ep.meta.suite,
    taskId: ep.meta.task_id,
    episodeIdx: ep.meta.episode_idx,
    instruction: ep.meta.instruction,
    schedule: ep.meta.schedule,
    baseChunks: ep.meta.base_chunks,
    frameStride: ep.meta.frame_stride,
    controlFreqHz: ep.meta.control_freq_hz,
    maxSteps: ep.meta.max_steps,
    baseMedian: s.base?.median ?? null,
    optMedian: s.optimized?.median ?? null,
    baseGpu: s.base_gpu?.median ?? null,
    optGpu: s.optimized_gpu?.median ?? null,
    envMsMedian: s.env_step_ms?.median ?? null,
    envSimSeconds: s.env_sim_seconds,
    policyComputeMsSum: s.policy_compute_ms_sum,
    nShadowChecks: ep.chunks.filter((c) => c.shadow_diff !== null && c.shadow_diff !== undefined).length,
    shadowMaxDiff: ep.equivalence.per_chunk_max_diff,
    eq0: ep.equivalence.max_abs_diff,
    lastEef: ep.steps[ep.steps.length - 1].eef,
    jsonUrl: `/embodied/episodes/${card.id}.json`
  })
}

// Convert unique frames with bounded concurrency
const pendingEntries = [...pendingWebp.entries()]
let cursor = 0
const workers = Array.from({ length: 12 }, async () => {
  while (cursor < pendingEntries.length) {
    const [name, src] = pendingEntries[cursor++]
    await sharp(src).webp({ quality: 76, effort: 4 }).toFile(path.join(framesOut, name))
  }
})
await Promise.all(workers)
const framesBytes = pendingEntries.reduce((acc, [name]) => acc + fs.statSync(path.join(framesOut, name)).size, 0)

const publicManifest = {
  schema: 'embodied-corpus/v1',
  defaultEpisode: 'obj-t0-mixed',
  recordedAtUtc: manifestRaw.recorded_at_utc,
  hardware: 'NVIDIA RTX PRO 6000 Blackwell 96GB (GPU2) · PyTorch 2.7.1+cu128 · bf16',
  checkpoint: 'official turbovla_libero.pth (40k, 0.2B, bf16)',
  totals: {
    episodes: manifestCards.length,
    successes: manifestCards.filter((c) => c.success).length,
    steps: totalSteps,
    shadowChecks: totalShadowChecks,
    shadowMaxDiff: Math.max(...manifestCards.map((c) => c.shadowMaxDiff || 0)),
    uniqueFrames: frameHashMap.size
  },
  crossChecks: manifestRaw.cross_checks,
  episodes: manifestCards
}
fs.writeFileSync(path.join(outDir, 'manifest.json'), JSON.stringify(publicManifest, null, 2))

// ---------------------------------------------------------------- latency synthetic raw distributions
const latDir = path.join(thesisDir, 'results/latency')
const optAb = JSON.parse(fs.readFileSync(path.join(latDir, 'optimization_ab_summary.json'), 'utf8'))
const offSum = JSON.parse(fs.readFileSync(path.join(latDir, 'official_baseline_summary.json'), 'utf8'))
const offBlocks = offSum.results.find((r) => r.mode === 'bidirectional').blocks

const quantile = (sorted, q) => {
  if (!sorted.length) return 0
  const pos = (sorted.length - 1) * q
  const lo = Math.floor(pos)
  const hi = Math.ceil(pos)
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo)
}
const summarizeSamples = (msArr) => {
  const s = [...msArr].sort((a, b) => a - b)
  const mean = s.reduce((a, b) => a + b, 0) / s.length
  const std = Math.sqrt(s.reduce((a, b) => a + (b - mean) ** 2, 0) / s.length)
  return {
    n: s.length,
    mean: +mean.toFixed(3),
    std: +std.toFixed(3),
    median: +quantile(s, 0.5).toFixed(3),
    p90: +quantile(s, 0.9).toFixed(3),
    p95: +quantile(s, 0.95).toFixed(3),
    min: +s[0].toFixed(3),
    max: +s[s.length - 1].toFixed(3)
  }
}

const seriesDefs = [
  { key: 'official', label: '官方基线脚本', short: '官方基线', tone: 'off', blocks: offBlocks },
  { key: 'eager', label: 'A · Eager（同脚本复测）', short: 'A · Eager', tone: 'a', blocks: optAb.eager.blocks },
  { key: 'text_cache', label: 'B · + 文本嵌入缓存', short: 'B · 文本缓存', tone: 'b', blocks: optAb.text_cache.blocks },
  { key: 'cuda_graph', label: 'C · + CUDA Graph', short: 'C · Graph', tone: 'c', blocks: optAb.cuda_graph.blocks }
]
const syntheticSeries = seriesDefs.map((d) => {
  const samples = []
  for (const b of d.blocks) {
    b.raw_ms.forEach((ms, idx) => samples.push({ b: b.block, i: idx + 1, ms: +ms.toFixed(3) }))
  }
  const summary = summarizeSamples(samples.map((s) => s.ms))
  summary.medianOfBlockMedians = d.key === 'official'
    ? +(d.blocks.reduce((a, b) => a + b.median_ms, 0) / 2).toFixed(3)
    : optAb[d.key].median_of_block_medians_ms
  return {
    key: d.key,
    label: d.label,
    short: d.short,
    tone: d.tone,
    blockMedians: d.blocks.map((b) => +b.median_ms.toFixed(3)),
    equivalence: d.key === 'text_cache' ? optAb.text_cache.equivalence_max_abs_diff : d.key === 'cuda_graph' ? 0 : null,
    summary,
    samples
  }
})

const latencyJson = {
  protocol: optAb.protocol,
  officialScope: optAb.protocol?.scope || 'GPU-ready bf16 inputs -> GPU action chunk',
  referencePaper: { base4090_ms: 31.2, opt4090_ms: 7.42, note: '论文报告 RTX 4090 参考值，仅作对照，不混入本平台实测' },
  synthetic: syntheticSeries,
  rolloutStacks: allRolloutStacks
}
fs.writeFileSync(path.join(outDir, 'latency.json'), JSON.stringify(latencyJson))

// ---------------------------------------------------------------- benchmark 40 tasks
const suitesDef = [
  { key: 'libero_object', cn: '物体操作', offFile: 'official_object.json', ftFile: 'ft20k_object.json' },
  { key: 'libero_spatial', cn: '空间关系', offFile: 'official_spatial.json', ftFile: 'ft20k_spatial.json' },
  { key: 'libero_goal', cn: '目标任务', offFile: 'official_goal.json', ftFile: 'ft20k_goal.json' },
  { key: 'libero_10', cn: '长程十任务', offFile: 'official_libero10.json', ftFile: 'ft20k_libero10.json' }
]
const benchSuites = suitesDef.map((sd) => {
  const off = JSON.parse(fs.readFileSync(path.join(thesisDir, 'results', sd.offFile), 'utf8'))
  const ft = JSON.parse(fs.readFileSync(path.join(thesisDir, 'results', sd.ftFile), 'utf8'))
  const tasks = sd.label ? [] : off.tasks.map((t, i) => ({
    id: t.task_id,
    desc: t.task_description,
    offSucc: t.successes,
    ftSucc: ft.tasks[i].successes,
    n: t.episodes || 50
  }))
  const nTotal = tasks.reduce((a, t) => a + t.n, 0)
  const offSucc = tasks.reduce((a, t) => a + t.offSucc, 0)
  const ftSucc = tasks.reduce((a, t) => a + t.ftSucc, 0)
  return {
    key: sd.key,
    cn: sd.cn,
    trials: nTotal,
    offSucc,
    ftSucc,
    offMean: +((offSucc / nTotal) * 100).toFixed(2),
    ftMean: +((ftSucc / nTotal) * 100).toFixed(2),
    tasks
  }
})
const overall = {
  offMean: +(benchSuites.reduce((a, s) => a + s.offSucc, 0) / benchSuites.reduce((a, s) => a + s.trials, 0) * 100).toFixed(2),
  ftMean: +(benchSuites.reduce((a, s) => a + s.ftSucc, 0) / benchSuites.reduce((a, s) => a + s.trials, 0) * 100).toFixed(2),
  paperReported: 97.6,
  trialsPerCkpt: benchSuites.reduce((a, s) => a + s.trials, 0)
}
fs.writeFileSync(path.join(outDir, 'benchmark.json'), JSON.stringify({ protocol: 'LIBERO 四套件 × 10 任务 × 50 trials，seed=7，bf16，12 步开环动作块', overall, suites: benchSuites }))

// ---------------------------------------------------------------- videos (upright-rotated samples + HUD film)
const require = createRequire(import.meta.url)
let ffmpegExe = process.env.FFMPEG_EXE || ''
if (!ffmpegExe) {
  try {
    const { execSync } = await import('node:child_process')
    ffmpegExe = execSync('python -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"', {
      encoding: 'utf8',
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
    }).trim()
  } catch {
    throw new Error('Set FFMPEG_EXE for video transcoding')
  }
}
void require
fs.copyFileSync(path.join(thesisDir, 'demo/demo_hud.mp4'), path.join(mediaOut, 'demo-hud.mp4'))
fs.copyFileSync(path.join(thesisDir, 'demo/demo_hud_poster.jpg'), path.join(mediaOut, 'demo-hud-poster.jpg'))

const rotateJobs = [
  ['task00_ep000_success.mp4', 'sample-t00-success.mp4'],
  ['task05_ep000_success.mp4', 'sample-t05-success.mp4'],
  ['task03_ep023_failure.mp4', 'sample-t03-failure.mp4']
]
for (const [src, dst] of rotateJobs) {
  execFileSync(ffmpegExe, [
    '-y', '-i', path.join(thesisDir, 'demo', src),
    '-vf', 'transpose=1,transpose=1',
    '-c:v', 'libx264', '-preset', 'medium', '-crf', '22', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
    path.join(mediaOut, dst)
  ], { stdio: 'ignore' })
}

for (const [src, dst] of [['demo-live-ui.png', 'live-ui.webp'], ['demo-live-running.png', 'live-running.webp']]) {
  await sharp(path.join(thesisDir, 'assets', src)).webp({ quality: 84 }).toFile(path.join(mediaOut, dst))
}

console.log(JSON.stringify({
  uniqueFrames: frameHashMap.size,
  framesMB: +(framesBytes / 1024 / 1024).toFixed(2),
  episodesMB: +(fs.readdirSync(epsOut).reduce((a, f) => a + fs.statSync(path.join(epsOut, f)).size, 0) / 1024 / 1024).toFixed(2),
  totals: publicManifest.totals,
  overall
}, null, 2))
