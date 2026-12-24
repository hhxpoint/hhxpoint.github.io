'use strict';
/* hero.js — 3D 鹈鹕骑复古红自行车：辐条轮、曲柄双腿二段 IK、肩腕两段分层羽翼、橙黄长喙与吃鱼鼓起的喉囊、
   水手帽与冠羽、珊瑚红颈巾链、后车筐法棍与鱼、车灯铜铃、泡泡护盾。局部坐标 -Z 为前进方向。 */
(() => {
  const T = THREE, { Build, sweep, lathe, blade, clamp } = G.paint;
  const UP = new T.Vector3(0, 1, 0), _d = new T.Vector3(), _tmp = new T.Vector3();

  class Hero {
    constructor(scene) {
      this.scene = scene;
      this.mat = G.paint.uber({ roughness: .7 }, { cau: .55, rim: .42 });
      this.metalMat = G.paint.uber({ roughness: .35, metalness: .55 }, { cau: .3, rim: .35 });

      this.group = new T.Group();
      this.tilt = new T.Group();
      this.group.add(this.tilt);
      scene.add(this.group);

      this._buildBike();
      this._buildBody();

      // 双腿（二段 IK）：大腿/小腿用带顶点色的 Build 网格 + 蹼足
      this.thighs = []; this.shins = []; this.feet = [];
      const legGeo = (rt, rb) => {
        const g = new T.CylinderGeometry(rt, rb, 1, 12); g.translate(0, .5, 0);
        return new Build().add(g, { c: (v) => v.y > .7 ? '#f9c98f' : '#f4b56f' }).done();
      };
      for (const side of [-1, 1]) {
        const th = new T.Mesh(legGeo(.068, .052), this.mat), sh = new T.Mesh(legGeo(.048, .036), this.mat);
        th.castShadow = sh.castShadow = true;
        const fb = new Build();
        const web = new T.CylinderGeometry(.125, .065, .028, 3).rotateY(Math.PI);
        fb.add(web, { p: [0, .015, -.06], s: [1.05, 1, 1.65], c: '#f69d3c', gloss: .25 });
        const foot = new T.Mesh(fb.done(), this.mat);
        foot.castShadow = true;
        this.tilt.add(th, sh, foot);
        this.thighs.push(th); this.shins.push(sh); this.feet.push(foot);
      }

      // 泡泡护盾（自定义菲涅尔，无需 fx 属性）
      const shieldMat = G.paint.shaderMat(
        'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }',
        `varying vec3 vN; varying vec3 vV;
         void main(){ float fr=pow(1.-max(dot(normalize(vN),normalize(vV)),0.),2.4);
           vec3 col=mix(vec3(.25,.85,1.), vec3(1.,.95,.6), .3+.5*sin(uTime*4.+vN.y*6.));
           gl_FragColor=vec4(col*(1.1+fr*2.4), fr*.85+.06); }`,
        { transparent: true, blending: T.AdditiveBlending, depthWrite: false }
      );
      this.bubble = new T.Mesh(new T.SphereGeometry(1.55, 32, 22), shieldMat);
      this.bubble.position.set(0, 1.05, -.05);
      this.bubble.visible = false;
      this.tilt.add(this.bubble);

      // 落地柔影斑（辅助读高度）
      this.blob = new T.Mesh(new T.CircleGeometry(1.05, 28), new T.MeshBasicMaterial({ color: '#072a33', transparent: true, opacity: .32, depthWrite: false }));
      this.blob.rotation.x = -Math.PI / 2;
      scene.add(this.blob);

      this.pouchPulse = 0;
      this.crashFlash = 0;
      this._L1 = .43; this._L2 = .43;
    }

    _buildBike() {
      const b = new Build(), m = this.mat;
      const red = '#d9392b', redD = '#b5251b', cream = '#f8efe0', tire = '#232a30', chrome = '#d9e2e8';
      const tube = (pts, r, c, seg = 14) => b.add(sweep(pts, r, seg, 8), { c, gloss: .3 });
      const W_R = [0, .37, .54], W_F = [0, .37, -.60];
      // 下管、上管（低跨弯梁）、座管、前叉、后叉
      tube([[0, .39, .0], [0, .48, -.28], [0, .84, -.52]], .032, red);
      tube([[0, .78, .30], [0, .66, -.05], [0, .88, -.50]], .027, red);
      tube([[0, .39, .0], [0, .86, .32]], .03, redD);
      for (const sx of [-1, 1]) {
        tube([[sx * .07, .37, .54], [sx * .075, .44, .22], [sx * .05, .88, .30]], .016, redD);
        tube([[sx * .06, .38, -.60], [sx * .06, .66, -.58], [sx * .05, .92, -.52]], .018, red);
      }
      // 链条护罩与后挡泥板（奶油色）
      b.add(new T.CylinderGeometry(.19, .19, .03, 24).rotateZ(Math.PI / 2), { p: [-.065, .39, .04], s: [1, 1, 1.15], c: cream });
      b.add(sweep([[0, .05, .95], [0, .52, .98], [0, .72, .82], [0, .75, .55], [0, .70, .32]], .03, 14, 8, false), { warp: v => { v.x *= 3.4; }, c: cream });
      b.add(sweep([[0, .68, -.78], [0, .77, -.60], [0, .68, -.38]], .03, 12, 8, false), { warp: v => { v.x *= 3.2; }, c: cream });
      // 车座与弹簧
      b.add(new T.SphereGeometry(.13, 16, 10), { p: [0, .90, .33], s: [1.05, .42, 1.45], c: '#6d3e24' });
      tube([[0, .84, .31], [0, .92, .33]], .018, chrome);
      // 后货架 + 编织鱼篓 + 法棍 + 银鱼尾巴
      b.add(new T.BoxGeometry(.30, .025, .34), { p: [0, .80, .66], c: '#7b5130' });
      b.add(new T.CylinderGeometry(.15, .12, .20, 14), { p: [0, .91, .68], c: '#b98348', two: true });
      b.add(new T.CylinderGeometry(.155, .155, .02, 14, 1, true), { p: [0, 1.01, .68], c: '#e0b06d' });
      b.add(new T.CapsuleGeometry(.038, .22, 6, 10), { p: [-.05, 1.08, .66], r: [.5, 0, -.3], c: '#e7b85c' });
      b.add(new T.CapsuleGeometry(.034, .20, 6, 10), { p: [.05, 1.07, .70], r: [.4, 0, .35], c: '#d9a348' });
      b.add(new T.ConeGeometry(.045, .12, 6), { p: [.07, 1.03, .73], r: [1.4, 0, .4], c: '#9cc3cf' });
      // 车把（海鸥弯把）+ 握把 + 铜铃 + 车灯
      tube([[0, .90, -.53], [0, 1.06, -.55]], .022, chrome);
      tube([[-.36, 1.06, -.38], [-.26, 1.09, -.53], [0, 1.08, -.56], [.26, 1.09, -.53], [.36, 1.06, -.38]], .02, chrome, 20);
      for (const sx of [-1, 1]) b.add(new T.CylinderGeometry(.028, .028, .12, 10).rotateZ(Math.PI / 2), { p: [sx * .36, 1.06, -.36], r: [0, sx * .5, 0], c: '#5d3520' });
      b.add(new T.SphereGeometry(.048, 14, 10), { p: [.13, 1.11, -.55], c: '#e6b93e', gloss: .8 });
      b.add(new T.CylinderGeometry(.055, .042, .09, 14).rotateX(Math.PI / 2), { p: [0, .98, -.64], c: '#d8a636', gloss: .7 });
      b.add(new T.CircleGeometry(.043, 14), { p: [0, .98, -.69], r: [0, Math.PI, 0], c: '#fff6cc', glow: 2.6 });
      // 侧撑小车牌（复古牌照）
      b.add(new T.BoxGeometry(.18, .10, .012), { p: [0, .62, .85], r: [-.3, 0, 0], c: '#1f5f7a' });

      const frame = new T.Mesh(b.done(), m);
      frame.castShadow = true; frame.receiveShadow = true;
      this.tilt.add(frame);
      void W_R; void W_F;

      // 轮子（独立组绕 X 滚动）
      this.wheels = [];
      for (const wz of [.54, -.60]) {
        const wb = new Build();
        wb.add(new T.TorusGeometry(.37, .036, 10, 32).rotateY(Math.PI / 2), { c: tire, roughness: .9 });
        wb.add(new T.TorusGeometry(.33, .014, 8, 32).rotateY(Math.PI / 2), { c: chrome, gloss: .8 });
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2;
          wb.add(new T.CylinderGeometry(.0045, .0045, .64, 4), { r: [a, 0, 0], c: '#c9d4dc', gloss: .7 });
        }
        wb.add(new T.CylinderGeometry(.036, .036, .14, 10).rotateZ(Math.PI / 2), { c: red });
        const wm = new T.Mesh(wb.done(), m);
        wm.castShadow = true;
        const g = new T.Group(); g.position.set(0, .37, wz); g.add(wm);
        this.tilt.add(g); this.wheels.push(g);
      }
      // 曲柄与牙盘
      const cb = new Build();
      cb.add(new T.CylinderGeometry(.13, .13, .025, 20).rotateZ(Math.PI / 2), { p: [-.06, 0, 0], c: chrome, gloss: .6 });
      this.pedalsLocal = [];
      for (const [side, ph] of [[1, 0], [-1, Math.PI]]) {
        cb.add(new T.BoxGeometry(.024, .17, .03), { p: [side * .095, Math.sin(ph) * .085, Math.cos(ph) * .085], r: [ph, 0, 0], c: chrome });
      }
      // 两个脚踏做成独立小件挂在 tilt 下按相位精确定位（与 IK 对齐）
      this.crank = new T.Group(); this.crank.position.set(0, .38, .02);
      this.crank.add(new T.Mesh(cb.done(), m));
      this.tilt.add(this.crank);
      this.pedalMeshes = [];
      for (let i = 0; i < 2; i++) {
        const pm = new T.Mesh(new Build().add(new T.BoxGeometry(.10, .025, .075), { c: '#2a2f36' }).done(), m);
        this.tilt.add(pm); this.pedalMeshes.push(pm);
      }
    }

    _buildBody() {
      const m = this.mat;
      this.bodyG = new T.Group();
      this.bodyG.position.set(0, 1.36, .22);
      this.tilt.add(this.bodyG);

      // 躯干：饱满的鹈鹕胸腹（微前倾坐姿）
      const bb = new Build();
      bb.add(new T.SphereGeometry(1, 22, 16), {
        p: [0, .04, .05], s: [.31, .33, .44], r: [-.28, 0, 0],
        c: (v) => v.y < -.12 ? '#f6dfb0' : (v.z < -.2 ? '#fff7e6' : '#fbf2df'),
        gloss: .12,
      });
      // 胸前奶黄羽毛晕染
      bb.add(new T.SphereGeometry(1, 18, 12), { p: [0, -.06, -.22], s: [.25, .24, .22], c: '#ffe3a3' });
      // 翅膀收拢时的背部覆羽枕
      bb.add(new T.SphereGeometry(1, 16, 12), { p: [0, .18, .12], s: [.28, .18, .32], c: '#f7efe0' });
      // 尾羽扇（5 片）
      for (let i = -2; i <= 2; i++) {
        const ang = i * .24;
        bb.add(new T.ConeGeometry(.055, .38, 6), {
          p: [Math.sin(ang) * .09, -.06 + Math.abs(i) * .01, .48], r: [1.95, 0, -ang * .6],
          c: Math.abs(i) === 2 ? '#b8aa96' : '#f5eedf',
        });
      }
      const bodyMesh = new T.Mesh(bb.done(), m);
      bodyMesh.castShadow = true; bodyMesh.receiveShadow = true;
      this.bodyG.add(bodyMesh);

      // 颈（S 形曲线，局部坐标相对 bodyG）
      const nb = new Build();
      nb.add(sweep([[0, .14, -.24], [0, .30, -.36], [0, .50, -.37], [0, .64, -.32]], t => .115 - .035 * t, 18, 12), { c: '#fff6e6' });
      this.bodyG.add(new T.Mesh(nb.done(), m));

      // 颈巾：红领圈 + 三段飘带（挂 bodyG）
      const sb = new Build();
      sb.add(new T.TorusGeometry(.108, .03, 8, 18), { p: [0, .32, -.35], r: [Math.PI / 2 - .35, 0, 0], c: '#e33c2e' });
      sb.add(new T.SphereGeometry(.042, 8, 8), { p: [.08, .30, -.26], c: '#c92d21' });
      this.bodyG.add(new T.Mesh(sb.done(), m));
      this.scarfSegs = [];
      for (let i = 0; i < 3; i++) {
        const g = new Build();
        const w0 = .085 - i * .016, w1 = w0 - .016;
        g.add(new T.BoxGeometry(1, .022, 1), { s: [(w0 + w1) * .5, 1, .22], p: [0, 0, .11], warp: v => { v.x *= (w0 + (w1 - w0) * (v.z / .22 || 0)) / ((w0 + w1) * .5); }, c: i === 2 ? '#f2b63d' : '#e33c2e', two: true });
        const sm = new T.Mesh(g.done(), m);
        sm.castShadow = true;
        if (i === 0) { sm.position.set(.08, .30, -.24); this.bodyG.add(sm); }
        else { sm.position.set(0, 0, .21); this.scarfSegs[i - 1].add(sm); }
        this.scarfSegs.push(sm);
      }

      // 头（头 + 长喙 + 喉囊 + 冠羽 + 水手帽）独立组可左右看/抬头
      this.headG = new T.Group();
      this.headG.position.set(0, .68, -.31);
      this.bodyG.add(this.headG);
      const hb = new Build();
      hb.add(new T.SphereGeometry(.175, 20, 14), { s: [1, 1.08, 1.15], c: '#fff8ec' });
      // 眼周淡黄圈 + 灵动黑瞳（两侧微前）
      for (const sx of [-1, 1]) {
        hb.add(new T.SphereGeometry(.045, 12, 10), { p: [sx * .128, .03, -.105], c: '#ffd35c' });
        hb.add(new T.SphereGeometry(.029, 10, 8), { p: [sx * .143, .035, -.125], c: '#161c22', gloss: .8 });
        hb.add(new T.SphereGeometry(.009, 6, 6), { p: [sx * .158, .048, -.136], c: '#ffffff', glow: .5 });
      }
      // 冠羽（脑后三片金黄羽尖）
      for (let i = -1; i <= 1; i++) {
        hb.add(new T.ConeGeometry(.032, .20, 6), { p: [i * .035, .16, .10], r: [1.05 + Math.abs(i) * .15, 0, -i * .25], c: '#f7d77b' });
      }
      // 橙黄长喙上颚（弦宽沿 X，厚度沿 Y，微下弯 + 红色喙尖钩）
      hb.add(blade([[0, .015, -.15], [0, .01, -.38], [0, -.025, -.62], [0, -.055, -.75]], t => .105 * (1 - .70 * t), t => .042 * (1 - .45 * t), [1, 0, 0], [0, 1, 0], 10, 10), {
        c: (v) => v.z < -.63 ? '#e2492e' : (v.y > .015 ? '#ffcf4d' : '#f6a132'), gloss: .35,
      });
      // 水手帽：藏青帽圈 + 奶白帽顶 + 红绒球
      hb.add(new T.CylinderGeometry(.155, .145, .085, 20), { p: [0, .155, .015], r: [-.12, 0, 0], c: '#1d3f66' });
      hb.add(new T.CylinderGeometry(.165, .165, .025, 20), { p: [0, .112, .015], r: [-.12, 0, 0], c: '#e33c2e' });
      hb.add(new T.SphereGeometry(.152, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), { p: [0, .19, .015], s: [1.05, .52, 1.1], c: '#fffaf0' });
      hb.add(new T.SphereGeometry(.03, 10, 8), { p: [0, .265, .005], c: '#e33c2e' });
      const headMesh = new T.Mesh(hb.done(), m);
      headMesh.castShadow = true;
      this.headG.add(headMesh);

      // 喉囊（独立网格以便吃鱼鼓起）
      const pb = new Build();
      pb.add(new T.SphereGeometry(1, 18, 12), {
        warp: v => { v.y *= v.y > 0 ? .55 : 1.25; },
        s: [.105, .13, .30], p: [0, -.065, -.41],
        c: (v) => v.y < -.06 ? '#f59f4c' : '#ffc46b', gloss: .2,
      });
      this.pouch = new T.Mesh(pb.done(), m);
      this.pouch.castShadow = true;
      this.headG.add(this.pouch);

      // 两段羽翼：肩 pivot → 腕 pivot；覆羽奶白 + 飞羽暖灰深褐尖白边
      this.wings = [];
      for (const side of [-1, 1]) {
        const S = side < 0 ? 'L' : 'R';
        const shoulder = new T.Group();
        shoulder.rotation.order = 'YXZ';
        shoulder.position.set(side * .24, .20, -.08);
        this.bodyG.add(shoulder);

        const ib = new Build();
        // 上臂覆羽（弦宽沿 Z：前缘在 z≈-.13，后缘向 +Z 拖尾）
        for (let f = 0; f < 6; f++) {
          const t = f / 5;
          const bx = side * (.04 + t * .38), bz = -.13 + t * .03;
          ib.add(blade([[bx, .01, bz], [bx + side * .05, .02, bz + .05], [bx + side * .08, 0, bz + .09]], k => .19 - .04 * k, () => .016, [0, 0, 1], [0, 1, 0], 4, 8), {
            c: (v) => v.z > bz + .13 ? '#e9dcc2' : '#fff7e8',
          });
        }
        ib.add(new T.SphereGeometry(.13, 12, 10), { s: [1.9, .55, 1.2], p: [side * .13, .02, -.03], c: '#fbf3e2' });
        const innerMesh = new T.Mesh(ib.done(), m);
        innerMesh.castShadow = true;
        shoulder.add(innerMesh);

        // 腕 pivot（位于肩部外端）
        const wrist = new T.Group();
        wrist.rotation.order = 'YXZ';
        wrist.position.set(side * .46, 0, .02);
        shoulder.add(wrist);
        const ob = new Build();
        // 次级飞羽（墨灰黑飞羽 + 奶白羽根覆片，鹈鹕经典黑白翼）
        for (let f = 0; f < 6; f++) {
          const t = f / 5;
          const bx = side * (t * .28), bz = -.12;
          ob.add(blade([[bx, 0, bz], [bx + side * .04, -.005, bz + .18], [bx + side * .07, -.01, bz + .36 - t * .03]], k => .075 * (1 - .18 * k), () => .014, [0, 0, 1], [0, 1, 0], 5, 8), {
            c: '#433b34',
          });
        }
        // 主飞羽（外侧修长墨羽，展开时后缘呈漂亮指状分叉）
        for (let f = 0; f < 8; f++) {
          const t = f / 7;
          const len = .48 + Math.sin(t * Math.PI) * .26 - t * .10;
          const bx = side * (.08 + t * .30), bz = -.13 - t * .02;
          ob.add(blade([[bx, .008, bz], [bx + side * len * .52, .012, bz + .05], [bx + side * len, 0, bz + .11 + t * .04]], k => .078 * (1 - .66 * k), k => .014 * (1 - .5 * k), [0, 0, 1], [0, 1, 0], 6, 8), {
            c: '#332d28',
          });
        }
        // 腕背白覆羽盖片（盖住飞羽根部，形成清晰黑白分界）
        ob.add(blade([[0, .024, -.15], [side * .16, .03, -.12], [side * .28, .022, -.06]], k => .17 - .03 * k, () => .014, [0, 0, 1], [0, 1, 0], 5, 10), { c: '#fff7e6' });
        const outerMesh = new T.Mesh(ob.done(), m);
        outerMesh.castShadow = true;
        wrist.add(outerMesh);

        this.wings.push({ side, shoulder, wrist, S });
      }

      // 材质快照做受击闪红
      this.baseEmissive = [];
      this.tilt.traverse(o => { if (o.isMesh && o.material && o.material.emissive) this.baseEmissive.push(o.material); });
    }

    _placeSeg(mesh, ax, ay, az, bx, by, bz) {
      _d.set(bx - ax, by - ay, bz - az);
      const len = Math.max(.01, _d.length());
      _d.divideScalar(len);
      mesh.position.set(ax, ay, az);
      mesh.quaternion.setFromUnitVectors(UP, _d);
      mesh.scale.set(1, len, 1);
    }

    update(sim, dt, visual = {}) {
      const time = visual.time !== undefined ? visual.time : sim.time;
      const speed = sim.speed || 18;
      const track = sim.track;
      const p = track.point(sim.s, sim.x || 0, sim.y || 0);
      this.group.position.set(p.x, p.y, p.z);
      this.group.rotation.y = p.yaw;

      // 倾斜：换道横滚、跳跃抬头、滑翔前倾、低伏俯身
      const bank = -(sim.lean || 0) * .34;
      const pitch = sim.flying ? -.28 : sim.gliding ? .12 : sim.slideT > 0 ? .42 : (sim.grounded ? -.03 : clampPitch(-(sim.vy || 0) * .022, -.34, .30));
      this.tilt.rotation.set(pitch * .55, sim.lean * .10, bank, 'YXZ');
      if (sim.invulnT > 0 && Math.floor(time * 18) % 2 === 0) this.tilt.visible = false;
      else this.tilt.visible = true;

      // 低伏滑行时整车压低
      const slideAmt = sim.slideT > 0 ? 1 : 0;
      this.tilt.scale.y += ((1 - slideAmt * .16) - this.tilt.scale.y) * Math.min(1, dt * 14);

      // 轮子与曲柄滚动
      const wSpin = speed * dt / .37;
      for (const w of this.wheels) w.rotation.x -= wSpin;
      const cadence = sim.grounded ? wSpin * .42 : (sim.flying || sim.gliding ? wSpin * .12 : wSpin * .25);
      this._crankA = (this._crankA || 0) + cadence;
      const ca = this._crankA;
      this.crank.rotation.x = ca;

      // 双腿 IK（骨盆随踩踏上下轻微起伏）
      const bob = sim.grounded ? Math.sin(ca * 2) * .022 : Math.sin(time * 4) * .012;
      this.bodyG.position.y = 1.36 + bob - slideAmt * .14 + (sim.grounded ? 0 : .06);
      const cr = .17, cy = .38, cz = .02;
      for (let i = 0; i < 2; i++) {
        const side = i === 0 ? 1 : -1, ph = ca + i * Math.PI;
        const px = side * .155, py = cy + Math.sin(ph) * cr, pz = cz - Math.cos(ph) * cr;
        this.pedalMeshes[i].position.set(px, py, pz);
        // 髋部（相对 tilt）
        const hx = side * .135, hy = this.bodyG.position.y - .22, hz = .26;
        // 二段 IK（平面解 + 前向极点）
        _d.set(px - hx, py - hy, pz - hz);
        const d = Math.min(this._L1 + this._L2 - .01, Math.max(.1, _d.length()));
        _d.normalize();
        const a = (this._L1 * this._L1 - this._L2 * this._L2 + d * d) / (2 * d);
        const h = Math.sqrt(Math.max(0, this._L1 * this._L1 - a * a));
        // 极点：膝盖朝前 -Z 微外
        _tmp.set(side * .35, -.15, -1).normalize();
        _tmp.addScaledVector(_d, -_tmp.dot(_d)).normalize();
        const kx = hx + _d.x * a + _tmp.x * h, ky = hy + _d.y * a + _tmp.y * h, kz = hz + _d.z * a + _tmp.z * h;
        this._placeSeg(this.thighs[i], hx, hy, hz, kx, ky, kz);
        this._placeSeg(this.shins[i], kx, ky, kz, px, py, pz);
        this.feet[i].position.set(px, py + .015, pz);
        this.feet[i].rotation.set(Math.sin(ph) * .22 - pitch * .3, 0, 0);
      }

      // 羽翼开合与扇动：地面微收拢随踏板轻摆，跳跃二段大力扇翅，滑翔/飞行大展翼
      const gl = sim.gliding || sim.flying ? 1 : 0;
      this._open = this._open === undefined ? 0 : this._open + ((sim.grounded ? 0 : .95) - this._open) * Math.min(1, dt * (sim.grounded ? 7 : 11));
      const open = this._open;
      const flapRate = sim.jumps >= 2 ? 17 : 13;
      const flap = Math.sin(time * flapRate) * (sim.grounded ? .07 : .72) + (sim.grounded ? .12 : .15);
      for (const w of this.wings) {
        const s = w.side;
        // 地面收翼：向后大角度后掠贴身 + 翼尖自然下垂，展开时横展迎风
        w.shoulder.rotation.y = -s * (1 - open) * 1.50;
        w.shoulder.rotation.z = s * flap * open - s * (1 - open) * .22;
        w.shoulder.rotation.x = (1 - open) * .08 + (sim.grounded ? Math.sin(ca + s) * .015 : 0);
        const wFlap = Math.sin(time * flapRate - .9) * (sim.grounded ? .04 : .55) + .1;
        w.wrist.rotation.z = s * wFlap * open - s * (1 - open) * .12;
        w.wrist.rotation.y = -s * (1 - open) * .28 + s * Math.max(0, -wFlap) * .25 * open;
      }

      // 头部：朝海侧好奇张望 + 吃鱼抬头
      this.headG.rotation.y = Math.sin(time * .85) * .22 + (this.pouchPulse > 0 ? .12 : 0);
      this.headG.rotation.x = Math.sin(time * 2.3) * .045 - (sim.flying ? .22 : 0) + slideAmt * .28;
      this.pouchPulse = Math.max(0, this.pouchPulse - dt * 3.5);
      const pp = 1 + Math.sin(this.pouchPulse * Math.PI) * .65;
      this.pouch.scale.set(pp, pp, 1 + (pp - 1) * .35);

      // 颈巾三段链飘动（速度与上升气流驱动）
      const windA = clamp(speed / 30, .3, 1.5);
      for (let i = 0; i < 3; i++) {
        const seg = this.scarfSegs[i];
        seg.rotation.x = Math.sin(time * 14 - i * 1.4) * .32 - .28 * windA + (sim.y > 0 ? -.25 : 0);
        seg.rotation.y = Math.sin(time * 9 - i * 1.1 + i) * .22;
      }

      this.bubble.visible = !!sim.shield;
      if (this.bubble.visible) this.bubble.scale.setScalar(1 + Math.sin(time * 5) * .025);

      this.blob.position.set(p.x, .03, p.z);
      const hFade = clamp(1 - (sim.y || 0) / 12, 0, 1);
      this.blob.material.opacity = hFade * .34;
      const bs = 1 + (1 - hFade) * 1.2;
      this.blob.scale.set(bs, bs, 1);
    }

    eatFish() { this.pouchPulse = 1; }
  }

  function clampPitch(v, a, b) { return v < a ? a : v > b ? b : v; }

  G.Hero = Hero;
})();
