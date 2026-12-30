'use strict';
/* 海水与天空的着色器：水墙、墙后的深海、追来的大浪、海沟、喷射水柱、鱼群、光束 */
(() => {
  const { T } = G.paint, U = G.U, C = G.CFG;

  const COMMON = /* glsl */`
    uniform float uTime, uFogD, uGlow, uCau, uStars;
    uniform sampler2D uNoise;
    uniform vec3 uDeep, uMid, uTop, uSkyA, uSkyB, uSun, uSunDir, uFogC;
    float fogK(float d){ return 1. - exp(-uFogD*uFogD*d*d); }
    vec3 deepCol(float v){ vec3 c=mix(mix(uDeep,uMid,.16), uMid, smoothstep(0.,.42,v)); return mix(c, uTop, smoothstep(.34,.80,v)*.85); }
    // 黄白斜纹：「黄色＝要跳」。u 公尺、v 0~1
    vec3 WARN(float u, float v){ float k=abs(fract((u+v*.6)/1.1)*2.-1.); return mix(vec3(1.35,1.30,1.16), vec3(1.40,.80,.0), smoothstep(.26,.34,k))*(.93+.17*sin(uTime*6.)); }
    vec3 foamCol(){ return mix(vec3(.93,1.,.98), uSun, .25) * (.55 + .5*min(1., dot(uSun, vec3(.4)))) + uTop*.12; }
  `;
  const OUT = /* glsl */`
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  `;
  const mat = (vs, fs, o = {}) => {
    const { uniforms, extensions, ...rest } = o;
    const needsDeriv = /\b(fwidth|dFdx|dFdy)\b/.test(fs);
    return new T.ShaderMaterial({
      uniforms: { ...U, ...uniforms }, vertexShader: COMMON + vs, fragmentShader: COMMON + fs,
      ...(needsDeriv || extensions ? { extensions: { ...(needsDeriv ? { derivatives: true } : {}), ...(extensions || {}) } } : {}),
      ...rest,
    });
  };

  const S = G.sea = { mat, OUT };                          // mat、OUT 也给 fx.js 做特效材质用

  // 大浪的侧面剖面 (z, y)：-z 是它前进的方向。r0 是白沫和浪壁的分界、rc 是浪顶（沿剖面的比例）
  {
    const P = [[-8.2, 0], [-7.2, 1.1], [-5.4, 1.9], [-3.5, 1.7], [-1.6, 1.9], [.7, 3.4], [2.6, 6.3], [3.3, 9.8], [2.5, 13], [.2, 15.6], [-3, 16.9], [-6.4, 16.3], [-9, 13.9], [-10.3, 10.6], [-10.6, 7.2]].map(p => new T.Vector3(0, p[1], p[0]));
    const cv = new T.CatmullRomCurve3(P), at = i => { const l = cv.getLengths((P.length - 1) * 40); return l[i * 40] / l[l.length - 1]; };
    S.WAVE = { pts: n => cv.getSpacedPoints(n), len: cv.getLength(), r0: at(4), rc: at(10) };
  }

  S.make = ({ low } = {}) => {
    const m = {};

    /* ── 两侧水墙。aP = (沿路距离, 高度0~1, 左右, 弯曲量)，aK 是起伏量 ── */
    const WALL_SHAPE = /* glsl */`
      vec3 shape(vec3 p, vec4 a, float k){
        float s=a.x, v=a.y, t=uTime;
        float curl = smoothstep(.66,1.,v);
        float bul = sin(s*.31+t*.8+v*2.)*.26 + sin(s*.117-t*.5+v*4.)*.36 + sin(s*.83+v*6.+t*1.5)*.09;
        bul *= .2+.8*smoothstep(0.,.35,v);
        float lean = -.75*sin(v*3.14159) + curl*curl*1.9;
        p.x -= a.z*(lean*a.w + bul*k);
        p.y += (sin(s*.53+t*1.1)*.42 + sin(s*1.7-t*1.6)*.2)*curl*k;
        return p;
      }`;
    m.wall = mat(/* glsl */`
      attribute vec4 aP; attribute float aK;
      varying vec2 vP; varying vec3 vW, vN, vT; varying float vD;
      ${WALL_SHAPE}
      void main(){
        vec3 p = shape(position, aP, aK);
        vec4 a1 = aP, a2 = aP; a1.x += .4; a2.y += .03;
        vec3 ps = shape(position + vec3(0.,0.,-.4), a1, aK), pv = shape(position + vec3(0.,.03*${C.WALL_H.toFixed(1)},0.), a2, aK);
        vec3 n = cross(ps-p, pv-p); n *= -sign(n.x*aP.z);
        vN = normalize(mat3(modelMatrix)*n); vT = normalize(mat3(modelMatrix)*vec3(0.,0.,-1.));
        vec4 w = modelMatrix*vec4(p,1.); vW = w.xyz; vP = aP.xy;
        vec4 mv = viewMatrix*w; vD = -mv.z; gl_Position = projectionMatrix*mv;
      }`, /* glsl */`
      varying vec2 vP; varying vec3 vW, vN, vT; varying float vD;
      float H(vec2 u){ return texture2D(uNoise, u + uTime*vec2(.010,.030)).r*.62 + texture2D(uNoise, u*2.7 + uTime*vec2(-.021,.052)).g*.38; }
      void main(){
        float s = vP.x, v = vP.y, t = uTime;
        vec2 uv = vec2(s*.045, v*.62);
        #ifdef LOW                                            // 轻量画面：取样从 17 次减到 7 次
          vec4 a0 = texture2D(uNoise, uv + t*vec2(.010,.030)); float h0 = a0.r; vec2 g = (a0.gb-.5)*2.4;
        #else
          float e = .011, h0 = H(uv);
          vec2 g = vec2(H(uv+vec2(e,0.))-h0, H(uv+vec2(0.,e))-h0)/e;
        #endif
        vec3 V = normalize(cameraPosition - vW);
        vec3 N = normalize(vN - vT*g.x*.15 - vec3(0.,1.,0.)*g.y*.12);
        float ndv = clamp(abs(dot(N,V)),0.,1.), fr = pow(1.-ndv, 3.5);

        // 水体：由深到浅，越靠近水面越透光
        float hh = v + (h0-.5)*.20;
        vec3 body = mix(mix(uDeep,uMid,.30), uMid, smoothstep(-.05,.42,hh));
        body = mix(body, uTop, smoothstep(.36,1.02,hh)*.80);
        // 光柱：用视线往水里推两层，走动时有深度
        vec2 par = vec2(dot(V,vT), V.y*.07)/max(ndv,.22);
        float r1 = texture2D(uNoise, vec2((s-par.x*2.2)*.021 + v*.07 + t*.003, .31+t*.002)).r;
        #ifdef LOW
          float r2 = 1.-r1, c1 = a0.a, flow = texture2D(uNoise, vec2(s*.36, v*.30 + t*.085)).r;
        #else
          float r2 = texture2D(uNoise, vec2((s-par.x*5.5)*.013 - v*.05 - t*.002, .77-t*.002)).g, c1 = texture2D(uNoise, uv*1.1 + t*vec2(.011,.016) + g*.01).a;
          float flow = texture2D(uNoise, vec2(s*.36, v*.30 + t*.085)).r*.6 + texture2D(uNoise, vec2(s*.95+.3, v*.55 + t*.14)).g*.4;
        #endif
        body += uTop*uSun*(smoothstep(.46,.86,r1)*.28 + smoothstep(.50,.88,r2)*.20)*smoothstep(.02,.75,v);
        // 水面折射的柔光，只在上半部
        body += uTop*uSun*c1*.30*smoothstep(.45,1.,v)*uCau;
        // 往下流的水帘纹
        body *= .80 + .38*smoothstep(.32,.72,flow);

        vec3 R = reflect(-V, N);
        vec3 sky = mix(uSkyB, uSkyA, clamp(R.y*1.1,0.,1.));
        vec3 col = mix(body, mix(sky, uTop, .5)*.9, fr*.22);
        col += uSun*pow(max(dot(R,uSunDir),0.), 14.)*.07;
        // 夜光浮游生物
        float pk = uGlow>.3 ? texture2D(uNoise, uv*5.3 + t*vec2(.01,-.013)).b : 0.;
        col += uGlow*vec3(.08,.75,.85)*smoothstep(.82,.97,pk)*smoothstep(.25,.7,h0)*.5;

        // 泡沫：厚厚的浪顶、垂下来的水条、底部翻滚的白沫
        vec4 nn = texture2D(uNoise, vec2(s*.052, .13 + t*.010)); float n0 = nn.r, n1 = texture2D(uNoise, vec2(s*.19, v*1.3 + t*.14)).g, bb = texture2D(uNoise, vec2(s*.30, v*3.6 + t*.09)).b;
        float lip = .875 - (n0-.5)*.20 + (n1-.5)*.10;
        float crest = smoothstep(lip-.012, lip+.045, v + (bb-.5)*.035);
        #ifdef LOW
          float len = .10 + .62*smoothstep(.42,.80,nn.g), comb = smoothstep(.50,.76, texture2D(uNoise, vec2(s*.62, v*.10 + t*.085)).r);
        #else
          float len = .10 + .62*smoothstep(.42,.80,texture2D(uNoise, vec2(s*.083+.37, .52)).g);
          float comb = smoothstep(.52,.74, texture2D(uNoise, vec2(s*.62, v*.10 + t*.085)).r*.7 + texture2D(uNoise, vec2(s*1.7, v*.34 + t*.17)).g*.3);
        #endif
        float run = comb*smoothstep(lip-len, lip-.02, v)*(.62+.38*smoothstep(.3,.7,n1));
        float base = smoothstep(.115,.052, v + (n1-.5)*.075)*(.55+.45*bb);
        float foam = clamp(max(crest, max(run, base)), 0., 1.);
        vec3 fc = foamCol()*mix(.66,1.06, clamp(bb*.75 + (v-lip)*3.2 + .12, 0., 1.));      // 泡沫下缘带一点阴影才有厚度
        fc = mix(fc, uTop, (1.-crest)*.22);
        col = mix(col, fc, foam*.94);

        float a = mix(.60,.985, fr); a = max(a, smoothstep(.45,.86,v)*.97); a = max(a, foam);
        a *= smoothstep(1.03,.965, v + (n1-.5)*.11 + (bb-.5)*.05);
        col = mix(col, uFogC, fogK(vD)*.88);
        gl_FragColor = vec4(col, a);
        ${OUT}
      }`, { transparent: true, side: T.DoubleSide, depthWrite: true, defines: low ? { LOW: 1 } : {} });

    /* ── 水墙后面的深海背景 ── */
    m.deep = mat(/* glsl */`
      attribute vec4 aP; varying vec2 vP; varying float vD;
      mat3 xxTranspose(mat3 m){ return mat3(m[0].x,m[1].x,m[2].x, m[0].y,m[1].y,m[2].y, m[0].z,m[1].z,m[2].z); }
      void main(){
        vec3 p = position; vec3 c = xxTranspose(mat3(modelMatrix))*(cameraPosition - modelMatrix[3].xyz);
        // 上缘刚好躲在浪顶后面，远看才不会从浪顶上方露出一块
        float gap = ${C.W.toFixed(1)} - .7 - sign(p.x)*c.x, top = 12.6;
        if(aP.y > .5) p.y = gap > .3 ? clamp(c.y + (top-c.y)*(1. + (abs(p.x)-${C.W.toFixed(1)}+.7)/gap), top, 60.) : top;
        vP = vec2(aP.x, (p.y+3.)/26.); vec4 mv = modelViewMatrix*vec4(p,1.); vD=-mv.z; gl_Position = projectionMatrix*mv; }`, /* glsl */`
      varying vec2 vP; varying float vD;
      void main(){
        float v = min(vP.y, 1.), n = texture2D(uNoise, vec2(vP.x*.012+uTime*.002, v*.2)).r;
        vec3 c = deepCol(v+(n-.5)*.16*smoothstep(.17,.3,v));
        float ray = texture2D(uNoise, vec2(vP.x*.024 + v*.09 - uTime*.004, .7)).g;
        c += uTop*uSun*smoothstep(.45,.9,ray)*.30*smoothstep(.03,.6,v);
        float pk = texture2D(uNoise, vec2(vP.x*.12, v*2.7) + uTime*vec2(.006,-.01)).b;
        c += uGlow*vec3(.06,.55,.7)*smoothstep(.86,.98,pk)*.4;
        c = mix(c, uFogC, fogK(vD)*.8);
        gl_FragColor = vec4(c,1.);
        ${OUT}
      }`, { side: T.DoubleSide });

    /* ── 墙后面的海床。uv.x 是离墙多远 0→1 ── */
    m.bed = mat(/* glsl */`
      varying vec2 vU; varying vec3 vW; varying float vD; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec2 vU; varying vec3 vW; varying float vD;
      void main(){
        vec2 p=vW.xz; float t=uTime, r=texture2D(uNoise,p*vec2(.05,.05)).r, rip=.5+.5*sin(p.y*3.1+p.x*.7+r*9.);
        vec3 c=mix(vec3(.46,.40,.28),vec3(.74,.66,.46),rip*.45+r*.55)*(uSun*.42+uTop*.35);
        c+=uTop*uSun*smoothstep(.08,.8,min(texture2D(uNoise,p*.075+t*vec2(.014,.01)).a,texture2D(uNoise,p*.10-t*vec2(.011,.016)+.4).a)*1.2)*.55*uCau;
        c=mix(c, deepCol((vW.y+3.)/26.), .26+.74*smoothstep(.0,.92,vU.x));
        gl_FragColor=vec4(mix(c,uFogC,fogK(vD)*.8),1.);
        ${OUT}
      }`);

    /* ── 墙脚拍岸的薄浪。uv.x 0 靠路 → 1 靠墙 ── */
    m.swash = mat(/* glsl */`
      varying vec2 vU; varying float vD; void main(){ vU=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec2 vU; varying float vD;
      void main(){
        float t=uTime, s=vU.y, n=texture2D(uNoise, vec2(s*.055, t*.013)).r, m=texture2D(uNoise, vec2(s*.21, vU.x*.35-t*.03)).g, b=texture2D(uNoise, vec2(s*.40, vU.x*.62+t*.02)).b*.6+texture2D(uNoise, vec2(s*.17+.4, vU.x*.8-t*.015)).r*.4;
        float e=.40+(n-.5)*.75+sin(t*.95+s*.13+n*5.)*.13, d=vU.x-e+(m-.5)*.16;
        float wet=smoothstep(-.02,.05,d), line=smoothstep(-.02,.03,d)*smoothstep(.17,.05,d), old=smoothstep(.02,.0,abs(d+.13+.05*sin(t*.95+s*.13)))*.35;
        float inner=smoothstep(.40,.72,b+(vU.x-.62)*.9);
        float f=clamp(max(line, inner*wet)+old,0.,1.);
        vec3 c=mix(mix(uMid,uTop,.55), foamCol(), f);
        gl_FragColor=vec4(mix(c,uFogC,fogK(vD)*.85), clamp(wet*.42+f*.75,0.,.97)*smoothstep(1.02,.98,vU.x));
        ${OUT}
      }`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });

    /* ── 地上的转弯标线。uv.x 每 1 是一个箭头（朝 +u 指），uv.y 沿路 0→1 ── */
    m.arrow = mat(/* glsl */`
      varying vec2 vU; varying float vD; void main(){ vU=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec2 vU; varying float vD;
      void main(){
        float y=abs(vU.y*2.-1.), x=vU.x+y*.52, id=floor(x), f=fract(x);               // 斜的带子，正中间往前凸
        // 每个箭头各自的边界：左右、上下
        float ex=fwidth(x), ey=fwidth(y), n=vU.x-(f-0.)+0.;
        float dx=min(f-.10, .66-f), dy=1.-y, d=min(dx/max(ex,1e-4), dy/max(ey,1e-4));
        float edge=min(dx/.085, dy/.10), a=clamp(d+.5,0.,1.);
        float lit=pow(.5+.5*cos((id-uTime*2.4)*2.094), 3.);                           // 亮光往转弯的方向跑
        vec3 red=vec3(.93,.20,.07)*(.92+.85*lit), rimc=vec3(1.,.95,.84);
        vec3 c=mix(rimc, red, smoothstep(.75,1.25,edge));
        gl_FragColor=vec4(mix(c,uFogC,fogK(vD)*.7), a*.96);
        ${OUT}
      }`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });

    /* ── 追在后面的大浪。aP = (横向公尺, 沿剖面 0 前缘→1 浪唇尖)，aN 是剖面法线 (z,y)，朝内凹那一面 ── */
    m.wave = mat(/* glsl */`
      attribute vec2 aP, aN; varying vec2 vQ; varying vec3 vW, vN; varying float vD, vV, vL;
      float lump(vec2 q){ float t=uTime; return texture2D(uNoise, q*vec2(.040,.034)+vec2(t*.006,-t*.045)).r*.60 + texture2D(uNoise, q*vec2(.105,.090)+vec2(-t*.012,-t*.11)).g*.28 + texture2D(uNoise, q*vec2(.21,.18)+vec2(0.,-t*.17)).b*.12; }
      void main(){
        float x=aP.x, v=aP.y, t=uTime, g=(v-WC)/(1.-WC); vec2 q=vec2(x, v*WLEN); vec3 p=position;
        float edge=smoothstep(3.2,8.4,abs(x-.5)), up=smoothstep(WR0,WC,v), fall=smoothstep(0.,1.,g);
        // 中间最高，两肩落到水墙的高度；每一处卷得快慢不同
        float cx=sin(x*.62+t*.45)*.6+sin(x*1.35-t*.7+1.7)*.4;
        p.y*=1.+up*(.035*sin(x*.8+t*.3) - .17*edge);
        p.z-=up*up*(cx*.7+.35*sin(t*.55))*(1.-edge*.7);
        p.y-=fall*(cx*1.25+.5)*(1.-edge); p.z+=fall*edge*3.2; p.y+=fall*edge*2.6;
        p.z+=sin(x*.5+t*.9)*.45*(1.-up);
        vec3 N=vec3(0.,aN.y,aN.x), T2=vec3(0.,aN.x,-aN.y); float A=mix(2.4,.22,smoothstep(WR0-.04,WR0+.06,v))+.5*smoothstep(-.35,.05,g)+1.3*smoothstep(-.05,.08,g)*smoothstep(.42,.16,g), e=.32, h=lump(q);
        float gx=(lump(q+vec2(e,0.))-h)/e, gv=(lump(q+vec2(0.,e))-h)/e;
        p+=N*(h-.38)*A*(g>-.3?-1.:1.);
        vN=normalize(mat3(modelMatrix)*(N - vec3(1.,0.,0.)*gx*A*1.25 + T2*gv*A*1.25)); vL=h;
        p.y=max(p.y,-.02);
        vec4 w=modelMatrix*vec4(p,1.); vW=w.xyz; vQ=q; vV=v; vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec2 vQ; varying vec3 vW, vN; varying float vD, vV, vL;
      void main(){
        float v=vV, t=uTime, f=(v-WR0)/(WC-WR0), g=(v-WC)/(1.-WC); vec2 q=vQ; vec3 V=normalize(cameraPosition-vW), N=normalize(vN); bool inner=gl_FrontFacing; if(!inner) N=-N;
        // 水沿着浪壁往上卷、翻过浪顶再落下，条纹都跟着流
        float wx=q.x + .8*sin(q.y*.22+q.x*.25+t*.25);
        float s1=texture2D(uNoise, vec2(wx*.085, q.y*.010-t*.035)).r, s2=texture2D(uNoise, vec2(wx*.24+.3, q.y*.020-t*.075)).g, s3=texture2D(uNoise, vec2(wx*.55+.7, q.y*.036-t*.12)).r;
        float bb=texture2D(uNoise, vec2(q.x*.20, q.y*.17-t*.14)).b, b2=texture2D(uNoise, vec2(q.x*.47+.2, q.y*.36-t*.26)).b, line=s1*.42+s2*.36+s3*.22;
        float fineL=texture2D(uNoise, vec2(wx*1.25, q.y*.055-t*.19)).g;
        vec3 c; float foam; vec3 dusk=mix(uDeep,uMid,.62);
        if(g<0. || inner){
          // 浪壁：底下深、中段透光，往上进到浪洞的阴影里
          float k=f+(s1-.5)*.26;
          c=mix(uDeep*1.05, uMid, smoothstep(-.05,.36,k)); c=mix(c, uTop, smoothstep(.20,.60,k)*(.34+.36*smoothstep(.35,.65,line)));
          c+=uTop*uSun*.40*smoothstep(.22,.50,k)*smoothstep(.95,.58,k)*smoothstep(.35,.75,s2);
          c=mix(c, dusk, .85*smoothstep(.55,.98,f)*(1.-.55*smoothstep(.45,1.,g)));
          c*=.82+.36*smoothstep(.36,.64,line); c+=uTop*.20*smoothstep(.56,.72,fineL)*smoothstep(0.,.25,f);
          foam=smoothstep(.565,.63,line)*smoothstep(-.02,.2,f)*(.20+.80*smoothstep(.36,.6,s3*.6+fineL*.4))*mix(.92,.30,smoothstep(.55,.95,f));
        } else {
          // 浪唇正面：透光的水帘，越往下越碎
          c=mix(mix(uMid,uTop,.70), mix(uMid,uTop,.18), smoothstep(.0,.7,g+(s1-.5)*.5)); c+=uTop*uSun*.22*(.3+s2)*smoothstep(1.1,.2,g);
          c*=.74+.46*smoothstep(.36,.66,line); c+=uTop*.22*smoothstep(.56,.72,fineL);
          foam=smoothstep(.61-.23*smoothstep(.1,.95,g), .70-.20*smoothstep(.1,.95,g), line*.8+fineL*.2)*.95;
        }
        // 浪顶与浪唇边缘的厚泡沫
        float rag=(s2-.5)*.9+(bb-.5)*.30+(b2-.5)*.16;
        foam=max(foam, smoothstep(.62,.80,g+rag*.42)); if(!inner) foam=max(foam, smoothstep(.27,.17,g+rag*.34)*smoothstep(-.12,-.02,g));
        // 脚边翻滚的白沫
        float roll=smoothstep(WR0+.045, WR0-.03, v+(s2-.5)*.10+(bb-.5)*.05); foam=clamp(max(foam,roll),0.,1.);
        float l=clamp(dot(N,normalize(uSunDir+vec3(0.,.35,0.)))*.5+.5,0.,1.), hol=smoothstep(.24,.60,vL), sh=clamp(mix(.10+.62*smoothstep(.34,.66,line*.55+fineL*.45)+(b2-.5)*.42+.22*(1.-clamp(g,0.,1.)), l*(.30+.70*hol)+(bb-.5)*.25, max(roll, smoothstep(.34,.12,g)*step(0.,g)*.8)),0.,1.);
        vec3 fc=mix(uTop*.66+uMid*.18, foamCol()*1.16, smoothstep(.14,.72,sh)); if(inner&&g>0.) fc=mix(fc*.8,dusk,.35);
        c=mix(c, fc, foam*.97);
        c+=uGlow*vec3(.05,.55,.75)*(.10*foam+.18*smoothstep(.6,.9,s2));
        float fr=pow(1.-clamp(abs(dot(N,V)),0.,1.),3.); c=mix(c, mix(uSkyB,uTop,.6), fr*.14*(1.-foam));
        // 浪唇边缘碎成一条条水指头和水珠
        float tip=abs(fract(wx*.72+s3*.7)*2.-1.), cut=max(.80+(s2-.5)*.75+(s3-.5)*.30, mix(.30,.76,smoothstep(1.8,4.4,abs(q.x)))); cut=min(cut, .985-.34*tip*tip);   // 两肩不能撕太开（会看到天空），尾端收成尖的
        float a=1.-smoothstep(-.02,.02,g-cut); a=max(a, smoothstep(.70,.78,b2+(cut-g)*1.6)*smoothstep(1.,.9,g));
        a*=smoothstep(-.004,.018, v+(bb-.5)*.02); if(a<.04) discard;
        c=mix(c,uFogC,fogK(vD)*.7);
        gl_FragColor=vec4(c,a);
        ${OUT}
      }`, { transparent: true, side: T.DoubleSide, depthWrite: true, forceSinglePass: true, defines: { WLEN: S.WAVE.len.toFixed(2), WR0: S.WAVE.r0.toFixed(3), WC: S.WAVE.rc.toFixed(3) } });

    m.shade = mat('varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      'varying vec2 vU; void main(){ gl_FragColor=vec4(uDeep*.28, .62*smoothstep(0.,.75,vU.y)*smoothstep(0.,.12,vU.x)*smoothstep(1.,.88,vU.x)); }', { transparent: true, depthWrite: false });

    /* ── 追到脚边的碎浪 ── */
    m.wash = mat(/* glsl */`
      varying vec2 vU; varying float vD, vH;
      void main(){ vU=uv; vec3 p=position; float back=1.-uv.y;
        float n=texture2D(uNoise, vec2(uv.x*1.1, uv.y*1.3 - uTime*.55)).r, n2=texture2D(uNoise, vec2(uv.x*2.3+.4, uv.y*2.4 - uTime*.8)).g;
        vH = back*back*2.6*(.45+n) + (n2-.4)*.55*smoothstep(0.,.18,back); p.y += max(.03, vH);
        vec4 mv=modelViewMatrix*vec4(p,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec2 vU; varying float vD, vH;
      void main(){
        float t=uTime, back=1.-vU.y;
        float a=texture2D(uNoise, vec2(vU.x*1.6, vU.y*1.5-t*.62)).r, b=texture2D(uNoise, vec2(vU.x*4.2, vU.y*3.6-t*.8)).b, c=texture2D(uNoise, vec2(vU.x*2.6+.3, vU.y*2.2-t*.5)).g;
        float edge=smoothstep(.02,.15, back+(a-.5)*.2+(b-.5)*.08);
        float foam=clamp(smoothstep(.34,.66,c*.6+b*.5)+smoothstep(.22,.05,back+(a-.5)*.2)*.8,0.,1.);
        vec3 col=mix(mix(uMid,uTop,.45+.4*vH*.3), foamCol()*1.05, foam);
        col+=uGlow*vec3(.05,.5,.7)*(1.-foam)*.4;
        gl_FragColor=vec4(col, edge*(.72+.28*foam)*smoothstep(0.,.05,vU.x)*smoothstep(1.,.95,vU.x));
        ${OUT}
      }`, { transparent: true, depthWrite: false, side: T.DoubleSide });

    /* ── 海沟：从里面看的盒子 ── */
    m.gap = mat(/* glsl */`
      varying vec3 vL, vN; varying float vD;
      void main(){ vL=(modelMatrix*vec4(position,1.)).xyz; vN=normal; vec4 mv=modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec3 vL, vN; varying float vD;
      void main(){
        float y=vL.y, t=uTime; vec3 c;
        float rk=texture2D(uNoise, vec2((vL.x+vL.z)*.13, y*.32)).r;
        // 一进去就是青黑色的深渊，四个海域的路面都比它亮很多
        vec3 rock=mix(vec3(.05,.10,.12), vec3(.16,.27,.30), rk)*(uSun*.30+uTop*.30+.12), abyss=mix(uDeep*.16, vec3(.0,.012,.022), .5);
        c=mix(abyss, rock, smoothstep(-1.25,-.20,y));
        if(abs(vN.y)>.5){ vec2 p=vL.xz*.09; float a=texture2D(uNoise,p+t*vec2(.03,.05)).r, b=texture2D(uNoise,p*1.8+vec2(a*.3)-t*vec2(.05,.02)).a;
          c=abyss+uMid*.10*a+uTop*b*.10*(1.+uGlow); }
        else if(y>-.15) c=WARN(vL.x+vL.z, .5);                          // 洞口一圈黄边
        else if(y>-.21) c=vec3(.01,.05,.08);
        c=mix(c,uFogC,fogK(vD)*.6);
        gl_FragColor=vec4(c,1.);
        ${OUT}
      }`, { side: T.BackSide });

    /* ── 断路前后的警示带：黄色＝要跳。uv = (横向公尺, 0 前缘→1 洞口) ── */
    m.warn = mat(/* glsl */`
      varying vec2 vU; varying float vD; void main(){ vU=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec2 vU; varying float vD;
      void main(){ vec3 c=WARN(vU.x, vU.y); c=mix(c, vec3(.01,.07,.13), max(smoothstep(.10,.06,vU.y), smoothstep(.95,.98,vU.y)*.8));
        gl_FragColor=vec4(mix(c,uFogC,fogK(vD)*.35),1.);
        ${OUT}
      }`, { side: T.DoubleSide });

    /* ── 水柱：从一边的喷口喷到另一边。uOn 0→1 是喷出进度；uLow 1 是贴地的那种 ── */
    const JET = { uOn: { value: 0 }, uLow: { value: 0 } };
    m.jet = mat(/* glsl */`
      uniform float uOn, uLow; varying vec2 vU; varying vec3 vN, vV; varying float vD;
      void main(){ vU=uv; vec3 p=position; float x=uv.y, t=uTime;
        float n=texture2D(uNoise, vec2(uv.x*2., x*.9-t*1.3)).r, n2=texture2D(uNoise, vec2(uv.x*3.+.4, x*2.2-t*2.2)).g;
        p.xz*=(.76+.34*n+.20*n2)*(1.+.22*smoothstep(.86,1.,x))*smoothstep(uOn+.02,uOn-.10,x*.96);
        vN=normalMatrix*normal; vec4 w=modelMatrix*vec4(p,1.); if(uLow>.5) w.y=max(w.y,.03);
        vec4 mv=viewMatrix*w; vV=-mv.xyz; vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      uniform float uOn, uLow; varying vec2 vU; varying vec3 vN, vV; varying float vD;
      void main(){
        float x=vU.y, t=uTime;
        float a=texture2D(uNoise, vec2(vU.x*2., x*.50-t*1.5)).r, l=texture2D(uNoise, vec2(vU.x*6., x*.30-t*1.8)).g, b=texture2D(uNoise, vec2(vU.x*4., x*2.0-t*2.6)).b;
        float fr=1.-abs(dot(normalize(vN),normalize(vV)));
        // 中间深青、边缘白，跟奶油色的路面拉开
        vec3 core=mix(mix(uDeep,uMid,.60), vec3(.0,.24,.34), .45), c=mix(core, mix(uMid,vec3(.02,.55,.62),.5), smoothstep(.36,.66,a)*.75);
        float f=clamp(smoothstep(.52,.80,fr+(a-.5)*.45)+smoothstep(.60,.70,l)*.55+smoothstep(.80,.94,b)*.7,0.,1.);
        c=mix(c, foamCol()*1.22, f); c+=uGlow*vec3(.03,.42,.55)*(.25+.55*f);
        gl_FragColor=vec4(mix(c,uFogC,fogK(vD)*.7), (.86+.14*f)*smoothstep(uOn, uOn-.05, x*.96+(b-.5)*.1));
        ${OUT}
      }`, { transparent: true, side: T.DoubleSide, depthWrite: false, uniforms: JET });
    // 水柱在路面上的样子：高的投下一条深色影带，低的溅起两排白沫。uv.x 沿水柱、uv.y 前后
    m.jetfloor = mat(/* glsl */`
      varying vec2 vU; varying float vD; void main(){ vU=uv; vec4 mv=modelViewMatrix*vec4(position,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      uniform float uOn, uLow; varying vec2 vU; varying float vD;
      void main(){
        float t=uTime, d=abs(vU.y-.5)*2.; vec4 c;
        if(uLow<.5) c=vec4(uDeep*.22, (.34+.40*min(uOn,1.))*smoothstep(1.,.45,d));
        else {
          float n=texture2D(uNoise, vec2(vU.x*1.1-t*.9, vU.y*.35+t*.05)).r, b=texture2D(uNoise, vec2(vU.x*1.9-t*1.3, vU.y*.55)).b;
          float e=.66+(n-.5)*.75+(b-.5)*.22, f=smoothstep(e+.05,e-.06,d);
          vec3 k=mix(mix(uMid,uTop,.35), foamCol()*1.2, smoothstep(.30,.62,b*.6+n*.45+d*.25));
          c=vec4(k+uGlow*vec3(.02,.25,.35)*f, f*.96*smoothstep(uOn,uOn-.06,vU.x*.96));
        }
        gl_FragColor=vec4(mix(c.rgb,uFogC,fogK(vD)*.7), c.a);
        ${OUT}
      }`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6, uniforms: JET });
    // 飞鱼在路面上的影子
    m.blob = mat(`varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }`,
      `varying vec2 vU; void main(){ gl_FragColor=vec4(uDeep*.2, .62*smoothstep(1.,.25,length(vU))); }`, { transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 });

    /* ── 泡泡（壳的包装）与玻璃感外膜 ── */
    const BUB = [/* glsl */`
      varying vec3 vN, vV; varying vec3 vP; varying float vD;
      void main(){ vec3 p=position*(1.+.035*sin(uTime*3.+position.y*5.)+.03*sin(uTime*2.3+position.x*6.)); vP=position;
        vN=normalMatrix*normal; vec4 mv=modelViewMatrix*vec4(p,1.); vV=-mv.xyz; vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec3 vN, vV; varying vec3 vP; varying float vD;
      void main(){
        vec3 N=normalize(vN), V=normalize(vV); float f=pow(1.-abs(dot(N,V)),2.2);
        vec3 iri=.55+.45*cos(6.283*(f*1.2+vP.y*.35+uTime*.12+vec3(0.,.33,.67)));
        float hl=smoothstep(.955,.985,dot(N,normalize(vec3(-.45,.62,.64))))+.6*smoothstep(.975,.99,dot(N,normalize(vec3(.5,-.45,.72))));
        vec3 c=mix(vec3(.75,1.,.97),iri,.6)*(.4+1.1*f)+hl*1.4;
        gl_FragColor=vec4(c, (.10+.85*f+hl)*(1.-fogK(vD)));
        #ifdef PICK                                              // 可以捡的壳：泡泡后半球衬深青色，壳才跳得出来
          if(gl_FrontFacing) gl_FragColor.a=clamp(.04+1.1*f+hl,0.,1.);
          else gl_FragColor=vec4(mix(uDeep,uMid,.55+.35*vP.y)*(.75+.5*uGlow)+vec3(0.,.10,.11), .30+.55*smoothstep(.05,.6,abs(dot(N,V))));
        #endif
        ${OUT}
      }`];
    m.bubble = mat(...BUB, { transparent: true, depthWrite: false });
    m.pick = mat(...BUB, { transparent: true, depthWrite: false, side: T.DoubleSide, defines: { PICK: 1 } });

    /* ── 壳底下的青绿光环：远远就知道哪条车道有壳可以捡 ── */
    m.ring = mat('varying vec2 vU; void main(){ vU=uv*2.-1.; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', /* glsl */`
      varying vec2 vU; void main(){ float r=length(vU), w=fract(uTime*.7);
        float line=smoothstep(.13,.09,abs(r-.82)), core=smoothstep(.055,.025,abs(r-.82)), rip=smoothstep(.10,.0,abs(r-.82*w))*(1.-w), a=clamp(line+rip*.8+.34*smoothstep(.82,.70,r),0.,1.);
        gl_FragColor=vec4(mix(vec3(.0,.40,.46)*(1.+uGlow*.5), vec3(1.25,1.55,1.5), clamp(core+rip*.55,0.,1.)), a);
        ${OUT}
      }`, { transparent: true, depthWrite: false });

    /* ── 天空 ── */
    m.sky = mat(/* glsl */`
      varying vec3 vP; void main(){ vP=position; vec4 p=projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position=p.xyww; }`, /* glsl */`
      varying vec3 vP;
      void main(){
        vec3 d=normalize(vP); float h=clamp(d.y,0.,1.);
        vec3 c=mix(uSkyB,uSkyA,smoothstep(-.02,.46,h));
        vec2 q=d.xz/(d.y+.32); float n=texture2D(uNoise,q*.10+uTime*.0016).r*.6+texture2D(uNoise,q*.27-uTime*.0021).g*.4;
        c=mix(c, mix(uSkyB,vec3(1.),.55)*(.55+.55*min(1.,dot(uSun,vec3(.34)))), smoothstep(.55,.80,n)*smoothstep(.01,.16,d.y)*(1.-uStars*.75)*.85);
        float s=max(dot(d,uSunDir),0.); c+=uSun*(pow(s,900.)*5.+pow(s,24.)*.28);
        // 星星：每格最多一颗，圆的、大小不一、慢慢闪
        vec2 sp=d.xz/(d.y+.25)*44., g=floor(sp); float r=fract(sin(dot(g,vec2(12.99,78.23)))*43758.5), r2=fract(r*91.7), rs=.10+.26*r2*r2;
        c+=uStars*step(.90,r)*smoothstep(rs,rs*.15,length(fract(sp)-.5-(vec2(r2,fract(r*37.))-.5)*.4))*(.55+.45*sin(uTime*1.6+r*300.))*(.6+1.6*r2)*smoothstep(.05,.4,d.y)*vec3(.9,1.,1.2);
        c=mix(uFogC, c, smoothstep(-.03,.10,d.y));
        gl_FragColor=vec4(c,1.);
        ${OUT}
      }`, { side: T.BackSide, depthWrite: false, depthTest: true });

    /* ── 墙里的鱼群。aA=(起点,高,深,大小) aB=(速度,相位,发光,侧边) ── */
    m.fish = mat(/* glsl */`
      attribute vec4 aA, aB; attribute vec3 aC, color; uniform float uLen; varying vec3 vC, vN; varying float vD, vIn;
      void main(){
        float t=uTime, sp=aB.x, s=mod(aA.x+t*sp, uLen);
        vec3 p=position*aA.w; p.x+=sin(position.z*3.4-t*(5.+abs(sp)*4.)+aB.y)*.13*aA.w*(position.z+.6);
        vec3 n=normal; if(sp<0.){ p.xz=-p.xz; n.xz=-n.xz; }
        p+=vec3(aB.w*(${C.W.toFixed(1)}+aA.z), aA.y+sin(t*.7+aB.y)*.35, -s);
        vC=aC*color; vN=mat3(modelMatrix)*n; vIn=aA.z; vec4 mv=modelViewMatrix*vec4(p,1.); vD=-mv.z; vC*=1.+aB.z*uGlow; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec3 vC, vN; varying float vD, vIn;
      void main(){ float l=.42+.75*clamp(vN.y*.6+.5,0.,1.); vec3 c=vC*l*(uSun*.34+uTop*.4+.12);
        c=mix(c, uMid, smoothstep(.5,8.,vIn)*.72); c=mix(c,uFogC,fogK(vD)*.85); gl_FragColor=vec4(c,1.);
        ${OUT}
      }`, { side: T.DoubleSide, uniforms: { uLen: { value: 100 } } });

    /* ── 大型生物。uKind 1 鲸鱼 2 𫚉鱼 3 海龟；uIn 是在水里多深 ── */
    m.beast = mat(/* glsl */`
      attribute vec3 color, fx; uniform float uKind, uIn; varying vec3 vC, vN; varying float vD;
      void main(){ vec3 p=position; float t=uTime, a=abs(p.x);
        if(uKind<1.5){ float k=clamp((p.z+5.)/9.,0.,1.); p.y+=sin(p.z*.42-t*1.5)*.7*k*k; if(a>1.4&&p.z<1.) p.y+=sin(t*1.3)*(a-1.4)*.35; }
        else if(uKind<2.5){ p.y+=sin(t*1.9-a*.9)*a*a*.17; p.y+=sin(t*1.9-p.z*.5)*.1; }
        else if(a>.6){ p.y+=sin(t*2.6+p.z)*(a-.6)*.75; p.z+=cos(t*2.6)*(a-.6)*.3; }
        vC=color; vN=mat3(modelMatrix)*normal; vec4 mv=modelViewMatrix*vec4(p,1.); vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      uniform float uIn; varying vec3 vC, vN; varying float vD;
      void main(){ vec3 n=normalize(vN); float l=.34+.8*clamp(n.y*.6+.45,0.,1.); vec3 c=vC*l*(uSun*.36+uSkyA*.25+uTop*.22);
        c=mix(c,uMid,uIn); c=mix(c,uFogC,fogK(vD)*.8); gl_FragColor=vec4(c,1.);
        ${OUT}
      }`, { side: T.DoubleSide, uniforms: { uKind: { value: 1 }, uIn: { value: .45 } } });

    /* ── 斜射进来的光束 ── */
    m.rays = mat(/* glsl */`
      varying vec2 vU; varying float vD; varying vec3 vW; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vec4 mv=viewMatrix*w; vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec2 vU; varying float vD; varying vec3 vW;
      void main(){ float x=fract(vU.x), n=texture2D(uNoise, vec2(vU.x*.31+uTime*.012, .2+floor(vU.x)*.17)).r;
        float a=smoothstep(0.,.5,x)*smoothstep(1.,.5,x)*smoothstep(0.,.45,vU.y)*smoothstep(1.,.8,vU.y)*(.35+n)*smoothstep(4.,16.,vD)*(1.-fogK(vD)*.8);
        gl_FragColor=vec4(uSun*mix(uTop,vec3(1.),.5)*a*${low ? '.17*.16*a' : '.17'}, 1.);                      // 轻量画面没有 HDR，叠加会亮很多，要压低
        ${OUT}
      }`, { transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending });

    /* ── 空气中的水雾与浮游光点（跟着镜头绕回来） ── */
    m.motes = mat(/* glsl */`
      attribute float aR; varying float vA; uniform float uPx;
      void main(){ vec3 b=vec3(26.,11.,34.), c=cameraPosition; vec3 p=position*b+vec3(sin(uTime*.4+aR*40.)*.6, -uTime*(.25+aR*.5), cos(uTime*.3+aR*70.)*.6);
        p=mod(p-c+b*.5,b)-b*.5+c; vec4 mv=viewMatrix*vec4(p,1.); float d=-mv.z;
        vA=smoothstep(.6,3.,d)*smoothstep(17.,9.,d)*step(0.,p.y)*(.35+.65*sin(uTime*(1.+aR*2.)+aR*50.)*.5+.3);
        gl_PointSize=uPx*(.022+.035*aR)/max(d,.5); gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying float vA; void main(){ float r=length(gl_PointCoord-.5)*2.; float a=smoothstep(1.,.1,r)*vA;
        gl_FragColor=vec4(mix(uSun*.35+uTop*.3, vec3(.35,1.,.95)*1.6, clamp(uGlow*.55,0.,1.)), a*.6);
        ${OUT}
      }`, { transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { uPx: { value: 800 } } });

    /* ── 水珠、碎沫：面向镜头的小方片 ── */
    m.drops = mat(/* glsl */`
      attribute vec4 aPos, aCol; attribute vec3 aVel; attribute float aG; varying vec4 vC; varying vec2 vU; varying float vD, vS;
      void main(){ vS=max(smoothstep(.6,1.2,aPos.w), step(aG,-.01)*smoothstep(.14,.22,aPos.w)); vec4 mv=viewMatrix*vec4(aPos.xyz,1.);     // 大团的、往上飘的蒸汽是软的
        vec2 d=vec2((viewMatrix*vec4(aVel.x,0.,aVel.z,0.)).x, aVel.y), q=position.xy*aPos.w; float l=length(d); d=l>.2?d/l:vec2(0.,1.);
        mv.xy+=d*q.y*(1.+min(l*.11,1.7)*(1.-vS))+vec2(d.y,-d.x)*q.x*(1.-min(l*.03,.35)*(1.-vS));                 // 飞得快的拉成水丝
        vU=position.xy*2.; vC=aCol; vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec4 vC; varying vec2 vU; varying float vD, vS;
      void main(){ float r=length(vU); if(r>1.) discard;
        // 小的是透明水珠：中间透、边缘亮、左上一点反光；大的是雾。太靠近镜头就淡掉
        float rim=smoothstep(.35,.85,r), hi=smoothstep(.34,.12,length(vU-vec2(-.34,.36))), near=smoothstep(.9,3.6,vD);
        float a=vC.a*near*mix(smoothstep(1.,.8,r)*max(mix(.55,.92,rim),hi), (1.-r)*(1.-r), vS); vec3 c=mix(mix(uTop,vC.rgb,.55+.45*rim)+hi*.6, vC.rgb, vS);
        gl_FragColor=vec4(mix(c,uFogC,fogK(vD)), a);
        ${OUT}
      }`, { transparent: true, depthWrite: false });

    /* ── 夜里会发光的水母 ── */
    m.jelly = mat(/* glsl */`
      attribute vec3 color, fx; varying vec3 vC, vN, vV; varying float vD, vG;
      void main(){ vec3 p=position; float t=uTime, ph=modelMatrix[3].x+modelMatrix[3].z;
        float q=sin(t*2.2+ph); if(p.y>1.7){ float k=(p.y-1.7); p.xz*=1.+q*.07*(1.-k*.6); p.y+=q*.05*k; }
        p.x+=sin(t*2.+p.y*4.+ph)*fx.z; p.z+=cos(t*1.7+p.y*3.6+ph)*fx.z;
        vC=color; vG=fx.x; vN=normalMatrix*normal; vec4 mv=modelViewMatrix*vec4(p,1.); vV=-mv.xyz; vD=-mv.z; gl_Position=projectionMatrix*mv; }`, /* glsl */`
      varying vec3 vC, vN, vV; varying float vD, vG;
      void main(){ float f=pow(1.-abs(dot(normalize(vN),normalize(vV))),1.6);
        vec3 c=vC*(.55+.75*f)*(uSun*.28+uTop*.3+.22) + vC*vG*(.10+.30*uGlow)*(.6+f);
        gl_FragColor=vec4(mix(c,uFogC,fogK(vD)), clamp(.55+.45*f+step(1.2,vG),0.,1.));
        ${OUT}
      }`, { transparent: true, side: T.DoubleSide, depthWrite: true });

    return m;
  };

  /* ───────── 几何 ───────── */
  // 水墙：side -1 左 +1 右；k0/k1 是两端要不要收平（内侧转角、岔路接缝）
  S.wallGeo = (side, s0, s1, off, in0, in1, seam0) => {
    const nx = Math.max(2, Math.ceil((s1 - s0) / 1.6)), ny = 12, H = C.WALL_H, pos = [], aP = [], aK = [], idx = [];
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const s = s0 + (s1 - s0) * i / nx, v = j / ny;
      const e0 = Math.min(1, (s - s0) / 5), e1 = Math.min(1, (s1 - s) / 5), sm = t => t * t * (3 - 2 * t);
      const lean = (in0 ? sm(e0) : 1) * (in1 ? sm(e1) : 1);
      pos.push(side * C.W, v * H - .35, -s); aP.push(s + off, v, side, lean); aK.push(lean * (seam0 ? sm(e0) : 1));
    }
    const w = ny + 1;
    for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const a = i * w + j, b = a + w; idx.push(a, a + 1, b, b, a + 1, b + 1); }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aP', new T.Float32BufferAttribute(aP, 4)); g.setAttribute('aK', new T.Float32BufferAttribute(aK, 1));
    g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 3; return g;
  };
  // cut0／cut1：内侧转角的那一端，补一块斜板接到墙角
  S.deepGeo = (side, s0, s1, off, cut0, cut1) => {
    const D = 8.5, X = C.W + D, pts = [[X, s0], [X, s1]], g = new T.BufferGeometry(), pos = [], aP = [], idx = [];
    if (cut0) pts.unshift([C.W + .1, s0 - D + .1]); if (cut1) pts.push([C.W + .1, s1 + D - .1]);
    pts.forEach(([x, s], i) => { for (const v of [0, 1]) { pos.push(side * x, v ? 23 : -3, -s); aP.push(s + off, v, 0, 0); } if (i) { const k = i * 2; idx.push(k - 2, k - 1, k, k, k - 1, k + 1); } });
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aP', new T.Float32BufferAttribute(aP, 4));
    g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 12; return g;
  };
  // 大浪
  S.waveGeo = () => {
    const nx = 84, ny = 110, w = 8.8, pos = [], aP = [], aN = [], idx = [], pts = S.WAVE.pts(ny);
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= ny; j++) {
      const x = (i / nx * 2 - 1) * w, a = pts[Math.max(0, j - 1)], b = pts[Math.min(ny, j + 1)], tz = b.z - a.z, ty = b.y - a.y, l = Math.hypot(tz, ty) || 1;
      pos.push(x, pts[j].y, pts[j].z); aP.push(x, j / ny); aN.push(-ty / l, tz / l);
    }
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = i * (ny + 1) + j, b = a + ny + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }   // 由下往上画，浪唇一定盖在浪壁上
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('aP', new T.Float32BufferAttribute(aP, 2)); g.setAttribute('aN', new T.Float32BufferAttribute(aN, 2)); g.setIndex(idx); g.computeBoundingSphere(); g.boundingSphere.radius += 5; return g;
  };
})();
