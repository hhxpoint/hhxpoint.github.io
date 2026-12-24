'use strict';
/* post.js — HDR HalfFloat 主缓冲（MSAA）→ 5 级 Bloom 降/升采样金字塔 → ACES 色调映射 + sRGB 输出 + 氛围后期 */
(() => {
  const { T } = G.paint;
  const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
  class Post {
    constructor(renderer, opt = {}) {
      this.r = renderer; this.levels = 5;
      const rt = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, magFilter: T.LinearFilter, minFilter: T.LinearFilter, depthBuffer: false, ...o });
      this.main = rt({ depthBuffer: true, samples: opt.phone ? 0 : 4 });
      this.chain = Array.from({ length: this.levels }, () => rt());
      this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.scene = new T.Scene();
      this.quad = new T.Mesh(new T.PlaneGeometry(2, 2)); this.quad.frustumCulled = false; this.scene.add(this.quad);
      const mk = (fs, u) => new T.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false });
      this.down = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px; uniform float th;
        vec3 san(vec3 v){ return clamp(mix(vec3(0.), v, vec3(equal(v, v))), vec3(0.), vec3(12.)); }
        vec3 s(vec2 o){ return san(texture2D(t, vUv+o*px).rgb); }
        void main(){ vec3 c=s(vec2(0.))*4.+s(vec2(-1.))+s(vec2(1.))+s(vec2(1.,-1.))+s(vec2(-1.,1.)); c/=8.;
          if(th>0.){ float l=max(c.r,max(c.g,c.b)); c*=smoothstep(th,th*2.1,l); } gl_FragColor=vec4(c,1.); }`, { t: { value: null }, px: { value: new T.Vector2() }, th: { value: 0 } });
      this.up = mk(`varying vec2 vUv; uniform sampler2D t; uniform vec2 px;
        vec3 san(vec3 v){ return clamp(mix(vec3(0.), v, vec3(equal(v, v))), vec3(0.), vec3(12.)); }
        void main(){ vec3 c=vec3(0.); for(int i=0;i<4;i++){ vec2 d=vec2(i<2?-1.:1., (i==0||i==2)?-1.:1.); c+=san(texture2D(t,vUv+d*px).rgb)*2.; vec2 e=i<2?vec2(i==0?-2.:2.,0.):vec2(0.,i==2?-2.:2.); c+=san(texture2D(t,vUv+e*px).rgb); }
          gl_FragColor=vec4(c/12.,1.); }`, { t: { value: null }, px: { value: new T.Vector2() } });
      this.up.blending = T.AdditiveBlending; this.up.transparent = true;
      const U = this.u = {
        t: { value: null }, b: { value: null }, uTime: G.U.uTime, uNoise: G.U.uNoise, uMid: G.U.uMid, uDeep: G.U.uDeep, uTop: G.U.uTop, uSun: G.U.uSun,
        bloom: { value: .38 }, speed: { value: 0 }, danger: { value: 0 }, asp: { value: 1 },
        gold: { value: 0 }, flash: { value: 0 }, cool: { value: 0 }, wind: { value: 0 },
      };
      this.comp = mk(`varying vec2 vUv; uniform sampler2D t,b,uNoise; uniform float uTime,bloom,speed,danger,asp,gold,flash,cool,wind; uniform vec3 uMid,uDeep,uTop,uSun;
        vec3 san(vec3 v){ return max(mix(vec3(0.), v, vec3(equal(v, v))), vec3(0.)); }
        void main(){
          vec2 uv=vUv, c=uv-.5; float tm=uTime;
          vec3 col=san(texture2D(t,uv).rgb);
          if(speed>.001){ vec3 s=col; for(int i=1;i<8;i++) s+=san(texture2D(t, uv-(uv-.5)*speed*float(i)*.012*smoothstep(.12,.6,length(c))).rgb); col=s/8.; }
          col+=san(texture2D(b,uv).rgb)*bloom*(1.+.22*gold);
          float v=smoothstep(.98,.30,length(c*vec2(.92,1.05)));
          col*=mix(.64,1.,v);
          col=mix(col, vec3(.95,.12,.08), danger*.42*smoothstep(.36,.82,length(c)));
          if(cool>.001){ float l=dot(col,vec3(.30,.59,.11)); col=mix(col, mix(vec3(l),col,.55)*vec3(.80,.90,1.32), cool*.72); col*=1.-cool*.36*smoothstep(.30,.80,length(c)); }
          if(gold>.001){ float l=dot(col,vec3(.30,.59,.11)), R=length(c*vec2(1.,.92)), an=atan(c.y,c.x)*.159155, e=smoothstep(.30,.74,R), ray=texture2D(uNoise, vec2(an*5., R*.22-tm*.42)).r*.6+texture2D(uNoise, vec2(an*11.+.3, R*.16-tm*.75)).g*.4;
            col=max(vec3(0.), mix(vec3(l),col,1.+.20*gold)); col*=mix(vec3(1.), vec3(1.10,1.02,.88), gold*.7); col=mix(col, mix(vec3(1.05,.42,.03), vec3(1.55,.98,.20), smoothstep(.45,.70,ray)), clamp(e*(.20+.95*smoothstep(.38,.66,ray))*(.88+.12*sin(tm*13.))*gold*.72,0.,.8)); }
          if(wind>.001){ float an=atan(c.y,c.x)*.159155; float st=smoothstep(.78,.95,texture2D(uNoise, vec2(an*9., length(c)*.6-tm*2.8)).r)*smoothstep(.35,.85,length(c)); col+=uTop*st*wind*.7; }
          if(flash>.001) col=mix(col, vec3(1.9,1.75,1.35), flash*(.42+.35*smoothstep(.0,.7,length(c))));
          gl_FragColor=vec4(col,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`, U);
    }
    size(w, h) { this.main.setSize(w, h); let a = w, b = h; for (const c of this.chain) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); c.setSize(a, b); } this.u.asp.value = w / h; }
    pass(mat, src, dst, clear = true) { const u = mat.uniforms; if (src) { u.t.value = src.texture; u.px.value.set(1 / src.width, 1 / src.height); } this.quad.material = mat; this.r.setRenderTarget(dst); this.r.autoClear = clear; this.r.render(this.scene, this.cam); }
    render(scene, cam) {
      const r = this.r; r.autoClear = true; r.setRenderTarget(this.main); if (!this.hot) { this.hot = true; r.compile(scene, cam); } r.render(scene, cam);
      const sh = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false;
      let s = this.main; this.chain.forEach((c, i) => { this.down.uniforms.th.value = i ? 0 : 1.28; this.pass(this.down, s, c); s = c; });
      for (let i = this.levels - 1; i > 0; i--) this.pass(this.up, this.chain[i], this.chain[i - 1], false);
      this.u.t.value = this.main.texture; this.u.b.value = this.chain[0].texture;
      this.quad.material = this.comp; r.setRenderTarget(null); r.autoClear = true; r.render(this.scene, this.cam);
      r.shadowMap.autoUpdate = sh;
    }
  }
  G.Post = Post;
})();
