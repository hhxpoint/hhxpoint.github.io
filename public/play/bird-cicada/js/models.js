'use strict';
/* models.js — 程序化场景模型库：障碍/机关/拾取物/牌坊 + 五章高密度路边装饰（合并几何 + 顶点色，支持 InstancedMesh） */
(() => {
  const { T, TAU, Build, uber, blade, sweep, lathe, vessel, stick } = G.paint;
  const C3 = h => new T.Color(h);
  const mixC = (a, b, t) => a.clone().lerp(b, t);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  let sharedMat = null, dewGeo = null, dewMat = null;
  function getMat() {
    if (!sharedMat) sharedMat = uber({ roughness: .76, metalness: 0, envMapIntensity: .6 }, { rim: .32, cau: .9 });
    return sharedMat;
  }
  function box(b, w, h, d, p, c, o = {}) { b.add(new T.BoxGeometry(w, h, d), { p, c, ...o }); }
  function cyl(b, r0, r1, h, p, c, o = {}) { b.add(new T.CylinderGeometry(r0, r1, h, o.seg || 10, 1, !!o.open), { p, c, ...o }); }
  function sph(b, r, p, s, c, o = {}) { b.add(new T.SphereGeometry(r, o.seg || 12, o.seg2 || 9), { p, s, c, ...o }); }

  /* ---------- 障碍与机关（局部坐标：z=0 是所在行，+y 向上，路面顶面 y=0） ---------- */
  const obsCache = {};
  function obsGeo(kind, key) {
    const ck = kind + ':' + key;
    if (obsCache[ck]) return obsCache[ck];
    const b = new Build(), R = G.rng((kind.charCodeAt(0) * 97 + key.length * 31) | 0);

    if (kind === 'J') {
      // 跨栏：高 ~0.95m，立柱 + 2 根横杆
      if (key === 'bamboo') {
        for (const x of [-1.02, 1.02]) cyl(b, .07, .08, 1.1, [x, .55, 0], '#5b8f3e', { seg: 8 });
        for (const y of [.55, .98]) {
          cyl(b, .065, .065, 2.3, [0, y, 0], y > .8 ? '#8ac45a' : '#72ab49', { r: [0, 0, Math.PI / 2], seg: 9 });
          for (const x of [-1.02, 1.02]) box(b, .14, .08, .14, [x, y, 0], '#d9b866'); // 草绳扎结
        }
        box(b, .5, .3, .05, [0, .76, -.08], '#e85d2a', { glow: .18 });
      } else if (key === 'lotus') {
        for (const x of [-1.05, 1.05]) { cyl(b, .08, .1, 1.15, [x, .57, 0], '#6d4c35', { seg: 8 }); sph(b, .13, [x, 1.18, 0], [1, .5, 1], '#e36b9c'); }
        b.add(sweep([[-1.1, .95, 0], [0, .84, -.05], [1.1, .95, 0]], () => .075, 8, 8), { c: '#8a6b45' });
        b.add(sweep([[-1.1, .48, 0], [0, .42, .03], [1.1, .48, 0]], () => .065, 8, 8), { c: '#735636' });
        for (let i = -3; i <= 3; i++) box(b, .04, .62, .04, [i * .29, .7, 0], '#c9ab78', { r: [0, 0, i * .04] });
      } else if (key === 'rice') {
        for (const x of [-1.05, 1.05]) box(b, .14, 1.12, .14, [x, .56, 0], '#8d5b32');
        for (const y of [.46, .92]) box(b, 2.35, .16, .12, [0, y, 0], '#f2ede0', { c: (v) => (Math.floor((v.x + 2) * 2.5) % 2 ? C3('#f2ede0') : C3('#e85d2a')) });
        for (const x of [-.7, 0, .7]) cyl(b, .12, .18, .42, [x, .25, .08], '#e8b844', { seg: 8 });
      } else if (key === 'firefly') {
        for (const x of [-1.05, 1.05]) { cyl(b, .09, .13, 1.15, [x, .57, 0], '#352858', { seg: 7 }); sph(b, .15, [x, 1.18, 0], [1, .9, 1], '#43f5dc', { glow: 1.8 }); }
        b.add(sweep([[-1.05, .95, 0], [-.3, 1.08, .05], [.4, .86, -.04], [1.05, 1.0, 0]], () => .065, 12, 7), { c: '#4b3473' });
        b.add(sweep([[-1.05, .45, 0], [0, .62, .06], [1.05, .48, 0]], () => .055, 10, 7), { c: '#3c2c5e' });
        for (let i = -3; i <= 3; i++) sph(b, .085, [i * .28, .78 + Math.sin(i * 2) * .15, -.06], [1, 1.3, 1], '#ff6bd6', { glow: 1.6 });
      } else {
        for (const x of [-1.05, 1.05]) {
          box(b, .28, .95, .28, [x, .47, 0], '#f4f1ea'); cyl(b, .16, .12, .16, [x, 1.02, 0], '#e9d6a3', { seg: 8 });
          sph(b, .13, [x, 1.14, 0], [1, 1, 1], '#ffd257', { glow: .5 });
        }
        box(b, 2.2, .2, .22, [0, .78, 0], '#faf7f0'); box(b, 2.2, .12, .16, [0, .4, 0], '#e9e2d0');
        for (const x of [-.5, 0, .5]) box(b, .08, .32, .08, [x, .59, 0], '#d8cdb4');
      }
    } else if (kind === 'R') {
      // 悬空低梁：下方净空 1.12m，主体在 y=1.2..2.6，必须下蹲/俯冲穿过
      if (key === 'bamboo') {
        for (const x of [-1.12, 1.12]) { cyl(b, .09, .11, 3.1, [x, 1.55, 0], '#568a38', { seg: 8 }); }
        for (const y of [1.42, 1.95]) cyl(b, .08, .08, 2.5, [0, y, 0], '#7fb552', { r: [0, 0, Math.PI / 2], seg: 9 });
        for (let i = -4; i <= 4; i++) {
          const h = .42 + (i % 2) * .16;
          box(b, .07, h, .03, [i * .25, 1.42 - h / 2 + .06, 0], i % 2 ? '#d8e8a8' : '#a8d478', { sway: .06 });
        }
        box(b, 1.5, .36, .05, [0, 2.35, 0], '#2f6b35');
      } else if (key === 'lotus') {
        for (const x of [-1.14, 1.14]) cyl(b, .09, .12, 3.2, [x, 1.6, 0], '#5c4030', { seg: 8 });
        b.add(sweep([[-1.25, 2.15, 0], [0, 1.88, .06], [1.25, 2.15, 0]], t => .09, 12, 8), { c: '#6b4a38' });
        for (let i = -3; i <= 3; i++) {
          const y0 = 1.95 - Math.abs(i) * .05;
          box(b, .05, .45, .03, [i * .3, y0 - .2, 0], '#4fa97c');
          sph(b, .16, [i * .3, y0 - .48, 0], [.95, 1.2, .95], i % 2 ? '#ff8ec4' : '#ffb35c', { glow: 1.25, gloss: .4 });
        }
      } else if (key === 'rice') {
        for (const x of [-1.15, 1.15]) box(b, .16, 3.2, .16, [x, 1.6, 0], '#7c4f2b');
        box(b, 2.6, .18, .18, [0, 2.05, 0], '#9c683a'); box(b, 2.4, .1, .12, [0, 1.38, 0], '#c29058');
        for (let i = -3; i <= 3; i++) {
          cyl(b, .11, .06, .58, [i * .32, 1.7, 0], '#e2b446', { seg: 7 });
          for (let k = 0; k < 3; k++) sph(b, .045, [i * .32 + (k - 1) * .05, 1.56 + k * .09, -.08], 1, '#ff8c2e', { seg: 6 });
        }
      } else if (key === 'firefly') {
        for (const x of [-1.12, 1.12]) cyl(b, .12, .16, 3.1, [x, 1.55, 0], '#2e2352', { seg: 7 });
        b.add(sweep([[-1.2, 1.9, 0], [0, 1.32, .1], [1.2, 1.9, 0]], t => .09, 12, 8), { c: '#4e3578' });
        for (let i = -3; i <= 3; i++) {
          const yy = 1.42 - Math.cos(i * .5) * .16;
          sph(b, .17, [i * .3, yy, 0], [1.25, .75, 1.25], '#9c4dff', { glow: .9 });
          cyl(b, .04, .06, .22, [i * .3, yy - .16, 0], '#c9fff4', { seg: 6 });
          sph(b, .05, [i * .3, yy - .28, 0], 1, '#6fffe9', { glow: 2.2, seg: 6 });
        }
      } else {
        for (const x of [-1.12, 1.12]) box(b, .26, 3.2, .26, [x, 1.6, 0], '#f6f2e8');
        box(b, 2.7, .26, .32, [0, 2.08, 0], '#fffdf7'); box(b, 2.5, .14, .24, [0, 1.34, 0], '#e6d8b8');
        for (let i = -3; i <= 3; i++) {
          box(b, .07, .52, .03, [i * .31, 1.66, 0], i % 2 ? '#ff4f35' : '#ffd257', { sway: .04 });
          sph(b, .06, [i * .31, 1.42, 0], 1, '#ffd257', { glow: .8 });
        }
      }
    } else if (kind === 'X') {
      // 高路障（占一道，高 3.2m+）
      if (key === 'bamboo') {
        for (const [x, z, h] of [[-.42, .2, 3.6], [.38, .15, 3.3], [0, -.42, 3.9], [-.1, .45, 3.1]]) {
          cyl(b, .24, .3, h, [x, h / 2, z], '#63a848', { seg: 9 });
          for (let y = .7; y < h - .2; y += .65) cyl(b, .265, .265, .045, [x, y, z], '#c8e292', { seg: 9 });
        }
        b.add(new T.IcosahedronGeometry(.75, 1), { p: [0, .15, 0], s: [1.2, .5, 1.2], c: '#6f7a68', flat: true });
      } else if (key === 'lotus') {
        // 石灯笼（春日灯笼）
        box(b, 1.3, .32, 1.3, [0, .16, 0], '#7d8b88');
        cyl(b, .28, .38, 1.1, [0, .85, 0], '#8e9c99', { seg: 8 });
        cyl(b, .65, .35, .28, [0, 1.5, 0], '#9eaaa7', { seg: 8 });
        box(b, .86, .8, .86, [0, 2.0, 0], '#ffe1a8', { glow: 1.5 });
        for (const sx of [-.42, .42]) for (const sz of [-.42, .42]) box(b, .08, .82, .08, [sx, 2.0, sz], '#5d6b68');
        cyl(b, .15, .95, .55, [0, 2.65, 0], '#6d7c78', { seg: 4, r: [0, Math.PI / 4, 0] });
        sph(b, .22, [0, 3.05, 0], [1, .9, 1], '#8e9c99');
        for (let i = 0; i < 4; i++) sph(b, .28, [(i - 1.5) * .32, .25, .65], [1.2, .5, 1.2], '#2e8d68');
      } else if (key === 'rice') {
        b.add(vessel([[0, 0], [.95, .04], [1.05, .6], [.92, 1.6], [.62, 2.5], [.2, 3.0], [0, 3.15]], 16, 24), {
          c: (v, n) => mixC(C3('#d99c2c'), C3('#f7d86b'), clamp(n.y * .5 + .4 + Math.sin(v.y * 9) * .15, 0, 1)), gloss: .1,
        });
        for (const y of [.55, 1.15, 1.8]) cyl(b, 1.03 - y * .12, 1.03 - y * .12, .06, [0, y, 0], '#a86d2c', { seg: 16 });
      } else if (key === 'firefly') {
        cyl(b, .28, .45, 2.3, [0, 1.15, 0], '#4d3f72', { seg: 9 });
        b.add(vessel([[0, 2.05], [.6, 2.1], [1.15, 2.38], [1.3, 2.75], [.95, 3.25], [0, 3.55]], 18, 20), {
          c: (v, n) => mixC(C3('#d63ea8'), C3('#8a48ff'), clamp((v.y - 2.2) / 1.2, 0, 1)), gloss: .35,
        });
        b.add(cylGeo(.95, .5, .18), { p: [0, 2.14, 0], c: '#5fffe4', glow: 1.8 });
        for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; sph(b, .13, [Math.cos(a) * .82, 2.82 + Math.sin(i) * .18, Math.sin(a) * .82], 1, '#ffd6ff', { glow: 1.6 }); }
      } else {
        box(b, 1.5, .36, 1.3, [0, .18, 0], '#d8d0be'); box(b, 1.2, 2.6, .65, [0, 1.62, 0], '#f6f1e4');
        box(b, 1.32, .16, .76, [0, 2.92, 0], '#d9c48c');
        box(b, .86, 1.8, .05, [0, 1.66, -.35], '#3e6b8c');
        for (let y = 1; y <= 2.3; y += .33) box(b, .56, .06, .06, [0, y, -.38], '#ffd257', { glow: .4 });
        b.add(new T.ConeGeometry(.55, .6, 4), { p: [0, 3.3, 0], r: [0, Math.PI / 4, 0], c: '#e6d29c' });
      }
    } else if (kind === 'S') {
      // 弹簧踏板
      cyl(b, 1.0, 1.12, .18, [0, .09, 0], '#2e3d4c', { seg: 20 });
      cyl(b, .9, .9, .06, [0, .20, 0], '#ffd257', { seg: 20, glow: .5 });
      for (let i = 0; i < 4; i++) cyl(b, .48 - i * .03, .52 - i * .03, .06, [0, .25 + i * .045, 0], i % 2 ? '#ff5a2a' : '#ffb52e', { seg: 14, glow: .3 });
      b.add(new T.ConeGeometry(.38, .26, 3), { p: [0, .44, .08], r: [Math.PI / 2, 0, 0], s: [1, 1, .4], c: '#fff6d8', glow: 1.2 });
    } else if (kind === 'B') {
      // 风环加速圈（圆心 y=1.6，半径 1.5）
      b.add(new T.TorusGeometry(1.55, .11, 12, 40), { p: [0, 1.65, 0], c: '#ffd257', glow: 1.35, gloss: .8 });
      b.add(new T.TorusGeometry(1.72, .035, 8, 40), { p: [0, 1.65, 0], c: '#6ef7ff', glow: 1.9 });
      for (let i = 0; i < 8; i++) {
        const a = i / 8 * TAU;
        b.add(new T.ConeGeometry(.13, .42, 3), { p: [Math.cos(a) * 1.86, 1.65 + Math.sin(a) * 1.86, 0], r: [0, 0, a - Math.PI / 2], c: '#6ef7ff', glow: 1.4 });
      }
    } else if (kind === 'edge') {
      // 断崖边缘警示桩（放在缺口两侧边缘，中间留空不挡路）
      for (const x of [-1.05, 1.05]) {
        cyl(b, .07, .09, .85, [x, .42, 0], '#3c4652', { seg: 8 });
        sph(b, .12, [x, .88, 0], 1, '#ff4b2b', { glow: 1.6, seg: 8 });
      }
      box(b, 2.3, .18, .08, [0, .58, 0], '#ffcf33', { c: v => Math.floor((v.x + 2) * 3) % 2 ? C3('#ffcf33') : C3('#232a33') });
    }
    const g = b.done(); obsCache[ck] = g; return g;
  }
  function cylGeo(r0, r1, h) { return new T.CylinderGeometry(r0, r1, h, 14); }

  /* ---------- 拾取物 ---------- */
  function dewGeometry() {
    if (dewGeo) return dewGeo;
    const pts = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14, a = t * Math.PI;
      const r = Math.sin(a) * (.19 + .08 * Math.sin(a)), y = -Math.cos(a) * .26 + (1 - t) * .16 * (1 - Math.sin(a));
      pts.push([Math.max(0, r), y - .02 * (1 - t)]);
    }
    pts.reverse();
    dewGeo = new Build().add(lathe(pts, 14), { c: (v, n) => mixC(C3('#f5920e'), C3('#ffe066'), clamp(n.y * .5 + .5, 0, 1)), glow: .42, gloss: .95 }).done();
    return dewGeo;
  }

  const charTex = {};
  function charMat(ch) {
    if (charTex[ch]) return charTex[ch];
    const tex = G.paint.canvas(256, 256, (g, W, H) => {
      g.fillStyle = '#0d3b45'; g.beginPath(); g.arc(W / 2, H / 2, W * .48, 0, TAU); g.fill();
      g.lineWidth = 12; g.strokeStyle = '#ffd257'; g.stroke();
      g.lineWidth = 4; g.strokeStyle = '#7ef5d4'; g.beginPath(); g.arc(W / 2, H / 2, W * .40, 0, TAU); g.stroke();
      g.fillStyle = '#ffd257'; g.strokeStyle = '#5a2d00'; g.lineWidth = 8;
      g.font = '900 132px "BC Serif", "Microsoft YaHei", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.strokeText(ch, W / 2, H / 2 + 8); g.fillText(ch, W / 2, H / 2 + 8);
    }, { clamp: true });
    charTex[ch] = new T.MeshBasicMaterial({ map: tex, transparent: true });
    return charTex[ch];
  }

  function getDewMat() {
    if (!dewMat) dewMat = uber({ roughness: .22, metalness: .12 }, { rim: .42, cau: .55 });
    return dewMat;
  }

  function makePickup(kind, ch) {
    if (kind === 'dew') {
      const m = new T.Mesh(dewGeometry(), getDewMat()); return m;
    }
    const g = new T.Group(), mat = getMat(), mk = geo => { const m = new T.Mesh(geo, mat); m.castShadow = true; g.add(m); return m; };
    if (kind === 'shield') {
      mk(new Build().add(new T.IcosahedronGeometry(.48, 1), { c: '#5df2a6', glow: 1.1, gloss: .9, s: [1, 1.35, .5] }).done());
      const ring = new T.Mesh(new T.TorusGeometry(.72, .035, 8, 32), new T.MeshBasicMaterial({ color: 0x9effd4 }));
      g.add(ring); g.userData.spinRing = ring;
    } else if (kind === 'magnet') {
      mk(new Build()
        .add(new T.TorusGeometry(.38, .12, 10, 20, Math.PI), { c: '#ff4b2b', gloss: .6, p: [0, -.05, 0] })
        .add(new T.BoxGeometry(.24, .32, .24), { p: [-.38, .06, 0], c: '#3b8cff', glow: .5 })
        .add(new T.BoxGeometry(.24, .32, .24), { p: [.38, .06, 0], c: '#ff4b2b', glow: .5 }).done());
    } else if (kind === 'dash') {
      mk(new Build().add(blade([[0, -.55, 0], [0, 0, -.05], [0, .65, -.2]], t => .22 * Math.sin(Math.PI * (.1 + .85 * t)), () => .05, [1, 0, 0], [0, 0, 1], 8, 8), { c: ['#ff7a1a', '#ffd257'], glow: 1.4, gloss: .8 }).done());
    } else if (kind === 'bigdew') {
      const m = new T.Mesh(dewGeometry(), getDewMat()); m.scale.setScalar(2.4); g.add(m);
      const ring = new T.Mesh(new T.TorusGeometry(.85, .04, 8, 32), new T.MeshBasicMaterial({ color: 0xffd257 }));
      g.add(ring); g.userData.spinRing = ring;
    } else if (kind === 'char') {
      const cm = charMat(ch || '飞');
      const disc = new T.Mesh(new Build().add(new T.CylinderGeometry(.68, .68, .12, 28).rotateX(Math.PI / 2), { c: '#0d3b45', gloss: .4 }).done(), mat); disc.castShadow = true; g.add(disc);
      // 用贴图圆面贴在正反两面
      const front = new T.Mesh(new T.CircleGeometry(.66, 32), cm); front.position.z = -.075; front.rotation.y = Math.PI; g.add(front);
      const back = new T.Mesh(new T.CircleGeometry(.66, 32), cm); back.position.z = .075; g.add(back);
      const rim = new Build().add(new T.TorusGeometry(.68, .06, 10, 32), { c: '#ffd257', glow: .8, gloss: .7 }).done();
      mk(rim);
    }
    return g;
  }

  /* ---------- 牌坊 / 拱门（跨在路上方，横梁高 8m 不撞头） ---------- */
  function makeArch(key, text = '') {
    const b = new Build();
    const col = key === 'falls' ? '#f4efe4' : key === 'firefly' ? '#3b2b66' : '#b83324';
    const trim = key === 'falls' ? '#d8b45c' : key === 'firefly' ? '#67f5dd' : '#ffd257';
    const roof = key === 'bamboo' ? '#2f6b3a' : key === 'lotus' ? '#25435c' : key === 'rice' ? '#5b3b22' : key === 'firefly' ? '#271a47' : '#2c5f78';
    for (const s of [-1, 1]) {
      cyl(b, .26, .32, 8.4, [s * 5.1, 4.2, 0], col, { seg: 12 });
      cyl(b, .46, .54, .5, [s * 5.1, .25, 0], key === 'falls' ? '#cfc5ae' : '#6b6e66', { seg: 10 });
      // 斗拱小方块层叠
      for (let k = 0; k < 3; k++) box(b, .7 + k * .45, .2, .7, [s * 5.1, 7.5 + k * .24, 0], trim);
      // 悬挂灯笼
      const lx = s * 4.1;
      sph(b, .42, [lx, 6.75, 0], [1, 1.18, 1], key === 'firefly' ? '#6fffe0' : '#ff5a2e', { glow: 1.35 });
      cyl(b, .18, .18, .1, [lx, 7.22, 0], '#2d2118', { seg: 10 });
      cyl(b, .15, .15, .12, [lx, 6.28, 0], '#ffd257', { seg: 10 });
      box(b, .04, .55, .04, [lx, 5.95, 0], '#ffd257', { sway: .05 });
    }
    box(b, 11.6, .44, .56, [0, 8.15, 0], col);
    box(b, 12.4, .24, .78, [0, 8.52, 0], trim);
    // 弧形大屋顶（两坡 + 翘檐）
    b.add(blade([[-7.4, 9.38, 0], [-5.8, 8.88, 0], [-3.0, 9.32, 0], [0, 9.62, 0], [3.0, 9.32, 0], [5.8, 8.88, 0], [7.4, 9.38, 0]], t => 1.45, () => .16, [0, 0, 1], [0, 1, 0], 20, 8), { c: roof, gloss: .3 });
    // 中央牌匾
    box(b, 3.4, 1.15, .22, [0, 7.45, 0], '#152f35');
    box(b, 3.62, .09, .26, [0, 8.04, 0], trim); box(b, 3.62, .09, .26, [0, 6.86, 0], trim);
    if (text) {
      const cm = textMat(text);
      const p1 = new T.Mesh(new T.PlaneGeometry(3.2, .96), cm); p1.position.set(0, 7.45, -.13); p1.rotation.y = Math.PI;
      const p2 = new T.Mesh(new T.PlaneGeometry(3.2, .96), cm); p2.position.set(0, 7.45, .13);
      const grp = new T.Group(); grp.add(new T.Mesh(b.done(), getMat()), p1, p2);
      return grp;
    }
    return new T.Mesh(b.done(), getMat());
  }

  const _tmat = {};
  function textMat(text) {
    if (_tmat[text]) return _tmat[text];
    const tex = G.paint.canvas(512, 160, (g, W, H) => {
      g.clearRect(0, 0, W, H); g.fillStyle = '#ffd257';
      g.font = '900 92px "BC Serif", "Microsoft YaHei", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, W / 2, H / 2 + 4);
    }, { clamp: true });
    _tmat[text] = new T.MeshBasicMaterial({ map: tex, transparent: true });
    return _tmat[text];
  }

  /* ================= 五章路边装饰原型（每种返回单个合并 BufferGeometry） ================= */
  function bambooStalk(b, x, z, h, r, leanX, leanZ, seed) {
    const R = G.rng(seed), segH = .95, n = Math.floor(h / segH), dx = leanX / n, dz = leanZ / n;
    const colA = C3('#5da648'), colB = C3('#82c460');
    for (let i = 0; i < n; i++) {
      const px = x + dx * i, pz = z + dz * i, y0 = i * segH, c = mixC(colA, colB, (i % 3) / 3 * .8);
      cyl(b, r * (1 - i / n * .32), r * (1 - (i - 1) / n * .32), segH - .04, [px, y0 + segH / 2, pz], c, { seg: 7, r: [dz * .01, 0, -dx * .01] });
      cyl(b, r * 1.14, r * 1.14, .05, [px + dx, y0 + segH - .02, pz + dz], '#cde699', { seg: 7 });
      if (i >= n * .55 && i % 2 === 0) {
        // 竹枝叶簇
        for (let k = 0; k < 4; k++) {
          const a = R() * TAU, lx = px + Math.cos(a) * .15, lz = pz + Math.sin(a) * .15;
          const g = blade([[0, 0, 0], [.25, .12, 0], [.62, -.08, 0]], t => .07 * Math.sin(Math.PI * (.1 + .85 * t)), () => .008, [0, 0, 1], [0, 1, 0], 5, 4);
          b.add(g, { p: [lx, y0 + segH, lz], r: [0, -a, -.15 - R() * .25], c: ['#6ec456', '#9be37a'], two: true, sway: .16 });
        }
      }
    }
  }

  function makeDecorGeo(type, key) {
    const b = new Build(), R = G.rng(type.length * 713 + key.length * 97);

    if (type === 'grove') { // 密竹丛（高大背景）
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU + R(), rr = .4 + R() * 1.5, x = Math.cos(a) * rr, z = Math.sin(a) * rr, h = 12 + R() * 7;
        bambooStalk(b, x, z, h, .17 + R() * .09, (R() - .5) * 2.2, (R() - .5) * 2.2, i * 31 + 7);
      }
    } else if (type === 'bambooNear') { // 近路竹+竹篱笆
      bambooStalk(b, -.5, 0, 8.5, .16, -.8, .4, 17); bambooStalk(b, .4, .3, 10, .17, .9, -.4, 29);
      for (let i = -3; i <= 3; i++) cyl(b, .035, .035, 1.3, [i * .32, .65, 1.2], '#c8b072', { seg: 5 });
      for (const y of [.4, 1.05]) cyl(b, .04, .04, 2.3, [0, y, 1.2], '#9c7d42', { r: [0, 0, Math.PI / 2], seg: 6 });
    } else if (type === 'fern') { // 苔石蕨草野花
      for (let i = 0; i < 3; i++) b.add(new T.IcosahedronGeometry(.7 + R() * .5, 1), { p: [(i - 1) * .9, .22, (R() - .5) * .8], s: [1.2, .65, 1], r: [R(), R(), 0], c: (v, n) => mixC(C3('#67746a'), C3('#7da96b'), clamp(n.y, 0, 1)), flat: true });
      for (let k = 0; k < 9; k++) {
        const a = k / 9 * TAU;
        const g = blade([[0, .1, 0], [.4, .45, 0], [.95, .25, 0]], t => .12 * Math.sin(Math.PI * (.08 + .88 * t)), () => .01, [0, 0, 1], [0, 1, 0], 6, 4);
        b.add(g, { p: [0, 0, 0], r: [0, -a, 0], c: ['#3d8f4f', '#8fd66e'], two: true, sway: .1 });
      }
      for (let k = 0; k < 5; k++) {
        const x = (R() - .5) * 2.4, z = (R() - .5) * 2.4;
        sph(b, .11, [x, .42 + R() * .2, z], [1, .55, 1], ['#fff3b0', '#ff9ec4', '#ffffff'][k % 3], { glow: .15 });
      }
    } else if (type === 'shoot') { // 春笋
      b.add(vessel([[0, 0], [.55, 0], [.58, .4], [.44, 1.2], [.22, 2.1], [0, 2.6]], 12, 20), {
        c: v => { const band = Math.floor(Math.atan2(v.z, v.x) * 3 + v.y * 3.5) % 2; return band ? C3('#8c6b3d') : C3('#d9c089'); }, gloss: .2,
      });
      for (let k = 0; k < 3; k++) { const a = k / 3 * TAU; bambooStalk(b, Math.cos(a) * .9, Math.sin(a) * .9, 4.5 + R() * 2, .08, Math.cos(a), Math.sin(a), 90 + k); }
    }

    // ---- 荷塘月色 ----
    if (type === 'lotusPatch') {
      for (let i = 0; i < 4; i++) {
        const x = (R() - .5) * 3.4, z = (R() - .5) * 3.4, r = .9 + R() * .7;
        const g = new T.CircleGeometry(r, 18, .16, TAU - .32);
        b.add(g, { p: [x, .06 + i * .015, z], r: [-Math.PI / 2, 0, R() * TAU], c: (v, n) => mixC(C3('#1e7a58'), C3('#49b883'), clamp(Math.hypot(v.x, v.y) / r, 0, 1) * .8), two: true, warp: v => { v.z += Math.hypot(v.x, v.y) * .05; } });
      }
      for (const [ox, oz, s] of [[-.8, .4, 1], [1.2, -.6, .8]]) {
        for (let layer = 0; layer < 2; layer++) for (let k = 0; k < 8; k++) {
          const a = k / 8 * TAU + layer * .4;
          const g = blade([[0, 0, 0], [.35 * s, .3 * s, 0], [.75 * s, (.65 - layer * .22) * s, 0]], t => .20 * s * Math.sin(Math.PI * (.1 + .85 * t)), () => .03, [0, 0, 1], [0, 1, 0], 6, 6);
          b.add(g, { p: [ox, .15, oz], r: [0, -a, 0], c: ['#ff4f9a', '#ff8cc2', '#ffe3f0'], two: true, gloss: .3 });
        }
        cyl(b, .18 * s, .22 * s, .25, [ox, .4, oz], '#ffd257', { seg: 10, glow: .45 });
      }
    } else if (type === 'lotusLamp') {
      cyl(b, .32, .32, .04, [0, .02, 0], '#1f6e54', { seg: 14 });
      for (let k = 0; k < 10; k++) {
        const a = k / 10 * TAU;
        b.add(new T.SphereGeometry(.32, 8, 6), { p: [Math.cos(a) * .36, .18, Math.sin(a) * .36], r: [0, -a, 0], s: [.6, .42, 1.25], c: k % 2 ? '#ff7db8' : '#ffb8da', glow: .8 });
      }
      sph(b, .22, [0, .22, 0], [1, 1.3, 1], '#ffe88a', { glow: 2.4 });
    } else if (type === 'reeds') {
      for (let i = 0; i < 9; i++) {
        const x = (R() - .5) * 2.2, z = (R() - .5) * 2.2, h = 2.4 + R() * 1.6;
        b.add(sweep([[x, 0, z], [x + .08, h * .5, z], [x + .22, h, z]], () => .025, 6, 5), { c: '#5c9a56', sway: .12 });
        cyl(b, .055, .055, .42, [x + .20, h - .1, z], '#6b4428', { seg: 6, sway: .12 });
        const g = blade([[x, .2, z], [x + .2, h * .55, z], [x + .65, h * .82, z]], t => .05 * (1 - t * .6), () => .008, [0, 0, 1], [0, 1, 0], 5, 4);
        b.add(g, { c: ['#3f8c58', '#86c977'], two: true, sway: .15 });
      }
    } else if (type === 'willow') {
      b.add(sweep([[0, 0, 0], [.4, 2.5, .1], [1.2, 5.4, 0], [2.6, 7.6, -.4]], t => .48 * (1 - t * .62), 12, 9), { c: (v, n) => mixC(C3('#4d3b2e'), C3('#6e5945'), n.y * .5 + .5) });
      for (let k = 0; k < 22; k++) {
        const a = R() * TAU, rr = 1.2 + R() * 2.8, bx = 2.2 + Math.cos(a) * rr, bz = Math.sin(a) * rr, top = 7.2 - (rr - 1) * .45;
        const g = blade([[0, 0, 0], [.05, -1.8, .05], [-.08, -3.6, 0], [0, -5.4, 0]], t => .08 * Math.sin(Math.PI * (.12 + .86 * t)), () => .01, [1, 0, 0], [0, 0, 1], 7, 4);
        b.add(g, { p: [bx, top, bz], c: (v) => mixC(C3('#3e8c63'), C3('#88d68a'), clamp(-v.y / 5, 0, 1)), two: true, sway: v => .12 + Math.max(0, -v.y) * .035 });
      }
    } else if (type === 'pondRock') {
      for (const [x, y, z, r] of [[0, .8, 0, 1.2], [.9, .55, .4, .85], [-.8, .65, -.3, .95], [.2, 1.7, -.1, .7]])
        b.add(new T.IcosahedronGeometry(r, 1), { p: [x, y, z], s: [1, 1.25, .9], c: '#42565c', flat: true });
      for (let i = 0; i < 8; i++) sph(b, .07, [(R() - .5) * 2.4, .5 + R() * 2.4, (R() - .5) * 1.8], 1, '#8affd8', { glow: 2.5, seg: 6 });
    }

    // ---- 稻田风车 ----
    if (type === 'wheat') {
      for (let i = 0; i < 16; i++) {
        const x = (R() - .5) * 2.6, z = (R() - .5) * 2.6, h = 1.6 + R() * .9;
        cyl(b, .018, .026, h, [x, h / 2, z], '#d9b34e', { seg: 4, sway: .12 });
        for (let k = 0; k < 5; k++) for (const s of [-1, 1]) {
          b.add(new T.SphereGeometry(.055, 6, 5), { p: [x + s * .045, h - .22 + k * .07, z], r: [0, 0, s * -.4], s: [.8, 1.5, .8], c: k % 2 ? '#f7d774' : '#e5b845', sway: .12 });
        }
        b.add(sweep([[x, h + .1, z], [x, h + .55, z]], () => .005, 2, 3), { c: '#fbe59c', sway: .12 });
      }
    } else if (type === 'sunflower') {
      const h = 3.1;
      cyl(b, .05, .08, h, [0, h / 2, 0], '#4d8f3a', { seg: 6, sway: .08 });
      for (const [s, yy] of [[-1, 1.1], [1, 1.7]]) {
        const g = blade([[0, 0, 0], [.4, .15, 0], [.8, -.05, 0]], t => .25 * Math.sin(Math.PI * t), () => .02, [0, 0, 1], [0, 1, 0], 5, 6);
        b.add(g, { p: [0, yy, 0], r: [0, s > 0 ? 0 : Math.PI, 0], c: ['#4e9c3e', '#7cc75c'], sway: .08, two: true });
      }
      const head = new Build();
      head.add(new T.CylinderGeometry(.32, .32, .1, 16), { r: [Math.PI / 2, 0, 0], c: '#5a3418' });
      for (let k = 0; k < 14; k++) {
        const a = k / 14 * TAU;
        head.add(new T.SphereGeometry(.2, 6, 5), { p: [Math.cos(a) * .44, Math.sin(a) * .44, 0], s: [.55, 1.2, .18], r: [0, 0, a - Math.PI / 2], c: k % 2 ? '#ffcf2e' : '#ff9f1c' });
      }
      b.add(head.done(), { p: [0, h, -.1], r: [-.22, Math.PI, 0], sway: .06 });
    } else if (type === 'pinwheel') {
      // 田园风车塔
      cyl(b, 1.1, 2.1, 8.5, [0, 4.25, 0], '#f1e6cf', { seg: 8 });
      for (let y = 1; y < 8; y += 1.5) cyl(b, 2.05 - y * .12 + .03, 2.05 - y * .12 + .03, .08, [0, y, 0], '#c95a3b', { seg: 8 });
      cyl(b, 0, 1.55, 2.1, [0, 9.5, 0], '#8f3a26', { seg: 8 });
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + .4, px = Math.cos(a), py = Math.sin(a);
        // 风车叶片朝 -Z（面向路）
        b.add(boxGeo(4.8, .14, .14), { p: [px * 2.6, 8.2 + py * 2.6, -1.75], r: [0, 0, a] });
        b.add(blade([[0, 0, 0], [1.5, 0, 0], [4.4, 0, 0]], t => .55 + t * .45, () => .04, [0, 1, 0], [0, 0, 1], 4, 4), {
          p: [px * .7 - py * .32, 8.2 + py * .7 + px * .32, -1.85], r: [0, 0, a], c: ['#fff8e8', '#f4d28b'], gloss: .1,
        });
      }
    } else if (type === 'fence') {
      for (const x of [-2.4, 0, 2.4]) box(b, .16, 1.35, .16, [x, .67, 0], '#8c5c33');
      for (const y of [.5, 1.05]) box(b, 5.0, .12, .12, [0, y, 0], '#b07a45');
      for (const x of [-1.4, 1.2]) sph(b, .34, [x, .28, .5], [1.15, .9, 1], '#ff7a1a');
    } else if (type === 'scarecrowDeco') {
      cyl(b, .06, .07, 3.2, [0, 1.6, 0], '#7b522f', { seg: 6 });
      box(b, 2.0, .1, .1, [0, 2.35, 0], '#7b522f');
      box(b, .85, 1.1, .42, [0, 1.95, 0], '#3f6fa8');
      box(b, .3, .3, .05, [.15, 1.8, -.23], '#e85d2a');
      for (const s of [-1, 1]) cyl(b, .12, .05, .35, [s * 1.05, 2.35, 0], '#e8c25a', { r: [0, 0, s * Math.PI / 2], seg: 6 });
      sph(b, .32, [0, 2.8, 0], [1, 1.05, 1], '#f2d27d');
      cyl(b, .0, .58, .42, [0, 3.22, 0], '#d9b356', { seg: 10 }); cyl(b, .72, .72, .05, [0, 3.05, 0], '#c9a248', { seg: 12 });
    }

    // ---- 萤火谷 ----
    if (type === 'glowShroom') {
      const caps = [['#b14dff', '#ff9ef5'], ['#18c9b8', '#a8fff0'], ['#ff5f8f', '#ffc2d6'], ['#7b5cff', '#8afff4']];
      for (let i = 0; i < 4; i++) {
        const [cTop, cGlow] = caps[(i + key.length) % 4], s = i === 0 ? 1.7 : .8 + R() * .6, ox = (i - 1.5) * 1.1, oz = (R() - .5) * 1.4;
        cyl(b, .16 * s, .26 * s, 1.9 * s, [ox, .95 * s, oz], '#4e4178', { seg: 9, r: [(R() - .5) * .15, 0, (i - 1.5) * -.08] });
        b.add(vessel([[0, 1.72], [.7, 1.78], [1.28, 1.98], [1.45, 2.22], [1.1, 2.72], [.45, 3.05], [0, 3.12]], 18, 18), {
          p: [ox, 0, oz], s: [s, s, s], gloss: .3, c: (v) => mixC(C3(cTop), C3(cGlow), clamp((v.y / s - 2.1) / .9, 0, 1)),
        });
        cyl(b, .62 * s, 1.22 * s, .1, [ox, 1.82 * s, oz], cGlow, { seg: 18, glow: 1.9 });
        for (let k = 0; k < 6; k++) { const a = R() * TAU, rr = R() * .9 * s; sph(b, .11 * s, [ox + Math.cos(a) * rr, (2.45 + (1 - rr / (1.4 * s)) * .45) * s, oz + Math.sin(a) * rr], [1, .45, 1], '#eaffff', { glow: 1.8, seg: 6 }); }
      }
    } else if (type === 'crystal') {
      const cols = ['#5cf5ff', '#b57aff', '#ffd257', '#6affc8'];
      for (let i = 0; i < 6; i++) {
        const a = i / 6 * TAU, rr = i === 0 ? 0 : .65;
        b.add(new T.OctahedronGeometry(1, 0), {
          p: [Math.cos(a) * rr, (i === 0 ? 1.7 : 1.0), Math.sin(a) * rr],
          r: [(R() - .5) * .5, a, (i === 0 ? 0 : .32)], s: [.36, i === 0 ? 2.1 : 1.35, .36],
          c: cols[i % 4], glow: 1.05, gloss: .9, flat: true,
        });
      }
      b.add(new T.IcosahedronGeometry(1.1, 0), { p: [0, .1, 0], s: [1.1, .4, 1.1], c: '#2b2249', flat: true });
    } else if (type === 'vineLamp') {
      b.add(sweep([[0, 0, 0], [0, 4.2, 0], [.8, 5.4, 0], [2.2, 5.6, 0]], t => .22 * (1 - t * .6), 10, 8), { c: '#2d2450' });
      for (let k = 0; k < 5; k++) {
        const x = .5 + k * .4, y = 5.5 - Math.sin(k * .5) * .15, drop = 1.0 + (k % 2) * .8;
        cyl(b, .015, .015, drop, [x, y - drop / 2, 0], '#6b5a9c', { seg: 4 });
        sph(b, .26, [x, y - drop - .2, 0], [.85, 1.2, .85], k % 2 ? '#ffbf47' : '#57f7d9', { glow: 2.4 });
      }
    } else if (type === 'fireflyTree') {
      b.add(sweep([[0, 0, 0], [.5, 2.8, -.3], [-.2, 5.8, .2], [.6, 8.6, 0]], t => .65 * (1 - t * .65), 12, 8), { c: '#241d42' });
      for (let i = 0; i < 9; i++) {
        const a = i / 9 * TAU, rr = 1.5 + R() * 1.8, cx = Math.cos(a) * rr, cz = Math.sin(a) * rr, cy = 7.8 + R() * 2.2;
        b.add(new T.IcosahedronGeometry(1.35 + R() * .5, 1), { p: [cx, cy, cz], s: [1.2, .75, 1.2], c: (v, n) => mixC(C3('#1f5c6e'), C3('#39b6a8'), clamp(n.y, 0, 1)), glow: .35 });
        for (let k = 0; k < 6; k++) sph(b, .075, [cx + (R() - .5) * 2.6, cy + (R() - .3) * 1.8, cz + (R() - .5) * 2.6], 1, k % 2 ? '#b6ff6e' : '#5ffff0', { glow: 3.0, seg: 5 });
      }
    } else if (type === 'runeStone') {
      box(b, 1.5, 3.6, .65, [0, 1.8, 0], '#332b58');
      box(b, 1.7, .3, .85, [0, .15, 0], '#241d40');
      b.add(new T.TorusGeometry(.46, .035, 6, 24), { p: [0, 2.4, -.35], c: '#67f5ff', glow: 2.2 });
      for (let k = 0; k < 4; k++) box(b, .08, .4, .04, [0, 1.6 - k * .34, -.35], '#67f5ff', { glow: 1.8, r: [0, 0, k % 2 ? .5 : 0] });
    }

    // ---- 瀑布天阶 ----
    if (type === 'marbleRail') {
      for (const x of [-2.6, 0, 2.6]) { box(b, .38, 1.5, .38, [x, .75, 0], '#f7f3ea'); sph(b, .25, [x, 1.66, 0], 1, '#e7c568', { gloss: .5 }); }
      box(b, 5.5, .2, .28, [0, 1.34, 0], '#ffffff'); box(b, 5.5, .14, .2, [0, .42, 0], '#e8dfc8');
      for (let i = -4; i <= 4; i++) if (i !== 0) box(b, .1, .72, .1, [i * .52, .88, 0], '#efe8d6');
    } else if (type === 'cloudPine') {
      b.add(sweep([[0, 0, 0], [.8, 2.2, .2], [-.5, 4.2, -.1], [1.2, 5.8, .1]], t => .55 * (1 - t * .65), 12, 8), { c: (v, n) => mixC(C3('#4a3528'), C3('#7a5a40'), n.y * .5 + .5) });
      for (const [x, y, z, s] of [[-1.8, 3.2, .5, 1.9], [2.0, 4.2, -.4, 2.1], [-.4, 5.4, .6, 2.3], [1.3, 6.4, 0, 1.6], [-2.3, 5.2, -.5, 1.4]]) {
        b.add(new T.SphereGeometry(s, 12, 9), { p: [x, y, z], s: [1.15, .38, 1.05], c: (v, n) => mixC(C3('#256e52'), C3('#69c48e'), clamp(n.y, 0, 1)), gloss: .2 });
      }
    } else if (type === 'flagPole') {
      cyl(b, .08, .13, 8.5, [0, 4.25, 0], '#b83324', { seg: 10 });
      sph(b, .22, [0, 8.6, 0], 1, '#ffd257', { glow: .5 });
      for (let k = 0; k < 5; k++) {
        const y = 7.8 - k * 1.15, col = ['#ff5a36', '#ffd257', '#38b6a8', '#ff7fb0', '#6ec4ff'][k];
        b.add(blade([[0, 0, 0], [1.2, -.08, .15], [2.4, -.15, .05]], t => .42 * (1 - t * .4), () => .02, [0, 1, 0], [0, 0, 1], 6, 4), {
          p: [0, y, 0], c: [col, mixC(C3(col), C3('#ffffff'), .35).getStyle()], two: true, sway: v => .06 + v.x * .08,
        });
      }
    } else if (type === 'cloudPuff') {
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU;
        sph(b, 1.8 + R() * 1.2, [Math.cos(a) * (i ? 2.2 : 0), (R() - .5) * .8, Math.sin(a) * (i ? 1.8 : 0)], [1.2, .72, 1.1], (v, n) => mixC(C3('#dcecf5'), C3('#fffaf0'), clamp(n.y * .7 + .4, 0, 1)), { seg: 12, seg2: 9 });
      }
    }
    return b.done();
  }

  function boxGeo(w, h, d) { return new T.BoxGeometry(w, h, d); }

  G.models = { getMat, obsGeo, makePickup, makeArch, dewGeometry, makeDecorGeo, cylGeo };
})();
