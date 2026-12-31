'use strict';
// 粒子・軌跡・衝撃波・予兆・ひび・破片
{
const cc = new Map(); const col = h => { let c = cc.get(h); if (!c) cc.set(h, c = new THREE.Color(h)); return c; };
const deep = (c, h) => { const q = col(h); return c.setRGB(Math.pow(q.r, 1.65), Math.pow(q.g, 1.65), Math.pow(q.b, 1.55)); };
const T = { GLOW: 0, SPARK: 1, SMOKE: 2, STAR: 3, SHARD: 4, PETAL: 5, FIRE: 6 };

class Particles {
  constructor(max) {
    this.max = max; this.n = 0; this.d = [];
    for (let i = 0; i < max; i++) this.d.push({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, t: 0, L: 1, s0: 1, s1: 0, r: 1, g: 1, b: 1, a: 1, G: 0, D: 0, T: 0, rot: 0, rv: 0, st: 0, fl: 0 });
    const g = this.g = new THREE.InstancedBufferGeometry(); const q = new THREE.PlaneGeometry(1, 1); g.index = q.index; g.attributes.position = q.attributes.position;
    const at = (n, k) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(max * k), k); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(n, a); return a; };
    this.P = at('iP', 3); this.V = at('iV', 3); this.C = at('iC', 4); this.S = at('iS', 4); g.instanceCount = 0;
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec3 iP,iV;attribute vec4 iC,iS;varying vec2 u;varying vec4 c;varying float ty,wy,rt;void main(){rt=iS.w;u=position.xy*2.;c=iC;ty=iS.z;vec4 m=viewMatrix*vec4(iP,1.);vec2 q=position.xy;
        if(iS.y>0.){vec3 v=(viewMatrix*vec4(iV,0.)).xyz;float l=length(v.xy);vec2 d=l>1e-3?v.xy/l:vec2(1.,0.);m.xy+=d*q.x*(iS.x+l*iS.y)+vec2(-d.y,d.x)*q.y*iS.x;}
        else{float s=sin(iS.w),k=cos(iS.w);if(iS.z>4.5&&iS.z<5.5)q.x*=.25+.75*abs(cos(iS.w*1.7));m.xy+=mat2(k,s,-s,k)*q*iS.x;}
        c.a*=smoothstep(.45,1.9,-m.z/max(iS.x,.25));wy=(m.x-viewMatrix[3].x)*viewMatrix[1].x+(m.y-viewMatrix[3].y)*viewMatrix[1].y+(m.z-viewMatrix[3].z)*viewMatrix[1].z;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec2 u;varying vec4 c;varying float ty,wy,rt;${NOISE}void main(){float d=length(u);
        if(ty<.5){float a=pow(max(0.,1.-d),2.)*c.a;gl_FragColor=vec4(c.rgb*a,0.);}
        else if(ty<1.5){float a=max(0.,1.-abs(u.y))*max(0.,1.-abs(u.x));a=a*a*2.*c.a;gl_FragColor=vec4((c.rgb+a*.6)*a,0.);}
        else if(ty<2.5){float n=fbm(u*1.6+c.rg*9.);float a=smoothstep(1.,.15,d+(n-.5)*.9)*c.a*smoothstep(.02,.75,wy);gl_FragColor=vec4(c.rgb*(.7+.6*n)*a,a);}
        else if(ty<3.5){float a=max(0.,1.-d);float s=max(0.,1.-abs(u.x)*14.*(abs(u.y)+.12))*max(0.,1.-abs(u.y))+max(0.,1.-abs(u.y)*14.*(abs(u.x)+.12))*max(0.,1.-abs(u.x));gl_FragColor=vec4(c.rgb*(a*a*a*.5+s)*c.a,0.);}
        else if(ty>5.5){float n=fbm(u*1.9+vec2(rt*5.3,rt*2.1+c.a*2.2)),n1=vn(u*5.+vec2(rt*9.,c.a*6.));float b=1.02-d+(n-.5)*1.9+(n1-.5)*.35;float h=clamp(b*1.35-(1.-c.a)*1.05,0.,1.);float hh=h*h;vec3 o=c.rgb*(hh*1.5+h*.22)*(.45+.9*n1)+(c.b>c.g*1.05?vec3(1.,.42,.50):vec3(1.,.70,.30))*pow(h,6.)*1.0;float e=smoothstep(1.,.72,d)*smoothstep(.0,.35,wy);gl_FragColor=vec4(o*e*c.a,min(1.,h*1.4)*e*.72*(.35+c.a*.65)*step(.001,c.a));}
        else if(ty>4.5){float w=.62*(1.-u.y*u.y)*(1.+.35*u.y);float a=smoothstep(.06,-.04,abs(u.x)-w)*(1.-smoothstep(.0,.05,.10-length(u-vec2(0.,1.))+.12))*c.a;gl_FragColor=vec4(c.rgb*(.72+.35*(u.y*.5+.5))*a,a*.96);}
        else{float a=step(abs(u.x)*1.7+abs(u.y),.92)*c.a;gl_FragColor=vec4(c.rgb*(.55+.9*step(u.x*.6,u.y*.3))*a,a);}}` });
    this.mesh = new THREE.Mesh(g, m); this.mesh.frustumCulled = false; this.mesh.renderOrder = 6; this.mesh.userData.noRefl = 1;
  }
  emit(o) {
    const cols = Array.isArray(o.c) ? o.c : [o.c || '#fff'], k = o.k === undefined ? 1 : o.k, L = o.L || [.4, .8], S = o.s || [.1, .3];
    const V = o.v || [0, 0]; const N = Math.round((o.n || 1) * SB.fx.density + (o.n < 6 ? .5 : 0));
    for (let i = 0; i < N; i++) {
      let p; if (this.n < this.max) p = this.d[this.n++]; else p = this.d[Math.random() * this.max | 0];
      const j = o.j || 0; let ux = rnd(-1, 1), uy = rnd(-1, 1), uz = rnd(-1, 1); const l = Math.hypot(ux, uy, uz) || 1; ux /= l; uy /= l; uz /= l; if (o.up) uy = Math.abs(uy) * o.up;
      const sp = rnd(V[0], V[1]); let jx = ux * j * Math.random(), jy = uy * j * Math.random(), jz = uz * j * Math.random();
      if (o.disc) { const a = rnd(TAU), R = o.disc * (o.rim ? rnd(.92, 1.04) : Math.sqrt(Math.random())); jx = Math.cos(a) * R; jz = Math.sin(a) * R; jy = Math.random() * j; if (o.rim) { ux = Math.cos(a); uz = Math.sin(a); } }
      p.x = o.p.x + jx; p.y = o.p.y + jy; p.z = o.p.z + jz;
      p.vx = ux * sp; p.vy = uy * sp; p.vz = uz * sp;
      if (o.d) { const q = rnd(o.dv ? o.dv[0] : 1, o.dv ? o.dv[1] : 1); p.vx += o.d.x * q; p.vy += o.d.y * q; p.vz += o.d.z * q; }
      if (o.rise) p.vy += rnd(0, o.rise);
      const c = col(cols[Math.random() * cols.length | 0]);
      p.t = 0; p.L = rnd(L[0], L[1]); p.s0 = rnd(S[0], S[1]); p.s1 = p.s0 * (o.e === undefined ? 0 : o.e); p.r = c.r * k; p.g = c.g * k; p.b = c.b * k; p.a = o.a === undefined ? 1 : o.a; p.G = o.g || 0; p.D = o.D || 0; p.T = o.T || 0; p.rot = o.T === 3 ? (o.rot || 0) : rnd(TAU); p.rv = o.rv ? rnd(-o.rv, o.rv) : 0; p.st = o.st || 0; p.fl = o.fl || 0;
    }
  }
  update(dt) {
    const P = this.P.array, V = this.V.array, C = this.C.array, S = this.S.array, d = this.d; let i = 0;
    while (i < this.n) {
      const p = d[i]; p.t += dt;
      if (p.t >= p.L) { this.n--; d[i] = d[this.n]; d[this.n] = p; continue; }
      const f = Math.exp(-p.D * dt); p.vx *= f; p.vy = p.vy * f - p.G * dt; p.vz *= f; if (p.T === 5) { p.vx += Math.sin(p.t * 5 + i) * 3 * dt; p.vz += Math.cos(p.t * 4.3 + i * 1.7) * 3 * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.rv * dt;
      if (p.y < .03) { p.y = .03; if (p.G > 0) { p.vy *= -.32; p.vx *= .6; p.vz *= .6; } }
      const k = p.t / p.L, a = p.a * (k < .12 && p.T === 2 ? k / .12 : 1) * (1 - k * k) * (p.fl ? .6 + .4 * Math.sin(p.t * 40 + i) : 1), j = i * 3, q = i * 4;
      P[j] = p.x; P[j + 1] = p.y; P[j + 2] = p.z; V[j] = p.vx; V[j + 1] = p.vy; V[j + 2] = p.vz; C[q] = p.r; C[q + 1] = p.g; C[q + 2] = p.b; C[q + 3] = a; S[q] = lerp(p.s0, p.s1, p.T === 2 ? Ease.out2(k) : k); S[q + 1] = p.st; S[q + 2] = p.T; S[q + 3] = p.rot; i++;
    }
    this.g.instanceCount = this.n;
    for (const a of [this.P, this.V, this.C, this.S]) { a.clearUpdateRanges ? (a.clearUpdateRanges(), a.addUpdateRange(0, this.n * a.itemSize)) : (a.updateRange.count = this.n * a.itemSize); a.needsUpdate = true; }
  }
}

// 武器の軌跡
class Trail {
  constructor(N = 72, c = '#fff0f5', c2 = '#ff5c8f', k = 1) {
    this.N = N; this.s = []; const g = this.g = new THREE.BufferGeometry();
    this.p = new THREE.BufferAttribute(new Float32Array(N * 6), 3); this.u = new THREE.BufferAttribute(new Float32Array(N * 4), 2); this.p.setUsage(THREE.DynamicDrawUsage); this.u.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.p); g.setAttribute('uv', this.u); const ix = []; for (let i = 0; i < N - 1; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setIndex(ix);
    this.U = { c: { value: new THREE.Color(c) }, c2: { value: new THREE.Color(c2) }, k: { value: k } };
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.U,
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 u;uniform vec3 c,c2;uniform float k;${NOISE}void main(){float a=u.x*u.x;float n=vn(vec2(u.x*5.,u.y*16.));float e=smoothstep(0.,.75,u.y)*smoothstep(1.01,.94,u.y);float edge=smoothstep(.80,.95,u.y)*smoothstep(1.,.96,u.y);float s2=vn(vec2(u.y*34.,u.x*3.));vec3 o=(mix(c2,c,edge+.25*n)*(e*(.26+.85*n*n+.5*s2*s2)+edge*3.)+c2*e*e*.35)*a*k;gl_FragColor=vec4(o,min(.9,max(o.r,max(o.g,o.b))*.6));}` }));
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 7; this.life = .16;
  }
  push(a, b, t) { const e = this.s[this.s.length - 1]; if (this.brk && e) { this.s.push({ a: e.a, b: e.b, t: e.t, z: 1 }, { a: a.clone(), b: b.clone(), t, z: 1 }); } this.brk = false; this.s.push({ a: a.clone(), b: b.clone(), t }); while (this.s.length > this.N) this.s.shift(); }
  update(now) {
    while (this.s.length && now - this.s[0].t > this.life) this.s.shift();
    const n = this.s.length; this.g.setDrawRange(0, Math.max(0, (n - 1) * 6)); if (n < 2) { this.mesh.visible = false; return; } this.mesh.visible = true;
    for (let i = 0; i < n; i++) { const s = this.s[i], q = s.z ? 0 : 1 - (now - s.t) / this.life; this.p.setXYZ(i * 2, s.a.x, s.a.y, s.a.z); this.p.setXYZ(i * 2 + 1, s.b.x, s.b.y, s.b.z); this.u.setXY(i * 2, q, 0); this.u.setXY(i * 2 + 1, q, 1); }
    this.p.needsUpdate = this.u.needsUpdate = true;
  }
}

const RED = '#ff4410', SILVER = '#ffc4d8', PET = ['#ffd9e4', '#ff9dbb', '#fff4f7', '#d8203f'];
const FIN = 'vec4 fin(vec3 o,float k){return vec4(o,min(.92,max(o.r,max(o.g,o.b))*k));}';
const _v1 = new V3(), _v2 = new V3(), _v3 = new V3(), _v4 = new V3();
class FX {
  constructor(scene) {
    this.scene = scene; this.density = 1; this.now = 0; this.T = T;
    this.pt = new Particles(5200); scene.add(this.pt.mesh);
    // 地面の予兆・波紋
    this.tele = []; const pg = new THREE.PlaneGeometry(2, 2); pg.rotateX(-Math.PI / 2);
    for (let i = 0; i < 30; i++) {
      const U = { ty: { value: 0 }, R: { value: 1 }, S: { value: 1 }, w: { value: 1 }, p: { value: 0 }, a: { value: 0 }, t: { value: 0 }, c: { value: new THREE.Color() } };
      const m = new THREE.Mesh(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U,
        vertexShader: 'varying vec2 q;uniform float S;void main(){q=position.xz*S;gl_Position=projectionMatrix*modelViewMatrix*vec4(position*vec3(S,1.,S),1.);}',
        fragmentShader: `varying vec2 q;uniform float ty,R,w,p,a,t;uniform vec3 c;${NOISE}
        void main(){float d=length(q),e=0.,f=0.,an=atan(q.x,q.y);
          if(ty<.5){e=smoothstep(.14,.0,abs(d-R));e+=.6*smoothstep(.07,.0,abs(d-R+.32))*step(.5,fract(an*7.64+t*.35));float inn=step(d,R);f=inn*(.05+.07*smoothstep(R*.2,R,d));f+=inn*step(d,R*p)*.11;e+=.9*smoothstep(.16,.0,abs(d-R*p))*inn;}
          else if(ty<1.5){float s=abs(an);float inn=step(d,R)*step(s,w);f=inn*(.05+.07*d/R)+inn*step(d,R*p)*.11;e=smoothstep(.14,0.,abs(d-R))*step(s,w)+smoothstep(.12,0.,abs(s-w)*d)*step(d,R)+.9*smoothstep(.16,.0,abs(d-R*p))*inn;}
          else if(ty<2.5){float x=abs(q.x),y=q.y;float inn=step(x,w)*step(0.,y)*step(y,R);f=inn*(.06+.07*x/w)+inn*step(y,R*p)*.10;e=smoothstep(.12,0.,abs(x-w))*step(0.,y)*step(y,R)+.9*inn*smoothstep(.2,0.,abs(y-R*p));e+=inn*.5*smoothstep(.12,.0,abs(fract(y*.22-t*1.4)*4.5-1.+x*.5)-.1);}
          else{float z=(d-R)/w;float n=vn(vec2(an*14.,R*.6));e=exp(-z*z*9.)*(.9+.7*n)*1.1;f=smoothstep(-3.2,0.,z)*step(z,0.)*.28*(.4+n);}
          float k=(e+f)*a;gl_FragColor=vec4(c*k,min(.55,f*a*2.2));}` }));
      m.visible = false; m.position.y = .045; m.frustumCulled = false; m.renderOrder = 2; m.userData.noRefl = 0; scene.add(m); this.tele.push({ m, U, on: false });
    }
    // 立ち上がる波の壁
    this.walls = []; const wg = new THREE.CylinderGeometry(1, 1, 1, 96, 1, true); wg.translate(0, .5, 0);
    for (let i = 0; i < 12; i++) { const U = { c: { value: new THREE.Color() }, a: { value: 0 }, t: { value: 0 } }; const m = new THREE.Mesh(wg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform vec3 c;uniform float a,t;${NOISE}void main(){float n=vn(vec2(u.x*90.,u.y*2.-t*3.));float k=pow(max(0.,1.-u.y),1.8)*(.35+.9*n)+smoothstep(.10,.0,u.y)*.9;gl_FragColor=vec4(c*k*a,1.);}` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 4; scene.add(m); this.walls.push({ m, U, on: false }); }
    // 球状の閃き
    this.sph = []; const sg = new THREE.SphereGeometry(1, 32, 20); for (let i = 0; i < 6; i++) { const U = { c: { value: new THREE.Color() }, a: { value: 0 } }; const m = new THREE.Mesh(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: U, vertexShader: 'varying float f;void main(){vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=pow(max(0.,1.-abs(dot(n,normalize(-m.xyz)))),2.6)*smoothstep(1.5,6.5,length(m.xyz));gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float f;uniform vec3 c;uniform float a;void main(){gl_FragColor=vec4(c*f*a,1.);}' })); m.visible = false; scene.add(m); this.sph.push({ m, U, on: false }); }
    // 斬撃の三日月
    this.sl = []; const cg = new THREE.PlaneGeometry(2, 2); for (let i = 0; i < 24; i++) { const U = { c: { value: new THREE.Color() }, k: { value: 0 }, a: { value: 1 } }; const m = new THREE.Mesh(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: true, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float k,a;void main(){float x=u.x;float e=1.-x*x;float y=u.y*3.2-.55*e+.3;float w=.16*e*e*(1.-k*.75);float h=smoothstep(-1.,-.2,(k*3.4-1.)-x)*smoothstep(-.1,.6,x-(k*2.4-1.7));float core=smoothstep(w,.0,abs(y));float gl=exp(-abs(y)*5.5)*e*.5;vec3 o=(vec3(1.,.93,.96)*core*2.6+c*gl*2.)*h*a*(1.-k*k);gl_FragColor=vec4(o,min(.9,max(o.r,max(o.g,o.b))*.6));}' })); m.visible = false; m.frustumCulled = false; m.renderOrder = 8; scene.add(m); this.sl.push({ m, U, on: false }); }
    // ひび割れ
    this.dec = []; for (let i = 0; i < 14; i++) { const U = { m: { value: SB.crackTex }, a: { value: 0 }, h: { value: 0 }, c: { value: new THREE.Color(RED) } }; const m = new THREE.Mesh(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D m;uniform float a,h;uniform vec3 c;void main(){float k=texture2D(m,u).r;float d=length(u-.5)*2.;float e=smoothstep(1.,.4,d);float s=smoothstep(.55,.0,d)*.4;float al=max(k*e,s)*a*.85;gl_FragColor=vec4(c*k*e*h*3.2,al);}' })); m.visible = false; m.position.y = .03; m.renderOrder = 1; scene.add(m); this.dec.push({ m, U, on: false }); } this.di = 0;
    // 破片
    const N = this.dbN = 90; this.db = []; const dm = this.dbM = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: '#8fa3a0', roughness: .85, envMapIntensity: .4 }), N); dm.castShadow = true; dm.frustumCulled = false; for (let i = 0; i < N; i++) { dm.setMatrixAt(i, M4(0, -50, 0)); dm.setColorAt(i, new THREE.Color('#fff')); this.db.push({ on: false, p: new V3(), v: new V3(), r: new THREE.Euler(), w: new V3(), s: 1, t: 0 }); } this.dbi = 0; scene.add(dm);
    // 光
    this.li = []; for (let i = 0; i < 2; i++) { const l = new THREE.PointLight('#fff', 0, 26, 1.7); scene.add(l); this.li.push({ l, t: 0, d: 1, k: 0 }); }
    this.trail = new Trail(120); scene.add(this.trail.mesh); this.fist = [0, 1].map(() => { const t = new Trail(40, '#ffe0b0', '#ff4a14', 1.25); t.life = .26; scene.add(t.mesh); return t; });
    // 立体の斬撃(剣の通る面に置く三日月)
    this.ar = []; { const N = 72, g = new THREE.BufferGeometry(), P = [], ix = []; for (let i = 0; i <= N; i++) for (let j = 0; j < 2; j++) P.push(i / N * 2 - 1, j, 0); for (let i = 0; i < N; i++) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(ix);
      for (let i = 0; i < 30; i++) { const U = { c: { value: new THREE.Color() }, k: { value: 0 }, a: { value: 1 }, sp: { value: 2 }, dir: { value: 1 }, sd: { value: 0 }, wd: { value: .5 }, fl: { value: 0 } }; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: 'varying vec2 u;varying float vz;uniform float sp,wd;void main(){u=position.xy;float an=u.x*.5*sp,ed=sp>5.?0.:u.x*u.x;float r=mix(mix(1.-wd,1.,ed*ed),1.,u.y);vec4 q=modelViewMatrix*vec4(sin(an)*r,0.,cos(an)*r,1.);vz=-q.z;gl_Position=projectionMatrix*q;}', fragmentShader: `varying vec2 u;varying float vz;uniform vec3 c;uniform float k,a,dir,sd,fl,sp;${NOISE}${FIN}void main(){float s=u.x*dir*.5+.5,h=fl>.5?9.:k*2.6,v=u.y;float vis=fl>.5?1.:smoothstep(h,h-.03,s)*smoothstep(h-1.5,h-.25,s);float n=vn(vec2(u.x*sp*3.5+sd,v*4.)),st=vn(vec2(v*30.+sd,u.x*2.));float er=smoothstep(k*1.25-.32,k*1.25+.08,n*.75+v*.32);float edge=smoothstep(.84,.95,v)*smoothstep(1.,.985,v),body=v*v*(.25+.9*st*st);float tp=sp>5.?1.:smoothstep(1.,.80,abs(u.x));gl_FragColor=fin((c*(body*1.25+edge*1.6)+vec3(1.,.94,.97)*edge*(1.9-k*1.2))*vis*er*tp*a*sqrt(1.-k)*smoothstep(1.2,3.2,vz),.62);}` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 6.2; m.userData.noRefl = 1; scene.add(m); this.ar.push({ m, U, on: false, v: new V3() }); } }
    // 火柱・光柱
    this.pl = []; { const g = new THREE.CylinderGeometry(.62, 1, 1, 28, 6, true); g.translate(0, .5, 0); for (let i = 0; i < 30; i++) { const U = { a: { value: 0 }, t: { value: 0 }, sd: { value: 0 }, c: { value: new THREE.Color() } }; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 u;varying float f,nz;uniform float t,sd;void main(){u=uv;vec3 p=position;p.x+=sin(uv.y*9.-t*13.+sd)*.14*uv.y;p.z+=cos(uv.y*8.-t*11.+sd*2.)*.14*uv.y;vec4 m=modelViewMatrix*vec4(p,1.);nz=smoothstep(2.6,7.,-m.z);vec3 n=normalize(normalMatrix*normal);f=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 u;varying float f,nz;uniform float a,t,sd;uniform vec3 c;${NOISE}${FIN}void main(){float n=vn(vec2(u.x*14.+sd,u.y*3.5-t*7.)),n2=vn(vec2(u.x*30.+sd,u.y*7.-t*12.));float b=pow(f,1.7)*(1.-u.y);float h=clamp(b*1.6+(n-.5)*.9+(n2-.5)*.4-u.y*.35,0.,1.);gl_FragColor=fin((c*(h*.8+h*h*.7)+vec3(1.,.9,.78)*h*h*h*h*.32)*(.22+1.5*n*n+.7*n2*n2)*a*nz*smoothstep(0.,.35,f)*smoothstep(-.02,.09,u.y+f*.05),.5);}` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 5; m.userData.noRefl = 1; scene.add(m); this.pl.push({ m, U, on: false }); } }
    // 稲妻
    this.bo = []; for (let i = 0; i < 22; i++) { const N = 25, g = new THREE.BufferGeometry(), p = new THREE.BufferAttribute(new Float32Array(N * 6), 3), uv = [], ix = []; p.setUsage(THREE.DynamicDrawUsage); for (let q = 0; q < N; q++) uv.push(q / (N - 1), 0, q / (N - 1), 1); for (let q = 0; q < N - 1; q++) { const a = q * 2; ix.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } g.setAttribute('position', p); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); const U = { c: { value: new THREE.Color() }, a: { value: 0 } }; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 u;uniform vec3 c;uniform float a;' + FIN + 'void main(){float y=abs(u.y*2.-1.);float e=smoothstep(0.,.06,u.x)*smoothstep(1.,.9,u.x);gl_FragColor=fin((c*pow(max(0.,1.-y),2.5)*1.6+vec3(1.,.92,.95)*smoothstep(.15,.03,y)*1.8)*a*e,.6);}' })); m.visible = false; m.frustumCulled = false; m.renderOrder = 8; m.userData.noRefl = 1; scene.add(m); this.bo.push({ m, U, p, N, on: false, a: new V3(), b: new V3() }); }
    // 放射状の閃光
    this.bu = []; { const g = new THREE.PlaneGeometry(2, 2); for (let i = 0; i < 14; i++) { const U = { c: { value: new THREE.Color() }, k: { value: 0 }, a: { value: 1 }, sd: { value: 0 }, fq: { value: 1 } }; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform vec3 c;uniform float k,a,sd,fq;${NOISE}${FIN}void main(){float d=length(u),an=atan(u.y,u.x);float q=an*7.*fq+sd,n=max(pow(vn(vec2(q,sd)),9.)*1.6,pow(vn(vec2(an*17.*fq+sd*3.,sd+4.)),11.)*1.4);n=mix(n,pow(vn(vec2(-an*7.*fq+sd,sd)),9.),smoothstep(2.9,3.14,abs(an)));float r0=k*.75,len=smoothstep(1.,.25+r0*.5,d)*smoothstep(r0-.10,r0+.15,d);float core=exp(-d*d*(14.+k*40.))*(1.-k);gl_FragColor=fin((c*(n*len*3.+core*.7)+vec3(1.,.94,.96)*(n*n*len*2.+core*core*.9))*a*(1.-k)*(1.-k*.5),.55);}` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 5; m.userData.noRefl = 1; scene.add(m); this.bu.push({ m, U, on: false }); } }
    // 巨大な光の刃
    { const g = new THREE.PlaneGeometry(1, 2, 40, 1); g.translate(.5, 0, 0); const U = { c: { value: new THREE.Color() }, a: { value: 0 }, t: { value: 0 } }; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: U, vertexShader: 'varying vec2 u;void main(){u=vec2(uv.x,position.y);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform vec3 c;uniform float a,t;${NOISE}${FIN}void main(){float y=abs(u.y),w=.40*(1.-pow(u.x,7.))*(.82+.18*smoothstep(0.,.12,u.x))*smoothstep(1.,.86,u.x*.98);float n=vn(vec2(u.x*9.-t*9.,u.y*3.+t)),n2=vn(vec2(u.x*26.-t*21.,u.y*7.));float core=smoothstep(w*.42,w*.12,y),body=smoothstep(w,w*.72,y),gl=pow(max(0.,1.-y),2.6)*(.35+.9*n+.6*n2)*smoothstep(1.,.8,u.x);float e=smoothstep(0.,.03,u.x);gl_FragColor=fin((c*(gl*1.2+body*1.5)+vec3(1.,.95,.97)*(core*2.2+smoothstep(.10,.0,abs(y-w))*.9*body))*a*e,.75);}` })); m.matrixAutoUpdate = false; m.visible = false; m.frustumCulled = false; m.renderOrder = 6.3; m.userData.noRefl = 1; scene.add(m); this.gb = { m, U, on: 0 }; }
    this.shk = []; this.lines = 0; this.linesC = new THREE.Color('#fff');
    // 光線
    this.beams = []; for (let i = 0; i < 2; i++) { const g = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); g.rotateX(Math.PI / 2); g.translate(0, 0, .5); const U = { t: { value: 0 }, a: { value: 0 } }; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: U, vertexShader: 'varying vec2 u;varying float f;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 u;varying float f;uniform float t,a;${NOISE}void main(){float n=vn(vec2(u.x*12.,u.y*9.-t*11.));float c=pow(f,2.2);vec3 o=vec3(3.4,.5,.12)*(c*.8+.35*n*f)+vec3(2.,1.5,1.)*pow(f,9.);gl_FragColor=vec4(o*a,1.);}` })); m.visible = false; m.frustumCulled = false; m.renderOrder = 6; scene.add(m); this.beams.push({ m, U }); }
    // 天からの光柱
    const pgm = new THREE.CylinderGeometry(1, 1, 1, 40, 1, true); pgm.translate(0, .5, 0); this.pil = { U: { a: { value: 0 }, t: { value: 0 }, c: { value: new THREE.Color('#bff7ea') } } }; this.pil.m = new THREE.Mesh(pgm, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: this.pil.U, vertexShader: 'varying vec2 u;varying float f;void main(){u=uv;vec4 m=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);f=abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: `varying vec2 u;varying float f;uniform float a,t;uniform vec3 c;${NOISE}void main(){float n=vn(vec2(u.x*22.,u.y*2.+t*1.6));gl_FragColor=vec4(c*pow(f,1.6)*(.3+.9*n)*a*pow(max(0.,1.-u.y),.5),1.);}` })); this.pil.m.visible = false; this.pil.m.frustumCulled = false; this.pil.m.renderOrder = 5; scene.add(this.pil.m);
  }
  emit(o) { this.pt.emit(o); }
  free(a) { return a.find(x => !x.on) || a[0]; }
  lim(lo) { if (SB.v3) return SB.game.lightScale(lo); if (BS.k === 1) return 1; const t = SB.game.rt || 0, d = t - (this.lmT === undefined ? -9 : this.lmT); if (d < 0 || d > .36) { this.lmT = t; return 1; } return d < .02 ? 1 : lo; } // 人の大きさの相手では、大きく光るのを1秒に3回までにして、間は火花と斬線だけにする
  // type: circle / sector / line
  telegraph(o) {
    const s = this.free(this.tele); if (s.on) this.drop(s); s.on = true; s.wave = false; s.t = 0; s.dur = o.dur; s.hold = o.hold || 0; s.fol = o.follow; s.kill = false; s.k = o.k || 1;
    s.U.ty.value = { circle: 0, sector: 1, line: 2 }[o.type]; s.U.R.value = o.r; s.U.w.value = o.w || 1; s.U.S.value = o.r * 1.06 + .5; s.U.c.value.copy(col(o.c || RED)); s.U.p.value = 0; s.U.a.value = 0; s.m.visible = true;
    s.m.position.set(o.p.x, .045 + Math.random() * .01, o.p.z); s.m.rotation.y = o.a || 0; return s;
  }
  // 広がる輪。speed で R が伸びる
  wave(o) {
    const s = this.free(this.tele); if (s.on) this.drop(s); s.on = true; s.wave = true; s.t = 0; s.kill = false; s.R = o.r0 || .5; s.sp = o.speed; s.max = o.max || 24; s.k = o.k || 1.6; s.U.ty.value = 3; s.U.w.value = o.w || .7; s.U.c.value.copy(col(o.c || RED)); s.m.visible = true; s.m.position.set(o.p.x, .05, o.p.z); s.m.rotation.y = 0; s.D = o.D || 0; s.U.R.value = s.R; s.U.S.value = s.R + 1;
    if (o.wall !== 0) { const w = this.free(this.walls); w.on = true; w.src = s; w.h = o.wall || 1.2; w.U.c.value.copy(col(o.c || RED)); w.m.visible = true; w.m.position.copy(s.m.position); s.w = w; } else s.w = null;
    return s;
  }
  sphere(p, r, c, dur = .35, k = 2.4) { r *= BK(1, .8); const s = this.free(this.sph); s.on = true; s.t = 0; s.d = dur; s.r = r; s.k = k; s.U.c.value.copy(col(c)); s.m.position.copy(p); s.m.visible = true; }
  crack(p, size, heat = 1, c = RED) { const s = this.dec[this.di++ % this.dec.length]; s.on = true; s.t = 0; s.h = heat; s.U.c.value.copy(col(c)); s.m.position.set(p.x, .028 + (this.di % 10) * .0015, p.z); s.m.rotation.y = rnd(TAU); s.m.scale.set(size, 1, size); s.m.visible = true; }
  debris(p, n, sp = 7, sc = .22, tint = '#fff') { for (let i = 0; i < n; i++) { const d = this.db[this.dbi++ % this.dbN], a = rnd(TAU), v = rnd(.3, 1) * sp; d.on = true; d.t = 0; d.p.set(p.x + Math.cos(a) * rnd(.2, 1.2), Math.max(.2, p.y), p.z + Math.sin(a) * rnd(.2, 1.2)); d.v.set(Math.cos(a) * v * .7, rnd(.5, 1.25) * sp, Math.sin(a) * v * .7); d.w.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)); d.s = rnd(.25, .8) * sc * .62; this.dbM.setColorAt((this.dbi - 1) % this.dbN, col(tint)); } this.dbM.instanceColor.needsUpdate = true; }
  light(p, c, k, d = .3) { k *= BK(1, .6) * this.lim(.3); const l = this.li.reduce((a, b) => a.k * (1 - a.t / a.d) < b.k * (1 - b.t / b.d) ? a : b); l.l.position.copy(p); l.l.color.copy(col(c)); l.k = k; l.t = 0; l.d = d; }
  petals(p, n = 10, v = 5, j = .4) { this.emit({ p, n, j, c: PET, v: [v * .25, v], L: [.8, 2.2], s: [.07, .15], e: .8, T: T.PETAL, g: 1.1, D: 2.4, rv: 7, rise: 1.4 }); }
  // 一閃: 三日月形の斬撃
  slash(p, o = {}) { const s = this.free(this.sl); s.on = true; s.t = -(o.delay || 0); s.d = o.dur || .24; s.k = (o.k || 1) * BK(1, .8) * this.lim(.45); deep(s.U.c.value, o.c || '#ff6f9c'); s.m.position.copy(p); s.m.scale.setScalar((o.r || 2) * BK(1, .72)); s.m.lookAt(this.cam.position); s.m.rotateZ(o.a === undefined ? rnd(TAU) : o.a); if (o.tilt) s.m.rotateX(o.tilt); s.U.k.value = 0; s.m.visible = true; }
  // 剣の通る面に三日月を置く。dir: +1で右から左 / tilt: 面の傾き / v: 前へ飛ばす速さ
  arc(p, face, o = {}) { const s = this.free(this.ar); s.on = true; s.t = -(o.delay || 0); s.d = o.dur || .28; s.r = (o.r || 3) * BK(1, .85); s.gr = o.grow === undefined ? .12 : o.grow; const U = s.U; deep(U.c.value, o.c || '#ff5c8f'); U.sp.value = o.span || 2.6; U.dir.value = o.dir || 1; U.sd.value = Math.random() * 60; U.wd.value = o.w || .5; U.fl.value = o.v ? 1 : 0; U.a.value = (o.k || 1) * BK(1, .7); U.k.value = 0; s.m.position.copy(p); s.m.rotation.set(o.pitch || 0, face, o.tilt || 0, 'YXZ'); s.v.set(Math.sin(face), 0, Math.cos(face)).multiplyScalar(o.v || 0); s.m.scale.setScalar(s.r); s.m.visible = false; }
  pillar(p, o = {}) { const s = this.free(this.pl); s.on = true; s.t = -(o.delay || 0); s.d = o.dur || .7; s.r = (o.r || .8) * BK(1, .7); s.h = (o.h || 6) * BK(1, .8); s.k = (o.k || 1) * BK(1, .8); deep(s.U.c.value, o.c || RED); s.U.sd.value = Math.random() * 40; s.m.position.set(p.x, 0, p.z); s.m.rotation.y = rnd(TAU); s.m.visible = false; }
  bolt(a, b, o = {}) { const s = this.free(this.bo); s.on = true; s.t = -(o.delay || 0); s.d = o.dur || .26; s.w = o.w || .16; s.j = o.j === undefined ? .16 : o.j; s.k = o.k || 1; s.rj = 0; s.a.copy(a); s.b.copy(b); deep(s.U.c.value, o.c || '#ff6f9c'); s.m.visible = false; }
  zag(s) { const N = s.N, L = s.a.distanceTo(s.b), dir = _v1.copy(s.b).sub(s.a).normalize(), H = new Float32Array(N), V = new Float32Array(N); const mid = (A, i, j, q) => { if (j - i < 2) return; const m = (i + j) >> 1; A[m] = (A[i] + A[j]) / 2 + rnd(-1, 1) * q; mid(A, i, m, q * .50); mid(A, m, j, q * .50); }; mid(H, 0, N - 1, L * s.j); mid(V, 0, N - 1, L * s.j); const s1 = _v2.crossVectors(dir, Math.abs(dir.y) > .9 ? _v4.set(1, 0, 0) : _v4.set(0, 1, 0)).normalize().clone(), s2 = _v4.crossVectors(dir, s1).clone(), P = []; for (let i = 0; i < N; i++) P.push(new V3().lerpVectors(s.a, s.b, i / (N - 1)).addScaledVector(s1, H[i]).addScaledVector(s2, V[i])); const cp = this.cam.position; for (let i = 0; i < N; i++) { const t = _v1.copy(P[Math.min(N - 1, i + 1)]).sub(P[Math.max(0, i - 1)]), w = _v2.crossVectors(t, _v4.copy(cp).sub(P[i])).normalize().multiplyScalar(s.w * .62 * (1 - .5 * i / N)); s.p.setXYZ(i * 2, P[i].x + w.x, P[i].y + w.y, P[i].z + w.z); s.p.setXYZ(i * 2 + 1, P[i].x - w.x, P[i].y - w.y, P[i].z - w.z); } s.p.needsUpdate = true; }
  burst(p, r = 3, c = '#ff7fa6', dur = .24, k = 1) { const q = this.lim(.15); r *= BK(1, .70) * (.6 + .4 * q); k *= BK(1, .62) * q; const s = this.free(this.bu); s.on = true; s.t = 0; s.d = dur; s.r = r; s.k = k; deep(s.U.c.value, c); s.U.sd.value = rnd(3, 90); s.U.fq.value = clamp(.7 + r * .16, 1, 3); s.U.k.value = 0; s.U.a.value = k; s.m.position.copy(p); s.rot = rnd(TAU); s.m.visible = true; }
  // 光の刃を a から dir へ len の長さで置く。毎コマ呼ぶあいだ見える
  blade(a, dir, len, w, k = 1, c = '#ff6f9c') { const s = this.gb; s.on = 1; s.k = k; deep(s.U.c.value, c); const y = _v1.copy(this.cam.position).sub(a).cross(dir); if (y.lengthSq() < 1e-6) y.set(1, 0, 0); y.normalize(); const z = _v2.crossVectors(dir, y); s.m.matrix.makeBasis(_v3.copy(dir).multiplyScalar(len), y.clone().multiplyScalar(w), z).setPosition(a); s.m.matrixWorldNeedsUpdate = true; }
  // 画面のゆがみ(衝撃波)
  shock(p, r = 8, k = .03, dur = .5) { if (this.shk.length > 3) this.shk.shift(); this.shk.push({ p: new V3().copy(p), r, k, d: dur, t: 0 }); }
  fire(p, n, o = {}) { this.emit({ p, n, disc: o.disc, rim: o.rim, j: o.j === undefined ? .4 : o.j, c: o.c || ['#ff5a1c', '#ff7a2a', '#ff3a12'], k: o.k || 1, v: o.v || [1, 4], up: o.up === undefined ? 1 : o.up, d: o.d, dv: o.dv, rise: o.rise === undefined ? 3 : o.rise, L: o.L || [.35, .8], s: o.s || [.8, 1.8], e: 1.7, T: T.FIRE, D: 2.6, rv: 1.2 }); }
  sparks(p, n, o = {}) { this.emit({ p, n, j: o.j || 0, c: o.c || ['#ffffff', '#ffb9cf', '#ffd9a0'], k: o.k || 3, v: o.v || [5, 16], d: o.d, dv: o.dv, up: o.up, L: o.L || [.2, .65], s: o.s || [.05, .12], T: T.SPARK, st: .045, g: o.g === undefined ? 11 : o.g, D: o.D === undefined ? 1.8 : o.D }); }
  // 渦を巻く花びら
  swirl(p, r, n, v = 7, rise = 2.4) { for (let i = 0; i < n; i++) { const a = rnd(TAU), q = r * rnd(.75, 1.15); this.emit({ p: _v3.set(p.x + Math.cos(a) * q, p.y + rnd(0, .8), p.z + Math.sin(a) * q), n: 1, c: PET, v: [.1, .6], d: _v4.set(-Math.sin(a) * v, rnd(.4, rise), Math.cos(a) * v), L: [.6, 1.3], s: [.08, .17], e: .8, T: T.PETAL, g: -.6, D: 1.5, rv: 8 }); } }
  // ── まとまった演出 ──
  hit(p, dir, pw = 1, tier = 0) {
    const C = [['#ff6f9c', '#ffb9cf'], ['#ff4f86', '#ffc4d8'], ['#ff3358', '#ffd08a'], ['#ffc46a', '#fff4e0']][tier], m = pw * (1 + tier * .14), pc = .35 + .65 * SB.game.pace();
    this.sparks(p, 20 * m, { c: ['#ffffff', C[1], '#ffd9a0'], v: [4, 14 * pw], d: dir, dv: [2, 8], L: [.14, .46], s: [.05, .12] });
    this.burst(p, 1.7 * m, C[0], .18 + .05 * pw, .8 * pc); this.emit({ p, n: 1, c: '#fff0f5', k: 2.4 * pc * this.lim(.2), L: [.12, .14], s: [1.6 * pw * BK(1, .7), 2.0 * pw * BK(1, .7)], e: .3, T: T.STAR, rot: rnd(-.5, .5) }); this.emit({ p, n: 1, c: C[0], k: .9 * pc * this.lim(.15), L: [.16, .2], s: [2.2 * pw * BK(1, .7), 2.7 * pw * BK(1, .7)], e: 1.5 });
    this.emit({ p, n: 6 * pw, c: ['#241d1d', '#3b2f2e'], v: [2, 8], L: [.4, .9], s: [.08, .2], e: .6, T: T.SHARD, g: 16, rv: 9 });
    this.petals(p, 8 * m, 8); const a = rnd(TAU); this.slash(p, { r: 2.0 * m, a, dur: .2, c: C[0] }); if (pw > 1 || tier > 1) this.slash(p, { r: 2.3 * m, a: a + 1.4, dur: .24, c: C[1], delay: .03 }); if (tier > 1) for (let i = 0; i < tier - 1; i++) this.bolt(p, _v3.set(p.x + rnd(-3, 3), p.y + rnd(-.5, 3), p.z + rnd(-3, 3)).clone(), { c: C[0], w: .09, dur: .18 }); this.light(p, C[0], 20 * pw * SB.game.pace() * (SB.game.boss.phase === 2 ? .6 : 1), .18);
  }
  snowBurst(p, r = 2, n = 16, v = 4) { n *= BK(1, .6); this.emit({ p, n, disc: r, rim: 1, j: .3, c: ['#dbe9e8', '#bcd0ce', '#a5bcba'], v: [v * .4, v], up: .35, L: [.5, 1.2], s: BK([.9, 1.8], [.6, 1.2]), e: 2.1, a: BK(.27, .2), T: T.SMOKE, D: 2.6, rv: .8 }); }
  slam(p, r = 3, k = 1, h) {
    this.crack(p, r * 1.7, 1.6, h ? h[1] : undefined); this.debris(p, 18 * k, 10, .34, '#5c6c6c'); this.snowBurst(p, r * .6, 20 * k, 11); this.sparks(p, 40 * k, { j: r * .4, c: h ? [h[0], h[1], '#ffd9e0'] : ['#ff8a3a', '#ff3a14', '#ffd9a0'], v: [4, 15], up: 1, L: [.35, 1.1], s: [.06, .15], g: 13 }); this.fire(new V3(p.x, .3, p.z), 13 * k, { c: h, disc: r * .75, v: [2, 7], s: [r * .4, r * .75], rise: 5 });
    this.emit({ p, n: 1, c: h ? h[0] : '#ff5a20', k: 2, L: [.2, .24], s: [r * 3, r * 3.3], e: 1.3 }); for (let i = 0, n = Math.round(4 + 3 * k); i < n; i++) { const a = i / n * TAU + rnd(.6); this.pillar(_v3.set(p.x + Math.cos(a) * r * .72, 0, p.z + Math.sin(a) * r * .72), { r: r * rnd(.13, .22), h: r * rnd(.9, 1.7), c: h ? h[0] : '#ff5a1c', dur: rnd(.4, .65), delay: rnd(.07), k: .9 }); } this.shock(new V3(p.x, .6, p.z), r * 2.2, .022 * Math.min(1.4, k), .4); this.light(new V3(p.x, 1.4, p.z), h ? h[0] : '#ff5a28', 130 * k, .45);
  }
  update(dt) {
    this.now += dt;
    for (const s of this.tele) if (s.on) {
      s.t += dt; s.U.t.value = s.t;
      if (s.wave) { s.sp *= Math.exp(-s.D * dt); s.R += s.sp * dt; const q = 1 - smooth(s.max * .72, s.max, s.R), a = (s.kill ? 0 : q) * s.k; s.U.R.value = s.R; s.U.S.value = s.R + 1.5; s.U.a.value = a * smooth(0, .05, s.t); if (s.w) { s.w.m.scale.set(s.R, s.w.h * (.75 + .25 * Math.sin(s.t * 20)), s.R); s.w.U.a.value = a * .85; s.w.U.t.value = s.t; } if (s.R > s.max || s.kill || s.D && s.sp < .6) this.drop(s); }
      else { const p = clamp(s.t / s.dur); s.U.p.value = p; s.U.a.value = (smooth(0, .12, s.t) * (.75 + p * .75) + (p >= 1 ? .8 : 0)) * s.k * 1.5; if (s.fol) s.fol(s.m, p); if (s.kill || s.t > s.dur + s.hold) this.drop(s); }
    }
    for (const s of this.sph) if (s.on) { s.t += dt; const k = s.t / s.d; if (k >= 1) { s.on = false; s.m.visible = false; continue; } s.m.scale.setScalar(s.r * Ease.out(k)); s.U.a.value = (1 - k) * (1 - k) * s.k; }
    for (const s of this.sl) if (s.on) { s.t += dt; if (s.t < 0) continue; const k = s.t / s.d; if (k >= 1) { s.on = false; s.m.visible = false; continue; } s.U.k.value = k; s.U.a.value = s.k; }
    for (const s of this.dec) if (s.on) { s.t += dt; s.U.a.value = 1 - smooth(5, 9, s.t); s.U.h.value = s.h * Math.exp(-s.t * 1.5); if (s.t > 9) { s.on = false; s.m.visible = false; } }
    let any = false; const q = new THREE.Quaternion(), S = new V3(), M = new THREE.Matrix4();
    this.db.forEach((d, i) => { if (!d.on) return; any = true; d.t += dt; d.v.y -= 22 * dt; d.p.addScaledVector(d.v, dt); if (d.p.y < d.s * .6) { d.p.y = d.s * .6; d.v.y *= -.34; d.v.x *= .6; d.v.z *= .6; d.w.multiplyScalar(.5); } d.r.x += d.w.x * dt; d.r.y += d.w.y * dt; d.r.z += d.w.z * dt; const k = 1 - smooth(1.6, 2.6, d.t); if (d.t > 2.6) d.on = false; this.dbM.setMatrixAt(i, M.compose(d.p, q.setFromEuler(d.r), S.setScalar(Math.max(.0001, d.s * k)))); }); if (any) this.dbM.instanceMatrix.needsUpdate = true;
    for (const l of this.li) { l.t += dt; const k = Math.max(0, 1 - l.t / l.d); l.l.intensity = l.k * k * k; }
    for (const b of this.beams) b.U.t.value = this.now; this.pil.U.t.value = this.now;
    for (const s of this.ar) if (s.on) { s.t += dt; if (s.t < 0) continue; const k = s.t / s.d; if (k >= 1) { s.on = false; s.m.visible = false; continue; } s.m.visible = true; s.U.k.value = k; s.m.position.addScaledVector(s.v, dt); s.m.scale.setScalar(s.r * (1 + s.gr * Ease.out(k))); }
    for (const s of this.pl) if (s.on) { s.t += dt; if (s.t < 0) continue; const k = s.t / s.d; if (k >= 1) { s.on = false; s.m.visible = false; continue; } s.m.visible = true; const e = Ease.out(clamp(k * 3.2)), w = s.r * (.55 + .45 * e) * (1 - smooth(.45, 1, k) * .85); s.m.scale.set(w, s.h * e, w); s.U.a.value = s.k * (1 - smooth(.5, 1, k)); s.U.t.value = this.now; }
    for (const s of this.bo) if (s.on) { s.t += dt; if (s.t < 0) continue; const k = s.t / s.d; if (k >= 1) { s.on = false; s.m.visible = false; continue; } s.m.visible = true; s.rj -= dt; if (s.rj <= 0) { s.rj = .045; this.zag(s); } s.U.a.value = s.k * (1 - k * k); }
    for (const s of this.bu) if (s.on) { s.t += dt; const k = s.t / s.d; if (k >= 1) { s.on = false; s.m.visible = false; continue; } s.U.k.value = k; s.m.quaternion.copy(this.cam.quaternion); s.m.rotateZ(s.rot); s.m.scale.setScalar(s.r * (.7 + .5 * Ease.out(k))); }
    { const s = this.gb; if (s.on > 0) { s.U.a.value = s.k * s.on; s.U.t.value = this.now; s.m.visible = true; s.on = s.on === 1 ? .999 : s.on - dt * 7; } else s.m.visible = false; }
    for (const q of this.shk) q.t += dt; this.shk = this.shk.filter(q => q.t < q.d); this.lines = damp(this.lines, 0, 6, dt);
    this.pt.update(dt); this.trail.update(this.now); for (const t of this.fist) t.update(this.now);
  }
  drop(s) { s.on = false; s.m.visible = false; if (s.w) { s.w.on = false; s.w.m.visible = false; s.w = null; } }
  clear() { for (const s of this.tele) if (s.on) this.drop(s); for (const b of this.beams) b.m.visible = false; }
  wipe() { this.clear(); this.gb.on = 0; this.gb.m.visible = false; this.pt.n = 0; this.shk.length = 0; this.lines = 0; this.trail.s.length = 0; for (const t of this.fist) t.s.length = 0; for (const L of [this.sph, this.sl, this.dec, this.ar, this.pl, this.bo, this.bu]) for (const s of L) { s.on = false; s.m.visible = false; } for (const d of this.db) if (d.on) d.t = 9; for (const l of this.li) l.k = 0; }
}
SB.GL = { NOISE, FIN, deep, col }; SB.PET = PET; SB.FX = FX; SB.PT = T; SB.RED = RED; SB.SILVER = SILVER;
}
