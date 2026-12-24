'use strict';
/* bot.js — 公平自动驾驶：只看前方真实障碍与鱼群做局部决策（与玩家可用信息一致），不瞬移、不改规则。 */
(() => {
  const CFG = G.CFG;
  const state = { cd: 0, wantSlide: 0, holdT: 0, lastJumpT: -9 };

  function reset() { state.cd = 0; state.wantSlide = 0; state.holdT = 0; state.lastJumpT = -9; }

  // 评估某车道在 [dsMin, dsMax] 内风险分数与收益
  function laneCost(sim, lane, dsMin, dsMax) {
    let cost = Math.abs(lane - sim.lanePos) * 1.6;
    const x = lane * CFG.LANE;
    for (const e of sim.items) {
      if (e.taken || e.hit) continue;
      const ds = e.s - sim.s;
      if (ds < dsMin - 4 || ds > dsMax + 4) continue;
      if (e.type === 'fish' || e.type === 'conch') {
        if (ds >= dsMin && ds <= dsMax && Math.abs(e.lane - lane) < .2) cost -= e.type === 'conch' ? 1.1 : .55;
        continue;
      }
      if (e.type === 'glyph' || e.type === 'bubble') {
        if (ds >= dsMin && ds <= dsMax && Math.abs(e.lane - lane) < .2) cost -= 3.5;
        continue;
      }
      if (e.type === 'wind') {
        if (ds >= dsMin && ds <= dsMax && Math.abs(e.lane - lane) < .2) cost -= 2.2;
        continue;
      }
      if (e.type === 'ramp') {
        if (ds >= dsMin && ds <= dsMax && Math.abs(e.lane - lane) < .2) cost -= 9;
        continue;
      }
      let ex = e.x;
      if (e.type === 'crab') {
        // 预判到达时刻螃蟹横向位置
        const tEta = ds / Math.max(8, sim.speed);
        ex = Math.sin((sim.time + tEta) * e.speed + e.phase) * CFG.LANE;
      }
      const lat = Math.abs(ex - x);
      if (lat < 1.45) {
        const w = e.type === 'block' ? 60 : e.type === 'gap' ? 26 : e.type === 'slide' ? 5 : 12;
        if (ds >= dsMin - 1.5 && ds <= dsMax + 1.2) cost += w;
        else if (ds < dsMin && ds >= dsMin - 4) cost += w * .3;
      }
    }
    return cost;
  }

  function tick(sim, dt, perfect = true) {
    if (sim.dead) return;
    state.cd = Math.max(0, state.cd - dt);
    state.holdT = Math.max(0, state.holdT - dt);
    if (state.holdT <= 0 && sim.jumpHeld) sim.releaseJump();

    const horizon = 14 + sim.speed * .78;
    const costs = [-1, 0, 1].map((L) => laneCost(sim, L, 1.6, horizon));

    // 优先换到成本显著更低的车道；上一次换道接近到位前不反悔，避免骑线抖动
    const settled = Math.abs(sim.lanePos - sim.lane) < 0.22;
    if (state.cd <= 0 && sim.diveT <= 0 && settled) {
      const curCost = costs[sim.lane + 1] - 8; // 留在当前车道的惯性奖励
      let bestL = sim.lane;
      for (const L of [-1, 0, 1]) {
        if (Math.abs(L - sim.lane) > 1) continue;
        if (costs[L + 1] < curCost && costs[L + 1] < costs[bestL + 1] - (bestL === sim.lane ? 0 : 3)) bestL = L;
      }
      if (bestL !== sim.lane) {
        sim.laneMove(bestL - sim.lane);
        state.cd = .22;
      }
    }

    // 近处威胁：只对可跳过/可踩/水洼起跳；block 交给换道；slide 交给低伏
    let nearest = null, nearestDs = 1e9;
    let slideAhead = false, gapAhead = false, blockNear = false;
    for (const e of sim.items) {
      if (e.taken || e.hit) continue;
      const ds = e.s - sim.s;
      if (ds < -.5 || ds > 22) continue;
      let ex = e.x;
      if (e.type === 'crab') {
        const tEta = ds / Math.max(8, sim.speed);
        ex = Math.sin((sim.time + tEta) * e.speed + e.phase) * CFG.LANE;
      }
      const onMe = e.type === 'gap' ? Math.abs(ex - sim.x) < 1.35 : Math.abs(ex - sim.x) < 1.2;
      if (!onMe) continue;
      if (e.type === 'jump' || e.type === 'crab' || e.type === 'gap') {
        if (ds < nearestDs) { nearestDs = ds; nearest = e; }
        if (e.type === 'gap' && ds < 9) gapAhead = true;
      } else if (e.type === 'block' && ds < 10) {
        blockNear = true;
      } else if (e.type === 'slide' && ds < 8) {
        slideAhead = true;
      }
    }

    if (sim.feverT > 0 || sim.surgeT > 0) {
      // 狂潮/顺风无敌撞碎，保持直行吃鱼即可，除非前方 block 超出 smash 保护
    } else {
      if (!sim.grounded && !sim.flying) {
        if (sim.diveT > 0 && sim.y < 1.6) sim.gliding = false;
        else if (sim.y > 1.2 && (nearestDs > 7 || gapAhead) && sim.vy < -2 && perfect) {
          sim.jumpHeld = true; sim.gliding = true;
        }
      } else if (sim.grounded) {
        sim.gliding = false;
        const jumpAt = Math.max(3.0, sim.speed * (nearest && nearest.type === 'gap' ? .34 : .26));
        if (nearest && nearestDs < jumpAt && nearestDs > .8) {
          sim.jump();
          state.lastJumpT = sim.time;
          state.holdT = nearest.type === 'gap' ? .55 : .30;
        } else if (slideAhead && state.wantSlide <= 0) {
          sim.slide(); state.wantSlide = .3;
        } else if (blockNear && nearest && nearestDs < sim.speed * .5) {
          // 前方近处同时有 block 与矮栏：优先换到无 block 的车道
          let bestL = sim.lane;
          for (const L of [-1, 0, 1]) if (costs[L + 1] < costs[bestL + 1] - 1) bestL = L;
          if (bestL !== sim.lane && state.cd <= 0) { sim.laneMove(bestL - sim.lane); state.cd = .1; }
        }
      }
      state.wantSlide = Math.max(0, state.wantSlide - dt);
    }

    // 已经在空中且高度足够：躲开下方未跳过的障碍
    if (!sim.grounded && !sim.flying && sim.vy < -4 && sim.jumps < 2 && nearest && nearestDs < 5.5 && sim.y < 1.5) {
      sim.jump();
    }
    void gapAhead;
  }

  G.Bot = { tick, reset };
})();
