'use strict';
/* actors.js — 主角飞鸟「青羽」与背上小蝉「小满」：程序化雕塑 + 弹簧惯性 + 双关节振翅 + 蝉翼纹理 */
(() => {
  const { T, TAU, Build, uber, skin, loft, blade, sweep, vessel, shaderMat, clamp } = G.paint;
  const C3 = h => new T.Color(h);
  const mixC = (a, b, t) => a.clone().lerp(b, clamp(t, 0, 1));

  function rawFeather(L, chord) {
    return blade([[0, 0, 0], [L * .45, .02, chord * .12], [L * 1.0, -.025, chord * .18]],
      t => chord * Math.pow(Math.sin(Math.PI * Math.min(.97, .14 + .86 * t)), .55), t => .018 * (1 - t * .82), [0, 0, 1], [0, 1, 0], 7, 8);
  }

  function addFeather(b, L, chord, colors, m, opt = {}) {
    const c0 = C3(colors[0]), c1 = C3(colors[1] || colors[0]), c2 = C3(colors[2] || colors[1] || colors[0]);
    // 注意：o.c 在矩阵变换前求值，因此用逆矩阵把点换回羽毛局部坐标判断颜色！
    const inv = m.clone().invert();
    b.add(rawFeather(L, chord), {
      m,
      gloss: opt.gloss ?? .28,
      sway: opt.sway || 0,
      c: v => {
        const p = v.clone().applyMatrix4(inv);
        const t = clamp(p.x / L, 0, 1), col = t < .5 ? mixC(c0, c1, t * 2) : mixC(c1, c2, (t - .5) * 2);
        if (opt.tipWhite !== false && t > .85) col.lerp(C3('#fff9ec'), clamp((t - .85) / .08, 0, 1) * .95);
        if (opt.edgeWhite && p.z > chord * .36 && t > .22) col.lerp(C3('#eef6ff'), .78);
        return col;
      },
    });
  }

  function makeWingInner(sign) {
    const b = new Build();
    b.add(sweep([[0, 0, -.05], [sign * .36, .05, -.09], [sign * .74, .03, -.05]], t => .105 * (1 - t * .45), 10, 10, 'end'), {
      c: (v, n) => n.y < -.25 ? C3('#cfe6ff') : mixC(C3('#2f9cf5'), C3('#155bc0'), clamp(n.y, 0, 1)), gloss: .32,
    });
    // 次级飞羽：沿翼展排列、向后 (+Z) 伸出
    for (let i = 0; i < 8; i++) {
      const t = i / 7, x = sign * (.08 + t * .60);
      const dir = new T.Vector3(sign * (.28 + t * .50), -.05, .95).normalize();   // 后掠方向
      const yaw = Math.atan2(-dir.z, dir.x);
      const m = new T.Matrix4().compose(new T.Vector3(x, -.02, .04), new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0)), new T.Vector3(1, 1, 1));
      addFeather(b, .76 - t * .06, .13, ['#2b93f2', '#1d6cd4', '#133f94'], m, { tipWhite: true, edgeWhite: true });
    }
    // 上覆羽（两排短圆弧羽片盖住飞羽根部，层次更蓬松）
    for (let row = 0; row < 2; row++) for (let i = 0; i < 9; i++) {
      const x = sign * (.05 + i * .075 + row * .025), z = -.10 + row * .11;
      const m = new T.Matrix4().compose(new T.Vector3(x, .055 - row * .015, z), new T.Quaternion().setFromEuler(new T.Euler(0, Math.atan2(-.88, sign * .45), 0)), new T.Vector3(1, 1, 1));
      addFeather(b, .36 - row * .04, .11, row ? ['#3aa8ff', '#2384e8', '#1b68cc'] : ['#7fd0ff', '#3fa9ff', '#2384e8'], m, { tipWhite: row === 0, gloss: .35 });
    }
    return b.done();
  }

  function makeWingOuter(sign) {
    const b = new Build();   // 局部原点 = 腕关节
    b.add(sweep([[0, 0, -.02], [sign * .28, .01, -.08], [sign * .52, 0, -.14]], t => .07 * (1 - t * .6), 8, 8, 'end'), {
      c: '#1b68cc', gloss: .3,
    });
    // 7 根指状初级飞羽（翼尖最外一根最长，扇形散开）
    for (let i = 0; i < 7; i++) {
      const t = i / 6, L = .96 - t * .30;
      const dir = new T.Vector3(sign * (.95 - t * .52), -.03, .25 + t * .78).normalize();
      const yaw = Math.atan2(-dir.z, dir.x);
      const m = new T.Matrix4().compose(new T.Vector3(sign * (.08 + t * .07), -.005 * i, -.06 + t * .045), new T.Quaternion().setFromEuler(new T.Euler(0, yaw, 0)), new T.Vector3(1, 1, 1));
      addFeather(b, L, .105 - t * .012, ['#2f9cf5', '#1b63c8', '#0e2f73'], m, { tipWhite: true, edgeWhite: i > 2 });
    }
    return b.done();
  }

  function makeTailGeo() {
    const b = new Build();
    for (let i = -2; i <= 2; i++) {
      const a = i * .22, L = .98 - Math.abs(i) * .11;
      const m = new T.Matrix4().compose(new T.Vector3(i * .03, 0, 0), new T.Quaternion().setFromEuler(new T.Euler(.08, -Math.PI / 2 + a, 0)), new T.Vector3(1, 1, 1));
      addFeather(b, L, .125, ['#1c74dc', '#1758b8', '#0e2f73'], m, { tipWhite: true, sway: .012, gloss: .3 });
    }
    // 两根细长飘带尾羽（风摆 fx.z 随长度放大）
    for (const s of [-1, 1]) {
      const g = blade([[0, 0, 0], [s * .18, -.05, .5], [s * .36, .02, 1.15], [s * .46, -.04, 1.48]], t => .045 * (1 - t * .4), () => .012, [1, 0, 0], [0, 1, 0], 12, 6);
      b.add(g, { c: (v) => v.z > 1.25 ? C3('#ffb03a') : mixC(C3('#2384e8'), C3('#5cd6ff'), clamp(v.z / 1.4, 0, 1)), two: true, sway: v => v.z * v.z * .032, gloss: .3 });
    }
    return b.done();
  }

  /* 蝉翼材质：叶脉贴图 + 虹彩薄膜干涉 + 呼吸微光 */
  function cicadaWingMat(tex) {
    return shaderMat(/* glsl */`
      varying vec2 vU; varying vec3 vN, vV; varying float vD;
      void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vec4 mv=viewMatrix*w; vN=normalize(normalMatrix*normal); vV=-mv.xyz; vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      uniform sampler2D map; uniform float uBuzz;
      varying vec2 vU; varying vec3 vN, vV; varying float vD;
      void main(){
        vec4 tx=texture2D(map, vU);
        if(tx.a<.02) discard;
        float ndv=abs(dot(normalize(vN), normalize(vV)));
        float fr=pow(clamp(1.-ndv, 1e-4, 1.), 2.2);
        vec3 iri=.5+.5*cos(6.283*(fr*1.3+vU.x*.6+vec3(0.,.33,.67)+tmU()));
        vec3 c=tx.rgb*1.45 + iri*.32*fr + uTop*.18 + vec3(1.,.86,.4)*uBuzz*.55;
        float a=clamp(tx.a*(1.15+.5*uBuzz)+fr*.35, 0., .94);
        gl_FragColor=vec4(c, a*(1.-fogK(vD)*.7));
        ${G.paint.OUT}
      }`.replace('tmU()', '(uTime*.35)'), {
      transparent: true, depthWrite: false, side: T.DoubleSide,
      uniforms: { map: { value: tex }, uBuzz: { value: 0 } },
    });
  }

  function makeBodyGeo() {
    const b = new Build();
    // 身体放样：沿 Z 轴（-Z 朝前），截面椭圆，腹部微下垂
    const g = loft([
      { p: [0, .02, .56], u: [.06, 0, 0], v: [0, .05, 0] },
      { p: [0, .02, .38], u: [.24, 0, 0], v: [0, .22, 0], w: [0, -.20, 0] },
      { p: [0, 0, .14], u: [.35, 0, 0], v: [0, .31, 0], w: [0, -.33, 0] },
      { p: [0, .01, -.12], u: [.36, 0, 0], v: [0, .33, 0], w: [0, -.34, 0] },
      { p: [0, .06, -.34], u: [.28, 0, 0], v: [0, .27, 0], w: [0, -.26, 0] },
      { p: [0, .12, -.46], u: [.16, 0, 0], v: [0, .17, 0], w: [0, -.17, 0] },
    ], 20);
    // 沿高度平滑插值多个截面（loft 最近邻阶梯可用更多 ring 细化，这里加密采样）
    const fine = loft(Array.from({ length: 16 }, (_, i) => {
      const t = i / 15, z = .56 - t * 1.02;
      const profile = Math.sin(Math.PI * Math.min(1, .06 + t * .94));
      const rx = .35 * Math.pow(profile, .65), top = .31 * Math.pow(profile, .7), bot = .33 * Math.pow(profile, .75);
      const cy = .03 + .10 * Math.pow(t, 2.4);
      return { p: [0, cy, z], u: [rx, 0, 0], v: [0, top, 0], w: [0, -bot, 0] };
    }), 24);
    b.add(fine, {
      gloss: .18,
      c: (v, n) => {
        const belly = clamp((v.y + .10) / .17, 0, 1);   // v.y<0 腹部
        const top = C3('#1a72d8').lerp(C3('#2f9cf5'), clamp(.4 - v.z * .3, 0, 1));
        let col = mixC(C3('#fff4dc'), top, belly);
        // 杏橙色喉胸斑（前脸下方）
        const throat = clamp((-v.z - .22) / .18, 0, 1) * clamp((.05 - v.y) / .16, 0, 1) * clamp((v.y + .24) / .12, 0, 1);
        col.lerp(C3('#ff9d3b'), throat * .85);
        return col;
      },
    });
    // 尾上覆羽小斗篷
    b.add(new T.SphereGeometry(.22, 16, 12), { p: [0, .19, .40], s: [1.05, .5, 1.5], c: ['#2384e8', '#1b62c8'], gloss: .25 });
    return b.done();
  }

  /* 头部分件：沿 Z 轴前喙后颈 */
  function buildHead() {
    const b = new Build();
    b.add(new T.SphereGeometry(1, 24, 18), {
      p: [0, .10, -.07], s: [.29, .28, .31], gloss: .22,
      c: (v, n) => {
        const belly = clamp((v.y + .08) / .15, 0, 1);
        let col = mixC(C3('#fff3d9'), mixC(C3('#1a6fd6'), C3('#3aa8ff'), clamp(n.y, 0, 1)), belly);
        const cheek = clamp((-v.z - .15) / .15, 0, 1) * clamp((.02 - v.y) / .14, 0, 1);
        col.lerp(C3('#ff9c38'), cheek * .9);
        const brow = clamp(1 - Math.abs(v.y - .195) / .026, 0, 1) * (Math.abs(v.x) < .25 && v.z < .04 ? 1 : 0);
        col.lerp(C3('#fffdf5'), brow * .92);
        return col;
      },
    });
    // 上喙：沿曲线扫掠，颜色按 z 由琥珀到橙红（v.z 为局部坐标）
    b.add(sweep([[0, .095, -.33], [0, .088, -.47], [0, .055, -.61]], t => .080 * Math.pow(1 - t, .82), 10, 10, 'end'), {
      s: [1, .78, 1], gloss: .85, c: v => mixC(C3('#ffc42e'), C3('#ff5d1f'), clamp((-v.z - .32) / .29, 0, 1)),
    });
    // 腮红
    for (const s of [-1, 1]) b.add(new T.SphereGeometry(1, 12, 10), { p: [s * .245, .035, -.16], s: [.035, .055, .075], c: '#ff8e78', gloss: .1 });
    // 三根冠羽：沿 +Y 建好后向后上方旋转
    for (let i = -1; i <= 1; i++) {
      const g = blade([[0, 0, 0], [i * .02, .14, .02], [i * .05, .27, .09], [i * .07, .34, .20]], t => .045 * Math.sin(Math.PI * (.15 + .82 * t)), () => .012, [1, 0, 0], [0, 0, 1], 8, 6);
      b.add(g, { p: [i * .045, .31, -.03], r: [-.35, 0, i * -.16], c: v => mixC(C3('#2384e8'), C3('#ff6f3c'), clamp((v.y - .12) / .2, 0, 1)), two: true, gloss: .3 });
    }
    return b.done();
  }

  function buildEyeParts() {
    const white = new Build().add(new T.SphereGeometry(.095, 16, 12), { c: '#fffdf6', gloss: .5 }).done();
    const pupil = new Build()
      .add(new T.SphereGeometry(.078, 18, 14), { c: (v, n) => n.y < -.25 ? C3('#b8651b') : C3('#150f24'), gloss: .95 })
      .add(new T.SphereGeometry(.022, 10, 8), { p: [-.026, .032, -.056], c: '#ffffff', glow: 3.2 })
      .add(new T.SphereGeometry(.012, 8, 6), { p: [.028, -.026, -.062], c: '#ffffff', glow: 2.2 })
      .done();
    const lid = new Build().add(new T.SphereGeometry(.102, 16, 10, 0, TAU, 0, Math.PI * .55), { c: '#1b6fd0', gloss: .25, two: true }).done();
    return { white, pupil, lid };
  }

  /* 小满（蝉）模型：躯干合批 + 独立蝉翼（可展开/振动） + 发光声囊 */
  function buildCicadaBody() {
    const b = new Build();
    // 腹部环节：黑翡翠与琥珀金相间条纹
    const ab = loft(Array.from({ length: 14 }, (_, i) => {
      const t = i / 13, z = .04 + t * .36, r = .135 * Math.sin(Math.PI * (.22 + .72 * t)) + .02;
      return { p: [0, .085 - t * .035, z], u: [r * 1.05, 0, 0], v: [0, r * .92, 0], w: [0, -r * .88, 0] };
    }), 14);
    b.add(ab, {
      gloss: .45,
      c: v => { const band = Math.floor((v.z - .04) / .038) % 2; return band === 0 ? C3('#263b24') : C3('#e5a82b'); },
    });
    // 胸背板（翡翠绿硬壳 + 金色边）
    b.add(new T.SphereGeometry(1, 18, 12), { p: [0, .115, -.02], s: [.165, .105, .155], gloss: .72, c: (v, n) => n.y > .55 && Math.abs(v.x) < .035 ? C3('#2e4d2b') : mixC(C3('#6fa838'), C3('#a6d45c'), clamp(n.y, 0, 1)) });
    b.add(new T.TorusGeometry(.145, .016, 8, 20), { p: [0, .105, -.04], r: [Math.PI / 2 - .15, 0, 0], c: '#e8b83a', gloss: .7 });
    // 宽头
    b.add(new T.SphereGeometry(1, 16, 12), { p: [0, .12, -.155], s: [.19, .085, .10], c: '#7fb33e', gloss: .6 });
    // 红宝石复眼 + 高光
    for (const s of [-1, 1]) {
      b.add(new T.SphereGeometry(.068, 14, 10), { p: [s * .175, .13, -.165], c: (v, n) => n.y > .2 ? C3('#ff6242') : C3('#c62828'), gloss: .95 });
      b.add(new T.SphereGeometry(.017, 8, 6), { p: [s * .19, .16, -.20], c: '#fff8e8', glow: 2.6 });
      // 小触角
      b.add(sweep([[s * .06, .17, -.22], [s * .10, .22, -.30], [s * .14, .23, -.35]], () => .009, 5, 5), { c: '#2f4a26' });
      // 六条小足抱住鞍座
      for (let k = 0; k < 3; k++) {
        const z = -.09 + k * .085;
        b.add(sweep([[s * .11, .07, z], [s * .20, .02, z + .02], [s * .22, -.07, z + .05]], t => .016 * (1 - t * .4), 4, 6), { c: k === 0 ? '#d9a12e' : '#334d2a' });
      }
    }
    // 三只小单眼（头顶金点）
    b.add(new T.SphereGeometry(.02, 8, 6), { p: [0, .20, -.165], c: '#ffe08a', glow: 1.5 });
    for (const s of [-1, 1]) b.add(new T.SphereGeometry(.014, 6, 6), { p: [s * .045, .195, -.155], c: '#ffe08a', glow: 1.2 });
    return b.done();
  }

  class Hero {
    constructor(scene, opt = {}) {
      this.scene = scene; this.mat = opt.mat || uber({ roughness: .68, metalness: 0, envMapIntensity: .6 }, { rim: .32, cau: .75 });
      this.root = new T.Group(); scene.add(this.root);
      this.tilt = new T.Group(); this.root.add(this.tilt);
      this.sqG = new T.Group(); this.tilt.add(this.sqG);
      this.bodyG = new T.Group(); this.sqG.add(this.bodyG);

      const mk = (g, parent = this.bodyG, shadow = true, mat = this.mat) => { const m = new T.Mesh(g, mat); m.castShadow = shadow; m.receiveShadow = true; parent.add(m); return m; };

      mk(makeBodyGeo());
      // 头部与下颌
      this.headG = new T.Group(); this.headG.position.set(0, .22, -.43); this.bodyG.add(this.headG);
      mk(buildHead(), this.headG);
      this.jaw = new T.Group(); this.jaw.position.set(0, .075, -.30); this.headG.add(this.jaw);
      mk(new Build().add(sweep([[0, 0, 0], [0, -.012, -.14], [0, -.03, -.25]], t => .052 * (1 - t * .85), 6, 8, 'end'), { s: [1, .55, 1], c: '#ff9b26', gloss: .8 }).done(), this.jaw, false);

      // 眼睛（左右镜像旋转朝外前方）
      const eg = buildEyeParts(), et = [];
      for (const s of [-1, 1]) {
        const e = new T.Group(); e.position.set(s * .245, .135, -.165); e.rotation.y = s * 1.12; e.rotation.z = -s * .08;
        this.headG.add(e); mk(eg.white, e, false); mk(eg.pupil, e, false);
        const lid = mk(eg.lid, e, false); lid.position.y = .006; lid.rotation.x = -1.1; et.push(lid);
      }
      this.lids = et;

      // 围巾（颈圈 + 两条飘带，GPU 风摆）
      const scarf = new Build();
      scarf.add(new T.TorusGeometry(.245, .062, 12, 24), { p: [0, .02, .05], r: [Math.PI / 2 + .28, 0, 0], c: (v, n) => mixC(C3('#e5351d'), C3('#ff5c33'), clamp(n.y * .5 + .5, 0, 1)), gloss: .2 });
      scarf.add(new T.SphereGeometry(.085, 12, 10), { p: [.20, -.02, -.17], s: [1.2, .9, .9], c: '#d92c18', gloss: .25 });
      for (const [ox, oy, dz, len] of [[.20, -.02, -.14, .92], [.14, -.06, -.12, .72]]) {
        const g = blade([[0, 0, 0], [.06, -.04, len * .35], [.12, -.02, len * .72], [.18, .03, len]], t => .075 * (1 - t * .3), () => .016, [1, 0, 0], [0, 1, 0], 10, 6);
        scarf.add(g, { p: [ox, oy, dz], c: ['#ff4324', '#ff6a3a'], two: true, sway: v => v.z * v.z * .055 });
      }
      mk(scarf.done(), this.bodyG, false);

      // 双翼（右 +X 正方向，左镜像）
      this.wings = [];
      for (const s of [1, -1]) {
        const shoulder = new T.Group(); shoulder.position.set(s * .25, .19, -.06); this.bodyG.add(shoulder);
        mk(makeWingInner(1), shoulder);
        const wrist = new T.Group(); wrist.position.set(.70, .03, -.03); shoulder.add(wrist);
        mk(makeWingOuter(1), wrist);
        if (s < 0) { shoulder.scale.x = -1; }
        this.wings.push({ s, shoulder, wrist });
      }

      // 尾巴
      this.tailG = new T.Group(); this.tailG.position.set(0, .10, .48); this.bodyG.add(this.tailG);
      mk(makeTailGeo(), this.tailG);

      // 两条小腿（低飞时扑腾奔跑，高飞收起）
      this.legs = [];
      const legB = new Build();
      legB.add(new T.CylinderGeometry(.024, .02, .26, 8), { p: [0, -.13, 0], c: '#ff9f1c', gloss: .4 });
      for (const a of [-.42, 0, .42]) legB.add(sweep([[0, -.25, 0], [Math.sin(a) * .06, -.27, -.07 - Math.cos(a) * .02]], () => .014, 4, 5), { c: '#ff8c12' });
      for (const s of [-1, 1]) { const lg = new T.Group(); lg.position.set(s * .15, -.23, .02); this.bodyG.add(lg); mk(legB.done(), lg, false); this.legs.push(lg); }

      /* 鞍座与小满 */
      const saddle = new Build();
      saddle.add(new T.TorusGeometry(.19, .032, 10, 22), { r: [Math.PI / 2, 0, 0], s: [1, 1, 1.15], c: '#d9b86a', gloss: .2 });
      saddle.add(new T.CylinderGeometry(.18, .20, .03, 18), { s: [1, 1, 1.15], c: '#b89044' });
      mk(saddle.done(), this.bodyG, false).position.set(0, .315, .08);

      this.cicadaG = new T.Group(); this.cicadaG.position.set(0, .34, .08); this.bodyG.add(this.cicadaG);
      this.cicadaG.scale.setScalar(1.28);   // 小满在背上要足够醒目可爱
      mk(buildCicadaBody(), this.cicadaG);

      // 声囊光球（独立材质方便单独脉冲发光）
      this.sacMat = new T.MeshBasicMaterial({ color: 0x8ffff0, transparent: true, opacity: .85 });
      this.sacs = [];
      for (const s of [-1, 1]) {
        const m = new T.Mesh(new T.SphereGeometry(.045, 10, 8), this.sacMat);
        m.position.set(s * .125, .08, .09); this.cicadaG.add(m); this.sacs.push(m);
      }

      // 四片蝉翼（前翅大、后翅小）
      this.cwMatF = cicadaWingMat(G.tex.cicadaWingTexture(false));
      this.cwMatH = cicadaWingMat(G.tex.cicadaWingTexture(true));
      this.cWings = [];
      const fg = G.tex.cicadaWingGeo(false), hg = G.tex.cicadaWingGeo(true);
      for (const s of [1, -1]) {
        // 右翼向 +X 展开，左翼镜像 scale.x = -1
        const hinge = new T.Group(); hinge.position.set(s * .09, .165, -.05); this.cicadaG.add(hinge);
        const inner = new T.Group(); hinge.add(inner); inner.scale.x = s;   // 内部按 +X 建，左翼靠 scale.x 镜像
        const fm = new T.Mesh(fg, this.cwMatF); fm.renderOrder = 5; inner.add(fm);
        const hinge2 = new T.Group(); hinge2.position.set(s * .07, .152, -.03); this.cicadaG.add(hinge2);
        const inner2 = new T.Group(); hinge2.add(inner2); inner2.scale.x = s;
        const hm = new T.Mesh(hg, this.cwMatH); hm.renderOrder = 4; inner2.add(hm);
        this.cWings.push({ s, hinge, hinge2, inner, inner2 });
      }

      // 翠叶护盾（透明玻璃球 + 叶脉光环）
      const shieldMat = shaderMat(`varying vec3 vN,vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalMatrix*normal; vV=-mv.xyz; gl_Position=projectionMatrix*mv; }`,
        `varying vec3 vN,vV; void main(){ float f=pow(clamp(1.-abs(dot(normalize(vN),normalize(vV))),1e-4,1.),2.6); vec3 c=mix(vec3(.06,.72,.5),vec3(.62,1.,.86),f); gl_FragColor=vec4(c,(.07+.72*f)); ${G.paint.OUT} }`, { transparent: true, depthWrite: false, side: T.FrontSide, blending: T.AdditiveBlending });
      this.shieldMesh = new T.Mesh(new T.SphereGeometry(1.14, 32, 20), shieldMat);
      this.shieldMesh.scale.set(1.12, 1.0, 1.12);
      this.shieldMesh.position.y = .52; this.shieldMesh.renderOrder = 7; this.root.add(this.shieldMesh); this.shieldMesh.visible = false;
      const shieldRing = new T.Mesh(new T.TorusGeometry(1.15, .016, 6, 64), new T.MeshBasicMaterial({ color: 0x7ff5c8, transparent: true, opacity: .75, blending: T.AdditiveBlending, depthWrite: false }));
      shieldRing.rotation.x = Math.PI / 2.4; this.shieldMesh.add(shieldRing); this.shieldRing = shieldRing;

      // 地面柔和投影斑（辅助判断落点，跟飞鸟高度缩放）
      const blobMat = new T.MeshBasicMaterial({ color: 0x062b28, transparent: true, opacity: .26, depthWrite: false });
      this.blob = new T.Mesh(new T.CircleGeometry(.85, 28).rotateX(-Math.PI / 2), blobMat);
      this.blob.renderOrder = 1; scene.add(this.blob);

      // 动画状态
      this.lean = 0; this.leanV = 0; this.pitch = 0; this.pitchV = 0; this.sq = 1; this.sqV = 0;
      this.glideK = 0; this.diveK = 0; this.cheerK = 0; this.singK = 0; this.hurtK = 0; this.flapPhase = 0;
      this.cicadaY = 0; this.cicadaVY = 0; this.blink = 0; this.nextBlink = 2; this.glance = 0; this.glanceY = 0; this.glanceT = 1.5;
      this.attackT = 0; this.t = 0;
    }

    sing(strength = 1) { this.attackT = .55; this.singK = Math.max(this.singK, strength); }
    cheer() { this.cheerT = 2.6; }
    hop() { this.sqV = 3.6; }
    land(hard = false) { this.sqV = hard ? -5.2 : -2.8; }

    /* st: { x,y,z, yaw, speed, vy, ground, gliding, diving, rolling, fever, shield, inv, dead, hover, laneVel, t } */
    update(dt, st) {
      this.t += dt; const t = this.t;
      this.root.position.set(st.x, st.y, st.z);
      this.root.rotation.y = st.yaw;

      const air = !st.ground || st.hover;
      this.glideK += ((st.gliding ? 1 : 0) - this.glideK) * Math.min(1, dt * 10);
      this.diveK += ((st.diving || st.rolling ? 1 : 0) - this.diveK) * Math.min(1, dt * 14);
      this.singK = Math.max(0, this.singK - dt * 1.8);
      if (this.cheerT > 0) this.cheerT -= dt;

      // 横向倾侧弹簧（左翼下沉右倾方向：向 +X 移动时向右压弯，绕 Z 负旋转）
      const bankTarget = st.dead ? .9 : clamp(-(st.laneVel || 0) * .085, -.62, .62) + Math.sin(t * 2.1) * (st.hover ? .06 : .025);
      this.leanV += ((bankTarget - this.lean) * 150 - this.leanV * 17) * dt;
      this.lean += this.leanV * dt;
      // 俯仰：上升抬头、俯冲低头
      const pitchTarget = st.dead ? -.6 : st.diving ? .95 : clamp(-(st.vy || 0) * .042, -.55, .42) - this.glideK * .08;
      this.pitchV += ((pitchTarget - this.pitch) * 110 - this.pitchV * 15) * dt;
      this.pitch += this.pitchV * dt;
      // 挤压拉伸
      this.sqV += ((1 - this.sq) * 260 - this.sqV * 16) * dt;
      this.sq = clamp(this.sq + this.sqV * dt, .68, 1.38);

      // 振翅：滑翔时展翅微摆，平时有力扇动，狂潮极速
      const hover = st.hover || !st.ground;
      const rate = this.singK > .2 ? 46 : st.fever ? 32 : st.gliding ? 6.5 : air ? 23 : 11;
      this.flapPhase += dt * rate;
      const amp = st.gliding ? .10 : air ? .78 : .26;
      const base = st.gliding ? .18 : air ? .12 : -.18;
      const flap = base + Math.sin(this.flapPhase) * amp;
      const flap2 = Math.sin(this.flapPhase - .8) * amp * .95 + base * .4;
      for (const w of this.wings) {
        w.shoulder.rotation.z = w.s * flap;
        w.shoulder.rotation.y = w.s * (st.gliding ? -.10 : .08) + w.s * Math.cos(this.flapPhase) * .06;
        w.wrist.rotation.z = flap2 * .85 - this.diveK * .3;
        w.wrist.rotation.y = w.s * this.glideK * .12;
      }
      // 收翅减阻（俯冲时翅膀半收）
      const fold = this.diveK * .62;
      for (const w of this.wings) { w.shoulder.rotation.z *= (1 - fold * .7); w.wrist.rotation.z -= fold * .9; }

      // 尾羽张合与摆动
      this.tailG.rotation.x = -.08 + this.pitch * .5 + Math.sin(t * 3.2) * .05 + this.glideK * .12;
      this.tailG.rotation.z = -this.lean * .4;
      this.tailG.scale.set(1 + this.glideK * .35 + (st.fever ? .2 : 0), 1, 1);

      // 身体变换
      const bob = air ? Math.sin(t * 5.4) * .045 : Math.abs(Math.sin(t * 13)) * .06;
      this.bodyG.position.y = bob + (this.cheerT > 0 ? Math.abs(Math.sin(t * 11)) * .28 : 0);
      this.bodyG.rotation.y = this.cheerT > 0 ? Math.sin(t * 7) * .45 : 0;
      this.tilt.rotation.set(this.pitch, st.dead ? t * 4 % TAU : 0, this.lean);
      this.sqG.scale.set(1 / Math.sqrt(this.sq), this.sq, 1 / Math.sqrt(this.sq));

      // 头部小动作：好奇张望、鸣唱张嘴、受击甩头
      this.glanceT -= dt;
      if (this.glanceT <= 0) { this.glanceT = 1.2 + Math.random() * 2.4; this.glanceY = (Math.random() - .5) * .55; }
      this.glance += (this.glanceY - this.glance) * Math.min(1, dt * 5);
      this.headG.rotation.y = this.glance * (st.hover ? 1.4 : .7);
      this.headG.rotation.x = -.08 - this.pitch * .45 + Math.sin(t * 4.2) * .03 + this.singK * -.22;
      this.jaw.rotation.x = .05 + this.singK * .55 + (this.cheerT > 0 ? Math.abs(Math.sin(t * 14)) * .3 : 0);

      // 眨眼
      this.nextBlink -= dt;
      if (this.nextBlink <= 0) { this.blink = .16; this.nextBlink = 1.8 + Math.random() * 3.2; }
      this.blink = Math.max(0, this.blink - dt);
      const lidA = st.dead ? 1.35 : this.blink > 0 ? 1.45 : -1.05;
      for (const l of this.lids) l.rotation.x += (lidA - l.rotation.x) * Math.min(1, dt * 32);

      // 小腿扑腾
      for (let i = 0; i < 2; i++) {
        const lg = this.legs[i], k = st.gliding || (st.y > 1.5 && !st.ground) ? 1 : 0;
        lg.rotation.x += ((k ? 1.25 : Math.sin(t * (st.ground ? 26 : 18) + i * Math.PI) * .75) - lg.rotation.x) * Math.min(1, dt * 16);
      }

      // 小满次级运动（弹簧滞后跟随鸟的上下加速度）+ 蝉翼展开振动
      const targetY = -this.sq * .018 - st.vy * .006;
      this.cicadaVY += ((targetY - this.cicadaY) * 180 - this.cicadaVY * 14) * dt;
      this.cicadaY += this.cicadaVY * dt;
      this.cicadaG.position.y = .34 + clamp(this.cicadaY, -.06, .08);
      this.cicadaG.rotation.z = -this.lean * .35 + (this.cheerT > 0 ? Math.sin(t * 16) * .14 : 0);
      this.cicadaG.rotation.x = -.06 - this.pitch * .3 + Math.sin(t * 3.1) * .03;

      const open = clamp(Math.max(this.glideK, this.singK * 1.15, st.fever ? .85 : 0, this.cheerT > 0 ? .8 : 0), 0, 1);
      const buzz = Math.sin(t * 92) * .075 * (open * .8 + .08 * this.singK);
      for (const cw of this.cWings) {
        // 收拢时贴背覆瓦状（向外倾 ±0.18，向后收拢 rotation.y），展开时平举 ±1.05
        cw.hinge.rotation.set(.06, cw.s * (-.28 + open * .05), cw.s * (.22 + open * .78 + buzz));
        cw.hinge2.rotation.set(.08, cw.s * (-.24), cw.s * (.14 + open * .68 - buzz));
        cw.inner.rotation.y = cw.s * (-.62 * (1 - open));   // 收拢时翅尖向尾部并拢
        cw.inner2.rotation.y = cw.s * (-.48 * (1 - open));
        const sc = .80 + open * .12;
        cw.inner.scale.set(cw.s * sc, 1, .88 + open * .18);
        cw.inner2.scale.set(cw.s * (.72 + open * .1), 1, .8 + open * .15);
      }
      const glowPulse = .55 + .45 * Math.sin(t * 18) * (open + .2);
      this.cwMatF.uniforms.uBuzz.value = open * .8 + this.singK * .6;
      this.cwMatH.uniforms.uBuzz.value = open * .6 + this.singK * .5;
      this.sacMat.opacity = clamp(.45 + glowPulse * .55, .3, 1);
      this.sacMat.color.setHSL(.44 - this.singK * .30, 1, .68);

      // 护盾与受伤闪烁
      this.shieldMesh.visible = !!st.shield && !st.dead;
      if (this.shieldMesh.visible) {
        const p = 1 + Math.sin(t * 5) * .035;
        this.shieldMesh.scale.set(1.12 * p, 1.0 * p, 1.12 * p);
        if (this.shieldRing) { this.shieldRing.rotation.z = t * 1.6; this.shieldRing.rotation.x = Math.PI / 2.4 + Math.sin(t * 2.1) * .35; }
      }
      this.root.visible = st.dead ? true : !(st.inv > 0 && Math.floor(t * 22) % 2 === 1 && !st.mighty);

      // 地面影子
      this.blob.position.set(st.x, (st.groundY ?? 0) + .03, st.z);
      const h = clamp(st.y - (st.groundY ?? 0), 0, 12);
      this.blob.scale.setScalar(clamp(1.1 - h * .055, .35, 1.15));
      this.blob.material.opacity = .26 * clamp(1 - h * .08, .2, 1);
    }

    dispose() { this.scene.remove(this.root, this.blob); }
  }

  G.Hero = Hero;
})();
