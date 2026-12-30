// Shared hybrid retrieval core: runs unchanged in browser Web Worker (offline)
// and Cloudflare Worker (online). Zero external dependencies.
// Binary formats produced by scripts/build_search_index.py (little-endian).

const STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'of', 'to', 'in', 'on', 'for', 'with', 'by', 'from',
  'at', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'into', 'via', 'using', 'use',
  'used', 'uses', 'based', 'on', 'over', 'under', 'between', 'through', 'toward', 'towards',
  'their', 'its', 'this', 'that', 'these', 'those', 'we', 'our', 'you', 'your', 'it', 'can',
  'how', 'what', 'when', 'where', 'which', 'who', 'why', 'not', 'no', 'nor', 'than', 'then',
  'them', 'they', 'he', 'she', 'his', 'her', 'there', 'here', 'also', 'more', 'most', 'less',
  'such', 'both', 'each', 'all', 'any', 'some', 'other', 'new', 'method', 'methods', 'approach',
  'approaches', 'model', 'models', 'learning', 'network', 'networks', 'neural', 'deep',
]);

const STEM_TOKEN_RE = /[a-z0-9]+/g;

export function stemToken(w) {
  const n = w.length;
  if (n <= 4) return w;
  if (w.endsWith('ies')) return w.slice(0, -3) + 'y';
  if (w.endsWith('sses')) return w.slice(0, -2);
  if (w.endsWith('ing') && n > 6) {
    let b = w.slice(0, -3);
    const bl = b.length;
    if (bl >= 3 && b[bl - 1] === b[bl - 2] && 'lsz'.indexOf(b[bl - 1]) === -1) b = b.slice(0, -1);
    return b;
  }
  if (w.endsWith('ed') && n > 5) {
    let b = w.slice(0, -2);
    const bl = b.length;
    if (bl >= 3 && b[bl - 1] === b[bl - 2]) b = b.slice(0, -1);
    return b;
  }
  if (w.endsWith('es') && n > 5 && (w.endsWith('ches') || w.endsWith('shes') || w.endsWith('xes'))) return w.slice(0, -2);
  if (w.endsWith('s') && !w.endsWith('ss') && !w.endsWith('us') && n > 4) return w.slice(0, -1);
  return w;
}

export function tokenize(text) {
  const lower = (text || '').toLowerCase();
  const matches = lower.match(STEM_TOKEN_RE) || [];
  const out = [];
  for (let i = 0; i < matches.length; i++) {
    const raw = matches[i];
    if (raw.length < 2 || STOPWORDS.has(raw)) continue;
    const s = stemToken(raw);
    if (s.length >= 2 && !STOPWORDS.has(s)) out.push(s);
  }
  return out;
}

// ---------------- top-K min-heap ----------------
class MinHeap {
  constructor(cap) {
    this.cap = cap;
    this.ids = new Int32Array(cap);
    this.scores = new Float32Array(cap);
    this.n = 0;
  }
  push(id, s) {
    if (this.n < this.cap) {
      let i = this.n++;
      this.ids[i] = id;
      this.scores[i] = s;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (this.scores[p] <= s) break;
        this.ids[i] = this.ids[p];
        this.scores[i] = this.scores[p];
        i = p;
      }
      this.ids[i] = id;
      this.scores[i] = s;
    } else if (s > this.scores[0]) {
      let i = 0;
      const half = this.n >> 1;
      while (i < half) {
        let c = i * 2 + 1;
        if (c + 1 < this.n && this.scores[c + 1] < this.scores[c]) c++;
        if (this.scores[c] >= s) break;
        this.ids[i] = this.ids[c];
        this.scores[i] = this.scores[c];
        i = c;
      }
      this.ids[i] = id;
      this.scores[i] = s;
    }
  }
  toSortedArray() {
    const out = new Array(this.n);
    for (let i = 0; i < this.n; i++) out[i] = [this.ids[i], this.scores[i]];
    out.sort((a, b) => b[1] - a[1]);
    return out;
  }
}

// ---------------- BM25 index ----------------
export class LexIndex {
  constructor(buf) {
    this.buf = buf;
    this.u8 = new Uint8Array(buf);
    const dv = new DataView(buf);
    if (dv.getUint32(0, false) !== 0x4c455831) throw new Error('bad LEX1 magic');
    this.V = dv.getUint32(8, true);
    this.N = dv.getUint32(12, true);
    this.avgdl = dv.getFloat32(16, true);
    this.k1 = dv.getFloat32(20, true);
    this.b = dv.getFloat32(24, true);
    this.termOff = dv.getUint32(32, true);
    this.strOff = dv.getUint32(36, true);
    this.postOff = dv.getUint32(40, true);
    this.strOffsets = new Uint32Array(this.V);
    this.strLens = new Uint32Array(this.V);
    const u32 = new Uint32Array(buf, 0, Math.floor(buf.byteLength / 4));
    const base = this.termOff >>> 2;
    for (let i = 0; i < this.V; i++) {
      this.strOffsets[i] = u32[base + i * 4];
      this.strLens[i] = u32[base + i * 4 + 1];
    }
  }

  compareTerm(ti, q) {
    const off = this.strOff + this.strOffsets[ti];
    const len = this.strLens[ti];
    const ql = q.length;
    const m = len < ql ? len : ql;
    const u8 = this.u8;
    for (let i = 0; i < m; i++) {
      const d = u8[off + i] - q.charCodeAt(i);
      if (d !== 0) return d;
    }
    return len - ql;
  }

  findTerm(q) {
    let lo = 0, hi = this.V - 1;
    while (lo <= hi) {
      const mid = (lo + hi) >>> 1;
      const c = this.compareTerm(mid, q);
      if (c === 0) return mid;
      if (c < 0) lo = mid + 1;
      else hi = mid - 1;
    }
    return -1;
  }

  // weightedStems: Map<string, number> stem -> query weight
  search(weightedStems, scores, seenGen, filterFn, topK) {
    const gen = LexIndex._nextGen();
    seenGen.genValue = gen;
    const touched = [];
    const N = this.N;
    const u8 = this.u8;
    const u32 = new Uint32Array(this.buf, 0, Math.floor(this.buf.byteLength / 4));
    const termBase = this.termOff >>> 2;
    const k1 = this.k1, b = this.b, avgdl = this.avgdl;

    for (const [term, qw] of weightedStems) {
      const ti = this.findTerm(term);
      if (ti < 0) continue;
      const df = u32[termBase + ti * 4 + 2];
      if (df === 0) continue;
      let pos = this.postOff + u32[termBase + ti * 4 + 3];
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5)) * qw;
      let prevDoc = 0;
      for (let k = 0; k < df; k++) {
        let delta = 0, shift = 0, byte;
        do {
          byte = u8[pos++];
          delta |= (byte & 0x7f) << shift;
          shift += 7;
        } while (byte & 0x80);
        let tf = 0;
        shift = 0;
        do {
          byte = u8[pos++];
          tf |= (byte & 0x7f) << shift;
          shift += 7;
        } while (byte & 0x80);
        const d = prevDoc + delta;
        prevDoc = d;
        if (filterFn && !filterFn(d)) continue;
        if (seenGen.seen[d] !== gen) {
          seenGen.seen[d] = gen;
          scores[d] = 0;
          touched.push(d);
        }
        const dl = seenGen.dl ? seenGen.dl[d] : 20;
        const norm = k1 * (1 - b + (b * dl) / avgdl);
        scores[d] += idf * (tf * (k1 + 1)) / (tf + norm);
      }
    }
    if (touched.length === 0) return [];
    const heap = new MinHeap(Math.min(topK, touched.length));
    for (let i = 0; i < touched.length; i++) {
      const d = touched[i];
      heap.push(d, scores[d]);
    }
    return heap.toSortedArray();
  }
}
LexIndex._genCounter = 1;
LexIndex._nextGen = function () { return LexIndex._genCounter++; };

// ---------------- Meta arrays ----------------
export class MetaArrays {
  constructor(buf) {
    const dv = new DataView(buf);
    if (dv.getUint32(0, false) !== 0x424d4554) throw new Error('bad BMET magic');
    this.N = dv.getUint32(8, true);
    const off = [];
    for (let i = 0; i < 8; i++) off.push(dv.getUint32(16 + i * 12 + 4, true));
    this.sidx = new Uint16Array(buf, off[0], this.N);
    this.row = new Uint32Array(buf, off[1], this.N);
    this.vidx = new Uint8Array(buf, off[2], this.N);
    this.year = new Uint16Array(buf, off[3], this.N);
    this.kind = new Uint8Array(buf, off[4], this.N);
    this.dl = new Uint8Array(buf, off[5], this.N);
    this.flags = new Uint8Array(buf, off[6], this.N);
    this.cit = new Uint32Array(buf, off[7], this.N);
  }
}

// ---------------- Coarse clusters ----------------
export class CoarseIndex {
  constructor(buf) {
    const dv = new DataView(buf);
    if (dv.getUint32(0, false) !== 0x434f4152) throw new Error('bad COAR magic');
    this.K = dv.getUint32(8, true);
    this.N = dv.getUint32(12, true);
    const centOff = 16;
    this.centI8 = new Int8Array(this.K * 128);
    for (let i = 0; i < this.K * 128; i++) {
      const c = dv.getFloat32(centOff + i * 4, true);
      const q = Math.round(c * 250);
      this.centI8[i] = q > 127 ? 127 : q < -127 ? -127 : q;
    }
    this.offPos = centOff + this.K * 128 * 4;
    this.offsets = new Uint32Array(buf, this.offPos, this.K + 1);
    this.docPos = this.offPos + (this.K + 1) * 4;
    this.docs = new Uint32Array(buf, this.docPos, this.N);
  }

  topClusterIds(qInt8, numClusters) {
    const sims = new Array(this.K);
    for (let c = 0; c < this.K; c++) {
      let s = 0;
      const base = c * 128;
      for (let d = 0; d < 128; d++) s += qInt8[d] * this.centI8[base + d];
      sims[c] = [c, s];
    }
    sims.sort((a, b) => b[1] - a[1]);
    return sims.slice(0, numClusters).map((x) => x[0]);
  }

  clusterSlices(cids) {
    const out = [];
    for (let i = 0; i < cids.length; i++) {
      const c = cids[i];
      out.push([this.offsets[c], this.offsets[c + 1]]);
    }
    return out;
  }
}

// ---------------- Vector search ----------------
export class VecIndex {
  constructor(parts, dims = 128) {
    // parts: [{start, count, buf(ArrayBuffer)}]
    this.dims = dims;
    this.N = 0;
    this.views = [];
    for (const p of parts) {
      const u8 = new Uint8Array(p.buf);
      const dv = new DataView(p.buf);
      const start = dv.getUint32(4, true);
      const count = dv.getUint32(8, true);
      const v = new Int8Array(p.buf, 16, count * dims);
      this.views.push({ start, count, v });
      if (start + count > this.N) this.N = start + count;
    }
    this.flat = new Int8Array(this.N * dims);
    for (const vw of this.views) {
      this.flat.set(vw.v, vw.start * dims);
    }
    this.views = null;
  }

  quantizeQuery(qFloat, scale = 250) {
    const q = new Int8Array(this.dims);
    for (let d = 0; d < this.dims; d++) {
      const v = Math.round(qFloat[d] * scale);
      q[d] = v > 127 ? 127 : v < -127 ? -127 : v;
    }
    return q;
  }

  search(qFloat, scale, topK, filterFn, coarse = null, numClusters = 0) {
    if (!qFloat) return [];
    const q = this.quantizeQuery(qFloat, scale);
    const heap = new MinHeap(topK);
    const dims = this.dims;
    const flat = this.flat;

    if (coarse && numClusters > 0) {
      const cids = coarse.topClusterIds(q, numClusters);
      const slices = coarse.clusterSlices(cids);
      const docs = coarse.docs;
      for (let s = 0; s < slices.length; s++) {
        const [a, b] = slices[s];
        for (let k = a; k < b; k++) {
          const id = docs[k];
          if (filterFn && !filterFn(id)) continue;
          let dot = 0;
          let vi = id * dims;
          for (let d = 0; d < dims; d++) dot += q[d] * flat[vi + d];
          heap.push(id, dot);
        }
      }
      return heap.toSortedArray();
    }

    for (let id = 0; id < this.N; id++) {
      if (filterFn && !filterFn(id)) continue;
      let dot = 0;
      let vi = id * dims;
      for (let d = 0; d < dims; d++) dot += q[d] * flat[vi + d];
      heap.push(id, dot);
    }
    return heap.toSortedArray();
  }

  // Cosine similarity of query (unit 128d float32) against stored int8 vectors:
  // returns sum(q[d] * flat[id*dims+d]) normalized by ||qInt|| approximation via direct float dot.
  cosineFloat(id, qFloat) {
    let s = 0;
    const base = id * this.dims;
    for (let d = 0; d < this.dims; d++) s += qFloat[d] * (this.flat[base + d] / 250);
    return s;
  }
}

// ---------------- Concept query encoder (offline bge-m3 space anchor) ----------------
const conceptOrderCache = new WeakMap();

export function encodeQueryConcepts(rawQuery, conceptObj, cvecI8, dims = 128, scale = 250) {
  const q = (rawQuery || '').toLowerCase().slice(0, 220);
  if (!q.trim()) return null;
  const keys = conceptObj.keys;
  const weights = conceptObj.weights;
  let order = conceptOrderCache.get(conceptObj);
  if (!order) {
    order = keys.map((k, i) => i).sort((a, b) => {
      const wa = weights[a] * Math.min(18, keys[a].length);
      const wb = weights[b] * Math.min(18, keys[b].length);
      return wb - wa;
    });
    conceptOrderCache.set(conceptObj, order);
  }

  const covered = new Uint8Array(q.length);
  const acc = new Float32Array(dims);
  let matched = 0;
  let wSum = 0;

  for (let oi = 0; oi < order.length; oi++) {
    const ki = order[oi];
    const key = keys[ki];
    const klen = key.length;
    if (klen < 2) continue;
    let pos = q.indexOf(key);
    while (pos !== -1) {
      const end = pos + klen;
      // ASCII word boundary check for pure-ASCII keys.
      const ascii = key.charCodeAt(0) < 128;
      const leftOk = !ascii || pos === 0 || !isAsciiAlnum(q.charCodeAt(pos - 1));
      const rightOk = !ascii || end === q.length || !isAsciiAlnum(q.charCodeAt(end));
      if (leftOk && rightOk) {
        let already = 0;
        for (let j = pos; j < end; j++) if (covered[j]) already++;
        if (already < klen * 0.5) {
          for (let j = pos; j < end; j++) covered[j] = 1;
          // Specificity weight + small redundancy damping for heavily overlapping concepts.
          const w = weights[ki];
          wSum += w;
          const base = ki * dims;
          for (let d = 0; d < dims; d++) acc[d] += w * cvecI8[base + d];
          matched++;
        }
        pos = q.indexOf(key, end);
      } else {
        pos = q.indexOf(key, pos + 1);
      }
      if (matched >= 48) break;
    }
    if (matched >= 48) break;
  }

  if (matched === 0) return null;
  let norm = 0;
  for (let d = 0; d < dims; d++) norm += acc[d] * acc[d];
  norm = Math.sqrt(norm) || 1;
  for (let d = 0; d < dims; d++) acc[d] /= norm;
  return { vec: acc, matchedCount: matched };
}

function isAsciiAlnum(c) {
  return (c >= 48 && c <= 57) || (c >= 97 && c <= 122);
}

// ---------------- Query intent & filters ----------------
const VENUE_ALIASES = {
  nips: 'neurips', neurips: 'neurips', icml: 'icml', iclr: 'iclr', cvpr: 'cvpr', iccv: 'iccv',
  eccv: 'eccv', acl: 'acl', emnlp: 'emnlp', naacl: 'naacl', aaai: 'aaai', ijcai: 'ijcai',
  kdd: 'kdd', sigir: 'sigir', sigmod: 'sigmod', vldb: 'vldb', icde: 'icde',
};

export function parseQueryIntent(rawQuery, manifest, nowYear = 2026) {
  let clean = rawQuery || '';
  const venueSet = new Set(manifest.venues || []);
  const venueIdx = new Set();
  const years = new Set();

  const yearRangeRe = /(20[12]\d)\s*(?:-|–|~|—|至|到)\s*(20[12]\d)/;
  const mr = clean.match(yearRangeRe);
  if (mr) {
    const a = Math.min(+mr[1], +mr[2]), b = Math.max(+mr[1], +mr[2]);
    for (let y = a; y <= b; y++) years.add(y);
    clean = clean.replace(mr[0], ' ');
  }
  if (/近\s*三\s*年|近\s*3\s*年|最近三年|recent three years|last three years/i.test(clean)) {
    for (let y = nowYear - 2; y <= nowYear; y++) years.add(y);
    clean = clean.replace(/近\s*三\s*年|近\s*3\s*年|最近三年|recent three years|last three years/ig, ' ');
  } else if (/近\s*五\s*年|近\s*5\s*年|最近五年|last five years|recent five years/i.test(clean)) {
    for (let y = nowYear - 4; y <= nowYear; y++) years.add(y);
    clean = clean.replace(/近\s*五\s*年|近\s*5\s*年|最近五年|last five years|recent five years/ig, ' ');
  } else if (/今年|本年度|this year/i.test(clean)) {
    years.add(nowYear);
    clean = clean.replace(/今年|本年度|this year/ig, ' ');
  } else if (/去年|last year/i.test(clean)) {
    years.add(nowYear - 1);
    clean = clean.replace(/去年|last year/ig, ' ');
  }
  const singleYearRe = /(?<![0-9])((?:20[12]\d))(?![0-9])/g;
  for (const m of clean.matchAll(singleYearRe)) {
    const y = +m[1];
    if (y >= 2017 && y <= nowYear + 1) years.add(y);
  }
  clean = clean.replace(singleYearRe, ' ');

  const lower = clean.toLowerCase();
  for (const [alias, vid] of Object.entries(VENUE_ALIASES)) {
    if (!venueSet.has(vid)) continue;
    const re = new RegExp('(?<![a-z0-9])' + alias + '(?![a-z0-9])', 'g');
    if (re.test(lower)) {
      venueIdx.add(manifest.venues.indexOf(vid));
      clean = clean.replace(new RegExp('(?<![a-zA-Z0-9])' + alias + '(?![a-zA-Z0-9])', 'gi'), ' ');
    }
  }

  let awardMask = 0;
  if (/(best\s*paper|最佳论文|最佳文章|best\s*awards?|best paper)/i.test(clean)) awardMask |= 1;
  if (/(outstanding|杰出论文|杰出)/i.test(clean)) awardMask |= 1;
  if (/(oral|口头报告|口头发言)/i.test(clean)) awardMask |= 2;
  if (/(spotlight|highlight|亮点论文)/i.test(clean)) awardMask |= 4;
  if (awardMask === 0 && /(获奖|奖项|award[- ]winning|award papers|best papers)/i.test(clean)) awardMask |= 8;
  if (awardMask) {
    clean = clean.replace(/best\s*paper(s)?|最佳论文|最佳文章|outstanding|杰出论文|oral|口头报告|口头发言|spotlight|highlight|亮点论文|获奖|奖项|award[- ]winning/gi, ' ');
  }

  let sort = 'rel';
  if (/年均引用|每年引用|平均引用|citations per year|citation per year|per[- ]year citation/i.test(clean)) sort = 'citYear';
  else if (/高引用|高引|引用最高|引用最多|被引最多|引用量|引用排序|按引用|most cited|highly cited|top cited|citation count/i.test(clean)) sort = 'cit';
  else if (/最新发布|按时间|最新排序|newest first|latest first|recent first/i.test(clean)) sort = 'date';
  clean = clean.replace(/年均引用|每年引用|平均引用|高引用|高引|引用最高|引用最多|被引最多|引用量|引用排序|按引用|most cited|highly cited|top cited|citation count|citations per year|最新发布|按时间|最新排序/gi, ' ');

  // Leaf aliases: longest first, non-overlapping via placeholder spaces.
  const queryLeaves = new Set();
  if (manifest.leafAliases) {
    const all = [];
    for (const [liStr, aliases] of Object.entries(manifest.leafAliases)) {
      for (const a of aliases) if (a && a.length >= 2) all.push([a.toLowerCase(), +liStr]);
    }
    all.sort((a, b) => b[0].length - a[0].length);
    for (const [a, li] of all) {
      const escaped = a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const isAscii = a.charCodeAt(0) < 128;
      const pat = isAscii ? '(?<![a-z0-9])' + escaped + '(?![a-z0-9])' : escaped;
      const re = new RegExp(pat, 'gi');
      if (re.test(clean)) {
        queryLeaves.add(li);
        clean = clean.replace(re, ' ');
      }
    }
  }

  return {
    cleanText: clean.replace(/\s+/g, ' ').trim(),
    years: [...years],
    venueIdx: [...venueIdx],
    awardMask,
    sort,
    queryLeaves: [...queryLeaves],
  };
}

export function makeFilter(meta, tags, manifest, filters) {
  if (!filters) return null;
  const f = filters || {};
  const N = meta.N;
  const venueIdxSet = f.venues && f.venues.length ? new Set(f.venues.map((v) => manifest.venues.indexOf(v)).filter((x) => x >= 0)) : null;
  const intentVenueSet = f.intentVenueIdx && f.intentVenueIdx.length ? new Set(f.intentVenueIdx) : null;
  const yearSet = f.years && f.years.length ? new Set(f.years) : null;
  let leafSet = f.leaves && f.leaves.length ? new Set(f.leaves) : null;
  if (f.leafIds && f.leafIds.length) {
    if (!manifest._leafIdxMap) {
      const m = new Map();
      (manifest.leaves || []).forEach((l, idx) => m.set(l.id, idx));
      try { Object.defineProperty(manifest, '_leafIdxMap', { value: m, enumerable: false }); } catch { /* ignore */ }
      if (!manifest._leafIdxMap) manifest._leafIdxMap = m;
    }
    const mm = manifest._leafIdxMap;
    for (const id of f.leafIds) {
      const idx = mm.get(id);
      if (idx !== undefined) {
        if (!leafSet) leafSet = new Set();
        leafSet.add(idx);
      }
    }
  }
  let groupSet = f.groups && f.groups.length ? new Set(f.groups) : null;
  if (f.groupIds && f.groupIds.length) {
    (manifest.groups || []).forEach((g, idx) => {
      if (f.groupIds.includes(g.id)) {
        if (!groupSet) groupSet = new Set();
        groupSet.add(idx);
      }
    });
  }
  const leafGroup = manifest.leafGroupIdx || [];
  const primaryOnly = !!f.primaryOnly;
  const kind = f.kind || 'all';
  const yearMin = f.yearMin || 0;
  const yearMax = f.yearMax || 9999;
  const awardMask = f.awardMask || 0;

  const trivial =
    !venueIdxSet && !intentVenueSet && !yearSet && !leafSet && !groupSet &&
    kind === 'all' && !yearMin && yearMax === 9999 && !awardMask &&
    !primaryOnly && !f.requireAx && !f.hasCit && !f.mainOnly;
  if (trivial) return null;

  return function filterFn(d) {
    if (kind === 'paper' && meta.kind[d] !== 0) return false;
    if (kind === 'blog' && meta.kind[d] !== 1) return false;
    if (kind === 'report' && meta.kind[d] !== 2) return false;
    if (kind === 'frontier' && meta.kind[d] === 0) return false;
    if (venueIdxSet && !venueIdxSet.has(meta.vidx[d])) return false;
    if (intentVenueSet && !intentVenueSet.has(meta.vidx[d])) return false;
    if (yearSet && !yearSet.has(meta.year[d])) return false;
    const y = meta.year[d];
    if ((yearMin && y < yearMin) || (yearMax !== 9999 && y > yearMax)) return false;
    if (awardMask && !(meta.flags[d] & awardMask)) return false;
    if (f.requireAx && !(meta.flags[d] & 16)) return false;
    if (f.hasCit && meta.cit[d] === 0xffffffff) return false;
    if (f.mainOnly && !(meta.flags[d] & 64)) return false;
    if (leafSet) {
      const base = d * 4;
      if (primaryOnly) {
        if (!leafSet.has(tags[base])) return false;
      } else {
        let hit = false;
        for (let k = 0; k < 4; k++) {
          if (leafSet.has(tags[base + k])) { hit = true; break; }
        }
        if (!hit) return false;
      }
    }
    if (groupSet) {
      const base = d * 4;
      let gHit = false;
      for (let k = 0; k < 4; k++) {
        const t = tags[base + k];
        if (t !== 255 && groupSet.has(leafGroup[t])) { gHit = true; break; }
      }
      if (!gHit) return false;
    }
    return true;
  };
}

export function zhExpansionTokens(rawQuery, manifest) {
  const zh2en = manifest.zh2en || {};
  const cacheKey = manifest;
  let sortedZh = manifest._zhKeysSorted;
  if (!sortedZh) {
    sortedZh = Object.keys(zh2en).sort((a, b) => b.length - a.length);
    try { Object.defineProperty(manifest, '_zhKeysSorted', { value: sortedZh, enumerable: false }); } catch { /* frozen */ }
  }
  const lower = (rawQuery || '').toLowerCase();
  const covered = new Uint8Array(lower.length);
  const weighted = new Map();
  let count = 0;
  for (const zh of sortedZh) {
    const pos = lower.indexOf(zh);
    if (pos === -1) continue;
    let overlap = 0;
    for (let j = pos; j < pos + zh.length; j++) if (covered[j]) overlap++;
    if (overlap > 0) continue;
    for (let j = pos; j < pos + zh.length; j++) covered[j] = 1;
    for (const s of tokenize(zh2en[zh])) {
      if (!weighted.has(s)) weighted.set(s, 0.85);
    }
    count++;
    if (count >= 10) break;
  }
  return weighted;
}

export function buildBm25Weights(cleanText, rawQuery, manifest) {
  const map = new Map();
  for (const s of tokenize(cleanText)) map.set(s, 1.0);
  const exp = zhExpansionTokens(rawQuery, manifest);
  for (const [k, w] of exp) {
    if (!map.has(k)) map.set(k, w);
  }
  return map;
}

export function rrfFuse(bmHits, vecHits, opts = {}) {
  const kRRF = opts.kRRF || 60;
  const limit = opts.candidateK || 1500;
  const wB = opts.bmWeight || 1.0;
  const wV = opts.vecWeight || 1.0;
  const map = new Map();
  for (let r = 0; r < bmHits.length; r++) {
    const [id, sc] = bmHits[r];
    const e = map.get(id);
    if (e) e.r += wB / (kRRF + r + 1);
    else map.set(id, { i: id, r: wB / (kRRF + r + 1), b: sc, v: 0, br: r + 1, vr: 0 });
  }
  for (let r = 0; r < vecHits.length; r++) {
    const [id, sc] = vecHits[r];
    const e = map.get(id);
    if (e) { e.r += wV / (kRRF + r + 1); e.v = sc; e.vr = r + 1; }
    else map.set(id, { i: id, r: wV / (kRRF + r + 1), b: 0, v: sc, br: 0, vr: r + 1 });
  }
  const arr = [...map.values()];
  arr.sort((a, b) => b.r - a.r);
  return arr.slice(0, limit);
}

export function hybridSearch(bundle, rawQuery, filters = {}, opts = {}) {
  const { manifest, meta, tags, lex, vec } = bundle;
  const nowYear = opts.nowYear || new Date().getUTCFullYear();
  const intent = parseQueryIntent(rawQuery, manifest, nowYear);
  const merged = { ...filters };
  if (intent.years.length && (!filters.years || !filters.years.length)) merged.years = intent.years;
  if (intent.venueIdx.length && (!filters.venues || !filters.venues.length)) merged.intentVenueIdx = intent.venueIdx;
  if (intent.awardMask && !(filters.awardMask)) merged.awardMask = intent.awardMask;
  const filterFn = makeFilter(meta, tags, manifest, merged);
  const hasFilter = !!filterFn;

  const candidateK = opts.candidateK || 1400;
  const scores = opts.scoreBuf || new Float32Array(meta.N);
  const seen = opts.seenArr || new Uint32Array(meta.N);
  const seenGen = { seen, genValue: 0, dl: meta.dl };

  const bmWeights = buildBm25Weights(intent.cleanText, rawQuery, manifest);
  const hasBm = bmWeights.size > 0;
  const bmHits = hasBm ? lex.search(bmWeights, scores, seenGen, filterFn, candidateK) : [];

  let qVec = opts.queryVec128 || null;
  let qVecSource = qVec ? 'online-bge-m3' : 'none';
  let conceptMatched = 0;
  if (!qVec && opts.concepts && opts.cvec) {
    const cq = encodeQueryConcepts(rawQuery, opts.concepts, opts.cvec, manifest.dims, manifest.qscale);
    if (cq) {
      qVec = cq.vec;
      qVecSource = 'concept-anchor';
      conceptMatched = cq.matchedCount;
    }
  }

  const useCoarse = !!(opts.useCoarse && !hasFilter && bundle.coarse);
  const vecHits = qVec && vec
    ? vec.search(qVec, manifest.qscale || 250, candidateK, filterFn, useCoarse ? bundle.coarse : null, useCoarse ? (opts.numClusters || 44) : 0)
    : [];

  let fused = rrfFuse(bmHits, vecHits, {
    candidateK: candidateK,
    kRRF: opts.kRRF || 60,
    bmWeight: hasBm ? 1.0 : 0,
    vecWeight: (qVec && vec) ? 1.0 : 0,
  });

  // Explicit leaf intent boost / soft focus when query named specific subfields.
  if (intent.queryLeaves.length) {
    const ql = new Set(intent.queryLeaves);
    for (const c of fused) {
      const base = c.i * 4;
      if (ql.has(tags[base])) c.r *= 1.6;
      else {
        for (let k = 1; k < 4; k++) {
          if (ql.has(tags[base + k])) { c.r *= 1.28; break; }
        }
      }
    }
    fused.sort((a, b) => b.r - a.r);
  }

  // Pure filter browsing (no topical text at all): compute exact ranking over whole filtered set.
  const pureBrowse = !hasBm && !(qVec && vec) && hasFilter;
  if (pureBrowse) {
    fused = [];
    for (let i = 0; i < meta.N; i++) {
      if (filterFn(i)) fused.push({ i, r: 0, b: 0, v: 0 });
    }
  }

  const rawSort = filters.sort && filters.sort !== 'rel' ? filters.sort : intent.sort;
  const sort = pureBrowse && rawSort === 'rel' ? 'cit' : rawSort;
  const rerankPool = opts.rerankPool || 2000;
  let result = pureBrowse ? fused : fused.slice(0, sort === 'rel' ? (opts.topK || 200) : Math.min(fused.length, rerankPool));

  if (sort === 'cit' || sort === 'citYear' || sort === 'date') {
    const scoreOf = (c) => {
      const i = c.i;
      const cit = meta.cit[i];
      if (sort === 'cit') return cit === 0xffffffff ? -1 : cit;
      if (sort === 'citYear') {
        if (cit === 0xffffffff) return -1;
        const yrs = Math.max(1, nowYear - (meta.year[i] || nowYear) + 1);
        return cit / yrs;
      }
      return (meta.year[i] || 0) * 1e9 + (c.r * 1e3);
    };
    result = result.map((c) => ({ ...c, rk: scoreOf(c) }));
    result.sort((a, b) => (b.rk - a.rk) || (b.r - a.r));
  }

  result = result.slice(0, opts.topK || 200);
  const maxS = result.length ? (result[0].r || 1) : 1;
  return {
    hits: result.map((c) => ({
      i: c.i,
      s: Number((c.r / maxS).toFixed(4)),
      cit: meta.cit[c.i] === 0xffffffff ? null : meta.cit[c.i],
      year: meta.year[c.i],
      kind: meta.kind[c.i],
    })),
    meta: {
      bm25Candidates: bmHits.length,
      vecCandidates: vecHits.length,
      queryLeaves: intent.queryLeaves,
      cleanText: intent.cleanText,
      sortUsed: sort,
      qVecSource,
      conceptMatched,
      coarseUsed: useCoarse,
      intentYears: intent.years,
      intentVenues: intent.venueIdx.map((vi) => manifest.venues[vi]),
      intentAwards: intent.awardMask,
    },
  };
}
