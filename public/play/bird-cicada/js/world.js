'use strict';
/* world.js — 消费 track + run 的 Three.js 3D 世界：天空/光影雾色/路面护坡/五章生态/障碍拾取/Boss 与招式/粒子声浪
   所有世界坐标均通过 track.point(s, x, y) 映射：s 里程、x 横向（右正）、y 距路面高。 */
(() => {
  const { T, TAU, clamp, Build, Strip, uber, shaderMat, OUT } = G.paint;
  const V3 = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
  const C3 = h => new T.Color(h);
  const UP = new T.Vector3(0, 1, 0);
  const _m4 = new T.Matrix4(), _q = new T.Quaternion(), _e = new T.Euler(), _v = new T.Vector3(), _s = new T.Vector3(), _cWarm = new T.Color('#c9ad78');

  const BIOME_DECOR = {
    bamboo: [
      { type: 'bambooNear', step: 8.5, lanes: [[-1, 9.8, 13.4], [1, 9.8, 13.4]], jy: 0, smin: .85, smax: 1.1, shadow: true, alignRoad: true },
      { type: 'fern', step: 2.8, lanes: [[-1, 8.2, 12.2], [1, 8.2, 12.2]], jy: 0, smin: .65, smax: 1.05 },
      { type: 'shoot', step: 7.5, lanes: [[-1, 8.8, 12.8], [1, 8.8, 12.8]], jy: 0, smin: .85, smax: 1.25 },
      { type: 'grove', step: 5.2, lanes: [[-1, 14, 24], [1, 14, 24]], jy: 0, smin: .95, smax: 1.3, shadow: true },
      { type: 'grove', step: 7, lanes: [[-1, 25, 50], [1, 25, 50]], jy: 0, smin: 1.35, smax: 1.95 },
    ],
    lotus: [
      { type: 'reeds', step: 3.8, lanes: [[-1, 9.3, 12.6], [1, 9.3, 12.6]], jy: 0, smin: .8, smax: 1.2 },
      { type: 'lotusLamp', step: 6.5, water: true, lanes: [[-1, 10.4, 17.5], [1, 10.4, 17.5]], jy: .06, smin: 1.25, smax: 1.75 },
      { type: 'lotusPatch', step: 3.0, water: true, lanes: [[-1, 10.4, 55], [1, 10.4, 55]], jy: .04, smin: .85, smax: 1.55 },
      { type: 'pondRock', step: 10.5, water: true, lanes: [[-1, 11.5, 17], [1, 11.5, 17]], jy: -.42, smin: .8, smax: 1.3 },
      { type: 'willow', step: 15, lanes: [[-1, 16, 32], [1, 16, 32]], jy: .05, smin: 1.0, smax: 1.45, shadow: true },
    ],
    rice: [
      { type: 'fence', step: 4.9, lanes: [[-1, 4.95, 4.95], [1, 4.95, 4.95]], jy: 0, smin: 1, smax: 1, alignRoad: true },
      { type: 'sunflower', step: 5.5, lanes: [[-1, 5.6, 8.6], [1, 5.6, 8.6]], jy: 0, smin: .9, smax: 1.3 },
      { type: 'wheat', step: 2.6, lanes: [[-1, 6.6, 38], [1, 6.6, 38]], jy: -.05, smin: 1, smax: 1.5 },
      { type: 'pinwheel', step: 21, lanes: [[-1, 9.5, 18], [1, 9.5, 18]], jy: 0, smin: 1, smax: 1.35, shadow: true },
      { type: 'scarecrowDeco', step: 47, lanes: [[-1, 8, 13], [1, 8, 13]], jy: 0, smin: 1, smax: 1.1 },
    ],
    firefly: [
      { type: 'glowShroom', step: 4.2, lanes: [[-1, 6.4, 10.4], [1, 6.4, 10.4]], jy: 0, smin: .8, smax: 1.25, shadow: true },
      { type: 'crystal', step: 7.2, lanes: [[-1, 7.2, 12], [1, 7.2, 12]], jy: -.1, smin: .8, smax: 1.35 },
      { type: 'runeStone', step: 14, lanes: [[-1, 9.5, 14], [1, 9.5, 14]], jy: 0, smin: .95, smax: 1.3, shadow: true },
      { type: 'fireflyTree', step: 8.5, lanes: [[-1, 14, 30], [1, 14, 30]], jy: 0, smin: 1.0, smax: 1.45, shadow: true },
      { type: 'vineLamp', step: 9, lanes: [[-1, 15, 28], [1, 15, 28]], jy: 0, smin: 1, smax: 1.4 },
    ],
    falls: [
      { type: 'marbleRail', step: 5.4, lanes: [[-1, 4.9, 4.9], [1, 4.9, 4.9]], jy: -.05, smin: 1, smax: 1, alignRoad: true },
      { type: 'cloudPuff', step: 5.5, lanes: [[-1, 8.6, 15], [1, 8.6, 15]], jy: -.7, smin: .9, smax: 1.5 },
      { type: 'flagPole', step: 17, lanes: [[-1, 7.2, 9.0], [1, 7.2, 9.0]], jy: 0, smin: 1, smax: 1.2, shadow: true },
      { type: 'cloudPine', step: 14, lanes: [[-1, 14, 32], [1, 14, 32]], jy: -.6, smin: 1.0, smax: 1.5, shadow: true },
      { type: 'cloudPuff', step: 6, lanes: [[-1, 22, 65], [1, 22, 65]], jy: -2, smin: 1.8, smax: 3.4 },
    ],
  };
  const DECOR_CAP = { grove: 180, bambooNear: 90, fern: 220, shoot: 80, reeds: 180, lotusLamp: 60, lotusPatch: 300, pondRock: 70, willow: 50, fence: 120, sunflower: 110, wheat: 340, pinwheel: 40, scarecrowDeco: 20, glowShroom: 180, crystal: 90, runeStone: 40, fireflyTree: 70, vineLamp: 60, marbleRail: 120, cloudPuff: 140, flagPole: 40, cloudPine: 50 };

  class World {
    constructor(scene, renderer, opt = {}) {
      this.scene = scene; this.renderer = renderer;
      this.zi = 0; this.t = 0; this.shake = 0;
      this.pulse = { gold: 0, danger: 0, flash: 0, speed: 0, wind: 0, cool: 0 };
      this.onBiome = opt.onBiome || null;
      this.roadTimer = 0; this.roadCenter = -999; this.lastDecorKey = '';
      this.zoneCol = {}; this.targetCol = {};
      for (const k of ['deep', 'mid', 'top', 'skyA', 'skyB', 'sun', 'fog']) {
        this.zoneCol[k] = new T.Color(G.ZONES[0][k]); this.targetCol[k] = new T.Color(G.ZONES[0][k]);
      }
      this.fogD = G.ZONES[0].fogD; this.glow = G.ZONES[0].glow; this.cau = G.ZONES[0].cau; this.stars = G.ZONES[0].stars;
      this.sunDir = V3(...G.ZONES[0].sunDir).normalize(); this.targetSunDir = this.sunDir.clone();

      this.root = new T.Group(); scene.add(this.root);
      this.track = opt.track || new G.Track({ mode: 'story', chapter: 0 });
      this.scene.fog = new T.FogExp2(G.ZONES[0].fog, this.fogD);
      this.setBiome(0, true);

      this._setupLights();
      this._setupSky();
      this.skyU.uCloud.value = G.ZONES[this.zi].cloudAmt;
      this._setupMaterials();
      this._setupWorldLayers();
      this._setupPools();
      this._setupBossStage();
      this._setupFX();
      this._setupGodRays();
      this._buildRoad(0, 210, true);
      this._refreshDecor(0, 190, true);
    }

    bindHero(hero) { this.hero = hero; }

    _setupLights() {
      const z = G.ZONES[0];
      this.hemi = new T.HemisphereLight(C3(z.skyB).lerp(C3(z.top), .4), C3(z.mid).lerp(C3('#c9ad78'), .5), z.hemi * .8); this.scene.add(this.hemi);
      this.sun = new T.DirectionalLight(C3(z.sun), z.sunI * .82);
      this.sun.castShadow = true;
      const S = 30;
      this.sun.shadow.camera.left = -S; this.sun.shadow.camera.right = S; this.sun.shadow.camera.top = S; this.sun.shadow.camera.bottom = -S;
      this.sun.shadow.camera.near = 2; this.sun.shadow.camera.far = 150;
      this.sun.shadow.mapSize.set(2048, 2048);
      this.sun.shadow.bias = -0.00045; this.sun.shadow.normalBias = 0.035;
      this.scene.add(this.sun, this.sun.target);

      this.duelLight = new T.PointLight(C3('#ffe3a3'), 0, 32, 1.6); this.scene.add(this.duelLight);

      // 每章一张 PMREM 环境反射（对齐《借殼逃生》bakeEnv 亮度 *0.72，不做二次色调映射）
      const pm = new T.PMREMGenerator(this.renderer), sc = new T.Scene();
      const mat = new T.ShaderMaterial({
        side: T.BackSide, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, c: { value: new T.Color() }, d: { value: new T.Color() }, s: { value: new T.Color() }, sd: { value: new T.Vector3(0, 1, 0) } },
        vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
        fragmentShader: 'varying vec3 v; uniform vec3 a,b,c,d,s,sd; void main(){ vec3 n=normalize(v); float slit=1.-smoothstep(.35,.95,abs(n.x)/(max(n.y,.001)+.15)); vec3 sky=mix(b,a,clamp(n.y,0.,1.)), wall=mix(c,d,smoothstep(-.1,.85,n.y)); vec3 k=n.y<0.? mix(wall*.6,vec3(.55,.47,.34)*.6,smoothstep(0.,-.4,n.y)) : mix(wall,sky,slit); k+=s*pow(max(dot(n,sd),0.),40.)*3.; gl_FragColor=vec4(k*.72,1.); }',
      });
      const ball = new T.Mesh(new T.SphereGeometry(5, 32, 20), mat); sc.add(ball);
      this.envs = G.ZONES.map(zn => {
        const u = mat.uniforms;
        u.a.value.set(zn.skyA); u.b.value.set(zn.skyB); u.c.value.set(zn.deep); u.d.value.set(zn.top); u.s.value.set(zn.sun);
        u.sd.value.set(zn.sunDir[0], zn.sunDir[1], zn.sunDir[2]).normalize();
        return pmTex(pm, sc);
      });
      function pmTex(p, s) { return p.fromScene(s, .03).texture; }
      this.envI = this.zi;
      pm.dispose(); mat.dispose(); ball.geometry.dispose();
      this.scene.environment = this.envs[this.zi];
    }

    _setupSky() {
      this.skyU = { uCloud: { value: G.ZONES[0].cloudAmt } };
      const mat = shaderMat(`varying vec3 vD; void main(){ vD = position; vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_Position.z = gl_Position.w*.99999; }`,
        `varying vec3 vD; uniform float uCloud;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float star(vec2 p){ vec2 i=floor(p), f=fract(p); float h=hash(i); if(h<.982) return 0.; vec2 c=vec2(hash(i+7.1),hash(i+13.3))*.6+.2; float d=length(f-c); return smoothstep(.09,.0,d)*(0.6+0.4*sin(uTime*3.0+h*40.)); }
        void main(){
          vec3 d = normalize(vD);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 col = mix(uSkyB, uSkyA, pow(max(clamp(h*1.25,0.,1.), 1e-4), .62));
          col = mix(col, uFogC, (1. - smoothstep(-.06,.16,d.y))*.85);
          float sd = max(dot(d, normalize(uSunDir)), 1e-4);
          col += uSun * (pow(sd, 7.)*.20 + pow(sd, 60.)*.55 + smoothstep(.9972,.9992,sd)*3.2);
          if(d.y > .02){
            vec2 cuv = d.xz/(d.y+.22)*.42 + vec2(uTime*.004, uTime*.002);
            float n1 = texture2D(uNoise, cuv).r, n2 = texture2D(uNoise, cuv*1.9+.37).g;
            float cl = smoothstep(.56, .80, n1*.65+n2*.45) * smoothstep(.02,.18,d.y) * clamp(uCloud,0.,1.3);
            vec3 cc = mix(uSkyB*1.12, uSun*1.18, .45 + .55*pow(sd,3.));
            col = mix(col, cc, cl*.85);
          }
          if(d.y > .02 && uStars > .001) col += vec3(.85,.95,1.) * star(d.xz/(d.y+.35)*180.) * uStars * 2.2 * smoothstep(.05,.3,d.y);
          gl_FragColor = vec4(col, 1.);
          ${OUT}
        }`, { uniforms: this.skyU, side: T.BackSide, depthWrite: false, depthTest: true });
      this.sky = new T.Mesh(new T.SphereGeometry(880, 32, 20), mat);
      this.sky.renderOrder = -100; this.sky.frustumCulled = false;
      this.scene.add(this.sky);
    }

    _setupMaterials() {
      this.uberMat = G.models.getMat();
      this.roadMats = {}; this.bankMats = {}; this.plazaMats = {};
      for (const z of G.ZONES) {
        const rt = G.tex.roadTextures(z.key);
        this.roadMats[z.key] = uber({
          vertexColors: false, map: rt.color, roughnessMap: rt.rough, roughness: 1.0, metalness: 0,
          color: z.roadTint || '#ded8cc', envMapIntensity: .62,
          ...(rt.emissive ? { emissiveMap: rt.emissive, emissive: new T.Color('#ffffff'), emissiveIntensity: rt.emissiveIntensity || 0 } : {}),
        }, { rim: .1, cau: .5 });
        this.bankMats[z.key] = uber({ vertexColors: false, map: G.tex.bankTexture(z.key), roughness: .95, metalness: 0, color: '#e8e4da', envMapIntensity: .5, side: T.DoubleSide }, { rim: .08, cau: .4 });
        const pt = G.tex.plazaTexture(z.key);
        this.plazaMats[z.key] = uber({ vertexColors: false, map: pt, roughness: .62, metalness: 0, color: z.roadTint || '#ded8cc', envMapIntensity: .62, transparent: true, opacity: .94, polygonOffset: true, polygonOffsetFactor: -2 }, { rim: .08, cau: .45 });
      }
      this.dewMat = uber({ roughness: .22, metalness: .12 }, { rim: .42, cau: .55 });

      // 路侧特征幕墙材质（半透波浪墙 + 高度渐隐 + 雾融合）
      this.curtainMats = {};
      const curtainDefs = {
        mist: { mode: 0, op: .26, col: null },
        water: { mode: 1, op: .24, col: null },
        wheat: { mode: 2, op: .20, col: null },
        spore: { mode: 3, op: .38, col: null },
        falls: { mode: 4, op: .40, col: null },
      };
      for (const [k, def] of Object.entries(curtainDefs)) {
        this.curtainMats[k] = shaderMat(
          `varying vec2 vUv; varying float vD;
           void main(){ vUv = uv; vec3 p = position; float w = sin(uv.y*5.2 + uv.x*9.0 + uTime*1.2)*.85*uv.y + cos(uv.y*9. - uTime*1.7)*.4*uv.y; p.x += w; p.z += w*.6; vec4 mv = modelViewMatrix*vec4(p,1.); vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
          `uniform float uMode, uOp; varying vec2 vUv; varying float vD;
           void main(){
             float u = vUv.x, v = vUv.y;
             float n = texture2D(uNoise, vec2(u*5.5, v*1.2 - uTime*.08)).r;
             float n2 = texture2D(uNoise, vec2(u*14.0 + uTime*.02, v*.7 - uTime*.22)).g;
             float streak = texture2D(uNoise, vec2(u*26.0, v*.35 - uTime*.04)).b;
             vec3 col = mix(uDeep, uMid, smoothstep(0., .65, v + (n-.5)*.35));
             col = mix(col, uTop, smoothstep(.45, 1., n2)*.45);
             float a = uOp;
             if(uMode < .5){ a *= .55 + .75*streak; col = mix(col, uTop, streak*.35); }
             else if(uMode < 1.5){ a *= .6 + .6*n2; col += uTop * pow(max(streak, 0.), 2.)*.55; }
             else if(uMode < 2.5){ a *= .5 + .5*n; }
             else if(uMode < 3.5){ float glowDots = smoothstep(.78, .98, texture2D(uNoise, vec2(u*38.0, v*8.0 - uTime*.5)).b); col += uTop * glowDots * 2.6; a = clamp(a + glowDots*.5, 0., .95); }
             else { a *= .55 + .85*n2; col = mix(col, vec3(1.2,1.25,1.3), streak*.45); }
             a *= smoothstep(0., .09, v) * (1. - smoothstep(.48, 1., v));
             col = mix(col, uFogC, fogK(vD));
             a *= 1. - fogK(vD)*.75;
             gl_FragColor = vec4(col, a);
             ${OUT}
           }`, { uniforms: { uMode: { value: def.mode }, uOp: { value: def.op } }, transparent: true, depthWrite: false, side: T.DoubleSide });
      }

      // 外围地面/水面/云海材质
      this.groundMats = {};
      const gModes = { bamboo: 0, lotus: 1, rice: 2, firefly: 3, falls: 4 };
      for (const [k, gm] of Object.entries(gModes)) {
        this.groundMats[k] = shaderMat(
          `varying vec2 vS; varying float vD; varying vec3 vWP;
           void main(){ vS = uv; vec4 wp = modelMatrix*vec4(position,1.); vWP = wp.xyz; vec4 mv = viewMatrix*wp; vD = -mv.z; gl_Position = projectionMatrix*mv; }`,
          `uniform float uGMode; uniform vec3 uGA, uGB; varying vec2 vS; varying float vD; varying vec3 vWP;
           void main(){
             float ax = abs(vS.x), s = vS.y;
             vec2 p = vec2(ax, s);
             float n1 = texture2D(uNoise, p*vec2(.018,.011)).r;
             float n2 = texture2D(uNoise, p*vec2(.045,.03) + vec2(uTime*.015, -uTime*.02)).g;
             float ca = texture2D(uNoise, p*.06 + vec2(uTime*.02, uTime*.015)).a;
             vec3 col;
             if(uGMode < .5){
               col = mix(uGA, uGB, n1); col = mix(col, uGB*1.3 + vec3(.06,.08,.02), smoothstep(.65,.85,n2)*.3 + ca*.18);
             } else if(uGMode < 1.5){
               vec2 uv1 = p*vec2(.032,.026) + vec2(uTime*.022, -uTime*.03);
               float w1 = texture2D(uNoise, uv1).a, w2 = texture2D(uNoise, uv1*1.6 - vec2(uTime*.018, uTime*.022)).a;
               col = mix(uGA, uGB, n1*.75 + w1*.2);
               col += uTop * pow(max(w1*w2, 1e-4), 1.6)*.55;
               float spark = smoothstep(.58,.88, w1*w2*2.2 + ca*.35);
               col += uSun * spark * .55;
             } else if(uGMode < 2.5){
               float wave = sin(s*.11 - uTime*2.1 + ax*.06 + n1*4.)*.5+.5;
               float rows = sin(ax*4.2 + n1*2.)*.5+.5;
               col = mix(uGA, uGB, clamp(wave*.6 + rows*.25, 0., 1.));
               col = mix(col, uTop*.9, smoothstep(.72,.98,wave)*.38);
             } else if(uGMode < 3.5){
               col = mix(uGA, uGB, n1);
               float mist = smoothstep(.45,.8,n2); col += uGB*mist*.6 + uTop*pow(max(mist, 1e-4),3.)*.25;
               float sp = smoothstep(.86,.99,texture2D(uNoise, p*vec2(.12,.09) - vec2(0., uTime*.07)).b);
               col += uTop * sp * 2.0;
             } else {
               float c1 = texture2D(uNoise, p*vec2(.012,.009) + vec2(uTime*.006, 0.)).r;
               float c2 = texture2D(uNoise, p*vec2(.03,.022) - vec2(uTime*.01, uTime*.004)).g;
               float cloud = smoothstep(.28,.78,c1*.65+c2*.45);
               col = mix(mix(uGA, uGB, c2), vec3(1.02, 1.0, .97), cloud);
               col = mix(col, uSun*1.05, pow(max(cloud, 1e-4),3.)*.22);
             }
             col = mix(col, uFogC, fogK(vD*.92));
             gl_FragColor = vec4(col, 1.);
             ${OUT}
           }`, {
            uniforms: {
              uGMode: { value: gm },
              uGA: { value: C3({ bamboo: '#27553c', lotus: '#123f6c', rice: '#b87f2e', firefly: '#102434', falls: '#b8c8d8' }[k]) },
              uGB: { value: C3({ bamboo: '#568c4e', lotus: '#2a7da8', rice: '#e5b84f', firefly: '#1c4850', falls: '#e8ecf0' }[k]) },
            }, side: T.DoubleSide,
          });
      }

      this.fxBasic = (color, op = 1, additive = true) => new T.MeshBasicMaterial({ color: C3(color), transparent: true, opacity: op, depthWrite: false, blending: additive ? T.AdditiveBlending : T.NormalBlending, side: T.DoubleSide });
    }

    _setupWorldLayers() {
      this.roadGroup = new T.Group(); this.root.add(this.roadGroup);
      this.bankGroup = new T.Group(); this.root.add(this.bankGroup);
      this.staticDetailGroup = new T.Group(); this.root.add(this.staticDetailGroup);
      this.groundGroup = new T.Group(); this.root.add(this.groundGroup);
      this.curtainGroup = new T.Group(); this.root.add(this.curtainGroup);
      this.detailGroup = new T.Group(); this.root.add(this.detailGroup);
      this.archGroup = new T.Group(); this.root.add(this.archGroup);
      this.decorGroup = new T.Group(); this.root.add(this.decorGroup);
      this.obsGroup = new T.Group(); this.root.add(this.obsGroup);
      this.pickGroup = new T.Group(); this.root.add(this.pickGroup);
      this.atkGroup = new T.Group(); this.root.add(this.atkGroup);

      this.archMap = new Map();
      this.obsMap = new Map();
      this.obsFree = {};
      this.pickMap = new Map();
      this.pickFree = {};
      this.atkMap = new Map();

      // 晨露实例化
      this.dewCap = 900;
      this.dewMesh = new T.InstancedMesh(G.models.dewGeometry(), this.dewMat, this.dewCap);
      this.dewMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.dewMesh.frustumCulled = false;
      this.pickGroup.add(this.dewMesh);

      // 装饰实例池
      this.decorMeshes = new Map();
      this.decorCells = new Map();
      for (const [key, layers] of Object.entries(BIOME_DECOR)) {
        for (const L of layers) {
          const dk = L.type + '|' + key;
          if (this.decorMeshes.has(dk)) continue;
          const geo = G.models.makeDecorGeo(L.type, key);
          const im = new T.InstancedMesh(geo, this.uberMat, DECOR_CAP[L.type] || 100);
          im.instanceMatrix.setUsage(T.DynamicDrawUsage);
          im.frustumCulled = false;
          im.castShadow = !!L.shadow; im.receiveShadow = true;
          im.count = 0;
          im.userData.cap = DECOR_CAP[L.type] || 100;
          this.decorGroup.add(im);
          this.decorMeshes.set(dk, im);
        }
      }

      this.curtains = [null, null, null, null];
    }

    _setupPools() { /* pools live on this in ctor via _setupWorldLayers */ }

    _setupBossStage() {
      this.bossObj = null; this.bossId = null;
      this.sealCfg = { dx: 1.77, dy: 1.22, midLift: .55, sideLift: .04, dz: 1.18 };
      this.duelGroup = new T.Group(); this.root.add(this.duelGroup);
      this.duelGroup.visible = false;

      // Boss 脚下魔法阵
      this.magicRingMat = this.fxBasic('#7ff5df', .85);
      this.magicRing = new T.Mesh(new T.RingGeometry(3.6, 4.05, 64).rotateX(-Math.PI / 2), this.magicRingMat);
      this.magicRing2 = new T.Mesh(new T.RingGeometry(2.7, 2.85, 48).rotateX(-Math.PI / 2), this.fxBasic('#ffd257', .7));
      this.duelGroup.add(this.magicRing, this.magicRing2);

      // 5 枚妖印：墨青玉璧底 + 墨边 + 金环 + 立体翡翠印芯（高对比实体质感）
      this.seals = [];
      const backGeo = new T.CylinderGeometry(1.02, 1.02, .16, 40).rotateX(Math.PI / 2);
      const inkRingGeo = new T.TorusGeometry(1.03, .085, 12, 48);
      const goldRingGeo = new T.TorusGeometry(.88, .038, 10, 44);
      const coreGeo = new T.OctahedronGeometry(.56, 0);
      const dotGeo = new T.SphereGeometry(.075, 10, 8);
      for (let i = 0; i < 5; i++) {
        const g = new T.Group();
        const matBack = new T.MeshStandardMaterial({ color: C3('#183f3c'), roughness: .5, metalness: .18 });
        const back = new T.Mesh(backGeo, matBack);
        const matInk = new T.MeshBasicMaterial({ color: C3('#102523') });
        const inkRing = new T.Mesh(inkRingGeo, matInk);
        inkRing.position.z = .02;
        const matRim = new T.MeshStandardMaterial({ color: C3('#ffd257'), emissive: C3('#d98a16'), emissiveIntensity: .35, roughness: .3, metalness: .55 });
        const rim = new T.Mesh(goldRingGeo, matRim);
        rim.position.z = .1;
        const matCore = new T.MeshStandardMaterial({ color: C3('#46f0c8'), emissive: C3('#0fa88a'), emissiveIntensity: .65, roughness: .2, metalness: .15 });
        const core = new T.Mesh(coreGeo, matCore); core.scale.set(1, 1, .48); core.position.z = .24;
        const halo = new T.Mesh(new T.RingGeometry(.95, 1.32, 36), this.fxBasic('#7ff5df', .1));
        // 上下左右四颗金铆钉
        for (let k = 0; k < 4; k++) {
          const a = k * Math.PI / 2 + Math.PI / 4;
          const d = new T.Mesh(dotGeo, matRim);
          d.position.set(Math.cos(a) * .95, Math.sin(a) * .95, .09);
          g.add(d);
        }
        g.add(back, inkRing, rim, halo, core);
        this.duelGroup.add(g);
        this.seals.push({ g, core, rim, halo, back, matBack, matCore, matRim, state: 'idle', pulse: 0 });
      }

      // 蝉鸣音波环池（决斗破印 & KO 用）
      this.sonicRings = [];
      for (let i = 0; i < 10; i++) {
        const m = new T.Mesh(new T.TorusGeometry(1, .035, 8, 64), this.fxBasic('#7ff5df', 0));
        m.visible = false; this.root.add(m);
        this.sonicRings.push({ m, t: 0, dur: 1, r0: 1, r1: 16, active: false, vertical: true });
      }
      this.bossHitT = 0;
    }

    _setupFX() {
      // 粒子池（实例化八面体，每实例颜色）
      this.pCap = 720;
      const pg = new T.OctahedronGeometry(.13, 0);
      this.pMesh = new T.InstancedMesh(pg, new T.MeshBasicMaterial({ color: 0xffffff }), this.pCap);
      this.pMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.pMesh.frustumCulled = false;
      this.pMesh.count = this.pCap;
      this.parts = [];
      const zero = new T.Matrix4().makeScale(0, 0, 0), c = new T.Color('#ffffff');
      for (let i = 0; i < this.pCap; i++) { this.pMesh.setMatrixAt(i, zero); this.pMesh.setColorAt(i, c); }
      this.pCursor = 0;
      this.root.add(this.pMesh);

      // 扩散环池（贴地/空间通用）
      this.rings = [];
      for (let i = 0; i < 18; i++) {
        const m = new T.Mesh(new T.RingGeometry(.86, 1.0, 48).rotateX(-Math.PI / 2), this.fxBasic('#ffffff', 0));
        m.visible = false; m.renderOrder = 6; this.root.add(m);
        this.rings.push({ m, t: 0, dur: .6, r0: 1, r1: 6, active: false });
      }

      // 环境飘浮微粒（GPU 循环跟随镜头，零 CPU）
      const N = 680, pos = new Float32Array(N * 3), seed = new Float32Array(N);
      const R = G.rng(909);
      for (let i = 0; i < N; i++) { pos[i * 3] = (R() - .5) * 90; pos[i * 3 + 1] = R() * 24; pos[i * 3 + 2] = (R() - .5) * 120; seed[i] = R(); }
      const mg = new T.BufferGeometry();
      mg.setAttribute('position', new T.BufferAttribute(pos, 3));
      mg.setAttribute('aSeed', new T.BufferAttribute(seed, 1));
      this.moteU = { uCenter: { value: V3() }, uMode: { value: 0 }, uPix: { value: 1 } };
      const mm = shaderMat(
        `attribute float aSeed; uniform vec3 uCenter; uniform float uMode, uPix; varying float vA; varying float vSeed;
         void main(){
           vSeed = aSeed;
           vec3 box = vec3(90., 24., 120.);
           vec3 p = position;
           float rise = uMode < 2.5 ? -1.2 : (uMode < 3.5 ? 1.1 : .35);
           p.y += uTime * rise * (.5 + aSeed);
           p.x += sin(uTime*.6 + aSeed*30.)*2.2;
           p.z += cos(uTime*.45 + aSeed*19.)*2.0 + uTime*.5;
           p = mod(p - uCenter + box*.5, box) - box*.5 + uCenter;
           vec4 mv = modelViewMatrix * vec4(p, 1.);
           float d = -mv.z;
           vA = smoothstep(1.5, 8., d) * (1. - smoothstep(38., 62., d)) * (.55 + .45*sin(uTime*2.5 + aSeed*50.));
           gl_PointSize = (uMode > 2.5 && uMode < 3.5 ? 110. : 62.) * uPix * (0.5 + aSeed) / max(d, 1.);
           gl_Position = projectionMatrix * mv;
         }`,
        `uniform float uMode; varying float vA; varying float vSeed;
         void main(){
           float r = length(gl_PointCoord - .5)*2.;
           if(r > 1.) discard;
           float a = pow(max(1.-r, 0.), 2.2) * vA;
           vec3 col = uMode < .5 ? mix(uTop, uSun, vSeed) : uMode < 1.5 ? vec3(1.,.78,.4) : uMode < 2.5 ? uSun : uMode < 3.5 ? mix(uTop, vec3(1.,.9,.35), step(.6,vSeed)) : vec3(1.);
           gl_FragColor = vec4(col*1.8, a);
           ${OUT}
         }`, { uniforms: this.moteU, transparent: true, depthWrite: false, blending: T.AdditiveBlending });
      this.motes = new T.Points(mg, mm);
      this.motes.frustumCulled = false; this.motes.renderOrder = 8;
      this.root.add(this.motes);
    }

    _setupGodRays() {
      this.rayGroup = new T.Group(); this.root.add(this.rayGroup);
      this.rayMat = shaderMat(`varying vec2 vUv; varying float vD; void main(){ vUv=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`,
        `varying vec2 vUv; varying float vD; void main(){ float x = max(0., sin(clamp(vUv.x, 0., 1.)*3.14159265)); x = x*x; float y = smoothstep(0., .28, vUv.y)*(1.-smoothstep(.72, 1., vUv.y)); float a = x*y*.10*max(0., 1.-fogK(vD)); gl_FragColor = vec4(uSun*1.4, a); ${OUT} }`,
        { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });
      this.rays = [];
      const R = G.rng(77);
      for (let i = 0; i < 12; i++) {
        const m = new T.Mesh(new T.PlaneGeometry(6 + R() * 7, 80), this.rayMat);
        m.frustumCulled = false; m.renderOrder = 7;
        m.userData = { ds: 12 + i * 12 + R() * 8, x: (i % 2 ? 1 : -1) * (7 + R() * 20), w: .8 + R() * .8 };
        this.rayGroup.add(m); this.rays.push(m);
      }
    }

    setBiome(zi, instant = false) {
      zi = ((zi % G.ZONES.length) + G.ZONES.length) % G.ZONES.length;
      const z = G.ZONES[zi];
      const changed = zi !== this.zi;
      this.zi = zi; this.z = z;
      if (this.skyU) this.skyU.uCloud.value = z.cloudAmt;
      for (const k of ['deep', 'mid', 'top', 'skyA', 'skyB', 'sun', 'fog']) this.targetCol[k].set(z[k]);
      this.targetSunDir.set(z.sunDir[0], z.sunDir[1], z.sunDir[2]).normalize();
      if (instant) {
        for (const k of ['deep', 'mid', 'top', 'skyA', 'skyB', 'sun', 'fog']) this.zoneCol[k].copy(this.targetCol[k]);
        this.fogD = z.fogD; this.glow = z.glow; this.cau = z.cau; this.stars = z.stars;
        this.sunDir.copy(this.targetSunDir);
        if (this.sun) { this.sun.intensity = z.sunI * .82; this.sun.color.set(z.sun); }
        if (this.hemi) { this.hemi.intensity = z.hemi * .8; this.hemi.color.set(z.skyB).lerp(this.zoneCol.top, .4); }
        if (this.envs && this.envs[zi]) { this.scene.environment = this.envs[zi]; this.envI = zi; }
        if (this.scene.fog) { this.scene.fog.color.set(z.fog); this.scene.fog.density = z.fogD; }
      }
      if (changed || instant) {
        if (this.onBiome) this.onBiome(zi, z, changed);
        G.Audio && G.Audio.setBiome && G.Audio.setBiome(zi);
        // 换生态清掉旧生态装饰矩阵缓存
        this.roadCenter = -999;
      }
      return changed;
    }

    /* ---------- 地面高度轮廓（非荷塘为宽浅草滩，荷塘缓坡入水） ---------- */
    _bankY(elev, x, zi = this.zi) {
      const ax = Math.abs(x);
      if (zi === 1) {
        if (ax <= 4.32) return elev + .06;
        return elev + .06 - Math.min(1, (ax - 4.32) / 5.6) * 1.28;
      }
      return elev + .06 - Math.max(0, ax - 4.32) * .012;
    }

    /* ---------- 路面/护坡/地面/幕墙窗口重建 ---------- */
    _clearGroupGeos(g) { for (let i = g.children.length - 1; i >= 0; i--) { const c = g.children[i]; g.remove(c); if (c.geometry) c.geometry.dispose(); } }

    _buildRoad(sA, sB, force = false) {
      const tr = this.track; if (!tr) return;
      tr.ensure(sB + 40);
      const s0 = Math.max(-20, Math.floor(sA)), s1 = Math.ceil(sB);

      // 1) 按生态分组路面顶面
      const keyOf = s => G.ZONES[tr.biomeAt(s)].key;
      const stripByKey = {};
      const DS = 2;
      const segRanges = [];
      let curStart = null;
      const gaps = tr.gaps.slice().sort((a, b) => a.s0 - b.s0);
      for (let s = s0; s < s1; s += .5) {
        const inG = tr.inGap(s);
        if (!inG && curStart === null) curStart = s;
        if ((inG || s + .5 >= s1) && curStart !== null) { segRanges.push([curStart, inG ? s : s + .5]); curStart = null; }
      }
      const pCache = new Map();
      const P = (s, x, dy = 0) => { const k = s.toFixed(2) + '_' + x.toFixed(2) + '_' + dy.toFixed(2); let v = pCache.get(k); if (!v) { v = tr.point(s, x, dy); pCache.set(k, v); } return v; };
      const addQuad = (strip, s0a, s0b, xA0, xA1, y0a, y0b, xB0, xB1, yB0, yB1, uMul = 1, vDiv = 7.2) => {
        const pA0 = P(s0a, xA0, y0a), pA1 = P(s0a, xA1, y0b), pB0 = P(s0b, xB0, yB0), pB1 = P(s0b, xB1, yB1);
        strip.quad([pA0.x, pA0.y, pA0.z], [pA1.x, pA1.y, pA1.z], [pB1.x, pB1.y, pB1.z], [pB0.x, pB0.y, pB0.z],
          [uMul === 1 ? (xA0 + 4) / 8 : xA0 / uMul, s0a / vDiv], [uMul === 1 ? (xA1 + 4) / 8 : xA1 / uMul, s0a / vDiv],
          [uMul === 1 ? (xB1 + 4) / 8 : xB1 / uMul, s0b / vDiv], [uMul === 1 ? (xB0 + 4) / 8 : xB0 / uMul, s0b / vDiv]);
      };

      const bankStrips = {}, skirtB = new Build(), curbB = new Build(), gapB = new Build();
      for (const [a, b] of segRanges) {
        for (let s = a; s < b - .01; s += DS) {
          const sa = s, sb = Math.min(b, s + DS);
          const ka = keyOf(sa + .5), kb = keyOf(sb - .01);
          const k = ka === kb ? ka : ka; // 生态交界落在 640m 整数倍，以段首为准足够平滑
          if (!stripByKey[k]) stripByKey[k] = new Strip();
          addQuad(stripByKey[k], sa, sb, -4, 4, .02, .02, -4, 4, .02, .02);

          const bzi = tr.biomeAt(sa);
          const outX = bzi === 1 ? 10.6 : 16.5, outY = this._bankY(0, outX, bzi);
          for (const sg of [-1, 1]) {
            if (!bankStrips[k]) bankStrips[k] = new Strip();
            // 浅滩护坡（材质贴图）
            const xIn = sg * 4.32, xOut = sg * outX, inY = this._bankY(0, xIn, bzi);
            const pA0 = P(sa, xIn, inY), pA1 = P(sa, xOut, outY), pB0 = P(sb, xIn, inY), pB1 = P(sb, xOut, outY);
            bankStrips[k].quad([pA0.x, pA0.y, pA0.z], [pA1.x, pA1.y, pA1.z], [pB1.x, pB1.y, pB1.z], [pB0.x, pB0.y, pB0.z],
              [0, sa / 8], [1, sa / 8], [1, sb / 8], [0, sb / 8]);
            // 外崖厚侧裙
            const qA = P(sa, xOut, outY), qB = P(sa, xOut, -9.5), qC = P(sb, xOut, -9.5), qD = P(sb, xOut, outY);
            skirtB.add(this._quadGeo(qA, qB, qC, qD), { c: '#3b4d43', two: true });
            // 实体路缘石（高出路面 0.12m 的窄石条）
            const ci0 = P(sa, sg * 4.0, .13), ci1 = P(sa, sg * 4.32, .13), ci2 = P(sb, sg * 4.32, .13), ci3 = P(sb, sg * 4.0, .13);
            const curbCol = G.ROAD_STYLE[k].curb;
            curbB.add(this._quadGeo(ci0, ci1, ci2, ci3), { c: curbCol, gloss: .25 });
            const vi0 = P(sa, sg * 4.0, .13), vi1 = P(sa, sg * 4.0, -.02), vi2 = P(sb, sg * 4.0, -.02), vi3 = P(sb, sg * 4.0, .13);
            curbB.add(this._quadGeo(vi0, vi1, vi2, vi3), { c: curbCol, two: true, gloss: .25 });
          }
        }
      }

      this._clearGroupGeos(this.roadGroup);
      for (const [k, st] of Object.entries(stripByKey)) {
        const m = new T.Mesh(st.done(), this.roadMats[k]); m.receiveShadow = true; this.roadGroup.add(m);
      }
      this._clearGroupGeos(this.bankGroup);
      for (const [k, st] of Object.entries(bankStrips)) {
        const m = new T.Mesh(st.done(), this.bankMats[k]); m.receiveShadow = true; this.bankGroup.add(m);
      }
      if (skirtB.p.length) { const m = new T.Mesh(skirtB.done(), this.uberMat); m.receiveShadow = true; this.bankGroup.add(m); }
      this._clearGroupGeos(this.staticDetailGroup);
      if (curbB.p.length) { const m = new T.Mesh(curbB.done(), this.uberMat); m.receiveShadow = true; this.staticDetailGroup.add(m); }
      this._clearGroupGeos(this.detailGroup);

      // 断崖警示桩 & 红白提示条（独立小几何合并）
      const warnB = new Build();
      for (const g of gaps) {
        if (g.s1 < s0 || g.s0 > s1) continue;
        for (const sg of [-1, 1]) {
          const pA = tr.point(g.s0 - .6, sg * 4.65, 0), pB = tr.point(g.s1 + .6, sg * 4.65, 0);
          for (const p of [pA, pB]) {
            warnB.add(new T.CylinderGeometry(.11, .14, 1.35, 8), { p: [p.x, p.y + .67, p.z], c: '#e8dec2' });
            warnB.add(new T.SphereGeometry(.2, 10, 8), { p: [p.x, p.y + 1.45, p.z], c: '#ff4a2b', glow: 1.6 });
          }
        }
        // 跳台起跳线（发光青金条纹，0.5m 宽贴地）
        const a0 = tr.point(g.s0 - 1.3, -4, .05), a1 = tr.point(g.s0 - 1.3, 4, .05), b0 = tr.point(g.s0 - .55, -4, .05), b1 = tr.point(g.s0 - .55, 4, .05);
        warnB.add(this._quadGeo(a0, a1, b1, b0), { c: '#ffd257', glow: 1.5, two: true });
        // 彼岸落地提示线
        const c0 = tr.point(g.s1 + .6, -4, .05), c1 = tr.point(g.s1 + .6, 4, .05), d0 = tr.point(g.s1 + 1.0, -4, .05), d1 = tr.point(g.s1 + 1.0, 4, .05);
        warnB.add(this._quadGeo(c0, c1, d1, d0), { c: '#7ff5df', glow: 1.3, two: true });
      }
      // Boss 决斗点广场徽记
      for (const st of tr.bossStops) {
        if (st.s < s0 - 10 || st.s > s1 + 10) continue;
        const key = G.ZONES[tr.biomeAt(st.s)].key, p = tr.point(st.s, 0, .035);
        const disc = new T.Mesh(new T.CircleGeometry(3.85, 40).rotateX(-Math.PI / 2), this.plazaMats[key]);
        disc.position.set(p.x, p.y, p.z); disc.rotation.y = p.yawPlusZ;
        disc.userData.isPlaza = true;
        this.detailGroup.add(disc);
      }
      if (warnB.p.length) {
        const m = new T.Mesh(warnB.done(), this.uberMat); this.staticDetailGroup.add(m);
      }
      this._buildBridgePatches(this._lastRun);

      // 外围地面 / 水面 / 云海（按生态分块）
      this._buildGround(s0, s1, P, keyOf);
      // 侧幕墙
      this._buildCurtains(s0, s1, P, keyOf);

      // 牌坊
      const seenArch = new Set();
      for (const a of tr.arches) {
        if (a.s < s0 || a.s > s1) continue;
        seenArch.add(a.s);
        if (!this.archMap.has(a.s)) {
          const key = G.ZONES[a.biome || 0].key;
          const obj = G.models.makeArch(key, a.text || G.ZONES[a.biome || 0].name);
          const p = tr.point(a.s, 0, 0);
          obj.position.set(p.x, p.y, p.z); obj.rotation.y = p.yawPlusZ;
          obj.traverse(o => { if (o.isMesh && o.material === this.uberMat) { o.castShadow = true; o.receiveShadow = true; } });
          this.archGroup.add(obj); this.archMap.set(a.s, obj);
        }
      }
      for (const [s, obj] of this.archMap) if (!seenArch.has(s)) {
        this.archGroup.remove(obj); this.archMap.delete(s);
      }
    }

    _quadGeo(a, b, c, d) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute([a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z], 3));
      g.setAttribute('uv', new T.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1], 2));
      g.computeVertexNormals();
      return g;
    }

    _buildGround(s0, s1, P, keyOf) {
      this._clearGroupGeos(this.groundGroup);
      const byKey = {};
      for (const sg of [-1, 1]) {
        for (let s = s0; s < s1; s += 4) {
          const sb = Math.min(s1, s + 4), k = keyOf(s + 2);
          const xs = k === 'lotus' ? [9.8, 14, 24, 60, 150, 280] : [16.2, 24, 40, 90, 180, 280];
          if (!byKey[k]) byKey[k] = { pos: [], uv: [] };
          const o = byKey[k], ys = k === 'lotus' ? -1.15 : (k === 'falls' ? -3.2 : -0.14);
          const pt = (sa, x) => { const e = P(sa, sg * x, ys); return [e.x, e.y, e.z]; };
          const pushT = (A, B, C, D, ua, ub) => {
            o.pos.push(...A, ...B, ...D, ...B, ...C, ...D);
            o.uv.push(ua[0], s, ub[0], s, ub[0], sb, ua[0], s, ub[0], sb, ua[0], sb);
          };
          for (let j = 0; j < xs.length - 1; j++) {
            const x0 = xs[j], x1 = xs[j + 1];
            pushT(pt(s, x0), pt(s, x1), pt(sb, x1), pt(sb, x0), [sg * x0, 0], [sg * x1, 0]);
          }
        }
      }
      for (const [k, o] of Object.entries(byKey)) {
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(o.pos, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(o.uv, 2));
        g.computeVertexNormals();
        const m = new T.Mesh(g, this.groundMats[k]); m.frustumCulled = false; m.renderOrder = -5;
        this.groundGroup.add(m);
      }
    }

    _buildCurtains(s0, s1, P, keyOf) {
      // 4 个槽位：左内/右内/左外/右外，按可见段生态选材质（跨生态分段绘制为子几何组）
      const specs = [
        { sg: -1, dist: 42, h: 26, map: { bamboo: 'mist', firefly: 'spore' } },
        { sg: 1, dist: 42, h: 26, map: { bamboo: 'mist', firefly: 'spore' } },
        { sg: -1, dist: 85, h: 38, map: { rice: 'wheat', falls: 'falls', lotus: 'water', bamboo: 'mist' } },
        { sg: 1, dist: 85, h: 38, map: { rice: 'wheat', falls: 'falls', lotus: 'water', bamboo: 'mist' } },
      ];
      specs.forEach((sp, idx) => {
        const mesh = this.curtains[idx];
        // 将多生态段作为不同材质子网格挂在一个 Group 替代旧 mesh
        const grp = new T.Group();
        const byMat = {};
        for (let s = s0; s < s1; s += 5) {
          const k = keyOf(s + 2.5), ck = sp.map[k];
          if (!ck) continue;
          const sb = Math.min(s1, s + 5);
          if (!byMat[ck]) byMat[ck] = { pos: [], uv: [], idx: [], rows: 0 };
          const o = byMat[ck], R = 8;
          const base = o.rows * (R + 1);
          for (let j = 0; j <= R; j++) {
            const f = j / R, yOff = -2 + f * sp.h;
            const p0 = P(s, sp.sg * (sp.dist + f * 3), yOff), p1 = P(sb, sp.sg * (sp.dist + f * 3), yOff);
            o.pos.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
            o.uv.push(s * .03, f, sb * .03, f);
          }
          for (let j = 0; j < R; j++) {
            const a = base + j * 2, b = a + 1, c = a + 2, d = a + 3;
            o.idx.push(a, b, c, b, d, c);
          }
          o.rows += R + 1;
        }
        for (const [ck, o] of Object.entries(byMat)) {
          const g = new T.BufferGeometry();
          g.setAttribute('position', new T.Float32BufferAttribute(o.pos, 3));
          g.setAttribute('uv', new T.Float32BufferAttribute(o.uv, 2));
          g.setIndex(o.idx); g.computeVertexNormals();
          const m = new T.Mesh(g, this.curtainMats[ck]); m.frustumCulled = false; m.renderOrder = 2;
          grp.add(m);
        }
        // 替换旧节点（放在 curtainGroup 固定槽位）
        const old = this.curtains[idx];
        if (old) {
          this.curtainGroup.remove(old);
          old.traverse(c => { if (c.geometry) c.geometry.dispose(); });
        }
        grp.userData.slot = idx;
        this.curtainGroup.add(grp);
        this.curtains[idx] = grp;
      });
    }

    /* ---------- 装饰确定性采样 ---------- */
    _ensureDecorCell(ci) {
      if (this.decorCells.has(ci)) return this.decorCells.get(ci);
      const sCell = ci * 120;
      const items = [];
      const R = G.rng(((ci * 73856093) ^ 0x5f3759df) | 0);
      for (const [key, layers] of Object.entries(BIOME_DECOR)) {
        for (const L of layers) {
          for (const [sg, x0, x1] of L.lanes) {
            for (let s = sCell; s < sCell + 120; s += L.step) {
              const ss = s + R() * L.step * .85;
              // 跳过跑道净空（断桥/广场不影响路侧，但 Boss 决斗附近稍微收一下高度不必）
              const x = sg * (x0 + R() * (x1 - x0));
              const scale = L.smin + R() * (L.smax - L.smin);
              const rot = L.alignRoad ? (sg < 0 ? 0 : Math.PI) : R() * TAU;
              items.push({ dk: L.type + '|' + key, s: ss, x, y: L.jy || 0, rot, scale, water: !!L.water, key });
            }
          }
        }
      }
      this.decorCells.set(ci, items);
      if (this.decorCells.size > 40) {
        for (const k of this.decorCells.keys()) { if (Math.abs(k - ci) > 8) this.decorCells.delete(k); }
      }
      return items;
    }

    _refreshDecor(sA, sB) {
      const tr = this.track; if (!tr) return;
      const counts = new Map();
      for (const im of this.decorMeshes.values()) counts.set(im, 0);
      const c0 = Math.floor((sA - 40) / 120), c1 = Math.floor((sB + 30) / 120);
      const items = [];
      for (let ci = c0; ci <= c1; ci++) for (const it of this._ensureDecorCell(ci)) items.push(it);
      items.sort((a, b) => a.s - b.s);

      for (const it of items) {
        if (it.s < sA - 25 || it.s > sB) continue;
        const im = this.decorMeshes.get(it.dk);
        if (!im) continue;
        const n = counts.get(im);
        if (n >= im.userData.cap) continue;
        const trk = tr.biomeAt(it.s);
        if (G.ZONES[trk].key !== it.key) continue;
        const e = tr.point(it.s, it.x, 0);
        const y = it.water ? e.elev - 1.15 + it.y : this._bankY(e.elev, it.x, trk) + it.y;
        _v.set(e.x, y, e.z);
        const yaw = tr.yawPlusZAt(it.s);
        _e.set(0, it.alignRoad ? yaw + (it.x < 0 ? Math.PI / 2 : -Math.PI / 2) : yaw + it.rot, 0);
        _q.setFromEuler(_e);
        _s.setScalar(it.scale);
        _m4.compose(_v, _q, _s);
        im.setMatrixAt(n, _m4);
        counts.set(im, n + 1);
      }
      for (const [im, n] of counts) { im.count = n; im.instanceMatrix.needsUpdate = true; }
    }

    /* ---------- Boss 生命周期 ---------- */
    ensureBoss(id) {
      if (this.bossObj && this.bossId === id) return this.bossObj;
      if (this.bossObj) { this.bossObj.dispose(); this.bossObj = null; }
      this.bossHitT = 0;
      this.bossObj = G.Bosses.create(id);
      this.bossId = id;
      this.scene.add(this.bossObj.group);
      return this.bossObj;
    }
    hideBoss() {
      if (this.bossObj) { this.bossObj.dispose(); this.bossObj = null; this.bossId = null; }
      this.bossHitT = 0;
      this.duelGroup.visible = false;
      for (const s of this.sonicRings) { s.active = false; s.m.visible = false; }
    }

    setDuelMode(on, duelInfo = null) {
      this.duelGroup.visible = !!on;
      if (on && duelInfo && duelInfo.puzzleId) this._lastDuelInfo = duelInfo;
      if (!on) {
        for (const s of this.seals) { s.state = 'idle'; s.pulse = 0; }
      }
    }

    setSealStates(states) {
      for (let i = 0; i < 5; i++) {
        const st = states[i] || 'idle', s = this.seals[i];
        if (s.state !== st) { s.state = st; s.pulse = 1; }
      }
    }

    burstAtTrack(s, x, y, n, palette, opt = {}) {
      const p = this.track.point(s, x, y);
      this.burstWorld(p.x, p.y, p.z, n, palette, opt);
    }

    burstWorld(wx, wy, wz, n, palette, opt = {}) {
      const spread = opt.spread ?? 5, up = opt.up ?? 4, life = opt.life ?? .8, scale = opt.scale ?? 1, grav = opt.grav ?? 12;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, r = (0.3 + Math.random() * .7) * spread;
        this._spawnP(wx + (Math.random() - .5) * (opt.jitter ?? .4), wy + (Math.random() - .5) * (opt.jitter ?? .4), wz + (Math.random() - .5) * (opt.jitter ?? .4),
          Math.cos(a) * r, up * (.4 + Math.random() * .9), Math.sin(a) * r,
          life * (.7 + Math.random() * .6), scale * (.6 + Math.random() * .8), palette[i % palette.length], grav);
      }
    }

    _spawnP(x, y, z, vx, vy, vz, life, scale, color, grav = 12) {
      const i = this.pCursor; this.pCursor = (this.pCursor + 1) % this.pCap;
      this.parts[i] = { x, y, z, vx, vy, vz, t: 0, life, scale, grav, rot: Math.random() * 6 };
      this.pMesh.setColorAt(i, C3(color));
      this.pColorDirty = true;
    }

    ringAt(s, x, y, color = '#7ff5df', r1 = 9, dur = .65) {
      const p = this.track.point(s, x, y);
      const r = this.rings.find(o => !o.active) || this.rings[0];
      r.active = true; r.t = 0; r.dur = dur; r.r0 = .6; r.r1 = r1;
      r.m.material.color.set(color); r.m.material.opacity = .9;
      r.m.position.set(p.x, p.y, p.z); r.m.visible = true;
    }

    sonicWave(color = '#7ff5df', r1 = 26, dur = 1.1, origin = null) {
      const sr = this.sonicRings.find(o => !o.active) || this.sonicRings[0];
      sr.active = true; sr.t = 0; sr.dur = dur; sr.r0 = .8; sr.r1 = r1;
      sr.m.material.color.set(color); sr.m.visible = true;
      if (origin) sr.m.position.copy(origin);
      sr.followHero = !origin;
    }

    /* ---------- 事件响应（特效/震屏/角色动作） ---------- */
    onEvent(ev, run, state = 'run') {
      const H = this.hero;
      const isTitle = state === 'title';
      switch (ev.type) {
        case 'dew':
          if (!isTitle) this.burstAtTrack(ev.s, ev.x, ev.y, 7, ['#ffd257', '#fff6b8', '#8ffff0'], { spread: 2.4, up: 2.4, life: .45, scale: .75, grav: 6 });
          break;
        case 'jump':
          H && H.hop();
          this.ringAt(ev.s, ev.x, ev.y + .08, '#e8fff6', 2.6, .35);
          break;
        case 'flap2':
          H && H.hop();
          if (!isTitle) this.burstAtTrack(ev.s, ev.x, ev.y, 16, ['#e8fff6', '#8fe8ff', '#ffffff'], { spread: 4, up: 2, life: .6, scale: 1.1, grav: 4 });
          this.ringAt(ev.s, ev.x, ev.y + .3, '#8fe8ff', 4, .4);
          break;
        case 'land':
          H && H.land(ev.hard);
          if (ev.hard) this.ringAt(ev.s, ev.x, ev.y + .08, '#ffffff', 4.5, .4);
          break;
        case 'dive':
          this.pulse.wind = Math.min(1, this.pulse.wind + .5);
          break;
        case 'spring':
          H && H.hop();
          G.Audio.sfx('spring');
          this.ringAt(ev.s, ev.x, ev.y + .15, '#8dff8a', 6, .55);
          this.burstAtTrack(ev.s, ev.x, ev.y + .4, 22, ['#8dff8a', '#fff28a', '#ffffff'], { spread: 4, up: 8, life: .8 });
          break;
        case 'ring':
          G.Audio.sfx('ring');
          this.pulse.wind = 1; this.pulse.speed = 1;
          this.ringAt(ev.s, ev.x, ev.y + 1.6, '#6fffe0', 10, .5);
          break;
        case 'smash':
          G.Audio.sfx('smash');
          this.shake = Math.max(this.shake, .35);
          this.burstAtTrack(ev.s, ev.x, ev.y + .8, 28, ['#ff8a3d', '#ffd257', '#ffffff', G.ZONES[this.zi].mid], { spread: 7, up: 6, life: .8, scale: 1.5 });
          this.ringAt(ev.s, ev.x, ev.y, '#ffd257', 8, .45);
          break;
        case 'hitObs':
          this.burstAtTrack(ev.s, ev.x, ev.y + .8, 18, ['#ff5a3c', '#ffffff'], { spread: 5, up: 4, life: .6 });
          break;
        case 'hurt':
        case 'pitfall':
          G.Audio.sfx('hurt');
          this.pulse.danger = 1; this.shake = Math.max(this.shake, .8);
          H && H.land(true);
          break;
        case 'shieldBreak':
          G.Audio.sfx('shield');
          this.ringAt(ev.s, ev.x, ev.y + .8, '#5df2a6', 9, .5);
          this.burstAtTrack(ev.s, ev.x, ev.y + .8, 30, ['#5df2a6', '#c8ffe8'], { spread: 6, up: 5 });
          break;
        case 'power':
          G.Audio.sfx('power');
          this.burstAtTrack(ev.s, ev.x, ev.y, 26, ['#5df2a6', '#ffd257', '#6fffe0'], { spread: 5, up: 6, life: .9 });
          break;
        case 'char':
          G.Audio.sfx('char', (ev.count - 1) % 4);
          this.burstAtTrack(ev.s, ev.x, ev.y, 30, ['#ffd257', '#ff8a3d', '#fff6b8'], { spread: 6, up: 7, life: 1 });
          break;
        case 'fever':
          G.Audio.sfx('fever');
          this.pulse.gold = 1; this.pulse.flash = .5;
          this.hero && this.hero.sing(1.4);
          this.burstAtTrack(run.s, run.x, run.y + 1, 60, ['#ffd257', '#ff7a2e', '#8ffff0', '#fff6b8'], { spread: 10, up: 10, life: 1.4, scale: 1.4 });
          break;
        case 'bossWarn':
          G.Audio.sfx('warn');
          break;
        case 'bossAttack':
          G.Audio.sfx('duel');
          break;
        case 'strikeHit':
          this.burstAtTrack(ev.s, ev.x, .4, 38, ['#ff5a2b', '#ffb52e', '#fff1b8'], { spread: 7, up: 10, life: .85, scale: 1.6 });
          this.ringAt(ev.s, ev.x, .12, '#ff6a3c', 6, .45);
          if (Math.abs(ev.s - run.s) < 30) this.shake = Math.max(this.shake, .35);
          break;
        case 'bladeGo':
          this.ringAt(ev.s, ev.x, 1, '#6effb0', 5, .35);
          break;
        case 'near':
          G.Audio.sfx('near');
          this.pulse.wind = Math.min(1, this.pulse.wind + .35);
          break;
        case 'comboTier':
          if (ev.tier >= 2) this.burstAtTrack(run.s, run.x, run.y + 1.4, 10 + ev.tier * 4, ['#ffd257', '#8ffff0'], { spread: 4, up: 4, life: .7 });
          break;
      }
    }

    /* ---------- 主更新 ---------- */
    update(dt, run, camera, st = {}) {
      this.track = run ? run.track : this.track;
      if (!this.track) return;
      const tr = this.track;
      this.t += dt;
      G.U.uTime.value = this.t;

      const mode = st.mode || 'run';
      const isTitle = mode === 'title';
      const isDuel = mode === 'duel' || mode === 'ko';
      const refS = run ? run.s : 0;
      this._lastRun = run; this._camPos = camera ? camera.position : null;

      // 生态推进
      const zi = tr.biomeAt(isTitle ? refS + 20 : refS);
      if (zi !== this.zi) this.setBiome(zi);

      // 颜色/雾/光照平滑过渡
      const kCol = 1 - Math.exp(-dt * 2.4);
      for (const k of ['deep', 'mid', 'top', 'skyA', 'skyB', 'sun', 'fog']) this.zoneCol[k].lerp(this.targetCol[k], kCol);
      this.sunDir.lerp(this.targetSunDir, kCol).normalize();
      const z = G.ZONES[this.zi];
      this.fogD += (z.fogD - this.fogD) * kCol;
      this.glow += (z.glow - this.glow) * kCol;
      this.cau += (z.cau - this.cau) * kCol;
      this.stars += (z.stars - this.stars) * kCol;

      G.U.uDeep.value.copy(this.zoneCol.deep); G.U.uMid.value.copy(this.zoneCol.mid); G.U.uTop.value.copy(this.zoneCol.top);
      G.U.uSkyA.value.copy(this.zoneCol.skyA); G.U.uSkyB.value.copy(this.zoneCol.skyB);
      G.U.uSun.value.copy(this.zoneCol.sun).multiplyScalar(z.sunI / 3); G.U.uFogC.value.copy(this.zoneCol.fog);
      G.U.uFogD.value = this.fogD; G.U.uGlow.value = this.glow; G.U.uCau.value = this.cau; G.U.uStars.value = this.stars;
      G.U.uSunDir.value.copy(this.sunDir);

      this.scene.fog.color.copy(this.zoneCol.fog);
      this.scene.fog.density = this.fogD;
      this.hemi.color.copy(this.zoneCol.skyB).lerp(this.zoneCol.top, .4);
      this.hemi.groundColor.copy(this.zoneCol.mid).lerp(_cWarm, .5);
      this.hemi.intensity += (z.hemi * .8 - this.hemi.intensity) * kCol;
      this.sun.color.copy(this.zoneCol.sun); this.sun.intensity += (z.sunI * .82 - this.sun.intensity) * kCol;
      if (this.envs && this.envI !== this.zi && Math.abs(this.hemi.intensity - z.hemi * .8) < .25) { this.scene.environment = this.envs[this.zi]; this.envI = this.zi; }

      // 鸟位置
      const heroP = tr.point(run ? run.s : 0, run ? run.x : 0, run ? run.y : 0);
      const anchorX = heroP.x, anchorY = heroP.elev, anchorZ = heroP.z;

      this.sun.position.set(anchorX + this.sunDir.x * 72, anchorY + this.sunDir.y * 72, anchorZ + this.sunDir.z * 72);
      this.sun.target.position.set(anchorX, anchorY, anchorZ + 12);
      this.sun.target.updateMatrixWorld();

      if (camera) {
        this.sky.position.copy(camera.position);
        this.moteU.uCenter.value.set(anchorX, anchorY + 6, anchorZ + 30);
        this.moteU.uMode.value = this.zi;
        this.moteU.uPix.value = Math.min(2, this.renderer.getPixelRatio()) * 1.4;
      }

      // 窗口重建
      this.roadTimer -= dt;
      const winA = refS - 46, winB = refS + 190;
      if (this.roadTimer <= 0 || Math.abs(refS - this.roadCenter) > 8 || this._lastBiomeWindow !== zi || this._lastTrackRef !== tr) {
        this.roadTimer = .3; this.roadCenter = refS; this._lastBiomeWindow = zi; this._lastTrackRef = tr;
        this._buildRoad(winA, winB);
        this._refreshDecor(winA, winB);
        this._buildBridgePatches(run);
      }

      // 天光柱跟随
      const showRays = this.zi !== 1 && this.zi !== 3;
      this.rayGroup.visible = showRays;
      if (showRays) {
        const az = camera ? Math.atan2(camera.position.x - anchorX, camera.position.z - anchorZ) : 0;
        for (const r of this.rays) {
          const sPos = refS + r.userData.ds;
          const gp = tr.point(sPos, r.userData.x, 0);
          r.position.set(gp.x + this.sunDir.x * 26, gp.y + this.sunDir.y * 26, gp.z + this.sunDir.z * 26);
          _q.setFromUnitVectors(UP, this.sunDir);
          r.quaternion.copy(_q);
          r.rotateY(az);
          r.scale.x = r.userData.w * (this.zi === 0 ? 1 : .85);
        }
      }

      this._updateObstacles(run, dt);
      this._updatePickups(run, dt);
      this._updateBossAndStage(dt, run, st, heroP);
      this._updateAttacks(dt, run, isDuel || isTitle);
      this._updateFX(dt, run, isTitle);
    }

    _buildBridgePatches(run) {
      for (let i = this.detailGroup.children.length - 1; i >= 0; i--) {
        const c = this.detailGroup.children[i];
        if (c.userData.isBridge) { this.detailGroup.remove(c); c.geometry.dispose(); }
      }
      if (!run || !run.bridges || !run.bridges.length) return;
      const b = new Build(), tr = this.track;
      for (const br of run.bridges) {
        if (br.s1 < run.s - 30 || br.s0 > run.s + 190) continue;
        for (let s = br.s0; s < br.s1; s += .85) {
          const p0 = tr.point(s, 0, .04);
          b.add(new T.BoxGeometry(8.2, .16, .72), { p: [p0.x, p0.y, p0.z], r: [0, p0.yawPlusZ, 0], c: (s * 10 | 0) % 2 ? '#b89058' : '#a67d48' });
        }
      }
      if (b.p.length) { const m = new T.Mesh(b.done(), this.uberMat); m.userData.isBridge = true; m.receiveShadow = true; this.detailGroup.add(m); }
    }

    _updateObstacles(run, dt) {
      if (!run) return;
      const tr = this.track, sA = run.s - 32, sB = run.s + 185;
      const seen = new Set();
      for (const o of tr.obstacles) {
        if (o.s < sA) continue;
        if (o.s > sB) break;
        if (o.kind === 'S' || o.kind === 'B') {
          // 弹簧与风环始终展示（hitDone 弹簧也要显示，只缩小提示）
        } else if (o.dead || o.silentClear) continue;
        seen.add(o.id);
        let mesh = this.obsMap.get(o.id);
        if (!mesh) {
          const key = G.ZONES[tr.biomeAt(o.s)].key;
          const poolKey = o.kind + ':' + key;
          const arr = this.obsFree[poolKey] || (this.obsFree[poolKey] = []);
          mesh = arr.pop();
          if (!mesh) {
            mesh = new T.Mesh(G.models.obsGeo(o.kind, key), this.uberMat);
            mesh.castShadow = o.kind !== 'B'; mesh.receiveShadow = true;
          }
          mesh.userData.poolKey = poolKey;
          this.obsGroup.add(mesh);
          this.obsMap.set(o.id, mesh);
        }
        const p = tr.point(o.s, o.x, 0);
        mesh.position.set(p.x, p.y, p.z);
        mesh.rotation.set(0, p.yawPlusZ, o.kind === 'B' ? this.t * 2.2 : 0);
        if (o.kind === 'S') {
          const sq = o.hitDone ? .65 + .35 * Math.abs(Math.sin(this.t * 6)) : 1 + Math.sin(this.t * 4 + o.id) * .05;
          mesh.scale.set(1, sq, 1);
        } else if (o.kind === 'B') {
          mesh.scale.setScalar(1 + Math.sin(this.t * 5 + o.id) * .05);
        } else mesh.scale.setScalar(1);
      }
      for (const [id, mesh] of this.obsMap) {
        if (seen.has(id)) continue;
        // 被冲刺/护盾击碎的障碍冒碎屑
        const pk = mesh.userData.poolKey;
        if (pk) (this.obsFree[pk] || (this.obsFree[pk] = [])).push(mesh);
        this.obsGroup.remove(mesh);
        this.obsMap.delete(id);
      }
    }

    _updatePickups(run, dt) {
      if (!run) return;
      const tr = this.track, sA = run.s - 12, sB = run.s + 165;
      const magActive = run.magnetT > 0 || run.feverT > 0 || run.dashT > 0;
      let dewN = 0;
      const seen = new Set();
      for (const p of tr.pickups) {
        if (p.s < sA) continue;
        if (p.s > sB) break;
        if (p.dead) continue;
        let ps = p.s, px = p.x, py = p.y;
        if (magActive && (p.kind === 'dew' || p.kind === 'bigdew')) {
          const pull = p.pull || 0, k = pull * pull * (3 - 2 * pull);
          ps += (run.s - ps) * k; px += (run.x - px) * k; py += ((run.y + .65) - py) * k;
        }
        if (p.kind === 'dew') {
          if (dewN >= this.dewCap) continue;
          const bob = Math.sin(this.t * 3.4 + p.id * 1.7) * .1;
          const pos = tr.point(ps, px, py + bob);
          _v.set(pos.x, pos.y, pos.z);
          _e.set(0, pos.yawPlusZ + this.t * 2.2 + p.id, 0);
          _q.setFromEuler(_e);
          const sc = 1.28 + Math.sin(this.t * 4 + p.id) * .08;
          _s.setScalar(sc);
          _m4.compose(_v, _q, _s);
          this.dewMesh.setMatrixAt(dewN++, _m4);
        } else {
          seen.add(p.id);
          let mesh = this.pickMap.get(p.id);
          if (!mesh) {
            const pk = p.kind + ':' + (p.ch || '');
            const arr = this.pickFree[pk] || (this.pickFree[pk] = []);
            mesh = arr.pop() || G.models.makePickup(p.kind, p.ch);
            mesh.userData.poolKey = pk;
            this.pickGroup.add(mesh); this.pickMap.set(p.id, mesh);
          }
          const bob = Math.sin(this.t * 3 + p.id) * .16;
          const pos = tr.point(ps, px, py + bob);
          mesh.position.set(pos.x, pos.y, pos.z);
          mesh.rotation.y = pos.yaw + this.t * 1.6;
          if (mesh.userData.spinRing) { mesh.userData.spinRing.rotation.z = this.t * 3; mesh.userData.spinRing.rotation.x = Math.sin(this.t * 2) * .4; }
        }
      }
      this.dewMesh.count = dewN;
      this.dewMesh.instanceMatrix.needsUpdate = true;
      for (const [id, mesh] of this.pickMap) {
        if (seen.has(id)) continue;
        const pk = mesh.userData.poolKey;
        (this.pickFree[pk] || (this.pickFree[pk] = [])).push(mesh);
        this.pickGroup.remove(mesh); this.pickMap.delete(id);
      }
    }

    _updateBossAndStage(dt, run, st, heroP) {
      const mode = st.mode || 'run';
      const codexPreview = mode === 'title' && !!st.previewBossId;
      this.obsGroup.visible = !codexPreview;
      this.pickGroup.visible = !codexPreview;
      if (mode === 'title') {
        if (st.previewBossId) {
          this.ensureBoss(st.previewBossId);
          const b = this.bossObj, tr = this.track;
          this.bossHitT = 0;
          b.setFlash(false);
          const th = st.codexTargetH || 4.38, mw = st.codexMaxW || 7.5;
          this._codexFit = this._codexFit || {};
          let fit = this._codexFit[b.id];
          if (!fit || fit.th !== th || fit.mw !== mw) {
            const savedPos = b.group.position.clone();
            b.group.position.set(0, 0, 0);
            b.group.scale.set(1, 1, 1);
            b.group.rotation.set(0, 0, 0);
            b.tick(dt, { mode: 'duel' });
            b.group.scale.set(1, 1, 1);
            b.group.rotation.set(0, 0, 0);
            b.group.updateMatrixWorld(true);
            const box = new T.Box3().setFromObject(b.group);
            const sz = new T.Vector3(); box.getSize(sz);
            const s = Math.min(th / Math.max(.8, sz.y), mw / Math.max(.8, sz.x));
            fit = { s, minY: box.min.y, th, mw };
            this._codexFit[b.id] = fit;
            b.group.position.copy(savedPos);
          }
          const bs = st.codexS != null ? st.codexS : (run ? run.s : 0) + 18.17;
          const p = tr.point(bs, st.codexBossX != null ? st.codexBossX : .47, 0);
          b.tick(dt, { mode: 'duel' });
          b.group.scale.multiplyScalar(fit.s);
          b.group.rotation.y = p.yaw + Math.sin(this.t * .7) * .16;
          b.group.position.set(p.x, p.y - fit.minY * fit.s + (st.codexLift != null ? st.codexLift : .12), p.z);
          this.duelGroup.visible = false;
        } else this.hideBoss();
        this.duelLight.intensity = 0;
        return;
      }

      if (mode === 'duel' || mode === 'ko') {
        const bossId = st.bossId || (run.bossActive && run.bossActive.stop.id) || (run.nextBossStop() && run.nextBossStop().id);
        if (!bossId) { this.hideBoss(); return; }
        this.ensureBoss(bossId);
        const b = this.bossObj, tr = this.track;
        const bs = st.duelBossS != null ? st.duelBossS : run.s + 12.5;
        const bx = st.duelBossX ?? -.3;
        const p = tr.point(bs, bx, 0);
        const koT = st.koT || 0;
        // KO 击飞：下压蓄力后挑向画面右侧空处，和左侧青羽、中央「破」字形成三角构图
        const kk = Math.max(0, koT - .22);
        const flyY = koT < .22 ? -Math.sin(koT / .22 * Math.PI) * .32 : Math.sin(Math.min(1, kk / 1.6) * Math.PI) * 4.2;
        const flyS = kk * 1.2;
        const latFly = bx + kk * 5.4;
        const pFly = tr.point(bs + flyS, latFly, 0);
        b.group.position.set(pFly.x, pFly.y + flyY, pFly.z);
        b.group.rotation.y = p.yaw + koT * 6.2;
        this.bossHitT = Math.max(0, this.bossHitT - dt);
        b.setFlash(this.bossHitT > 0);
        b.tick(dt, { mode: mode === 'ko' ? 'ko' : 'duel', hit: this.bossHitT > 0 ? 1 : (st.bossHit || 0), koT });
        const normS = st.duelBossNormH ? st.duelBossNormH / b.height : 1;
        b.group.scale.multiplyScalar(normS);
        const effH = b.height * normS;

        this.duelGroup.visible = true;
        this.magicRing.position.set(p.x, p.y + .06, p.z);
        this.magicRing.rotation.y = this.t * .8;
        this.magicRing2.position.set(p.x, p.y + .08, p.z);
        this.magicRing2.rotation.y = -this.t * 1.2;
        const activeDuel = mode === 'duel';
        this.magicRing.visible = activeDuel; this.magicRing2.visible = activeDuel;
        const sc = this.sealCfg;

        for (let i = 0; i < 5; i++) {
          const s = this.seals[i];
          s.g.visible = activeDuel;
          if (!activeDuel) continue;
          const lx = (i - 2) * sc.dx, ly = effH + sc.dy + (i === 2 ? sc.midLift : (i === 1 || i === 3) ? sc.sideLift : 0);
          const wp = new T.Vector3(lx, ly, sc.dz).applyAxisAngle(UP, p.yaw).add(p);
          s.g.position.set(wp.x, wp.y + Math.sin(this.t * 2.4 + i * 1.2) * .12, wp.z);
          s.pulse = Math.max(0, s.pulse - dt * 3);
          s.g.scale.setScalar(1 + s.pulse * .35);
          s.g.lookAt(this._camPos || wp);
          s.core.rotation.z = this.t * 1.1 + i * 1.256;
          if (s.state === 'pass') {
            s.matCore.color.set('#ffd23f'); s.matCore.emissive.set('#ff9a1f'); s.matCore.emissiveIntensity = 1.35;
            s.matRim.color.set('#ffd257'); s.matRim.emissiveIntensity = .9; s.matBack.color.set('#5a2418');
            s.halo.material.color.set('#ffd257'); s.halo.material.opacity = .32;
          } else if (s.state === 'fail') {
            s.matCore.color.set('#ff7a66'); s.matCore.emissive.set('#e02a1e'); s.matCore.emissiveIntensity = 1.15;
            s.matRim.color.set('#ff8a70'); s.matRim.emissiveIntensity = .5; s.matBack.color.set('#4a1c20');
            s.halo.material.color.set('#ff5a4a'); s.halo.material.opacity = .25;
          } else if (s.state === 'run') {
            const k = .5 + .5 * Math.sin(this.t * 12);
            s.matCore.color.set('#ffffff'); s.matCore.emissive.set('#4df2d8'); s.matCore.emissiveIntensity = .9 + k * 1.2;
            s.matRim.color.set('#fff6d8'); s.matRim.emissiveIntensity = 1.1; s.matBack.color.set('#1d6a60');
            s.halo.material.color.set('#7ff5df'); s.halo.material.opacity = .22 + k * .3;
          } else {
            s.matCore.color.set('#46e6be'); s.matCore.emissive.set('#109c80'); s.matCore.emissiveIntensity = .6;
            s.matRim.color.set('#ffd257'); s.matRim.emissiveIntensity = .35; s.matBack.color.set('#183f3c');
            s.halo.material.color.set('#7ff5df'); s.halo.material.opacity = .08;
          }
        }
        this.duelLight.position.set(b.group.position.x - p.tx * 4.5 + p.rx * 2, b.group.position.y + effH * .7, b.group.position.z - p.tz * 4.5 + p.rz * 2);
        this.duelLight.intensity = activeDuel ? 2.4 + Math.sin(this.t * 4) * .45 : 4.2;
        this.duelLight.color.set(st.koT > 0 ? '#ffd257' : '#ffe8c4');
        this.bossWorldPos = b.group.position.clone().add(new T.Vector3(0, effH * .8, 0));
        return;
      }

      // 跑酷追击 Boss
      this.duelGroup.visible = false;
      this.duelLight.intensity = 0;
      const ba = run && run.bossActive;
      if (ba && !run.dead) {
        this.ensureBoss(ba.stop.id);
        const b = this.bossObj, tr = this.track;
        const bs = ba.bossS || Math.min(ba.stop.s + 8, run.s + 30), bx = ba.bossX ?? 0;
        const p = tr.point(bs, bx, 0);
        b.group.position.set(p.x, p.y + (ba.bossY || 2.9) * .55 + Math.sin(this.t * 2.2) * .25, p.z);
        b.group.rotation.y = p.yaw + Math.sin(this.t * 1.1) * .18;
        this.bossHitT = Math.max(0, this.bossHitT - dt);
        b.setFlash(this.bossHitT > 0);
        b.tick(dt, { mode: 'chase', hit: this.bossHitT > 0 ? .7 : 0 });
        const chaseNS = 4.4 / (b.height || 4.4);
        b.group.scale.multiplyScalar(chaseNS);
        this.bossWorldPos = b.group.position.clone().add(new T.Vector3(0, 4.4 * .75, 0));
      } else {
        this.hideBoss();
      }
    }

    _updateAttacks(dt, run, hideAll) {
      const seen = new Set();
      if (run && !hideAll) {
        for (const a of run.attacks) {
          if (a.dead || a.s < run.s - 15 || a.s > run.s + 110) continue;
          seen.add(a.id);
          let obj = this.atkMap.get(a.id);
          if (!obj) {
            obj = this._makeAttackMesh(a);
            this.atkGroup.add(obj.g);
            this.atkMap.set(a.id, obj);
          }
          this._poseAttack(obj, a, dt);
        }
      }
      for (const [id, obj] of this.atkMap) {
        if (!seen.has(id)) {
          this.atkGroup.remove(obj.g); this.atkMap.delete(id);
          obj.g.traverse(o => { if (o.isMesh) { o.geometry.dispose(); if (o.material) o.material.dispose(); } });
        }
      }
    }

    _makeAttackMesh(a) {
      const g = new T.Group();
      if (a.kind === 'wave') {
        const core = new T.Mesh(new T.BoxGeometry(8.2, .85, .75), new T.MeshBasicMaterial({ color: C3(a.color || '#ff6a3c') }));
        core.position.y = .45;
        const glow = new T.Mesh(new T.BoxGeometry(8.5, 1.35, 1.3), this.fxBasic(a.color || '#ff6a3c', .42));
        glow.position.y = .5;
        const rim = new T.Mesh(new T.TorusGeometry(4.1, .07, 8, 40, Math.PI), this.fxBasic('#fff3c4', .85));
        rim.scale.y = .25; rim.position.y = .9;
        g.add(core, glow, rim);
        return { kind: 'wave', g };
      }
      if (a.kind === 'strike') {
        const disc = new T.Mesh(new T.CircleGeometry(1.85, 36).rotateX(-Math.PI / 2), this.fxBasic(a.color || '#ff5a2b', .28));
        disc.position.y = .05;
        const ring = new T.Mesh(new T.TorusGeometry(1.85, .1, 10, 40).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: C3('#ff3b2e') }));
        ring.position.y = .08;
        const orb = new T.Mesh(new T.SphereGeometry(.62, 18, 14), new T.MeshBasicMaterial({ color: C3('#ff5a2b') }));
        const orbGlow = new T.Mesh(new T.SphereGeometry(1.05, 16, 12), this.fxBasic('#ff9a3c', .45));
        const meteor = new T.Group(); meteor.add(orb, orbGlow);
        const pillar = new T.Mesh(new T.CylinderGeometry(1.7, 1.7, 14, 24, 1, true), this.fxBasic('#ffb52e', .0));
        pillar.position.y = 7;
        g.add(disc, ring, meteor, pillar);
        return { kind: 'strike', g, disc, ring, meteor, pillar };
      }
      // blade
      const warn = new T.Mesh(new T.PlaneGeometry(2.1, 34).rotateX(-Math.PI / 2), this.fxBasic('#6effb0', .22));
      warn.position.y = .05;
      const cres = new T.Mesh(new T.TorusGeometry(1.25, .15, 8, 28, Math.PI * 1.35), new T.MeshBasicMaterial({ color: C3('#6effb0') }));
      cres.position.y = 1.0; cres.rotation.z = -.5;
      const halo = new T.Mesh(new T.TorusGeometry(1.35, .32, 8, 28, Math.PI * 1.35), this.fxBasic('#b8ffe0', .38));
      halo.position.copy(cres.position); halo.rotation.copy(cres.rotation);
      g.add(warn, cres, halo);
      return { kind: 'blade', g, warn, cres, halo };
    }

    _poseAttack(obj, a) {
      const tr = this.track;
      if (obj.kind === 'wave') {
        const p = tr.point(a.s, 0, 0);
        obj.g.position.set(p.x, p.y, p.z); obj.g.rotation.y = p.yawPlusZ;
      } else if (obj.kind === 'strike') {
        const p = tr.point(a.s, a.x, 0);
        obj.g.position.set(p.x, p.y, p.z); obj.g.rotation.y = p.yawPlusZ;
        const prog = clamp(a.t / Math.max(.01, a.warn), 0, 1);
        const blink = .5 + .5 * Math.sin(this.t * (10 + prog * 24));
        obj.disc.material.opacity = .16 + prog * .3 + blink * .15;
        obj.ring.scale.setScalar(.6 + prog * .4 + blink * .06);
        obj.meteor.visible = a.t < a.warn;
        obj.meteor.position.y = Math.max(.5, (1 - prog) * 24);
        obj.meteor.rotation.y = this.t * 9;
        if (a.exploded) {
          const k = clamp((a.t - a.warn) / Math.max(.05, a.blast), 0, 1);
          obj.pillar.material.opacity = (1 - k) * .85;
          obj.pillar.visible = k < 1;
          obj.disc.material.opacity = (1 - k) * .6;
        } else obj.pillar.visible = false;
      } else {
        const p = tr.point(a.s, a.x, 0);
        obj.g.position.set(p.x, p.y, p.z); obj.g.rotation.y = p.yawPlusZ;
        obj.warn.visible = !a.active;
        if (!a.active) obj.warn.position.z = -8; // 预警铺在车道前方
        obj.cres.visible = obj.halo.visible = !!a.active;
        obj.cres.rotation.z = this.t * 14; obj.halo.rotation.z = obj.cres.rotation.z;
      }
    }

    _updateFX(dt, run, isTitle) {
      // 粒子更新
      let any = false;
      for (let i = 0; i < this.pCap; i++) {
        const p = this.parts[i];
        if (!p || p.t >= p.life) continue;
        any = true;
        p.t += dt;
        if (p.t >= p.life) { this.pMesh.setMatrixAt(i, _m4.makeScale(0, 0, 0)); this.parts[i] = null; continue; }
        p.vy -= p.grav * dt;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        const k = 1 - p.t / p.life, sc = p.scale * Math.min(1, k * 2.2);
        _e.set(p.rot + p.t * 6, p.rot * 2 + p.t * 8, 0); _q.setFromEuler(_e);
        _v.set(p.x, p.y, p.z); _s.setScalar(sc);
        _m4.compose(_v, _q, _s);
        this.pMesh.setMatrixAt(i, _m4);
      }
      if (any || this._pWasActive) { this.pMesh.instanceMatrix.needsUpdate = true; if (this.pColorDirty) { this.pMesh.instanceColor.needsUpdate = true; this.pColorDirty = false; } }
      this._pWasActive = any;

      // 地面扩散环
      for (const r of this.rings) {
        if (!r.active) continue;
        r.t += dt;
        const k = r.t / r.dur;
        if (k >= 1) { r.active = false; r.m.visible = false; continue; }
        const rad = r.r0 + (r.r1 - r.r0) * (1 - Math.pow(1 - k, 3));
        r.m.scale.setScalar(rad);
        r.m.material.opacity = (1 - k) * .85;
      }

      // 蝉鸣声波环（纵向朝前传播）
      if (run) {
        for (const sr of this.sonicRings) {
          if (!sr.active) continue;
          sr.t += dt;
          const k = sr.t / sr.dur;
          if (k >= 1) { sr.active = false; sr.m.visible = false; continue; }
          if (sr.followHero) {
            const hp = this.track.point(run.s + sr.t * 14, run.x, run.y + 1.1);
            sr.m.position.set(hp.x, hp.y, hp.z);
            sr.m.rotation.set(0, hp.yaw, 0);
          } else if (this._camPos) {
            sr.m.lookAt(this._camPos);
          }
          const rad = sr.r0 + (sr.r1 - sr.r0) * (1 - Math.pow(1 - k, 2.2));
          sr.m.scale.setScalar(rad);
          sr.m.material.opacity = (1 - k) * (sr.followHero ? .65 : .5);
        }
        // 狂潮持续金粒
        if (run.feverT > 0 && Math.random() < .8) {
          this.burstAtTrack(run.s, run.x, run.y + .8, 3, ['#ffd257', '#ff8a2e', '#8ffff0'], { spread: 4, up: 4, life: .8, grav: 3 });
        }
      }
    }

    bossFlash(duration = .18) { this.bossHitT = Math.max(this.bossHitT, duration); }

    bossHeadPos(out = new T.Vector3()) {
      if (this.bossObj) out.copy(this.bossObj.group.position).add(new T.Vector3(0, this.bossObj.height * 1.05 + 1.2, 0));
      return out;
    }
  }

  G.World = World;
})();
