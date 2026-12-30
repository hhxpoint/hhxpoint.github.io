'use strict';
/* 关卡表、任务、升级、宝箱：只有资料和计算，不碰画面。 */
(() => {
  /* ───────── 八章海底加两章沙滩，每章五关，第五关是章鱼王 ─────────
     goals：三颗星的条件，第一颗永远是跑到终点（头目关是打倒它）
     mods：rush 水流急、gold 珍珠多、dark 视线差、spring 弹床多、boss 头目 */
  const CH = [
    { zone: 0, stages: [['出门跑跑', []], ['水母弹床', ['spring']], ['捡到好东西', ['gold']], ['河豚别生气', []], ['章鱼王来了', ['boss']]] },
    { zone: 1, stages: [['市集开张', []], ['抢水流', ['rush']], ['箱子堆堆乐', []], ['月圆退潮', ['dark']], ['章鱼王翻摊', ['boss']]] },
    { zone: 4, stages: [['第一口冷气', []], ['冰上弹跳', ['spring']], ['滑步通过', ['rush']], ['碎冰宝库', ['gold']], ['章鱼王打喷嚏', ['boss']]] },
    { zone: 2, stages: [['关灯以后', ['dark']], ['跟着光走', []], ['夜市水流', ['rush']], ['星星弹床', ['spring']], ['章鱼王失眠', ['boss']]] },
    { zone: 5, stages: [['小火慢炖', []], ['烟囱巷', []], ['沸腾水流', ['rush']], ['火山淘金', ['gold']], ['章鱼王上火', ['boss']]] },
    { zone: 3, stages: [['骨头散步道', []], ['肋骨隧道', ['dark']], ['借路一下', ['spring']], ['大骨水流', ['rush']], ['章鱼王啃骨头', ['boss']]] },
    { zone: 6, stages: [['龙宫大门', []], ['金库没锁', ['gold']], ['石狮值班', []], ['宴会弹床', ['spring', 'gold']], ['章鱼王逼宫', ['boss']]] },
    { zone: 7, stages: [['星河入口', []], ['霓虹急流', ['rush']], ['看不见的路', ['dark', 'gold']], ['飞越星河', ['spring', 'rush']], ['章鱼王决战', ['boss']]] },
    // 跑出海面，上岸了
    { zone: 8, stages: [['上岸第一步', []], ['阳伞阵', []], ['沙滩弹床', ['spring']], ['退潮捡宝', ['gold']], ['章鱼王晒太阳', ['boss']]] },
    { zone: 9, stages: [['夕阳散步', []], ['码头冲冲冲', ['rush']], ['摊子还没收', ['gold']], ['烟火前夕', ['spring', 'rush']], ['章鱼王最后一搏', ['boss']]] },
  ];
  // 第一次出现的新东西，开场卡片上会介绍
  const NEW = { '1-2': '踩下去！', '1-3': '集满「借壳逃生」', '1-4': '踩扁它', '1-5': '捡砲弹打它', '2-1': '踩上鲸鱼', '2-2': '跟着水流冲', '9-1': '上岸了！' };
  // 第二颗星要捡几颗珍珠：照每一关路上实际的数量抓六成左右（改了路线生成就要重算）
  const PEARLS = [30, 55, 100, 55, 60, 70, 70, 85, 65, 70, 65, 100, 65, 135, 80, 50, 60, 85, 100, 90, 65, 80, 70, 135, 100, 70, 65, 105, 45, 110, 70, 140, 155, 175, 120, 110, 75, 150, 130, 130, 145, 115, 170, 200, 140, 120, 125, 185, 130, 150];
  G.CHAPTERS = CH.map((c, i) => ({ n: i + 1, zone: c.zone, name: G.ZONES[c.zone].name }));
  const goalText = { finish: () => '跑到终点', boss: () => '打倒章鱼王', pearls: n => `捡 ${n} 颗珍珠`, near: n => `惊险闪过 ${n} 次`, mult: n => `连击达到 ×${n}`, fever: n => `发动狂潮 ${n} 次`, whole: () => '壳一次都没破', stomp: n => `踩扁 ${n} 只河豚`, chests: n => `找到 ${n} 个宝箱` };
  G.goalText = g => goalText[g.k](g.n);

  G.STAGES = CH.flatMap((c, i) => c.stages.map(([name, mods], j) => {
    const id = `${i + 1}-${j + 1}`, boss = mods.includes('boss'), gold = mods.includes('gold'), v0 = Math.min(27, 13.5 + i * 1.55 + j * .45) * (mods.includes('rush') ? 1.1 : 1), h = Math.min(.8, i * .1 + j * .035);
    const len = 420 + i * 75 + j * 55, third = [['near', 2 + (i >> 1)], ['mult', Math.min(7, 3 + (i >> 1))], ['fever', i < 4 ? 1 : 2], i || j > 2 ? ['stomp', 1 + (i >> 1)] : ['mult', 3], ['whole', 0]][(j + (j < 4 ? i : 0)) % (j < 4 ? 4 : 5)];
    return {
      id, idx: i * 5 + j, ch: i, n: j + 1, name, zone: c.zone, mods, boss, len: boss ? 1e9 : len, v0, v1: Math.min(33, v0 + 4 + i * .3), h0: h, h1: Math.min(1, h + .22 + i * .02), seed: 7001 + i * 131 + j * 17,
      hp: boss ? 4 + (i >> 1) : 0, news: NEW[id] || '', prize: 30 + i * 15 + j * 5 + (boss ? 40 : 0),
      focus: [...new Set([...mods.filter(m => m === 'spring'), ...(mods.includes('rush') ? ['surge'] : []), ...(third[0] === 'stomp' || id === '1-4' ? ['puffer'] : []), ...(id === '3-3' ? ['slider'] : []), ...(id === '2-1' ? ['whale'] : [])])],
      // 教学顺序：前几关一次只加一样新东西
      has: { whale: i > 0, spring: i > 0 || j >= 1, power: i > 0 || j >= 2, letter: !boss && (i > 0 || j >= 2), puffer: i > 0 || j >= 3, surge: i > 1 || i === 1 && j >= 1, chest: i > 1 || i === 1 && j >= 2, slider: i > 2 || i === 2 && j >= 2 },
      goals: [{ k: boss ? 'boss' : 'finish', n: 0 }, { k: 'pearls', n: PEARLS[i * 5 + j] }, { k: third[0], n: third[1] }],
    };
  }));
  G.stage = id => G.STAGES.find(s => s.id === id);
  // 这一局达成了哪几颗星：[true, false, true]
  G.judge = (stage, run) => stage.goals.map(g => ({ finish: () => run.won, boss: () => run.won, pearls: () => run.pearls >= g.n, near: () => run.near >= g.n, mult: () => run.topMult >= g.n, fever: () => run.fevers >= g.n, whole: () => run.won && run.breaks === 0, stomp: () => run.stomps >= g.n, chests: () => run.chests >= g.n })[g.k]());

  /* ───────── 任务：同时三个，完成就换新的，数字慢慢变大 ─────────
     one: true 表示要在同一局里做到 */
  const MIS = [
    { k: 'pearls', t: n => `捡 ${n} 颗珍珠`, n: [120, 250, 500, 900] }, { k: 'near', t: n => `惊险闪过 ${n} 次`, n: [8, 18, 35, 60] }, { k: 'stomps', t: n => `踩扁 ${n} 只河豚`, n: [4, 10, 20, 40] },
    { k: 'smashes', t: n => `撞碎 ${n} 个障碍`, n: [15, 40, 80, 150] }, { k: 'fevers', t: n => `发动狂潮 ${n} 次`, n: [2, 5, 10, 18] }, { k: 'springs', t: n => `踩弹床 ${n} 次`, n: [4, 10, 20, 40] },
    { k: 'dist', t: n => `总共跑 ${n} 公尺`, n: [1500, 4000, 8000, 15000] }, { k: 'powers', t: n => `捡 ${n} 个道具`, n: [4, 10, 20, 35] }, { k: 'wins', t: n => `过 ${n} 关`, n: [2, 4, 7, 10] },
    { k: 'topMult', one: true, t: n => `一局内连击到 ×${n}`, n: [4, 5, 6, 8] }, { k: 'perfects', t: n => `完美动作 ${n} 次`, n: [5, 15, 30, 60] }, { k: 'words', t: n => `集满「借壳逃生」${n} 次`, n: [1, 2, 4, 6] },
  ];
  G.mission = m => { const d = MIS[m.i], n = d.n[Math.min(m.lv, d.n.length - 1)]; return { text: d.t(n), n, have: Math.min(n, Math.floor(m.have)), prize: 40 + m.lv * 35 + m.i % 3 * 10, key: d.k, one: !!d.one }; };
  // 补满三个任务。done 记录每种做过几次，做越多次目标越大
  G.dealMissions = (list, done) => {
    while (list.length < 3) {
      const free = MIS.map((_, i) => i).filter(i => !list.some(m => m.i === i)), low = Math.min(...free.map(i => done[i] || 0)), pool = free.filter(i => (done[i] || 0) === low), i = pool[Math.random() * pool.length | 0];
      list.push({ i, lv: done[i] || 0, have: 0 });
    }
    return list;
  };
  // 把一局的成绩算进任务，回传 [{ text, n, was, have, prize, done }]
  G.scoreMissions = (list, tally) => list.map(m => {
    const q = G.mission(m), was = q.have, v = tally[q.key] || 0; m.have = q.one ? Math.max(m.have, v) : m.have + v;
    return { ...q, was, have: Math.min(q.n, Math.floor(m.have)), done: m.have >= q.n };
  });

  /* ───────── 升级：道具和狂潮的持续时间，各五级 ───────── */
  G.UPGRADES = { ...Object.fromEntries(Object.entries(G.POWERS).map(([k, p]) => [k, { name: p.name, desc: p.tag, unit: '秒', at: lv => p.t + p.up * lv }])), fever: { name: '狂潮', desc: '一路撞碎，分数两倍', unit: '秒', at: lv => G.CFG.FEVER_T + .7 * lv } };
  G.UP_MAX = 5;
  G.upPrice = lv => [80, 180, 350, 600, 1000][lv];

  /* ───────── 宝箱：大多是珍珠，偶尔有大奖 ───────── */
  G.openChest = (r = Math.random) => { const q = r(); return q < .06 ? { kind: 'jackpot', pearls: 200 } : q < .3 ? { kind: 'big', pearls: 60 + (r() * 5 | 0) * 5 } : { kind: 'small', pearls: 20 + (r() * 5 | 0) * 4 }; };

  /* ───────── 每日挑战：同一天每次都是同一条路，第一次过关有大奖 ───────── */
  G.dailyStage = day => {
    let h = 7; for (const c of day) h = Math.imul(h, 31) + c.charCodeAt(0) | 0; const R = G.rng(h), pick = a => a[R() * a.length | 0], zone = R() * G.ZONES.length | 0, mods = [...new Set([pick(['rush', 'gold', 'spring']), pick(['gold', 'dark', 'spring'])])], v0 = 18 + R() * 4;
    return { id: 'daily', daily: true, idx: -1, ch: 0, n: 0, name: '每日挑战', zone, mods, boss: false, len: 1000, v0, v1: v0 + 6, h0: .3, h1: .7, seed: h >>> 1, hp: 0, news: '', prize: 150,
      focus: [pick(['spring', 'puffer', 'surge', 'slider', 'whale'])], has: { whale: 1, spring: 1, power: 1, letter: 1, puffer: 1, surge: 1, chest: 1, slider: 1 },
      goals: [{ k: 'finish', n: 0 }, { k: 'mult', n: 5 }, { k: pick(['fever', 'near', 'stomp']), n: 2 }] };
  };

  /* ───────── 成就：看累积的总数，达成一次送一次 ───────── */
  G.ACHIEVE = [
    ['first', '踏出第一步', '过第一关', 'stages', 1, 30], ['ch1', '珊瑚街通', '打赢第一次章鱼王', 'bosses', 1, 60], ['half', '海底老手', '过 25 关', 'stages', 25, 200], ['shore', '终于上岸', '过 40 关，跑出海面', 'stages', 40, 400], ['all', '大浪追不到', '过完 50 关', 'stages', 50, 800],
    ['star30', '摘星星', '拿到 30 颗星', 'stars', 30, 120], ['star90', '满天星', '拿到 90 颗星', 'stars', 90, 300], ['star150', '一颗都不放过', '拿到全部 150 颗星', 'stars', 150, 1500],
    ['pearl1', '小富翁', '总共捡 1,000 颗珍珠', 'pearls', 1000, 80], ['pearl2', '珍珠大王', '总共捡 10,000 颗珍珠', 'pearls', 10000, 400], ['dist1', '跑一场马拉松', '总共跑 42,195 公尺', 'dist', 42195, 400], ['smash1', '拆除大队', '总共撞碎 300 个障碍', 'smashes', 300, 150],
    ['stomp1', '河豚按摩师', '总共踩扁 50 只河豚', 'stomps', 50, 120], ['ride1', '鲸鱼乘客', '骑鲸鱼 10 次', 'rides', 10, 120], ['fever1', '停不下来', '发动狂潮 50 次', 'fevers', 50, 200], ['near1', '差一点点', '惊险闪过 200 次', 'near', 200, 200],
    ['word1', '识字的螃蟹', '集满「借壳逃生」5 次', 'words', 5, 150], ['combo8', '满档', '连击达到 ×8', 'topMult', 8, 100], ['daily7', '天天报到', '完成 7 次每日挑战', 'dailies', 7, 300], ['boss10', '章鱼王的克星', '打赢全部 10 次章鱼王', 'bosses', 10, 600],
  ].map(([id, name, text, key, n, prize]) => ({ id, name, text, key, n, prize }));
  G.starCount = stars => Object.values(stars).reduce((a, s) => a + s.filter(Boolean).length, 0);
  G.hatOpen = (h, save) => G.HATS[h].stars ? G.starCount(save.stars) >= G.HATS[h].stars : save.hats.includes(h);

  /* 每天第一次打开：连续几天越送越多，第七天之后维持最大奖 */
  G.dailyGift = streak => [30, 40, 50, 65, 80, 100, 150][Math.min(6, Math.max(0, streak - 1))];
})();
