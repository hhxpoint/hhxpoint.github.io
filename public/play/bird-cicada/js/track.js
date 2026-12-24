'use strict';
/* track.js — 纯 JS 跑道与关卡生成（不依赖 THREE，可在浏览器与 Node 公平性机器人中直接运行）
   核心参数化：一切道路物体用 (s 里程, x 横向偏移米数, y 离地高度) 表示，弯道处自动沿圆弧排布，绝不会漂出路面。
   几何约定：d = (dx, dz) 行进单位方向；右手法线 rt = (-dz, dx)（面朝 -Z 行进时 rt = (+1, 0)，即屏幕右侧）。 */
(() => {
  const ROOT = typeof window !== 'undefined' ? window : globalThis;
  const G = ROOT.G = ROOT.G || {};
  const TAU = Math.PI * 2;

  function makeRng(seed) {
    seed = seed | 0;
    return () => {
      seed = seed + 0x6D2B79F5 | 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  const CH_BIOME = [0, 1, 2, 3, 4];
  const ZONE_KEYS = ['bamboo', 'lotus', 'rice', 'firefly', 'falls'];
  const ZONE_NAMES = ['青竹林', '荷塘月色', '稻田风车', '萤火谷', '瀑布天阶'];

  class Track {
    constructor(opts = {}) {
      this.seed = opts.seed || 20261224;
      this.rng = makeRng(this.seed);
      this.LANE = (G.CFG && G.CFG.LANE) || 2.4;
      this.ROAD = (G.CFG && G.CFG.ROAD) || 4.0;
      this.R = (G.CFG && G.CFG.TURN_R) || 10.5;
      this.mode = opts.mode || 'story';         // 'story' | 'endless'
      this.chapter = opts.chapter || 0;          // story 模式固定本章，endless 按里程轮换

      // Boss 停靠点：[{s, id, kind:'mini'|'boss', puzzleId}]
      this.bossStops = opts.bossStops || defaultBossStops(this.mode, this.chapter);

      // 路径图元列表
      this.segs = [];
      this.builtS = 0;        // 几何已生成到的里程
      this.contentS = 0;      // 内容（障碍/拾取）已生成到的里程
      this.clears = [];       // [{s0, s1}] 障碍净空区（Boss 战、起跑段）

      // 离散内容容器（按 s 升序，二分/双指针裁剪）
      this.obstacles = [];    // {id, s, x, kind:'J'|'R'|'X'|'S'|'B', zScale, bossAttack?, warned?}
      this.pickups = [];      // {id, s, x, y, kind:'dew'|'shield'|'magnet'|'dash'|'bigdew'|'char', ch?}
      this.gaps = [];         // {s0, s1} 断崖区间（无路面）
      this.arches = [];       // {s, text, biome}
      this.bossAttacks = [];  // 由 Boss 追击阶段动态注入的预警攻击 {id, s, x, w, kind:'strike'|'wave'|'laneBlade', tLeft, tHit, dead}
      this.nextId = 1;

      /* 中心线是 u = -z 的单值函数 x = f(u)：任意两点距离 >= |Δz| >= 0.7·|Δs|（Δs>=60m 时恒距 >= 42m），
         数学上严格不自交、不兜圈、无口袋死结；切线始终朝 -Z 分量，镜头与碰撞极简稳定。 */
      const ph = () => this.rng() * TAU;
      this._ph = { p1: ph(), p2: ph(), p3: ph(), pe1: ph(), pe2: ph() };
      this._wave = [
        { A: 16 + this.rng() * 5, k: TAU / (225 + this.rng() * 50) },
        { A: 6.0 + this.rng() * 2, k: TAU / (155 + this.rng() * 30) },
        { A: 1.2 + this.rng() * 0.5, k: TAU / (86 + this.rng() * 14) },
      ];
      this._hill = [
        { A: 3.0 + this.rng() * 1.4, k: TAU / (270 + this.rng() * 60) },
        { A: 1.2 + this.rng() * 0.5, k: TAU / (155 + this.rng() * 35) },
      ];
      this.DS = 0.5;
      this._sx = []; this._sy = []; this._sz = []; this._stx = []; this._stz = []; this._sc = [];
      this.builtS = 0;
      this._extendTable(450);

      this.clears.push({ s0: -30, s1: 58 }); // 起跑热身段
      for (let i = 0; i < 14; i++) this._addPick("dew", 12 + i * 3.0, Math.sin(i * 0.35) * 1.2, 1.0);
      this.ensure(400);
    }

    _xOfU(u) {
      const w = this._wave, p = this._ph;
      return w[0].A * Math.sin(w[0].k * u + p.p1) + w[1].A * Math.sin(w[1].k * u + p.p2) + w[2].A * Math.sin(w[2].k * u + p.p3);
    }
    _dxdu(u) {
      const w = this._wave, p = this._ph;
      return w[0].A * w[0].k * Math.cos(w[0].k * u + p.p1) + w[1].A * w[1].k * Math.cos(w[1].k * u + p.p2) + w[2].A * w[2].k * Math.cos(w[2].k * u + p.p3);
    }
    _d2xdu2(u) {
      const w = this._wave, p = this._ph;
      return -(w[0].A * w[0].k * w[0].k * Math.sin(w[0].k * u + p.p1) + w[1].A * w[1].k * w[1].k * Math.sin(w[1].k * u + p.p2) + w[2].A * w[2].k * w[2].k * Math.sin(w[2].k * u + p.p3));
    }
    _eOfU(u) {
      const h = this._hill, p = this._ph;
      return h[0].A * Math.sin(h[0].k * u + p.pe1) + h[1].A * Math.sin(h[1].k * u + p.pe2);
    }

    _extendTable(targetS) {
      const DS = this.DS;
      if (targetS <= (this._sx.length - 1) * DS - 40) return;
      const DU = 0.2, uMax = (targetS + 80) / 0.65;
      const n = Math.ceil(uMax / DU);
      const px = new Float64Array(n + 1), py = new Float64Array(n + 1), pz = new Float64Array(n + 1), pc = new Float64Array(n + 1), ps = new Float64Array(n + 1);
      for (let k = 0; k <= n; k++) {
        const u = k * DU;
        px[k] = this._xOfU(u); pz[k] = -u; py[k] = this._eOfU(u);
        const xp = this._dxdu(u), xpp = this._d2xdu2(u);
        pc[k] = xpp / Math.pow(1 + xp * xp, 1.5);
        if (k > 0) ps[k] = ps[k - 1] + Math.hypot(px[k] - px[k - 1], pz[k] - pz[k - 1], py[k] - py[k - 1]);
      }
      const sEnd = ps[n], m = Math.floor(sEnd / DS);
      const sx = new Array(m + 1), sy = new Array(m + 1), sz = new Array(m + 1), stx = new Array(m + 1), stz = new Array(m + 1), sc = new Array(m + 1);
      let j = 0;
      for (let i = 0; i <= m; i++) {
        const s = i * DS;
        while (j < n - 1 && ps[j + 1] < s) j++;
        const t = ps[j + 1] > ps[j] ? (s - ps[j]) / (ps[j + 1] - ps[j]) : 0;
        const x = px[j] + (px[j + 1] - px[j]) * t, z = pz[j] + (pz[j + 1] - pz[j]) * t, y = py[j] + (py[j + 1] - py[j]) * t;
        let tx = (px[Math.min(n, j + 1)] - px[Math.max(0, j - 1)]) + (px[j + 1] - px[j]);
        let tz = (pz[Math.min(n, j + 1)] - pz[Math.max(0, j - 1)]) + (pz[j + 1] - pz[j]);
        const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
        sx[i] = x; sy[i] = y; sz[i] = z; stx[i] = tx; stz[i] = tz; sc[i] = pc[j] + (pc[j + 1] - pc[j]) * t;
      }
      this._sx = sx; this._sy = sy; this._sz = sz; this._stx = stx; this._stz = stz; this._sc = sc;
      this.builtS = m * DS;
      const nSeg = Math.floor(this.builtS / 20);
      this.segs.length = nSeg;
      for (let k = 0; k < nSeg; k++) this.segs[k] = { type: "curve", s0: k * 20, len: 20, biome: this.biomeAt(k * 20) };
    }

    _segAt(s) { return this.segs[Math.min(this.segs.length - 1, Math.max(0, Math.floor(s / 20)))] || null; }

    localAt(s) {
      if (s > this.builtS - 4) this._extendTable(s + 300);
      const DS = this.DS, N = this._sx.length - 1;
      if (s <= 0) {
        const tx = this._stx[0], tz = this._stz[0];
        return { cx: this._sx[0] + tx * s, cz: this._sz[0] + tz * s, tx, tz, rx: -tz, rz: tx, elev: this._sy[0] + (this._sy[1] - this._sy[0]) / DS * s, c: 0, seg: null };
      }
      const f = Math.min(N - 1, Math.max(0, s / DS)), i = Math.floor(f), t = f - i;
      let tx = this._stx[i] * (1 - t) + this._stx[i + 1] * t, tz = this._stz[i] * (1 - t) + this._stz[i + 1] * t;
      const tl = Math.hypot(tx, tz) || 1; tx /= tl; tz /= tl;
      return { cx: this._sx[i] + (this._sx[i + 1] - this._sx[i]) * t, cz: this._sz[i] + (this._sz[i + 1] - this._sz[i]) * t, tx, tz, rx: -tz, rz: tx, elev: this._sy[i] + (this._sy[i + 1] - this._sy[i]) * t, c: this._sc[i] * (1 - t) + this._sc[i + 1] * t, seg: this._segAt(s) };
    }

    point(s, x = 0, y = 0) {
      if (s > this.builtS - 2) this.ensure(s + 10);
      const L = this.localAt(s);
      return { x: L.cx + L.rx * x, y: L.elev + y, z: L.cz + L.rz * x, tx: L.tx, tz: L.tz, elev: L.elev, yaw: Math.atan2(-L.tx, -L.tz), yawPlusZ: Math.atan2(L.tx, L.tz) };
    }

    yawAt(s) { const L = this.localAt(s); return Math.atan2(-L.tx, -L.tz); }
    yawPlusZAt(s) { const L = this.localAt(s); return Math.atan2(L.tx, L.tz); }
    elevAt(s) { return this.localAt(s).elev; }
    curvatureAt(s) { return this.localAt(s).c; }

    biomeAt(s) {
      if (this.mode === "endless") return CH_BIOME[Math.floor(Math.max(0, s) / 640) % 5];
      return this.chapter;
    }
    biomeKeyAt(s) { return ZONE_KEYS[this.biomeAt(s)]; }

    inGap(s) {
      const gs = this.gaps;
      let lo = 0, hi = gs.length - 1;
      while (lo <= hi) {
        const m = (lo + hi) >> 1;
        if (s < gs[m].s0) hi = m - 1; else if (s >= gs[m].s1) lo = m + 1; else return true;
      }
      return false;
    }

    isClearZone(s, pad = 0) {
      for (const c of this.clears) if (s >= c.s0 - pad && s <= c.s1 + pad) return true;
      return false;
    }

    ensure(sMax) {
      if (sMax > this.builtS - 160) this._extendTable(sMax + 300);
      if (sMax > this.contentS) this._genContentUpTo(sMax + 120);
    }


    /* ---------- 关卡内容生成 ---------- */
    _bossStopNear(s, pad) {
      for (const b of this.bossStops) if (Math.abs(b.s - s) < pad) return b;
      return null;
    }

    _genContentUpTo(targetS) {
      const CHUNK = 40, R = this.rng;
      const startChunk = Math.floor(this.contentS / CHUNK);
      const endChunk = Math.floor(targetS / CHUNK);
      for (let c = startChunk; c <= endChunk; c++) {
        const cs = c * CHUNK;
        if (cs < 50) continue;
        const biome = this.biomeAt(cs + 20);

        // 牌坊：每章开始与每隔约 300m 一座
        const archKey = Math.round(cs / 80);
        if ((cs % 200 < CHUNK) || Math.abs(cs - 56) < 1) {
          const nearStop = this._bossStopNear(cs + 8, 18);
          if (!nearStop && !this.arches.some(a => Math.abs(a.s - (cs + 8)) < 50)) {
            const sArch = Math.round(cs + 8);
            // 不在弯中放牌坊（弯道里柱子外扩不美观）——找附近直道段中点
            const sPos = sArch + 4;
            if (Math.abs(this.curvatureAt(sPos)) < 0.03 && !this._bossStopNear(sPos, 16) && !this.inGap(sPos)) {
              this.arches.push({ s: sPos, text: ZONE_NAMES[biome], biome });
            }
          }
        }

        // Boss 战净空 ±30m 跳过障碍
        const stopAhead = this.bossStops.find(b => b.s > cs - CHUNK && b.s < cs + CHUNK * 2);
        if (stopAhead) {
          const clearS0 = stopAhead.s - 32, clearS1 = stopAhead.s + 26;
          if (!this.clears.some(z => z.s0 === clearS0)) this.clears.push({ s0: clearS0, s1: clearS1 });
        }

        // 判断是否完全在净空区内
        let freeS0 = cs, freeS1 = cs + CHUNK;
        for (const z of this.clears) {
          if (z.s1 <= freeS0 || z.s0 >= freeS1) continue;
          if (z.s0 <= cs + 4 && z.s1 >= cs + CHUNK - 4) { freeS0 = freeS1 = 0; break; }
          if (z.s0 > cs) freeS1 = Math.min(freeS1, z.s0 - 2);
          else freeS0 = Math.max(freeS0, z.s1 + 2);
        }
        if (freeS1 - freeS0 < 16) {
          // 剩余碎片空间只放一列晨露引导线
          if (freeS1 - freeS0 > 6) this._dewLine(freeS0 + 1, Math.min(freeS1 - 1, freeS0 + 14), 0, R);
          continue;
        }

        this._genRowPattern(freeS0, freeS1, biome, c, R);
      }
      this.contentS = Math.max(this.contentS, targetS + CHUNK);
      this.obstacles.sort((a, b) => a.s - b.s);
      this.pickups.sort((a, b) => a.s - b.s);
      this.gaps.sort((a, b) => a.s0 - b.s0);
    }

    _addObs(s, x, kind, extra = {}) {
      // 防止与其他障碍重叠
      for (const o of this.obstacles) {
        if (Math.abs(o.s - s) < 2.6 && Math.abs(o.x - x) < 1.2) return null;
      }
      for (const g of this.gaps) {
        if (kind !== 'B' && s > g.s0 - 2.4 && s < g.s1 + 2.4) return null;
      }
      const o = Object.assign({ id: this.nextId++, s: +s.toFixed(3), x, kind, dead: false, smashT: 0, hitDone: false, nearDone: false }, extra);
      this.obstacles.push(o);
      return o;
    }

    _addPick(kind, s, x, y = 1.05, extra = {}) {
      if (kind === 'dew') {
        // 避开障碍内部
        for (const o of this.obstacles) {
          if (Math.abs(o.s - s) < 1.4 && Math.abs(o.x - x) < 1.05 && o.kind === 'X' && y < 3.2) return null;
          if (Math.abs(o.s - s) < 1.4 && Math.abs(o.x - x) < 1.05 && o.kind === 'R' && y > 1.1 && y < 2.8) return null;
        }
      }
      const p = Object.assign({ id: this.nextId++, s: +s.toFixed(3), x, y, kind, dead: false, flyX: null, flyS: null, flyY: null }, extra);
      this.pickups.push(p);
      return p;
    }

    _dewLine(s0, s1, x, R, y = 1.0) {
      const n = Math.max(2, Math.floor((s1 - s0) / 3.2));
      for (let i = 0; i <= n; i++) this._addPick('dew', s0 + (s1 - s0) * i / n, x, typeof y === 'function' ? y(i / n) : y);
    }

    /* 生成一段公平可通行的障碍编排：
       维护「可达车道集合」across 上一行 -> 当前行，确保 3 车道里总有至少一条可解路径 */
    _genRowPattern(sA, sB, biome, chunkIdx, R) {
      const L = this.LANE;
      const diff = Math.min(1, sA / 2400); // 难度随里程上升
      let s = Math.max(sA + 4, sB - 38) + R() * 4;
      const usableEnd = sB - 5;
      const roll = R();

      // 偶发断崖 + 弹簧/飞跃露珠抛物线
      if (roll < 0.16 && s + 26 < usableEnd && !this.gaps.some(g => Math.abs(g.s0 - s) < 40)) {
        const gapLen = 5.4 + R() * 2.4;
        const s0 = s + 3, s1 = s0 + gapLen;
        // 断崖只放在直道或缓弯，且断崖两侧必须平整（不压 Boss 区）
        if (!this._bossStopNear(s0, 28)) {
          this.gaps.push({ s0, s1 });
          this.clears.push({ s0: s0 - 9, s1: s1 + 9 });
          for (let i = this.obstacles.length - 1; i >= 0; i--) {
            const ob = this.obstacles[i];
            if (ob.s > s0 - 11.5 && ob.s < s1 + 11 && ob.kind !== "B") this.obstacles.splice(i, 1);
          }
          // 断崖前的引跳晨露抛物线（告诉玩家这里该跳！）
          for (let i = 0; i < 11; i++) {
            const u = i / 10, ss = s0 - 6 + u * (gapLen + 12);
            const yy = 1.0 + Math.sin(u * Math.PI) * 3.1;
            this._addPick('dew', ss, 0, yy);
          }
          if (R() < .45) this._addObs(s0 - 5, 0, 'S');
          s = s1 + 14;
        }
      }

      // 生成 3~6 行障碍行，行距 >= 15m（在 20m/s 下约 0.75s 一次决策，宽松公平）
      let rows = 0;
      while (s < usableEnd && rows < 7) {
        rows++;
        const laneShiftGap = 13.5 + (1 - diff) * 4.5 + R() * 4.5;
        const pattern = R();
        // 本行设计：最多封 2 条车道，或给 1 条完全空的车道 + 1 条可跳/可滚的副车道
        const freeLane = Math.floor(R() * 3) - 1;
        const pType = pattern;
        if (pType < 0.28) {
          // 单行单个障碍 + 露珠引路
          const l = (Math.floor(R() * 3) - 1) * L, kind = R() < .5 ? 'J' : 'R';
          const o = this._addObs(s, l, kind);
          if (kind === 'J') for (let k = 0; k < 5; k++) this._addPick('dew', s - 4 + k * 2, l, 1.0 + Math.sin(k / 4 * Math.PI) * 2.25);
          else this._dewLine(s - 4, s + 4, l, R, 0.55);
          const otherL = l === -L ? L : -L;
          this._dewLine(s - 6, s + 6, otherL, R);
        } else if (pType < 0.56) {
          // 双车道受阻（一 J 一 R 或两 J），第三车道全通
          const others = [-1, 0, 1].filter(v => v !== freeLane);
          for (const ll of others) {
            const k = R() < .55 ? 'J' : R() < .75 ? 'R' : 'X';
            this._addObs(s, ll * L, k);
          }
          this._dewLine(s - 7, s + 8, freeLane * L, R);
        } else if (pType < 0.72) {
          // 三车道全是低栏 J（全路跳跃大狂欢）+ 空中露珠弧
          const airborneJ = R() < .45;
          for (const ll of [-1, 0, 1]) this._addObs(s, ll * L, airborneJ ? 'R' : 'J');
          const focus = (Math.floor(R() * 3) - 1) * L;
          if (!airborneJ) {
            for (let k = 0; k < 9; k++) { const u = k / 8; this._addPick('dew', s - 6.5 + u * 13, focus, 1.0 + Math.sin(u * Math.PI) * 2.45); }
          } else {
            this._dewLine(s - 5, s + 5, focus, R, 0.55);
          }
        } else if (pType < 0.86) {
          // 弹簧大跳台！起跳后 9 米高空俯冲吃露珠大弧线
          const sl = (Math.floor(R() * 3) - 1) * L;
          this._addObs(s, sl, 'S');
          for (const ll of [-1, 0, 1]) if (ll * L !== sl && R() < .7) this._addObs(s + 6, ll * L, 'X');
          for (let k = 0; k < 12; k++) {
            const u = k / 11, ss = s + 1.5 + u * 26, yy = 1.1 + Math.sin(u * Math.PI) * 7.2;
            this._addPick('dew', ss, sl, yy);
          }
          if (R() < .5) this._addPick(R() < .5 ? 'shield' : 'bigdew', s + 14.5, sl, 8.2);
          s += 40;
        } else {
          // 风环加速门 + 后方冲刺露珠直道
          const bl = (Math.floor(R() * 3) - 1) * L;
          this._addObs(s, bl, 'B');
          this._dewLine(s + 2, s + 24, bl, R, 1.2);
          for (const ll of [-1, 0, 1]) if (ll * L !== bl && R() < .6) this._addObs(s + 4, ll * L, R() < .5 ? 'J' : 'X');
          s += 32;
        }

        // 稀有道具：护盾 / 磁石 / 破风羽
        if (R() < 0.11) {
          const kinds = ['shield', 'magnet', 'dash'];
          this._addPick(kinds[Math.floor(R() * 3)], s + 3, (Math.floor(R() * 3) - 1) * L, 1.15);
        }
        // 字牌「飞」「鸟」「和」「蝉」：每章靠后位置规律出现（每 230m 一枚，按顺序拼合触发狂潮）
        const charIdx = Math.floor(s / 230);
        if (s >= 120 && s - charIdx * 230 < 24 && !this._charSpawnedAt(charIdx)) {
          const ch = ['飞', '鸟', '和', '蝉'][charIdx % 4];
          this._addPick('char', s + 1.5, freeLane * L, 1.35, { ch });
          this._spawnedChars = this._spawnedChars || new Set();
          this._spawnedChars.add(charIdx);
        }

        s += laneShiftGap;
      }
    }

    _charSpawnedAt(idx) { return !!(this._spawnedChars && this._spawnedChars.has(idx)); }

    /* 供公平性测试/AI 自动驾驶查询 s 附近障碍 */
    obstaclesNear(s0, s1) {
      const out = [];
      for (const o of this.obstacles) {
        if (o.s < s0 - 2) continue;
        if (o.s > s1 + 2) break;
        out.push(o);
      }
      return out;
    }

    dispose() { /* 纯数据，无 GPU 资源 */ }
  }

  function defaultBossStops(mode, ch) {
    const stops = [];
    const pids = (G.CHAPTER_PUZZLES && G.CHAPTER_PUZZLES[ch]) || ['ch1_1', 'ch1_2', 'ch1_3'];
    if (mode === 'story') {
      const ss = [300, 620, 940];
      for (let i = 0; i < 3; i++) {
        const pid = pids[i], pz = G.PUZZLES && G.PUZZLES[pid];
        stops.push({ s: ss[i], id: pz ? pz.boss : ['leaf_mantis', 'bamboo_rat', 'mantis_lord'][i], kind: i < 2 ? 'mini' : 'boss', puzzleId: pid, chapter: ch, index: i });
      }
    } else {
      // 无尽模式：所有 15 位 Boss 车轮战，每 300m 一位
      for (let i = 0; i < 60; i++) {
        const b = G.BOSS_LIST ? G.BOSS_LIST[i % G.BOSS_LIST.length] : null;
        stops.push({ s: 290 + i * 300, id: b ? b.id : 'leaf_mantis', kind: b && b.kind === 'boss' ? 'boss' : 'mini', puzzleId: b ? b.puzzle : 'ch1_1', chapter: b ? b.chapter : 0, index: i });
      }
    }
    return stops;
  }

  G.Track = Track;
  if (typeof module !== 'undefined' && module.exports) module.exports = { Track };
})();
