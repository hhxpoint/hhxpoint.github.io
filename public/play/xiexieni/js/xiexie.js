'use strict';
/* 蟹蟹你：延长上岸之后的海岸线。原作的螃蟹、物理、50 关与海底海域都不改，只在 G.LAND 的岸景管线上接出五个新的海岸生态区。 */
(() => {
  const T = THREE, P = G.paint, M = G.models, U = G.U, L_ = G.LAND, C = G.CFG, W = C.W, SEA = -.8;
  const { Build, sweep } = P, V = (x, y, z) => new T.Vector3(x, y, z), C3 = h => new T.Color(h);
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, TAU = Math.PI * 2;
  const _p = V(0, 0, 0), _q = new T.Quaternion(), _e = new T.Euler(), _s = V(0, 0, 0);
  const place = (x, y, z, ry = 0, s = 1, rx = 0, rz = 0) => new T.Matrix4().compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz, 'YXZ')), Array.isArray(s) ? _s.set(...s) : _s.setScalar(s));
  const uBio = { value: 0 }, uMirror = { value: 0 };

  /* ───────── 五站海岸：G.ZONES[10..14] ─────────
     id 是这一站独立的键（路面材质、布景、阳光都照它分），profile 只在呼叫原作地形／撒物件时借给它们认得的 'beach'／'dusk'。 */
  const NEW_ZONES = [
    { id: 'surf', profile: 'beach', name: '破浪浅滩', land: true,
      skyA: '#0a7be8', skyB: '#b5ebff', sun: '#fff4d2', sunI: 3.4, hemi: 1.25,
      fog: '#bfeef7', fogD: 0.0046, deep: '#0268a8', mid: '#0ec4cc', top: '#8ff8e4', glow: 0.14, cau: 0.0, stars: 0,
      sand: '#f6d9a4', road: '#f4ede0', mirror: 0.28, bio: 0, uDuskT: 0, sunDir: [-.38, .86, -.35], visSun: [-.36, .48, -.80] },
    { id: 'tide', profile: 'beach', name: '潮间镜沙', land: true,
      skyA: '#1c76e8', skyB: '#ffd8be', sun: '#fff3e2', sunI: 3.1, hemi: 1.32,
      fog: '#f2dcd4', fogD: 0.0047, deep: '#0d6f8c', mid: '#28b8b2', top: '#b8f6e6', glow: 0.14, cau: 0.0, stars: 0,
      sand: '#f1d3b4', road: '#f5e9dc', mirror: 1.0, bio: 0, uDuskT: 0, sunDir: [-.34, .74, -.48], visSun: [-.30, .40, -.86] },
    { id: 'dune', profile: 'beach', name: '椰影金沙', land: true,
      skyA: '#0d68dc', skyB: '#ffd993', sun: '#ffd98e', sunI: 3.3, hemi: 1.16,
      fog: '#f6dfb2', fogD: 0.0047, deep: '#034f96', mid: '#10a8b4', top: '#7ef0dc', glow: 0.18, cau: 0.0, stars: 0,
      sand: '#f3c879', road: '#f4e2be', mirror: 0, bio: 0, uDuskT: 0, sunDir: [-.52, .64, -.48], visSun: [-.46, .30, -.83] },
    { id: 'pier', profile: 'dusk', name: '夕照渔港', land: true,
      skyA: '#38267e', skyB: '#ff9450', sun: '#ff8c44', sunI: 3.0, hemi: 0.9,
      fog: '#e87d6c', fogD: 0.0055, deep: '#3c3670', mid: '#8a5484', top: '#ffb478', glow: 1.15, cau: 0.0, stars: 0.38,
      sand: '#e8a878', road: '#ffffff', mirror: 0, bio: 0, uDuskT: 1, sunDir: [.36, .46, -.81], visSun: [.30, .105, -.95] },
    { id: 'glow', profile: 'beach', name: '蓝眼泪海', land: true,
      skyA: '#020818', skyB: '#0c2f5c', sun: '#a8dcff', sunI: 1.05, hemi: 0.62,
      fog: '#072240', fogD: 0.0052, deep: '#020f24', mid: '#053459', top: '#25e6ff', glow: 2.0, cau: 0.0, stars: 1,
      sand: '#7d90a8', road: '#9ab4cc', mirror: 0.45, bio: 1, uDuskT: 0, sunDir: [-.32, .78, -.44], visSun: [-.34, .46, -.82] },
  ];
  for (const z of NEW_ZONES) if (!G.ZONES.some(q => q.id === z.id)) G.ZONES.push(z);
  const zi = id => G.ZONES.findIndex(q => q.id === id);

  const B = G.LOOK.beach, Dk = G.LOOK.dusk;
  G.LOOK.surf = { ...B };
  G.LOOK.tide = { J: ['parasol', 'rock', 'crate'], JJ: ['column', 'jetlow'], R: ['netbar'], RR: ['netbar', 'flyfish'], X: ['parasol', 'rock'] };
  G.LOOK.dune = { J: ['sandcastle', 'parasol', 'crate'], JJ: ['column', 'jetlow'], R: ['netbar'], RR: ['netbar', 'flyfish'], X: ['parasol', 'rock'] };
  G.LOOK.pier = { ...Dk };
  G.LOOK.glow = { J: ['sandcastle', 'crate'], JJ: ['column', 'jetlow'], R: ['netbar'], RR: ['netbar', 'flyfish'], X: ['parasol', 'rock'] };

  const WD = G.WORLD_DECOR;
  WD.surf = { ...WD.beach, side: [['oats', 4.5, .8, 1.35], ['shells', 3.2, .8, 1.25], ['star', 2.2, .8, 1.2], ['drift', 1.2, .8, 1.15], ['castlet', 1.3, .85, 1.15], ['ball', 1.2, .85, 1.1], ['ring', 1.1, .85, 1.1], ['surf', 1.0, .9, 1.1], ['seaglass', 1.5, .8, 1.2]], over: ['palmgate', 'pennants', 'palmgate'], n: .52 };
  WD.tide = { ...WD.beach, side: [['oats', 2.6, .8, 1.25], ['shells', 3.2, .8, 1.25], ['star', 2.0, .8, 1.2], ['drift', 1.0, .8, 1.1], ['ring', 1.0, .85, 1.1], ['seaglass', 3.4, .9, 1.45], ['mirrorpool', 1.3, .85, 1.2]], over: ['palmgate', 'pennants'], n: .34 };
  WD.dune = { ...WD.beach, side: [['pampas', 6.5, .85, 1.35], ['oats', 3, .8, 1.3], ['blossom', 4, .8, 1.3], ['shells', 1.8, .8, 1.2], ['drift', 1.4, .8, 1.15], ['surf', 1.0, .9, 1.1]], over: ['palmgate', 'pennants', 'palmgate'], n: .72 };
  WD.pier = { ...WD.dusk, over: ['lightgate', 'lightweb', 'lightgate'] };
  WD.glow = { ...WD.beach, side: [['biostone', 4.6, .85, 1.35], ['shells', 1.4, .8, 1.1], ['drift', 1.0, .8, 1.1], ['biocoral', 2.6, .85, 1.35]], over: ['biogate', 'lightweb', 'biogate'], n: .58 };

  G.AUDIO_KIT.push(
    { vol: 0.66, swing: .10, lead: 'mar', twin: ['lute', 0, .32], alt: 'lute', harm: 'mar', comp: 'lute', strum: 1, off: [0, 4, 6, 10, 12, 14], bass: [[0, 0], [6, 7], [8, 12], [14, 7]], sand: 1.5,
      kick: 'X...x...X...x...', clap: '...x..X....x..X.', shake: 'X.xxX.xxX.xxX.xx', wood: '..x..x....x..x..' },
    { vol: 0.62, swing: .12, lead: 'lute', twin: ['bell', 12, .4], alt: 'bell', harm: 'mar', comp: 'lute', strum: 1, off: [4, 6, 12, 14], bass: [[0, 0], [4, 7], [8, 12], [14, 7]], echo: .22,
      kick: 'X......x..X.....', clap: '....x.......x...', shake: 'x.xxx.xxx.xxx.xx', jing: 'x..x..x...x..x.x' },
    { vol: 0.64, swing: .14, lead: 'lute', twin: ['mar', 12, .28], alt: 'mar', harm: 'mar', comp: 'lute', strum: 1, off: [0, 3, 6, 10, 12], bass: [[0, 0], [3, 7], [6, 0], [10, 12]], sand: 1.3, roll: 1,
      kick: 'X...x..XX...x...', clap: '...x..X....x..X.', shake: 'X.xxX.xxX.xxX.xx', tom: '....x.....x...x.' },
    { vol: 0.65, swing: .14, lead: 'lute', alt: 'reed', talk: 1, harm: 'reed', comp: 'mar', off: [3, 6, 11, 14], bass: [[0, 0], [6, 7], [11, 7], [14, 0]], pad: 1, echo: .3, far: 'X..xX.x.X.xxX.X.',
      kick: 'X.....x...X.....', clap: '....x.......x...', shake: 'x.xxx.xxx.xxx.xx' },
    { vol: 0.64, swing: .04, lead: 'ice', twin: ['bell', 12, .38], alt: 'bell', harm: 'syn', comp: 'syn', arp: [0, 2, 4, 1, 3, 5, 2, 4, 5, 3, 1, 4, 2, 0, 2, 4], bass: [[0, 0], [10, 0], [12, 7]], pad: 1, echo: .55, off: [0, 6, 10],
      kick: 'x...x...x...x...', clap: '....X.......X...', shake: '..x...x...x...x.', wood: '......x.......x.' },
  );

  /* ───────── 第 11 章：五个海岸关卡（idx 50–54，原 50 关不动） ───────── */
  G.CHAPTERS.push({ n: 11, zone: zi('surf'), name: '蟹蟹你 · 海岸' });
  const STAGE_DEF = [
    ['破浪上岸', '从碎浪里冲上沙滩！', 680, 13.5, 17.5, .03, .22, 94011, 70, 60, { k: 'whole', n: 0 }],
    ['潮间镜沙', '整片沙地变成天空的镜子', 740, 14, 18.5, .06, .26, 94023, 110, 70, { k: 'mult', n: 5 }],
    ['椰影金沙', '风把芒草吹成了金色的浪', 800, 14.5, 19, .08, .28, 94037, 90, 80, { k: 'near', n: 4 }],
    ['夕照渔港', '沿着灯笼和烟火跑进夕阳', 860, 15, 19.5, .10, .30, 94041, 120, 90, { k: 'fever', n: 2 }],
    ['蓝眼泪海', '每一步都踩出蓝色的星星', 960, 15.5, 20, .12, .32, 94053, 100, 100, { k: 'mult', n: 6 }],
  ];
  STAGE_DEF.forEach(([name, news, len, v0, v1, h0, h1, seed, pr, prize, third], j) => {
    const id = `11-${j + 1}`, idx = 50 + j;
    if (G.STAGES.some(s => s.id === id)) return;
    G.STAGES.push({
      id, idx, ch: 10, n: j + 1, name, xx: true, zone: zi(NEW_ZONES[j].id), mods: j === 1 || j === 3 ? ['gold'] : [],
      boss: false, len, v0, v1, h0, h1, seed, hp: 0, news, prize,
      focus: j === 2 ? ['spring'] : ['surge'],
      has: { whale: false, spring: true, power: true, letter: true, puffer: j >= 1, surge: true, chest: true, slider: j >= 3 },
      goals: [{ k: 'finish', n: 0 }, { k: 'pearls', n: pr }, third],
    });
  });

  /* ───────── 路边小物模型：全部走 Build（纯程式几何 + 顶点色 + fx） ───────── */
  const sph = (r = 1, w = 12, h = 8) => new T.SphereGeometry(r, w, h), cyl = (a, b, h, s = 10, open = false) => new T.CylinderGeometry(a, b, h, s, 1, open), cone = (r, h, s = 8) => new T.ConeGeometry(r, h, s);
  const mix = (a, b, t) => new T.Color().lerpColors(a, b, clamp(t, 0, 1)), lump = M.lump;
  const one = f => { const b = new Build(); f(b); return b.done(); };
  function bladeGeo(h, a) {
    const g = new T.PlaneGeometry(.10, h, 1, 4), A = g.attributes.position;
    for (let i = 0; i < A.count; i++) { const y = A.getY(i) + h / 2, t = y / h; A.setXYZ(i, A.getX(i) * (1 - t * .85) + Math.sin(t * 1.6) * .18 * t, y, 0); }
    g.rotateY(a); g.computeVertexNormals(); return g;
  }
  function starOn(b, x, y, z, r, col, glow = .2) {
    for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; b.add(cone(r * .24, r * .95, 4), { p: [x + Math.sin(a) * r * .38, y, z + Math.cos(a) * r * .38], r: [Math.PI / 2 * Math.cos(a), 0, -Math.PI / 2 * Math.sin(a)], c: col, glow }); }
  }

  const dcPrev = M.decorMore;
  M.decorMore = () => {
    const d = dcPrev ? dcPrev() : {}, R = G.rng(62029);
    d.pampas = one(b => {
      for (let i = 0; i < 8; i++) {
        const a = i * 2.39996 + R() * .4, r = .10 + R() * .26, h = 1.55 + R() * .85, lean = .18 + R() * .26, x = Math.cos(a), z = Math.sin(a);
        const tipX = x * (r + lean), tipZ = z * (r + lean);
        b.add(sweep([[x * r, -.08, z * r], [x * (r + lean * .4), h * .55, z * (r + lean * .4)], [tipX, h, tipZ]], t => .022 * (1 - .4 * t), 6, 4, false), { c: '#bfa056', sway: v => Math.max(0, v.y - .5) * .045 });
        b.add(sph(1, 9, 6), { p: [tipX + x * .05, h + .12, tipZ + z * .05], r: [z * .32, 0, -x * .32], s: [.095, .32, .095], c: ['#c9923e', '#f2cd7e', '#dfa650'], gloss: .12, sway: () => .075 });
      }
      for (let i = 0; i < 6; i++) { const a = i * 1.05; b.add(bladeGeo(.75 + R() * .35, a), { p: [Math.cos(a) * .1, -.05, Math.sin(a) * .1], c: ['#7c7f3a', '#cdb568'], two: true, sway: v => Math.max(0, v.y) * .07 }); }
    });
    d.seaglass = one(b => {
      const cols = ['#8ff0dc', '#4fd2d8', '#ffc76e', '#e8fff8', '#79b8ff'];
      for (let i = 0; i < 9; i++) {
        const a = i * 2.2, r = i ? .22 + R() * .34 : 0;
        b.add(new T.OctahedronGeometry(.16 + R() * .10, 1), { p: [Math.cos(a) * r, .05, Math.sin(a) * r], r: [R(), R() * 3, R()], s: [1.2, .55, 1], c: cols[i % cols.length], gloss: .85, glow: .22 });
      }
    });
    d.mirrorpool = one(b => {
      b.add(cyl(1.55, 1.7, .07, 22), { s: [1.3, 1, .82], p: [0, .02, 0], c: ['#159ab2', '#8feef2'], gloss: 1, glow: .08 });
      b.add(new T.CircleGeometry(1.45, 22).rotateX(-Math.PI / 2), { p: [0, .065, 0], s: [1.3, 1, .82], c: '#bff4f6', gloss: 1 });
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, rr = 1.62 + (R() - .5) * .14; b.add(sph(1, 7, 5), { p: [Math.cos(a) * rr * 1.3, .06, Math.sin(a) * rr * .82], s: [.24 + R() * .08, .14, .20 + R() * .06], c: ['#5d5a52', '#9a8e7c', '#c4b49a'], gloss: .7 }); }
      starOn(b, .5, .08, .35, .24, '#ff6a4a');
    });
    d.blossom = one(b => {
      for (let i = 0; i < 11; i++) {
        const a = i * 2.39996, r = .18 + R() * .62;
        b.add(sph(1, 8, 5), { p: [Math.cos(a) * r, .07, Math.sin(a) * r], s: [.30, .10, .26], c: ['#2f7a3c', '#6ab04c'], sway: () => .015 });
        if (i % 2 === 0 || i === 3) {
          const col = ['#ff6fa8', '#b878ff', '#fff4f8', '#ff8fc0'][(i >> 1) % 4];
          b.add(cone(.13, .18, 9), { p: [Math.cos(a) * r, .20, Math.sin(a) * r], r: [Math.PI + (R() - .5) * .5, 0, (R() - .5) * .5], c: col, two: true, gloss: .3, glow: .12 });
          b.add(sph(.045, 6, 4), { p: [Math.cos(a) * r, .13, Math.sin(a) * r], c: '#ffe066' });
        }
      }
    });
    d.biostone = one(b => {
      for (let i = 0; i < 4; i++) {
        const x = (i - 1.5) * .52 + (R() - .5) * .2, z = (R() - .5) * .7, s = .42 + R() * .26;
        b.add(sph(1, 10, 6), { p: [x, s * .18, z], s: [s, s * .56, s * .85], c: ['#0c1a2e', '#1f446b'], gloss: .65, glow: .12 });
        b.add(new T.TorusGeometry(s * 1.14, .048, 6, 22).rotateX(Math.PI / 2), { p: [x, .055, z], s: [1, 1, .85], c: '#35eeff', glow: 2.1 });
      }
      starOn(b, .35, .06, .72, .22, '#39d8ff', 1.4);
    });
    d.biocoral = one(b => {
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05, h = .55 + R() * .65;
        b.add(sweep([[0, -.05, 0], [Math.cos(a) * .22, h * .55, Math.sin(a) * .22], [Math.cos(a) * .42, h, Math.sin(a) * .42]], t => .065 * (1 - .7 * t), 5, 5), { c: i & 1 ? '#2ad8f0' : '#5c9bff', glow: 2.2 });
      }
      b.add(sph(1, 9, 5), { p: [0, .05, 0], s: [.5, .16, .5], c: '#1d3c58', glow: .5 });
    });
    d.biogate = one(b => {
      for (const s of [-1, 1]) {
        b.add(sweep([[s * 7.4, -1.4, 0], [s * 7.2, 4.2, .2], [s * 6.4, 9.4, 0], [s * 4.8, 10.8, 0]], .24, 12, 7), { c: v => mix(C3('#4a3428'), C3('#9c7a58'), .5 + .5 * lump(v.x * 2, v.y * 3, v.z * 2)) });
        b.add(new T.TorusGeometry(.28, .055, 5, 12), { p: [s * 7.05, 6.5, 0], c: '#4ef0ff', glow: 2.6 });
        b.add(cyl(.012, .012, 1.5, 3), { p: [s * 5.6, 10.1, 0], c: '#1c2c3c' });
        b.add(sph(.24, 10, 8), { p: [s * 5.6, 9.3, 0], s: [1, 1.3, 1], c: s > 0 ? '#4ef4ff' : '#7ca8ff', glow: 3.4 });
      }
      b.add(sweep([[-5.0, 10.8, 0], [0, 11.35, 0], [5.0, 10.8, 0]], .14, 12, 6), { c: '#6e5038' });
      for (let i = -4; i <= 4; i++) {
        const x = i * 1.05, y = 11.3 - .06 * i * i - .45;
        b.add(cyl(.01, .01, .45, 3), { p: [x, y + .25, 0], c: '#1c2c3c' });
        b.add(new T.OctahedronGeometry(.16, 0), { p: [x, y, 0], s: [1, 1.35, 1], c: i % 3 ? '#35f2ff' : '#9effea', glow: 3.2 });
      }
    });
    return d;
  };

  /* ───────── 路面：延用原作 drift 沙吹白纹的做法（串接 patch 的 onBeforeCompile） ───────── */
  function driftRoad(base, key, col, amt, tint = '#ffffff') {
    const mt = P.uber({ vertexColors: false, map: base.map, roughnessMap: base.roughnessMap, roughness: 1, color: tint, envMapIntensity: .6 }, { rim: .1, cau: 0 });
    const old = mt.onBeforeCompile;
    mt.onBeforeCompile = sh => {
      old(sh);
      sh.uniforms.uBio = uBio; sh.uniforms.uMirror = uMirror; sh.uniforms.uSkyB = U.uSkyB;
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', '#include <common>\nuniform float uBio, uMirror; uniform vec3 uSkyB;')
        .replace('#include <map_fragment>', /* glsl */`#include <map_fragment>
          { vec2 p=vWP.xz; float x=vMapUv.x, gr=texture2D(uNoise,p*1.21).b, n=texture2D(uNoise,p*.0385).r*.62+texture2D(uNoise,p*.121+.2).g*.30+gr*.08, e=smoothstep(.16,.02,min(x,1.-x));
            float ln=min(abs(x-.35),abs(x-.65)), q=n+e*.28-.035, lk=mix(.06,1.,smoothstep(.016,.034,ln)); diffuseColor.rgb*=1.-.22*smoothstep(.60,.655,q)*lk; float k=smoothstep(.645,.675,q)*lk; diffuseColor.rgb=mix(diffuseColor.rgb, vec3(${col})*(.86+.30*gr), k*${amt}); }
          { float f=texture2D(uNoise, vWP.xz*.021).r; float wet=uMirror*smoothstep(.35,.7,f); diffuseColor.rgb*=1.-.12*wet; diffuseColor.rgb=mix(diffuseColor.rgb, uSkyB*.55, wet*.16); }`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          { vec4 sp=texture2D(uNoise, vWP.xz*.83); float gl=smoothstep(.86,.97,sp.b); totalEmissiveRadiance += vec3(.08,1.1,2.0)*gl*uBio*1.5; }`);
    };
    mt.customProgramCacheKey = () => 'uber-road-xx-' + key;
    return mt;
  }

  /* ───────── 着色器扩充：沙地镜面水膜 + 蓝眼泪夜光藻；夜空云朵压暗成月光 ───────── */
  function extendShaders(low) {
    const g = L_.mat.ground, orig = g.onBeforeCompile;
    g.onBeforeCompile = sh => {
      orig(sh);
      sh.uniforms.uBio = uBio; sh.uniforms.uMirror = uMirror;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uBio, uMirror;')
        .replace('#include <opaque_fragment>', /* glsl */`
          {
            float dvM = vViewPosition.z, fogK = 1. - fogL(dvM) * .85;
            if (uMirror > .01 && gE > .5) {
              vec2 p = vWP.xz;
              float f = texture2D(uNoise, p * .017 + vec2(.17, .09)).r * .72 + texture2D(uNoise, p * .043 + .31).g * .28;
              float sheet = smoothstep(.485, .515, f);
              float band = smoothstep(.7, 2.2, gE) * (1. - smoothstep(5., 10., gE));
              float m = clamp(max(sheet, band * .55), 0., 1.) * uMirror * fogK;
              vec3 Vv = normalize(cameraPosition - vWP);
              vec3 nn = normalize(vec3((texture2D(uNoise, p * .09).r - .5) * .045, 1., (texture2D(uNoise, p * .09).g - .5) * .045));
              vec3 R = reflect(-Vv, nn);
              float fres = .22 + .78 * pow(1. - clamp(dot(Vv, nn), 0., 1.), 3.);
              vec3 skyR = mix(uSkyB, uSkyA, clamp(R.y * 1.55, 0., 1.));
              vec2 cuv = R.xz / max(R.y, .12) * .07 + uTime * vec2(.0015, .001);
              float cl = texture2D(uNoise, cuv).r * .7 + texture2D(uNoise, cuv * 2.3).g * .3;
              skyR = mix(skyR, mix(uSkyB, vec3(1.12, 1.10, 1.08), .7), smoothstep(.46, .66, cl) * .75);
              float glint = pow(max(dot(R, normalize(uSunV)), 0.), 110.) * 3.5;
              float rim = sheet * (1. - smoothstep(.5, .53, f)) * 0. + (smoothstep(.46, .49, f) - smoothstep(.52, .56, f));
              vec3 wetSand = outgoingLight * vec3(.52, .58, .68);
              vec3 refl = mix(wetSand, skyR * (.93 + .07 * fres), .78 + .20 * fres) + uSun * glint * .55;
              refl *= 1. - clamp(rim, 0., 1.) * .18;
              outgoingLight = mix(outgoingLight, refl, m * .96);
            }
            if (uBio > .01) {
              vec2 p = vWP.xz; float t = uTime;
              vec4 b1 = texture2D(uNoise, p * .031 + t * vec2(.004, .006)), b2 = texture2D(uNoise, p * .19 - t * vec2(.014, .010));
              vec3 cyan = vec3(.04, 1.05, 2.05);
              float amt = 0.;
              if (gE < .6) {
                float dd = max(-gE, 0.), ph = dd / 6.2 + t * .155 + b1.g * 1.9, fr = fract(ph);
                float crest = smoothstep(0., .035, fr) * exp(-fr * 5.2) * smoothstep(1., 2.6, dd) * (1. - smoothstep(9., 20., dd));
                float edge = exp(-dd * .85) * smoothstep(0., .08, dd);
                float speck = smoothstep(.80, .94, b2.b) * (.55 + .45 * sin(t * 4.6 + b2.r * 60.)) * (1. - smoothstep(5., 24., dd));
                amt = crest * .78 * (.55 + .6 * b2.r) + edge * .72 + speck * .42;
              } else {
                float bandK = 1. - smoothstep(10., 30., gE);
                float dots = smoothstep(.84, .95, b2.b) * (.35 + .65 * max(0., sin(t * 3.2 + b2.g * 80.)));
                amt = dots * bandK * .95 + exp(-gE * .55) * .16;
              }
              outgoingLight += cyan * amt * uBio * fogK;
            }
          }
          #include <opaque_fragment>`);
    };
    g.customProgramCacheKey = () => 'uber-land-xx-' + (low ? 'L' : '');

    const sky = L_.mat.sky, rep = (from, to) => { if (!sky.fragmentShader.includes(from)) console.warn('[蟹蟹你] sky pattern missing:', from.slice(0, 32)); sky.fragmentShader = sky.fragmentShader.replace(from, to); };
    rep('uniform sampler2D uCloud;', 'uniform sampler2D uCloud; uniform float uBio;');
    rep('vec3 warm=mix(vec3(1.,.96,.80), vec3(1.25,.62,.26), uDusk);', 'vec3 warm=mix(mix(vec3(1.,.96,.80), vec3(.22,.56,1.05), uBio), vec3(1.25,.62,.26), uDusk);');
    rep('vec3 disc=mix(vec3(3.4,3.1,2.5), mix(vec3(1.35,.30,.07),vec3(1.9,.98,.26),smoothstep(-.10,.09,h-uSunV.y)), uDusk);', 'vec3 disc=mix(mix(vec3(3.4,3.1,2.5), vec3(1.35,2.15,3.0), uBio), mix(vec3(1.35,.30,.07),vec3(1.9,.98,.26),smoothstep(-.10,.09,h-uSunV.y)), uDusk);');
    rep('vec3 lit=mix(vec3(1.10,1.09,1.05), vec3(1.34,.80,.62), uDusk), sh=mix(mix(uSkyB,uSkyA,.42)*.98, mix(uSkyA,vec3(.80,.42,.52),.45), uDusk);', 'vec3 lit=mix(mix(vec3(1.10,1.09,1.05), vec3(.06,.15,.30), uBio), vec3(1.34,.80,.62), uDusk), sh=mix(mix(mix(uSkyB,uSkyA,.42)*.98, vec3(.018,.06,.14), uBio), mix(uSkyA,vec3(.80,.42,.52),.45), uDusk);');
    rep('R=mix(.050,.105,uDusk);', 'R=mix(mix(.050,.135,uBio),.105,uDusk);');
    rep('mix(90.,22.,uDusk)', 'mix(mix(90.,30.,uBio),22.,uDusk)');
    sky.uniforms.uBio = uBio;
  }

  /* ───────── GPU 啦啦队合批（与 beach.js 的 troupe 同格式） ───────── */
  function packTroupe(list) {
    const n = list.reduce((a, q) => a + q[0].n, 0), g = new T.BufferGeometry(), P_ = new Float32Array(n * 3), N_ = new Float32Array(n * 3), C_ = new Float32Array(n * 3), I = new Float32Array(n * 4), A = new Float32Array(n * 4); let k = 0;
    for (const [m, x, y, z, ry, sc, ph] of list) {
      P_.set(m.pos, k * 3); N_.set(m.nor, k * 3); C_.set(m.col, k * 3);
      for (let i = 0; i < m.n; i++) { const j = (k + i) * 4; I[j] = x; I[j + 1] = y; I[j + 2] = z; I[j + 3] = ry; A[j] = m.pt[i]; A[j + 1] = m.w[i]; A[j + 2] = sc; A[j + 3] = ph; }
      k += m.n;
    }
    for (const [name, a, c] of [['position', P_, 3], ['normal', N_, 3], ['color', C_, 3], ['aI', I, 4], ['aA', A, 4]]) g.setAttribute(name, new T.BufferAttribute(a, c));
    return g;
  }

  function makeBioMotes(L, low) {
    const n = low ? 60 : 150, pos = new Float32Array(n * 3), seed = new Float32Array(n * 3), R = G.rng(5150);
    for (let i = 0; i < n; i++) {
      pos.set([(R() - .5) * 52, .4 + R() * 6.5, -R() * L], i * 3);
      seed.set([R() * TAU, .5 + R(), R()], i * 3);
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aS', new T.BufferAttribute(seed, 3));
    g.boundingSphere = new T.Sphere(V(0, 4, -L / 2), L / 2 + 32);
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      uniforms: { uTime: U.uTime, uBio, uPx: L_.uniforms.uPx },
      vertexShader: `attribute vec3 aS; uniform float uTime, uPx, uBio; varying float vA;
        void main(){ float t=uTime*aS.y*.4+aS.x; vec3 p=position+vec3(sin(t)*1.8, sin(t*1.3)*.9, cos(t*.8)*1.8); vec4 mv=viewMatrix*modelMatrix*vec4(p,1.); float d=-mv.z; vA=(.4+.6*max(0.,sin(uTime*2.4+aS.x*7.)))*(1.-smoothstep(12.,75.,d))*uBio; gl_PointSize=uPx*(.0032+.0024*aS.z)*clamp(14./max(d,1.),.4,3.); gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,0.,r)*vA; gl_FragColor=vec4(vec3(.18,1.35,2.2)*a, a); }`,
    });
    mat.customProgramCacheKey = () => 'xx-biomotes';
    return { g, mat };
  }

  /* ───────── 脚印池：密集写入的 InstancedBufferGeometry，关闭时 instanceCount = 0 ───────── */
  function footTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); g.fillStyle = '#fff';
    const dot = (x, y, rx, ry, a) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.ellipse(0, 0, rx, ry, 0, 0, TAU); g.fill(); g.restore(); };
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) dot(64 + s * (22 + i * 11), 84 - i * 22, 6, 12, s * .42);
      dot(64 + s * 20, 22, 9, 11, s * -.25);
    }
    const t = new T.CanvasTexture(c); t.needsUpdate = true; return t;
  }
  function makeFootprints() {
    const N = 260, q = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), g = new T.InstancedBufferGeometry();
    g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
    const aP = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), aQ = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4);
    aP.setUsage(T.DynamicDrawUsage); aQ.setUsage(T.DynamicDrawUsage);
    g.setAttribute('aP', aP); g.setAttribute('aQ', aQ); g.instanceCount = 0;
    const mat = new T.ShaderMaterial({
      transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      uniforms: { uMap: { value: footTexture() }, uFogD: U.uFogD },
      vertexShader: `attribute vec4 aP, aQ; varying vec2 vUv; varying float vA, vB, vD;
        void main(){ vUv=uv; vA=aQ.y; vB=aQ.z; float c=cos(aQ.x), s=sin(aQ.x); vec3 p=position*aP.w; p=vec3(p.x*c-p.z*s, p.y, p.x*s+p.z*c);
          vec4 mv=viewMatrix*modelMatrix*vec4(p+aP.xyz, 1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
      fragmentShader: `uniform sampler2D uMap; uniform float uFogD; varying vec2 vUv; varying float vA, vB, vD;
        void main(){ float a=texture2D(uMap, vUv).a*vA; if(a<.01) discard; float f=exp(-uFogD*uFogD*vD*vD);
          vec3 c=mix(vec3(.26,.17,.09), vec3(.10,1.50,2.6), vB); gl_FragColor=vec4(c, a*mix(.62,.96,vB)*f); }`,
    });
    mat.customProgramCacheKey = () => 'xx-footprints';
    const mesh = new T.Mesh(g, mat); mesh.frustumCulled = false; mesh.renderOrder = 1.4; mesh.visible = false;
    return { N, mesh, g, aP, aQ, list: [], i: 0 };
  }

  /* ───────── 接进 G.LAND 的生命周期 ───────── */
  const origInit = L_.init, origBuild = L_.build, origScatter = L_.scatter, origWarm = L_.warm, origUpdate = L_.update;

  L_.init = w => {
    origInit(w);
    extendShaders(w.opt.low);
    const base = w.mats.road;
    L_.road.surf = driftRoad(base, 'surf', '.88,.68,.42', '.94');
    L_.road.tide = driftRoad(base, 'tide', '.86,.70,.56', '.90', '#f7f3ee');
    L_.road.dune = driftRoad(base, 'dune', '.84,.60,.30', '.95');
    L_.road.pier = L_.road.dusk;
    L_.road.glow = driftRoad(base, 'glow', '.22,.52,.66', '.85', '#c8d8ea');
    L_.xxMotes = makeBioMotes(200, w.opt.low);
    w.__xxFeet = makeFootprints(); w.scene.add(w.__xxFeet.mesh);
  };

  L_.build = view => {
    const z = G.ZONES[view.seg.zone], savedId = z.id, prof = z.profile || savedId;
    if (prof !== savedId) z.id = prof;
    try { origBuild(view); } finally { z.id = savedId; }
  };

  L_.scatter = (view, t) => {
    const z = G.ZONES[view.seg.zone], savedId = z.id, id = view.zone, prof = z.profile || savedId;
    if (prof !== savedId) z.id = prof;
    try { origScatter(view, t); } finally { z.id = savedId; }

    const { seg, w } = view, Q = L_.props, R = G.rng(seg.seed ^ 0x77aa), { S, L } = t, low = w.opt.low, few = low ? .6 : 1;
    const sets = new Map();
    const clear = (x, s, r) => t.near(x, s) > W + r && !t.pits.some(g => s > g.s0 - r - .6 && s < g.s1 + r + .6 && Math.abs(x) < 8 + r) && !t.pools.some(([px, ps]) => Math.hypot(x - px, s - ps) < 3 + r) && !(view.first && s < (t.from > 10 ? 40 : 12));
    const put = (geo, x, s, sc, ry, o = {}) => {
      if (!geo) return;
      const d = t.sd(x, s);
      if (o.sea ? d < -(o.min || 5) && clear(x, s, 1) : d >= (o.min ?? 1.8) && clear(x, s, o.r ?? 1)) {
        if (!sets.has(geo)) sets.set(geo, []);
        sets.get(geo).push(place(x, o.sea ? SEA - .10 : t.y(x, s, d) - .03, -s, ry, sc, o.rx || 0, o.rz || 0));
      }
    };
    const along = (step, f, a0) => { for (let s = (a0 ?? (view.first ? 10 : -4)) + R() * step; s < L + 4; s += step * (.7 + R() * .6) / few) f(s); };
    const M0 = w.models.decor;

    if (id === 'surf') {
      along(22, s => put(M0.surf, -S * (9 + R() * 5), s, .95 + R() * .2, R() * TAU, { r: 1.4 }), 42);
      along(30, s => put(M0.ring, S * (7.6 + R() * 1.2), s, 1, R() * TAU, { r: 1, min: 2.4 }), 42);
      along(14, s => put(M0.seaglass, (R() < .5 ? 1 : -1) * (8.5 + R() * 12), s, 1 + R() * .3, R() * TAU, { r: .8 }), 40);
    } else if (id === 'tide') {
      along(13, s => put(M0.mirrorpool, -S * (8.2 + R() * 18), s, 1.05 + R() * .35, R() * TAU, { r: 2.4, min: 3 }), 8);
      along(10, s => put(M0.seaglass, -S * (6.9 + R() * 9), s, 1 + R() * .35, R() * TAU, { r: .8 }), 8);
      along(26, s => put(M0.mirrorpool, S * (8.8 + R() * 8), s, 1.1, R() * TAU, { r: 2.4, min: 4 }), 8);
    } else if (id === 'dune') {
      along(5.4, s => put(M0.pampas, -S * (7.4 + R() * 26), s, .95 + R() * .4, R() * TAU, { r: .8 }), 6);
      along(9, s => put(M0.blossom, -S * (6.8 + R() * 12), s, 1 + R() * .4, R() * TAU, { r: .9, min: 2.4 }), 6);
      along(16, s => put(M0.pampas, S * (7.4 + R() * 7), s, .85 + R() * .3, R() * TAU, { r: .8, min: 3 }), 6);
      along(38, s => put(Q.palmA, -S * (12 + R() * 12), s, 1.1 + R() * .3, R() * TAU, { r: 1.8, min: 6 }), 8);
    } else if (id === 'pier') {
      along(24, s => put(M0.pile, -S * (8.2 + R() * 1.4), s, 1 + R() * .2, R() * TAU, { r: 1.3 }), 8);
      along(28, s => put(M0.net, S * (7.5 + R() * 1.6), s, 1, R() * TAU, { r: 1.2, min: 2.5 }), 8);
    } else if (id === 'glow') {
      along(7.5, s => put(M0.biostone, S * (5.4 + R() * 3.2), s, .9 + R() * .35, R() * TAU, { r: .7, min: -.6 }), view.first ? 30 : 4);
      along(13, s => put(M0.biocoral, -S * (6.8 + R() * 6), s, 1 + R() * .4, R() * TAU, { r: .8, min: 2.2 }), view.first ? 36 : 4);
      along(18, s => put(M0.biostone, -S * (8.5 + R() * 8), s, .8 + R() * .3, R() * TAU, { r: .8, min: 2.5 }), view.first ? 40 : 6);
    }

    for (const [geo, list] of sets) view.inst(geo, w.mats.matte, list, { recv: !low, cast: !w.opt.phone && geo !== M0.blossom && geo !== M0.seaglass && geo !== M0.biostone });

    if ((id === 'glow' || id === 'surf' || id === 'pier') && L_.pals) {
      const F = L_.pals, set = id === 'surf' ? F.crab : F.night, list = [];
      const step = id === 'glow' ? 8.5 : 15, a0 = view.first ? (id === 'glow' ? 16 : 38) : 8;
      for (let s = a0 + R() * 3, i = 0; s < L - 6; s += step * (.75 + R() * .5) / few, i++) {
        const sd = i & 1 ? 1 : -1, n = 2 + (R() * 3 | 0);
        for (let j = 0; j < n; j++) {
          const x = sd * (6.4 + (j % 2) * 1.05 + R() * .3), ss = s + j * 1.1, d = t.sd(x, ss);
          if (d < 1.5 || !clear(x, ss, .5)) continue;
          list.push([set[(i + j) % 3], x, t.y(x, ss, d) - .02, -ss, Math.sign(-x) * .85, 1.05 + R() * .35, .1 + R() * .9]);
        }
      }
      if (list.length) {
        const g = packTroupe(list); g.boundingSphere = new T.Sphere(V(0, 4, -L / 2), L / 2 + 24);
        view.mesh(g, L_.mat.pals, { own: true });
      }
    }

    if (id === 'glow' && L_.xxMotes) {
      const mm = new T.Points(L_.xxMotes.g, L_.xxMotes.mat);
      mm.renderOrder = 7; mm.scale.z = Math.max(.6, seg.len / 200); mm.visible = uBio.value > .05;
      view.g.add(mm);
      view.live.push({ tick: () => { mm.visible = uBio.value > .05; } });
    }
  };

  L_.warm = (w, on) => {
    origWarm(w, on);
    if (!on) {
      if (w.__xxWarm) { w.scene.remove(w.__xxWarm); w.__xxWarm = null; }
      const f0 = w.__xxFeet;
      if (f0) { f0.g.instanceCount = 0; f0.mesh.visible = false; }
      return;
    }
    const g = w.__xxWarm = new T.Group(), q = w.__xxWarmQ || (w.__xxWarmQ = new T.PlaneGeometry(4, 4).rotateX(-Math.PI / 2));
    for (const m of [L_.road.surf, L_.road.tide, L_.road.dune, L_.road.glow]) { const o = new T.Mesh(q, m); o.position.set(0, 1, -20); g.add(o); }
    const bg = new T.Mesh(w.models.decor.biogate, w.mats.matte); bg.position.set(0, 0, -24); g.add(bg);
    w.scene.add(g);
    const f = w.__xxFeet;
    if (f) {
      f.mesh.visible = true; f.g.instanceCount = 2;
      f.aP.array.set([0, .04, -14, .8, 1, .04, -15, .8]); f.aQ.array.set([0, 1, 1, 0, 0, 1, 1, 0]);
      f.aP.needsUpdate = f.aQ.needsUpdate = true;
    }
  };

  /* ───────── 太阳／月色／镜沙／蓝眼泪强度的逐格过渡，放在 L_.update 之后盖过预设 ───────── */
  const SUN_T = {}, VIS_T = {}, DUSK_T = {};
  for (const z of NEW_ZONES) { SUN_T[z.id] = V(...z.sunDir).normalize(); VIS_T[z.id] = V(...z.visSun).normalize(); DUSK_T[z.id] = z.uDuskT; }
  let feetClock = 0, ringClock = 0, sprayClock = 0;

  L_.update = (w, dt, run, cam) => {
    const snap = L_.seen !== run, X = L_.uniforms, preD = X.uDusk.value, preDir = U.uSunDir.value.clone(), preV = X.uSunV.value.clone();
    origUpdate(w, dt, run, cam);
    const z = G.ZONES[w.goalI];
    if (!z || !z.profile) {
      const kd = 1 - Math.exp(-dt * 2.2); uBio.value += (0 - uBio.value) * kd; uMirror.value += (0 - uMirror.value) * kd;
      if (uBio.value < .002) uBio.value = 0; if (uMirror.value < .002) uMirror.value = 0;
      return;
    }
    const k = snap ? 1 : 1 - Math.exp(-dt * 1.8), kS = snap ? 1 : 1 - Math.exp(-dt * 2.4);
    uBio.value = lerp(uBio.value, z.bio || 0, k);
    uMirror.value = lerp(uMirror.value, z.mirror || 0, k);
    X.uDusk.value = lerp(preD, DUSK_T[z.id] ?? 0, kS);
    U.uSunDir.value.copy(preDir).lerp(SUN_T[z.id], kS).normalize();
    X.uSunV.value.copy(preV).lerp(VIS_T[z.id], kS).normalize();
    w.sun.position.copy(w.sun.target.position).addScaledVector(U.uSunDir.value, 45);
    if (uBio.value > .45) L_.gulls.visible = false;
  };

  /* ───────── World 层：脚印生成／淡出／rebase／清场 ───────── */
  function pushFoot(w, x, z, rot, bio, size = 1.0) {
    const f = w.__xxFeet; if (!f) return;
    let it = f.list.find(o => o.dead);
    if (!it) { if (f.list.length >= f.N) { it = f.list[f.i]; f.i = (f.i + 1) % f.N; } else { it = { i: f.list.length }; f.list.push(it); } }
    Object.assign(it, { x, z, rot, bio, a: 1, size, dead: false });
  }

  const Wp = G.World.prototype, origWUpdate = Wp.update, origWRebase = Wp.rebase, origWClear = Wp.clear;
  Wp.update = function (dt, run, cam, focus) {
    origWUpdate.call(this, dt, run, cam, focus);
    const f = this.__xxFeet; if (!f) return;
    if (this.__xxRun !== run) { this.__xxRun = run; f.list.length = 0; f.i = 0; f.g.instanceCount = 0; f.mesh.visible = false; }
    if (this.__xxWarm) return;
    const z = G.ZONES[this.goalI], bio = uBio.value, isXX = z && !!z.profile;

    if (!this.hold && run && dt > 0 && isXX && run.y < .25) {
      feetClock += dt * Math.max(6, run.v || 12);
      const rx = focus.x, rz = focus.z, yaw = Math.atan2(-focus.dx, -focus.dz), latX = Math.cos(yaw), latZ = -Math.sin(yaw);
      if (feetClock >= 1.05) {
        feetClock %= 1.05;
        const alt = (this.__xxSide = !this.__xxSide) ? 1 : -1, side = alt * .44;
        const back = .45;
        pushFoot(this, rx + latX * side - focus.dx * back, rz + latZ * side - focus.dz * back, yaw + alt * .18, bio, 1.05);
        pushFoot(this, rx - latX * side - focus.dx * (back + .18), rz - latZ * side - focus.dz * (back + .18), yaw - alt * .18, bio, 1.05);
      }
      if (bio > .3) {
        ringClock += dt; if (ringClock > .34) { ringClock = 0; this.ring(rx, .07, rz, '#2cf0ff', 1.9, 0, .5); }
      }
      if ((z.id === 'surf' || z.id === 'tide') && run.s < 42 && run.seg && run.seg.id === 0) {
        sprayClock += dt; if (sprayClock > .11) { sprayClock = 0; this.burst(rx, .06, rz, { n: 6, v: 1.6, up: 2.4, size: .13, life: .45, col: '#eafffb' }); }
      }
      if (z.id === 'glow' && Math.random() < dt * 12) {
        this.burst(rx + (Math.random() - .5) * 3, .25, rz - 2, { n: 2, v: .7, up: 1.4, size: .16, life: .9, col: '#3ff0ff', grav: -1, a: .85 });
      }
    }
    let count = 0, dirty = false;
    for (const o of f.list) {
      if (o.dead) continue;
      if (!this.hold) o.a -= dt * (o.bio > .5 ? .13 : .075);
      if (o.a <= 0) { o.dead = true; continue; }
      const k = count * 4, sc = o.size * (.85 + .15 * Math.min(1, o.a * 4));
      f.aP.array[k] = o.x; f.aP.array[k + 1] = .045; f.aP.array[k + 2] = o.z; f.aP.array[k + 3] = sc;
      f.aQ.array[k] = o.rot; f.aQ.array[k + 1] = Math.min(1, o.a * 1.6); f.aQ.array[k + 2] = o.bio;
      count++; dirty = true;
    }
    f.g.instanceCount = count;
    f.mesh.visible = count > 0;
    if (dirty) { f.aP.needsUpdate = true; f.aQ.needsUpdate = true; }
  };

  Wp.rebase = function (x, z) {
    const r = origWRebase.call(this, x, z);
    if (r) { const f = this.__xxFeet; if (f) for (const o of f.list) { o.x -= r.dx; o.z -= r.dz; } }
    return r;
  };

  Wp.clear = function () {
    origWClear.call(this);
    const f = this.__xxFeet;
    if (f) { f.list.length = 0; f.i = 0; f.g.instanceCount = 0; f.mesh.visible = false; f.aP.needsUpdate = true; }
  };

  /* ───────── 介面接尾：海岸关卡的三颗星、下一关按钮、地图第 11 章可直接点 ───────── */
  const UI = G.UI, origSetSave = UI.prototype.setSave, origWin = UI.prototype.win, origPick = UI.prototype.pick, origDrawMap = UI.prototype.drawMap, origGo = UI.prototype.go;
  const xxRec = save => G.STAGES.find(s => s.xx && !((save.stars[s.id] || [])[0])) || G.stage('11-1');
  let playHTML = '';

  UI.prototype.setSave = function (s) {
    origSetSave.call(this, s);
    const g = G.game, st = g && g.stage && g.stage.xx ? g.stage : xxRec(this.save);
    const el = document.getElementById('next-at');
    if (st && el) el.textContent = st.id;
    document.getElementById('b-start')?.setAttribute('aria-label', st ? `去海边 ${st.id} ${st.name}` : '去海边');
  };

  UI.prototype.pick = function (i, focus, quiet) {
    origPick.call(this, i, focus, quiet);
    const b = document.getElementById('b-play');
    if (!playHTML && b && !b.disabled) playHTML = b.innerHTML;
    const s = G.STAGES[i];
    if (s && s.xx && b) {
      b.disabled = false;
      if (playHTML) b.innerHTML = playHTML;
      b.setAttribute('aria-label', `开跑 ${s.id} ${s.name}`);
      const z = G.ZONES[s.zone], art = document.getElementById('m-pic');
      if (art) art.style.background = z.id === 'glow' ? `radial-gradient(circle at 50% 80%, #1be6ff66, transparent 60%), linear-gradient(#020818, #0c3a6e 58%, #9bc8e8 59%, #4fd8ee)` : `linear-gradient(${z.skyA},${z.skyB} 56%,#f1cd8c 57%,#e5b56d)`;
    }
  };

  UI.prototype.go = function () {
    const s = G.STAGES[this.sel];
    if (s && s.xx) { this.call('play', s.id); return; }
    origGo.call(this);
  };

  UI.prototype.drawMap = function () {
    origDrawMap.call(this);
    const st = document.querySelector('#m-bar .si svg') || document.querySelector('.si');
    const svgS = st ? st.outerHTML : '';
    let sum = 0;
    for (const { b, disc, tri, s } of this.nodes || []) {
      if (!s.xx) continue;
      const got = this.save.stars[s.id] || [], n = got.filter(Boolean).length;
      sum += n;
      b.className = `node ${n === 3 ? 'full' : 'done'}${s.idx === this.sel ? ' sel' : ''}`;
      b.dataset.k = 'xx' + n + got.map(Number).join('');
      disc.textContent = s.n;
      if (tri && svgS) tri.innerHTML = [0, 1, 2].map(i => got[i] ? svgS : svgS.replace('<svg', '<svg opacity=".28"')).join('');
      b.setAttribute('aria-label', `${s.id} ${s.name}，拿到 ${n} 颗星`);
    }
    const ci = G.CHAPTERS.findIndex(c => c.n === 11), c = this.chaps && this.chaps[ci];
    if (c) {
      c.li.classList.remove('dim');
      if (c.cnt) { c.cnt.innerHTML = svgS; c.cnt.append(`${sum}／15`); }
      for (const p of c.road.children) p.classList.remove('off');
    }
  };

  UI.prototype.win = function (r) {
    origWin.call(this, r);
    const s = r.stage;
    if (!s || !s.xx) return;
    const t = document.getElementById('w-title');
    if (t) t.textContent = s.id === '11-5' ? '蟹蟹你！' : s.id === '11-1' ? '上岸了！' : '到下一站！';
    const b = document.getElementById('b-next');
    if (b && s.id === '11-5') {
      const hb = document.getElementById('b-home1');
      if (hb) b.innerHTML = hb.innerHTML;
      b.setAttribute('aria-label', '回标题');
    }
  };

  G.XX = { zones: NEW_ZONES.map(z => z.id), uBio, uMirror, stageIds: STAGE_DEF.map((_, i) => `11-${i + 1}`), xxRec };
})();
