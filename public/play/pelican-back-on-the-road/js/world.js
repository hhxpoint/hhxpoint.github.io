'use strict';
/* world.js — 海岸弯道世界：天空/太阳/云/星、碧海浪花与太阳碎光 shader、沙滩与路面、按 32m 分块的两侧骑楼椰林与头顶灯串、
   灯塔海岬与帆船海鸥、InstancedMesh 鱼群与海螺、四字金牌、道具对象池、巨浪追击水墙、粒子池与海区颜色平滑过渡。 */
(() => {
  const T = THREE, { shaderMat, OUT, Build, sweep } = G.paint, M = G.Models;
  const C3 = hex => new T.Color(hex), clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const _dummy = new T.Object3D(), _v = new T.Vector3();

  const CHUNK = 32, VIEW_BACK = 70, VIEW_FWD = 360;

  function roadTexture() {
    // 512×2048 对应 8.1m×32m（63px/m × 64px/m，像素正方形），圆章在世界里是正圆
    const t = G.paint.canvas(512, 2048, (g, w, h) => {
      const TEAL = '#146578', CREAM = '#efe4c6';
      g.fillStyle = '#e5d7b4'; g.fillRect(0, 0, w, h);
      const rows = 32, cols = 6, rh = h / rows, cw = w / cols;
      let seed = 11;
      const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
      for (let r = 0; r < rows; r++) {
        const off = (r % 2) * cw * .5;
        for (let c = -1; c <= cols; c++) {
          const tone = 214 + Math.floor(rnd() * 18);
          g.fillStyle = `rgb(${tone + 8},${tone - 3},${tone - 34})`;
          g.fillRect(c * cw + off + 2, r * rh + 2, cw - 4, rh - 4);
        }
      }
      const dotRing = (cx, cy, R, n, dotR) => {
        g.fillStyle = TEAL;
        for (let i = 0; i < n; i++) {
          const a = i / n * Math.PI * 2;
          g.beginPath(); g.arc(cx + Math.cos(a) * R, cy + Math.sin(a) * R, dotR, 0, Math.PI * 2); g.fill();
        }
      };
      for (const side of [0, 1]) {
        const bw = 40, x0 = side ? w - bw : 0;
        g.fillStyle = TEAL; g.fillRect(x0, 0, bw, h);
        g.fillStyle = '#d95335'; g.fillRect(side ? x0 - 5 : bw, 0, 5, h);
        g.fillStyle = CREAM;
        for (let y = 28; y < h; y += 86) {
          g.beginPath(); g.arc(x0 + bw / 2, y, 10, 0, Math.PI * 2); g.fill();
        }
      }
      for (const u of [.358, .642]) {
        g.fillStyle = TEAL; g.fillRect(u * w - 8, 0, 16, h);
        g.fillStyle = CREAM;
        for (let y = 12; y < h; y += 28) {
          g.beginPath(); g.arc(u * w, y, 4.2, 0, Math.PI * 2); g.fill();
        }
      }
      const drawMedallion = (cx, cy, R) => {
        g.save();
        g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2);
        g.fillStyle = CREAM; g.fill();
        g.lineWidth = 13; g.strokeStyle = TEAL; g.stroke();
        dotRing(cx, cy, R - 21, 40, 5.2);
        const rIn = R - 38;
        g.beginPath(); g.arc(cx, cy, rIn, 0, Math.PI * 2);
        g.lineWidth = 6; g.strokeStyle = TEAL; g.stroke();
        g.save();
        g.beginPath(); g.arc(cx, cy, rIn - 3, 0, Math.PI * 2); g.clip();
        g.fillStyle = '#f3ead2'; g.fillRect(cx - rIn, cy - rIn, rIn * 2, rIn * 2);
        const step = 44;
        for (let row = -14; row <= 14; row++) {
          const yy = cy + row * (step * .62), shift = (row & 1) ? step * .5 : 0;
          for (let col = -5; col <= 5; col++) {
            const xx = cx + col * step + shift;
            g.strokeStyle = TEAL; g.lineWidth = 4.2;
            for (let rr = 12; rr <= 38; rr += 8.5) {
              g.beginPath(); g.arc(xx, yy, rr, Math.PI, 0); g.stroke();
            }
          }
        }
        g.restore();
        g.fillStyle = '#c94a30';
        g.beginPath(); g.arc(cx, cy, 8, 0, Math.PI * 2); g.fill();
        g.restore();
      };
      drawMedallion(w * .5, h * .25, 204);
      drawMedallion(w * .5, h * .75, 204);
    });
    t.wrapT = T.RepeatWrapping;
    t.anisotropy = 16;
    t.needsUpdate = true;
    return t;
  }

  class World {
    constructor(renderer, phone = false) {
      this.r = renderer; this.phone = phone;
      this.scene = new T.Scene();
      this.scene.fog = new T.FogExp2('#b8ebe3', .0056);

      this.uberMat = G.paint.uber({ roughness: .78 }, { cau: .55, rim: .45 });
      this.roadMat = new T.MeshStandardMaterial({ map: roadTexture(), roughness: .86, metalness: 0 });
      this.signGeo = new T.PlaneGeometry(3.52, .79);
      this.signMat = new T.MeshStandardMaterial({ map: M.archSignTexture(), roughness: .5, metalness: 0 });

      this._setupLights();
      this._setupSky();
      this._setupSea();

      this.track = new G.Track();
      this.chunks = new Map();
      this._buildQueue = [];

      // 共享道具几何缓存与对象池
      this.obsGeos = {};
      for (const t of ['jump', 'slide', 'block', 'gap', 'crab', 'ramp', 'wind']) this.obsGeos[t] = M.obstacleGeo(t);
      this.pools = {}; this.activeMeshes = new Map();

      // 鱼群与海螺 InstancedMesh
      this.fishIM = new T.InstancedMesh(M.fishGeo(), this.uberMat, 1000);
      this.fishIM.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.fishIM.frustumCulled = false;
      this.scene.add(this.fishIM);
      this.conchIM = new T.InstancedMesh(M.conchGeo(), this.uberMat, 90);
      this.conchIM.instanceMatrix.setUsage(T.DynamicDrawUsage);
      this.conchIM.frustumCulled = false;
      this.scene.add(this.conchIM);

      // 四字金牌池
      this.glyphPool = [];
      this.glyphFaces = G.GLYPHS.map(ch => new T.MeshStandardMaterial({
        map: M.glyphFaceTexture(ch), roughness: .35, metalness: .15,
        emissive: C3('#ffaa22'), emissiveIntensity: .22,
      }));
      this.ringGeo = M.medalRingGeo();
      this.discGeo = new T.CircleGeometry(.52, 32);
      this.backDiscGeo = new T.CircleGeometry(.52, 32).rotateY(Math.PI);

      // 泡泡护盾道具池材质
      this.bubbleItemMat = new T.MeshStandardMaterial({ color: '#8ef2ff', transparent: true, opacity: .42, roughness: .06, metalness: .25, emissive: C3('#40d8ff'), emissiveIntensity: .55 });
      this.bubbleItemCoreGeo = new T.SphereGeometry(.18, 12, 10);
      this.bubbleItemCoreMat = new T.MeshBasicMaterial({ color: C3('#d8ffff').multiplyScalar(1.8) });

      // 帆船、海鸥、灯塔海岬
      this.boats = [];
      const bGeos = [M.boatGeo(0), M.boatGeo(1)];
      const rng = G.rng(991);
      for (let i = 0; i < 24; i++) {
        const mesh = new T.Mesh(bGeos[i % 2], this.uberMat);
        this.scene.add(mesh);
        this.boats.push({ mesh, s: rng() * 400, x: -(26 + rng() * 185), sc: .85 + rng() * .55, ph: rng() * 6.28 });
      }
      this.gulls = [];
      for (let i = 0; i < 12; i++) {
        const g = new T.Group();
        const body = new T.Mesh(new Build().add(new T.ConeGeometry(.09, .48, 6).rotateX(-Math.PI / 2), { c: '#fffaf0' }).done(), this.uberMat);
        const wL = new T.Mesh(new Build().add(new T.BoxGeometry(.62, .025, .16), { p: [-.31, 0, 0], c: '#fbf5ea' }).done(), this.uberMat);
        const wR = new T.Mesh(new Build().add(new T.BoxGeometry(.62, .025, .16), { p: [.31, 0, 0], c: '#fbf5ea' }).done(), this.uberMat);
        g.add(body, wL, wR);
        this.scene.add(g);
        this.gulls.push({ g, wL, wR, s: rng() * 160, off: (rng() - .5) * 50, y: 15 + rng() * 16, ph: rng() * 6.28, sp: .8 + rng() * .5 });
      }
      this.headlands = [];
      const lhGeo = M.lighthouseGeo();
      for (let i = 0; i < 3; i++) {
        const grp = new T.Group();
        const rb = new Build();
        rb.add(new T.ConeGeometry(26, 18, 12, 2), { p: [0, 4, 0], s: [1.2, 1, .85], c: '#7d7a6e', flat: true });
        rb.add(new T.ConeGeometry(18, 12, 10), { p: [4, 9, -4], c: '#3f8f50', flat: true });
        rb.add(new T.ConeGeometry(14, 10, 9), { p: [-8, 8, 6], c: '#4ba35b', flat: true });
        grp.add(new T.Mesh(rb.done(), this.uberMat));
        const lh = new T.Mesh(lhGeo, this.uberMat); lh.position.y = 12.5; grp.add(lh);
        // 旋转光束锥
        const beamMat = new T.MeshBasicMaterial({ color: C3('#fff2b0').multiplyScalar(1.5), transparent: true, opacity: .13, blending: T.AdditiveBlending, depthWrite: false, side: T.DoubleSide });
        const beamGeo = new T.ConeGeometry(7, 65, 16, 1, true); beamGeo.translate(0, -32.5, 0); beamGeo.rotateZ(Math.PI / 2);
        const beam = new T.Mesh(beamGeo, beamMat); beam.position.set(0, 28.3, 0);
        grp.add(beam);
        this.scene.add(grp);
        this.headlands.push({ grp, beam, sOff: i * 520 + 260, lat: -(95 + i * 30) });
      }

      this._setupWaveWalls();
      this._setupParticles();

      // 颜色状态缓存
      this.zc = {};
      for (const k of ['skyA', 'skyB', 'sun', 'fog', 'deep', 'mid', 'top', 'sand', 'road', 'wall', 'roof', 'umbrellaA', 'umbrellaB']) this.zc[k] = C3(G.ZONES[0][k]);
      this.uSunDir = new T.Vector3(-.45, .62, -.64).normalize();
      this.sunDirTarget = new T.Vector3();
      this.heroPos = new T.Vector3();
      this.time = 0;
      this.applyZone(0, 0, 1, true);
    }

    _setupLights() {
      this.hemi = new T.HemisphereLight(C3('#d9f4ee'), C3('#4d8a78'), .85);
      this.scene.add(this.hemi);
      this.sun = new T.DirectionalLight(C3('#fff0cb'), 2.5);
      this.sun.castShadow = true;
      const S = 32;
      this.sun.shadow.camera.left = -S; this.sun.shadow.camera.right = S;
      this.sun.shadow.camera.top = S; this.sun.shadow.camera.bottom = -S;
      this.sun.shadow.camera.near = 2; this.sun.shadow.camera.far = 165;
      this.sun.shadow.mapSize.set(this.phone ? 1024 : 2048, this.phone ? 1024 : 2048);
      this.sun.shadow.bias = -0.00045; this.sun.shadow.normalBias = .035;
      this.scene.add(this.sun, this.sun.target);
      // 角色正面补一点海反光暖光（无阴影，提升正脸与喙层次）
      this.fill = new T.DirectionalLight(C3('#a8f0ff'), .35);
      this.scene.add(this.fill, this.fill.target);

      // 四个海区的 PMREM 环境反射
      const pm = new T.PMREMGenerator(this.r), sc = new T.Scene();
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
        return pm.fromScene(sc, .03).texture;
      });
      pm.dispose(); mat.dispose(); ball.geometry.dispose();
      this.scene.environment = this.envs[0];
      this.envIdx = 0;
    }

    _setupSky() {
      this.skyU = { uCloud: { value: 1.0 } };
      const mat = shaderMat(`varying vec3 vD; void main(){ vD = position; vec4 mv = modelViewMatrix*vec4(position,1.); gl_Position = projectionMatrix*mv; gl_Position.z = gl_Position.w*.99999; }`,
        `varying vec3 vD; uniform float uCloud;
        float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
        float star(vec2 p){ vec2 i=floor(p), f=fract(p); float h=hash(i); if(h<.98) return 0.; vec2 c=vec2(hash(i+7.1),hash(i+13.3))*.6+.2; float d=length(f-c); return smoothstep(.09,.0,d)*(0.6+0.4*sin(uTime*3.0+h*40.)); }
        void main(){
          vec3 d = normalize(vD);
          float h = clamp(d.y, -0.2, 1.0);
          vec3 col = mix(uSkyB, uSkyA, pow(max(clamp(h*1.28,0.,1.), 1e-4), .58));
          col = mix(col, uFogC, (1. - smoothstep(-.05,.15,d.y))*.85);
          float sd = max(dot(d, normalize(uSunDir)), 1e-4);
          col += uSun * (pow(sd, 8.)*.24 + pow(sd, 80.)*.7 + smoothstep(.9976,.9992,sd)*4.2);
          if(d.y > .015){
            vec2 cuv = d.xz/(d.y+.22)*.36 + vec2(uTime*.0045, uTime*.002);
            float n1 = texture2D(uNoise, cuv).r, n2 = texture2D(uNoise, cuv*1.9+.37).g;
            float cl = smoothstep(.55, .79, n1*.65+n2*.45) * smoothstep(.015,.16,d.y) * clamp(uCloud,0.,1.3);
            vec3 cc = mix(uSkyB*1.12, uSun*1.2, .42 + .58*pow(sd,3.));
            col = mix(col, cc, cl*.86);
          }
          if(d.y > .02 && uStars > .001) col += vec3(.85,.95,1.) * star(d.xz/(d.y+.35)*180.) * uStars * 2.2 * smoothstep(.05,.3,d.y);
          gl_FragColor = vec4(col, 1.);
          ${OUT}
        }`, { uniforms: this.skyU, side: T.BackSide, depthWrite: false, depthTest: true });
      this.sky = new T.Mesh(new T.SphereGeometry(950, 32, 20), mat);
      this.sky.renderOrder = -100; this.sky.frustumCulled = false;
      this.scene.add(this.sky);
    }

    _setupSea() {
      this.seaU = { uHeroXZ: { value: new T.Vector2() }, uRightXZ: { value: new T.Vector2(1, 0) } };
      const mat = shaderMat(`varying vec3 vW; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }`,
        `varying vec3 vW; uniform vec2 uHeroXZ, uRightXZ;
        void main(){
          vec2 rel = vW.xz - uHeroXZ;
          float lat = dot(rel, uRightXZ);
          float dist = length(rel);
          // 海面波浪法线：两层滚动噪声微差 + 正弦涌浪
          vec2 p1 = vW.xz*.032 + vec2(uTime*.022, uTime*.016), p2 = vW.xz*.085 - vec2(uTime*.03, uTime*.024);
          float n1 = texture2D(uNoise, p1).r, n2 = texture2D(uNoise, p2).g;
          float nx = (n1-.5)*.85 + sin(vW.x*.42 + uTime*1.7 + vW.z*.11)*.06;
          float nz = (n2-.5)*.85 + cos(vW.z*.5 + uTime*1.4)*.06;
          vec3 N = normalize(vec3(nx, 1., nz));
          vec3 V = normalize(cameraPosition - vW);
          float fres = pow(1.-max(dot(N,V),0.), 4.);
          float shallow = smoothstep(-62., -14., lat);
          vec3 water = mix(uDeep, uMid, shallow);
          water = mix(water, uTop, smoothstep(-20., -12.8, lat)*.75 + n1*.12);
          // 天空反射
          vec3 refl = mix(uSkyB, uSkyA, .45 + .55*fres);
          vec3 col = mix(water, refl, .18 + fres*.48);
          // 太阳/月光碎光航道
          vec3 L = normalize(uSunDir);
          vec3 H = normalize(L + V);
          float spec = pow(max(dot(N,H),0.), 140.)*3.2 + pow(max(dot(N,H),0.), 26.)*.35;
          col += uSun * spec * 1.35;
          // 深海不规则涌浪高光（很弱，避免规则条纹）
          float swell = n1*.65 + n2*.35;
          col += uTop * smoothstep(.74, .95, swell) * .10;
          // 近岸白浪：严格收在水线 lat∈[-20,-12.5] 内，两道向岸推进的碎浪
          float shoreD = lat + 14.6;
          float push = sin(shoreD*.9 + uTime*1.9)*.5+.5;
          float zoneMask = 1. - smoothstep(1.4, 4.6, abs(shoreD - .6));
          float lace = texture2D(uNoise, vW.xz*.23 + vec2(uTime*.04, -uTime*.05)).b;
          float lace2 = texture2D(uNoise, vW.xz*.07 - vec2(0., uTime*.02)).r;
          float foam = smoothstep(.62, .92, push*.65 + lace*.45) * zoneMask * (.45 + .8*lace2);
          foam += (1. - smoothstep(0., 2.4, abs(shoreD - .8))) * smoothstep(.32, .78, lace) * .85;
          col = mix(col, vec3(1.,.99,.94)*1.12, clamp(foam, 0., 1.)*.82);
          // 距离雾
          float fk = fogK(dist);
          col = mix(col, uFogC, fk);
          gl_FragColor = vec4(col, 1.);
          ${OUT}
        }`, { uniforms: this.seaU });
      this.sea = new T.Mesh(new T.PlaneGeometry(2400, 2400).rotateX(-Math.PI / 2), mat);
      this.sea.frustumCulled = false;
      this.sea.renderOrder = -50;
      this.scene.add(this.sea);
    }

    /* 把世界坐标下的道具几何压入部件列表：给出横向偏移 x、距离 s 与高度 y、绕竖直偏航偏移 */
    _at(s, x, y, yawOff = 0, scale = 1, rx = 0, rz = 0) {
      const p = this.track.point(s, x, y);
      const e = new T.Euler(rx, p.yaw + yawOff, rz, 'YXZ');
      return M.tr(p.x, p.y, p.z, e.x, e.y, e.z, scale, scale, scale);
    }

    _buildChunk(ci) {
      if (this.chunks.has(ci)) return;
      const s0 = ci * CHUNK, parts = [], roadParts = [], archSigns = [];
      const rng = G.rng((ci * 7919) ^ 0x9e3779b9);
      const track = this.track;

      // 1) 路面带（世界坐标烘焙，UV 按 s 延展）
      const segN = 16, xL = -4.05, xR = 4.05;
      const pos = [], uvs = [], idx = [];
      for (let i = 0; i <= segN; i++) {
        const s = s0 + (i / segN) * CHUNK;
        const pL = track.point(s, xL, 0), pR = track.point(s, xR, 0);
        pos.push(pL.x, .01, pL.z, pR.x, .01, pR.z);
        uvs.push(0, s / 32, 1, s / 32);
      }
      for (let i = 0; i < segN; i++) { const a = i * 2, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
      const rg = new T.BufferGeometry();
      rg.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
      rg.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
      rg.setIndex(idx); rg.computeVertexNormals();
      roadParts.push({ geo: rg, m: new T.Matrix4() });

      // 2) 路缘、海侧石堤与木护栏、陆侧矮白墙（Build 顶点色）
      const rb = new Build();
      for (let s = s0; s < s0 + CHUNK; s += 4) {
        // 蓝白相间路缘石（海侧与陆侧）
        const cm = this._at(s + 2, -4.12, .06);
        rb.add(new T.BoxGeometry(.26, .14, 4.02), { m: cm, c: (Math.round(s / 4) % 2 ? '#ffffff' : '#4ba3c7') });
        rb.add(new T.BoxGeometry(.26, .14, 4.02), { m: this._at(s + 2, 4.12, .06), c: (Math.round(s / 4) % 2 ? '#e9dcc4' : '#ffffff') });
        // 海侧堤壁（路肩到沙滩之间的石壁）
        rb.add(new T.BoxGeometry(.5, 1.9, 4.04), { m: this._at(s + 2, -4.42, -.88), c: '#d6c6a8' });
        // 白色木护栏柱与横杆
        rb.add(new T.BoxGeometry(.14, .95, .14), { m: this._at(s + .2, -4.42, .5), c: '#fbf5ea' });
        for (const ry of [.92, .56]) rb.add(new T.BoxGeometry(.09, .10, 4.05), { m: this._at(s + 2, -4.42, ry), c: '#fffaf0' });
        // 陆侧矮墙 + 蓝陶压顶
        rb.add(new T.BoxGeometry(.36, .56, 4.04), { m: this._at(s + 2, 4.56, .28), c: '#f7efe0' });
        rb.add(new T.BoxGeometry(.44, .08, 4.06), { m: this._at(s + 2, 4.56, .59), c: '#3d92ab' });
      }
      // 沙滩缓坡面（从路堤脚 x=-4.5 延伸到水线 x=-14.8）
      const sandPts = [[-4.45, -.05], [-6.5, -.55], [-10.2, -1.5], [-14.2, -2.22], [-15.6, -2.35]];
      // 用非索引条带直接写沙地与草坡
      const sp = [], sn = [], sc = [], su = [], sf = [];
      const sandCol = C3('#f2ddb2'), sandCol2 = C3('#e7cc96');
      const pushTri = (a, b, c) => {
        const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
        let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
        const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        if (ny < 0) { const t = b; b = c; c = t; nx = -nx; ny = -ny; nz = -nz; }
        for (const p of [a, b, c]) {
          sp.push(p[0], p[1], p[2]); sn.push(nx, ny, nz);
          const cc = (Math.sin(p[0] * 1.7 + p[2] * .9) > 0 ? sandCol : sandCol2);
          sc.push(cc.r, cc.g, cc.b); su.push(0, 0); sf.push(0, 0, 0);
        }
      };
      for (let i = 0; i < sandPts.length - 1; i++) {
        const [xa, ya] = sandPts[i], [xb, yb] = sandPts[i + 1];
        const segs = 8;
        for (let k = 0; k < segs; k++) {
          const sa = s0 + k / segs * CHUNK, sb = s0 + (k + 1) / segs * CHUNK;
          const A = track.point(sa, xa, ya), B = track.point(sa, xb, yb), C = track.point(sb, xb, yb), D = track.point(sb, xa, ya);
          pushTri([A.x, A.y, A.z], [D.x, D.y, D.z], [B.x, B.y, B.z]);
          pushTri([B.x, B.y, B.z], [D.x, D.y, D.z], [C.x, C.y, C.z]);
        }
      }
      // 陆侧草坡绿带（矮墙外到房前的小草地，让房子不直接坐在光板上）
      for (let k = 0; k < 8; k++) {
        const sa = s0 + k / 8 * CHUNK, sb = s0 + (k + 1) / 8 * CHUNK;
        const A = track.point(sa, 4.74, .01), B = track.point(sa, 26, .2), C = track.point(sb, 26, .2), D = track.point(sb, 4.74, .01);
        pushTri([A.x, A.y, A.z], [D.x, D.y, D.z], [B.x, B.y, B.z]);
        pushTri([B.x, B.y, B.z], [D.x, D.y, D.z], [C.x, C.y, C.z]);
      }
      parts.push({ geo: rb.done(), m: new T.Matrix4() });

      const sg = new T.BufferGeometry();
      sg.setAttribute('position', new T.Float32BufferAttribute(sp, 3));
      sg.setAttribute('normal', new T.Float32BufferAttribute(sn, 3));
      sg.setAttribute('color', new T.Float32BufferAttribute(sc, 3));
      sg.setAttribute('uv', new T.Float32BufferAttribute(su, 2));
      sg.setAttribute('fx', new T.Float32BufferAttribute(sf, 3));
      sg.computeBoundingSphere();
      parts.push({ geo: sg, m: new T.Matrix4() });
      // 草地单独染绿（给草地带用第二个简单几何覆盖，直接改上面后 16 个三角形的颜色）
      const lastVerts = 48;
      const colAttr = sg.attributes.color.array;
      for (let i = (sp.length / 3 - lastVerts) * 3; i < colAttr.length; i += 3) { colAttr[i] = .28; colAttr[i + 1] = .56; colAttr[i + 2] = .29; }

      // 3) 建筑：陆侧前排骑楼 + 后排高房子天际线
      const houses = [M.houseGeo(0), M.houseGeo(1), M.houseGeo(2), M.houseGeo(3), M.houseGeo(4), M.houseGeo(5)];
      let hs = s0 + 6 + rng() * 3;
      while (hs < s0 + CHUNK) {
        const v = Math.floor(rng() * 6);
        const x = 11.4 + rng() * .9;
        parts.push({ geo: houses[v], m: this._at(hs, x, .1, Math.PI / 2) });
        if (rng() < .78) {
          const v2 = (v + 3) % 6;
          parts.push({ geo: houses[v2], m: this._at(hs + 7, 22.5 + rng() * 4, .2, Math.PI / 2, 1.18 + rng() * .2) });
        }
        hs += 11.5 + rng() * 3.5;
      }

      // 4) 椰树：路侧陆侧一排 + 沙滩边一排
      const palms = [M.palmGeo(0), M.palmGeo(1), M.palmGeo(2), M.palmGeo(3)];
      for (let s = s0 + 4; s < s0 + CHUNK; s += 11.5 + rng() * 4) {
        parts.push({ geo: palms[Math.floor(rng() * 4)], m: this._at(s, 6.35 + rng() * .3, 0, rng() * 6.28, .88 + rng() * .25) });
        if (rng() < .62) parts.push({ geo: palms[Math.floor(rng() * 4)], m: this._at(s + 5.5, -6.4 - rng() * 2.6, -.55 - rng() * .3, rng() * 6.28, .92 + rng() * .3, 0, -.12) });
        if (rng() < .5) parts.push({ geo: palms[Math.floor(rng() * 4)], m: this._at(s + 2, 17.5 + rng() * 3, .2, rng() * 6.28, 1.05) });
      }

      // 5) 沙滩条纹伞与躺椅（海侧 x=-8..-11）
      const umb = [M.umbrellaGeo(0), M.umbrellaGeo(1)];
      for (let s = s0 + 8; s < s0 + CHUNK; s += 19 + rng() * 8) {
        parts.push({ geo: umb[((ci % 2) + 2) % 2], m: this._at(s, -8.6 - rng() * 2.2, -1.05 - rng() * .2, rng() * 6.28, .95) });
      }

      // 6) 路灯（陆侧每 26m）+ 头顶灯串/节庆拱门（每 17m 一串，保证连续横向框景！）
      const lampG = M.streetLampGeo(), spanG = M.lanternSpanGeo(ci % 2), archG = M.archGeo();
      for (let s = Math.ceil(s0 / 26) * 26; s < s0 + CHUNK; s += 26) {
        if (s >= s0) parts.push({ geo: lampG, m: this._at(s, 4.85, .55, 0) });
      }
      for (let s = Math.ceil(s0 / 17) * 17; s < s0 + CHUNK; s += 17) {
        if (s < s0) continue;
        const isArch = (Math.round(s / 17) % 4 === 0);
        if (isArch) archSigns.push(s);
        if (isArch) parts.push({ geo: archG, m: this._at(s, 0, 0, 0) });
        else parts.push({ geo: spanG, m: this._at(s, 0, 0, 0) });
      }

      // 7) 路灯/灯串立柱（给灯串两端加竹竿支在沙滩与矮墙上，物理可信）
      const poleB = new Build();
      for (let s = Math.ceil(s0 / 17) * 17; s < s0 + CHUNK; s += 17) {
        if (s < s0 || Math.round(s / 17) % 4 === 0) continue;
        for (const [px, py] of [[-4.72, .35], [4.72, .55]]) {
          poleB.add(new T.CylinderGeometry(.04, .06, 6.0, 6), { m: this._at(s, px, py + 2.7, 0), c: '#8b6a42' });
        }
      }
      parts.push({ geo: poleB.done(), m: new T.Matrix4() });

      // 7b) 紧贴路外的条纹小推车与海侧低位竹竿灯笼（借殼式密集街景框景）
      const carts = [M.cartGeo(0), M.cartGeo(1)];
      for (let s = Math.ceil(s0 / 37) * 37 + (ci % 2 ? 9 : 0); s < s0 + CHUNK; s += 37) {
        if (s < s0) continue;
        parts.push({ geo: carts[((Math.round(s / 37) % 2) + 2) % 2], m: this._at(s, 6.65, .52, Math.PI, 1) });
      }
      const lp0 = M.lanternPostGeo(0), lp1 = M.lanternPostGeo(1);
      for (let s = Math.ceil(s0 / 11) * 11; s < s0 + CHUNK; s += 11) {
        if (s < s0) continue;
        // 海侧竹竿朝路内挑灯：局部 +X 为挑灯方向，海侧在 x<0 需旋转 PI 使灯朝路心
        parts.push({ geo: (Math.round(s / 11) % 2) ? lp0 : lp1, m: this._at(s, -4.62, .18, Math.PI) });
      }

      const geo = M.mergeParts(parts);
      const mesh = new T.Mesh(geo, this.uberMat);
      mesh.castShadow = true; mesh.receiveShadow = true;
      for (const s of archSigns) {
        const p = track.point(s, 0, 8.25);
        for (const dir of [1, -1]) {
          const sp = new T.Mesh(this.signGeo, this.signMat);
          const yaw = p.yaw + (dir < 0 ? Math.PI : 0);
          const off = .112;
          sp.position.set(p.x + Math.sin(yaw) * off, p.y, p.z + Math.cos(yaw) * off);
          sp.rotation.y = yaw;
          mesh.add(sp);
        }
      }
      mesh.matrixAutoUpdate = false;
      this.scene.add(mesh);
      const rgeo = M.mergeParts(roadParts);
      const rmesh = new T.Mesh(rgeo, this.roadMat);
      rmesh.receiveShadow = true; rmesh.matrixAutoUpdate = false;
      this.scene.add(rmesh);
      this.chunks.set(ci, { mesh, rmesh, geo, rgeo });
    }

    _dropChunk(ci) {
      const c = this.chunks.get(ci);
      if (!c) return;
      this.scene.remove(c.mesh, c.rmesh);
      c.geo.dispose(); c.rgeo.dispose();
      this.chunks.delete(ci);
    }

    resetStream(centerS = 0) {
      for (const ci of [...this.chunks.keys()]) this._dropChunk(ci);
      const lo = Math.floor((centerS - 24) / CHUNK), hi = Math.floor((centerS + 300) / CHUNK);
      for (let ci = lo; ci <= hi; ci++) this._buildChunk(ci);
      this.boats.forEach((b, i) => { b.s = centerS - 30 + i * 17 + (b.ph * 5); });
      this.gulls.forEach((g, i) => { g.s = centerS + 20 + i * 14; });
    }

    updateStream(s, maxBuild = 1) {
      const lo = Math.floor((s - VIEW_BACK) / CHUNK), hi = Math.floor((s + VIEW_FWD) / CHUNK);
      for (const ci of [...this.chunks.keys()]) if (ci < lo || ci > hi) this._dropChunk(ci);
      // 先补最近的块
      for (let d = 0; d <= hi - lo; d++) {
        let done = 0;
        for (const ci of [Math.floor(s / CHUNK) + d, Math.floor(s / CHUNK) - d]) {
          if (ci >= lo && ci <= hi && !this.chunks.has(ci)) {
            this._buildChunk(ci); done++;
            if (done >= maxBuild) return;
          }
        }
      }
    }

    _setupWaveWalls() {
      // 巨浪水墙 shader：深蓝绿翻滚水幕 + 白色泡沫顶冠 + 浪花丝
      const waveMat = shaderMat(`varying vec2 vUv; varying vec3 vW;
        uniform float uCurl;
        void main(){
          vUv = uv;
          vec3 p = position;
          // 马蹄形桶壁几何已预弯：仅做唇口微翻卷与波峰起伏
          float h = uv.y;
          p.z += pow(max(h-.45,0.)/.55, 2.2) * 1.4;
          p.y += sin(uv.x*31.4 + uTime*2.2)*.45*h;
          vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz;
          gl_Position = projectionMatrix*viewMatrix*w;
        }`, `varying vec2 vUv; varying vec3 vW;
        void main(){
          float h = vUv.y;
          float n = texture2D(uNoise, vec2(vUv.x*6., h*1.8 - uTime*.4)).r;
          float vert = texture2D(uNoise, vec2(vUv.x*9., h*.35 - uTime*.12)).g;
          float vert2 = texture2D(uNoise, vec2(vUv.x*21., h*.25 - uTime*.08)).r;
          float lace = texture2D(uNoise, vec2(vUv.x*12. + uTime*.04, h*3. - uTime*.9)).b;
          vec3 deepC = vec3(.015,.34,.44), midC = vec3(.02,.64,.70), topC = vec3(.24,.86,.84);
          vec3 col = mix(deepC, midC, smoothstep(.06,.38,h));
          col = mix(col, topC, smoothstep(.38,.68,h)*.62);
          // 程序竖向奔涌水流丝 + 噪声宽水帘（抗掠射角 mipmap 混匀）
          float warp = sin(h*7. - uTime*1.6 + vUv.x*19.) * .35;
          float s1 = pow(max(0., sin(vUv.x*300. + warp*3.)), 8.);
          float s2 = pow(max(0., sin(vUv.x*520. - warp*4. + 1.7)), 14.);
          col = mix(col, vec3(.52,.98,.96), s1 * .38 * smoothstep(.06,.4,h));
          col = mix(col, vec3(.86,1.,1.), s2 * .30 * smoothstep(.1,.5,h));
          col = mix(col, vec3(.45,.96,.95), smoothstep(.52,.85, vert) * .38);
          col = mix(col, vec3(.85,1.,1.), smoothstep(.68,.95, vert2) * .25);
          float streak = smoothstep(.64,.88, lace);
          col = mix(col, vec3(.95,1.,.99), streak*.30*smoothstep(.15,.6,h));
          // 底部白沫水雾 + 窄而厚的白浪唇口带（带下再露一线深青海蓝）+ 上部渐隐海雾
          float mist = (1. - smoothstep(.02,.12,h + (n-.5)*.08));
          col = mix(col, vec3(1.2,1.24,1.2), mist*.85);
          float crestH = h + (n-.5)*.075;
          float crest = smoothstep(.45,.49,crestH) * (1. - smoothstep(.53,.58,crestH));
          col = mix(col, vec3(1.32,1.32,1.22), crest);
          col = mix(col, uFogC*1.05 + vec3(.08,.07,.05), smoothstep(.58,.9,h + (n-.5)*.08));
          gl_FragColor = vec4(col, 1.);
          ${OUT}
        }`, { uniforms: { uCurl: { value: 1 } }, side: T.DoubleSide });
      // 水道式巨浪走廊：局部 y 从 0..30（底沿贴海面），椭圆弧横向 ±5.4m 贴身包住大道两侧与身后，两端伸到玩家前方两侧画面内
      const buildHorseshoe = () => {
        const segU = 96, segV = 20, pos = [], uvs = [], idx = [];
        for (let i = 0; i <= segU; i++) {
          const u = i / segU * 2 - 1, phi = u * 104 * Math.PI / 180;
          const x = 5.4 * Math.sin(phi), z = -15.5 * Math.cos(phi);
          for (let j = 0; j <= segV; j++) {
            const v = j / segV;
            pos.push(x, v * 22, z);
            uvs.push(i / segU * 3, v);
          }
        }
        for (let i = 0; i < segU; i++) for (let j = 0; j < segV; j++) {
          const a = i * (segV + 1) + j, b = a + segV + 1;
          idx.push(a, b, a + 1, b, b + 1, a + 1);
        }
        const g = new T.BufferGeometry();
        g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
        g.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
        g.setIndex(idx); g.computeVertexNormals();
        return g;
      };
      const wg = buildHorseshoe();
      this.surgeWall = new T.Mesh(wg, waveMat);
      this.surgeWall.frustumCulled = false;
      this.surgeWall.visible = false;
      this.scene.add(this.surgeWall);

      // 标题页海报级大浪（放在海侧远处作背景画）
      this.titleWave = new T.Mesh(new T.PlaneGeometry(170, 24, 64, 16), waveMat);
      this.titleWave.scale.set(1.15, .68, 1);
      this.titleWave.frustumCulled = false;
      this.titleWave.visible = false;
      this.scene.add(this.titleWave);
    }

    _setupParticles() {
      this.pMax = 900;
      this.pPos = new Float32Array(this.pMax * 3);
      this.pCol = new Float32Array(this.pMax * 3);
      this.pSize = new Float32Array(this.pMax);
      this.pList = [];
      this.pCursor = 0;
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(this.pPos, 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('color', new T.BufferAttribute(this.pCol, 3).setUsage(T.DynamicDrawUsage));
      g.setAttribute('size', new T.BufferAttribute(this.pSize, 1).setUsage(T.DynamicDrawUsage));
      const m = new T.ShaderMaterial({
        uniforms: { uPr: { value: Math.min(window.devicePixelRatio || 1, 2) } },
        vertexShader: `attribute float size; varying vec3 vC; uniform float uPr;
          void main(){ vC=color; vec4 mv=modelViewMatrix*vec4(position,1.); gl_PointSize=size*uPr*(260./max(1.,-mv.z)); gl_Position=projectionMatrix*mv; }`,
        fragmentShader: `varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5); float a=smoothstep(.5,.08,d); gl_FragColor=vec4(vC,a); }`,
        vertexColors: true, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      });
      this.pPoints = new T.Points(g, m);
      this.pPoints.frustumCulled = false;
      this.scene.add(this.pPoints);
    }

    burst(worldPos, n = 16, opts = {}) {
      const col = opts.color || '#ffd45e', c = C3(col).multiplyScalar(opts.hdr || 2.2);
      const spread = opts.spread ?? 5.5, up = opts.up ?? 5.5, life = opts.life ?? .75, size = opts.size ?? 1.5;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, r = Math.random() * spread;
        this.pList.push({
          x: worldPos.x + (Math.random() - .5) * .4, y: worldPos.y + (Math.random() - .5) * .3, z: worldPos.z + (Math.random() - .5) * .4,
          vx: Math.cos(a) * r, vy: up * (.4 + Math.random() * .9), vz: Math.sin(a) * r,
          r: c.r, g: c.g, b: c.b, age: 0, life: life * (.6 + Math.random() * .6), size: size * (.6 + Math.random() * .8),
        });
      }
      if (this.pList.length > this.pMax) this.pList.splice(0, this.pList.length - this.pMax);
    }

    _updateParticles(dt) {
      let n = 0;
      for (let i = this.pList.length - 1; i >= 0; i--) {
        const p = this.pList[i];
        p.age += dt;
        if (p.age >= p.life) { this.pList.splice(i, 1); continue; }
        p.vy -= 11 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      }
      for (const p of this.pList) {
        if (n >= this.pMax) break;
        const k = 1 - p.age / p.life;
        this.pPos[n * 3] = p.x; this.pPos[n * 3 + 1] = p.y; this.pPos[n * 3 + 2] = p.z;
        this.pCol[n * 3] = p.r * k; this.pCol[n * 3 + 1] = p.g * k; this.pCol[n * 3 + 2] = p.b * k;
        this.pSize[n] = p.size * (.5 + k * .5);
        n++;
      }
      for (let i = n; i < this.pMax; i++) this.pSize[i] = 0;
      const g = this.pPoints.geometry;
      g.attributes.position.needsUpdate = true; g.attributes.color.needsUpdate = true; g.attributes.size.needsUpdate = true;
    }

    applyZone(ziA, ziB, blend, force = false) {
      const A = G.ZONES[ziA], B = G.ZONES[ziB], t = blend;
      const lerpCol = (key, uKey) => {
        const out = this.zc[key];
        if (force) out.set(A[key]); else out.set(A[key]).lerp(C3(B[key]), t);
        if (uKey) G.U[uKey].value.copy(out);
        return out;
      };
      lerpCol('skyA', 'uSkyA'); lerpCol('skyB', 'uSkyB'); lerpCol('sun', 'uSun');
      lerpCol('fog', 'uFogC'); lerpCol('deep', 'uDeep'); lerpCol('mid', 'uMid'); lerpCol('top', 'uTop');
      lerpCol('sand'); lerpCol('road'); lerpCol('wall'); lerpCol('roof'); lerpCol('umbrellaA'); lerpCol('umbrellaB');

      G.U.uFogD.value = A.fogD + (B.fogD - A.fogD) * t;
      G.U.uGlow.value = A.glow + (B.glow - A.glow) * t;
      G.U.uCau.value = A.cau + (B.cau - A.cau) * t;
      G.U.uStars.value = A.stars + (B.stars - A.stars) * t;
      this.skyU.uCloud.value = A.cloud + (B.cloud - A.cloud) * t;

      this.hemi.color.copy(this.zc.skyB).lerp(this.zc.top, .4);
      this.hemi.groundColor.copy(this.zc.mid).lerp(this.zc.sand, .5);
      this.hemi.intensity = (A.hemi + (B.hemi - A.hemi) * t) * .82;
      this.sun.color.copy(this.zc.sun);
      this.sun.intensity = (A.sunI + (B.sunI - A.sunI) * t) * .84;

      this.sunDirTarget.set(
        A.sunDir[0] + (B.sunDir[0] - A.sunDir[0]) * t,
        A.sunDir[1] + (B.sunDir[1] - A.sunDir[1]) * t,
        A.sunDir[2] + (B.sunDir[2] - A.sunDir[2]) * t
      ).normalize();
      this.uSunDir.lerp(this.sunDirTarget, force ? 1 : .04).normalize();
      G.U.uSunDir.value.copy(this.uSunDir);

      this.scene.fog.color.copy(this.zc.fog);
      this.scene.fog.density = G.U.uFogD.value;
      const nightA = A.night + (B.night - A.night) * t;
      this.scene.environmentIntensity = 0.42 - nightA * .1;
      const targetEnv = blend > .5 ? ziB : ziA;
      if (targetEnv !== this.envIdx) { this.envIdx = targetEnv; this.scene.environment = this.envs[targetEnv]; }
    }

    /* 把对象放到弯道坐标 (s, lateralX, y)，rotation.y 对齐切线 */
    _placeObj(obj, s, lx, y, yawOff = 0) {
      const L = this.track.localAt(s);
      obj.position.set(L.cx + L.rx * lx, y, L.cz + L.rz * lx);
      obj.rotation.set(0, Math.atan2(-L.tx, -L.tz) + yawOff, 0, 'YXZ');
      return L;
    }

    _getPoolMesh(type, s) {
      if (!this.pools[type]) this.pools[type] = [];
      for (const pm of this.pools[type]) if (!pm.userData.inUse) {
        pm.userData.inUse = true; pm.visible = true; return pm;
      }
      let m;
      if (type === 'glyph') {
        const g = new T.Group();
        const ring = new T.Mesh(this.ringGeo, this.uberMat);
        const f0 = new T.Mesh(this.discGeo, this.glyphFaces[0]); f0.position.z = .02;
        const f1 = new T.Mesh(this.backDiscGeo, this.glyphFaces[0]); f1.position.z = -.02;
        g.add(ring, f0, f1);
        g.userData.faceMeshes = [f0, f1];
        m = g;
      } else if (type === 'bubble') {
        m = new T.Group();
        const sp = new T.Mesh(new T.SphereGeometry(.55, 20, 14), this.bubbleItemMat);
        const core = new T.Mesh(this.bubbleItemCoreGeo, this.bubbleItemCoreMat);
        m.add(sp, core);
      } else {
        m = new T.Mesh(this.obsGeos[type], this.uberMat);
        m.castShadow = type !== 'gap' && type !== 'wind';
        m.receiveShadow = true;
      }
      m.userData.inUse = true;
      this.scene.add(m);
      this.pools[type].push(m);
      return m;
    }

    update(sim, dt, opts = {}) {
      this.time = opts.time !== undefined ? opts.time : sim.time;
      const t = this.time;
      G.U.uTime.value = t;
      this.applyZone(sim.zonePrev, sim.zone, sim.zoneBlend);

      // 流式场景块
      if (opts.stream !== false) this.updateStream(sim.s, opts.fullStream ? 40 : (this.phone ? 1 : 2));

      // 角色世界位置与灯光、海、天跟随
      const hp = this.track.point(sim.s, sim.x || 0, sim.y || 0);
      this.heroPos.set(hp.x, hp.y, hp.z);
      this.sky.position.set(hp.x, 0, hp.z);
      this.sea.position.set(hp.x, -2.1, hp.z);
      this.seaU.uHeroXZ.value.set(hp.x, hp.z);
      const L = this.track.localAt(sim.s);
      this.seaU.uRightXZ.value.set(L.rx, L.rz);

      // 阴影相机围绕角色前方 8 米对齐光照方向
      const sp = this.track.point(sim.s + 8, (sim.x || 0) * .5, 0);
      this.sun.target.position.set(sp.x, 0, sp.z);
      this.sun.position.set(sp.x + this.uSunDir.x * 90, this.uSunDir.y * 90, sp.z + this.uSunDir.z * 90);
      this.fill.position.set(hp.x + 14, 12, hp.z + 8); this.fill.target.position.set(hp.x, 1.2, hp.z - 3);

      // 帆船漂浮与循环
      for (const b of this.boats) {
        if (b.s < sim.s - 90) b.s = sim.s + 360 + Math.random() * 80;
        const bp = this.track.point(b.s, b.x, -1.9 + Math.sin(t * 1.1 + b.ph) * .14);
        b.mesh.position.set(bp.x, bp.y, bp.z);
        b.mesh.rotation.set(Math.sin(t * .9 + b.ph) * .03, bp.yaw + Math.sin(b.ph) * .8, Math.sin(t * 1.3 + b.ph) * .055);
        b.mesh.scale.setScalar(b.sc);
      }
      // 海鸥盘旋
      for (const g of this.gulls) {
        if (g.s < sim.s - 40) g.s = sim.s + 150 + Math.random() * 80;
        const ang = t * .6 * g.sp + g.ph;
        const lx = g.off + Math.sin(ang) * 10;
        const gp = this.track.point(g.s + Math.cos(ang) * 8, lx, g.y + Math.sin(t * .8 + g.ph) * 1.6);
        g.g.position.set(gp.x, gp.y, gp.z);
        g.g.rotation.y = gp.yaw + Math.cos(ang) * .4;
        const fl = Math.sin(t * 6.5 * g.sp + g.ph) * .55;
        g.wL.rotation.z = fl; g.wR.rotation.z = -fl;
      }
      // 灯塔海岬与旋转光束
      const cycle = 1560;
      for (const h of this.headlands) {
        const baseS = Math.floor(sim.s / cycle) * cycle + h.sOff;
        const hs = baseS < sim.s - 180 ? baseS + cycle : baseS;
        this._placeObj(h.grp, hs, h.lat, -2.2);
        h.beam.rotation.y = t * .75;
        h.beam.material.opacity = .08 + (G.ZONES[this.envIdx].night * .2);
      }

      // 障碍与特殊道具对象池：全部归还再按需分配（≤300m 窗口）
      for (const key in this.pools) for (const m of this.pools[key]) { m.userData.inUse = false; m.visible = false; }
      let fn = 0, cn = 0;
      for (const e of sim.items) {
        if (e.taken || e.hit) continue;
        const ds = e.s - sim.s;
        if (ds < -22 || ds > 300) continue;
        if (e.type === 'fish') {
          if (fn >= 1000) continue;
          const bobY = (e.y || 1.15) + Math.sin(t * 5.2 + e.id) * .13;
          let lx = e.x;
          if (e.mag) lx = e.x * (1 - e.mag * .7) + (sim.x || 0) * (e.mag * .7);
          const p = this.track.point(e.s, lx, bobY);
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.rotation.set(Math.sin(t * 4 + e.id) * .14, p.yaw + Math.sin(t * 3 + e.id) * .18, Math.sin(t * 6 + e.id) * .18);
          _dummy.scale.setScalar(1.05);
          _dummy.updateMatrix();
          this.fishIM.setMatrixAt(fn++, _dummy.matrix);
        } else if (e.type === 'conch') {
          if (cn >= 90) continue;
          const p = this.track.point(e.s, e.x, (e.y || 1.35) + Math.sin(t * 3 + e.id) * .12);
          _dummy.position.set(p.x, p.y, p.z);
          _dummy.rotation.set(0, t * 2.4 + e.id, .2);
          _dummy.scale.setScalar(1.35);
          _dummy.updateMatrix();
          this.conchIM.setMatrixAt(cn++, _dummy.matrix);
        } else if (e.type === 'glyph') {
          const m = this._getPoolMesh('glyph');
          const fm = m.userData.faceMeshes;
          fm[0].material = this.glyphFaces[e.charIdx]; fm[1].material = this.glyphFaces[e.charIdx];
          const lp = this.track.point(e.s, e.x, 1.85 + Math.sin(t * 3.2 + e.id) * .16);
          m.position.set(lp.x, lp.y, lp.z);
          m.rotation.set(0, lp.yaw + Math.sin(t * 1.8 + e.id) * .35, 0);
          m.scale.setScalar(1.15);
        } else if (e.type === 'bubble') {
          const m = this._getPoolMesh('bubble');
          const p = this.track.point(e.s, e.x, (e.y || 1.4) + Math.sin(t * 3 + e.id) * .15);
          m.position.set(p.x, p.y, p.z);
          m.rotation.y = t;
        } else if (this.obsGeos[e.type] && !opts.title) {
          const m = this._getPoolMesh(e.type);
          let lx = e.x;
          if (e.type === 'crab') lx = Math.sin(t * e.speed + e.phase) * G.CFG.LANE;
          const yOff = e.type === 'crab' ? Math.abs(Math.sin(t * 12 + e.id)) * .06 : 0;
          this._placeObj(m, e.s, lx, yOff);
          if (e.type === 'crab') m.rotation.z = Math.sin(t * 16 + e.id) * .14;
        }
      }
      this.fishIM.count = fn; this.fishIM.instanceMatrix.needsUpdate = true;
      this.conchIM.count = cn; this.conchIM.instanceMatrix.needsUpdate = true;

      // 巨浪追击水墙（底沿贴海面，唇口向玩家翻卷）
      this.surgeWall.visible = !!sim.surgeOn && !opts.title;
      if (this.surgeWall.visible) {
        const tight = clamp(1.22 - sim.waveGap / 95, .68, 1.08);
        this.surgeWall.scale.set(tight, 1, clamp(sim.waveGap / 24, .75, 1.3));
        this.surgeWall.position.set(this.track.point(sim.s, 0, 0).x, -2.1, this.track.point(sim.s, 0, 0).z);
        this.surgeWall.rotation.y = this.track.point(sim.s, 0, 0).yaw + Math.PI;
      }
      this._updateParticles(dt);
    }

    setTitleDecor(on, sim) {
      this.titleWave.visible = on;
      if (on && sim) {
        // 标题海报大浪：沿标题视线正前方 36m 横亘天际，白冠恰在标题与椰树上方
        const cp = this.track.point(sim.s + 5.8, 3.55, 1.9);
        const lp = this.track.point(sim.s - 1.5, -1.6, 2.0);
        const dx = lp.x - cp.x, dz = lp.z - cp.z, L = Math.hypot(dx, dz) || 1;
        const wx = cp.x + dx / L * 36, wz = cp.z + dz / L * 36;
        this.titleWave.scale.set(1.15, 1.3, 1);
        this.titleWave.position.set(wx, 10.6 - (.515 - .5) * 24 * 1.3, wz);
        this.titleWave.rotation.set(0, Math.atan2(cp.x - wx, cp.z - wz) + Math.PI, 0);
      }
    }
  }

  G.World = World;
})();
