import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
import { fileURLToPath } from 'node:url'
import { MetaArrays } from '../src/scripts/lib/hybrid-core.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const root = path.resolve(__dirname, '..')
const srcDir = path.join(root, 'src/data/library')
const sourceMeta = JSON.parse(fs.readFileSync(path.join(srcDir, 'source.json'), 'utf8'))
const REPO = sourceMeta.repo || 'hhxpoint/ai-paper-library'

function argValue(flag) {
  const i = process.argv.indexOf(flag)
  return i >= 0 ? process.argv[i + 1] : undefined
}

const sha = argValue('--sha') || sourceMeta.commit || ''
if (!/^[0-9a-f]{40}$/.test(sha)) {
  throw new Error(`Invalid pinned library commit in source.json: ${sha}`)
}

const idxOut = path.join(root, 'public/library-index')
const shardOut = path.join(root, 'public/library-shards')
const localArg = argValue('--local')
const sibling = path.resolve(root, '../ai-paper-library')
const localDataRoot = localArg
  ? path.resolve(localArg, 'data')
  : fs.existsSync(path.join(sibling, 'data/index/manifest.json'))
    ? path.join(sibling, 'data')
    : ''

const bases = [
  `https://raw.githubusercontent.com/${REPO}/${sha}/data`,
  `https://cdn.jsdelivr.net/gh/${REPO}@${sha}/data`,
  `https://fastly.jsdelivr.net/gh/${REPO}@${sha}/data`,
]


async function fetchRemoteBytes(rel) {
  let lastErr = null
  for (const base of bases) {
    const url = `${base}/${rel}`
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(90000) })
      if (!res.ok) { lastErr = new Error(`HTTP ${res.status} ${url}`); continue }
      const buf = Buffer.from(await res.arrayBuffer())
      if (buf.byteLength === 0) { lastErr = new Error(`empty ${url}`); continue }
      return buf
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr || new Error(`failed to download ${rel}`)
}

async function main() {
  const idxMan = localDataRoot
    ? JSON.parse(fs.readFileSync(path.join(localDataRoot, 'index/manifest.json'), 'utf8'))
    : JSON.parse((await fetchRemoteBytes('index/manifest.json')).toString('utf8'))
  const indexFiles = new Set(['manifest.json', 'blogs.json'])
  const f = idxMan.files || {}
  for (const k of ['meta', 'tags', 'coarse']) if (f[k]?.file) indexFiles.add(f[k].file)
  for (const group of ['lex', 'vec', 'cvec']) {
    for (const item of f[group] || []) if (item?.file) indexFiles.add(item.file)
  }
  if (f.concepts?.file) indexFiles.add(f.concepts.file)
  for (let i = 0; i < (idxMan.shards || []).length; i++) indexFiles.add(`ctx/${i}.json`)

  const cmTasks = new Map()
  for (let si = 0; si < (idxMan.shards || []).length; si++) {
    const sh = idxMan.shards[si]
    if (!sh || !sh.v || sh.v === 'blogs') continue
    cmTasks.set(`library-index/cm/${si}.json.gz`, { si, sh, dataRel: `shards/${sh.v}/${sh.y}.json` })
  }

  const expected = {}
  for (const rel of indexFiles) expected[`library-index/${rel}`] = true
  for (const k of cmTasks.keys()) expected[k] = true
  expected['library-index/blogs.json'] = true
  expected['library-index/cards.dat'] = true
  expected['library-index/card-offsets.bin.gz'] = true

  const markerPath = path.join(root, 'public/library-index/.files.json')
  if (fs.existsSync(markerPath)) {
    try {
      const marker = JSON.parse(fs.readFileSync(markerPath, 'utf8'))
      const entries = Object.entries(marker.sizes || {})
      const ok = marker.sha === sha && entries.length === Object.keys(expected).length &&
        entries.every(([p, sz]) => {
          const fp = path.join(root, 'public', p)
          return fs.existsSync(fp) && fs.statSync(fp).size === sz
        })
      if (ok) {
        console.log(`[prepare-library-index] up to date sha=${sha.slice(0, 8)} files=${entries.length}`)
        return
      }
    } catch { /* rebuild below */ }
  }

  for (const d of [idxOut, shardOut]) fs.rmSync(d, { recursive: true, force: true })
  fs.mkdirSync(idxOut, { recursive: true })
  fs.mkdirSync(shardOut, { recursive: true })

  const tasks = Object.keys(expected)
  const sizes = {}
  const bufCache = new Map()
  const readData = (dataRel) => {
    if (!bufCache.has(dataRel)) {
      bufCache.set(dataRel, (async () => {
        if (localDataRoot && fs.existsSync(path.join(localDataRoot, dataRel))) {
          return fs.readFileSync(path.join(localDataRoot, dataRel))
        }
        return fetchRemoteBytes(dataRel)
      })())
    }
    return bufCache.get(dataRel)
  }

  let cardsBundlePromise = null
  const buildCardsBundle = () => {
    if (cardsBundlePromise) return cardsBundlePromise
    cardsBundlePromise = (async () => {
      const clean = (s) => String(s == null ? '' : s).replace(/[\x00-\x1f]+/g, ' ').trim()
      const metaU8 = zlib.gunzipSync(await readData(`index/${f.meta.file}`))
      const meta = new MetaArrays(metaU8.buffer.slice(metaU8.byteOffset, metaU8.byteOffset + metaU8.byteLength))
      const N = meta.N
      const rowToD = []
      for (let d = 0; d < N; d++) {
        const si = meta.sidx[d]
        if (!rowToD[si]) rowToD[si] = new Map()
        rowToD[si].set(meta.row[d], d)
      }
      const lines = new Array(N).fill('')
      for (const [key, info] of cmTasks) {
        const { si: shardIdx, sh, dataRel } = info
        const [shardBuf, ctxBuf] = await Promise.all([
          readData(dataRel),
          readData(`index/ctx/${shardIdx}.json`).catch(() => null),
        ])
        const papers = JSON.parse(shardBuf.toString('utf8')).papers || []
        const ctxArr = ctxBuf ? JSON.parse(ctxBuf.toString('utf8')) : null
        const r2d = rowToD[shardIdx]
        for (let r = 0; r < papers.length; r++) {
          const d = r2d ? r2d.get(r) : undefined
          if (d === undefined) continue
          const p = papers[r]
          const ctx = ctxArr && ctxArr[r] ? ctxArr[r] : null
          lines[d] = [
            clean(p.t || (ctx && ctx[0])),
            clean(p.a),
            clean(p.p),
            (Array.isArray(p.aw) ? p.aw : []).map(clean).filter(Boolean).join(String.fromCharCode(1)),
            clean(p.pdf),
            clean(p.url),
            clean(p.ax || (ctx && ctx[4])),
            clean(p.tr),
            '',
            clean((ctx && ctx[2]) || ''),
            clean(p.i || (ctx && ctx[3])),
          ].join('\t')
        }
      }
      const blogSi = (idxMan.shards || []).findIndex((s) => s && s.v === 'blogs')
      const r2b = blogSi >= 0 ? rowToD[blogSi] : null
      if (r2b) {
        const bo = JSON.parse((await readData('blogs.json')).toString('utf8'))
        const blogsArr = (bo && bo.blogs) || []
        for (let r = 0; r < blogsArr.length; r++) {
          const d = r2b.get(r)
          if (d === undefined) continue
          const b = blogsArr[r]
          lines[d] = [
            clean(b.t), '', '', '', '', clean(b.url), clean(b.ax), clean(b.src),
            clean(b.lab || b.src), clean(String(b.ab || '').slice(0, 180)), clean(b.i || b.url),
          ].join('\t')
        }
      }
      const offsets = new Uint32Array(N + 1)
      const parts = []
      let pos = 0
      for (let d = 0; d < N; d++) {
        const b = Buffer.from(lines[d], 'utf8')
        offsets[d] = pos
        parts.push(b)
        pos += b.length
      }
      offsets[N] = pos
      return {
        dat: Buffer.concat(parts),
        offGz: zlib.gzipSync(Buffer.from(offsets.buffer), { level: 6 }),
      }
    })()
    return cardsBundlePromise
  }

  let done = 0
  let cursor = 0

  async function worker() {
    while (cursor < tasks.length) {
      const key = tasks[cursor++]
      const outPath = key.startsWith('library-index/')
        ? path.join(idxOut, key.slice('library-index/'.length))
        : path.join(shardOut, key.slice('library-shards/'.length))
      fs.mkdirSync(path.dirname(outPath), { recursive: true })
      let buf = null
      if (key === 'library-index/cards.dat' || key === 'library-index/card-offsets.bin.gz') {
        const cb = await buildCardsBundle()
        buf = key.endsWith('cards.dat') ? cb.dat : cb.offGz
      } else if (cmTasks.has(key)) {
        const { si: shardIdx, sh, dataRel } = cmTasks.get(key)
        const [shardBuf, ctxBuf] = await Promise.all([
          readData(dataRel),
          readData(`index/ctx/${shardIdx}.json`).catch(() => null),
        ])
        const papers = (JSON.parse(shardBuf.toString('utf8')).papers || [])
        const ctxArr = ctxBuf ? JSON.parse(ctxBuf.toString('utf8')) : null
        const rows = papers.map((p, r) => {
          const ctx = ctxArr && ctxArr[r] ? ctxArr[r] : null
          return [
            p.t || (ctx && ctx[0]) || '',
            p.a || '',
            p.p || '',
            Array.isArray(p.aw) ? p.aw : [],
            p.pdf || '',
            p.url || '',
            p.ax || (ctx && ctx[4]) || null,
            typeof p.c === 'number' ? p.c : null,
            Array.isArray(p.f) ? p.f : [],
            sh.y,
            p.tr || '',
            p.i || (ctx && ctx[3]) || '',
            (ctx && ctx[2]) || '',
          ]
        })
        buf = zlib.gzipSync(Buffer.from(JSON.stringify(rows), 'utf8'), { level: 6 })
      } else {
        const dataRel = key === 'library-index/blogs.json'
          ? 'blogs.json'
          : key.startsWith('library-index/')
            ? `index/${key.slice('library-index/'.length)}`
            : `shards/${key.slice('library-shards/'.length)}`
        buf = await readData(dataRel)
      }
      const tmp = `${outPath}.${process.pid}.tmp`
      fs.writeFileSync(tmp, buf)
      fs.renameSync(tmp, outPath)
      sizes[key] = buf.byteLength
      done += 1
      if (done % 40 === 0 || done === tasks.length) {
        console.log(`[prepare-library-index] ${done}/${tasks.length} (${localDataRoot ? 'local-copy' : 'download'})`)
      }
    }
  }

  await Promise.all(Array.from({ length: 8 }, () => worker()))
  fs.writeFileSync(markerPath, JSON.stringify({ sha, sizes }), 'utf8')
  console.log(`[prepare-library-index] ready sha=${sha.slice(0, 8)} files=${tasks.length}`)
}

main().catch((err) => {
  console.error('[prepare-library-index] failed:', err?.message || err)
  process.exit(1)
})
