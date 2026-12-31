import { build } from 'esbuild'
import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'

const GROUP_IDS = [
  'linear',
  'stack-heap-hash',
  'sort-string',
  'tree',
  'graph-base',
  'graph-opt',
  'backtrack',
  'dp',
  'greedy-math'
]

const args = new Set(process.argv.slice(2).filter((a) => a.startsWith('--')))
const positional = process.argv.slice(2).filter((a) => !a.startsWith('--'))
const filter = positional[0] && GROUP_IDS.includes(positional[0]) ? positional[0] : null
const pyBin = process.env.PYTHON_BIN || (process.platform === 'win32' ? 'python' : 'python3')
if (process.platform === 'win32') {
  const ucrt = 'C:\\msys64\\ucrt64\\bin'
  process.env.PATH = `${ucrt};${process.env.PATH || ''}`
  process.env.COMPILER_PATH = process.env.COMPILER_PATH || 'C:/msys64/ucrt64/bin'
}
const normOut = (s) => String(s).replace(/\r\n/g, '\n').trim()
const skipCpp = args.has('--skip-cpp')
const syntaxOnly = args.has('--syntax-only')
const concurrency = Number(process.env.ALGO_VERIFY_CONCURRENCY || 4)

const root = path.resolve(import.meta.dirname, '../..')
const workDir = await mkdtemp(path.join(tmpdir(), 'algo-verify-'))
const entryFile = path.join(root, 'src/lib/algo', `.verify-entry-${process.pid}.ts`)
const bundleFile = path.join(workDir, 'bundle.mjs')

function runProcess(command, cmdArgs, options = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, cmdArgs, {
      cwd: options.cwd || workDir,
      windowsHide: true,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
    })
    let stdout = ''
    let stderr = ''
    let settled = false
    const timer = setTimeout(() => {
      if (!settled) child.kill('SIGKILL')
    }, options.timeout || 10000)
    child.stdout?.on('data', (chunk) => { stdout += chunk.toString('utf8') })
    child.stderr?.on('data', (chunk) => { stderr += chunk.toString('utf8') })
    child.on('error', (err) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({ code: -1, stdout, stderr: stderr + String(err.message || err) })
    })
    child.on('close', (code) => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve({ code, stdout, stderr })
    })
    if (child.stdin) {
      child.stdin.on('error', () => {})
      child.stdin.end(options.input ?? '')
    }
  })
}

async function mapLimit(items, limit, fn) {
  const out = new Array(items.length)
  let cursor = 0
  async function worker() {
    while (cursor < items.length) {
      const index = cursor++
      out[index] = await fn(items[index], index)
    }
  }
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
  return out
}

const failures = []
const stats = { algorithms: 0, presets: 0, cppPrograms: 0, pyPrograms: 0, steps: 0 }

try {
  const selected = filter ? [filter] : GROUP_IDS
  const imports = selected.map((g, i) => `import { algorithms as g${i} } from './groups/${g}.ts'`).join('\n')
  const entry = `${imports}
export default [${selected.map((_, i) => `...g${i}`).join(',')}];
export { parseSource } from './builder.ts';
export { CATALOG_BY_ID } from './catalog.ts';
`
  await writeFile(entryFile, entry, 'utf8')
  await build({
    entryPoints: [entryFile],
    bundle: true,
    platform: 'node',
    format: 'esm',
    target: 'node22',
    outfile: bundleFile,
    logLevel: 'warning'
  })

  const bundle = await import(pathToFileURL(bundleFile).href)
  const { default: modules, parseSource, CATALOG_BY_ID } = bundle
  console.log(`[algo-verify] loaded ${modules.length} algorithm modules from ${selected.join(', ')}`)

  const moduleIds = new Set(modules.map((m) => m.id))
  for (const [id, entry] of Object.entries(CATALOG_BY_ID)) {
    const entryErrs = []
    for (const pre of entry.prereq || []) {
      if (!CATALOG_BY_ID[pre]) entryErrs.push(`prereq "${pre}" not found in catalog`)
      if (pre === id) entryErrs.push('self prereq')
    }
    if (!filter && !moduleIds.has(id)) entryErrs.push('catalog entry has no algorithm module')
    if (entryErrs.length) failures.push({ id: `catalog:${id}`, errs: entryErrs })
  }

  for (const mod of modules) {
    const errs = []
    const base = CATALOG_BY_ID[mod.id]
    if (!base) errs.push('missing catalog entry')
    else if (mod.group !== base.group) errs.push(`group mismatch ${mod.group} != ${base.group}`)
    if (!mod.idea || !mod.pattern || !mod.invariant || !Array.isArray(mod.pitfalls) || mod.pitfalls.length < 2) {
      errs.push('missing pedagogy fields (idea/pattern/invariant/pitfalls>=2)')
    }
    if (!Array.isArray(mod.problems) || mod.problems.length < 2) errs.push('need >=2 practice problems')
    if (!mod.inputHint || typeof mod.inputHint !== 'string') errs.push('missing inputHint describing stdin format')
    if (!Array.isArray(mod.presets) || mod.presets.length < 2) errs.push('need >=2 presets')

    let cppParsed
    let pyParsed
    try { cppParsed = parseSource(mod.code.cpp) } catch (e) { errs.push(`cpp parse: ${e.message}`) }
    try { pyParsed = parseSource(mod.code.py) } catch (e) { errs.push(`py parse: ${e.message}`) }
    if (cppParsed?.code.includes('@@')) errs.push('unparsed @@ marker left in cpp code')
    if (pyParsed?.code.includes('@@')) errs.push('unparsed @@ marker left in py code')
    if (cppParsed && pyParsed && (!cppParsed.code.includes('main') || !pyParsed.code)) {
      errs.push('cpp code must include runnable main')
    }

    const checkedRuns = []
    const seenLabels = new Set()
    for (const preset of mod.presets || []) {
      if (seenLabels.has(preset.label)) errs.push(`duplicate preset label ${preset.label}`)
      seenLabels.add(preset.label)
      try {
        const result = mod.run(preset.stdin)
        const steps = result?.steps || []
        if (normOut(result.stdout) !== normOut(preset.expected)) {
          errs.push(`trace stdout mismatch [${preset.label}]: got "${result.stdout}" expected "${preset.expected}"`)
        }
        if (steps.length < 3 || steps.length > 3000) errs.push(`bad step count ${steps.length} [${preset.label}]`)
        steps.forEach((step, index) => {
          const tags = Array.isArray(step.at) ? step.at : [step.at]
          if (!tags.length || !step.note || !Array.isArray(step.views) || step.views.length < 1 || step.views.length > 3) {
            errs.push(`malformed step #${index} [${preset.label}]`)
            return
          }
          for (const tag of tags) {
            if (!cppParsed?.tags[tag]) errs.push(`step #${index} tag "${tag}" missing in cpp [${preset.label}]`)
            if (!pyParsed?.tags[tag]) errs.push(`step #${index} tag "${tag}" missing in py [${preset.label}]`)
          }
          const serialized = JSON.stringify(step)
          if (serialized.includes('NaN') || serialized.includes('undefined')) {
            errs.push(`step #${index} serializes NaN/undefined [${preset.label}]`)
          }
        })
        const lastWithResult = [...steps].reverse().find((s) => s.result !== undefined)
        if (!lastWithResult || normOut(lastWithResult.result) !== normOut(preset.expected)) {
          errs.push(`final step result mismatch [${preset.label}]`)
        }
        checkedRuns.push({ preset, steps })
      } catch (e) {
        errs.push(`run threw [${preset.label}]: ${e.stack || e.message}`)
      }
    }

    if (mod.presets?.[0]) {
      try {
        const first = JSON.stringify(mod.run(mod.presets[0].stdin))
        const second = JSON.stringify(mod.run(mod.presets[0].stdin))
        if (first !== second) errs.push('non-deterministic run() output')
      } catch (e) {
        errs.push(`determinism check threw: ${e.message}`)
      }
    }

    stats.algorithms++
    stats.presets += mod.presets?.length || 0
    if (errs.length) {
      failures.push({ id: mod.id, errs: [...new Set(errs)].slice(0, 12) })
    } else {
      console.log(`  ✓ ${mod.id} (${mod.presets.length} presets, trace logic OK)`)
    }

    mod.__checkedRuns = checkedRuns
    mod.__cppCode = cppParsed?.code || ''
    mod.__pyCode = pyParsed?.code || ''
  }

  if (!skipCpp) {
    const cppQueue = modules.filter((m) => !failures.some((f) => f.id === m.id))
    await mapLimit(cppQueue, concurrency, async (mod) => {
      const dir = path.join(workDir, mod.id)
      await (await import('node:fs/promises')).mkdir(dir, { recursive: true })
      const srcPath = path.join(dir, 'main.cpp')
      await writeFile(srcPath, mod.__cppCode, 'utf8')
      const exePath = path.join(dir, process.platform === 'win32' ? 'main.exe' : 'main')
      const compileArgs = syntaxOnly
        ? ['-std=c++17', '-fsyntax-only', srcPath]
        : ['-std=c++17', '-O2', srcPath, '-o', exePath]
      const comp = await runProcess('g++', compileArgs, { timeout: 30000 })
      stats.cppPrograms++
      if (comp.code !== 0) {
        failures.push({ id: `${mod.id} (C++)`, errs: [`compile failed: ${comp.stderr.slice(0, 1200)}`] })
        return
      }
      if (syntaxOnly) return
      for (const preset of mod.presets) {
        const r = await runProcess(exePath, [], { input: preset.stdin, timeout: 5000 })
        if (r.code !== 0 || normOut(r.stdout) !== normOut(preset.expected)) {
          failures.push({
            id: `${mod.id} (C++)`,
            errs: [`preset "${preset.label}" exit=${r.code} got="${r.stdout.trim()}" expected="${String(preset.expected).trim()}" stderr=${r.stderr.slice(0, 400)}`]
          })
          break
        }
      }
    })
    console.log(`[algo-verify] C++ compiled ${stats.cppPrograms} programs (${syntaxOnly ? 'syntax only' : 'executed all presets'})`)
  }

  const pyQueue = modules.filter((m) => m.__pyCode && !failures.some((f) => f.id === m.id))
  await mapLimit(pyQueue, concurrency, async (mod) => {
    const dir = path.join(workDir, `${mod.id}-py`)
    await (await import('node:fs/promises')).mkdir(dir, { recursive: true })
    const pyPath = path.join(dir, 'main.py')
    await writeFile(pyPath, mod.__pyCode, 'utf8')
    for (const preset of mod.presets) {
      const r = await runProcess(pyBin, ['-X', 'utf8', pyPath], { input: preset.stdin, timeout: 5000 })
      stats.pyPrograms++
      if (r.code !== 0 || normOut(r.stdout) !== normOut(preset.expected)) {
        failures.push({
          id: `${mod.id} (Python)`,
          errs: [`preset "${preset.label}" exit=${r.code} got="${r.stdout.trim()}" expected="${String(preset.expected).trim()}" stderr=${r.stderr.slice(0, 500)}`]
        })
        return
      }
    }
    for (const run of mod.__checkedRuns || []) stats.steps += run.steps.length
  })
  console.log(`[algo-verify] Python executed ${pyQueue.length} programs across all presets`)
} finally {
  await rm(entryFile, { force: true })
}

if (failures.length) {
  console.error('\n[algo-verify] FAILURES:')
  for (const f of failures) {
    console.error(`\n✗ ${f.id}`)
    for (const err of f.errs) console.error(`  - ${err}`)
  }
  console.error(`\n${failures.length} failure entries. Partial stats: ${JSON.stringify(stats)}`)
  process.exitCode = 1
} else {
  console.log(`\n[algo-verify] ALL PASSED: ${JSON.stringify(stats)}`)
}

await rm(workDir, { recursive: true, force: true })
