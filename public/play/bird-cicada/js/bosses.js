'use strict';
/* bosses.js — 15 位全独立雕塑的 Boss（小 Boss×10 + 关底大将×5）与目录元数据
   统一约定：Boss 面朝局部 +Z（面向飞鸟），+Y 向上；tick(dt, st) 驱动呼吸/武器/声囊/符文环等骨骼动画。 */
(() => {
  const { T, TAU, Build, uber, blade, sweep, lathe, vessel, loft } = G.paint;
  const C3 = h => new T.Color(h);
  const mixC = (a, b, t) => a.clone().lerp(b, Math.max(0, Math.min(1, t)));

  let MAT = null;
  function mat() { if (!MAT) MAT = uber({ roughness: .62, metalness: .02 }, { rim: .75, cau: .55 }); return MAT; }

  function box(b, w, h, d, p, c, o = {}) { b.add(new T.BoxGeometry(w, h, d), Object.assign({ p, c }, o)); }
  function cyl(b, r0, r1, h, p, c, o = {}) { b.add(new T.CylinderGeometry(r0, r1, h, o.seg || 12), Object.assign({ p, c }, o)); }
  function sph(b, r, p, s, c, o = {}) { b.add(new T.SphereGeometry(r, o.seg || 14, o.seg2 || 10), Object.assign({ p, s, c }, o)); }
  function cone(b, r, h, p, c, dir = [0, 1, 0], o = {}) {
    const m = new T.Matrix4().compose(new T.Vector3(...p), new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...dir).normalize()), new T.Vector3(1, 1, 1));
    b.add(new T.ConeGeometry(r, h, o.seg || 8), Object.assign({ m, c }, o));
  }
  function mesh(parent, b) { const m = new T.Mesh(b.done(), mat()); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; }

  function eyes(b, xs, y, z, r, o = {}) {
    const list = Array.isArray(xs) ? xs : [-xs, xs];
    for (const x of list) {
      if (o.white !== false) sph(b, r * 1.12, [x, y, z], [1, 1.08, .65], o.whiteCol || '#fffaf0', { seg: 12 });
      sph(b, r * .88, [x + (o.lookX || 0), y + (o.lookY || 0), z + r * .32], [1, 1, .8], o.iris || '#1a1026', { gloss: .95, glow: o.glow || 0, seg: 14 });
      sph(b, r * .26, [x - r * .24, y + r * .30, z + r * .72], 1, '#ffffff', { glow: 3.2, seg: 6 });
    }
  }

  function bambooHat(r = 1.3, col = '#d8ba72') {
    const b = new Build();
    const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push([r * (1 - t), .55 * Math.pow(t, .85)]); }
    b.add(lathe(pts, 24), { c: (v) => { const ring = Math.floor(Math.hypot(v.x, v.z) / r * 10) % 2; return ring ? C3(col) : mixC(C3(col), C3('#b38f48'), .45); }, gloss: .25 });
    b.add(new T.TorusGeometry(r, .035, 8, 32), { r: [Math.PI / 2, 0, 0], c: '#8e6c35' });
    // 编织放射纹
    for (let i = 0; i < 16; i++) { const a = i / 16 * TAU; b.add(sweep([[Math.cos(a) * r * .18, .49, Math.sin(a) * r * .18], [Math.cos(a) * r * .98, .02, Math.sin(a) * r * .98]], () => .012, 3, 4), { c: '#b28e49' }); }
    return b.done();
  }

  function scytheGroup(len = 2.4, bladeCol = '#b8ffe6', poleCol = '#2e7d4f', serrated = true) {
    const g = new T.Group(), b = new Build();
    b.add(sweep([[0, 0, 0], [0, len * .24, len * .18], [0, len * .42, len * .24]], t => .11 * len / 2.4, 8, 8), { c: poleCol, gloss: .4 });
    // 镰刀弯刃：沿 +Y 延展并向 +Z 弯出锋利弧度
    const L = len;
    b.add(blade([[0, len * .38, len * .24], [0, L * .72, L * .40], [0, L * 1.08, L * .30], [0, L * 1.25, L * .08]],
      t => .20 * (1 - t * .85) + .05, t => .045 * (1 - t * .7), [0, 0, 1], [1, 0, 0], 12, 6), {
      c: (v, n) => n.z > .2 ? C3('#f4fff9') : C3(bladeCol), gloss: .85, glow: .35,
    });
    if (serrated) {
      for (let i = 0; i < 7; i++) {
        const t = .12 + i * .10;
        cone(b, .06 * len / 2.4, .22 * len / 2.4, [0, len * (.46 + t * .5), len * (.30 + Math.sin(t * 3) * .08) + .12], bladeCol, [0, .3, -1], { seg: 4, glow: .3 });
      }
    }
    // 刀柄红穗
    b.add(sweep([[0, 0, 0], [.06, -.2 * len / 2.4, -.12], [-.05, -.45 * len / 2.4, -.2]], t => .05 * (1 - t * .5), 5, 5), { c: '#ff3d2b', sway: .05 });
    mesh(g, b);
    return g;
  }

  /* ================= 15 只 Boss 构造器 ================= */
  const BUILDERS = {
    /* 1. 竹叶螳影（小） */
    leaf_mantis() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 1.1;
      const b = new Build();
      b.add(sweep([[0, -.7, -.1], [0, .1, 0], [0, .65, .18]], t => .26 * (1 - t * .35), 10, 10), { c: (v, n) => mixC(C3('#5da843'), C3('#93d95c'), n.y * .5 + .5), gloss: .35 });
      b.add(sweep([[0, -.5, -.15], [0, -1.3, -.55], [0, -1.5, -1.1]], t => .24 * (1 - t * .75), 8, 8), { c: '#6ab84d' });
      // 叶形披风
      b.add(blade([[0, .55, -.15], [0, -.1, -.75], [0, -.95, -1.15]], t => .72 * Math.sin(Math.PI * (.15 + .85 * t)), () => .03, [1, 0, 0], [0, 1, 0], 8, 8), { c: ['#3d8f3e', '#77c855'], two: true, sway: .06 });
      // 三角小螳头
      b.add(new T.OctahedronGeometry(.48, 0), { p: [0, .88, .32], s: [1.15, .85, .95], c: '#7ccd52', flat: true, gloss: .4 });
      eyes(b, .28, .96, .62, .17, { iris: '#ff9f1c' });
      for (const s of [-1, 1]) b.add(sweep([[s * .15, 1.2, .4], [s * .4, 1.7, .65], [s * .65, 1.95, .8]], () => .02, 5, 4), { c: '#a4e878' });
      // 腿
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) {
        b.add(sweep([[s * .2, -.3 - k * .2, -.1], [s * .65, -.4 - k * .15, -.25], [s * .75, -1.0, .1]], () => .035, 4, 5), { c: '#4c8c3b' });
      }
      mesh(body, b);
      const armR = scytheGroup(1.25, '#d6ffe8', '#4c9a3e', false); armR.position.set(-.35, .35, .2); armR.rotation.z = .4; body.add(armR);
      const armL = scytheGroup(1.05, '#c8f5dc', '#4c9a3e', false); armL.position.set(.35, .35, .2); armL.rotation.z = -.4; body.add(armL);
      return { group: root, body, head: body, armL, armR };
    },

    /* 2. 抱笋竹鼠·团团（小） */
    bamboo_rat() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 1.05;
      const b = new Build();
      sph(b, 1.05, [0, 0, 0], [1.05, 1, .95], (v, n) => n.z > .2 && v.y < .35 ? C3('#f4e2c6') : mixC(C3('#8a6747'), C3('#b28d67'), n.y * .5 + .5), { seg: 20, seg2: 14, gloss: .25 });
      // 圆腮帮 + 耳朵
      for (const s of [-1, 1]) {
        sph(b, .42, [s * .62, .32, .72], [1, .95, .8], '#d8b28c');
        sph(b, .36, [s * .72, 1.0, .05], [1, 1, .5], '#9c7754');
        sph(b, .22, [s * .72, 1.0, .16], [1, 1, .4], '#f2b6ad');
        // 小短腿
        sph(b, .28, [s * .5, -.9, .25], [1, .8, 1.2], '#8a6747');
      }
      // 红头巾
      b.add(new T.TorusGeometry(.82, .11, 10, 24), { p: [0, .72, .2], r: [Math.PI / 2 + .32, 0, 0], c: '#e83b28' });
      b.add(blade([[0, 0, 0], [.25, .1, -.4], [.45, -.2, -.8]], t => .14, () => .03, [0, 1, 0], [0, 0, 1], 5, 5), { p: [-.3, .8, -.65], c: '#e83b28', sway: .06 });
      // 鼻子胡须
      sph(b, .12, [0, .45, 1.02], 1, '#e86a6a', { gloss: .7 });
      for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b.add(sweep([[s * .3, .36, .96], [s * 1.0, .4 + k * .1, .95]], () => .008, 2, 4), { c: '#3b2b20' });
      // 大门牙
      box(b, .16, .22, .08, [0, .2, 1.0], '#fffdf0');
      // 条纹尾巴
      for (let i = 0; i < 7; i++) cyl(b, .18 - i * .018, .2 - i * .018, .2, [0, -.6 - i * .06, -.95 - i * .18], i % 2 ? '#5b4330' : '#9c7a58', { r: [1.1, 0, 0], seg: 8 });
      eyes(b, .38, .62, .86, .15, { iris: '#2b1a10' });
      mesh(body, b);

      // 抱着的巨大竹笋（独立 Group 方便晃动）
      const shootG = new T.Group(); shootG.position.set(0, -.15, .95); shootG.rotation.x = -.55; body.add(shootG);
      const sb = new Build();
      sb.add(vessel([[0, -.7], [.42, -.7], [.45, -.2], [.34, .45], [.16, .95], [0, 1.2]], 14, 18), {
        c: v => Math.floor(Math.atan2(v.z, v.x) * 3.5 + v.y * 4) % 2 ? C3('#8e6b3e') : C3('#e2c98e'), gloss: .25,
      });
      sb.add(sweep([[0, -.6, .4], [0, -.2, .42], [0, .2, .36]], t => .035, 4, 5), { c: '#5cff9d', glow: 1.6 }); // 荧光准星带
      mesh(shootG, sb);
      return { group: root, body, head: body, extra: shootG, tick: (dt, st, t) => {
        body.position.y = 1.05 + Math.sin(t * 3.4) * .09;
        shootG.rotation.z = Math.sin(t * 2.6) * .12;
        body.rotation.z = Math.sin(t * 2.6) * .06 + (st.hit ? Math.sin(t * 50) * .18 * st.hit : 0);
      } };
    },

    /* 3. 青刃螳螂·阿刃（第一章关底） */
    mantis_lord() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 2.2;
      const b = new Build();
      // 修长倒三角胸廓与腹甲
      b.add(sweep([[0, -1.6, -.35], [0, -.4, -.05], [0, .65, .15]], t => .34 + t * .14, 12, 12), { c: (v, n) => mixC(C3('#1f6e43'), C3('#4fc46b'), n.y * .5 + .5), gloss: .5 });
      b.add(sweep([[0, -.9, -.3], [0, -1.9, -.9], [0, -2.4, -1.5]], t => .34 * (1 - t * .7), 10, 10), { c: '#2b8c4e', gloss: .45 });
      // 金黑胸甲环带
      for (let k = 0; k < 3; k++) cyl(b, .42 - k * .03, .44 - k * .03, .12, [0, -.5 + k * .38, .02], '#1c3b2e', { r: [.2, 0, 0], seg: 12 });
      // 朱红腰带飘带
      b.add(new T.TorusGeometry(.4, .07, 8, 20), { p: [0, -.95, -.12], r: [Math.PI / 2 + .2, 0, 0], c: '#e83b28' });
      for (const s of [-1, 1]) b.add(blade([[0, 0, 0], [s * .1, -1.0, -.15], [s * .3, -1.9, -.45]], t => .13, () => .025, [1, 0, 0], [0, 0, 1], 6, 5), { p: [s * .2, -.95, -.4], c: '#ff4b2b', two: true, sway: .14 });
      // 竹叶披风（背后多片大叶）
      for (let k = -2; k <= 2; k++) {
        b.add(blade([[0, 0, 0], [0, -1.3, -.5], [0, -2.9, -.9]], t => .38 * Math.sin(Math.PI * (.12 + .85 * t)), () => .03, [1, 0, 0], [0, 1, 0], 8, 6), {
          p: [k * .24, .6, -.32], r: [.15, k * .18, k * -.12], c: ['#1e7a43', '#53b856'], two: true, sway: .12,
        });
      }
      // 标志性三角螳头（尖朝下颏）
      b.add(new T.ConeGeometry(.68, .85, 3), { p: [0, 1.12, .34], r: [-1.25, 0, Math.PI], s: [1.15, 1, 1.35], c: '#66c957', flat: true, gloss: .45 });
      b.add(new T.OctahedronGeometry(.52, 0), { p: [0, 1.34, .36], s: [1.3, .68, 1.0], c: '#4ea845', flat: true });
      // 发光翡翠复眼
      for (const s of [-1, 1]) {
        b.add(new T.SphereGeometry(.24, 12, 10), { p: [s * .48, 1.36, .55], s: [1.2, .85, 1], c: '#b9ff38', glow: 1.3, gloss: .8 });
        b.add(new T.SphereGeometry(.1, 8, 8), { p: [s * .53, 1.36, .73], s: [.7, 1.3, .6], c: '#142410', gloss: .9 });
      }
      // 长触角
      for (const s of [-1, 1]) b.add(sweep([[s * .2, 1.55, .42], [s * .7, 2.25, .7], [s * 1.35, 2.65, 1.1]], t => .026 * (1 - t * .6), 8, 5), { c: '#b8ef7a' });
      // 后肢站立（反关节长腿）
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
        const z = -.35 - k * .5;
        b.add(sweep([[s * .32, -1.1, z], [s * 1.1, -.4 - k * .1, z - .3], [s * .95, -2.15, z + .25]], () => .075, 5, 6), { c: '#34884a' });
      }
      mesh(body, b);
      // 双臂巨镰（主角特写级）
      const armR = scytheGroup(2.6, '#d8fff0', '#277a48', true); armR.position.set(-.62, .55, .2); armR.rotation.set(-.3, .2, -.55); body.add(armR);
      const armL = scytheGroup(2.6, '#d8fff0', '#277a48', true); armL.position.set(.62, .55, .2); armL.rotation.set(-.3, -.2, .55); body.add(armL);
      return { group: root, body, head: body, armL, armR, height: 4.6 };
    },

    /* 4. 小蛙鼓手·呱呱（小） */
    frog_drummer() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = .95;
      const b = new Build();
      sph(b, .95, [0, 0, 0], [1.15, .98, .95], (v, n) => n.z > .25 && v.y < .35 ? C3('#f7f2b8') : mixC(C3('#7bc23a'), C3('#a9e34f'), n.y * .5 + .5), { seg: 20, seg2: 14 });
      // 蛙眼鼓包（头顶两侧凸眼）
      for (const s of [-1, 1]) {
        sph(b, .32, [s * .52, .78, .36], 1, '#8fd145');
        eyes(b, [s * .52], .80, .64, .22, { iris: '#e8a317' });
        sph(b, .12, [s * .66, .32, .82], [1.3, .7, .4], '#ff8f9e'); // 腮红
      }
      // 宽嘴巴笑弧
      b.add(new T.TorusGeometry(.56, .035, 8, 24, Math.PI), { p: [0, .28, .86], r: [0, 0, Math.PI + .0], c: '#2b4a1c' });
      // 肚皮太鼓
      cyl(b, .62, .62, .5, [0, -.18, .85], '#d83424', { r: [Math.PI / 2, 0, 0], seg: 20 });
      cyl(b, .6, .6, .04, [0, -.18, 1.11], '#fff2d8', { r: [Math.PI / 2, 0, 0], seg: 20 });
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; sph(b, .045, [Math.cos(a) * .62, -.18 + Math.sin(a) * .62, 1.02], 1, '#ffd257', { seg: 6 }); }
      // 后腿蹲坐
      for (const s of [-1, 1]) sph(b, .36, [s * .85, -.65, .15], [1.1, .7, 1.4], '#6eb532');
      mesh(body, b);
      const mkStick = () => { const g = new T.Group(), sb = new Build(); cyl(sb, .04, .04, .95, [0, .4, 0], '#c99352', { seg: 6 }); sph(sb, .13, [0, .88, 0], 1, '#ff5733', { seg: 10 }); mesh(g, sb); return g; };
      const armL = mkStick(), armR = mkStick();
      armL.position.set(.85, .35, .3); armR.position.set(-.85, .35, .3); body.add(armL, armR);
      return { group: root, body, head: body, armL, armR, tick: (dt, st, t) => {
        const beat = t * (st.mode === 'duel' ? 7.5 : 5);
        body.position.y = .95 + Math.abs(Math.sin(beat)) * .14;
        armL.rotation.set(-1.1 + Math.sin(beat) * .75, 0, -.4); armR.rotation.set(-1.1 - Math.sin(beat) * .75, 0, .4);
      } };
    },

    /* 5. 夜鹭渔翁·长喙（小） */
    heron_fisher() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 1.9;
      const b = new Build();
      sph(b, .75, [0, 0, 0], [.85, 1.15, 1.05], (v, n) => mixC(C3('#eef2f8'), C3('#4d6487'), clamp01((v.y + .2) / .5)), { seg: 16 });
      // 长脖子 + 头
      b.add(sweep([[0, .55, .2], [0, 1.15, .3], [0, 1.55, .2]], t => .2 - t * .04, 8, 9), { c: '#dde6f2' });
      sph(b, .34, [0, 1.68, .22], [1, .95, 1.2], '#1d283b');
      // 长尖黄喙
      cone(b, .13, 1.25, [0, 1.62, 1.05], '#f2b52c', [0, -.12, 1], { seg: 10 });
      eyes(b, .27, 1.72, .42, .11, { iris: '#e84828' });
      // 脑后两根白色饰羽
      for (const s of [-1, 1]) b.add(blade([[0, 0, 0], [0, -.1, -.6], [0, -.35, -1.3]], t => .04 * (1 - t * .8), () => .01, [1, 0, 0], [0, 1, 0], 5, 4), { p: [s * .08, 1.76, -.1], c: '#ffffff', sway: .06 });
      // 双翼（翅膀当手臂用）
      const wl = new T.Group(), wr = new T.Group(), lb = new Build(), rb = new Build();
      lb.add(blade([[0, 0, 0], [.5, -.3, -.2], [1.1, -.8, -.5]], t => .3 * (1 - t * .4), () => .08, [0, 0, 1], [0, 1, 0], 6, 6), { c: ['#4b6182', '#2c3c58'], two: true });
      mesh(wl, lb); wl.position.set(.65, .35, 0); body.add(wl);
      rb.add(blade([[0, 0, 0], [.5, -.3, -.2], [1.1, -.8, -.5]], t => .3 * (1 - t * .4), () => .08, [0, 0, 1], [0, 1, 0], 6, 6), { c: ['#4b6182', '#2c3c58'], two: true });
      const wrm = mesh(wr, rb); wrm.scale.x = -1; wr.position.set(-.65, .35, 0); body.add(wr);
      // 细黄腿
      for (const s of [-1, 1]) { cyl(b, .045, .04, 1.4, [s * .22, -1.25, 0], '#e8b830', { seg: 6 }); }
      mesh(body, b);
      // 斗笠
      const hat = new T.Mesh(bambooHat(1.25), mat()); hat.position.set(0, 1.92, .2); hat.rotation.x = .12; hat.castShadow = true; body.add(hat);
      // 左翅提灯笼杆，右翅持鱼叉
      const pole = new T.Group(), pb = new Build();
      cyl(pb, .04, .04, 3.6, [0, 0, 1.2], '#b88f4c', { r: [Math.PI / 2 - .35, 0, 0], seg: 8 });
      mesh(pole, pb);
      const lamp = new T.Group(), lmb = new Build();
      lmb.add(vessel([[0, -.4], [.24, -.38], [.34, 0], [.24, .38], [0, .4]], 14, 12), { c: '#ff6b2e', glow: 1.4 });
      cyl(lmb, .16, .16, .08, [0, .42, 0], '#2d1f14', { seg: 10 }); cyl(lmb, .16, .16, .08, [0, -.42, 0], '#2d1f14', { seg: 10 });
      cyl(lmb, .03, .01, .35, [0, -.62, 0], '#ffd257', { seg: 5 });
      mesh(lamp, lmb); lamp.position.set(0, -.3, 2.7); pole.add(lamp); wl.add(pole);
      const spear = new T.Group(), sp = new Build();
      cyl(sp, .045, .045, 3.8, [0, .9, 0], '#8b6238', { seg: 8 }); cone(sp, .11, .55, [0, 3.0, 0], '#d9e4f0', [0, 1, 0], { seg: 6, gloss: .8 });
      sp.add(sweep([[0, 2.6, 0], [.12, 2.35, .08], [.06, 2.1, .12]], t => .045, 4, 5), { c: '#ff3b2b' });
      mesh(spear, sp); spear.position.set(-.3, -.4, .3); spear.rotation.x = .35; wr.add(spear);
      return { group: root, body, head: body, armL: wl, armR: wr, extra: lamp, tick: (dt, st, t) => {
        body.position.y = 1.9 + Math.sin(t * 2.2) * .06;
        body.rotation.z = Math.sin(t * 1.8) * .04;
        wl.rotation.x = Math.sin(t * 2.4) * .18 - .2; lamp.rotation.z = Math.sin(t * 3.1) * .22;
        wr.rotation.x = Math.sin(t * 2.1 + 1) * .12 - .1;
      } };
    },

    /* 6. 鼓腹蛙·卜卜（第二章关底） */
    frog_king() {
      const root = new T.Group(), throne = new T.Group(); root.add(throne);
      const tb = new Build();
      // 巨型重瓣粉莲宝座
      for (let layer = 0; layer < 3; layer++) for (let k = 0; k < 12; k++) {
        const a = k / 12 * TAU + layer * .26, r0 = 1.0 + layer * .45, y0 = 1.05 - layer * .28;
        tb.add(blade([[0, 0, 0], [.8, .35, 0], [1.65, 1.05 - layer * .32, 0]], t => .48 * Math.sin(Math.PI * (.12 + .86 * t)) * (1.1 - layer * .12), () => .07, [0, 0, 1], [0, 1, 0], 8, 8), {
          p: [Math.cos(a) * r0, y0, Math.sin(a) * r0], r: [0, -a, 0], c: ['#ff4f9e', '#ff92c6', '#ffe6f3'], gloss: .3,
        });
      }
      tb.add(vessel([[0, .65], [1.8, .7], [2.3, .95], [2.1, 1.15], [0, 1.2]], 24, 14), { c: '#e9c35a' });
      for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; sph(tb, .12, [Math.cos(a) * 1.85, 1.22, Math.sin(a) * 1.85], 1, '#ffd257', { glow: .5 }); }
      mesh(throne, tb);

      const body = new T.Group(); body.position.y = 2.7; root.add(body);
      const b = new Build();
      sph(b, 1.85, [0, 0, 0], [1.18, 1.02, 1.0], (v, n) => n.z > .25 && v.y < .5 ? C3('#f9f4bf') : mixC(C3('#3fa34d'), C3('#7ed957'), clamp01((n.y + v.z * .4) * .6)), { seg: 26, seg2: 18, gloss: .4 });
      // 肚皮金线云纹
      b.add(new T.TorusGeometry(1.35, .05, 8, 32), { p: [0, -.2, .85], r: [Math.PI / 2 - .4, 0, 0], c: '#e8b83a' });
      // 头顶大叶冠 + 金冠
      b.add(new T.ConeGeometry(1.05, .95, 7), { p: [0, 1.85, -.05], c: '#2c8c4e', flat: true });
      cyl(b, .42, .52, .32, [0, 2.2, .3], '#ffd257', { seg: 8, gloss: .7 });
      for (let k = 0; k < 5; k++) { const a = k / 5 * TAU; cone(b, .1, .34, [Math.cos(a) * .46, 2.48, .3 + Math.sin(a) * .46], '#ffd257', [0, 1, 0]); }
      sph(b, .14, [0, 2.28, .8], 1, '#ff3b6b', { glow: 1.6 });
      // 蛙眼 + 威严粗眉
      for (const s of [-1, 1]) {
        sph(b, .62, [s * 1.08, 1.42, .62], 1, '#5ec254');
        eyes(b, [s * 1.08], 1.48, 1.14, .42, { iris: '#ffae1f' });
        box(b, .95, .2, .3, [s * 1.08, 1.95, 1.2], '#24682e', { r: [0, 0, s * -.25] });
        sph(b, .28, [s * 1.4, .55, 1.35], [1.2, .75, .5], '#ff7fa8'); // 腮红
      }
      // 大嘴巴弧
      b.add(new T.TorusGeometry(1.2, .07, 8, 32, Math.PI), { p: [0, .62, 1.72], r: [0, 0, Math.PI], c: '#1d4f26' });
      // 后腿巨蹼
      for (const s of [-1, 1]) { sph(b, .85, [s * 1.85, -1.0, .1], [1.15, .8, 1.35], '#49a646'); sph(b, .5, [s * 2.1, -1.35, 1.0], [1.2, .4, 1.3], '#7ed957'); }
      mesh(body, b);

      // 标志性「半透明粉声囊」：独立材质随鼓点弹性搏动！
      const sacMat = new T.MeshStandardMaterial({ color: 0xff5ca8, emissive: 0xff2e86, emissiveIntensity: .65, transparent: true, opacity: .82, roughness: .18, metalness: 0 });
      const sac = new T.Mesh(new T.SphereGeometry(1.15, 26, 20), sacMat);
      sac.position.set(0, -.72, 1.78); sac.castShadow = true; body.add(sac);

      // 两侧大鼓 + 鼓槌手
      const drums = [];
      for (const s of [-1, 1]) {
        const dg = new T.Group(); dg.position.set(s * 2.6, .3, 1.9); body.add(dg);
        const db = new Build();
        cyl(db, .78, .78, .55, [0, 0, 0], '#c9281c', { seg: 20 });
        cyl(db, .77, .77, .05, [0, .29, 0], '#fff3dc', { seg: 20 });
        for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; sph(db, .055, [Math.cos(a) * .78, .12, Math.sin(a) * .78], 1, '#ffd257', { seg: 6 }); }
        mesh(dg, db); drums.push(dg);
        const arm = new T.Group(), ab = new Build();
        sph(ab, .32, [0, -.3, .3], [1, 1.4, 1], '#6fd153');
        cyl(ab, .05, .05, 1.3, [0, -.15, .85], '#d9b06a', { r: [1.15, 0, 0], seg: 6 });
        sph(ab, .18, [0, -.42, 1.45], 1, '#ffcf40', { glow: .5 });
        mesh(arm, ab); arm.position.set(s * 1.65, .75, 1.0); body.add(arm);
        if (s < 0) root.userData.armR = arm; else root.userData.armL = arm;
      }
      return { group: root, body, head: body, sac, sacMat, drums, armL: root.userData.armL, armR: root.userData.armR, height: 5.0, tick: (dt, st, t) => {
        // 鼓点节拍：吸气鼓起 -> 捶鼓放气
        const bpm = st.mode === 'duel' ? 3.1 : 2.2, ph = (t * bpm) % 1;
        const pump = Math.pow(Math.sin(ph * Math.PI), 2) * (st.ko ? .2 : 1);
        const s = .68 + pump * .55 + (st.hit ? -.25 * st.hit : 0);
        sac.scale.set(s * 1.12, s * .95, s);
        sacMat.emissiveIntensity = .4 + pump * 1.1;
        body.position.y = 2.7 + Math.sin(t * 2.4) * .08 + pump * .12;
        const strikeL = ph < .2 ? (1 - ph / .2) : 0, ph2 = (ph + .5) % 1, strikeR = ph2 < .2 ? (1 - ph2 / .2) : 0;
        root.userData.armL.rotation.x = -.35 - strikeL * .85; root.userData.armR.rotation.x = -.35 - strikeR * .85;
        // 荷花宝座轻轻上下浮沉
        throne.position.y = Math.sin(t * 1.7) * .12; throne.rotation.y = Math.sin(t * .5) * .08;
        // 返回本拍进度供世界画水波环
        return { beatFrac: ph };
      } };
    },

    /* 7. 稻草镰卫·禾苗（小） */
    scarecrow() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 1.7;
      const b = new Build();
      box(b, .86, 1.15, .5, [0, .2, 0], '#3f6ea6');
      box(b, .28, .3, .04, [-.18, .05, .26], '#e85d2a'); box(b, .2, .24, .04, [.2, .45, .26], '#ffd257');
      box(b, 2.1, .11, .11, [0, .58, 0], '#7a522e');
      // 袖口稻草
      for (const s of [-1, 1]) for (let k = 0; k < 5; k++) cone(b, .025, .3, [s * (1.05 + k * .02), .55 + (k - 2) * .04, 0], '#e8c45a', [s, (k - 2) * .3, 0]);
      // 草绳腰带
      cyl(b, .48, .48, .09, [0, -.22, 0], '#d9b458', { r: [Math.PI / 2, 0, 0], s: [1, 1, .6] });
      // 麻布头 + 纽扣眼 + 缝线嘴
      b.add(new T.SphereGeometry(.42, 12, 10), { p: [0, 1.12, 0], s: [1, 1.12, .9], c: (v) => Math.floor(v.y * 20) % 2 ? C3('#d9c192') : C3('#cbb07e') });
      sph(b, .09, [-.16, 1.2, .36], [1, 1, .4], '#1e1a16'); box(b, .11, .02, .02, [-.16, 1.2, .39], '#d9d2c0', { r: [0, 0, .7] });
      eyes(b, [.16], 1.2, .36, .10, { white: false, iris: '#ffb52b', glow: .8 });
      box(b, .32, .025, .03, [0, .98, .37], '#3b2d1e', { r: [0, 0, -.1] });
      // 腿
      for (const s of [-1, 1]) cyl(b, .05, .05, 1.1, [s * .22, -.85, 0], '#7a522e', { seg: 6 });
      mesh(body, b);
      const hat = new T.Mesh(bambooHat(1.05, '#e2c265'), mat()); hat.position.set(0, 1.46, 0); hat.scale.y = 1.3; body.add(hat);
      // 肩上乌鸦
      const crow = new T.Group(), cb = new Build();
      sph(cb, .18, [0, 0, 0], [1, .95, 1.3], '#1d2230'); sph(cb, .12, [0, .15, .16], 1, '#242b3d');
      cone(cb, .04, .16, [0, .14, .3], '#ffb52b', [0, 0, 1]); mesh(crow, cb);
      crow.position.set(.92, .82, 0); body.add(crow);
      const armR = scytheGroup(1.35, '#dfe8ee', '#7b5a36', false); armR.position.set(-1.05, .55, 0); armR.rotation.z = -.45; body.add(armR);
      return { group: root, body, head: body, armR, tick: (dt, st, t) => {
        body.rotation.z = Math.sin(t * 1.9) * .11; body.rotation.x = Math.sin(t * 1.4) * .05;
        crow.position.y = .82 + Math.abs(Math.sin(t * 4)) * .06; crow.rotation.y = Math.sin(t * 1.3) * .6;
        armR.rotation.z = -.45 + Math.sin(t * 2.5) * .22;
      } };
    },

    /* 8. 大风车妖·呼呼（小） */
    pinwheel_spirit() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 1.2;
      const b = new Build();
      cyl(b, .82, .82, 1.5, [0, 0, 0], '#f6ead2', { seg: 18 });
      for (const y of [-.72, .72]) cyl(b, .88, .88, .1, [0, y, 0], '#e85d2a', { seg: 18 });
      // 四色布条裙
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * TAU, col = ['#ff5a36', '#ffd257', '#3cc9b0', '#ff8ec4'][k % 4];
        b.add(blade([[0, 0, 0], [0, -.55, .05], [0, -1.05, .2]], t => .19, () => .02, [1, 0, 0], [0, 0, 1], 5, 4), { p: [Math.cos(a) * .78, -.65, Math.sin(a) * .78], r: [0, -a - Math.PI / 2, 0], c: col, two: true, sway: .12 });
      }
      // 风车旋涡眼 + 腮红
      eyes(b, .30, .12, .80, .16, { iris: '#e85d2a' });
      for (const s of [-1, 1]) sph(b, .14, [s * .52, -.12, .74], [1, .7, .5], '#ff8da8');
      b.add(new T.TorusGeometry(.18, .04, 8, 16, Math.PI * 1.5), { p: [0, -.2, .84], r: [0, 0, -.3], c: '#7b3f22' });
      mesh(body, b);
      // 背后大风车（持续旋转！）
      const wheel = new T.Group(), wb = new Build();
      wb.add(new T.CylinderGeometry(.2, .2, .3, 12), { r: [Math.PI / 2, 0, 0], c: '#ffd257' });
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2, col = ['#ff4b2b', '#ffd257', '#2cc9b4', '#ff79b5'][k];
        wb.add(boxGeo2(2.2, .09, .09), { p: [Math.cos(a) * 1.15, Math.sin(a) * 1.15, 0], r: [0, 0, a], c: '#8b5e34' });
        wb.add(blade([[0, 0, 0], [1.0, 0, 0], [2.15, 0, 0]], t => .28 + t * .32, () => .03, [0, 1, 0], [0, 0, 1], 4, 4), {
          p: [Math.cos(a) * .22 - Math.sin(a) * .12, Math.sin(a) * .22 + Math.cos(a) * .12, .06], r: [0, 0, a], c: [col, '#fff8e8'],
        });
      }
      mesh(wheel, wb); wheel.position.set(0, .45, -1.05); body.add(wheel);
      return { group: root, body, head: body, extra: wheel, tick: (dt, st, t) => {
        const spd = st.mode === 'duel' ? 9 : 5.5;
        wheel.rotation.z += dt * spd * (1 + (st.hit || 0) * 2);
        body.position.y = 1.2 + Math.abs(Math.sin(t * 6)) * .22;
        body.rotation.y = Math.sin(t * 1.4) * .15;
      } };
    },

    /* 9. 断风螳螂王·十万八（第三章关底） */
    mantis_king() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 2.65;
      const b = new Build();
      // 赤铜胸甲（渐变红金）
      b.add(sweep([[0, -1.7, -.4], [0, -.3, -.05], [0, .95, .15]], t => .42 + t * .24, 14, 14), {
        c: (v, n) => mixC(C3('#8f1d16'), C3('#e84620'), clamp01((v.y + 1.5) / 2.4)), gloss: .65,
      });
      b.add(sweep([[0, -1.1, -.4], [0, -2.3, -1.1], [0, -3.0, -2.0]], t => .42 * (1 - t * .75), 10, 10), { c: '#7d1a14', gloss: .55 });
      // 金色肩甲与腰带
      for (const s of [-1, 1]) sph(b, .48, [s * .82, .88, .1], [1.15, .75, 1.1], '#f5b92c', { gloss: .8 });
      b.add(new T.TorusGeometry(.52, .1, 10, 24), { p: [0, -1.05, -.18], r: [Math.PI / 2 + .2, 0, 0], c: '#ffd257', glow: .35, gloss: .8 });
      // 金边残破红披风
      for (let k = -3; k <= 3; k++) {
        const len = 3.2 - Math.abs(k) * .32;
        b.add(blade([[0, 0, 0], [0, -len * .5, -.55], [0, -len, -1.15]], t => .30, () => .035, [1, 0, 0], [0, 1, 0], 8, 5), {
          p: [k * .24, 1.0, -.45], r: [.2, k * .12, k * -.06], c: ['#b31e18', '#e83822'], two: true, sway: .28,
        });
      }
      // 王者三尖金冠 + 猩红头
      b.add(new T.OctahedronGeometry(.68, 0), { p: [0, 1.5, .4], s: [1.25, .88, 1.05], c: '#d42b1c', flat: true, gloss: .6 });
      for (const [x, h] of [[0, 1.1], [-.5, .85], [.5, .85]]) cone(b, .16, h, [x, 2.05 + h * .3, .35], '#ffd257', [x * .6, 1, -.2], { seg: 6, gloss: .8 });
      // 燃烧橙瞳 + 斜眉
      for (const s of [-1, 1]) {
        b.add(new T.SphereGeometry(.28, 12, 10), { p: [s * .58, 1.62, .64], s: [1.25, .85, 1], c: '#ffb300', glow: 1.8, gloss: .9 });
        b.add(new T.SphereGeometry(.12, 8, 8), { p: [s * .63, 1.62, .86], s: [.55, 1.4, .6], c: '#1a0505' });
        box(b, .65, .12, .16, [s * .5, 1.88, .72], '#7d140e', { r: [0, 0, s * -.35] });
      }
      for (const s of [-1, 1]) b.add(sweep([[s * .2, 1.85, .5], [s * .95, 2.75, .85], [s * 1.75, 3.2, 1.2]], t => .03 * (1 - t * .6), 8, 5), { c: '#ffb84d' });
      // 反关节腿
      for (const s of [-1, 1]) for (let k = 0; k < 2; k++) {
        const z = -.45 - k * .6;
        b.add(sweep([[s * .4, -1.2, z], [s * 1.35, -.4, z - .35], [s * 1.15, -2.6, z + .35]], () => .095, 5, 6), { c: '#9e2218' });
      }
      mesh(body, b);

      // 背后金乌日轮光环
      const halo = new T.Group(), hb = new Build();
      hb.add(new T.TorusGeometry(1.45, .06, 10, 40), { c: '#ffd257', glow: 1.2 });
      hb.add(new T.TorusGeometry(1.15, .025, 8, 36), { c: '#ff8c1a', glow: 1.4 });
      for (let k = 0; k < 16; k++) { const a = k / 16 * TAU; cone(hb, .06, k % 2 ? .45 : .7, [Math.cos(a) * 1.72, Math.sin(a) * 1.72, 0], '#ffd257', [Math.cos(a), Math.sin(a), 0], { glow: .8 }); }
      mesh(halo, hb); halo.position.set(0, 1.85, -.85); body.add(halo);

      // 四把刀！（主刀大、副刀小）
      const armR = scytheGroup(3.1, '#ffe7b0', '#8f1e14', true); armR.position.set(-.85, .65, .25); armR.rotation.set(-.3, .2, -.6); body.add(armR);
      const armL = scytheGroup(3.1, '#ffe7b0', '#8f1e14', true); armL.position.set(.85, .65, .25); armL.rotation.set(-.3, -.2, .6); body.add(armL);
      const subR = scytheGroup(2.1, '#fff2d0', '#a8281a', true); subR.position.set(-.78, -.15, .15); subR.rotation.set(-.5, .3, -.95); body.add(subR);
      const subL = scytheGroup(2.1, '#fff2d0', '#a8281a', true); subL.position.set(.78, -.15, .15); subL.rotation.set(-.5, -.3, .95); body.add(subL);
      const base = { body, armL, armR }, y0 = body.position.y, b0L = armL.rotation.z, b0R = armR.rotation.z;
      return { group: root, body, head: body, armL, armR, extra: halo, height: 5.8, tick: (dt, st, t) => {
        body.position.y = y0 + Math.sin(t * 3.2) * .14;
        body.rotation.z = Math.sin(t * 2.2) * .07 + (st.hit ? Math.sin(t * 48) * .18 * st.hit : 0);
        const sharpen = Math.max(0, Math.sin(t * 2.1));
        armL.rotation.x = -.3 + Math.sin(t * 3) * .2 - sharpen * .3; armR.rotation.x = -.3 - Math.sin(t * 3) * .2 - sharpen * .3;
        armL.rotation.z = b0L + Math.sin(t * 2.6) * .16 - sharpen * .4; armR.rotation.z = b0R - Math.sin(t * 2.6) * .16 + sharpen * .4;
        subR.rotation.z = -.95 - Math.sin(t * 3.2 + 1) * .25; subL.rotation.z = .95 + Math.sin(t * 3.2 + 1) * .25;
        halo.rotation.z = t * .55;
      } };
    },

    /* 10. 灯笼小鬼·幽幽（小） */
    lantern_imp() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 1.85;
      const b = new Build();
      // 竖棱红灯笼身（明暗交替模拟竹骨）
      b.add(vessel([[0, -1.05], [.55, -.98], [1.0, -.5], [1.12, 0], [1.0, .5], [.55, .98], [0, 1.05]], 28, 26), {
        c: (v, n) => { const rib = Math.abs(Math.sin(Math.atan2(v.z, v.x) * 7)); return mixC(C3('#c91f14'), C3('#ff5a24'), Math.pow(rib, 1.6)); }, gloss: .3,
      });
      cyl(b, .52, .6, .16, [0, 1.05, 0], '#ffd257', { seg: 16, gloss: .7 }); cyl(b, .56, .48, .16, [0, -1.05, 0], '#ffd257', { seg: 16 });
      cyl(b, .05, .05, .65, [0, -1.4, 0], '#ffd257', { seg: 6 });
      b.add(sweep([[0, -.5, -.2], [0, -1.3, -.7], [0, -1.75, -1.4], [0, -1.6, -2.0]], t => .45 * Math.sin(Math.PI * (.2 + .78 * t)), 12, 9), { c: '#e8321c' });
      // 发光鬼脸（大笑弯眼 + 锯齿嘴）
      for (const s of [-1, 1]) b.add(new T.TorusGeometry(.20, .045, 8, 14, Math.PI), { p: [s * .36, .25, .99], r: [0, s * .18, 0], c: '#ffe680', glow: 2.4 });
      b.add(new T.TorusGeometry(.38, .075, 8, 20, Math.PI), { p: [0, -.12, 1.05], r: [0, 0, Math.PI], c: '#ffe680', glow: 2.4 });
      for (const x of [-.2, 0, .2]) cone(b, .055, .12, [x, -.30, 1.06], '#fff7d0', [0, -1, 0], { glow: 2 });
      mesh(body, b);

      // 额头白符纸（带朱红符文）——用 canvas 贴图
      const talTex = G.paint.canvas(128, 256, (g, W, H) => {
        g.fillStyle = '#fff6d8'; g.fillRect(4, 4, W - 8, H - 8);
        g.strokeStyle = '#d82318'; g.lineWidth = 8; g.lineCap = 'round';
        g.beginPath(); g.moveTo(24, 34); g.lineTo(W - 24, 34); g.moveTo(W / 2, 20); g.lineTo(W / 2, 65); g.stroke();
        for (let y = 80; y < H - 30; y += 34) { g.beginPath(); g.moveTo(30, y); g.quadraticCurveTo(W / 2 + (y % 3 ? 24 : -24), y + 16, W - 30, y - 6); g.stroke(); }
      }, { clamp: true });
      const tal = new T.Mesh(new T.PlaneGeometry(.42, .86), new T.MeshBasicMaterial({ map: talTex, transparent: true, side: T.DoubleSide }));
      tal.position.set(0, 1.0, .72); tal.rotation.x = -.55; body.add(tal);

      // 环绕蓝鬼火
      const wisps = [];
      for (let k = 0; k < 3; k++) {
        const w = new T.Group(), wb = new Build();
        sph(wb, .20, [0, 0, 0], [1, 1.25, 1], '#59e6ff', { glow: 2.6 });
        cone(wb, .12, .35, [0, .25, 0], '#a8f7ff', [0, 1, 0], { glow: 2.4 });
        mesh(w, wb); root.add(w); wisps.push(w);
      }
      return { group: root, body, head: body, tick: (dt, st, t) => {
        body.position.y = 1.85 + Math.sin(t * 2.8) * .22;
        body.rotation.z = Math.sin(t * 2.1) * .1; tal.rotation.x = -.55 + Math.sin(t * 9) * .12;
        wisps.forEach((w, k) => { const a = t * 1.8 + k / 3 * TAU; w.position.set(Math.cos(a) * 1.85, 2.0 + Math.sin(t * 3 + k) * .35, Math.sin(a) * 1.85); });
      } };
    },

    /* 11. 蛛网藤精·丝丝（小） */
    spider_sprite() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 1.15;
      const b = new Build();
      // 紫晶腹部（尖刺球 + 发光花纹）
      sph(b, .95, [0, .2, -.85], [1, 1.05, 1.15], (v, n) => mixC(C3('#4a2278'), C3('#8d3fd6'), clamp01(n.y * .6 + .4)), { seg: 18 });
      for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; cone(b, .11, .38, [Math.cos(a) * .78, .55, -.85 + Math.sin(a) * .85], '#b66bff', [Math.cos(a), .8, Math.sin(a)], { glow: .4 }); }
      b.add(new T.TorusGeometry(.55, .035, 6, 20), { p: [0, .98, -.85], r: [Math.PI / 2, 0, 0], c: '#6fffe9', glow: 2.2 });
      // 头胸
      sph(b, .62, [0, .12, .35], [1.1, .9, 1], '#2d1a4d', { gloss: .5 });
      // 6 只眼（2 大 4 小）
      eyes(b, .26, .26, .88, .17, { iris: '#ff4bd8', glow: .6 });
      for (const [x, y] of [[-.5, .22], [.5, .22], [-.22, .5], [.22, .5]]) sph(b, .075, [x, y, .88], 1, '#7affea', { glow: 2.4 });
      // 小毒牙
      for (const s of [-1, 1]) cone(b, .06, .28, [s * .18, -.14, .9], '#e8ffe8', [0, -1, .2], { glow: .2 });
      mesh(body, b);
      // 八条藤足（每条独立 Group 以便踏步摆动）
      const legs = [];
      for (let i = 0; i < 8; i++) {
        const s = i < 4 ? -1 : 1, k = i % 4;
        const g = new T.Group(), lb = new Build();
        const spread = (k - 1.5) * .55;
        lb.add(sweep([[0, 0, 0], [s * 1.05, .85, spread * .7], [s * 1.75, -.95, spread * 1.4]], t => .085 * (1 - t * .55), 6, 6), { c: '#3d2466' });
        cone(lb, .06, .22, [s * 1.05, .72, spread * .7], '#9b5cff', [0, 1, 0], { seg: 5 });
        mesh(g, lb); g.position.set(s * .48, .1, .45 - k * .34); body.add(g);
        legs.push({ g, s, k });
      }
      return { group: root, body, head: body, tick: (dt, st, t) => {
        body.position.y = 1.15 + Math.sin(t * 4) * .1;
        for (const L of legs) { L.g.rotation.y = Math.sin(t * 5 + L.k * 1.3 + (L.s > 0 ? 0 : 2)) * .22; L.g.rotation.z = L.s * Math.sin(t * 5 + L.k) * .12; }
      } };
    },

    /* 12. 玄鳞蛇巫·缠叟（第四章关底） */
    serpent_witch() {
      const root = new T.Group(), body = new T.Group(); root.add(body);
      const b = new Build();
      // 盘成螺旋圆阵的蛇身底座（螺旋上升！）
      const coil = [];
      for (let i = 0; i <= 48; i++) {
        const t = i / 48, a = t * TAU * 1.85, r = 2.75 - t * 1.15;
        coil.push([Math.cos(a) * r, .34 + t * 1.5, Math.sin(a) * r]);
      }
      b.add(sweep(coil, t => .44 - t * .06, 56, 12), {
        c: v => { const s = Math.sin(v.y * 22 + Math.atan2(v.z, v.x) * 6); return s > .3 ? C3('#7ef5d4') : C3('#1b3d38'); }, gloss: .6, glow: v => Math.sin(v.y * 22 + Math.atan2(v.z, v.x) * 6) > .88 ? .8 : 0,
      });
      // 立起的 S 形蛇身
      b.add(sweep([[Math.cos(TAU * 1.85) * 1.6, 1.85, Math.sin(TAU * 1.85) * 1.6], [0, 2.5, .3], [0, 3.5, -.35], [0, 4.3, .25]], t => .44 - t * .08, 18, 12), {
        c: (v, n) => mixC(C3('#15332e'), C3('#2c6e58'), clamp01(n.z * .5 + .5)), gloss: .55,
      });
      // 靛蓝巫袍下摆（环绕蛇身垂落布料片）
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * TAU;
        b.add(blade([[0, 0, 0], [0, -.8, .15], [0, -1.7, .4]], t => .42, () => .04, [1, 0, 0], [0, 0, 1], 5, 5), {
          p: [Math.sin(a) * .85, 3.1, Math.cos(a) * .85], r: [0, a, 0], c: k % 2 ? ['#23346e', '#364fa0'] : ['#1b2a5c', '#2c4185'], two: true, sway: .06,
        });
      }
      // 肩饰与骨甲领
      for (const s of [-1, 1]) { sph(b, .45, [s * .78, 3.95, .1], [1.2, .7, 1.1], '#d8cfa8'); cone(b, .12, .5, [s * .95, 4.2, .1], '#efe8cf', [s * .5, 1, 0]); }
      // 傩面（木制彩绘面具）：朱红额 + 金眉 + 獠牙 + 三只金眼
      b.add(new T.SphereGeometry(.72, 18, 14), { p: [0, 4.65, .42], s: [1.05, 1.2, .55], c: (v) => v.y > .25 ? C3('#c92c1e') : C3('#8c3b23'), gloss: .35 });
      for (const s of [-1, 1]) {
        b.add(new T.SphereGeometry(.18, 10, 8), { p: [s * .34, 4.78, 1.0], s: [1.2, .7, .5], c: '#ffd257', glow: 2.4 });
        box(b, .48, .12, .1, [s * .33, 5.02, 1.0], '#ffd257', { r: [0, 0, s * -.38], glow: .8 });
        cone(b, .08, .32, [s * .26, 4.18, .92], '#fff6dc', [0, 1, 0], { seg: 6 }); // 上獠牙
        // 面具弯角
        b.add(sweep([[s * .5, 5.15, .42], [s * .95, 5.65, .35], [s * 1.2, 6.15, .25]], t => .17 * (1 - t * .85), 8, 8), { c: (v) => C3('#3a2618'), gloss: .5 });
      }
      // 第三只竖眼
      b.add(new T.SphereGeometry(.14, 10, 8), { p: [0, 5.12, 1.02], s: [.65, 1.35, .5], c: '#ffe680', glow: 3.0 });
      mesh(body, b);

      // 法杖（右臂）+ 鬼灯笼杖头
      const staff = new T.Group(), sb = new Build();
            cyl(sb, .06, .08, 4.6, [0, 1.2, 0], '#3b2618', { seg: 8 });
      sb.add(new T.TorusGeometry(.36, .045, 8, 20), { p: [0, 3.55, 0], c: '#ffd257', glow: .8 });
      sb.add(vessel([[0, 2.95], [.2, 3.0], [.3, 3.22], [.2, 3.44], [0, 3.48]], 12, 10), { c: '#5affd6', glow: 2.5 });
      mesh(staff, sb); staff.position.set(-1.45, 2.2, .85); staff.rotation.z = .18; body.add(staff);
      // 左臂袖手
      const armL = new T.Group(), lb = new Build();
      cone(lb, .42, 1.5, [0, 0, 0], '#263c80', [0, -1, .4], { seg: 8 }); sph(lb, .16, [0, -.65, .28], 1, '#2c6e58'); mesh(armL, lb);
      armL.position.set(.85, 3.8, .3); body.add(armL);

      // 3 层旋转发光符文环
      const rings = [];
      for (let k = 0; k < 3; k++) {
        const rg = new T.Group(), rb = new Build();
        rb.add(new T.TorusGeometry(1.55 + k * .3, .025, 6, 48), { c: '#67f5ff', glow: 2.4 });
        for (let j = 0; j < 12; j++) { const a = j / 12 * TAU; box(rb, .11, .03, .03, [Math.cos(a) * (1.55 + k * .3), Math.sin(a) * (1.55 + k * .3), 0], '#b8ffff', { glow: 2.8, r: [0, 0, a] }); }
        mesh(rg, rb); root.add(rg); rings.push(rg);
      }
      return { group: root, body, head: body, armR: staff, armL, height: 6.2, tick: (dt, st, t) => {
        body.position.y = Math.sin(t * 1.9) * .18; body.rotation.y = Math.sin(t * .9) * .18;
        staff.rotation.x = Math.sin(t * 2.3) * .16;
        rings.forEach((r, k) => {
          r.position.set(0, 3.2 + k * .95 + Math.sin(t * 2 + k) * .15, 0);
          r.rotation.set(.55 + Math.sin(t * .8 + k) * .4, t * (k % 2 ? -1.1 : 1.3) + k, k * .7);
        });
      } };
    },

    /* 13. 雷云电雀·闪闪（小） */
    thunder_bird() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 1.45;
      const b = new Build();
      // 云朵绒羽身体（多球拼接）
      for (const [x, y, z, r] of [[0, 0, 0, .72], [-.52, .05, 0, .52], [.52, .05, 0, .52], [0, .28, -.25, .55], [0, -.22, .3, .55]])
        sph(b, r, [x, y, z], [1, .92, 1], (v, n) => mixC(C3('#9cc8f5'), C3('#ffffff'), clamp01(n.y * .6 + .5)), { seg: 14 });
      // 小鸡喙 + 腮红
      cone(b, .15, .36, [0, .02, .95], '#ffb01f', [0, -.1, 1], { seg: 8, gloss: .6 });
      eyes(b, .36, .22, .66, .15, { iris: '#1a2b45' });
      for (const s of [-1, 1]) sph(b, .13, [s * .58, .0, .62], [1.2, .7, .5], '#ff7f9a');
      // 闪电形呆毛
      b.add(sweep([[0, .6, 0], [.22, .98, 0], [-.05, .96, 0], [.28, 1.48, 0]], () => .055, 4, 6), { c: '#ffe033', glow: 1.8 });
      mesh(body, b);
      // 小翅膀（独立扇动）
      const wings = [];
      for (const s of [-1, 1]) {
        const wg = new T.Group(), wb = new Build();
        wb.add(blade([[0, 0, 0], [.35, .1, -.1], [.75, -.05, -.3]], t => .26 * Math.sin(Math.PI * (.12 + .85 * t)), () => .05, [0, 0, 1], [0, 1, 0], 5, 6), { c: ['#ffffff', '#7ec8ff'], two: true });
        mesh(wg, wb); wg.position.set(s * .68, .15, 0); wg.scale.x = s; body.add(wg); wings.push({ wg, s });
      }
      // 环绕电光弧（4 道折线闪电）
      const arcs = new T.Group(), ab = new Build();
      for (let k = 0; k < 4; k++) {
        const a = k / 4 * TAU, pts = [];
        for (let j = 0; j <= 6; j++) pts.push([Math.cos(a) * 1.65 + (j % 2 ? .18 : -.18), (j / 6 - .5) * 1.2, Math.sin(a) * 1.65 + (j % 2 ? -.15 : .15)]);
        ab.add(sweep(pts, () => .028, 18, 5), { c: '#aef9ff', glow: 3.2 });
      }
      mesh(arcs, ab); root.add(arcs);
      return { group: root, body, head: body, tick: (dt, st, t) => {
        body.position.y = 1.45 + Math.sin(t * 5.5) * .22;
        for (const w of wings) w.wg.rotation.z = w.s * (.2 + Math.sin(t * 26) * .55);
        arcs.position.y = 1.45 + Math.sin(t * 5.5) * .22; arcs.rotation.y = t * 4.5;
        arcs.scale.setScalar(.85 + Math.sin(t * 31) * .15 + Math.random() * .08);
      } };
    },

    /* 14. 飞瀑玄龟·负碑（小） */
    stone_turtle() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 1.05;
      const b = new Build();
      // 苔藓龟壳
      b.add(vessel([[0, -.2], [1.8, -.1], [1.95, .25], [1.65, .85], [1.0, 1.4], [0, 1.55]], 24, 20), {
        c: (v, n) => mixC(C3('#4c6b3e'), C3('#88a45a'), clamp01((v.y + Math.sin(v.x * 4) * .2) / 1.6)), gloss: .2,
      });
      for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; b.add(new T.TorusGeometry(.42, .035, 6, 6), { p: [Math.cos(a) * 1.05, 1.12, Math.sin(a) * 1.05], r: [Math.PI / 2 + Math.sin(a) * .5, 0, -Math.cos(a) * .5], c: '#39522e' }); }
      // 背上的古石碑（刻发光符文 + 系红绸）
      box(b, 1.45, .35, .6, [0, 1.55, 0], '#6c7472');
      box(b, 1.15, 2.3, .34, [0, 2.8, 0], '#8c9490');
      cyl(b, .575, .575, .34, [0, 3.95, 0], '#8c9490', { r: [Math.PI / 2, 0, 0], seg: 20 });
      for (let y = 2.1; y < 3.7; y += .32) box(b, .48, .09, .04, [0, y, .19], '#7affea', { glow: 1.8 });
      // 龟首（皱纹长脖 + 白眉）
      b.add(sweep([[0, -.1, 1.5], [0, .45, 2.1], [0, .95, 2.35]], t => .42 - t * .12, 8, 10), { c: '#5f8c72' });
      sph(b, .46, [0, 1.05, 2.45], [1, .88, 1.1], '#6f9e82');
      for (const s of [-1, 1]) {
        eyes(b, [s * .32], 1.16, 2.8, .11, { iris: '#2b1d10' });
        box(b, .34, .1, .12, [s * .3, 1.34, 2.78], '#f4f2e8', { r: [0, 0, s * .18] });
      }
      // 四足爪 + 尾
      for (const [x, z] of [[-1.3, 1.0], [1.3, 1.0], [-1.25, -1.05], [1.25, -1.05]]) { sph(b, .38, [x, -.65, z], [1, .8, 1.15], '#5a8c6e'); }
      cone(b, .16, .55, [0, -.3, -1.85], '#5a8c6e', [0, -.3, -1]);
      mesh(body, b);
      // 碑顶红绸（随风飘）
      const rb = new Build();
      rb.add(blade([[0, 0, 0], [.6, .05, -.1], [1.3, -.2, -.25]], t => .11, () => .02, [0, 0, 1], [0, 1, 0], 6, 4), { p: [.45, 4.05, 0], c: '#ff3d2b', sway: .25 });
      rb.add(blade([[0, 0, 0], [-.5, .1, .1], [-1.1, -.1, .2]], t => .1, () => .02, [0, 0, 1], [0, 1, 0], 6, 4), { p: [-.45, 4.05, 0], c: '#ff3d2b', sway: .25 });
      mesh(body, rb);
      return { group: root, body, head: body, height: 4.2, tick: (dt, st, t) => {
        body.position.y = 1.05 + Math.sin(t * 2) * .05; body.rotation.z = Math.sin(t * 1.4) * .035;
      } };
    },

    /* 15. 鸟长老·苍羽（第五章关底） */
    bird_elder() {
      const root = new T.Group(), body = new T.Group(); root.add(body); body.position.y = 3.1;
      const b = new Build();
      // 修长银白凤躯
      b.add(sweep([[0, -1.4, -.2], [0, -.3, .05], [0, 1.1, .15]], t => .42 + t * .32 - Math.pow(t, 4) * .25, 14, 14), {
        c: (v, n) => n.z < -.2 ? C3('#9fd4ff') : mixC(C3('#d9ecff'), C3('#ffffff'), clamp01(n.y * .5 + .5)), gloss: .3,
      });
      // 金蓝胸纹羽片（层叠云肩）
      for (let row = 0; row < 3; row++) for (let k = -3; k <= 3; k++) {
        b.add(blade([[0, 0, 0], [0, -.38, .06], [0, -.78, .02]], t => .19, () => .03, [1, 0, 0], [0, 0, 1], 5, 5), {
          p: [k * .24, .95 - row * .34, .72 - Math.abs(k) * .06 - row * .05], c: row === 0 ? '#ffd257' : ['#7cc4ff', '#4aa8f5'], gloss: .5,
        });
      }
      // 长颈 + 凤首
      b.add(sweep([[0, .9, .2], [0, 1.55, .3], [0, 2.05, .35]], t => .34 - t * .06, 10, 10), { c: '#f4f9ff' });
      b.add(new T.SphereGeometry(.48, 18, 14), { p: [0, 2.25, .42], s: [.95, 1, 1.12], c: '#ffffff', gloss: .3 });
      // 金钩长喙（苍鹰长老）
      b.add(sweep([[0, 2.26, .85], [0, 2.18, 1.28], [0, 2.0, 1.46]], t => .16 * Math.pow(1 - t, .65) + .015, 8, 10), { c: (v) => mixC(C3('#ffd257'), C3('#ff8c1a'), clamp01((v.z - .85) / .6)), gloss: .7 });
      // 睿智半阖凤眼 + 金色长眉 + 垂雪白长须（下颌羽须！）
      for (const s of [-1, 1]) {
        eyes(b, [s * .35], 2.34, .82, .14, { iris: '#ffb31f', lookY: -.02 });
        b.add(blade([[0, 0, 0], [s * .28, .08, .06], [s * .72, .2, -.1]], t => .08 * (1 - t * .7), () => .025, [0, 0, 1], [0, 1, 0], 5, 5), { p: [s * .25, 2.48, .78], c: '#ffe08a', sway: .02 });
        b.add(blade([[0, 0, 0], [s * .12, -.5, .2], [s * .25, -1.25, .05]], t => .11 * (1 - t * .8) + .02, () => .025, [1, 0, 0], [0, 0, 1], 7, 6), { p: [s * .16, 2.05, .76], c: ['#ffffff', '#ffe6a3'], two: true, sway: .08 });
        // 脑后凤冠长翎（5 根向后上扬）
        b.add(blade([[0, 0, 0], [0, .5, -.8], [0, .35, -2.1]], t => .13 * Math.sin(Math.PI * (.12 + .86 * t)), () => .03, [1, 0, 0], [0, 1, 0], 8, 6), {
          p: [s * .12 * (1.5 + Math.abs(s)), 2.55, .15], r: [0, s * .22, 0], c: ['#5cc8ff', '#ffffff', '#ffd257'], sway: .05,
        });
      }
      b.add(blade([[0, 0, 0], [0, .6, -1.0], [0, .5, -2.5]], t => .15 * Math.sin(Math.PI * (.12 + .86 * t)), () => .03, [1, 0, 0], [0, 1, 0], 8, 6), { p: [0, 2.6, .15], c: ['#3fa8f5', '#ffffff', '#ffd257'] });
      // 七尾飘翎
      for (let k = -3; k <= 3; k++) {
        const L = 4.2 - Math.abs(k) * .4;
        b.add(blade([[0, 0, 0], [k * .22, -.8, -1.4], [k * .42, -1.8, -L]], t => .22 * Math.sin(Math.PI * (.1 + .88 * t)), () => .03, [1, 0, 0], [0, 1, 0], 10, 6), {
          p: [k * .08, -.9, -.35], c: ['#4aa8f5', '#9fe8ff', '#ffd257'], two: true, sway: .16, gloss: .3,
        });
      }
      mesh(body, b);

      // 大羽翼（左右展开 Group，可扇动）
      const mkWing = sign => {
        const wg = new T.Group(), wb = new Build();
        wb.add(sweep([[0, 0, 0], [sign * 1.4, .35, -.1], [sign * 2.8, .4, -.3]], t => .32 * (1 - t * .5), 10, 10), { c: '#ffffff' });
        for (let i = 0; i < 10; i++) {
          const t = i / 9, L = 2.4 - t * .75;
          const m = new T.Matrix4().compose(new T.Vector3(sign * (.35 + t * 2.35), .1 - i * .015, .05), new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(-(0.55 + t * .9), sign * 1), 0)), new T.Vector3(1, 1, 1));
          wb.add(blade([[0, 0, 0], [L * .5, 0, .05], [L, 0, .15]], u => .24 * Math.sin(Math.PI * (.12 + .85 * u)), () => .03, [0, 0, 1], [0, 1, 0], 6, 6), {
            m, c: v => (v.x > L * .72 ? C3('#ffd257') : v.z > .12 ? C3('#ffffff') : C3('#bfe4ff')), gloss: .35,
          });
        }
        mesh(wg, wb); wg.position.set(sign * .65, 1.05, .0); body.add(wg); return wg;
      };
      const wingL = mkWing(1), wingR = mkWing(-1);

      // 禅杖：古枝 + 蝉蜕金壳 + 灵珠
      const staff = new T.Group(), sb = new Build();
      sb.add(sweep([[0, -2.4, 0], [.06, -.5, 0], [-.05, 1.2, 0], [.1, 2.4, 0]], t => .085 * (1 - t * .25), 12, 8), { c: '#7a5534' });
      sb.add(vessel([[0, 2.3], [.2, 2.36], [.28, 2.55], [.2, 2.78], [0, 2.9]], 12, 12), { c: '#d9a441', gloss: .6, s: [1, 1, .65] });
      sph(sb, .26, [0, 3.22, 0], 1, '#8ffff0', { glow: 2.4, gloss: .8 });
      sb.add(new T.TorusGeometry(.38, .03, 8, 24), { p: [0, 3.22, 0], r: [.4, 0, 0], c: '#ffd257', glow: 1.2 });
      mesh(staff, sb); staff.position.set(-2.25, -.1, .95); body.add(staff);

      // 12 片悬浮金羽光环
      const halo = new T.Group(), hb = new Build();
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * TAU;
        hb.add(blade([[0, 0, 0], [0, .3, .02], [0, .75, 0]], t => .09, () => .02, [1, 0, 0], [0, 0, 1], 4, 5), { p: [Math.cos(a) * 3.1, Math.sin(a) * 3.1, 0], r: [0, 0, a - Math.PI / 2], c: ['#ffd257', '#fff6c8'], glow: 1.2 });
      }
      mesh(halo, hb); halo.position.set(0, 3.5, -1.2); body.add(halo);

      return { group: root, body, head: body, armL: wingL, armR: wingR, extra: halo, height: 6.6, tick: (dt, st, t) => {
        body.position.y = 3.1 + Math.sin(t * 1.8) * .22;
        const flap = Math.sin(t * 2.4) * .28 + (st.mode === 'ko' ? .8 : 0);
        wingL.rotation.z = flap; wingR.rotation.z = -flap;
        halo.rotation.z = -t * .45; halo.position.z = -1.2 + Math.sin(t * 1.3) * .12;
      } };
    },
  };

  function boxGeo2(w, h, d) { return new T.BoxGeometry(w, h, d); }
  function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

  function mantisAnim(bossObj, speed, fierce) {
    const { body, armL, armR } = bossObj;
    const y0 = body.position.y, b0L = armL.rotation.z, b0R = armR.rotation.z;
    bossObj.tick = (dt, st, t) => {
      body.position.y = y0 + Math.sin(t * 2.6 * speed) * .12;
      body.rotation.z = Math.sin(t * 1.9 * speed) * .06 + (st.hit ? Math.sin(t * 48) * .16 * st.hit : 0);
      const sharpen = fierce ? Math.max(0, Math.sin(t * 1.7)) : 0;
      armL.rotation.x = -.3 + Math.sin(t * 2.4 * speed) * .2 - sharpen * .25;
      armR.rotation.x = -.3 - Math.sin(t * 2.4 * speed) * .2 - sharpen * .25;
      armL.rotation.z = b0L + Math.sin(t * 2.2 * speed) * .16 - sharpen * .35;
      armR.rotation.z = b0R - Math.sin(t * 2.2 * speed) * .16 + sharpen * .35;
    };
  }

  /* Boss 目录元数据 */
  const BOSS_LIST = [
    { id: 'leaf_mantis', name: '竹叶螳影', epithet: '青林先锋', kind: 'mini', chapter: 0, slot: 0, color: '#8ce063', puzzle: 'ch1_1',
      quote: { appear: '小小蝉虫，也敢闯我的竹桩迷阵？', wa: '答错咯——吃我一记竹叶刀！', ko: '算得漂亮……竹桩阵，破！' } },
    { id: 'bamboo_rat', name: '抱笋竹鼠·团团', epithet: '藏笋守财奴', kind: 'mini', chapter: 0, slot: 1, color: '#e0a868', puzzle: 'ch1_2',
      quote: { appear: '笋露要论甜度！算不清最甜的一段，休想抢我的笋！', wa: '嘿嘿，竹笋大炮可不长眼～', ko: '呜呜，我的大竹笋分你一半！' } },
    { id: 'mantis_lord', name: '青刃螳螂·阿刃', epithet: '第一章 · 青林关主', kind: 'boss', chapter: 0, slot: 2, color: '#5ce68a', puzzle: 'ch1_3',
      quote: { appear: '竹林十里，皆在我双刀之内。接下我的「青刃削竹」！', wa: '刀慢了！再磨锋利些再来！', ko: '好快的算法……这柄青刃，心服口服！' } },

    { id: 'frog_drummer', name: '小蛙鼓手·呱呱', epithet: '月下节拍师', kind: 'mini', chapter: 1, slot: 0, color: '#a8e858', puzzle: 'ch2_1',
      quote: { appear: '呱呱！跟上我的鼓点跳过荷塘，掉队就变荷叶！', wa: '节奏乱啦，掉水里吧呱呱！', ko: '呱……这鼓点被你踩得明明白白！' } },
    { id: 'heron_fisher', name: '夜鹭渔翁·长喙', epithet: '钓月老渔夫', kind: 'mini', chapter: 1, slot: 1, color: '#7aa0d8', puzzle: 'ch2_2',
      quote: { appear: '月亮掉进水里，能用苇桩圈住多少？答上来我把鱼叉借你。', wa: '鱼跑了——你的思路也漏了！', ko: '妙啊，老头子今晚借你的东风一用！' } },
    { id: 'frog_king', name: '鼓腹蛙·卜卜', epithet: '第二章 · 荷塘鼓王', kind: 'boss', chapter: 1, slot: 2, color: '#ff7fc4', puzzle: 'ch2_3',
      quote: { appear: '咕呱——本鼓王肚皮里的鼓点，一千年来没人接得全！', wa: '鼓点乱了，惊起一滩鸥鹭！', ko: '好一段无重复的绝妙鼓谱！荷花为你开！' } },

    { id: 'scarecrow', name: '稻草镰卫·禾苗', epithet: '麦田守望者', kind: 'mini', chapter: 2, slot: 0, color: '#f2c14e', puzzle: 'ch3_1',
      quote: { appear: '我站了一百年岗，只有算准气温的人能过这片麦浪。', wa: '稻草刀也是刀！留下吧！', ko: '原来最暖的风，在前面等我……' } },
    { id: 'pinwheel_spirit', name: '大风车妖·呼呼', epithet: '旋风捣蛋鬼', kind: 'mini', chapter: 2, slot: 1, color: '#ff8a5c', puzzle: 'ch3_2',
      quote: { appear: '呼呼呼——我的飞镖转起来啦！接得住碰撞再说！', wa: '被撞飞咯，咕噜咕噜～', ko: '停下停下，我转晕啦！' } },
    { id: 'mantis_king', name: '断风螳螂王·十万八', epithet: '第三章 · 麦田四刀王', kind: 'boss', chapter: 2, slot: 2, color: '#ff5a3c', puzzle: 'ch3_3',
      quote: { appear: '十万八千株麦穗，我的四柄风刀一刀斩尽。你敢接？', wa: '断风一刀！给你重来一次的机会！', ko: '四刀难断麦浪……你的刀，比我的快！' } },

    { id: 'lantern_imp', name: '灯笼小鬼·幽幽', epithet: '夜路引魂灯', kind: 'mini', chapter: 3, slot: 0, color: '#ff9040', puzzle: 'ch4_1',
      quote: { appear: '嘻嘻嘻……借点萤火钱买点灯油吧，一枚都不能少哦。', wa: '铜钱不够，拿命来凑～', ko: '哇呀，这笔账算得幽幽心服口服！' } },
    { id: 'spider_sprite', name: '蛛网藤精·丝丝', epithet: '八足织网师', kind: 'mini', chapter: 3, slot: 1, color: '#b878ff', puzzle: 'ch4_2',
      quote: { appear: '我的蛛丝迷宫一步一景，小飞鸟，找得到出口吗？', wa: '缠住了缠住了～做我的小点心吧！', ko: '居然一下就找到最短的路……' } },
    { id: 'serpent_witch', name: '玄鳞蛇巫·缠叟', epithet: '第四章 · 萤火巫祝', kind: 'boss', chapter: 3, slot: 2, color: '#6effd8', puzzle: 'ch4_3',
      quote: { appear: '傩面之下，符链千结。解开最古老的咬合，咒法自破。', wa: '符咒反噬——小满，你怕了吗？', ko: '三目皆开，也看不透你这道灵光！' } },

    { id: 'thunder_bird', name: '雷云电雀·闪闪', epithet: '云端小霹雳', kind: 'mini', chapter: 4, slot: 0, color: '#ffe04d', puzzle: 'ch5_1',
      quote: { appear: '啾啾！我是天上最快的闪电，你能跳得过我吗？', wa: '滋啦——触电的感觉爽不爽！', ko: '你比我还会抄近道！闪闪服气！' } },
    { id: 'stone_turtle', name: '飞瀑玄龟·负碑', epithet: '驮碑老仙', kind: 'mini', chapter: 4, slot: 1, color: '#8ce0b8', puzzle: 'ch5_2',
      quote: { appear: '背上千斤碑，步步皆修行。替老夫算算，怎样最省力？', wa: '急什么，稳稳踩住每一步才是道。', ko: '大道至简……老夫这块碑，为你让路！' } },
    { id: 'bird_elder', name: '鸟长老·苍羽', epithet: '终章 · 盛夏长老', kind: 'boss', chapter: 4, slot: 2, color: '#ffd257', puzzle: 'ch5_3',
      quote: { appear: '青羽，小满。飞到这里，你们已听过四万里的风。最后一课——盛夏的雨，都在为你的歌积攒回声。', wa: '莫慌，心静则水落石出。再来一次。', ko: '青羽振翅，小满高歌。去吧——飞到更高的夏天里去！' } },
  ];
  const BOSS_MAP = {};
  for (const b of BOSS_LIST) BOSS_MAP[b.id] = b;

  function createBoss(id) {
    const builder = BUILDERS[id] || BUILDERS.leaf_mantis;
    const obj = builder();
    const meta = BOSS_MAP[id] || BOSS_LIST[0];
    // 螳螂类统一绑定刀臂动作
    if (id === 'leaf_mantis' || id === 'mantis_lord' || id === 'mantis_king') {
      mantisAnim(obj, id === 'leaf_mantis' ? .8 : 1.1, id !== 'leaf_mantis');
      if (id === 'leaf_mantis') { obj.armL.userData.b0 = -.4; obj.armR.userData.b0 = .4; }
      if (id === 'mantis_lord') { obj.armL.userData.b0 = .55; obj.armR.userData.b0 = -.55; }
      if (id === 'mantis_king') { obj.armL.userData.b0 = .6; obj.armR.userData.b0 = -.6; }
    }
    // 受击闪白材质层（复制一份发光材质用于 hit 闪白开关，简单用 uMat rim 增强）
    const flashMat = uber({ vertexColors: false, roughness: .35, color: 0xffe9ad, emissive: 0xffb938, emissiveIntensity: .5 }, { rim: .5, cau: 0 });
    let flashOn = false;
    const origTick = obj.tick;
    const api = {
      id, meta, group: obj.group, parts: obj, height: obj.height || 3.4, radius: 2.2, t: 0, beatAcc: 0,
      setFlash(on) {
        if (on === flashOn) return; flashOn = on;
        obj.group.traverse(o => {
          if (!o.isMesh) return;
          if (on) {
            if (o.material !== flashMat) { o.userData.mat0 = o.material; o.material = flashMat; }
          } else if (o.userData.mat0) {
            if (o.material === flashMat) o.material = o.userData.mat0;
            o.userData.mat0 = null;
          }
        });
      },
      tick(dt, st = {}) {
        api.t += dt; const t = api.t;
        if (origTick) origTick(dt, Object.assign({ mode: 'duel' }, st), t);
        // 击飞/旋转倾斜反馈
        const hit = st.hit || 0;
        const kT = Math.min(0.9, st.koT || 0);
        obj.group.rotation.z = Math.sin(t * 38) * .14 * hit + kT * 2.4;
        const sq = 1 + Math.sin(t * 30) * .08 * hit - kT * .45;
        obj.group.scale.set(1 + kT * .22, Math.max(.5, sq), 1 + kT * .22);
      },
      dispose() { api.setFlash(false); api.group.parent && api.group.parent.remove(api.group); },
    };
    return api;
  }

  G.BOSS_LIST = BOSS_LIST;
  G.BOSS_MAP = BOSS_MAP;
  G.Bosses = { create: createBoss, byChapterSlot: (ch, slot) => BOSS_LIST.filter(b => b.chapter === ch && b.slot === slot)[0] };
})();
