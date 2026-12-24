'use strict';
/* models.js — 确定性几何工厂：全部合并为带 color + fx 属性的非索引几何，供 Uber 材质共用；障碍物/道具单网格实例化或池化。 */
(() => {
  const T = THREE, { Build, sweep, blade, lathe } = G.paint;
  const V3 = T.Vector3, M4 = T.Matrix4, Q = T.Quaternion, E = T.Euler;
  const _m = new M4();

  function tr(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) {
    return new M4().compose(new V3(x, y, z), new Q().setFromEuler(new E(rx, ry, rz)), new V3(sx, sy, sz));
  }

  /* 把多个已 done() 的几何按矩阵合并，完整保留 fx(glow/gloss/sway) 与顶点色 */
  function mergeParts(parts) {
    const P = [], N = [], C = [], U = [], F = [];
    const nm = new T.Matrix3(), v = new V3(), n = new V3();
    for (const part of parts) {
      if (!part || !part.geo) continue;
      const src = part.geo, g = src.index ? src.toNonIndexed() : src, m = part.m || new M4();
      const pa = g.attributes.position.array, na = g.attributes.normal.array;
      const ca = g.attributes.color ? g.attributes.color.array : null;
      const ua = g.attributes.uv ? g.attributes.uv.array : null;
      const fa = g.attributes.fx ? g.attributes.fx.array : null;
      nm.getNormalMatrix(m);
      const cnt = pa.length / 3;
      for (let i = 0; i < cnt; i++) {
        v.set(pa[i * 3], pa[i * 3 + 1], pa[i * 3 + 2]).applyMatrix4(m);
        n.set(na[i * 3], na[i * 3 + 1], na[i * 3 + 2]).applyMatrix3(nm).normalize();
        P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z);
        if (ca) C.push(ca[i * 3], ca[i * 3 + 1], ca[i * 3 + 2]); else C.push(1, 1, 1);
        if (ua) U.push(ua[i * 2], ua[i * 2 + 1]); else U.push(0, 0);
        if (fa) F.push(fa[i * 3], fa[i * 3 + 1], fa[i * 3 + 2]); else F.push(0, 0, 0);
      }
    }
    const out = new T.BufferGeometry();
    out.setAttribute('position', new T.Float32BufferAttribute(P, 3));
    out.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    out.setAttribute('color', new T.Float32BufferAttribute(C, 3));
    out.setAttribute('uv', new T.Float32BufferAttribute(U, 2));
    out.setAttribute('fx', new T.Float32BufferAttribute(F, 3));
    out.computeBoundingSphere(); out.computeBoundingBox();
    return out;
  }

  function box(b, w, h, d, x, y, z, c, o = {}) {
    b.add(new T.BoxGeometry(w, h, d), { p: [x, y, z], c, ...o });
  }
  function cyl(b, rt, rb, h, x, y, z, c, o = {}, seg = 12) {
    b.add(new T.CylinderGeometry(rt, rb, h, seg), { p: [x, y, z], c, ...o });
  }

  /* ---------------- 海岸双层骑楼（局部正面朝 -Z） ---------------- */
  const houseCache = [];
  function houseGeo(variant = 0) {
    if (houseCache[variant]) return houseCache[variant];
    const b = new Build();
    const palettes = [
      ['#fff6e6', '#c84d34', '#2a7f86', '#e64b3c', '#f6e3c1'],
      ['#fbe7bf', '#d06a32', '#1f6c78', '#2c86a0', '#f3d59a'],
      ['#f7d9c4', '#b84331', '#336f5c', '#e86f3d', '#f8e5d4'],
      ['#eef2f0', '#c25036', '#3b6ea5', '#f39b2b', '#f7f3e8'],
      ['#f9ecc7', '#b8432c', '#2d8578', '#d93b32', '#f5dfae'],
      ['#f3d7e0', '#c15a37', '#2c7c8c', '#f4efe6', '#ecc3cf'],
    ];
    const [wall, roof, shutter, awn, trim] = palettes[variant % palettes.length];
    const W = 6.4 + (variant % 3) * .9, H = 6.8 + (variant % 2) * 2.2, D = 6.8;
    // 主墙体（底部石基 + 米白/暖黄/粉橘墙面）
    b.add(new T.BoxGeometry(W, H, D), { p: [0, H / 2, 0], c: (v) => (v.y < 1.0 ? '#cbb99c' : wall), flat: true });
    // 檐口线脚与楼层腰线
    box(b, W + .4, .22, D + .4, 0, H - .08, 0, trim);
    box(b, W + .28, .14, D + .28, 0, 3.3, 0, trim);
    // 红陶双坡屋顶（两片斜瓦屋面 + 前后山花三角 + 屋脊瓦）
    const roofH = 1.65;
    const hw = W / 2 + .55, hd = D / 2 + .55;
    const slopeLen = Math.hypot(hd, roofH);
    const ang = Math.atan2(roofH, hd);
    b.add(new T.BoxGeometry(W + 1.1, .16, slopeLen + .2), { p: [0, H + roofH / 2, -hd / 2], r: [-ang, 0, 0], c: roof, flat: true });
    b.add(new T.BoxGeometry(W + 1.1, .16, slopeLen + .2), { p: [0, H + roofH / 2, hd / 2], r: [ang, 0, 0], c: roof, flat: true });
    for (const sz of [-1, 1]) {
      const shape = new T.Shape();
      shape.moveTo(-W / 2, 0); shape.lineTo(W / 2, 0); shape.lineTo(0, roofH); shape.closePath();
      b.add(new T.ShapeGeometry(shape), { p: [0, H, sz * (D / 2 - .02)], r: [0, sz < 0 ? Math.PI : 0, 0], c: wall, two: true });
    }
    // 屋脊装饰瓦 + 烟囱
    cyl(b, .11, .11, W * .86, 0, H + roofH - .02, 0, '#a83b26', { r: [0, 0, Math.PI / 2] }, 8);
    box(b, .55, 1.1, .55, W * .28, H + roofH * .7, .8, wall);
    box(b, .68, .12, .68, W * .28, H + roofH * .7 + .6, .8, roof);

    // 立面门窗（正面 z = -D/2，两侧也开一些窗）
    const cols = Math.max(3, Math.round(W / 2.1));
    for (let floor = 0; floor < 2; floor++) {
      const wy = floor === 0 ? 1.45 : 4.65;
      for (let c = 0; c < cols; c++) {
        const wx = (c - (cols - 1) / 2) * (W / (cols + .35));
        const ww = floor === 0 && c === (cols >> 1) ? 1.15 : .95;
        const wh = floor === 0 ? 1.9 : 1.5;
        // 窗洞暖光玻璃（傍晚/夜晚 uGlow 大时自动发光）
        box(b, ww, wh, .06, wx, wy, -D / 2 - .02, '#2b3d46', { glow: 1.35, gloss: .5 });
        // 奶油窗套
        box(b, ww + .22, .12, .12, wx, wy + wh / 2 + .06, -D / 2 - .06, trim);
        box(b, ww + .26, .10, .18, wx, wy - wh / 2 - .04, -D / 2 - .08, trim);
        // 两侧蓝绿百叶窗
        for (const sx of [-1, 1]) box(b, ww * .42, wh, .05, wx + sx * (ww * .72), wy, -D / 2 - .05, shutter, { r: [0, sx * .25, 0] });
      }
      // 侧墙窗户（±X 面）
      for (const sx of [-1, 1]) {
        for (const wz of [-1.5, 1.5]) {
          box(b, .06, 1.25, .85, sx * (W / 2 + .02), wy, wz, '#2b3d46', { glow: 1.1 });
          box(b, .10, .1, 1.05, sx * (W / 2 + .05), wy + .68, wz, trim);
        }
      }
    }
    // 条纹遮阳篷（一楼窗上，交替色斜板）
    const nStripes = 10, awnW = W * .88, sw = awnW / nStripes;
    for (let i = 0; i < nStripes; i++) {
      box(b, sw + .005, .05, 1.35, -awnW / 2 + sw * (i + .5), 2.75, -D / 2 - .66, i % 2 ? '#fff7e8' : awn, { r: [.38, 0, 0] });
      // 垂边小旗
      box(b, sw + .005, .18, .04, -awnW / 2 + sw * (i + .5), 2.44, -D / 2 - 1.28, i % 2 ? '#fff7e8' : awn);
    }
    // 二楼铁艺阳台 + 花盆九重葛
    if (variant % 2 === 0) {
      box(b, W * .62, .12, 1.1, 0, 3.42, -D / 2 - .52, trim);
      box(b, W * .62, .06, .05, 0, 4.15, -D / 2 - 1.04, '#3b3a38');
      for (let i = 0; i < 9; i++) box(b, .035, .7, .035, -W * .3 + i * (W * .6 / 8), 3.8, -D / 2 - 1.04, '#3b3a38');
      for (const bx of [-W * .22, W * .22]) {
        box(b, .8, .24, .28, bx, 3.65, -D / 2 - .96, '#b95332');
        b.add(new T.SphereGeometry(.26, 8, 6), { p: [bx - .16, 3.86, -D / 2 - .96], s: [1.1, .8, 1], c: '#d93b78' });
        b.add(new T.SphereGeometry(.24, 8, 6), { p: [bx + .18, 3.85, -D / 2 - .95], s: [1.1, .85, 1], c: '#2f8a4c' });
      }
    }
    // 屋侧花圃绿丛
    for (const sx of [-1, 1]) {
      b.add(new T.SphereGeometry(.75, 10, 8), { p: [sx * (W / 2 + .3), .55, -D * .28], s: [1, .8, 1.3], c: '#3d9950' });
      b.add(new T.SphereGeometry(.62, 10, 8), { p: [sx * (W / 2 + .25), .5, D * .26], s: [1, .8, 1.2], c: '#2f7d42' });
    }
    return (houseCache[variant] = b.done());
  }

  /* ---------------- 羽状椰树（带风摆 fx.z） ---------------- */
  const palmCache = [];
  function palmGeo(variant = 0) {
    const k = variant % 4;
    if (palmCache[k]) return palmCache[k];
    const b = new Build();
    const H = 6.6 + k * .85, bend = 1.1 + (k % 2) * .5, dir = k * 1.7;
    const dx = Math.cos(dir) * bend, dz = Math.sin(dir) * bend;
    const pts = [[0, -.3, 0], [dx * .2, H * .3, dz * .2], [dx * .55, H * .66, dz * .55], [dx, H, dz]];
    b.add(sweep(pts, t => .23 * (1 - .48 * t), 16, 9), {
      c: (v) => (Math.floor(v.y * 3.5) % 2 === 0 ? '#a88b68' : '#8f7354'),
    });
    const top = [dx, H, dz];
    // 椰子 3 颗
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + k;
      b.add(new T.SphereGeometry(.13, 8, 6), { p: [top[0] + Math.cos(a) * .2, top[1] - .18, top[2] + Math.sin(a) * .2], c: '#6f5227' });
    }
    // 11 片下垂羽状叶（主叶脉 + 两侧小羽叶）
    for (let f = 0; f < 11; f++) {
      const ang = f / 11 * Math.PI * 2 + k * .7;
      const L = 3.1 + (f % 3) * .35, upA = f % 3 === 0 ? .75 : .42;
      const path = [];
      for (let s = 0; s <= 5; s++) {
        const t = s / 5, r = t * L;
        const y = top[1] + Math.sin(upA) * r - (t * t) * 1.9;
        path.push([top[0] + Math.cos(ang) * r, y, top[2] + Math.sin(ang) * r]);
      }
      // 叶片做成两侧羽片组成的菱形横截面 blade（chord 方向垂直于叶脉水平投影）
      const perp = [-Math.sin(ang), 0, Math.cos(ang)];
      b.add(blade(path, t => 1.25 * Math.sin(Math.PI * (.08 + .88 * t)) + .05, () => .05, perp, [0, 1, 0], 11, 6), {
        c: (v, n, uv) => (uv[0] < .5 ? '#3fae49' : '#2f8e3b'),
        sway: (v) => { const rr = Math.hypot(v.x - top[0], v.z - top[2]); return rr * .055; },
        two: true,
      });
    }
    // 树顶新芽
    b.add(new T.ConeGeometry(.18, .9, 7), { p: [top[0], top[1] + .38, top[2]], r: [.3, 0, .2], c: '#7ac74f' });
    return (palmCache[k] = b.done());
  }

  /* ---------------- 沙滩条纹遮阳伞 + 躺椅 ---------------- */
  function umbrellaGeo(variant = 0) {
    const b = new Build();
    const cA = variant % 2 ? '#f0932b' : '#e14b3b', cB = '#fff8ea';
    const R = 1.55, apex = 2.35;
    cyl(b, .035, .045, 2.3, 0, 1.15, 0, '#e8dcc4', {}, 8);
    // 10 瓣扇形色伞面（逐面回调按方位角交替配色，带球冠弧度）
    b.add(new T.ConeGeometry(R, .55, 20, 1, true), {
      p: [0, apex - .275, 0],
      face: true,
      warp: (v) => { const r = Math.hypot(v.x, v.z); v.y += Math.pow(1 - r / R, 2) * .22; },
      c: (v, n, uv) => {
        const a = Math.atan2(v.z, v.x) + Math.PI, seg = Math.floor(a / (Math.PI * 2) * 10 + .5);
        return seg % 2 ? cB : cA;
      },
      two: true,
    });
    b.add(new T.SphereGeometry(.07, 8, 6), { p: [0, apex + .14, 0], c: '#d9a441' });
    // 两张沙滩躺椅 + 条纹巾
    for (const [lx, lz, rot] of [[1.25, .35, .3], [-1.1, .65, -.4]]) {
      box(b, .68, .09, 1.7, lx, .32, lz, cA, { r: [.12, rot, 0] });
      box(b, .68, .62, .09, lx - Math.sin(rot) * .78, .52, lz - Math.cos(rot) * .78, cB, { r: [-.55, rot, 0] });
      box(b, .6, .11, .42, lx, .37, lz, cB, { r: [.12, rot, 0] });
      for (const sx of [-1, 1]) cyl(b, .025, .025, .32, lx + sx * .28, .16, lz + .55, '#d8c8a8', {}, 6);
    }
    return b.done();
  }

  /* ---------------- 帆船与渔船（放海上远处漂浮） ---------------- */
  function boatGeo(variant = 0) {
    const b = new Build();
    const hull = variant % 2 ? '#2a6f97' : '#c8422e';
    const hullB = new Build();
    hullB.add(sweep([[0, .5, 2.6], [0, .25, 1.2], [0, .2, 0], [0, .25, -1.8]], t => .95 * (1 - Math.pow(Math.abs(t - .45) / .55, 2) * .8) + .05, 14, 10), {
      warp: (v) => { v.y = (v.y - .2) * .85 + (v.x * v.x) * .25; v.x *= .55; },
      c: (v) => (v.y > .48 ? '#f7efe0' : hull),
    });
    b.add(hullB.done(), { p: [0, 0, 0] });
    cyl(b, .055, .07, 7.5, 0, 4.1, .1, '#8c6239', {}, 8);
    cyl(b, .035, .035, 3.8, 0, 1.4, -1.2, '#8c6239', { r: [Math.PI / 2 - .1, 0, 0] }, 6);
    // 主帆与前帆（饱满三角帆，风鼓曲面）
    b.add(blade([[0, 7.5, .08], [0, 4.2, .42], [0, 1.55, 1.55]], t => .01 + t * 2.7, () => .04, [0, 0, 1], [1, 0, 0], 10, 4), {
      warp: (v) => { v.x += Math.sin((7.5 - v.y) / 6 * Math.PI) * .38; },
      c: '#fffaf0', two: true,
    });
    b.add(blade([[0, 6.8, -.05], [0, 4.0, -1.6], [0, 1.4, -3.1]], t => .01 + t * 1.9, () => .04, [0, 0, 1], [-1, 0, 0], 8, 4), {
      warp: (v) => { v.x -= Math.sin((6.8 - v.y) / 5.5 * Math.PI) * .28; },
      c: '#ffe9b8', two: true,
    });
    return b.done();
  }

  /* ---------------- 红白灯塔 ---------------- */
  function lighthouseGeo() {
    const b = new Build();
    for (let i = 0; i < 6; i++) {
      const t0 = i / 6, rB = 2.6 * (1 - t0 * .36), rT = 2.6 * (1 - (i + 1) / 6 * .36);
      cyl(b, rT, rB, 2.4, 0, i * 2.4 + 1.2, 0, i % 2 ? '#d93b2b' : '#fbf5ea', { gloss: .15 }, 24);
    }
    cyl(b, 2.05, 2.05, .35, 0, 14.55, 0, '#2d4b5c', {}, 24);
    cyl(b, 1.35, 1.35, 2.2, 0, 15.8, 0, '#fff2b8', { glow: 2.4, gloss: .8 }, 16);
    b.add(new T.ConeGeometry(1.85, 1.7, 20), { p: [0, 17.6, 0], c: '#c93022' });
    // 门与小窗
    box(b, 1.0, 1.9, .3, 0, 1.0, -2.48, '#274257');
    for (let i = 1; i < 5; i++) box(b, .5, .8, .3, 0, i * 2.8, -(2.6 * (1 - i * 2.8 / 14.4 * .36) - .04), '#274257');
    return b.done();
  }

  /* ---------------- 头顶灯串 + 三角彩旗（横跨道路 s 截面，局部 x 为横向，y 向上） ---------------- */
  function lanternSpanGeo(kind = 0) {
    const b = new Build();
    const half = 4.75, topY = 5.9, sag = 1.0, N = 16;
    const yAt = t => topY - Math.sin(t * Math.PI) * sag;
    // 两根钢索（一高一低）
    for (const [dy, col] of [[0, '#3c3832'], [-.62, '#4a433a']]) {
      const pts = [];
      for (let i = 0; i <= 10; i++) { const t = i / 10; pts.push([(t * 2 - 1) * half, yAt(t) + dy, 0]); }
      b.add(sweep(pts, .016, 20, 5), { c: col });
    }
    // 灯笼串（暖橘与朱红灯笼交替，柔和自发光）
    const lanternCols = ['#ff9d2e', '#ef4a2f', '#ffd45e', '#ff7b36'];
    for (let i = 1; i < N; i++) {
      const t = i / N, x = (t * 2 - 1) * half, y = yAt(t);
      cyl(b, .025, .025, .26, x, y - .12, 0, '#3b332b', {}, 5);
      b.add(new T.SphereGeometry(.17, 10, 8), { p: [x, y - .36, 0], s: [1, 1.15, 1], c: lanternCols[(i + kind) % lanternCols.length], glow: 2.4 });
      cyl(b, .07, .07, .04, x, y - .17, 0, '#33291f', {}, 6);
      cyl(b, .06, .06, .04, x, y - .56, 0, '#33291f', {}, 6);
    }
    // 彩旗绳三角旗
    const flagCols = ['#f24838', '#2aa79b', '#ffc93c', '#3a8ee6', '#ff7f3b'];
    for (let i = 0; i < 22; i++) {
      const t0 = (i + .5) / 22, x = (t0 * 2 - 1) * half, y = yAt(t0) - .62;
      const w = half * 2 / 22 * .42;
      const sh = new T.Shape();
      sh.moveTo(-w, 0); sh.lineTo(w, 0); sh.lineTo(0, -.46); sh.closePath();
      b.add(new T.ShapeGeometry(sh), { p: [x, y, 0], c: flagCols[(i + kind) % flagCols.length], two: true });
    }
    return b.done();
  }

  /* ---------------- 路灯（单柱，挂暖光灯笼与花盆） ---------------- */
  function streetLampGeo() {
    const b = new Build();
    cyl(b, .12, .16, .45, 0, .22, 0, '#274c59', {}, 10);
    cyl(b, .065, .10, 4.6, 0, 2.5, 0, '#2f6472', {}, 10);
    b.add(sweep([[0, 4.7, 0], [0, 5.15, 0], [-.35, 5.3, 0], [-.65, 5.1, 0]], .045, 12, 6), { c: '#2f6472' });
    // 挂灯（朝路心悬挑为局部 -X）
    cyl(b, .2, .11, .34, -.65, 4.85, 0, '#ffe08a', { glow: 3.0 }, 10);
    b.add(new T.ConeGeometry(.24, .2, 10), { p: [-.65, 5.1, 0], c: '#1f4c59' });
    // 吊花篮
    cyl(b, .18, .12, .2, 0, 3.6, 0, '#b9683d', {}, 8);
    b.add(new T.SphereGeometry(.23, 8, 6), { p: [0, 3.78, 0], s: [1, .75, 1], c: '#3a9a4e' });
    b.add(new T.SphereGeometry(.12, 8, 6), { p: [.1, 3.86, .06], c: '#e84b7c' });
    return b.done();
  }

  /* ---------------- 路口/景点节庆拱门（立柱在路外 ±4.65，顶梁 y≈6.4） ---------------- */
  function archGeo() {
    const b = new Build();
    for (const sx of [-1, 1]) {
      box(b, .9, .5, .9, sx * 4.65, .25, 0, '#dfd2b8');
      cyl(b, .32, .38, 5.6, sx * 4.65, 3.2, 0, '#fbf3e2', {}, 14);
      cyl(b, .42, .42, .2, sx * 4.65, 5.95, 0, '#2c8691', {}, 14);
    }
    // 圆拱横梁
    const arcPts = [];
    for (let i = 0; i <= 20; i++) {
      const a = Math.PI * (i / 20);
      arcPts.push([-Math.cos(a) * 4.65, 5.95 + Math.sin(a) * 1.55, 0]);
    }
    b.add(sweep(arcPts, .22, 32, 10), { c: '#2c8691' });
    // 悬挂小旗与灯笼
    for (let i = -5; i <= 5; i++) {
      const x = i * .82, y = 5.95 + Math.sqrt(Math.max(0, 1 - (x / 4.65) * (x / 4.65))) * 1.55 - .22;
      b.add(new T.SphereGeometry(.18, 10, 8), { p: [x, y - .18, 0], s: [1, 1.2, 1], c: i % 2 ? '#ff7a2f' : '#ffd35c', glow: 2.2 });
    }
    // 顶部节庆招牌：深蓝牌身 + 珊瑚橙框（文字与海浪纹由 world 贴图面片绘制）
    box(b, 3.7, .95, .2, 0, 8.25, 0, '#10384a');
    box(b, 3.95, .12, .26, 0, 8.72, 0, '#e34732');
    box(b, 3.95, .12, .26, 0, 7.78, 0, '#e34732');
    box(b, .12, .95, .25, -1.88, 8.25, 0, '#e34732');
    box(b, .12, .95, .25, 1.88, 8.25, 0, '#e34732');
    for (const px of [-1.3, 1.3]) {
      b.add(new T.SphereGeometry(.16, 10, 8), { p: [px, 7.5, 0], s: [1.6, .85, .6], c: '#ffd35c', glow: 1.5 });
    }
    return b.done();
  }

  /* ---------------- 障碍物几何（局部 +Z 面向来车玩家） ---------------- */
  function obstacleGeo(type) {
    const b = new Build();
    if (type === 'jump') {
      // 叠高的木鱼箱 + 木桶 + 红白警示条纹带，高度约 1.0m
      const wood = '#b97b3f', woodD = '#8c592c';
      box(b, 1.55, .48, .85, 0, .24, 0, wood);
      box(b, 1.6, .06, .9, 0, .50, 0, woodD);
      box(b, .72, .42, .8, -.35, .73, .02, '#cf9150');
      cyl(b, .28, .25, .62, .45, .8, 0, '#a86b35', {}, 12);
      cyl(b, .285, .285, .05, .45, 1.02, 0, '#5a5f66', {}, 12);
      // 箱面斜贴蓝白条纹与鱼头图案色块
      for (let i = -2; i <= 2; i++) box(b, .14, .42, .03, i * .3, .25, .44, i % 2 ? '#fff4dc' : '#e34832', { r: [0, 0, .4] });
      // 露出银鱼尾
      b.add(new T.ConeGeometry(.11, .3, 5), { p: [-.35, 1.08, .12], r: [-.4, 0, .5], c: '#7ec4d8', gloss: .6 });
      b.add(new T.SphereGeometry(.1, 8, 6), { p: [-.35, .96, .05], c: '#6fb6cc' });
    } else if (type === 'slide') {
      // 渔网横幅龙门：两根竹竿在车道外侧 x=±1.08，横杆 y=1.62，网帘下沿 1.36（可低伏滑过）
      const bam = '#caa15c';
      for (const sx of [-1, 1]) {
        cyl(b, .045, .055, 1.85, sx * 1.12, .92, 0, bam, {}, 8);
        cyl(b, .12, .14, .18, sx * 1.12, .09, 0, '#7d6b55', {}, 8);
      }
      cyl(b, .045, .045, 2.36, 0, 1.80, 0, bam, { r: [0, 0, Math.PI / 2] }, 8);
      // 网帘（半透明感细网纹用交叉细条表现）下沿 y=1.38
      for (let i = -6; i <= 6; i++) box(b, .022, .42, .02, i * .17, 1.59, 0, '#e8d9b5');
      for (let j = 0; j < 4; j++) box(b, 2.1, .022, .02, 0, 1.42 + j * .11, 0, '#efe2c0');
      // 彩色浮球一排
      for (let i = -4; i <= 4; i++) b.add(new T.SphereGeometry(.085, 8, 6), { p: [i * .23, 1.77, .05], c: i % 2 ? '#f24832' : '#ffb72b', glow: .25 });
      // 前方小三角彩旗标明横杆位置
      box(b, 2.12, .07, .06, 0, 1.36, .03, '#f24832');
    } else if (type === 'block') {
      // 冰淇淋三轮车（高大不可跳过，必须换道），前方朝 +Z
      const coral = '#e04334', cream = '#fff4dc';
      box(b, 1.72, 1.05, 1.85, 0, .78, 0, coral, { gloss: .25 });
      box(b, 1.78, .12, 1.92, 0, 1.34, 0, cream);
      // 四个车轮
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
        cyl(b, .26, .26, .1, sx * .86, .26, sz * .62, '#262b31', { r: [0, 0, Math.PI / 2] }, 14);
        cyl(b, .12, .12, .12, sx * .87, .26, sz * .62, '#f4d35e', { r: [0, 0, Math.PI / 2] }, 10);
      }
      // 遮阳棚支架与条纹顶棚（高 2.45）
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) cyl(b, .025, .025, 1.1, sx * .78, 1.9, sz * .8, '#e9dcc5', {}, 6);
      for (let i = 0; i < 8; i++) box(b, 2.0 / 8 + .01, .08, 2.2, -1.0 + (i + .5) * .25, 2.48, 0, i % 2 ? cream : '#2a9d8f', { r: [0, 0, 0] });
      // 正面 (+Z) 冰淇淋甜筒招牌 + 大字色带
      for (const [cx, col] of [[-.48, '#ff9bb3'], [0, '#fff3c4'], [.48, '#8be0d4']]) {
        cyl(b, .17, .11, .28, cx, 1.66, .96, '#d99b4e', {}, 10);
        b.add(new T.SphereGeometry(.19, 12, 10), { p: [cx, 1.86, .96], c: col });
      }
      // 侧面冷气箱高光条纹
      box(b, 1.76, .2, 1.2, 0, .82, 0, '#ffd166');
      // 危险斜纹前杠
      for (let i = -3; i <= 3; i++) box(b, .2, .18, .04, i * .24, .35, .94, i % 2 ? '#ffd23f' : '#2b2b2b', { r: [0, 0, -.3] });
    } else if (type === 'gap') {
      // 潮水坑：蓝绿水面圆盘 + 白色浪花圈（贴地 y≈0.03，水洼宽 2.3m、长 3.1m）
      const wg = new T.CircleGeometry(1, 24);
      wg.rotateX(-Math.PI / 2);
      b.add(wg, { p: [0, .035, 0], s: [1.16, 1, 1.62], c: '#159fc0', gloss: .85, glow: .35 });
      const ring = new T.RingGeometry(.88, 1.08, 24);
      ring.rotateX(-Math.PI / 2);
      b.add(ring, { p: [0, .04, 0], s: [1.2, 1, 1.66], c: '#eafffb', glow: .3, two: true });
      b.add(wg, { p: [0, .05, 0], s: [.65, 1, .95], c: '#5ee6e8', gloss: .9 });
    } else if (type === 'crab') {
      // 大招潮蟹：红壳、白肚皮、大螯、眼柄
      b.add(new T.SphereGeometry(.42, 16, 12), { p: [0, .42, 0], s: [1.25, .68, .95], c: '#e33b2b', gloss: .35 });
      b.add(new T.SphereGeometry(.38, 12, 8), { p: [0, .31, 0], s: [1.2, .45, .9], c: '#ffe7d1' });
      // 大右螯（夸张比例）
      b.add(sweep([[.42, .4, -.1], [.7, .52, -.32], [.78, .62, -.5]], .11, 10, 8), { c: '#d92e20' });
      b.add(new T.SphereGeometry(.23, 12, 10), { p: [.8, .68, -.56], s: [1, .95, 1.45], c: '#f04835', gloss: .4 });
      b.add(sweep([[-.42, .4, -.1], [-.62, .48, -.26]], .07, 6, 6), { c: '#d92e20' });
      // 6 条腿（侧面伸展）
      for (const sx of [-1, 1]) for (let l = 0; l < 3; l++) {
        const z = .12 - l * .22;
        b.add(sweep([[sx * .4, .38, z], [sx * .62, .42, z + .04], [sx * .78, .02, z + .1]], .035, 6, 5), { c: '#c92d20' });
      }
      // 眼柄黑瞳
      for (const sx of [-1, 1]) {
        cyl(b, .025, .025, .18, sx * .15, .76, -.24, '#f7d7b5', {}, 6);
        b.add(new T.SphereGeometry(.05, 8, 6), { p: [sx * .15, .86, -.24], c: '#15191e', gloss: .6 });
      }
    } else if (type === 'ramp') {
      // 冲浪跳台：宽 1.95m，z=+2.3(y≈0) 上坡到 z=-2.3(y=1.35)，贴冲浪条纹与箭头
      const surf = new T.PlaneGeometry(1.95, 4.65);
      surf.rotateX(-Math.PI / 2);
      const pos = surf.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const z = pos.getZ(i); // z 从 +2.325(近端) 到 -2.325(远端)
        const u = (2.325 - z) / 4.65;
        pos.setY(i, u * 1.32 + .03);
      }
      surf.computeVertexNormals();
      b.add(surf, {
        c: (v) => { void v; return '#e8b878'; }, two: true,
      });
      // 直接用色带盒子沿坡面贴饰
      for (const bx of [-.55, 0, .55]) {
        const len = 4.65, slope = Math.hypot(len, 1.32);
        b.add(new T.BoxGeometry(.2, .03, slope), { p: [bx, .72, 0], r: [Math.atan2(1.32, len), 0, 0], c: bx === 0 ? '#e34332' : '#1fa6b8' });
      }
      // 三个白色上箭头贴花（指向 -Z 上坡方向）
      for (let k = 0; k < 3; k++) {
        const z = 1.2 - k * 1.25, y = ((2.325 - z) / 4.65) * 1.32 + .065;
        box(b, .65, .02, .14, 0, y, z, '#fffaf0', { r: [0, 0, 0] });
        box(b, .42, .02, .14, 0, y + .03, z - .18, '#fffaf0');
      }
      // 底部两侧护板（支撑楔体）与发光边缘条
      for (const sx of [-1, 1]) {
        const a = [sx * .98, 0, 2.3], c = [sx * .98, 0, -2.3], d = [sx * .98, 1.32, -2.3];
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute([...a, ...c, ...d], 3));
        g.computeVertexNormals();
        b.add(g, { c: '#b97e42', two: true });
        b.add(sweep([[sx * .98, .05, 2.3], [sx * .98, 1.38, -2.3]], .04, 8, 6), { c: '#ffe066', glow: 1.5 });
      }
      // 末端橙色横杠
      box(b, 2.0, .14, .18, 0, 1.32, -2.28, '#ff6b2c', { glow: .6 });
    } else if (type === 'wind') {
      // 顺风加速带：地面青绿流光环 + 三道向上飞扬的金青羽箭环
      for (let r = 0; r < 3; r++) {
        const tor = new T.TorusGeometry(1.35 - r * .12, .045, 8, 32);
        b.add(tor, { p: [0, 1.45, -r * 1.35], r: [0, 0, 0], c: r % 2 ? '#ffd45e' : '#45f0df', glow: 2.2 });
      }
      const fl = new T.CircleGeometry(1.5, 24); fl.rotateX(-Math.PI / 2);
      b.add(fl, { p: [0, .03, 0], s: [1, 1, 2.2], c: '#3fe0d0', glow: .8, two: true });
    }
    return b.done();
  }

  /* ---------------- 收集物几何 ---------------- */
  function fishGeo() {
    const b = new Build();
    // 跃起的银色小鱼，身长沿 Z（头朝 -Z），S 形弯曲，金光鱼鳍
    b.add(sweep([[0, .1, .26], [0, .02, .06], [0, .03, -.18], [0, .05, -.30]], t => .035 + Math.sin(t * Math.PI) * .105, 12, 10), {
      warp: v => { v.x *= .72; },
      c: (v) => (v.y > .05 ? '#3fb8cf' : '#e8f6fa'), gloss: .85, glow: .55,
    });
    // 分叉鱼尾
    for (const s of [-1, 1]) b.add(new T.ConeGeometry(.06, .22, 4), { p: [0, s * .065 + .12, .36], r: [-1.3, 0, s * .65], c: '#ffc93c', gloss: .5, glow: .6 });
    // 背鳍与胸鳍
    b.add(new T.ConeGeometry(.05, .16, 4), { p: [0, .13, .02], r: [-.3, 0, 0], c: '#ffd34d', glow: .5 });
    for (const sx of [-1, 1]) {
      b.add(new T.SphereGeometry(.022, 6, 6), { p: [sx * .068, .065, -.21], c: '#132832' });
    }
    return b.done();
  }

  function conchGeo() {
    const b = new Build();
    // 海螺：螺旋放样小贝壳 + 珍珠光晕
    b.add(sweep([[0, 0, 0], [.06, .05, 0], [.04, .13, .03], [-.02, .20, .04]], t => .025 + Math.sin(t * Math.PI * .8) * .13, 18, 12), {
      c: (v) => (v.y > .12 ? '#ffd7b5' : '#ff9e7a'), gloss: .6, glow: .85,
    });
    b.add(new T.SphereGeometry(.07, 10, 8), { p: [0, .02, .08], c: '#fff8f0', glow: 1.2 });
    return b.done();
  }

  /* 四字金牌：金色外环用 Build 合并，牌面字用 CanvasTexture 单独材质贴在圆面上 */
  function medalRingGeo() {
    const b = new Build();
    b.add(new T.TorusGeometry(.62, .085, 12, 32), { c: '#ffcb3d', gloss: .75, glow: .9 });
    b.add(new T.TorusGeometry(.50, .025, 8, 32), { p: [0, 0, .06], c: '#fff1a8', glow: 1.4 });
    // 顶部小星芒挂饰
    for (let i = 0; i < 8; i++) {
      const a = i / 8 * Math.PI * 2;
      b.add(new T.ConeGeometry(.06, .22, 5), { p: [Math.cos(a) * .82, Math.sin(a) * .82, 0], r: [0, 0, a - Math.PI / 2], c: '#ffe066', glow: 1.6 });
    }
    return b.done();
  }

  function glyphFaceTexture(ch) {
    return G.paint.canvas(256, 256, (g, w, h) => {
      const grd = g.createRadialGradient(128, 118, 10, 128, 128, 128);
      grd.addColorStop(0, '#fff6dc'); grd.addColorStop(.72, '#ffd34d'); grd.addColorStop(1, '#e5981f');
      g.fillStyle = grd; g.beginPath(); g.arc(128, 128, 128, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#b73519'; g.lineWidth = 7; g.beginPath(); g.arc(128, 128, 108, 0, Math.PI * 2); g.stroke();
      g.fillStyle = '#b73519';
      g.font = '700 142px "Noto Serif SC", "Songti SC", serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(ch, 128, 138);
      g.fillStyle = 'rgba(183,53,25,.85)';
      for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.beginPath(); g.arc(128 + Math.cos(a) * 117, 128 + Math.sin(a) * 117, 3, 0, Math.PI * 2); g.fill(); }
    }, { clamp: true });
  }

  function buoyMarkerGeo() {
    const b = new Build();
    b.add(new T.OctahedronGeometry(.2, 0), { p: [0, 0, 0], r: [0, 0, 0], s: [1, 1.5, 1], c: '#ff4933', glow: 1.8 });
    return b.done();
  }

  /* ---------------- 海边条纹顶棚冰淇淋/冰饮小推车（贴近赛道外侧作借殼式街景框景） ---------------- */
  function cartGeo(variant = 0) {
    const b = new Build();
    const bodyC = variant ? '#2b8fa3' : '#fff5e2', trimC = variant ? '#ffd35c' : '#e84b38';
    // 车身与台面
    b.add(new T.BoxGeometry(1.5, .95, .95), { p: [0, .88, 0], c: bodyC });
    b.add(new T.BoxGeometry(1.62, .09, 1.08), { p: [0, 1.38, 0], c: trimC });
    b.add(new T.BoxGeometry(1.52, .14, .97), { p: [0, .45, 0], c: trimC });
    // 大车轮（两侧木色轮圈+轮毂）
    for (const z of [-.54, .54]) {
      b.add(new T.CylinderGeometry(.38, .38, .08, 16), { p: [-.42, .38, z], r: [Math.PI / 2, 0, 0], c: '#3b2f26' });
      b.add(new T.CylinderGeometry(.13, .13, .1, 10), { p: [-.42, .38, z * 1.03], r: [Math.PI / 2, 0, 0], c: '#ffd35c' });
      b.add(new T.CylinderGeometry(.28, .28, .085, 14), { p: [-.42, .38, z], r: [Math.PI / 2, 0, 0], c: '#c9955b' });
    }
    // 遮阳顶棚四根细杆 + 红白条纹布棚（阶梯拼接成弧拱感）
    for (const x of [-.7, .7]) for (const z of [-.44, .44]) {
      cyl(b, .025, .03, 1.25, x, 2.0, z, '#5c4632', {}, 6);
    }
    const nStrip = 8;
    for (let i = 0; i < nStrip; i++) {
      const x = -.8 + (i + .5) * (1.6 / nStrip);
      const c = i % 2 ? '#fff7e8' : (variant ? '#2aa79b' : '#e84835');
      b.add(new T.BoxGeometry(1.6 / nStrip + .01, .08, 1.3), { p: [x, 2.66, 0], c });
      b.add(new T.BoxGeometry(1.6 / nStrip + .01, .2, .05), { p: [x, 2.55, .66], c });
      b.add(new T.BoxGeometry(1.6 / nStrip + .01, .2, .05), { p: [x, 2.55, -.66], c });
    }
    b.add(new T.BoxGeometry(1.66, .06, .6), { p: [0, 2.72, 0], c: '#fff7e8' });
    // 顶部大招牌（立体冰淇淋蛋筒 / 冲浪板）
    if (!variant) {
      b.add(new T.ConeGeometry(.2, .46, 10), { p: [0, 3.02, 0], r: [Math.PI, 0, 0], c: '#d9a05b' });
      b.add(new T.SphereGeometry(.24, 12, 10), { p: [0, 3.3, 0], c: '#ff8fb1' });
      b.add(new T.SphereGeometry(.19, 12, 10), { p: [0, 3.56, 0], c: '#fff3d6' });
    } else {
      b.add(new T.SphereGeometry(.5, 12, 10), { p: [0, 3.2, 0], s: [.42, 1.25, .12], c: '#ffd35c' });
      b.add(new T.BoxGeometry(.08, 1.0, .14), { p: [0, 3.2, 0], c: '#e84835' });
    }
    // 台面上小冰饮杯
    for (let i = -1; i <= 1; i++) {
      cyl(b, .075, .055, .2, i * .32, 1.52, .18, ['#ff9d2e', '#7be0c8', '#ff7b9c'][i + 1], {}, 8);
    }
    return b.done();
  }

  /* ---------------- 海侧竹竿挂暖灯笼（低位密集暖光点，借殼夕陽散步框景） ---------------- */
  function lanternPostGeo(variant = 0) {
    const b = new Build();
    cyl(b, .045, .07, 3.9, 0, 1.95, 0, '#8a653d', {}, 7);
    b.add(sweep([[0, 3.8, 0], [0, 3.95, 0], [.45, 3.92, 0], [.78, 3.72, 0]], .03, 10, 5), { c: '#7a5734' });
    const col = variant ? '#ffd45e' : '#ffb347';
    cyl(b, .02, .02, .22, .72, 3.6, 0, '#3b2f26', {}, 5);
    b.add(new T.SphereGeometry(.24, 12, 10), { p: [.72, 3.3, 0], s: [1, 1.12, 1], c: col, glow: 3.4 });
    cyl(b, .09, .09, .05, .72, 3.55, 0, '#33291f', {}, 8);
    cyl(b, .08, .08, .05, .72, 3.04, 0, '#33291f', {}, 8);
    return b.done();
  }

  function archSignTexture() {
    return G.paint.canvas(1024, 230, (g, w, h) => {
      g.fillStyle = '#10384a'; g.fillRect(0, 0, w, h);
      // 两侧海浪卷纹徽饰
      for (const side of [0, 1]) {
        const cx = side ? w - 120 : 120;
        for (const [r, col, lw] of [[68, '#2ec4b6', 11], [50, '#ffd35c', 9], [32, '#ff7a3d', 8]]) {
          g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round';
          g.beginPath(); g.arc(cx, 124, r, Math.PI * 1.08, Math.PI * 1.95); g.stroke();
        }
      }
      // 奶油金四字 + 珊瑚硬投影
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '700 112px "Noto Serif SC", "Songti SC", "Microsoft YaHei", serif';
      g.fillStyle = '#e34732';
      g.fillText('乘 風 逐 浪', w / 2 + 5, h / 2 + 9);
      g.fillStyle = '#ffefb8';
      g.fillText('乘 風 逐 浪', w / 2, h / 2 + 3);
    }, { clamp: true });
  }

  G.Models = {
    tr, mergeParts, houseGeo, palmGeo, umbrellaGeo, boatGeo, lighthouseGeo,
    lanternSpanGeo, streetLampGeo, archGeo, obstacleGeo, fishGeo, conchGeo,
    medalRingGeo, glyphFaceTexture, buoyMarkerGeo, cartGeo, lanternPostGeo, archSignTexture,
  };
})();
