'use strict';
/* run.js — 纯规则仿真（不碰 Three/DOM）：弯道坐标积分、障碍排法、鱼群/四字/跳台/顺风、连击狂潮、巨浪追击、三心与护盾。
   事件推入 this.events，字段一律不用 t（t 留给外部秒数）。 */
(() => {
  const CFG = G.CFG, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  class Track {
    constructor() {
      this._x = [0]; this._z = [0]; this._theta = [0]; this._DS = 1;
      this._extend(2000);
    }
    _thetaAt(s) {
      return 0.0024 * 95 * (1 - Math.cos(s / 95))
        + 0.0015 * 53 * (Math.cos(1.3) - Math.cos(s / 53 + 1.3))
        + 0.0011 * 170 * (Math.cos(0.4) - Math.cos(s / 170 + 0.4));
    }
    _extend(maxS) {
      let i = this._x.length - 1;
      while (i * this._DS < maxS) {
        const s0 = i * this._DS, s1 = (i + 1) * this._DS, sm = (s0 + s1) * .5;
        const th = this._thetaAt(sm);
        const tx = Math.sin(th), tz = -Math.cos(th);
        this._x.push(this._x[i] + tx * this._DS);
        this._z.push(this._z[i] + tz * this._DS);
        this._theta.push(this._thetaAt(s1));
        i++;
      }
    }
    localAt(s) {
      if (s > (this._x.length - 8) * this._DS) this._extend(s + 800);
      const f = s / this._DS, i = Math.max(0, Math.min(this._x.length - 2, Math.floor(f))), t = clamp(f - i, -2, 2);
      const cx = this._x[i] + (this._x[i + 1] - this._x[i]) * t;
      const cz = this._z[i] + (this._z[i + 1] - this._z[i]) * t;
      const th = this._theta[i] + (this._theta[i + 1] - this._theta[i]) * clamp(t, 0, 1);
      const tx = Math.sin(th), tz = -Math.cos(th);
      return { cx, cz, tx, tz, rx: -tz, rz: tx, th };
    }
    point(s, x = 0, y = 0) {
      const L = this.localAt(s);
      return { x: L.cx + L.rx * x, y: y, z: L.cz + L.rz * x, tx: L.tx, tz: L.tz, yaw: Math.atan2(-L.tx, -L.tz) };
    }
    yawAt(s) { return this._thetaAt(s) * -1 + 0; }
  }

  class RunSim {
    constructor(opt = {}) {
      this.track = new Track();
      this.startZone = clamp(opt.zone || 0, 0, 3);
      this.reset(this.startZone, opt.seed || 20261224);
    }

    reset(zone = this.startZone, seed = (Date.now() & 0xffffff)) {
      this.seed = seed >>> 0 || 1;
      let s0 = this.seed + 0x6D2B79F5 | 0;
      this.rng = () => {
        s0 = s0 + 0x6D2B79F5 | 0;
        let t = Math.imul(s0 ^ s0 >>> 15, 1 | s0);
        t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
        return ((t ^ t >>> 14) >>> 0) / 4294967296;
      };
      this.startZone = zone;
      this.s = 0; this.time = 0; this.distTotal = 0;
      this.speed = CFG.V0;
      this.lane = 0; this.lanePos = 0; this.x = 0; this.lean = 0;
      this.y = 0; this.vy = 0; this.grounded = true;
      this.jumps = 0; this.gliding = false; this.jumpHeld = false;
      this.slideT = 0; this.diveT = 0; this.flyT = -1; this.flying = false;
      this.surgeT = 0; this.feverT = 0; this.invulnT = 0; this.stumbleT = 0;
      this.shield = false; this.hp = 3; this.maxHp = 3;
      this.score = 0; this.fish = 0; this.combo = 0; this.comboT = 0; this.mult = 1; this.maxMult = 1;
      this.smashes = 0; this.flawless = true;
      this.glyphs = [false, false, false, false]; this.glyphCount = 0; this.glyphSeq = 0;
      this.zone = zone; this.zonePrev = zone; this.zoneBlend = 1;
      this.surgeOn = false; this.surgeTimer = 0; this.waveGap = 38; this.nextSurgeS = CFG.SURGE_FIRST;
      this.dead = false; this.deathReason = '';
      this.items = []; this.events = []; this._id = 1;
      this.nextObsS = 46;
      this.nextGlyphS = 72;
      this.nextBubbleS = 210;
      this._spawnUntil(380);
      return this;
    }

    _push(type, s, lane, extra = {}) {
      const e = Object.assign({ id: this._id++, type, s, lane, x: lane * CFG.LANE, taken: false, hit: false, passed: false }, extra);
      this.items.push(e);
      return e;
    }
    _fishLine(s0, lane, n, gap = 3.0, y0 = 1.15) {
      for (let i = 0; i < n; i++) this._push('fish', s0 + i * gap, lane, { y: y0 + Math.sin(i * .5) * .12 });
    }
    _fishArc(s0, lane, span, peak, n = 11, y0 = 1.0) {
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), y = y0 + 4 * peak * u * (1 - u);
        this._push('fish', s0 + u * span, lane, { y });
      }
    }

    _spawnUntil(sMax) {
      while (this.nextObsS < sMax) {
        const s = this.nextObsS, r = this.rng, diff = clamp(s / 1900, 0, 1);
        const gapM = CFG.LANE * 0; // clarity marker: gap computed in metres below
        void gapM;
        const lanes = [-1, 0, 1];
        const shuffled = lanes.slice().sort(() => r() - .5);
        // 跳台专属段落：前后留足跑道，空中铺满鱼弧
        if (r() < 0.11 && s > 60) {
          const L = r() < .5 ? -1 : r() < .5 ? 0 : 1;
          this._push('ramp', s, L, { w: 1.9 });
          this._fishArc(s + 2.5, L, 50, 10.2, 15, 1.6);
          this._fishLine(s + 58, L, 5, 3.4);
          this.nextObsS = s + 76 + r() * 14;
          continue;
        }
        // 顺风加速带 + 鱼线
        if (r() < 0.13) {
          const L = shuffled[0];
          this._push('wind', s, L);
          this._fishLine(s + 4, L, 12, 3.1, 1.25);
          const B = shuffled[1];
          this._push('jump', s + 16, B);
          this._fishArc(s + 9, B, 14, 1.8, 7);
          this.nextObsS = s + 44 + r() * 12;
          continue;
        }
        const roll = r();
        const sp = 16.5 + this._speedAt(s) * .36 + diff * 5;
        if (roll < 0.22) {
          // 单车道方块障碍 + 另一车道矮栏可跳
          this._push('block', s, shuffled[0]);
          if (diff > .25) this._push(r() < .5 ? 'jump' : 'slide', s, shuffled[1]);
          this._fishLine(s - 5, shuffled[2], 7, 2.7);
          this.nextObsS = s + sp;
        } else if (roll < 0.40) {
          // 全车道跳栏排（留一条可平跑的车道）
          const open = shuffled[0];
          for (const L of lanes) if (L !== open || r() < .45) this._push('jump', s, L);
          this._fishArc(s - 8, open, 16, 1.9, 9, 1.0);
          if (diff > .45) this._push('jump', s + sp * .8, open);
          this.nextObsS = s + sp * (diff > .45 ? 1.6 : 1.12);
        } else if (roll < 0.56) {
          // 滑行车道横幅
          const open = shuffled[0];
          for (const L of lanes) if (L !== open) this._push('slide', s, L);
          this._fishLine(s - 4, open, 7, 2.4, 0.95);
          this._fishLine(s - 2, shuffled[1], 4, 2.2, 0.55);
          this.nextObsS = s + sp * 1.08;
        } else if (roll < 0.70) {
          // 潮水坑：两条车道水洼，一条安全；鱼弧引导跳跃
          const open = shuffled[0];
          for (const L of lanes) if (L !== open) this._push('gap', s + 1.6, L, { len: 3.4 });
          this._fishLine(s - 3, open, 6, 2.6);
          this._fishArc(s - 4, shuffled[1], 12, 1.6, 7, 0.8);
          this.nextObsS = s + sp + 6;
        } else if (roll < 0.83) {
          // 横着跑的招潮蟹（会走动、可踩）
          this._push('crab', s, 0, { phase: r() * 6.28, speed: 1.6 + diff * 1.3 });
          this._fishLine(s - 4, shuffled[0], 6, 2.8);
          if (diff > .4) this._push('block', s + sp * .62, shuffled[1]);
          this.nextObsS = s + sp * 1.15;
        } else {
          // 风车阵式组合：三个错落障碍
          this._push('block', s, shuffled[0]);
          this._push('jump', s + sp * .42, shuffled[1]);
          this._push('slide', s + sp * .84, shuffled[0]);
          this._fishArc(s + sp * .2, shuffled[1], 15, 1.7, 8, 1.0);
          this._fishLine(s + sp * .55, shuffled[2], 6, 2.6);
          this.nextObsS = s + sp * 1.55;
        }

        // 四字信物：每隔 GLYPH_EVERY 米在可行车道上发一枚（带光圈，指引清晰）
        if (s > this.nextGlyphS) {
          const gLane = shuffled[2];
          this._push('glyph', s + 8, gLane, { charIdx: this.glyphSeq % 4 });
          this.glyphSeq++;
          this.nextGlyphS = s + CFG.GLYPH_EVERY;
        }
        // 泡泡护盾
        if (s > this.nextBubbleS) {
          this._push('bubble', s + 14, shuffled[2], { y: 1.4 });
          this.nextBubbleS = s + 230 + r() * 60;
        }
        // 海螺珍珠（高分奖励）
        if (r() < .55) this._push('conch', s + sp * .5, shuffled[2], { y: 1.35 });
      }
    }

    _speedAt(s) { return CFG.V0 + (CFG.VMAX - CFG.V0) * (1 - Math.exp(-s / (CFG.V_DIST * .45))); }

    laneMove(dir) {
      if (this.dead) return;
      const nl = clamp(this.lane + dir, -1, 1);
      if (nl !== this.lane) {
        this.lane = nl;
        this.events.push({ type: 'lane', dir, lane: this.lane });
      }
    }
    jump() {
      if (this.dead) return;
      this.jumpHeld = true;
      if (this.grounded) {
        this.vy = CFG.JUMP_V; this.y = Math.max(this.y, .01); this.grounded = false;
        this.jumps = 1; this.gliding = false; this.slideT = 0;
        this.events.push({ type: 'jump', double: false });
      } else if (this.flying && this.flyT > .55) {
        // 翱翔段轻点保持滑翔姿态
        this.gliding = true;
        this.events.push({ type: 'glideOn' });
      } else if (this.jumps === 1 && this.vy < CFG.JUMP_V * .75) {
        this.vy = Math.max(this.vy, CFG.FLAP_V); this.jumps = 2;
        this.events.push({ type: 'jump', double: true });
      } else if (this.vy < 2.5) {
        this.gliding = true;
        this.events.push({ type: 'glideOn' });
      }
    }
    releaseJump() { this.jumpHeld = false; if (!this.flying) this.gliding = false; }

    slide() {
      if (this.dead) return;
      this.gliding = false; this.flying = false; this.flyT = -1;
      if (!this.grounded) {
        this.vy = CFG.DIVE_V; this.diveT = .35; this.jumpHeld = false;
        this.events.push({ type: 'dive' });
      } else if (this.slideT <= .08) {
        this.slideT = CFG.SLIDE_T;
        this.events.push({ type: 'slide' });
      }
    }

    get heroH() { return this.slideT > 0 ? CFG.SLIDE_H : CFG.NORMAL_H; }
    get mighty() { return this.feverT > 0 || this.surgeT > 0 || this.diveT > .1; }

    _smash(e) {
      e.taken = true; e.hit = true;
      this.smashes++;
      const pts = Math.round(40 * this.mult);
      this.score += pts;
      this.events.push({ type: 'smash', kind: e.type, x: e.x, y: Math.max(this.y + 1, 1), s: e.s, score: pts });
    }

    _hurt(reason, e) {
      if (this.invulnT > 0 || this.feverT > 0) return;
      if (this.shield) {
        this.shield = false; this.invulnT = 1.0;
        this.events.push({ type: 'shieldBreak', kind: reason, x: this.x, y: this.y + 1 });
        return;
      }
      this.hp--; this.flawless = false; this.invulnT = CFG.INVULN_T; this.stumbleT = .55;
      this.combo = 0; this.mult = 1; this.comboT = 0;
      this.speed = Math.max(CFG.V0 * .7, this.speed * .72);
      if (this.surgeOn) this.waveGap = Math.max(4, this.waveGap - 8.5);
      this.events.push({ type: 'hit', kind: reason, x: this.x, y: this.y + 1, hp: this.hp });
      if (this.hp <= 0) {
        this.dead = true; this.deathReason = reason;
        this.events.push({ type: 'over', reason });
      }
    }

    step(dt) {
      if (this.dead) { this.time += dt; return; }
      this.time += dt;
      this.events.length = 0;

      // 平滑换道
      const k = 1 - Math.exp(-CFG.LANE_SPEED * dt);
      const prevPos = this.lanePos;
      this.lanePos += (this.lane - this.lanePos) * k;
      this.x = this.lanePos * CFG.LANE;
      this.lean = clamp((this.lane - this.lanePos) * 1.4 + (this.lanePos - prevPos) / Math.max(dt, 1e-4) * .09, -1, 1);

      if (this.invulnT > 0) this.invulnT -= dt;
      if (this.slideT > 0) this.slideT = Math.max(0, this.slideT - dt);
      if (this.stumbleT > 0) this.stumbleT = Math.max(0, this.stumbleT - dt);
      if (this.diveT > 0) this.diveT = Math.max(0, this.diveT - dt);
      if (this.surgeT > 0) this.surgeT = Math.max(0, this.surgeT - dt);
      if (this.comboT > 0) {
        this.comboT -= dt;
        if (this.comboT <= 0) { this.combo = 0; this.mult = 1; }
      }

      // 四字狂潮计时
      if (this.feverT > 0) {
        this.feverT = Math.max(0, this.feverT - dt);
        if (this.feverT === 0) {
          this.glyphs = [false, false, false, false];
          this.glyphSeq = Math.ceil(this.glyphSeq / 4) * 4;
          this.events.push({ type: 'feverEnd' });
        }
      }

      // 海区推进与平滑过渡
      const zIdx = (this.startZone + Math.floor(this.s / CFG.ZONE_LEN)) % 4;
      if (zIdx !== this.zone) {
        this.zonePrev = this.zone; this.zone = zIdx; this.zoneBlend = 0;
        this.events.push({ type: 'zone', zone: zIdx });
      }
      if (this.zoneBlend < 1) this.zoneBlend = Math.min(1, this.zoneBlend + dt / 3.2);

      // 目标速度
      const baseV = this._speedAt(this.s);
      let targetV = baseV;
      if (this.feverT > 0) targetV *= CFG.FEVER_SPEED;
      if (this.surgeT > 0) targetV *= 1.28;
      if (this.stumbleT > 0) targetV *= .78;
      if (this.surgeOn) targetV = Math.max(targetV, baseV * 1.06);
      this.speed += (targetV - this.speed) * Math.min(1, dt * (this.stumbleT > 0 ? 6 : 2.8));

      // 巨浪追击
      if (!this.surgeOn && this.s >= this.nextSurgeS) {
        this.surgeOn = true; this.surgeTimer = CFG.SURGE_LEN_T; this.waveGap = Math.max(this.waveGap, 30);
        this.events.push({ type: 'surgeStart' });
      }
      if (this.surgeOn) {
        this.surgeTimer -= dt;
        // 干净快跑会把浪甩开；失误减速时浪才会追上来
        const baseV = this._speedAt(this.s);
        const chaseV = baseV * .96 + (this.stumbleT > 0 ? 11 : 0) + (this.y < .2 && this.slideT > 0 ? 1.5 : 0);
        this.waveGap += (this.speed - chaseV) * dt;
        this.waveGap = clamp(this.waveGap, 3, 58);
        if (this.waveGap < 3.2) {
          this.waveGap = 46;
          this._hurt('wave');
          if (this.hp <= 0) return;
          this.events.push({ type: 'waveHit' });
        }
        if (this.surgeTimer <= 0) {
          this.surgeOn = false; this.nextSurgeS = this.s + CFG.SURGE_EVERY;
          this.events.push({ type: 'surgeEnd' });
        }
      }

      const s0 = this.s, ds = this.speed * dt, s1 = s0 + ds;
      this.s = s1;
      this.score += ds * 1.1 * this.mult * (this.feverT > 0 ? 2 : 1);
      this._spawnUntil(s1 + 380);

      // 竖直物理：跳台翱翔 / 滑翔 / 重力
      if (this.flying) {
        this.flyT += dt;
        const g = this.flyT < CFG.FLY_MIN_T ? CFG.FLY_G : (this.jumpHeld ? 12.5 : CFG.GRAVITY * .85);
        this.vy -= g * dt;
        if (!this.jumpHeld && this.vy < -5) this.vy = Math.max(this.vy, -9.5); // 落下时仍带翼缓降
        this.y += this.vy * dt;
        if (this.y <= 0) {
          this.y = 0; this.vy = 0; this.grounded = true; this.flying = false; this.flyT = -1; this.gliding = false; this.jumps = 0;
          this.events.push({ type: 'land', impact: 1.2, big: true });
        }
      } else if (!this.grounded) {
        if (this.gliding && this.jumpHeld && this.vy < 3.2) {
          this.vy -= CFG.GLIDE_G * dt;
          if (this.vy < CFG.GLIDE_FALL) this.vy = CFG.GLIDE_FALL;
        } else {
          this.vy -= CFG.GRAVITY * dt;
          if (this.diveT > 0) this.vy = CFG.DIVE_V;
        }
        this.y += this.vy * dt;
        if (this.y <= 0) {
          const impact = clamp(-this.vy / 22, .2, 1.5);
          this.y = 0; this.vy = 0; this.grounded = true; this.gliding = false; this.jumps = 0;
          this.events.push({ type: 'land', impact, big: false });
        }
      }

      // 交互判定
      const magnetR = this.feverT > 0 ? 5.2 : 1.55;
      for (let i = this.items.length - 1; i >= 0; i--) {
        const e = this.items[i];
        if (e.s < this.s - 32 || ((e.taken || e.hit) && e.s < this.s - 3)) { this.items.splice(i, 1); continue; }
        if (e.taken || e.hit) continue;
        if (e.s > this.s + 26) continue;
        const dsE = e.s - this.s;

        if (e.type === 'fish' || e.type === 'conch' || e.type === 'glyph' || e.type === 'bubble') {
          let ex = e.lane * CFG.LANE;
          const ey = e.y || 1.15;
          if (this.feverT > 0 && e.type === 'fish' && dsE > -2 && dsE < 16) {
            e.mag = Math.min(1, (e.mag || 0) + dt * 5);
          }
          const reach = e.type === 'fish' && this.feverT > 0 ? (dsE < 16 ? 5.2 : magnetR) : e.type === 'glyph' ? 2.4 : magnetR;
          if (Math.abs(dsE) < (e.type === 'fish' ? 1.5 + (e.mag || 0) * 3 : 1.2) && Math.abs(ex - this.x) < reach && ey > this.y - 1.2 && ey < this.y + this.heroH + .9) {
            e.taken = true;
            if (e.type === 'fish') {
              this.fish++; this.combo++; this.comboT = CFG.COMBO_T;
              let m = 1;
              for (let c = CFG.COMBO.length - 1; c >= 0; c--) if (this.combo >= CFG.COMBO[c]) { m = c + 1; break; }
              const up = m > this.mult;
              this.mult = m; this.maxMult = Math.max(this.maxMult, m);
              const pts = (this.feverT > 0 ? 20 : 10) * this.mult;
              this.score += pts;
              this.events.push({ type: 'fish', x: ex, y: ey, mult: this.mult, combo: this.combo, up, score: pts });
            } else if (e.type === 'conch') {
              this.score += 80 * this.mult; this.combo += 3; this.comboT = CFG.COMBO_T;
              this.events.push({ type: 'conch', x: ex, y: ey, score: 80 * this.mult });
            } else if (e.type === 'glyph') {
              const ci = e.charIdx;
              this.glyphs[ci] = true;
              this.score += 120;
              this.events.push({ type: 'glyph', charIdx: ci, x: ex, y: ey });
              if (this.glyphs.every(Boolean) && this.feverT <= 0) {
                this.feverT = CFG.FEVER_T;
                this.shield = true;
                this.events.push({ type: 'fever' });
              }
            } else if (e.type === 'bubble') {
              this.shield = true;
              this.events.push({ type: 'shieldUp' });
            }
          }
          continue;
        }

        if (e.type === 'wind') {
          if (Math.abs(dsE) < 1.6 && Math.abs(e.x - this.x) < 1.5 && this.y < 1.6) {
            e.taken = true; this.surgeT = CFG.SURGE_T;
            this.events.push({ type: 'wind' });
          }
          continue;
        }

        if (e.type === 'ramp') {
          if (!e.used && dsE <= .6 && dsE > -1.4 && Math.abs(e.x - this.x) < 1.5 && this.y < 1.6) {
            e.used = true;
            this.vy = CFG.SPRING_V; this.y = Math.max(this.y, .05); this.grounded = false;
            this.flying = true; this.flyT = 0; this.gliding = true; this.slideT = 0;
            this.events.push({ type: 'ramp' });
          }
          continue;
        }

        // 障碍：横向重叠（螃蟹会移动）
        let ex = e.x;
        if (e.type === 'crab') ex = Math.sin(this.time * e.speed + e.phase) * CFG.LANE;
        const halfW = e.type === 'gap' ? 1.12 : 1.02;
        if (Math.abs(ex - this.x) >= halfW) {
          // 贴身擦过奖励
          if (!e.passed && dsE < -1.2 && dsE > -3 && (e.type === 'block' || e.type === 'jump') && Math.abs(ex - this.x) < halfW + .85) {
            e.passed = true;
            this.score += 25;
            this.events.push({ type: 'near', score: 25 });
          }
          continue;
        }
        if (dsE < -2.4 || dsE > 1.5) {
          if (dsE < -1.2) e.passed = true;
          continue;
        }

        // 已重叠：判断竖直与种类
        if (this.feverT > 0 || (this.surgeT > 0 && (e.type === 'jump' || e.type === 'slide' || e.type === 'crab'))) {
          if (e.type !== 'gap') { this._smash(e); continue; }
        }

        let hit = false;
        if (e.type === 'jump' || e.type === 'crab') {
          const topH = e.type === 'crab' ? .88 : 1.06;
          if (e.type === 'crab' && this.vy < -1 && this.y > .62) {
            e.taken = true; e.hit = true;
            this.vy = 14.2; this.y = Math.max(this.y, 1.05); this.grounded = false; this.jumps = 1;
            this.score += 90 * this.mult;
            this.events.push({ type: 'crabStomp', x: ex, score: 90 * this.mult });
            continue;
          }
          if (this.y < topH) hit = true;
        } else if (e.type === 'slide') {
          if (this.y + this.heroH > 1.34 && this.y < 2.6) hit = true;
        } else if (e.type === 'block') {
          if (this.y < 2.62) hit = true;
        } else if (e.type === 'gap') {
          if (dsE > -1.55 && dsE < 1.55 && this.y < .32) {
            // 掉进水洼：扣心并弹到水洼对岸
            e.taken = true;
            this.s = e.s + 2.0; this.y = .35; this.vy = 5.5; this.grounded = false; this.flying = false;
            this._hurt('gap', e);
            continue;
          }
        }
        if (hit) {
          e.hit = true;
          if (e.type !== 'crab') e.passed = true;
          this._hurt(e.type, e);
          if (this.dead) return;
        }
      }

      // 保底鱼线：长时间没吃鱼时，在当前车道的安全空档撒一小串鱼，保证节奏
      if (Math.floor(s0 / 48) !== Math.floor(s1 / 48)) {
        const L = this.lane;
        let free = true;
        for (const e of this.items) {
          if (e.taken || e.type === 'fish' || e.type === 'glyph' || e.type === 'conch' || e.type === 'bubble') continue;
          if (e.s > s1 + 18 && e.s < s1 + 46 && Math.abs(e.lane - L) < .2 && e.type !== 'jump' && e.type !== 'slide') { free = false; break; }
        }
        if (free) this._fishLine(s1 + 24, L, 6, 3.0);
      }
    }

    seek(targetS) {
      this.s = Math.max(0, targetS);
      this.items.length = 0;
      this.nextObsS = this.s + 42;
      this.nextGlyphS = this.s + 46;
      this.nextBubbleS = this.s + 110;
      this.nextSurgeS = Math.max(this.nextSurgeS, this.s + 120);
      this._spawnUntil(this.s + 380);
    }

    advance(seconds, botFn = null) {
      const n = Math.max(0, Math.round(seconds * 120));
      const dt = 1 / 120;
      for (let i = 0; i < n && !this.dead; i++) {
        if (botFn) botFn(this, dt);
        this.step(dt);
        this.events.length = 0;
      }
    }
  }

  G.Track = Track;
  G.RunSim = RunSim;
})();
