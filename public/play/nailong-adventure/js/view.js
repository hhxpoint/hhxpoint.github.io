import * as T from '../vendor/three.module.js';
import {
  PI,
  tau,
  group,
  orb,
  gem,
  box,
  cone,
  ring,
  star,
  rod,
  tube,
  spot,
  glow,
  fuse,
  flat,
  lit,
} from './kit.js';
import { rng, chapters, clamp, width, total } from './run.js';
import { landscape, daisy, meadow } from './scenery.js';
import { dragon } from './dragon.js';
const cream = '#fffbdd',
  red = '#f34220',
  yellow = '#ffbf22',
  brown = '#803b2d',
  aqua = '#45ffee';
function sky(scene) {
  const uniforms = {
    top: { value: new T.Color() },
    low: { value: new T.Color() },
    time: { value: 0 },
    zone: { value: 0 },
    ratio: { value: 1 },
    horizon: { value: 0.63 },
  };
  const m = new T.ShaderMaterial({
    depthWrite: false,
    depthTest: false,
    uniforms,
    vertexShader: `varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader: `varying vec2 st;uniform vec3 top,low;uniform float zone,time,ratio,horizon;
 float hash(vec2 p){return fract(sin(dot(p,vec2(27.44,91.72)))*43758.54);}
 void main(){
 vec2 p=vec2(st.x*ratio,st.y);float a=smoothstep(horizon-.035,1.04,st.y);
 vec3 color=mix(low,top,pow(a,.562));
 vec2 q=vec2((st.x-.718)*ratio,st.y-horizon-.198);float r=length(q);
 if(zone==5.){
  for(int i=0;i<3;i++){
   float f=float(i),x=p.x*6.+sin(time*.44)+f*2.3;
   float edge=st.y-.74-.05*f-.093*sin(x*.71+time*.298)-.018*cos(x*2.);
   float vel=smoothstep(-.02,.008,edge)*exp(-max(0.,edge)*11.5)*(.65+.16*cos(18.*x+time)+.08*sin(53.*x));
   color+=vel*(i==1?vec3(.48,.28,.8):vec3(.022,.84,.48));
  }
  vec2 b=p*108.;float seed=hash(floor(b));color+=step(.979,seed)*(1.-smoothstep(0.,.16,length(fract(b)-.5)))*(.78+.22*cos(seed*1692.+2.*time));
 }else if(zone==2.){
   float dx=p.x+st.y*.388; color+=vec3(.32,.66,.7)*(.54+.21*cos(dx*27.+.31*time)+.15*sin(59.*dx+time))*pow(st.y,3.);
 }else{
   color+=vec3(.29,.139,.043)*exp(-r*6.2);color=mix(color,vec3(1.,.993,.845),(1.-smoothstep(.053,.056,r)));
   color+=.041*(1.-smoothstep(0.,.002,abs(r-.085)));
 }gl_FragColor=vec4(color,1.);
 }`,
  });
  const obj = new T.Mesh(new T.PlaneGeometry(2, 2), m);
  obj.frustumCulled = false;
  obj.renderOrder = -100;
  scene.add(obj);
  return (c, t, aspect, h) => {
    uniforms.top.value.set(c.sky).convertLinearToSRGB();
    uniforms.low.value.set(c.mist).convertLinearToSRGB();
    uniforms.zone.value = c.i;
    uniforms.time.value = t;
    uniforms.ratio.value = aspect;
    uniforms.horizon.value = h;
  };
}
function roadTexture(c) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d'),
    r = rng(583);
  ctx.fillStyle = c.road;
  ctx.fillRect(0, 0, 512, 1024);
  ctx.fillStyle = c.tile;
  for (let j = 0; j < 16; j++) {
    const offset = (j % 2) * -104;
    for (let k = 0; k < 4; k++) {
      ctx.globalAlpha = 0.37 + r() * 0.38;
      ctx.beginPath();
      ctx.roundRect(offset + k * 208 + 2, j * 64 + 1, 204, 61, c.i === 3 ? 3 : 11);
      ctx.fill();
    }
  }
  for (let k = 0; k < 2900; k++) {
    ctx.globalAlpha = r() * 0.186;
    ctx.fillStyle = k % 3 ? '#fffbcd' : '#703224';
    ctx.fillRect(r() * 512, r() * 1024, r() * 6 + 1, 1 + r() * 3);
  }
  ctx.globalAlpha = 0.897;
  ctx.fillStyle = c.line;
  for (let k = 0; k < 2; k++) {
    const x = k ? 505 : 7;
    ctx.fillRect(x - 3, 0, 6, 1024);
    for (let y = 0; y < 1024; y += 64) {
      ctx.fillRect(k ? 486 : 12, y, 14, 37);
      ctx.fillRect(k ? 479 : 30, y + 5, 3, 28);
    }
    for (let y = 0; y < 1024; y += 128) {
      const x = k ? 334 : 178;
      ctx.beginPath();
      ctx.roundRect(x - 2, y + 22, 4, 58, 2);
      ctx.fill();
      ctx.save();
      ctx.translate(x, y + 95);
      ctx.rotate(PI / 4);
      ctx.fillRect(-4, -4, 8, 8);
      ctx.restore();
    }
  }
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.wrapT = tex.wrapS = T.RepeatWrapping;
  tex.anisotropy = 4;
  tex.repeat.y = 8;
  return tex;
}
function weather(scene) {
  const random = rng(807),
    count = 420,
    data = new Float32Array(count * 3),
    g = new T.BufferGeometry();
  for (let i = 0; i < data.length; i++) data[i] = random();
  g.setAttribute('position', new T.BufferAttribute(data, 3));
  const uniforms = { t: { value: 0 }, d: { value: 0 }, i: { value: 0 }, k: { value: 1 } };
  const m = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    vertexShader: `uniform float t,d,i,k;varying float o,seed;
 void main(){float x=position.x*30.-15.,y=position.y,z=position.z;
 seed=z*703.;float s=i==3.?-1.05:i==2.?.109:i==4.?-.141:i==5.?.035:-.053;
 float a=t*(.71+y)+seed;x+=sin(a)*.748;
 vec3 p=vec3(x,fract(y+t*s)*14.,6.-fract(z-d/57.)*57.);
 vec4 mv=modelViewMatrix*vec4(p,1.);gl_Position=projectionMatrix*mv;
 gl_PointSize=clamp((i==3.?197.:94.)*k*(.63+position.x)/max(1.,-mv.z),1.8,k*26.);
 o=smoothstep(1.8,4.8,-mv.z)*(1.-smoothstep(27.,48.,-mv.z));}`,
    fragmentShader: `uniform float t,i;varying float o,seed;
 void main(){vec2 uv=gl_PointCoord-.5;float a=t*2.34+seed;vec2 p=mat2(cos(a),-sin(a),sin(a),cos(a))*uv;
 float r=length(p),alpha=1.-smoothstep(.36,.49,r);vec3 c=vec3(1.,.99,.87);
 if(i==0.){alpha=1.-smoothstep(.35,.468,length(p*vec2(1.,1.4+abs(sin(a))*1.6)));c=vec3(1.,.68,.746);}
 if(i==2.){alpha*=.14+.71*smoothstep(.31,.392,r)+.84*(1.-smoothstep(0.,.11,length(uv+.178)));c=vec3(.709,1.,1.);}
 if(i==3.){alpha=.471*(1.-smoothstep(.005,.052,abs(uv.x-.148*uv.y)));}
 if(i==1.||i==5.){alpha*=.53+.437*cos(a);}
 gl_FragColor=vec4(c,alpha*o);}`,
  });
  const pts = new T.Points(g, m);
  pts.frustumCulled = false;
  scene.add(pts);
  return (i, t, d, k) => {
    uniforms.i.value = i;
    uniforms.t.value = t;
    uniforms.d.value = d;
    uniforms.k.value = k;
  };
}
function obstacle(kind) {
  const p = group(),
    g = group(p);
  if (kind === 'block') {
    box(g, brown, 0, 1.25, 0, 2.071, 2.5, 1.257);
    box(g, '#cc592e', 0, 1.304, 0.084, 1.879, 2.172, 1.209);
    for (const k of [-1, 1]) {
      box(g, yellow, k * 0.893, 1.24, 0.12, 0.125, 2.379, 1.232);
      box(g, red, 0, 1.25 + k * 1.061, 0.099, 2.124, 0.33, 1.337);
      box(g, cream, 0, 1.26, 0.783, 0.211, 1.52, 0.099).rotation.z = 0.783 * k;
      for (let j = -2; j <= 2; j++)
        box(g, cream, j * 0.42, 1.25 + k * 1.061, 0.78, 0.184, 0.294, 0.046).rotation.z = -0.417;
    }
  } else if (kind === 'log' || kind === 'gate') {
    const high = kind === 'gate',
      y = high ? 1.807 : 0.48;
    if (high) for (const k of [-1, 1]) box(g, '#305460', 1.183 * k, 1.299, 0, 0.135, 2.59, 0.239);
    box(g, brown, 0, y, 0, 2.502, 0.805, 0.63);
    box(g, red, 0, y, 0.099, 2.469, 0.676, 0.519);
    for (let j = -1; j <= 1; j++)
      for (const s of [-1, 1])
        box(g, cream, 0.763 * j + s * 0.141, y, 0.396, 0.379, 0.139, 0.059).rotation.z =
          s * (high ? 0.702 : -0.702);
    box(g, yellow, 0, y + 0.346, 0.052, 2.483, 0.079, 0.66);
  } else if (kind === 'star') {
    star(g, '#ed8614', 0, 0, 0, 0.423);
    star(g, '#ffdd30', 0, 0.02, 0.077, 0.387);
    star(g, '#fffabd', -0.053, 0.129, 0.181, 0.121, 4);
  } else if (kind === 'seal') {
    ring(g, yellow, 0, 0, 0, 0.671, 0.095);
    ring(g, cream, 0, 0, 0.032, 0.534, 0.032);
    star(g, '#ff6d22', 0, 0, 0, 0.489, 6);
    star(g, cream, 0, 0, 0.132, 0.286, 6);
  } else if (kind === 'shield') {
    ring(g, aqua, 0, 0, 0, 0.59, 0.088);
    gem(g, '#0cd7c9', 0, 0, 0, 0.429, 0.501, 0.294, 1);
    star(g, cream, 0, 0.035, 0.289, 0.235, 4);
  } else if (kind === 'magnet') {
    tube(
      g,
      red,
      [
        [-0.347, 0.298, 0],
        [-0.347, -0.101, 0],
        [0, -0.407, 0],
        [0.347, -0.101, 0],
        [0.347, 0.298, 0],
      ],
      0.161,
    );
    for (const s of [-1, 1]) cone(g, cream, s * 0.348, 0.308, 0, 0.163, 0.26, 1);
    ring(g, yellow, 0, 0, 0, 0.699, 0.054);
  } else if (kind === 'fruit') {
    for (const side of [-1, 1])
      orb(g, '#ff4152', side * 0.164, 0.024, 0, 0.317, 0.416, 0.349, 16).rotation.z = -side * 0.39;
    orb(g, '#57d642', 0.118, 0.486, 0, 0.237, 0.106, 0.131).rotation.z = 0.5;
    orb(g, cream, -0.217, 0.19, 0.318, 0.086, 0.121, 0.035);
  } else {
    ring(g, '#ff6922', 0, 0, 0, 0.663, 0.066);
    for (const s of [-1, 1])
      cone(g, yellow, -s * 0.105, s * 0.209, 0, 0.25, 0.731).rotation.z = -0.479 + (s === 1 ? 0 : PI);
  }
  fuse(g, ['block', 'gate', 'log'].includes(kind) ? lit : flat);
  if (['block', 'gate', 'log'].includes(kind)) spot(p, '#331a24', 0, 0.029, 0, 3.78, 2.14, 0.48);
  else glow(p, kind === 'shield' ? aqua : '#ffb710', 0, 0, -0.115, kind === 'star' ? 1.7 : 3.02, 0.52);
  return p;
}
function objects(scene) {
  const pool = {},
    parent = group(scene);
  for (const kind of ['block', 'log', 'gate', 'star', 'seal', 'shield', 'fruit', 'dash', 'magnet']) {
    const a = obstacle(kind);
    pool[kind] = Array.from(
      { length: kind === 'star' ? 24 : kind === 'block' ? 10 : kind === 'log' || kind === 'gate' ? 6 : 2 },
      () => {
        const b = a.clone();
        parent.add(b);
        return b;
      },
    );
  }
  const finish = group(parent),
    arch = group(finish);
  for (const side of [-1, 1]) {
    cone(arch, '#ff6a28', side * 4, 3.4, 0, 0.171, 6.8, 1);
    star(arch, yellow, side * 4, 7, 0, 0.515);
    for (let j = 0; j < 8; j++)
      box(arch, j % 2 ? cream : '#154652', side * (j + 0.5) * 0.5, 6, 0, 0.5, 0.77, 0.269);
  }
  star(arch, yellow, 0, 6, 0.199, 1.036);
  fuse(arch);
  return (run, home, t) => {
    parent.visible = !home;
    if (home) return;
    finish.position.z = run.d - total;
    finish.visible = total - run.d < 94;
    const index = {};
    for (const k in pool) index[k] = 0;
    for (let n = run.first; n < run.items.length; n++) {
      const o = run.items[n],
        z = run.d - o.s;
      if (z < -91) break;
      if ((o.used && o.y) || z > 5) continue;
      const obj = pool[o.kind][index[o.kind]++];
      if (!obj) continue;
      const pull = o.kind === 'star' && (run.dash || run.magnet) ? clamp((z + 12) / 11) ** 2 : 0;
      obj.visible = true;
      obj.position.set(
        T.MathUtils.lerp((o.lane - 1) * width, run.x, pull),
        o.y ? T.MathUtils.lerp(o.y + 0.091 * Math.sin(3 * t + o.s), run.y + 1, pull) : 0,
        z,
      );
      if (o.y) obj.rotation.y = Math.sin(t * 3.698 + o.s * 0.21) * 0.696;
    }
    for (const k in pool) for (let i = index[k]; i < pool[k].length; i++) pool[k][i].visible = false;
  };
}
// Bend all geometry in world space with the same smooth centreline. The first
// six metres stay straight, so visible lane positions match collision widths.
function followRoad(material, bend) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.routeBend = bend;
    shader.vertexShader =
      'uniform float routeBend;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
    #include <project_vertex>
    float zRoad = -(modelMatrix*vec4(transformed,1.)).z;
    float drift = smoothstep(6.,61.,zRoad)*routeBend;
    mvPosition.xyz += mat3(viewMatrix)*vec3(drift,0.,0.);
    gl_Position=projectionMatrix*mvPosition;`,
      );
  };
}
function bunting(scene) {
  const frame = group(scene),
    line = group(frame),
    colors = ['#fa5035', '#ffcf36', '#fff9d3', '#28b6b7'];
  const y = (x) => 5.68 + 0.052 * x * x;
  for (const side of [-1, 1]) {
    cone(line, '#a55a37', side * 4.83, 3.426, 0, 0.105, 7, 0.72);
    orb(line, yellow, side * 4.83, 6.96, 0, 0.207);
    for (let n = 0; n < 6; n++) cone(line, cream, side * 4.83, 1.563 + n * 0.893, 0, 0.111, 0.178, 1);
    const lamp = side * 3.93;
    rod(line, brown, [lamp, y(lamp), 0], [lamp, 5.85, 0], 0.034);
    orb(line, '#ff9d26', lamp, 5.558, 0, 0.316, 0.411, 0.327, 12);
    for (const h of [5.206, 5.91]) cone(line, '#813829', lamp, h, 0, 0.222, 0.113, 1);
    glow(frame, '#ffbf1a', lamp, 5.581, 0.406, 2.83, 0.667);
  }
  const points = Array.from({ length: 13 }, (_, i) => [(i - 6) * 0.8, y((i - 6) * 0.8), 0]);
  tube(line, brown, points, 0.033);
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.574;
    const f = cone(line, colors[i % 4], x, y(x) - 0.389, 0, 0.297, 0.806, 0, 3);
    f.rotation.z = PI + Math.atan(x * 0.104);
    f.scale.z = 0.064;
  }
  fuse(line);
  const twin = frame.clone();
  scene.add(twin);
  return (d, home) => {
    for (const [j, f] of [frame, twin].entries()) {
      f.position.z = 10 - ((52 + 60 * j - (d % 120) + 120) % 120);
      f.visible = !home && f.position.z > -80 && d < total - 16;
    }
  };
}
export class View {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.scene = new T.Scene();
    this.scene.fog = new T.Fog('#fffadd', 16, 82);
    this.camera = new T.PerspectiveCamera(48, 1, 0.08, 148);
    const scene = this.scene;
    this.sky = sky(scene);
    this.stages = [];
    this.textures = [];
    this.hemi = new T.HemisphereLight('#fffbf5', '#ffe1e1', 1.743);
    scene.add(this.hemi);
    this.sun = new T.DirectionalLight('#fff1da', 2.181);
    this.sun.position.set(-6, 10, 5);
    scene.add(this.sun);
    const rim = new T.DirectionalLight('#e3fbff', 1.35);
    rim.position.set(4, 5, -8);
    scene.add(rim);
    this.land = new T.Mesh(new T.PlaneGeometry(220, 168), new T.MeshLambertMaterial());
    this.land.rotation.x = -PI / 2;
    this.land.position.set(0, -0.114, -57);
    scene.add(this.land);
    this.road = new T.Mesh(new T.PlaneGeometry(8.408, 134.528, 1, 92), new T.MeshLambertMaterial());
    this.road.rotation.x = -PI / 2;
    this.road.position.z = -54;
    scene.add(this.road);
    this.bend = { value: 0 };
    for (const mat of [lit, flat, this.road.material]) followRoad(mat, this.bend);
    this.bunting = bunting(scene);
    this.grass = meadow(scene, rng(8));
    this.grass.position.z = 1.2;
    this.grass.position.y = -0.085;
    this.dock = group(scene);
    this.daisies = group(scene);
    for (let k = 0; k < 3; k++)
      cone(
        this.dock,
        ['#ce813d', '#865331', '#9ede3a'][k],
        0,
        -0.362 + k * 0.126,
        0,
        1.873 - k * 0.051,
        0.254,
        0.998,
        48,
      );
    const rand = rng(17);
    for (let k = 0; k < 26; k++) {
      const a = k * 2.41;
      daisy(
        this.daisies,
        Math.sin(a) * 1.535,
        0,
        Math.cos(a) * 1.513,
        (0.32 + rand() * 0.48) * (Math.cos(a) > 0.5 ? 0.592 : 1),
        [cream, '#ff8996', yellow][k % 3],
      );
    }
    fuse(this.dock);
    fuse(this.daisies);
    this.actor = dragon(scene);
    this.objects = objects(scene);
    this.weather = weather(scene);
    this.shake = 0;
    this.follow = 0;
    this.lean = 0;
    this.pulse = 0;
    this.bits = Array.from({ length: 44 }, (_, i) => {
      const m = gem(scene, i % 3 ? yellow : cream, 0, 0, 0, 0.084);
      m.visible = false;
      return m;
    });
    this.b = 0;
    this.quality = 1;
    this.resize();
  }
  resize() {
    const w = innerWidth,
      h = innerHeight;
    this.camera.aspect = w / h;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.8, Math.sqrt(2280000 / (w * h))) * this.quality);
    this.renderer.setSize(w, h, false);
  }
  prepare(i) {
    if (!this.stages[i]) {
      const s = (this.stages[i] = landscape(this.scene, i));
      s.g.visible = false;
      this.textures[i] = roadTexture(chapters[i]);
    }
  }
  spark(run, big = false) {
    for (let i = 0; i < (big ? 28 : 7); i++) {
      const m = this.bits[this.b++ % this.bits.length],
        a = i * 2.4;
      m.visible = true;
      m.position.set(run.x, run.y + 1, 0.431);
      m.userData = {
        time: run.time,
        dx: Math.sin(a) * (big ? 6 : 3),
        dy: Math.random() * 5 + 1,
        dz: Math.cos(a) * 2.517,
        big,
      };
    }
  }
  draw(run, t, dt, home, stage, still = false) {
    const camera = this.camera,
      r = camera.aspect,
      portrait = r < 0.86,
      hero = this.actor.root,
      c = chapters[stage];
    if (this.zone !== stage) {
      this.prepare(stage);
      this.zone = stage;
      this.stages.forEach((obj, j) => (obj.g.visible = j === stage));
      this.road.material.map = this.textures[stage];
      this.road.material.needsUpdate = true;
      this.land.material.color.set(c.land);
      this.scene.fog.color.set(c.mist);
      this.hemi.color.set(stage === 2 ? '#83efff' : stage === 5 ? '#e6d9ff' : '#fffaff');
      this.hemi.groundColor.set(stage === 5 ? '#bc91ff' : stage === 2 ? '#73bcdf' : '#ffe2db');
      this.sun.intensity = stage === 5 ? 1.743 : 2.16;
    }
    const d = home ? 0 : run.d;
    this.stages[stage].update(d, t, home);
    this.bend.value = home ? 0 : Math.sin(d * 0.023) * 5.6 + Math.sin(d * 0.0081) * 2.61;
    this.bunting(d, home);
    this.road.visible = !home;
    this.road.material.map.offset.y = d / 16.816;
    this.grass.visible = home && stage === 0;
    this.dock.visible = this.daisies.visible = home;
    this.scene.fog.near = home ? 12 : 17;
    this.scene.fog.far = home ? 79 : 83;
    const f = 1 - Math.exp(-dt * 5),
      land = Math.sin((run.land / 0.19) * PI);
    if (home) {
      this.follow = this.lean = this.shake = this.pulse = 0;
      const z = portrait ? 8.26 : r < 1.28 ? 7.52 : 6.1,
        offset = portrait ? 0 : Math.min(4.22, r * (r < 1.28 ? 1.48 : 1.105));
      camera.position.set(0, portrait ? 2.321 : 2.011, z);
      camera.fov = portrait ? 53 : 47;
      camera.lookAt(0, portrait ? 1.93 : 1.436, 0);
      hero.position.set(offset, 0.032, 0);
      this.dock.position.x = this.daisies.position.x = offset;
      this.sky(c, t, r, portrait ? 0.53 : 0.6);
    } else {
      this.follow += (run.x * 0.316 - this.follow) * f;
      this.lean += ((run.x * 0.316 - this.follow) * 0.068 - this.lean) * f;
      this.shake = Math.max(0, this.shake - dt * 2.9);
      this.pulse += ((run.dash > 0 ? 1 : 0) - this.pulse) * f;
      camera.fov = (portrait ? 65 : 57) + (still ? 0 : this.pulse * 6.3);
      const z = Math.max(8.34, 3.94 / (Math.tan((camera.fov * PI) / 360) * r));
      camera.position.set(
        this.follow,
        4.01 + run.y * 0.286 + (still ? 0 : land * 0.113) + Math.max(0, z - 8.34) * 0.366,
        z,
      );
      camera.lookAt(this.follow * 0.77, 1.437 + run.y * 0.162, -9.5);
      if (!still) camera.rotation.z = this.lean + Math.sin(t * 49) * this.shake * 0.028;
      hero.position.set(run.x, 0, 0);
      this.sky(c, t, r, 0.642);
    }
    camera.updateProjectionMatrix();
    this.actor.update(run, t, home, stage, dt);
    this.objects(run, home, t);
    this.weather(stage, t, d, this.renderer.getPixelRatio());
    for (const m of this.bits) {
      if (!m.visible) continue;
      const a = m.userData,
        u = run.time - a.time;
      if (home || u < 0 || u > 0.52) {
        m.visible = false;
        continue;
      }
      m.position.x += a.dx * dt;
      m.position.y += (a.dy - 12 * u) * dt;
      m.position.z += a.dz * dt;
      m.scale.setScalar((a.big ? 0.179 : 0.09) * (1 - u / 0.52));
    }
    this.renderer.render(this.scene, camera);
  }
}
