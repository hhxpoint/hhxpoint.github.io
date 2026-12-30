import { LexIndex, MetaArrays, VecIndex, CoarseIndex, hybridSearch } from './hybrid-core.mjs'

let cfg = null
let bundlePromise = null
let bundle = null
let manifestMeta = null
let manifestMetaPromise = null
let conceptsObj = null
let cvecI8 = null
let scoreBuf = null
let seenArr = null
let latestSearchReq = 0

const shardCache = new Map()
const shardPidMaps = new Map()
const ctxCache = new Map()
const cmCache = new Map()
let vecPromise = null
let cardOffU32 = null
let cardOffPromise = null
let rangeState = 0
let firstLocalSearchDone = false
let blogsPromise = null
let blogsObj = null

function post(msg, transfer) {
  self.postMessage(msg, transfer || [])
}

async function gunzipIfNeeded(buf) {
  const u8 = new Uint8Array(buf)
  if (u8.length >= 2 && u8[0] === 0x1f && u8[1] === 0x8b) {
    const ds = new DecompressionStream('gzip')
    const stream = new Response(buf).body.pipeThrough(ds)
    return await new Response(stream).arrayBuffer()
  }
  return buf
}

async function fetchBuf(rel, bases, timeoutMs = 60000) {
  let lastErr = null
  for (const base of bases) {
    const url = `${String(base).replace(/\/$/, '')}/${rel}`
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs), credentials: 'omit' })
      if (!res.ok) { lastErr = new Error(`HTTP ${res.status} ${url}`); continue }
      return await res.arrayBuffer()
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr || new Error(`fetch failed: ${rel}`)
}

async function fetchJsonMulti(urlsOrBases, rel) {
  let lastErr = null
  for (const u of urlsOrBases) {
    const url = rel ? `${String(u).replace(/\/$/, '')}/${rel}` : u
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(45000), credentials: 'omit' })
      if (!res.ok) { lastErr = new Error(`HTTP ${res.status} ${url}`); continue }
      return await res.json()
    } catch (e) {
      lastErr = e
    }
  }
  throw lastErr || new Error('json fetch failed')
}

function lruSet(map, key, val, maxSize) {
  if (map.has(key)) map.delete(key)
  map.set(key, val)
  while (map.size > maxSize) {
    const k = map.keys().next().value
    map.delete(k)
  }
}

function getManifestMeta() {
  if (manifestMeta) return Promise.resolve(manifestMeta)
  if (!manifestMetaPromise) {
    manifestMetaPromise = fetchBuf('manifest.json', cfg.indexBases, 30000)
      .then((buf) => {
        manifestMeta = JSON.parse(new TextDecoder().decode(buf))
        return manifestMeta
      })
      .catch((e) => {
        manifestMetaPromise = null
        throw e
      })
  }
  return manifestMetaPromise
}

async function getShardJson(si) {
  if (shardCache.has(si)) return shardCache.get(si)
  if (!manifestMeta) await getManifestMeta()
  const sh = manifestMeta.shards[si]
  if (!sh || sh.v === 'blogs') return null
  const p = fetchJsonMulti(cfg.shardBases, `${sh.v}/${sh.y}.json`)
  lruSet(shardCache, si, p, 26)
  try {
    return await p
  } catch (e) {
    shardCache.delete(si)
    shardPidMaps.delete(si)
    throw e
  }
}

function getShardPidMap(si, sobj) {
  if (shardPidMaps.has(si)) return shardPidMaps.get(si)
  const m = new Map()
  for (const p of sobj.papers || []) if (p && p.i) m.set(p.i, p)
  lruSet(shardPidMaps, si, m, 26)
  return m
}

function getCmRow(si, row) {
  if (!cmCache.has(si)) {
    const p = (async () => {
      try {
        const buf = await fetchBuf(`cm/${si}.json.gz`, cfg.indexBases.slice(0, 1), 20000)
        const raw = await gunzipIfNeeded(buf)
        return JSON.parse(new TextDecoder().decode(raw))
      } catch {
        return null
      }
    })()
    lruSet(cmCache, si, p, 14)
  }
  const arrP = cmCache.get(si)
  return arrP.then((arr) => (arr && Array.isArray(arr[row]) ? arr[row] : null))
}

async function getCtx(si) {
  if (ctxCache.has(si)) return ctxCache.get(si)
  const p = (async () => {
    try {
      const buf = await fetchBuf(`ctx/${si}.json`, cfg.indexBases, 30000)
      return JSON.parse(new TextDecoder().decode(buf))
    } catch {
      return null
    }
  })()
  lruSet(ctxCache, si, p, 40)
  return p
}

function ensureBlogs() {
  if (!blogsPromise) {
    blogsPromise = fetchJsonMulti(cfg.blogsUrls)
      .then((obj) => {
        blogsObj = obj
        return obj
      })
      .catch((e) => {
        blogsPromise = null
        throw e
      })
  }
  return blogsPromise
}

function ensureVecLoaded() {
  if (bundle && bundle.vec) return Promise.resolve(true)
  if (vecPromise) return vecPromise
  vecPromise = (async () => {
    const manifest = manifestMeta || (await getManifestMeta())
    const f = manifest.files
    const total = f.vec.length
    let done = 0
    let bytes = 0
    const cursor = { i: 0 }
    const loadOne = async () => {
      while (cursor.i < total) {
        const idx = cursor.i++
        const v = f.vec[idx]
        const raw = await fetchBuf(v.file, cfg.indexBases, 120000)
        const buf = await gunzipIfNeeded(raw)
        bytes += raw.byteLength
        done += 1
        post({ type: 'progress', phase: 'vec-progress', loaded: done, total, bytes })
        if (bundle) bundle._vecRaw[idx] = { start: v.start, count: v.count, buf }
      }
    }
    await Promise.all(Array.from({ length: Math.min(2, total) }, () => loadOne()))
    const rawParts = (bundle && bundle._vecRaw) ? bundle._vecRaw : []
    if (!rawParts.every(Boolean)) throw new Error('vec parts incomplete')
    const vec = new VecIndex(rawParts, manifest.dims)
    if (bundle) {
      bundle.vec = vec
      bundle._vecRaw = null
    }
    post({ type: 'progress', phase: 'vec-ready', count: manifest.count })
    return true
  })().catch(() => {
    vecPromise = null
    return false
  })
  return vecPromise
}

async function ensureBundle() {
  if (bundle) return bundle
  if (bundlePromise) return bundlePromise
  bundlePromise = (async () => {
    const idxBases = cfg.indexBases
    post({ type: 'progress', phase: 'manifest', loaded: 0, total: 1, text: '正在读取离线索引清单…' })
    const manifest = await getManifestMeta()
    const f = manifest.files
    // Stage 1: non-vector core (~5 MB gz) so BM25 / exact filters work immediately.
    const totalParts = 4 + 2
    let doneParts = 0
    let doneBytes = 0
    const bump = (bytes) => {
      doneParts += 1
      doneBytes += bytes || 0
      post({ type: 'progress', phase: 'core', loaded: doneParts, total: totalParts, bytes: doneBytes })
    }
    const fetchRaw = (file, gzBytes) => fetchBuf(file, idxBases).then((b) => { bump(gzBytes || b.byteLength); return b })

    const [lexRaw, metaRaw, tagsRaw, coarseRaw, cvecRaw, conceptsBuf] = await Promise.all([
      Promise.all(f.lex.map((x) => fetchRaw(x.file, x.gzBytes))),
      fetchRaw(f.meta.file, f.meta.gzBytes).then((b) => gunzipIfNeeded(b)),
      fetchRaw(f.tags.file, f.tags.gzBytes).then((b) => gunzipIfNeeded(b)),
      f.coarse ? fetchRaw(f.coarse.file, f.coarse.gzBytes).then((b) => gunzipIfNeeded(b)) : Promise.resolve(null),
      fetchRaw(f.cvec[0].file, f.cvec[0].rawBytes || 0).then((b) => gunzipIfNeeded(b)),
      fetchRaw(f.concepts.file, f.concepts.bytes || 0),
    ])
    const lexResolved = await Promise.all(lexRaw.map((b) => gunzipIfNeeded(b)))
    let lexBuf
    if (lexResolved.length === 1) lexBuf = lexResolved[0]
    else {
      const tot = lexResolved.reduce((s, x) => s + x.byteLength, 0)
      lexBuf = new Uint8Array(tot)
      let o = 0
      for (const u of lexResolved) { lexBuf.set(new Uint8Array(u), o); o += u.byteLength }
      lexBuf = lexBuf.buffer
    }

    conceptsObj = JSON.parse(new TextDecoder().decode(conceptsBuf))
    cvecI8 = new Int8Array(cvecRaw)
    const lex = new LexIndex(lexBuf)
    const meta = new MetaArrays(metaRaw)
    const tags = new Uint8Array(tagsRaw)
    const coarse = coarseRaw ? new CoarseIndex(coarseRaw) : null

    scoreBuf = new Float32Array(meta.N)
    seenArr = new Uint32Array(meta.N)
    bundle = { manifest, lex, meta, tags, coarse, vec: null, _vecRaw: new Array(f.vec.length).fill(null) }
    post({ type: 'progress', phase: 'ready', loaded: totalParts, total: totalParts, count: manifest.count, vecReady: false })
    // Stage 2: background vector parts (18 MB) start after first local search so they never starve it.
    setTimeout(() => { if (!firstLocalSearchDone) ensureVecLoaded() }, 20000)
    return bundle
  })().catch((e) => {
    bundlePromise = null
    post({ type: 'progress', phase: 'error', error: String(e && e.message || e).slice(0, 200) })
    throw e
  })
  return bundlePromise
}

function docLeafIds(d) {
  const { tags, manifest } = bundle
  const out = []
  const base = d * 4
  for (let k = 0; k < 4; k++) {
    const t = tags[base + k]
    if (t !== 255 && manifest.leaves[t]) {
      const id = manifest.leaves[t].id
      if (!out.includes(id)) out.push(id)
    }
  }
  return out
}

function ensureCardOffsets() {
  if (cardOffU32) return Promise.resolve(cardOffU32)
  if (cardOffPromise) return cardOffPromise
  cardOffPromise = (async () => {
    const buf = await fetchBuf('card-offsets.bin.gz', cfg.indexBases.slice(0, 1), 30000)
    const raw = await gunzipIfNeeded(buf)
    cardOffU32 = new Uint32Array(raw)
    return cardOffU32
  })().catch((e) => { cardOffPromise = null; throw e })
  return cardOffPromise
}

async function fetchCardRangeBytes(start, endExclusive) {
  const base = cfg.indexBases[0]
  const url = `${String(base).replace(/\/$/, '')}/cards.dat`
  const res = await fetch(url, {
    headers: { Range: `bytes=${start}-${endExclusive - 1}` },
    signal: AbortSignal.timeout(15000),
    credentials: 'omit',
  })
  if (res.status !== 206) {
    try { res.body?.cancel() } catch {}
    return null
  }
  return await res.arrayBuffer()
}

async function hydrateByRange(d, s, si, row, kind, manifest, meta) {
  if (rangeState === -1) return null
  await ensureCardOffsets()
  const start = cardOffU32[d]
  const end = cardOffU32[d + 1]
  if (!(end > start && end - start < 20000)) { rangeState = -1; return null }
  const buf = await fetchCardRangeBytes(start, end)
  if (!buf) { rangeState = -1; return null }
  rangeState = 1
  const parts = new TextDecoder().decode(buf).split('\t')
  if (parts.length < 11) return null
  const sh = manifest.shards[si] || { v: '', y: 0 }
  const f = bundle ? docLeafIds(d) : []
  const citRaw = meta ? meta.cit[d] : 0xffffffff
  const cit = citRaw !== 0xffffffff ? citRaw : null
  const yr = (meta && meta.year[d]) || sh.y || 0

  if (kind === 0) {
    const vInfo = (cfg.venuesMeta && cfg.venuesMeta[sh.v]) || {}
    const aw = parts[3] ? parts[3].split(String.fromCharCode(1)).filter(Boolean) : []
    return {
      docIdx: d, shardIdx: si, row, kind: 0,
      i: parts[10] || '', t: parts[0], a: parts[1], y: sh.y || yr, year: sh.y || yr, v: sh.v,
      abbr: vInfo.abbr || String(sh.v || '').toUpperCase(), ccf: vInfo.ccf || '',
      p: parts[2], tr: parts[7], aw, pdf: parts[4], url: parts[5],
      ax: parts[6] || null, c: cit, f, s, abSnippet: parts[9] || '', lab: '',
      date: String(sh.y || yr || ''),
    }
  }
  return {
    docIdx: d, shardIdx: si, row, kind: kind === 2 ? 2 : 1,
    i: parts[10] || parts[5] || '', t: parts[0], a: '', y: yr, year: yr, v: '',
    abbr: parts[8] || 'Blog', ccf: '', p: kind === 2 ? '技术报告' : '技术博客', tr: parts[7] || '',
    aw: [], pdf: '', url: parts[5], ax: parts[6] || null, c: null, f, s,
    abSnippet: parts[9] || '', lab: parts[8] || '', date: String(yr || ''),
  }
}

async function hydrateOne(d, s, hint) {
  const useHint = !!(hint && Number.isInteger(hint.si) && Number.isInteger(hint.row) && hint.row >= 0)
  if (!useHint && !bundle) await ensureBundle()
  const manifest = bundle ? bundle.manifest : (manifestMeta || (await getManifestMeta()))
  const meta = bundle ? bundle.meta : null
  const si = useHint ? hint.si : meta.sidx[d]
  const row = useHint ? hint.row : meta.row[d]
  const kind = useHint ? (hint.kind || 0) : meta.kind[d]

  if (rangeState !== -1) {
    try {
      const rc = await hydrateByRange(d, s, si, row, kind, manifest, meta)
      if (rc) return rc
    } catch { /* fall back to cm / shard below */ }
  }
  const sh = manifest.shards[si] || { v: '', y: 0 }
  const rawCit = useHint ? hint.cit : (meta.cit[d] === 0xffffffff ? null : meta.cit[d])
  const cit = typeof rawCit === 'number' && rawCit >= 0 ? rawCit : null
  const f = !useHint ? docLeafIds(d) : []
  const yr = (useHint && hint.year) || (meta ? meta.year[d] : 0) || sh.y || 0

  if (kind === 0) {
    const cm = await getCmRow(si, row).catch(() => null)
    if (cm && cm[0]) {
      const vInfoCm = (cfg.venuesMeta && cfg.venuesMeta[sh.v]) || {}
      return {
        docIdx: d, shardIdx: si, row, kind: 0,
        i: cm[11] || `${sh.v}-${sh.y}-${row}`,
        t: cm[0] || '',
        a: cm[1] || '',
        y: sh.y || yr,
        year: sh.y || yr,
        v: sh.v,
        abbr: vInfoCm.abbr || String(sh.v || '').toUpperCase(),
        ccf: vInfoCm.ccf || '',
        p: cm[2] || '',
        tr: cm[10] || '',
        aw: Array.isArray(cm[3]) ? cm[3] : [],
        pdf: cm[4] || '',
        url: cm[5] || '',
        ax: cm[6] || null,
        c: cit !== null ? cit : (typeof cm[7] === 'number' ? cm[7] : null),
        f: f.length ? f : (Array.isArray(cm[8]) ? cm[8] : []),
        s,
        abSnippet: cm[12] || '',
        lab: '',
        date: String(sh.y || yr || ''),
      }
    }
    const ctxArr = await getCtx(si)
    const ctxRec = ctxArr && ctxArr[row] ? ctxArr[row] : null
    const pidFromIdx = ctxRec && ctxRec[3] ? ctxRec[3] : null
    let p = null
    try {
      const sobj = await getShardJson(si)
      if (sobj && sobj.papers) {
        if (pidFromIdx) p = getShardPidMap(si, sobj).get(pidFromIdx) || null
        if (!p && (!ctxRec || !ctxRec[3]) && sobj.papers[row] && (!sobj.papers[row].t || sobj.papers[row].t === ctxRec?.[0])) p = sobj.papers[row]
      }
    } catch { p = null }
    if (!p && !ctxRec) return null
    const t = (p && p.t) || (ctxRec && ctxRec[0]) || ''
    const pid = (p && p.i) || (ctxRec && ctxRec[3]) || `${sh.v}-${sh.y}-${row}`
    const vInfo = (cfg.venuesMeta && cfg.venuesMeta[sh.v]) || {}
    return {
      docIdx: d, shardIdx: si, row, kind: 0,
      i: pid,
      t,
      a: (p && p.a) || '',
      y: sh.y || yr,
      year: sh.y || yr,
      v: sh.v,
      abbr: vInfo.abbr || String(sh.v || '').toUpperCase(),
      ccf: vInfo.ccf || '',
      p: (p && p.p) || '',
      tr: (p && p.tr) || '',
      aw: (p && Array.isArray(p.aw)) ? p.aw : [],
      pdf: (p && p.pdf) || '',
      url: (p && p.url) || '',
      ax: (p && p.ax) || (ctxRec && ctxRec[4]) || null,
      c: cit !== null ? cit : (p && typeof p.c === 'number' ? p.c : null),
      f: f.length ? f : ((p && p.f) || []),
      s,
      abSnippet: (ctxRec && ctxRec[2]) || '',
      lab: '',
      date: String(sh.y || yr || ''),
    }
  }

  let b = null
  try {
    const bo = await ensureBlogs()
    b = bo && bo.blogs ? bo.blogs[row] : null
  } catch { b = null }
  if (!b) return null
  return {
    docIdx: d, shardIdx: si, row, kind: kind === 2 ? 2 : 1,
    i: b.i,
    t: b.t || '',
    a: '',
    y: yr,
    year: yr,
    v: '',
    abbr: b.lab || b.src || 'Blog',
    ccf: '',
    p: kind === 2 ? '技术报告' : '技术博客',
    tr: '',
    aw: [],
    pdf: '',
    url: b.url || '',
    ax: b.ax || null,
    c: null,
    f: f.length ? f : (Array.isArray(b.f) ? b.f : []),
    s,
    abSnippet: String(b.ab || '').slice(0, 220),
    lab: b.lab || b.src || '',
    date: b.d || '',
  }
}

function computeLocalDigest(rawHits) {
  const { meta, manifest, tags } = bundle
  const n = Math.min(80, rawHits.length)
  const leafCounts = new Map()
  const venueCounts = new Map()
  const yearSet = []
  let citSum = 0
  let citN = 0
  for (let k = 0; k < n; k++) {
    const i = rawHits[k].i
    const base = i * 4
    for (let s = 0; s < 4; s++) {
      const t = tags[base + s]
      if (t !== 255) leafCounts.set(t, (leafCounts.get(t) || 0) + (s === 0 ? 1.5 : 1))
    }
    const kind = meta.kind[i]
    let vLabel = ''
    if (kind === 0) {
      const vv = manifest.shards[meta.sidx[i]]?.v || ''
      vLabel = (cfg.venuesMeta && cfg.venuesMeta[vv]?.abbr) || vv.toUpperCase()
    } else {
      vLabel = kind === 2 ? '技术报告' : '技术博客'
    }
    venueCounts.set(vLabel, (venueCounts.get(vLabel) || 0) + 1)
    if (meta.year[i]) yearSet.push(meta.year[i])
    const c = meta.cit[i]
    if (c !== 0xffffffff) { citSum += c; citN += 1 }
  }
  const leafTop = [...leafCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
    .map(([li, n]) => ({ id: manifest.leaves[li]?.id, zh: manifest.leaves[li]?.zh || '', n: Math.round(n) }))
  const venueTop = [...venueCounts.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([v, n]) => ({ v, n }))
  yearSet.sort((a, b) => a - b)
  return {
    sampleN: n,
    leafTop,
    venueTop,
    yearMin: yearSet.length ? yearSet[0] : 0,
    yearMax: yearSet.length ? yearSet[yearSet.length - 1] : 0,
    avgCit: citN ? Math.round(citSum / citN) : null,
    citCoverage: n ? Math.round((citN / n) * 100) : 0,
  }
}

async function handleSearch(msg) {
  const reqId = msg.reqId
  if (reqId < latestSearchReq) return
  try {
    await ensureBundle()
  } catch (e) {
    if (reqId >= latestSearchReq) {
      post({ type: 'error', reqId, scope: 'search', error: String(e && e.message || e).slice(0, 200) })
    }
    return
  }
  if (reqId < latestSearchReq) return

  const t0 = performance.now()
  const { meta, manifest } = bundle
  const q = typeof msg.q === 'string' ? msg.q : ''
  const filters = { ...(msg.filters || {}) }
  const offset = Math.max(0, Number(msg.offset) || 0)
  const limit = Math.min(60, Math.max(5, Number(msg.limit) || 20))
  const sort = filters.sort || 'rel'

  // Force exact full-set pureBrowse when neither text nor effective filter is present.
  const hasAnyFilter = !!(
    (filters.venues && filters.venues.length) ||
    (filters.years && filters.years.length) ||
    (filters.yearMin || filters.yearMax) ||
    (filters.awardMask) ||
    (filters.leaves && filters.leaves.length) ||
    (filters.leafIds && filters.leafIds.length) ||
    (filters.groups && filters.groups.length) ||
    (filters.groupIds && filters.groupIds.length) ||
    (filters.kind && filters.kind !== 'all') ||
    filters.mainOnly || filters.requireAx || filters.hasCit
  )
  if (!q.trim() && !hasAnyFilter) filters.yearMin = 1900

  const topK = Math.min(meta.N, offset + limit + 1)
  const raw = hybridSearch(bundle, q, filters, {
    concepts: conceptsObj,
    cvec: cvecI8,
    topK,
    candidateK: sort === 'rel' ? Math.min(4000, Math.max(1600, topK * 3)) : Math.min(8000, meta.N),
    rerankPool: sort === 'rel' ? Math.min(4000, Math.max(1600, topK * 3)) : Math.min(8000, meta.N),
    useCoarse: false,
    scoreBuf,
    seenArr,
  })

  if (reqId < latestSearchReq) return

  let ordered = raw.hits
  if (sort === 'date') {
    ordered = [...ordered].sort((a, b) => (b.year - a.year) || (b.cit || -1) - (a.cit || -1) || (b.s - a.s))
  }
  const pageRaw = ordered.slice(offset, offset + limit)
  const hasMore = ordered.length > offset + limit

  const hydrated = (await Promise.all(pageRaw.map((h) => hydrateOne(h.i, h.s)))).filter(Boolean)

  let digest = null
  let digestRefs = []
  if (msg.includeDigest && ordered.length) {
    digest = computeLocalDigest(ordered)
    const refHits = ordered.slice(0, 12)
    const refCards = (await Promise.all(refHits.map((h) => hydrateOne(h.i, h.s)))).filter(Boolean)
    digestRefs = refCards.map((c, idx) => ({
      ref: idx + 1,
      i: c.docIdx,
      docIdx: c.docIdx,
      id: c.i,
      title: c.t,
      year: c.year,
      venue: c.kind === 0 ? c.abbr : (c.lab || c.abbr),
      kind: c.kind,
      ax: c.ax || null,
      url: c.url || null,
      cit: c.c,
      snippet: c.abSnippet,
      shardIdx: c.shardIdx,
      row: c.row,
    }))
  }

  post({
    type: 'result',
    reqId,
    hits: hydrated,
    hasMore,
    returnedTo: offset + hydrated.length,
    tookMs: Math.round(performance.now() - t0),
    meta: raw.meta,
    countApprox: hasMore ? null : offset + hydrated.length,
    digest,
    digestRefs,
  })
  if (!firstLocalSearchDone) {
    firstLocalSearchDone = true
    setTimeout(() => { ensureVecLoaded() }, 1500)
  }
}

async function handleDigestOnly(msg) {
  const reqId = msg.reqId
  try {
    await ensureBundle()
    const filters = { ...(msg.filters || {}) }
    const q = typeof msg.q === 'string' ? msg.q : ''
    const hasAnyFilter = !!(
      (filters.venues && filters.venues.length) ||
      (filters.years && filters.years.length) ||
      (filters.yearMin || filters.yearMax) ||
      (filters.awardMask) ||
      (filters.leafIds && filters.leafIds.length) ||
      (filters.leaves && filters.leaves.length) ||
      (filters.groupIds && filters.groupIds.length) ||
      (filters.groups && filters.groups.length) ||
      (filters.kind && filters.kind !== 'all') ||
      filters.mainOnly || filters.requireAx || filters.hasCit
    )
    if (!q.trim() && !hasAnyFilter) filters.yearMin = 1900
    const raw = hybridSearch(bundle, q, filters, {
      concepts: conceptsObj,
      cvec: cvecI8,
      topK: 80,
      candidateK: 1600,
      rerankPool: 1600,
      useCoarse: false,
      scoreBuf,
      seenArr,
    })
    const digest = computeLocalDigest(raw.hits)
    const refHits = raw.hits.slice(0, 12)
    const refCards = (await Promise.all(refHits.map((h) => hydrateOne(h.i, h.s)))).filter(Boolean)
    const digestRefs = refCards.map((c, idx) => ({
      ref: idx + 1,
      i: c.docIdx,
      docIdx: c.docIdx,
      id: c.i,
      title: c.t,
      year: c.year,
      venue: c.kind === 0 ? c.abbr : (c.lab || c.abbr),
      kind: c.kind,
      ax: c.ax || null,
      url: c.url || null,
      cit: c.c,
      snippet: c.abSnippet,
      shardIdx: c.shardIdx,
      row: c.row,
    }))
    post({ type: 'digest', reqId, digest, digestRefs })
  } catch (e) {
    post({ type: 'digest', reqId, digest: null, digestRefs: [], error: String(e && e.message || e).slice(0, 160) })
  }
}

self.onmessage = (ev) => {
  const msg = ev.data || {}
  if (msg.type === 'init') {
    cfg = {
      indexBases: msg.indexBases || [],
      shardBases: msg.shardBases || [],
      blogsUrls: msg.blogsUrls || [],
      venuesMeta: msg.venuesMeta || {},
    }
    ensureBundle().catch(() => { /* reported via progress */ })
  } else if (msg.type === 'search') {
    if (msg.reqId > latestSearchReq) latestSearchReq = msg.reqId
    handleSearch(msg)
  } else if (msg.type === 'digestOnly') {
    handleDigestOnly(msg)
  } else if (msg.type === 'hydrateHits') {
    const reqId = msg.reqId
    ;(async () => {
      try {
        const list = Array.isArray(msg.hits) ? msg.hits : []
        const needFull = list.some((h) => !h || !Number.isInteger(h.si) || !Number.isInteger(h.row))
        if (needFull && !bundle) await ensureBundle()
        const man = await getManifestMeta()
        if (msg.builtAt && man.builtAt && msg.builtAt !== man.builtAt) {
          post({ type: 'hydrated', reqId, hits: [], staleIndex: true })
          return
        }
        const out = (await Promise.all(list.map((h) => hydrateOne(h.i, h.s, h)))).filter(Boolean)
        // Preserve cloud rank order regardless of cache timing.
        const byIdx = new Map(out.map((c) => [c.docIdx, c]))
        const ordered = list.map((h) => byIdx.get(h.i)).filter(Boolean)
        post({ type: 'hydrated', reqId, hits: ordered, tookMs: 0 })
      } catch (e) {
        post({ type: 'hydrated', reqId, hits: [], error: String(e && e.message || e).slice(0, 160) })
      }
    })()
  } else if (msg.type === 'abstract') {
    const reqId = msg.reqId
    ;(async () => {
      try {
        if (!bundle) await ensureBundle()
        const sh = bundle.manifest.shards[msg.si]
        const buf = await fetchBuf(`${sh.v}/${sh.y}.abs.json`, cfg.shardBases, 45000)
        const side = JSON.parse(new TextDecoder().decode(buf))
        const entry = side && side[msg.pid]
        const ab = entry && typeof entry === 'object' ? (entry.ab || '') : (typeof entry === 'string' ? entry : '')
        post({ type: 'abstract', reqId, ab })
      } catch (e) {
        post({ type: 'abstract', reqId, ab: '', error: String(e && e.message || e).slice(0, 120) })
      }
    })()
  }
}
