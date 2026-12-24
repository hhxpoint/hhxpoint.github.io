'use strict';
/* run.js — 纯 JS 跑酷模拟（零 THREE / DOM 依赖；浏览器主循环与 Node 公平性机器人共用同一份逻辑）
   坐标：s = 沿跑道中心线里程（米），x = 横向偏移（米，右为正），y = 离路面高度（米，路面顶为 0）。 */
(() => {
  const ROOT = typeof window !== 'undefined' ? window : globalThis;
  const G = ROOT.G = ROOT.G || {};

  const COMBO_TITLES = ['微风', '清啼', '穿林', '破竹', '裂石', '惊鸿', '绕梁', '万蝉朝鸣'];
  const COMBO_MULTS = [1, 1.5, 2, 2.5, 3, 4, 5, 6];
  const CHARS = ['飞', '鸟', '和', '蝉'];

  // Boss 追击招式风格映射
  const BOSS_STYLE = {
    leaf_mantis: 'blade', mantis_lord: 'blade', mantis_king: 'blade',
    frog_drummer: 'wave', frog_king: 'wave',
    bamboo_rat: 'strike', scarecrow: 'strike', pinwheel_spirit: 'strike',
    heron_fisher: 'mixLW', stone_turtle: 'mixSW', bird_elder: 'mixWS',
    lantern_imp: 'strike', spider_sprite: 'mixSW', serpent_witch: 'mixWS',
    thunder_bird: 'blade', style: null,
  };

  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const easeOutCubic = t => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  class RunSim {
    constructor(opts = {}) {
      this.CFG = G.CFG;
      this.mode = opts.mode || 'story';
      this.chapter = opts.chapter || 0;
      this.track = opts.track || new G.Track({ mode: this.mode, chapter: this.chapter, seed: opts.seed || ((Date.now() & 0xffffff) ^ 0x5f37) });
      this.onEvent = opts.onEvent || null;

      this.s = 0; this.prevS = 0; this.x = 0; this.prevX = 0; this.laneVel = 0;
      this.lane = 0; this.laneFromX = 0; this.laneT = 1;
      this.y = 0; this.vy = 0; this.ground = true; this.coyoteT = 0; this.jumps = 0;
      this.gliding = false; this.diving = false; this.rolling = false; this.rollT = 0;
      this.jumpHeld = false;

      this.baseSpeed = this.CFG.V0; this.speed = this.CFG.V0;
      this.surgeT = 0; this.dashT = 0; this.magnetT = 0; this.feverT = 0; this.feverBar = 0; this.feverCount = 0;
      this.shield = false; this.invT = 0; this.hitSlowT = 0;

      this.hearts = opts.hearts || 3; this.maxHearts = 3;
      this.dead = false; this.usedRevive = false;
      this.frozen = false; this.time = 0; this.runTime = 0;

      this.combo = 0; this.maxCombo = 0; this.comboTimer = 0; this.comboIdx = 0;
      this.dew = 0; this.score = 0; this.charProgress = 0;
      this.smashCount = 0; this.nearCount = 0; this.jumpCount = 0;

      this.bossStops = this.track.bossStops;
      this.nextBossIdx = 0;
      this.bossActive = null;
      this.attacks = [];             // 动态 Boss 追击攻击
      this.defeated = new Set(opts.defeated || []);
      this.skipped = new Set();
      this.winTimer = -1;            // >=0 表示章节通关庆祝倒计时
      this.storyWon = false; this.chapterSkipped = false;
      this._nextAtkId = 100000;
      this._events = [];
      this.distance = 0;
    }

    emit(ev) { this._events.push(ev); if (this.onEvent) this.onEvent(ev, this); }

    /* ---------- 输入接口 ---------- */
    moveLeft() { this._moveLane(-1); }
    moveRight() { this._moveLane(1); }
    _moveLane(d) {
      if (this.dead || this.frozen) return;
      const nl = clamp(this.lane + d, -1, 1);
      if (nl === this.lane) return;
      this.laneFromX = this.x; this.lane = nl; this.laneT = 0;
      this.emit({ type: 'lane', dir: d });
    }

    pressJump() {
      if (this.dead || this.frozen) return;
      this.jumpHeld = true;
      if (this.ground || this.coyoteT > 0) {
        this.vy = G.jumpV; this.ground = false; this.jumps = 1; this.coyoteT = 0;
        this.rolling = false; this.rollT = 0; this.diving = false; this.gliding = false;
        this.jumpCount++;
        this.emit({ type: 'jump', s: this.s, x: this.x, y: this.y });
      } else if (this.jumps < 2) {
        this.vy = this.CFG.JUMP2_V; this.jumps = 2;
        this.gliding = false; this.diving = false;
        this.rolling = false; this.rollT = 0;
        this.jumpCount++;
        this.emit({ type: 'flap2', s: this.s, x: this.x, y: this.y });
      }
    }
    releaseJump() { this.jumpHeld = false; if (this.gliding) this.gliding = false; }

    pressDown() {
      if (this.dead || this.frozen) return;
      if (!this.ground) {
        this.diving = true; this.gliding = false; this.jumps = 2;
        this.vy = Math.min(this.vy, this.CFG.DIVE_V);
        this.emit({ type: 'dive', s: this.s, x: this.x, y: this.y });
      } else if (this.rolling) {
        this.rollT = this.CFG.ROLL_T;
      } else {
        this._startRoll();
      }
    }

    _startRoll() { this.rolling = true; this.rollT = this.CFG.ROLL_T; this.emit({ type: 'roll', s: this.s, x: this.x }); }

    setHeld(left, right, jump, down) {
      // 持续按住方向时仅在刚按下沿触发换道（由 main 层处理边沿，这里只同步跳跃保持）
      this.jumpHeld = !!jump;
      if (!jump && this.gliding) this.gliding = false;
    }

    /* ---------- 主推进（自动细分子步，防高速穿透） ---------- */
    step(dt) {
      this._events.length = 0;
      if (dt <= 0) return this._events;
      dt = Math.min(dt, 0.1);
      this.time += dt;
      this.track.ensure(this.s + 200);

      if (this.dead) {
        // 死亡惯性滑行（视觉用）
        this.vy -= G.gravity * dt; this.y = Math.max(-1.2, this.y + this.vy * dt);
        return this._events;
      }
      if (this.frozen) return this._events;

      this.runTime += dt;
      const n = Math.max(1, Math.ceil(dt / (1 / 90)));
      const h = dt / n;
      for (let i = 0; i < n; i++) {
        if (this.dead || this.frozen) break;
        this._substep(h);
      }

      // Boss 战触发（在所有子步之后判定，避免跨越触发点重复）
      this._checkBossTrigger();
      return this._events;
    }

    _substep(h) {
      const C = this.CFG, tr = this.track;
      this.prevS = this.s; this.prevX = this.x;

      // 计时器衰减
      for (const k of ['invT', 'surgeT', 'dashT', 'magnetT', 'feverT', 'hitSlowT']) if (this[k] > 0) this[k] = Math.max(0, this[k] - h);
      if (this.rollT > 0) { this.rollT -= h; if (this.rollT <= 0) this.rolling = false; }
      if (this.comboTimer > 0) { this.comboTimer -= h; if (this.comboTimer <= 0) { this.combo = 0; this.comboIdx = 0; } }

      // 速度（平滑追踪目标速度）
      const base = Math.min(C.VMAX, C.V0 + (this.s / C.V_DIST) * (C.VMAX - C.V0));
      this.baseSpeed = base;
      let mult = 1;
      if (this.feverT > 0) mult = Math.max(mult, 1.32);
      if (this.dashT > 0) mult = Math.max(mult, 1.5);
      if (this.surgeT > 0) mult = Math.max(mult, 1.42);
      if (this.hitSlowT > 0) mult *= 0.62;
      const targetSpeed = base * mult;
      this.speed += (targetSpeed - this.speed) * Math.min(1, h * 5.2);

      this.s += this.speed * h;
      this.distance = this.s;
      this.score += this.speed * h * 1.6 * this.mult();

      // 横向换道插值
      if (this.laneT < 1) {
        this.laneT = Math.min(1, this.laneT + h / C.LANE_T);
        this.x = this.laneFromX + (this.lane * tr.LANE - this.laneFromX) * easeOutCubic(this.laneT);
      } else this.x = this.lane * tr.LANE;
      this.laneVel = (this.x - this.prevX) / h;

      // 地面 / 断崖 / 跳跃物理
      const inGap = tr.inGap(this.s);
      if (this.ground) {
        if (inGap) {
          this.ground = false; this.coyoteT = 0.09; this.vy = 0;
        } else {
          this.y = 0; this.vy = 0; this.jumps = 0; this.gliding = false; this.diving = false;
        }
      }
      if (!this.ground) {
        if (this.coyoteT > 0) this.coyoteT = Math.max(0, this.coyoteT - h);
        this.gliding = !this.diving && this.jumpHeld && this.vy < 3.2;
        const grav = this.gliding ? C.GLIDE_G : G.gravity;
        this.vy -= grav * h;
        if (this.gliding && this.vy < C.GLIDE_FALL) this.vy = C.GLIDE_FALL;
        this.y += this.vy * h;
        if (this.y <= 0 && !inGap) {
          const hard = this.diving || this.vy < -22;
          this.y = 0; this.vy = 0; this.ground = true; this.jumps = 0; this.gliding = false;
          if (this.diving) { this.diving = false; this._startRoll(); }
          this.emit({ type: 'land', hard, s: this.s, x: this.x });
        }
        if (inGap && this.y < -6.2) {
          // 坠落断崖：扣心并拉到断崖彼岸上空安全落下
          let gapEnd = this.s + 8;
          for (const g of tr.gaps) if (this.s >= g.s0 - 1 && this.s <= g.s1 + 2) { gapEnd = g.s1; break; }
          this.s = Math.max(this.s, gapEnd + 2.5);
          this.y = 2.6; this.vy = 0; this.ground = false; this.gliding = false; this.diving = false; this.jumps = 1;
          this.emit({ type: 'pitfall', s: this.s });
          this._damage('pit');
          if (this.dead) return;
        }
      }

      // Boss 追击逻辑
      this._stepBoss(h);

      // 静态障碍（碰撞 + 弹簧 + 风环 + 擦肩而过）
      const sPrev = this.prevS, sNow = this.s;
      for (const o of tr.obstacles) {
        if (o.s < sPrev - 3) continue;
        if (o.s > sNow + 3.5) break;
        if (o.dead) continue;

        if (o.kind === 'S') {
          if (!o.hitDone && sNow > o.s - 1.05 && sNow < o.s + 1.35 && Math.abs(this.x - o.x) < 1.15 && this.y < 1.3) {
            o.hitDone = true;
            this.y = Math.max(this.y, 0.25); this.vy = G.jumpV * C.SPRING_K;
            this.ground = false; this.jumps = 1; this.rolling = false; this.rollT = 0; this.diving = false;
            this._bumpCombo(2);
            this.emit({ type: 'spring', s: o.s, x: o.x, y: 0 });
          }
          continue;
        }
        if (o.kind === 'B') {
          if (!o.hitDone && Math.abs(sNow - o.s) < 1.25 && Math.abs(this.x - o.x) < 1.5 && Math.abs((this.y + 0.65) - 1.65) < 1.55) {
            o.hitDone = true; o.dead = true;
            this.surgeT = C.SURGE_T; this._bumpCombo(3); this.score += 80 * this.mult();
            this.emit({ type: 'ring', s: o.s, x: o.x });
          }
          continue;
        }

        // 实体障碍碰撞盒
        const hw = o.kind === 'X' ? 0.90 : 0.86;
        const hd = o.kind === 'X' ? 0.68 : 0.58;
        const birdBot = this.y + 0.04, birdTop = this.y + (this.rolling ? 0.58 : 1.30);
        const lo = o.kind === 'R' ? 1.05 : 0, hi = o.kind === 'J' ? 0.90 : o.kind === 'R' ? 2.85 : 3.32;
        const dxAbs = Math.abs(this.x - o.x);
        const overlap = Math.abs(sNow - o.s) < (hd + 0.26) && dxAbs < (hw + 0.27) && birdTop > lo && birdBot < hi;

        if (overlap && !o.hitDone) {
          if (this.dashT > 0 || this.feverT > 0) {
            this._smashObstacle(o, true);
          } else if (this.invT <= 0) {
            o.hitDone = true;
            if (this.shield) {
              this.shield = false; this.invT = 1.5;
              this._smashObstacle(o, true);
              this.emit({ type: 'shieldBreak', s: o.s, x: o.x, y: this.y });
            } else {
              this.emit({ type: 'hitObs', kind: o.kind, s: o.s, x: o.x });
              this._damage(o.kind);
              o.dead = true;
              if (this.dead) return;
            }
          }
        } else if (!o.hitDone && !o.nearDone && sNow > o.s + hd + 0.3) {
          o.nearDone = true;
          // 擦肩而过判定：贴边躲过、惊险跃过栏顶、贴地钻过梁底
          const sideClear = dxAbs - (hw + 0.27);
          let near = false;
          if (sideClear >= 0 && sideClear < 0.62) near = true;
          if (o.kind === 'J' && birdBot >= 0.88 && birdBot - 0.90 < 0.42 && dxAbs < hw + 0.3) near = true;
          if (o.kind === 'R' && this.rolling && dxAbs < hw + 0.1) near = true;
          if (near) {
            this.nearCount++; this._bumpCombo(2); this.score += 45 * this.mult();
            this._addFever(C.FEVER_GAIN.near);
            this.emit({ type: 'near', s: o.s, x: this.x, y: this.y });
          }
        }
      }

      // 动态 Boss 招式碰撞
      this._stepAttacks(h);

      // 拾取物（磁石/狂潮牵引插值）
      const magActive = this.magnetT > 0 || this.feverT > 0 || this.dashT > 0;
      const reachS = magActive ? 24 : 2.4;
      for (const p of tr.pickups) {
        if (p.s < sNow - 3) continue;
        if (p.s > sNow + reachS) break;
        if (p.dead) continue;
        let ps = p.s, px = p.x, py = p.y;
        const canMag = magActive && (p.kind === 'dew' || p.kind === 'bigdew');
        if (canMag && Math.abs(px - this.x) < 8.5 && p.s > sNow - 2) {
          p.pull = Math.min(1, (p.pull || 0) + h * 4.2);
          const k = easeOutCubic(p.pull);
          ps = ps + (sNow - ps) * k; px = px + (this.x - px) * k; py = py + ((this.y + 0.65) - py) * k;
        }
        const dy = Math.abs(py - (this.y + 0.62));
        const radS = canMag && p.pull > 0.35 ? 1.7 : 1.15;
        const radY = p.kind === 'dew' || p.kind === 'bigdew' ? 1.08 : 1.3;
        if (Math.abs(ps - sNow) < radS && Math.abs(px - this.x) < 1.02 && dy < radY) {
          p.dead = true; p.gotAt = this.time;
          this._collect(p);
        }
      }

      // 章节通关庆祝结束
      if (this.winTimer >= 0) {
        this.winTimer -= h;
        if (this.winTimer < 0) { this.storyWon = true; this.emit({ type: 'chapterWin', chapter: this.chapter }); }
      }
    }

    mult() { return COMBO_MULTS[this.comboIdx] || 1; }
    comboTitle() { return COMBO_TITLES[this.comboIdx] || COMBO_TITLES[0]; }
    comboRatio() { return this.comboTimer > 0 ? clamp(this.comboTimer / this.CFG.COMBO_T, 0, 1) : 0; }
    feverRatio() { return this.feverT > 0 ? clamp(this.feverT / this.CFG.FEVER_T, 0, 1) : clamp(this.feverBar, 0, 1); }

    _bumpCombo(n) {
      this.combo += n; this.maxCombo = Math.max(this.maxCombo, this.combo); this.comboTimer = this.CFG.COMBO_T;
      const C = this.CFG.COMBO;
      let idx = 0; for (let i = 0; i < C.length; i++) if (this.combo >= C[i]) idx = i;
      if (idx !== this.comboIdx) {
        const up = idx > this.comboIdx; this.comboIdx = idx;
        if (up) { this._addFever(0.025); this.emit({ type: 'comboTier', tier: idx, title: COMBO_TITLES[idx] }); }
      }
    }

    _smashObstacle(o, reward) {
      if (o.dead) return;
      o.dead = true; o.smashT = 1;
      if (reward) { this.smashCount++; this.score += 65 * this.mult(); this._bumpCombo(1); this._addFever(this.CFG.FEVER_GAIN.smash * .5); }
      this.emit({ type: 'smash', kind: o.kind, s: o.s, x: o.x, y: Math.max(0.5, this.y + 0.4) });
    }

    _collect(p) {
      const C = this.CFG;
      if (p.kind === 'dew') {
        this.dew++;
        this._bumpCombo(1);
        this.score += 20 * this.mult();
        this._addFever(C.FEVER_GAIN.dew);
        this.emit({ type: 'dew', s: p.s, x: p.x, y: p.y, comboIdx: this.comboIdx, combo: this.combo, mult: this.mult() });
      } else if (p.kind === 'bigdew') {
        this.dew += 20; this._bumpCombo(5); this.score += 160 * this.mult(); this._addFever(C.FEVER_GAIN.big);
        this.emit({ type: 'power', kind: 'bigdew', s: p.s, x: p.x, y: p.y });
      } else if (p.kind === 'shield') {
        this.shield = true; this.score += 80;
        this.emit({ type: 'power', kind: 'shield', s: p.s, x: p.x, y: p.y });
      } else if (p.kind === 'magnet') {
        this.magnetT = 11; this.score += 80;
        this.emit({ type: 'power', kind: 'magnet', s: p.s, x: p.x, y: p.y });
      } else if (p.kind === 'dash') {
        this.dashT = 3.6; this.invT = Math.max(this.invT, 3.6); this.score += 100;
        this.emit({ type: 'power', kind: 'dash', s: p.s, x: p.x, y: p.y });
      } else if (p.kind === 'char') {
        this.charProgress = (this.charProgress || 0) + 1;
        this.score += 150; this._bumpCombo(4); this._addFever(0.14);
        this.emit({ type: 'char', ch: p.ch || CHARS[(this.charProgress - 1) % 4], count: this.charProgress, s: p.s, x: p.x, y: p.y });
        if (this.charProgress >= 4) { this.charProgress = 0; this._enterFever(true); }
      }
    }

    _addFever(amount) {
      if (this.feverT > 0) return;
      this.feverBar += amount;
      if (this.feverBar >= 1) this._enterFever(false);
    }

    _enterFever(fromChars) {
      if (this.dead) return;
      this.feverT = this.CFG.FEVER_T; this.feverBar = 0; this.feverCount++;
      // 蝉鸣声浪震碎前方一小段障碍与 Boss 弹幕
      let blasted = 0;
      for (const o of this.track.obstacles) {
        if (o.s >= this.s - 2 && o.s < this.s + 28 && !o.dead && o.kind !== 'B') { this._smashObstacle(o, false); blasted++; }
      }
      for (const a of this.attacks) if (!a.dead) { a.dead = true; this.emit({ type: 'blast', s: a.s, x: a.x }); }
      this.emit({ type: 'fever', fromChars: !!fromChars, blasted });
    }

    _damage(cause) {
      if (this.dead || this.invT > 0 || this.dashT > 0 || this.feverT > 0) return;
      this.hearts = Math.max(0, this.hearts - 1);
      this.combo = 0; this.comboIdx = 0; this.comboTimer = 0;
      this.emit({ type: 'hurt', hearts: this.hearts, cause, s: this.s, x: this.x, y: this.y });
      if (this.hearts <= 0) {
        this.dead = true; this.vy = 6;
        this.emit({ type: 'gameover', cause });
      } else {
        this.invT = 2.1; this.hitSlowT = 0.55;
      }
    }

    /* ---------- Boss 追击与触发 ---------- */
    nextBossStop() {
      for (const b of this.bossStops) {
        if (b.s < this.s - 2) continue;
        if (!this.defeated.has(b.s) && !this.skipped.has(b.s)) return b;
      }
      return null;
    }

    _ensureBossStops() {
      if (this.mode === 'story') return;
      const future = this.bossStops.filter(b => b.s > this.s - 2 && !this.defeated.has(b.s) && !this.skipped.has(b.s));
      if (future.length >= 8) return;
      const pool = G.BOSS_LIST || [];
      if (!pool.length) return;
      let base = this.bossStops.reduce((m, b) => Math.max(m, b.s), this.s + 240);
      base = Math.ceil(base / 290) * 290 + 290;
      let seq = this.bossStops.reduce((m, b) => Math.max(m, b.index || 0), 0) + 1;
      const add = [];
      for (let i = 0; i < 40; i++) {
        const b = pool[(seq - 1 + i) % pool.length];
        add.push({ s: base + i * 290, id: b.id, kind: b.kind === 'boss' ? 'boss' : 'mini', puzzleId: b.puzzle, chapter: b.chapter, index: seq + i });
      }
      this.bossStops.push(...add);
      this.bossStops.sort((a, b) => a.s - b.s);
    }

    _stepBoss(h) {
      if (this.storyWon) return;
      this._ensureBossStops();
      const stop = this.nextBossStop();
      if (!stop) return;
      const distTo = stop.s - this.s;
      if (distTo > 135) return;

      if (!this.bossActive || this.bossActive.stop !== stop) {
        this.bossActive = { stop, timer: 0, nextAttackT: 2.6, fired: 0 };
        this.track.ensure(stop.s + 80);
        this.emit({ type: 'bossWarn', stop, bossId: stop.id });
      }
      const ba = this.bossActive;
      ba.timer += h;
      ba.bossS = Math.min(stop.s + 6, this.s + 12.0);
      ba.bossX = Math.sin(ba.timer * 1.15) * 1.9;
      ba.bossY = 2.9 + Math.sin(ba.timer * 2.1) * 0.3;

      if (distTo > 30 && ba.timer >= ba.nextAttackT) {
        this._spawnBossAttack(stop, ba);
        ba.nextAttackT = ba.timer + (stop.kind === 'boss' ? 4.1 : 4.8);
        ba.fired++;
      }
    }

    _spawnBossAttack(stop, ba) {
      const style = BOSS_STYLE[stop.id] || 'strike';
      const meta = (G.BOSS_MAP && G.BOSS_MAP[stop.id]) || null;
      const isBladeBoss = /mantis|thunder/.test(stop.id);
      const isWaveBoss = /frog/.test(stop.id);
      let kind = style;
      if (style === 'mixLW') kind = ba.fired % 2 ? 'wave' : 'strike';
      else if (style === 'mixSW') kind = ba.fired % 2 ? 'strike' : 'wave';
      else if (style === 'mixWS') kind = ba.fired % 2 ? 'wave' : 'strike';
      if (isBladeBoss) kind = ba.fired % 3 === 2 ? 'strike' : 'blade';
      if (isWaveBoss) kind = ba.fired % 3 === 2 ? 'strike' : 'wave';

      const L = this.track.LANE, lanes = [-L, 0, L];
      const shuffled = lanes.slice().sort(() => Math.random() - 0.5);
      if (kind === 'wave') {
        this.attacks.push({ id: this._nextAtkId++, kind: 'wave', s: this.s + 64, x: 0, vz: -9, t: 0, warn: 0, life: 5, color: meta ? meta.color : '#ff6a3c', dead: false, hitDone: false });
      } else if (kind === 'strike') {
        // 同时锁定两条车道，留一条绝对安全车道
        const baseS = this.s + 36 + Math.random() * 5;
        for (let i = 0; i < 2; i++) {
          this.attacks.push({ id: this._nextAtkId++, kind: 'strike', s: baseS + i * 3.6, x: shuffled[i], t: 0, warn: 1.55, blast: 0.28, life: 1.55 + 0.28, color: meta ? meta.color : '#ff5a2b', dead: false, exploded: false, hitDone: false });
        }
      } else {
        const lane = shuffled[0];
        this.attacks.push({ id: this._nextAtkId++, kind: 'blade', s: this.s + 62, x: lane, vz: -26, t: 0, warn: 1.15, life: 4.5, color: meta ? meta.color : '#6effb0', dead: false, active: false, hitDone: false });
      }
      this.emit({ type: 'bossAttack', kind, bossId: stop.id });
    }

    _stepAttacks(h) {
      const C = this.CFG;
      for (const a of this.attacks) {
        if (a.dead) continue;
        a.t += h;
        if (a.kind === 'wave') {
          a.s += a.vz * h;
          const overlap = Math.abs(this.s - a.s) < 1.05;
          if (overlap && !a.hitDone) {
            if (this.y < 1.02) {
              if (this.dashT > 0 || this.feverT > 0 || this.invT > 0) { a.dead = true; this.emit({ type: 'blast', s: a.s, x: this.x }); }
              else { a.hitDone = true; this._damage('wave'); }
            }
          }
          if (a.s < this.s - 8 || a.t > a.life) a.dead = true;
        } else if (a.kind === 'strike') {
          if (a.t >= a.warn && !a.exploded) {
            a.exploded = true;
            this.emit({ type: 'strikeHit', s: a.s, x: a.x, color: a.color });
          }
          if (a.exploded && !a.hitDone && a.t < a.warn + a.blast) {
            if (Math.abs(this.s - a.s) < 1.85 && Math.abs(this.x - a.x) < 1.28 && this.y < 2.5) {
              if (this.dashT > 0 || this.feverT > 0 || this.invT > 0) { a.dead = true; }
              else { a.hitDone = true; this._damage('strike'); }
            }
          }
          if (a.t >= a.life) a.dead = true;
        } else if (a.kind === 'blade') {
          if (!a.active && a.t >= a.warn) { a.active = true; this.emit({ type: 'bladeGo', s: a.s, x: a.x }); }
          if (a.active) {
            a.s += a.vz * h;
            if (Math.abs(this.s - a.s) < 0.95 && Math.abs(this.x - a.x) < 1.05 && this.y < 1.82 && !a.hitDone) {
              if (this.dashT > 0 || this.feverT > 0 || this.invT > 0) { a.dead = true; this.emit({ type: 'blast', s: a.s, x: a.x }); }
              else { a.hitDone = true; this._damage('blade'); }
            }
            if (a.s < this.s - 8) a.dead = true;
          }
          if (a.t > a.life) a.dead = true;
        }
      }
      if (this.attacks.length > 40) this.attacks = this.attacks.filter(a => !a.dead);
    }

    _checkBossTrigger() {
      const stop = this.bossActive ? this.bossActive.stop : this.nextBossStop();
      if (!stop || this.dead) return;
      if (this.s >= stop.s) {
        this.s = stop.s; this.frozen = true; this.gliding = false; this.diving = false; this.rolling = false;
        for (const a of this.attacks) a.dead = true;
        this.attacks.length = 0;
        this.emit({ type: 'bossDuel', stop, bossId: stop.id });
      }
    }

    /* 打赢 Boss：加心、奖励晨露、进入庆祝狂潮、清理前方跑道 */
    defeatBoss(info = {}) {
      const stop = this.bossActive ? this.bossActive.stop : this.nextBossStop();
      if (!stop) return;
      this.defeated.add(stop.s);
      this.bossActive = null; this.frozen = false;
      this.attacks.forEach(a => a.dead = true); this.attacks.length = 0;
      this.hearts = Math.min(this.maxHearts, this.hearts + (stop.kind === 'boss' ? this.maxHearts : 1));
      const dewBonus = stop.kind === 'boss' ? 80 : 35;
      this.dew += dewBonus;
      this.score += (stop.kind === 'boss' ? 3500 : 1500);
      this.invT = 3.2;
      this._clearAhead(42);

      if (this.mode === 'story' && stop.index === 2) {
        // 关底大将倒下：短暂无敌冲刺庆祝后弹出章节胜利
        this._enterFever(false);
        this.winTimer = 3.0;
      } else {
        this.feverT = Math.max(this.feverT, 4.5);
        this.emit({ type: 'bossDefeated', stop, dewBonus });
      }
    }

    /* 暂避锋芒（撤退）：不拿奖励，不扣血，继续跑 */
    skipBoss() {
      const stop = this.bossActive ? this.bossActive.stop : this.nextBossStop();
      if (!stop) return;
      this.skipped.add(stop.s);
      this.bossActive = null; this.frozen = false;
      this.attacks.forEach(a => a.dead = true); this.attacks.length = 0;
      this.invT = 2.5; this.hitSlowT = 0;
      this._clearAhead(42);
      if (stop.kind === 'boss') {
        this.chapterSkipped = true;
        if (this.mode === 'story' && stop.index === 2) this.winTimer = 2.2;
      }
      this.emit({ type: 'bossSkip', stop });
    }

    _clearAhead(meters) {
      for (const o of this.track.obstacles) {
        if (o.s > this.s - 4 && o.s < this.s + meters && !o.dead) { o.dead = true; o.silentClear = true; }
      }
      for (const g of this.track.gaps) {
        if (g.s1 > this.s - 2 && g.s0 < this.s + meters) {
          // 桥梁填补：记录 bridgeFill 区间供 world 渲染 & 模拟忽略
          this.bridges = this.bridges || [];
          this.bridges.push({ s0: Math.max(this.s - 2, g.s0 - 1), s1: Math.min(this.s + meters, g.s1 + 1) });
        }
      }
    }

    /* 免费一次蝉蜕重生 */
    revive() {
      if (!this.dead || this.usedRevive) return false;
      this.usedRevive = true; this.dead = false; this.hearts = this.maxHearts;
      this.shield = true; this.invT = 3.2; this.hitSlowT = 0;
      this.y = 0.6; this.vy = 0; this.ground = false; this.jumps = 1;
      this.combo = 0; this.comboIdx = 0;
      this._clearAhead(36);
      // 重新校验若卡在某个 Boss 触发点，直接跳过触发后立即进入下一程
      const stop = this.bossActive ? this.bossActive.stop : this.nextBossStop();
      if (this.frozen || (stop && this.s >= stop.s - 1)) this.frozen = false;
      this.emit({ type: 'revive' });
      return true;
    }

    continueEndless() {
      // 章节胜利后选择「继续无尽飞奔」：切换为无尽延续，保留当前里程与强化
      this.mode = 'endlessContinue';
      this.storyWon = false; this.winTimer = -1;
      // 追加后续 Boss 停靠点到 track.bossStops
      const startS = this.s + 260;
      const pool = G.BOSS_LIST || [];
      for (let i = 0; i < 30; i++) {
        const b = pool.length ? pool[(i * 7 + 3) % pool.length] : { id: 'leaf_mantis', kind: 'mini', puzzle: 'ch1_1', chapter: 0 };
        const ns = Math.round((startS + i * 290) * 10) / 10;
        if (this.track.bossStops.some(o => Math.abs(o.s - ns) < 60)) continue;
        this.track.bossStops.push({ s: ns, id: b.id, kind: b.kind, puzzleId: b.puzzle, chapter: b.chapter, index: 100 + i });
      }
      this.track.mode = 'endless';
      this.track.bossStops.sort((a, b) => a.s - b.s);
      this.invT = 2.0;
    }

    inGapEffective(s) {
      if (!this.track.inGap(s)) return false;
      if (this.bridges) for (const b of this.bridges) if (s >= b.s0 && s <= b.s1) return false;
      return true;
    }
  }

  // 将桥接区间也接入物理地面判定
  const origInGap = G.Track && G.Track.prototype.inGap;
  if (origInGap) {
    G.Track.prototype.inGap = function (s) {
      if (this._bridgesExtra) for (const b of this._bridgesExtra) if (s >= b.s0 && s <= b.s1) return false;
      return origInGap.call(this, s);
    };
  }
  const origClear = RunSim.prototype._clearAhead;
  RunSim.prototype._clearAhead = function (meters) {
    origClear.call(this, meters);
    if (this.bridges) {
      this.track._bridgesExtra = this.bridges;
      this.track.gaps = this.track.gaps.filter(g => !this.bridges.some(b => b.s0 <= g.s0 && b.s1 >= g.s1));
    }
  };

  G.COMBO_TITLES = COMBO_TITLES;
  G.CHAR_TILES = CHARS;
  G.RunSim = RunSim;
  if (typeof module !== 'undefined' && module.exports) module.exports = { RunSim };
})();
