'use strict';
/* autopilot.js — 纯 JS 模型预测控制（MPC）自动驾驶：?auto=1 演示/录宣传片/截图复用，与离线公平性测试同源 */
(() => {
  const ROOT = typeof window !== 'undefined' ? window : globalThis;
  const G = ROOT.G = ROOT.G || {};
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const easeOutCubic = t => 1 - Math.pow(1 - t, 3);

  const CANDS = [];
  for (const dl of [-1, 0, 1]) {
    CANDS.push({ dl, act: 'none', relIn: 0.85 });
    CANDS.push({ dl, act: 'none', relIn: 0 });
    for (const relIn of [0.26, 0.36, 0.6, 1.15]) CANDS.push({ dl, act: 'jump', relIn });
    CANDS.push({ dl, act: 'roll', relIn: 0 });
    for (const hd of [-1, 1]) {
      CANDS.push({ dl, hopD2: hd, act: 'none', relIn: 0.85 });
      CANDS.push({ dl, hopD2: hd, act: 'none', relIn: 0 });
      CANDS.push({ dl, hopD2: hd, act: 'jump', relIn: 0.36 });
    }
  }
  const H = 1.8, SIM_DT = 1 / 90, STEPS = Math.round(H / SIM_DT), REPLAN_DT = 0.05;
  const botMem = new WeakMap();

  function autopilot(run) {
    if (run.dead || run.frozen) return;
    let mem = botMem.get(run);
    if (!mem) { mem = { nextPlan: 0, releaseAt: -1, hopAt: -1, hopD: 0 }; botMem.set(run, mem); }
    const now = run.time, C = G.CFG, tr = run.track, L = tr.LANE, grav = G.gravity, jumpV = G.jumpV;

    if (mem.hopAt >= 0 && now >= mem.hopAt - 1e-4) {
      if (mem.hopD < 0) run.moveLeft(); else if (mem.hopD > 0) run.moveRight();
      mem.hopAt = -1; mem.hopD = 0;
    }
    if (run.jumpHeld && mem.releaseAt >= 0 && now >= mem.releaseAt) run.releaseJump();

    if (run.ground && run.invT <= 0 && run.dashT <= 0 && run.feverT <= 0) {
      for (const o of tr.obstacles) {
        if (o.dead || o.s < run.s - 0.4) continue;
        if (o.s > run.s + run.speed * 0.12 + 1.2) break;
        if (Math.abs(o.x - run.x) > 1.0) continue;
        if (o.kind === 'J') {
          let beamAbove = false;
          for (const r of tr.obstacles) { if (!r.dead && r.kind === 'R' && Math.abs(r.s - o.s) < 9 && Math.abs(r.x - o.x) < 1.3) { beamAbove = true; break; } }
          if (!beamAbove) { run.pressJump(); mem.releaseAt = now + 0.36; }
          break;
        }
        if (o.kind === 'R') { if (!run.rolling) run.pressDown(); mem.releaseAt = now; break; }
      }
    }

    if (now + 1e-9 >= mem.nextPlan) {
      mem.nextPlan = now + REPLAN_DT;
      const sEnd = run.s + run.speed * H + 14;
      const osA = [], oxA = [], ohwA = [], ohdA = [], oloA = [], ohiA = [];
      const spr = [], dewA = [], gaps = [];
      for (const o of tr.obstacles) {
        if (o.dead || o.s < run.s - 3) continue;
        if (o.s > sEnd) break;
        if (o.kind === 'S') { if (!o.hitDone) spr.push(o.s, o.x, 0); }
        else if (o.kind === 'B') { if (!o.hitDone) spr.push(o.s, o.x, 1); }
        else {
          osA.push(o.s); oxA.push(o.x);
          ohwA.push((o.kind === 'X' ? 0.90 : 0.86) + 0.27);
          ohdA.push((o.kind === 'X' ? 0.68 : 0.58) + 0.26);
          oloA.push(o.kind === 'R' ? 1.05 : 0);
          ohiA.push(o.kind === 'J' ? 0.90 : o.kind === 'R' ? 2.85 : 3.32);
        }
      }
      const NO = osA.length;
      const os = new Float64Array(osA), ox = new Float64Array(oxA), ohw = new Float64Array(ohwA), ohd = new Float64Array(ohdA), olo = new Float64Array(oloA), ohi = new Float64Array(ohiA);
      for (const p of tr.pickups) {
        if (p.dead || p.s < run.s - 1) continue;
        if (p.s > sEnd) break;
        dewA.push(p.s, p.x, p.y, p.kind === 'bigdew' ? 4 : 1);
      }
      const nd = dewA.length / 4, dew = new Float64Array(dewA), taken = new Uint8Array(nd), usedSR = new Uint8Array(spr.length / 3);
      const br = run.bridges || [];
      for (const g of tr.gaps) {
        if (g.s1 < run.s - 2 || g.s0 > sEnd) continue;
        if (!br.some(b => b.s0 <= g.s0 && b.s1 >= g.s1)) gaps.push(g.s0, g.s1);
      }
      const atks = [];
      for (const a of run.attacks) {
        if (a.dead || a.hitDone || a.s < run.s - 5) continue;
        atks.push({ kind: a.kind, s: a.s, x: a.x, t: a.t, warn: a.warn, blast: a.blast || 0, vz: a.vz || 0, active: !!a.active });
      }

      const spd = Math.max(8, run.speed);
      let best = null, bestCost = 1e18;

      for (let ci = 0; ci < CANDS.length; ci++) {
        const cand = CANDS[ci];
        let cost = (cand.dl !== 0 ? 5 : 0) + (cand.hopD2 ? 4 : 0) + (cand.act === 'jump' ? 2 : cand.act === 'roll' ? 1.2 : 0);
        let s = run.s, x = run.x, y = run.y, vy = run.vy;
        let simLane = run.lane, laneFromX = run.laneFromX, laneT = run.laneT || 0;
        let ground = run.ground, jumps = run.jumps || 0, coyote = run.coyoteT || 0, rolling = run.rolling, rollT = run.rollT || 0;
        let gliding = run.gliding, diving = run.diving, invT = run.invT || 0, jumpHeld = run.jumpHeld;
        let dl2Done = false, relDone = false, acted = false;
        taken.fill(0); usedSR.fill(0);

        for (let k = 0; k < STEPS; k++) {
          const t = (k + 1) * SIM_DT;
          if (!acted) {
            acted = true;
            if (cand.dl !== 0) { const nl = clamp(simLane + cand.dl, -1, 1); if (nl !== simLane) { laneFromX = x; simLane = nl; laneT = 0; } }
            if (cand.act === 'jump') {
              jumpHeld = true;
              if (ground || coyote > 0) { vy = jumpV; ground = false; jumps = 1; coyote = 0; }
              else if (jumps < 2) { vy = C.JUMP2_V; jumps = 2; }
              rolling = false; rollT = 0; diving = false; gliding = false;
            } else if (cand.act === 'roll') {
              jumpHeld = false; gliding = false;
              if (!ground) { diving = true; jumps = 2; vy = Math.min(vy, C.DIVE_V); }
              else { rolling = true; rollT = C.ROLL_T; }
            } else if (cand.relIn === 0) { jumpHeld = false; if (gliding) gliding = false; }
          }
          const pendIn = mem.hopAt >= 0 ? Math.max(0, mem.hopAt - now) : -1;
          if (!dl2Done && (pendIn >= 0 ? t >= pendIn : (cand.hopD2 !== undefined && t >= 0.15))) {
            dl2Done = true;
            const hd = pendIn >= 0 ? mem.hopD : cand.hopD2;
            const nl = clamp(simLane + hd, -1, 1);
            if (nl !== simLane) { laneFromX = x; simLane = nl; laneT = 0; }
          }
          if (jumpHeld && !relDone && t >= cand.relIn) { relDone = true; jumpHeld = false; if (gliding) gliding = false; }

          invT = Math.max(0, invT - SIM_DT);
          if (rollT > 0) { rollT -= SIM_DT; if (rollT <= 0) rolling = false; }
          const prevS = s, prevX = x, prevY = y, prevRoll = rolling;
          s += spd * SIM_DT;
          if (laneT < 1) { laneT = Math.min(1, laneT + SIM_DT / C.LANE_T); x = laneFromX + (simLane * L - laneFromX) * easeOutCubic(laneT); }
          else x = simLane * L;

          let inGap = false;
          for (let gi = 0; gi < gaps.length; gi += 2) if (s >= gaps[gi] && s < gaps[gi + 1]) { inGap = true; break; }
          if (ground) {
            if (inGap) { ground = false; coyote = 0.09; vy = 0; }
            else { y = 0; vy = 0; jumps = 0; gliding = false; diving = false; }
          }
          if (!ground) {
            if (coyote > 0) coyote = Math.max(0, coyote - SIM_DT);
            gliding = !diving && jumpHeld && vy < 3.2;
            vy -= (gliding ? C.GLIDE_G : grav) * SIM_DT;
            if (gliding && vy < C.GLIDE_FALL) vy = C.GLIDE_FALL;
            y += vy * SIM_DT;
            if (y <= 0 && !inGap) {
              y = 0; vy = 0; ground = true; jumps = 0; gliding = false;
              if (diving) { diving = false; rolling = true; rollT = C.ROLL_T; }
            }
            if (inGap && y < -3.0) { cost += 1600 + (H - t) * 120; break; }
          }
          if (gliding && y < 1.55) cost += 0.35;

          for (let si = 0; si < spr.length; si += 3) {
            if (usedSR[si / 3 | 0]) continue;
            const ss = spr[si], sx = spr[si + 1];
            if (spr[si + 2] === 0) {
              if (s > ss - 1.05 && s < ss + 1.35 && Math.abs(x - sx) < 1.15 && y < 1.3) {
                usedSR[si / 3 | 0] = 1; y = Math.max(y, 0.25); vy = jumpV * C.SPRING_K; ground = false; jumps = 1; rolling = false; rollT = 0; diving = false;
              }
            } else if (Math.abs(s - ss) < 1.25 && Math.abs(x - sx) < 1.5 && Math.abs((y + 0.65) - 1.65) < 1.55) usedSR[si / 3 | 0] = 1;
          }

          let hit = false;
          const bBot = Math.min(y, prevY) + 0.04;
          const bTop = Math.max(y + (rolling ? 0.58 : 1.30), prevY + (prevRoll ? 0.58 : 1.30));
          const sLo = prevS, sHi = s;
          const dxMinTest = tx => x < prevX ? Math.max(0, tx - prevX, x - tx) : Math.max(0, tx - x, prevX - tx);
          for (let oi = 0; oi < NO; oi++) {
            const osi = os[oi];
            if (osi < sLo - ohd[oi] || osi > sHi + ohd[oi]) continue;
            if (dxMinTest(ox[oi]) < ohw[oi] && bTop > olo[oi] && bBot < ohi[oi]) {
              if (run.dashT > 0 || run.feverT > 0 || invT > 0) continue;
              hit = true; break;
            }
          }
          for (let ai = 0; ai < atks.length && !hit; ai++) {
            const a = atks[ai], at = a.t + t, as = a.s + (a.kind === 'strike' ? 0 : a.vz * t);
            if (a.kind === 'wave' && as > sLo - 1.2 && as < sHi + 1.2 && bBot < 1.12) hit = true;
            else if (a.kind === 'strike' && at >= a.warn - 0.06 && at < a.warn + a.blast && a.s > sLo - 2.05 && a.s < sHi + 2.05 && dxMinTest(a.x) < 1.48 && bBot < 2.6) hit = true;
            else if (a.kind === 'blade' && (a.active || at >= a.warn) && as > sLo - 1.1 && as < sHi + 1.1 && Math.abs(x - a.x) < 1.22 && bBot < 1.9) hit = true;
          }
          if (hit) { cost += 1500 + (H - t) * 140; break; }

          for (let di = 0, dj = 0; di < dew.length; di += 4, dj++) {
            if (taken[dj]) continue;
            if (Math.abs(dew[di] - s) < 1.15 && Math.abs(dew[di + 1] - x) < 1.05 && Math.abs(dew[di + 2] - (y + 0.62)) < 1.1) {
              taken[dj] = 1; cost -= 0.7 * dew[di + 3];
            }
          }
        }

        if (cost < bestCost - 1e-6) { bestCost = cost; best = cand; }
      }

      if (best) {
        if (best.dl < 0) run.moveLeft(); else if (best.dl > 0) run.moveRight();
        if (mem.hopAt < 0 && best.hopD2 !== undefined) { mem.hopAt = now + 0.15; mem.hopD = best.hopD2; }
        if (best.act === 'jump') { run.pressJump(); mem.releaseAt = now + best.relIn; }
        else if (best.act === 'roll') { run.pressDown(); run.releaseJump(); mem.releaseAt = -1; }
        else if (best.relIn === 0) { run.releaseJump(); mem.releaseAt = -1; }
        else mem.releaseAt = now + best.relIn;
      }
    }
  }

  G.autopilot = autopilot;
  G.resetAutopilot = run => botMem.delete(run);
  if (typeof module !== 'undefined' && module.exports) module.exports = { autopilot };
})();
