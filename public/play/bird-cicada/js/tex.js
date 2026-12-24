'use strict';
/* tex.js — 纯代码 Canvas 手绘路面、转角广场贴图与蝉翼叶脉纹理（8×7.2 米一张路面贴图） */
(() => {
  const { T, TAU, canvas } = G.paint;

  function drawMotif(g, kind, cx, cy, rr, px, py, ink, R, tIndex) {
    g.save(); g.translate(cx, cy); g.scale(1, py / px); g.lineCap = 'round'; g.lineJoin = 'round';
    g.strokeStyle = ink(.58); g.fillStyle = ink(.28); g.lineWidth = px * .044;
    if (kind === 'bamboo') {
      if (tIndex % 3 === 0) {
        // 一枝竹叶：三节竹枝 + 五片尖竹叶
        g.beginPath(); g.moveTo(-rr * .55, rr * .42); g.quadraticCurveTo(-rr * .1, -rr * .05, rr * .48, -rr * .45); g.stroke();
        const leaves = [[-.28, .12, -.7], [-.05, -.06, -.25], [.12, -.2, .35], [-.18, .02, -2.4], [.22, -.28, .85]];
        for (const [lx, ly, a] of leaves) {
          g.save(); g.translate(lx * rr, ly * rr); g.rotate(a);
          g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(rr * .20, -rr * .13, rr * .44, 0); g.quadraticCurveTo(rr * .20, rr * .13, 0, 0); g.fill(); g.stroke();
          g.restore();
        }
      } else if (tIndex % 3 === 1) {
        // 风纹三缕
        for (let k = -1; k <= 1; k++) {
          g.beginPath(); g.moveTo(-rr * .72, k * rr * .38);
          g.bezierCurveTo(-rr * .2, k * rr * .38 - rr * .28, rr * .18, k * rr * .38 + rr * .28, rr * .62 - Math.abs(k) * rr * .12, k * rr * .38 - rr * .06);
          g.stroke();
        }
        g.beginPath(); g.arc(rr * .25, -rr * .38, rr * .13, .3, Math.PI * 1.6); g.stroke();
      } else {
        // 小蝉纹章
        g.beginPath(); g.ellipse(0, rr * .06, rr * .20, rr * .34, 0, 0, TAU); g.fill(); g.stroke();
        g.beginPath(); g.arc(0, -rr * .30, rr * .16, 0, TAU); g.fill(); g.stroke();
        for (const s of [-1, 1]) { g.beginPath(); g.moveTo(s * rr * .14, -rr * .1); g.quadraticCurveTo(s * rr * .62, -rr * .22, s * rr * .68, rr * .42); g.quadraticCurveTo(s * rr * .32, rr * .38, s * rr * .14, rr * .25); g.stroke(); }
        for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(-rr * .18, k * rr * .15); g.lineTo(rr * .18, k * rr * .15); g.stroke(); }
      }
    } else if (kind === 'lotus') {
      if (tIndex % 3 === 0) {
        // 重瓣莲花
        for (let k = 0; k < 8; k++) {
          g.save(); g.rotate(k / 8 * TAU); g.beginPath(); g.moveTo(0, -rr * .14);
          g.quadraticCurveTo(rr * .28, -rr * .42, 0, -rr * .84); g.quadraticCurveTo(-rr * .28, -rr * .42, 0, -rr * .14);
          g.fill(); g.stroke(); g.restore();
        }
        g.beginPath(); g.arc(0, 0, rr * .17, 0, TAU); g.fillStyle = 'rgba(232,160,52,.55)'; g.fill(); g.stroke();
      } else if (tIndex % 3 === 1) {
        // 水波同心圆 + 浮叶
        for (const r of [.36, .62, .88]) { g.beginPath(); g.arc(0, 0, rr * r, 0, TAU); g.stroke(); }
        g.fillStyle = ink(.25); g.beginPath(); g.ellipse(0, 0, rr * .30, rr * .26, .4, .2, TAU - .3); g.lineTo(0, 0); g.fill();
      } else {
        // 弦月与星点
        g.fillStyle = ink(.30); g.beginPath(); g.arc(-rr * .05, 0, rr * .58, 0, TAU); g.fill();
        g.fillStyle = '#eef4ff'; g.beginPath(); g.arc(rr * .18, -rr * .14, rr * .50, 0, TAU); g.fill();
        g.fillStyle = ink(.5); for (const [x, y, r] of [[.48, -.45, .08], [.58, .12, .06], [.22, -.58, .05]]) { g.beginPath(); g.arc(x * rr, y * rr, r * rr, 0, TAU); g.fill(); }
      }
    } else if (kind === 'wheat') {
      if (tIndex % 3 !== 2) {
        // 麦穗
        g.beginPath(); g.moveTo(-rr * .32, rr * .82); g.quadraticCurveTo(0, 0, rr * .18, -rr * .78); g.stroke();
        for (let i = 0; i < 5; i++) for (const s of [-1, 1]) {
          g.save(); g.translate((-rr * .24 + i * rr * .09), rr * .5 - i * rr * .24); g.rotate(s * -.55 + .2);
          g.beginPath(); g.ellipse(s * rr * .13, -rr * .08, rr * .10, rr * .21, s * -.4, 0, TAU); g.fill(); g.stroke();
          g.beginPath(); g.moveTo(s * rr * .16, -rr * .22); g.lineTo(s * rr * .30, -rr * .52); g.stroke();
          g.restore();
        }
      } else {
        // 四叶风车
        for (let k = 0; k < 4; k++) {
          g.save(); g.rotate(k * Math.PI / 2 + .4); g.beginPath(); g.moveTo(0, 0); g.lineTo(rr * .78, -rr * .16); g.lineTo(rr * .68, rr * .24); g.closePath(); g.fill(); g.stroke(); g.restore();
        }
        g.beginPath(); g.arc(0, 0, rr * .14, 0, TAU); g.fillStyle = ink(.6); g.fill();
      }
    } else if (kind === 'rune') {
      if (tIndex % 3 === 0) {
        // 星轨符文阵
        for (const [r, w] of [[.82, .04], [.64, .025], [.34, .035]]) { g.lineWidth = px * w * 10; g.beginPath(); g.arc(0, 0, rr * r, 0, TAU); g.stroke(); }
        g.lineWidth = px * .035;
        for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * rr * .66, Math.sin(a) * rr * .66); g.lineTo(Math.cos(a) * rr * .80, Math.sin(a) * rr * .80); g.stroke(); }
        g.beginPath(); for (let k = 0; k <= 5; k++) { const a = k / 5 * TAU * 2 + .3; g.lineTo(Math.cos(a) * rr * .34, Math.sin(a) * rr * .34); } g.stroke();
      } else if (tIndex % 3 === 1) {
        // 萤火星座连线
        const pts = [[-.58, .35], [-.2, -.25], [.22, -.5], [.55, .08], [.12, .52]];
        g.beginPath(); pts.forEach(([x, y], i) => i ? g.lineTo(x * rr, y * rr) : g.moveTo(x * rr, y * rr)); g.stroke();
        for (const [x, y] of pts) { g.beginPath(); g.arc(x * rr, y * rr, rr * .11, 0, TAU); g.fillStyle = ink(.85); g.fill(); }
      } else {
        // 旋涡孢子纹
        g.beginPath();
        for (let i = 0; i <= 48; i++) { const a = i / 48 * TAU * 2.1, r = rr * (.08 + i / 48 * .74); g.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
        g.stroke();
      }
    } else {
      if (tIndex % 3 === 0) {
        // 祥云卷
        for (const [ox, oy, r0] of [[-.32, .08, .30], [.18, -.06, .36], [.48, .16, .22]]) {
          g.beginPath();
          for (let i = 0; i <= 28; i++) { const a = i / 28 * Math.PI * 3.1, r = r0 * (1 - i / 34); g.lineTo((ox * rr + Math.cos(a) * r * rr), (oy * rr + Math.sin(a) * r * rr)); }
          g.stroke();
        }
        g.beginPath(); g.moveTo(-rr * .68, rr * .42); g.quadraticCurveTo(0, rr * .62, rr * .72, rr * .34); g.stroke();
      } else if (tIndex % 3 === 1) {
        // 金乌日轮
        g.beginPath(); g.arc(0, 0, rr * .42, 0, TAU); g.fillStyle = 'rgba(232,164,48,.42)'; g.fill(); g.stroke();
        for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; g.beginPath(); g.moveTo(Math.cos(a) * rr * .54, Math.sin(a) * rr * .54); g.lineTo(Math.cos(a) * rr * .78, Math.sin(a) * rr * .78); g.stroke(); }
      } else {
        // 飞羽纹
        for (let k = 0; k < 3; k++) {
          g.save(); g.translate((k - 1) * rr * .42, 0); g.rotate(.35);
          g.beginPath(); g.moveTo(0, rr * .72); g.quadraticCurveTo(rr * .22, -rr * .1, 0, -rr * .72); g.quadraticCurveTo(-rr * .22, -rr * .1, 0, rr * .72); g.fill(); g.stroke();
          g.beginPath(); g.moveTo(0, rr * .7); g.lineTo(0, -rr * .62); g.stroke(); g.restore();
        }
      }
    }
    g.restore();
  }

  function roadTextures(key, S = 1024) {
    const st = G.ROAD_STYLE[key], R = G.rng(key.length * 131 + 17), px = S / 8, py = S / 7.2, t = .8;
    const ink = a => st.ink + Math.min(1, a * 1.45) + ')';
    const shade = []; for (let i = 0; i < 90; i++) shade.push(R());
    const drawTiles = (g, emissiveOnly) => {
      if (!emissiveOnly) {
        g.fillStyle = st.base; g.fillRect(0, 0, S, S);
        for (let r = 0; r < 9; r++) for (let c = -1; c < 10; c++) {
          const x = (c * t + .4) * px, y = r * t * py, w = t * px, h = t * py, q = shade[(r * 11 + c + 1) % 90];
          g.fillStyle = q < .5 ? st.tintA : st.tintB; g.globalAlpha = .55 + q * .45;
          g.fillRect(x + 1.5, y + 1.5, w - 3, h - 3); g.globalAlpha = 1;
        }
      } else { g.fillStyle = '#000'; g.fillRect(0, 0, S, S); }

      g.lineCap = 'round';
      for (let lane = 0; lane < 3; lane++) for (let b = 0; b < 3; b++) {
        const cx = (.4 + lane * 2.4 + 1.2) * px, cy = (b * 2.4 + 1.2) * py;
        drawMotif(g, st.motif, cx, cy, px, px, py, ink, R, lane + b * 3 + (lane % 2));
      }
      // 车道分隔带与路缘（自发光贴图只留符文/分隔线微光）
      for (const x of [.4, 2.8, 5.2, 7.6]) {
        g.fillStyle = emissiveOnly ? (key === 'firefly' ? st.band : 'rgba(0,0,0,0)') : st.ink + '.5)';
        g.fillRect((x - .055) * px, 0, .11 * px, S);
        if (!emissiveOnly) {
          g.fillStyle = st.bandDot;
          for (let y = 0; y < 36; y++) { g.beginPath(); g.arc(x * px, (y + .5) * S / 36, px * .026, 0, TAU); g.fill(); }
        }
      }
      if (!emissiveOnly) {
        for (const [a, b] of [[0, .36], [7.64, 8]]) {
          g.fillStyle = st.ink + '.62)'; g.fillRect(a * px, 0, (b - a) * px, S);
          g.fillStyle = st.bandDot;
          for (let y = 0; y < 24; y++) { const yy = (y + .5) * S / 24; g.fillRect((a < 1 ? .12 : 7.76) * px, yy, .12 * px, .16 * py); }
        }
        // 磨损斑驳（3×3 环绕绘制避免接缝）
        for (let i = 0; i < 50; i++) {
          const x = R() * S, y = R() * S, r = (.2 + R() * .8) * px;
          const gr = g.createRadialGradient(x, y, 0, x, y, r);
          gr.addColorStop(0, `rgba(${key === 'firefly' ? '30,60,80' : '168,146,106'},${.08 + R() * .16})`); gr.addColorStop(1, 'rgba(160,140,100,0)');
          g.fillStyle = gr;
          for (const ox of [0, -S, S]) for (const oy of [0, -S, S]) g.fillRect(x - r + ox, y - r + oy, r * 2, r * 2);
        }
        // 细裂纹
        g.strokeStyle = key === 'firefly' ? 'rgba(30,52,70,.55)' : 'rgba(90,84,68,.36)'; g.lineWidth = Math.max(1, S / 760);
        for (let i = 0; i < 14; i++) { let x = R() * S, y = R() * S, a = R() * TAU; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { a += (R() - .5) * 1.3; x += Math.cos(a) * px * .15; y += Math.sin(a) * py * .15; g.lineTo(x, y); } g.stroke(); }
        // 砖缝
        g.fillStyle = st.grout;
        for (let i = 0; i <= 9; i++) { g.fillRect((.4 + i * t) * px - 1.2, 0, 2.4, S); g.fillRect(0, i * t * py - 1.2, S, 2.4); }
      }
    };
    const color = canvas(S, S, g => drawTiles(g, false));
    const rough = canvas(S / 2, S / 2, (g, w) => {
      g.fillStyle = 'rgb(0,114,0)'; g.fillRect(0, 0, w, w);
      for (let i = 0; i < 160; i++) { g.fillStyle = `rgba(0,${R() < .5 ? 168 : 74},0,.16)`; const r = R() * w * .08; g.beginPath(); g.arc(R() * w, R() * w, r, 0, TAU); g.fill(); }
      g.fillStyle = 'rgb(0,235,0)';
      for (let i = 0; i <= 9; i++) { g.fillRect((.4 + i * t) * px / 2 - 1.5, 0, 3, w); g.fillRect(0, i * t * py / 2 - 1.5, w, 3); }
    }, { data: true });
    const emissive = st.emissive > 0 ? canvas(S, S, g => drawTiles(g, true)) : null;
    return { color, rough, emissive, emissiveIntensity: st.emissive };
  }

  function bankTexture(key) {
    return canvas(512, 512, (g, S) => {
      const R = G.rng(31 + key.length * 7), pal = {
        bamboo: ['#79b264', '#5f9a50', '#a8cf86'], lotus: ['#235d7c', '#2c7895', '#4aa5b5'], rice: ['#d8a647', '#c08b32', '#f2cb6b'],
        firefly: ['#2b5a68', '#214553', '#53d6c8'], falls: ['#cde2de', '#a9cac6', '#f2faf6'],
      }[key] || ['#79b264', '#5f9a50', '#a8cf86'];
      g.fillStyle = pal[0]; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 650; i++) { g.fillStyle = R() < .5 ? pal[1] : pal[2]; g.globalAlpha = .25 + R() * .4; g.beginPath(); g.ellipse(R() * S, R() * S, 4 + R() * 16, 3 + R() * 8, R() * TAU, 0, TAU); g.fill(); }
      g.globalAlpha = 1;
    });
  }

  /* 转角圆盘广场贴图：大圆徽记 */
  function plazaTexture(key) {
    return canvas(1024, 1024, (g, S) => {
      const st = G.ROAD_STYLE[key], c = S / 2, R = G.rng(71);
      const ink = a => st.ink + Math.min(1, a * 1.4) + ')';
      g.fillStyle = st.base; g.fillRect(0, 0, S, S);
      for (let i = 0; i < 1800; i++) { g.fillStyle = i % 2 ? 'rgba(255,250,230,.28)' : 'rgba(120,110,90,.16)'; g.fillRect(R() * S, R() * S, 3, 3); }
      const ring = (r, col) => { g.fillStyle = col; g.beginPath(); g.arc(c, c, r * c, 0, TAU); g.fill(); };
      ring(.96, st.curb); ring(.92, st.bandDot); ring(.83, st.curb); ring(.80, st.base);
      g.fillStyle = st.ink + '.85)';
      for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; g.beginPath(); g.arc(c + Math.cos(a) * c * .875, c + Math.sin(a) * c * .875, c * .024, 0, TAU); g.fill(); }
      g.save(); g.beginPath(); g.arc(c, c, c * .80, 0, TAU); g.clip();
      for (let j = 0; j < 6; j++) for (let i = 0; i < 6; i++) drawMotif(g, st.motif, (i + .5) * S / 6, (j + .5) * S / 6, c * .13, S / 6, S / 6, ink, R, (i + j) % 3);
      g.restore();
      ring(.34, st.curb); ring(.31, st.bandDot);
      g.save(); g.translate(c, c); g.strokeStyle = st.ink + '.7)'; g.fillStyle = st.ink + '.28)'; g.lineWidth = S * .008; drawMotif(g, st.motif, 0, 0, c * .26, 512, 512, ink, R, 0); g.restore();
      ring(.09, st.curb);
    });
  }

  /* 蝉翼纹理：u∈[0,1] 沿翅展，v∈[0,1] 从后缘到前缘（前缘为 v=1）。左半画前翅右半画后翅也可分两张画 */
  function cicadaWingTexture(hind = false) {
    return canvas(512, 256, (g, W, H) => {
      g.clearRect(0, 0, W, H);
      // 翅膀轮廓：前缘平滑外凸，后缘圆润，翅尖圆钝
      const outline = () => {
        g.beginPath();
        if (!hind) {
          g.moveTo(W * .02, H * .28);
          g.bezierCurveTo(W * .35, H * .02, W * .80, H * .04, W * .97, H * .46);
          g.bezierCurveTo(W * .96, H * .76, W * .65, H * .97, W * .08, H * .80);
          g.quadraticCurveTo(W * .0, H * .62, W * .02, H * .28);
        } else {
          g.moveTo(W * .03, H * .32);
          g.bezierCurveTo(W * .30, H * .06, W * .72, H * .10, W * .93, H * .44);
          g.bezierCurveTo(W * .90, H * .86, W * .50, H * .98, W * .07, H * .80);
          g.quadraticCurveTo(0, H * .56, W * .03, H * .32);
        }
        g.closePath();
      };
      outline();
      const grd = g.createLinearGradient(0, 0, W, H);
      grd.addColorStop(0, 'rgba(255,222,130,.46)'); grd.addColorStop(.5, 'rgba(255,246,205,.30)'); grd.addColorStop(1, 'rgba(170,245,215,.40)');
      g.fillStyle = grd; g.fill();

      g.save(); outline(); g.clip();
      const veins = [
        // 主脉（径向主干）
        [[.02, .34], [.32, .22], [.62, .23], [.94, .45], .018],
        [[.02, .40], [.30, .38], [.58, .43], [.88, .66], .013],
        [[.03, .48], [.26, .52], [.50, .64], [.72, .88], .013],
        [[.03, .56], [.20, .64], [.36, .78], [.48, .94], .011],
        [[.04, .62], [.12, .74], [.20, .88], [.22, 1.0], .009],
      ];
      // 横脉构成多边形翅室
      const cross = [
        [[.30, .23], [.30, .38]], [[.45, .22], [.46, .40]], [[.60, .23], [.62, .43]], [[.74, .28], [.73, .54]],
        [[.27, .39], [.26, .52]], [[.42, .41], [.41, .56]], [[.58, .44], [.56, .65]],
        [[.22, .53], [.20, .64]], [[.36, .58], [.35, .73]], [[.50, .64], [.47, .78]],
      ];
      g.lineCap = 'round';
      for (const [pts, lw] of veins.map(([a, b, c, d, w]) => [[a, b, c, d], w])) {
        g.strokeStyle = 'rgba(98,62,16,.88)'; g.lineWidth = W * lw * .7; g.beginPath();
        pts.forEach(([x, y], i) => i ? g.lineTo(x * W, y * H) : g.moveTo(x * W, y * H)); g.stroke();
        g.strokeStyle = 'rgba(255,238,175,.75)'; g.lineWidth = W * lw * .28; g.stroke();
      }
      g.strokeStyle = 'rgba(105,70,22,.78)'; g.lineWidth = W * .007;
      for (const [[x1, y1], [x2, y2]] of cross) { g.beginPath(); g.moveTo(x1 * W, y1 * H); g.lineTo(x2 * W, y2 * H); g.stroke(); }
      // 边缘翅痣（蝉翼前缘那抹醒目的琥珀斑）
      g.fillStyle = 'rgba(168,84,22,.72)'; g.beginPath(); g.ellipse(W * .72, H * .155, W * .06, H * .035, .12, 0, TAU); g.fill();
      g.restore();
      outline(); g.strokeStyle = 'rgba(116,74,20,.9)'; g.lineWidth = W * .012; g.stroke();
    }, { clamp: true });
  }

  /* 把四边形平面映射成蝉翼轮廓：UV 与贴图对应，几何弯曲成拱形 */
  function cicadaWingGeo(hind = false) {
    const L = hind ? .86 : 1.26, Wd = hind ? .52 : .56;
    const nu = 18, nv = 6, pos = [], uv = [], idx = [], col = [], fx = [];
    const topAt = u => hind ? (.32 - .24 * u) + .22 * Math.sin(u * Math.PI) : (.28 - .26 * u) + .30 * Math.sin(u * Math.PI);
    const botAt = u => hind ? .80 + .14 * Math.sin(u * Math.PI) : .80 + .12 * Math.sin(u * Math.PI);
    for (let i = 0; i <= nu; i++) {
      const u = i / nu, yTop = topAt(u), yBot = botAt(u);
      for (let j = 0; j <= nv; j++) {
        const v = j / nv, vv = yBot + (yTop - yBot) * v;   // v=0 后缘，v=1 前缘（贴图 y 翻转对应）
        pos.push(u * L, 0, (vv - .5) * Wd); uv.push(u, v);
        col.push(1, 1, 1); fx.push(0, 0, 0);
      }
    }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
    g.setAttribute('fx', new T.Float32BufferAttribute(fx, 3));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }

  G.tex = { roadTextures, bankTexture, plazaTexture, cicadaWingTexture, cicadaWingGeo };
})();
