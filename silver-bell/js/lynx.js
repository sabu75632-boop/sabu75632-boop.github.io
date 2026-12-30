'use strict';
{
const X = (x = 0, y = 0, z = 0) => new V3(x, y, z), UP = X(0, 1, 0), FZ = X(0, 0, 1), Q = () => new THREE.Quaternion(), S = .85, { NOISE, FIN } = SB.GL, PT = SB.PT; // S: ゾルダーと同じ高さ(約9)になる大きさ
const _a = X(), _b = X(), _c = X(), _d = X(), _q = Q(), _q2 = Q(), _q3 = Q(), _I = Q(), _eu = new THREE.Euler(), _m = new THREE.Matrix4();
const eul = (x, y, z, o, out = Q()) => out.setFromEuler(_eu.set(x * D2R, y * D2R, z * D2R, o || 'XYZ'));
// ── 姿勢 ── p 腰(ずれ x,y,z と傾き 前・横向き・横だおし) b 胴 h 頭 ls/le/lw 左の肩・ひじ・手首 rs/re/rw 右(左と同じ向きの数で書く) st 足幅・左足の前後・右足の前後 lg 左足の高さ・右足の高さ・左のつま先・右のつま先
//   ta 大砲の房(上げる・前へ回す・扇に開く) aim 大砲を狙いへ向ける強さ cp 布のひろがり
const KEY = { p: 6, b: 3, h: 3, ls: 3, le: 3, lw: 3, rs: 3, re: 3, rw: 3, st: 3, lg: 4, ta: 3, aim: 1, cp: 1 }, AT = {}; let CH = 0; for (const k in KEY) { AT[k] = CH; CH += KEY[k]; }
const fill = (o, prev) => { const v = prev ? prev.slice() : new Array(CH).fill(0); for (const k in KEY) if (o[k] !== undefined) { const a = [].concat(o[k]); for (let i = 0; i < KEY[k]; i++) v[AT[k] + i] = a[i] || 0; } return v; };
SB.lynxTrack = keys => { const L = []; let p = null; for (const k of keys) L.push({ t: k.t, e: k.e || 'io', v: p = fill(k, p) }); return L; };
const IDLE = SB.lynxTrack([{ t: 0, p: [0, -.25, 0, 3, 0, 0], h: [3, 0, 0], ls: [-6, 0, 20], le: [-30, 0, -6], rs: [-6, 0, 20], re: [-30, 0, -6], st: [.1, .25, -.25], lg: [0, .35, 22, 34], ta: [6, 14, 6], cp: 10 }])[0].v;

class Lynx {
  constructor(scene, g) {
    this.g = g; this.scene = scene; const R = this.root = new THREE.Group(); R.visible = false; scene.add(R); this.on = 0; this.pos = R.position; this.yaw = 0; this.vA = 0; this.t = 0; this.v = IDLE.slice(); this.from = IDLE.slice(); this.vel = X(); this.sp = X(); this.sv = X(); this.F = X(0, 0, -1); this.R = X(1, 0, 0); this.lp = X(); this.ch = 0; this.ht = 0; this.fl = 0; this.bms = [];
    this.ready = this.build();
  }
  // ── 形 ──
  async build() {
    const D = SB.lynxData, H = D.h, u = SB.b64(D.b), n = H.nv, B = this.body = new THREE.Group(); B.scale.setScalar(S); this.root.add(B); let o = 0; const cut = l => { const r = u.slice(o, o + l); o += l; return r; };
    const P = new Uint16Array(cut(n * 6).buffer), U = new Uint16Array(cut(n * 4).buffer), N = new Int8Array(cut(n * 2).buffer), J = cut(n * 3), M = cut(n), ix = n > 65535 ? new Uint32Array(H.ni) : new Uint16Array(H.ni); for (let i = 0, last = 0; i < H.ni; i++) { let v = 0, s = 0, b; do { b = u[o++]; v |= (b & 127) << s; s += 7; } while (b & 128); last += v & 1 ? -(v + 1) / 2 : v / 2; ix[i] = last; }
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4);
    for (let i = 0; i < n; i++) { for (let k = 0; k < 3; k++) pos[i * 3 + k] = H.lo[k] + P[i * 3 + k] / 65535 * (H.hi[k] - H.lo[k]); let x = N[i * 2] / 127, y = N[i * 2 + 1] / 127; const z = 1 - Math.abs(x) - Math.abs(y); if (z < 0) { const q = x; x = (1 - Math.abs(y)) * (q >= 0 ? 1 : -1); y = (1 - Math.abs(q)) * (y >= 0 ? 1 : -1); } const l = Math.hypot(x, y, z); nor.set([x / l, y / l, z / l], i * 3); si[i * 4] = J[i * 3]; si[i * 4 + 1] = J[i * 3 + 1]; sw[i * 4] = J[i * 3 + 2]; sw[i * 4 + 1] = 255 - J[i * 3 + 2]; }
    const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('uv', new THREE.BufferAttribute(U, 2, true)); G.setAttribute('aG', new THREE.BufferAttribute(M, 1)); G.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4, true)); G.setIndex(new THREE.BufferAttribute(ix, 1)); this.tris = H.ni / 3;
    // 骨。足は、腰でなく地面を基準に動かす
    const id = this.id = {}, O = H.bones.map(b => X(...b.o)); H.bones.forEach((b, i) => id[b.n] = i); this.O = O; const bn = this.bn = H.bones.map(b => { const k = new THREE.Bone(); k.name = b.n; return k; }); bn.forEach((k, i) => { const p = H.bones[i].p; k.position.copy(O[i]); if (p >= 0) { k.position.sub(O[p]); bn[p].add(k); } else B.add(k); k.p0 = k.position.clone(); });
    this.leg = [['L', 1], ['R', -1]].map(([c, s]) => { const h0 = O[id['Thigh_' + c]], k0 = O[id['Knee_' + c]], a0 = O[id['Foot_' + c]], ax = a0.clone().sub(h0).normalize(), out = k0.clone().sub(h0); out.addScaledVector(ax, -out.dot(ax)).normalize(); return { s, t: bn[id['Thigh_' + c]], k: bn[id['Knee_' + c]], f: bn[id['Foot_' + c]], h0, a0, l1: k0.distanceTo(h0), l2: a0.distanceTo(k0), r1: k0.clone().sub(h0).normalize(), r2: a0.clone().sub(k0).normalize(), out }; });
    // 大砲: 先(赤いレンズ)の位置と、もとの向き
    this.can = []; for (const [k, m] of [['top', 0], ['mid', 1], ['low', 2]]) for (const [c, s] of [['L', 1], ['R', -1]]) { const i = id[`Cannon_${k}_${c}`], q = X(); let w = 0; for (let v = 0; v < n; v++) if (J[v * 3] === i && M[v] >= 6) { q.x += pos[v * 3]; q.y += pos[v * 3 + 1]; q.z += pos[v * 3 + 2]; w++; } q.multiplyScalar(1 / (w || 1)); this.can.push({ s, m, b: bn[id[`Tail_${k}_${c}`]], b2: bn[id[`Tail2_${k}_${c}`]], c: bn[i], l: q.clone().sub(O[i]), d: q.clone().sub(O[i]).normalize(), rc: 0, w: X(), wd: X() }); }
    const sk = this.sk = new THREE.Skeleton(bn, O.map(p => new THREE.Matrix4().makeTranslation(-p.x, -p.y, -p.z)));
    // 絵。スマホなどでは半分の大きさにして、使う記憶の量をへらす
    const im = new Image(); im.src = D.t; await im.decode(); let src = im; if (SB.small) { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, 1024, 1024); src = c; } const tx = this.tex = new THREE.Texture(src); tx.flipY = false; tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.generateMipmaps = true; tx.minFilter = THREE.LinearMipmapLinearFilter; tx.needsUpdate = true; D.b = D.t = null;
    const Un = this.U = { map: { value: tx }, uA: { value: 0 }, uD: { value: 1 }, uT: { value: 0 }, uC: { value: 0 }, uHt: { value: 0 }, uFl: { value: 0 }, uFc: { value: new THREE.Color('#ff8fb2') }, uL: { value: X(-.35, .75, .55).normalize() } };
    this.mat = new THREE.ShaderMaterial({ uniforms: Un, vertexShader: `attribute float aG;varying vec2 vU;varying vec3 vN,vV,vR;varying float vG;
#include <common>
#include <skinning_pars_vertex>
void main(){vU=uv;vG=aG;vR=position;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <skinning_vertex>
vec4 w=modelMatrix*vec4(transformed,1.);vN=mat3(modelMatrix)*objectNormal;vV=cameraPosition-w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
      // 影は絵に描きこんであるので、月明かりの色と、縁の光だけを足す。uA: 現れる(足もとから光の線がのぼる)
      fragmentShader: `uniform sampler2D map;uniform float uA,uD,uT,uC,uHt,uFl;uniform vec3 uL,uFc;varying vec2 vU;varying vec3 vN,vV,vR;varying float vG;${NOISE}
void main(){float e=0.;if(uA<.999){float h=vR.y/10.6,q=vn(vec2(vR.x*2.2+vR.z*1.7,vR.y*2.6))*.16;float k=uA*1.2-(uD>0.?h:1.-h)-q;if(k<0.)discard;e=smoothstep(.10,.0,k);}
vec3 c=texture2D(map,vU).rgb,n=normalize(vN),v=normalize(vV);float g=vG*255.;if(g>255.)g=vG;g=floor(vG+.5);
float l=smoothstep(-.55,.85,dot(n,uL)),nv=clamp(dot(n,v),0.,1.),rm=pow(1.-nv,3.);vec3 o=c*mix(vec3(.40,.45,.66),vec3(.86,.88,.95),l);o+=vec3(.42,.52,.80)*rm*(.10+.35*dot(c,vec3(.33)));
if(g>.5){float p=.92+.08*sin(uT*5.);if(g<1.5)o=c*1.15;else if(g<2.5)o=c*1.7;else if(g<3.5)o=c*2.6*p;else if(g<4.5)o=c*3.0*p;else if(g<7.5)o=c*(1.1+uC*2.2)+vec3(1.,.55,.45)*uC*uC*1.6;else o=c*(1.25+uHt*3.2)+vec3(1.,.35,.42)*uHt*1.1;}
o+=uFc*uFl*(.10+rm*.9);float sl=.5+.5*sin(vR.y*38.-uT*30.);if(uA<.999)o=mix(o*(.8+.3*sl),vec3(2.0,1.35,1.75),e);gl_FragColor=vec4(o,1.);}` });
    const m = this.mesh = new THREE.SkinnedMesh(G, this.mat); m.bind(sk, _m.identity()); m.frustumCulled = false; m.castShadow = !SB.small; if (SB.small) m.userData.noRefl = 1; B.add(m);
    // 太い光の束: 大砲と胸から出す。まとめて一回で描く
    { const q = new THREE.CylinderGeometry(1, 1, 1, 20, 1, true); q.rotateX(Math.PI / 2); q.translate(0, 0, .5); const N = this.BN = 8, G2 = new THREE.InstancedBufferGeometry(); G2.index = q.index; for (const k of ['position', 'normal', 'uv']) G2.setAttribute(k, q.attributes[k]); this.bA = [new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4), new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4)]; ['iP', 'iD', 'iC'].forEach((k, i) => { this.bA[i].setUsage(THREE.DynamicDrawUsage); G2.setAttribute(k, this.bA[i]); }); G2.instanceCount = 1;
      this.bU = { t: { value: 0 } }; const bm = this.beam = new THREE.Mesh(G2, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: this.bU, vertexShader: `attribute vec4 iP,iD,iC;varying vec2 u;varying float f,L;varying vec4 c;void main(){vec3 z=iD.xyz,x=normalize(cross(abs(z.y)>.95?vec3(1.,0.,0.):vec3(0.,1.,0.),z)),y=cross(z,x);float w=iP.w*(1.-.55*smoothstep(.06,0.,position.z));vec3 p=iP.xyz+(x*position.x+y*position.y)*w+z*position.z*iD.w;vec3 n=normalize(x*normal.x+y*normal.y);L=iD.w;c=iC;u=uv;vec4 m=viewMatrix*vec4(p,1.);f=abs(dot(n,normalize(cameraPosition-p)));gl_Position=projectionMatrix*m;}`,
        fragmentShader: `varying vec2 u;varying float f,L;varying vec4 c;uniform float t;${NOISE}${FIN}void main(){float y=u.y*L,n=vn(vec2(u.x*9.,y*.9-t*26.)),s=vn(vec2(u.x*22.+3.,y*2.2-t*48.));float q=clamp(f,0.,1.),k=pow(q,1.4)*(.45+.75*n),w=pow(q,7.)*(1.1+.5*s);gl_FragColor=fin((c.rgb*k*1.75+vec3(1.,.93,.95)*w*1.35)*c.a*smoothstep(0.,.8,y),.72);}` })); bm.frustumCulled = false; bm.renderOrder = 4; bm.userData.noRefl = 1; bm.visible = false; this.scene.add(bm); }
    const r = this.g.r; if (r && r.initTexture) r.initTexture(tx); this.ok = 1; return this;
  }
  each(f) { this.root.traverse(f); f(this.beam); }
  // ── 位置の決め方 ── 本人から相手への向き F と、その右手 R
  frame(k = 1) { const g = this.g, h = g.hero.pos, b = g.boss.pos; _a.set(b.x - h.x, 0, b.z - h.z); const d = this.dist = _a.length(); if (d > .8 && g.boss.alive) { _a.multiplyScalar(1 / d); this.F.lerp(_a, k).setY(0).normalize(); } else if (!g.boss.alive) this.F.set(Math.sin(g.hero.face), 0, Math.cos(g.hero.face)); this.R.set(-this.F.z, 0, this.F.x); }
  // 本人から見て f 前・s 横(画面の空いている側が正)・y 高さ / 相手から見て(f はマイナスが手前)
  byH(f, s, y = 0) { const h = this.g.hero.pos; if (this.g.cam.aspect < 1) s *= .62; /* 縦長の画面では、横幅に入るように寄せる */ return X(h.x + this.F.x * f + this.R.x * s * this.sd, y, h.z + this.F.z * f + this.R.z * s * this.sd); }
  byB(f, s, y = 0) { const b = this.g.boss; if (this.g.cam.aspect < 1) s *= .74; if (!b.alive) return this.byH(9 + f, s, y); return X(b.pos.x + this.F.x * f + this.R.x * s * this.sd, y, b.pos.z + this.F.z * f + this.R.z * s * this.sd); }
  // 相手の体の、f 手前・s 横・y 高さの点
  hitAt(y = 3, s = 0, f = -1) { const b = this.g.boss.pos, T = this.g.boss.alive ? b : this.byH(12, 0); return X(T.x + this.F.x * BR(f) + this.R.x * BR(s) * this.sd, BY(y), T.z + this.F.z * BR(f) + this.R.z * BR(s) * this.sd); }
  // ── 出入り ──
  enter(p) { this.on = 1; this.lvT = -1; this.root.visible = true; this.pos.copy(p); this.lp.copy(p); this.vel.set(0, 0, 0); this.sp.set(0, 0, 0); this.sv.set(0, 0, 0); this.vA = 0; this.U.uD.value = 1; this.yaw = Math.atan2(this.F.x, this.F.z); this.yn = 1; this.v = IDLE.slice(); }
  leave(quick) { if (!this.on || this.lvT >= 0) return; if (quick === 2) { this.off(); return; } this.lvT = 0; this.a = null; this.bms.length = 0; if (!quick) { const F = this.g.fx; F.wave({ p: X(this.pos.x, 0, this.pos.z), r0: .5, speed: 14, max: 5, w: .3, c: '#ffd0e4', k: .8, wall: .4 }); SB.audio.chime(6, .2, 1); SB.audio.chime(4, .16, 1); } }
  off() { this.on = 0; this.a = null; this.lvT = -1; this.root.visible = false; this.beam.visible = false; this.bms.length = 0; this.ch = this.chW = this.ht = this.htW = 0; }
  reset() { this.off(); }
  // ── 技を始める ──
  go(n, h) {
    const a = SB.LYNX[n]; if (!a || !this.ok) return false; { const c = SB.ATK[n].sec % 2 ? 1 : -1; this.sd = this.g.lynxSide ? this.g.lynxSide(c) : c; } const g = this.g; if (!this.on || this.lvT >= 0) { this.frame(); const w = this.lvT >= 0; this.enter(a.at ? a.at(this) : this.byH(2.4, 6.0, .9)); if (w) this.vA = .3; if (!a.sky) { const F = g.fx; F.sphere(X(this.pos.x, this.pos.y + 4, this.pos.z), 4.6, '#ffe0f0', .3, .8); F.sparks(X(this.pos.x, this.pos.y + 4, this.pos.z), 26, { j: 2.5, v: [2, 9], c: ['#ffffff', '#ffc4d8', '#c9b8ff'] }); SB.se.whoosh(.7); } }
    if (this.end) { const e = this.end; this.end = null; e(this); } this.frame(); this.n = n; this.a = a; this.t = 0; this.ei = 0; this.from = this.v.slice(); { const d = a.keys[0]; void d; } this.from[AT.p + 4] -= 360 * Math.round(this.from[AT.p + 4] / 360); this.fT = a.bl === undefined ? .12 : a.bl; this.mi = -1; this.idle = 0; this.chW = this.htW = 0; this.aimP = null; this.bms = this.bms.filter(b => !b.hold); this.vA = Math.max(this.vA, .02); return true;
  }
  // 途中で本人が技を止めても、出しかけの一手は最後までやりきる
  get busy() { return this.a && this.t < this.a.dur; }
  // 光の束: i 大砲の番号(-1 は胸、-2 は q で決めた所) w 太さ life 長さ
  shoot(i, w, life, o = {}) { const b = { i, w, life, t: 0, c: new THREE.Color(o.c || '#ff5a78'), a: o.a || 1, q: o.q, to: o.to, over: o.over === undefined ? 1.5 : o.over }; this.bms.push(b); if (this.bms.length > this.BN) this.bms.shift(); if (i >= 0) this.can[i].rc = 1; this.aimB(b); const F = this.g.fx; F.emit({ p: b.p, n: 1, c: '#fff4f4', k: 1.9, L: [.10, .14], s: [w * 5, w * 6], e: .3, T: PT.STAR }); F.sparks(b.p, 8, { d: b.d, dv: [4, 14], v: [1, 5], c: ['#ffffff', '#ffb0b8', '#ff5a78'], L: [.15, .45], s: [.05, .11] }); return b; }
  aimB(b) { const T = b.to ? b.to(this) : this.g.shots.tgt(); if (b.i >= 0) { b.p = this.can[b.i].w.clone(); } else if (b.i === -1) b.p = this.heart(); else b.p = b.q(this); b.d = T.clone().sub(b.p); const L = b.d.length(); b.d.multiplyScalar(1 / (L || 1)); b.L = L + b.over; }
  heart(o = X()) { return o.set(0, 6.05 - this.O[this.id.Torso].y, 1.25 - this.O[this.id.Torso].z).applyMatrix4(this.bn[this.id.Torso].matrixWorld); }
  hand(s, o = X()) { return o.setFromMatrixPosition(this.bn[this.id[s > 0 ? 'Hand_L' : 'Hand_R']].matrixWorld); }
  // ── 毎コマ ──
  update(dt) {
    if (!this.ok || !this.on) return; const g = this.g, F = g.fx, h = g.hero, U = this.U; U.uT.value = (U.uT.value + dt) % 600;
    // 出番でない場面(奥義・とどめ・決着など)では、すぐに下がる
    const play = !g.state || g.state === 'battle' || g.state === 'play'; if (!play && this.lvT < 0) this.leave(1);
    if (this.lvT >= 0) { this.lvT += dt; U.uD.value = -1; this.vA = Math.max(0, 1 - this.lvT / .55); this.pos.y += dt * 5 * this.lvT; if (this.lvT > .55) { this.off(); return; } }
    else this.vA = Math.min(1, this.vA + dt / ((this.a && this.a.inT) || .30));
    U.uA.value = this.vA; this.t += dt; const a = this.a; if (dt > 0) this.frame(1 - Math.exp(-6 * dt));
    // 姿勢
    const v = this.v; if (a) { const K = a.track || (a.track = SB.lynxTrack(a.keys)), t = this.t; let i = 0; while (i < K.length && K[i].t <= t) i++; const A = i ? K[i - 1].v : this.from, B = i < K.length ? K[i].v : K[K.length - 1].v, t0 = i ? K[i - 1].t : 0, k = i < K.length ? Ease[K[i].e](clamp((t - t0) / Math.max(.001, K[i].t - t0))) : 1; for (let q = 0; q < CH; q++) v[q] = A[q] + (B[q] - A[q]) * k; while (this.a === a && a.ev && this.ei < a.ev.length && this.t >= a.ev[this.ei][0]) a.ev[this.ei++][1](this, h, g, F, SB.FC[h.tier || 0]); if (this.a === a && a.fr) a.fr(this, h, g, F, dt); if (this.a === a && t >= a.dur) { this.a = null; this.idle = 0; this.ip = this.pos.clone(); } }
    else if (this.lvT < 0) { const k = 1 - Math.exp(-7 * dt); v[AT.p + 4] -= 360 * Math.round(v[AT.p + 4] / 360); for (let q = 0; q < CH; q++) v[q] += (IDLE[q] - v[q]) * k; this.idle += dt; const w = h.state === 'atk' && SB.ATK[h.atk] && SB.ATK[h.atk].lynx; if (w) this.idle = 0; else if (this.idle > .75) this.leave(); }
    // 動く道すじ
    if (this.lvT < 0) { const M = a && a.mv; let done = 0; if (M) { let i = -1; for (let q = 0; q < M.length; q++) if (this.t >= M[q][0]) i = q; if (i >= 0) { const m = M[i]; if (i !== this.mi) { this.mi = i; this.m0 = this.pos.clone(); if (m[5]) m[5](this, g, F); } const k = clamp((this.t - m[0]) / Math.max(.001, m[1] - m[0])), T = m[2](this); this.pos.lerpVectors(this.m0, T, Ease[m[3] || 'io'](k)); if (m[4]) this.pos.y += m[4] * 4 * k * (1 - k); done = 1; } } if (!done && !a) { const T = this.byH(clamp(this.dist - 4.6, 2, 5), 6.2, .7 + Math.sin(U.uT.value * 1.7) * .18); this.pos.lerp(T, 1 - Math.exp(-3 * dt)); } }
    { const r = Math.hypot(this.pos.x, this.pos.z); if (r > 24) { this.pos.x *= 24 / r; this.pos.z *= 24 / r; } } // 庭の外へは出ない
    const fy = a && a.face ? a.face(this) : Math.atan2(g.boss.pos.x - this.pos.x, g.boss.pos.z - this.pos.z); this.yaw += angDiff(this.yaw, g.boss.alive || a && a.face ? fy : Math.atan2(this.F.x, this.F.z)) * (this.yn ? 1 : 1 - Math.exp(-(a && a.turn || 12) * dt)); this.yn = 0; this.root.rotation.y = this.yaw;
    // ゆれもの: 体の動きにおくれてついてくる
    if (dt > 0) { this.vel.copy(this.pos).sub(this.lp).multiplyScalar(1 / dt); if (this.vel.lengthSq() > 3600) this.vel.setLength(60); this.lp.copy(this.pos); const c = Math.cos(this.yaw), s = Math.sin(this.yaw), lx = this.vel.x * c - this.vel.z * s, lz = this.vel.x * s + this.vel.z * c; _a.set(clamp(lz * 1.7, -52, 52), clamp(-this.vel.y * 1.6, -30, 46), clamp(-lx * 1.5, -40, 40)); for (let n = Math.ceil(dt / .017), d = dt / n; n--;) { this.sv.addScaledVector(_b.copy(_a).sub(this.sp), 95 * d).multiplyScalar(Math.exp(-9 * d)); this.sp.addScaledVector(this.sv, d); } }
    this.ch = damp(this.ch, this.chW || 0, 9, dt); this.ht = damp(this.ht, this.htW || 0, 9, dt); this.fl = damp(this.fl, 0, 8, dt); U.uC.value = this.ch; U.uHt.value = this.ht; U.uFl.value = this.fl; for (const c of this.can) c.rc = damp(c.rc, 0, 9, dt);
    this.pose(v); this.root.updateMatrixWorld(true); for (const c of this.can) { c.w.copy(c.l).applyMatrix4(c.c.matrixWorld); c.wd.copy(c.d).transformDirection(c.c.matrixWorld); } this.drawB(dt);
  }
  pose(v) {
    const B = this.bn, id = this.id, g = (k, i) => v[AT[k] + i], T = this.U.uT.value, br = Math.sin(T * 1.9), sp = this.sp, O = this.O;
    const pel = B[id.Pelvis], qP = pel.quaternion; eul(g('p', 3), g('p', 4), g('p', 5), 'YXZ', qP); pel.position.set(O[id.Pelvis].x + g('p', 0), O[id.Pelvis].y + g('p', 1) + br * .02, O[id.Pelvis].z + g('p', 2));
    eul(g('b', 0) + br * .8, g('b', 1), g('b', 2), 'YXZ', B[id.Torso].quaternion); eul(g('h', 0) - br * .6, g('h', 1), g('h', 2), 'YXZ', B[id.Head].quaternion);
    for (const [c, s, a, e, w] of [['L', 1, 'ls', 'le', 'lw'], ['R', -1, 'rs', 're', 'rw']]) { eul(g(a, 0), s * g(a, 1), s * g(a, 2), 'ZYX', B[id['Arm_' + c]].quaternion); eul(g(e, 0), s * g(e, 1), s * g(e, 2), 'XYZ', B[id['Forearm_' + c]].quaternion); eul(g(w, 0), s * g(w, 1), s * g(w, 2), 'XYZ', B[id['Hand_' + c]].quaternion);
      const up = clamp(g(a, 2) - 14, 0, 100) * .42, fw = clamp(-g(a, 0), -30, 110) * .22; for (const k of ['Mantle_panel_', 'Mantle_']) eul(-fw * .8 + sp.x * .16, 0, s * up * (k === 'Mantle_' ? .35 : .9), 'XYZ', B[id[k + c]].quaternion); eul(sp.x * .5 + fw * .8, 0, sp.z * .5 - s * up * .9, 'XYZ', B[id['Cape_charm_' + c]].quaternion); eul(sp.x * .7 - g('p', 3) * .8, 0, sp.z * .7, 'XYZ', B[id['Charm_' + c]].quaternion);
      const f = g('cp', 0) * .55 + Math.max(0, sp.x) * .4 + clamp(sp.y, 0, 24) * .4; eul(f * .55, s * f * .10, s * f * .42, 'XYZ', B[id['Cloak_side_' + c]].quaternion); eul(f * .3 + Math.sin(T * 2.6 + s) * 2, 0, s * f * .2, 'XYZ', B[id['Cloak_side_' + c + '2']].quaternion); eul(Math.sin(T * 2.2 + s) * 1.6 + sp.x * .2, 0, s * up * .2, 'XYZ', B[id['Mantle_panel_' + c + '2']].quaternion); }
    { const f = g('cp', 0) * .55 + sp.x * .45 + clamp(sp.y, 0, 24) * .5, w = Math.sin(T * 2.4) * 1.8; eul(f * .7 + w, 0, sp.z * .3, 'XYZ', B[id.Cloak_rear].quaternion); eul(f * .55 + w * 1.4, 0, sp.z * .3, 'XYZ', B[id.Cloak_rear2].quaternion); eul(Math.max(-2, f * .34), 0, sp.z * .16, 'XYZ', B[id.Cape_panel].quaternion); eul(Math.max(-2, f * .5) + w * .7, 0, sp.z * .2, 'XYZ', B[id.Cape_panel2].quaternion); eul(f * .6, 0, sp.z * .3, 'XYZ', B[id.Coat_tip].quaternion); eul(Math.max(-3, sp.x * .10), 0, sp.z * .08, 'XYZ', B[id.Hair].quaternion); eul(Math.max(-4, sp.x * .34 + g('b', 0) * .2) + w * .5, 0, sp.z * .3, 'XYZ', B[id.Hair2].quaternion); }
    // 足: つけ根と足首の間を、ひざの曲げで合わせる
    const st = g('st', 0), pq = pel.position; for (const L of this.leg) {
      const l = L.s > 0 ? 0 : 1; _a.copy(L.h0).sub(O[id.Pelvis]).applyQuaternion(qP).add(pq); _b.copy(L.a0); _b.x += L.s * st; _b.z += g('st', 1 + l); _b.y += g('lg', l); if (this.air || g('lg', l) > .02) { _b.x += pq.x * .6; _b.z += pq.z - O[id.Pelvis].z; } _c.copy(_b).sub(_a); let d = _c.length(); const mx = (L.l1 + L.l2) * .997; if (d > mx) { _c.multiplyScalar(mx / d); _b.copy(_a).add(_c); d = mx; } _c.multiplyScalar(1 / d); const u = (L.l1 * L.l1 - L.l2 * L.l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, L.l1 * L.l1 - u * u)); _d.set(L.s * .30, 0, 1).applyQuaternion(_q.setFromAxisAngle(UP, g('p', 4) * D2R)).addScaledVector(L.out, .25); _d.addScaledVector(_c, -_d.dot(_c)).normalize(); const kn = X().copy(_a).addScaledVector(_c, u).addScaledVector(_d, hh);
      L.t.position.copy(_a); _q.setFromUnitVectors(L.r1, _d.copy(kn).sub(_a).normalize()); L.t.quaternion.copy(_q); _q2.setFromUnitVectors(L.r2, _d.copy(_b).sub(kn).normalize()); L.k.quaternion.copy(_q).invert().multiply(_q2); eul(g('lg', 2 + l), g('p', 4) * .5, 0, 'YXZ', _q3); L.f.quaternion.copy(_q2).invert().multiply(_q3); }
    // 大砲の房: 決めた形へ曲げてから、狙いへ向け直す。曲がりは付け根・まん中・先で分ける
    const aim = g('aim', 0), PQ = _q3.setFromAxisAngle(UP, this.yaw).multiply(qP).multiply(B[id.Torso].quaternion).multiply(B[id.Head].quaternion).multiply(B[id.Hair].quaternion).clone(), PI = PQ.clone().invert(), tg = aim > .01 ? this.aimP ? this.aimP(this) : this.g.shots.tgt() : null;
    for (const c of this.can) { const f = [1, 0, -1][c.m], ra = g('ta', 0) + f * g('ta', 2) + Math.sin(T * 1.6 + c.m * 1.3 + c.s) * 2.2 - sp.y * .22, sw = g('ta', 1) + Math.sin(T * 1.3 + c.m * 2.1) * 2 + clamp(-sp.x * .35, -20, 20), qR = eul(0, -c.s * sw, c.s * ra, 'YXZ'); if (tg) { _a.copy(c.d).applyQuaternion(qR); _b.copy(tg).sub(c.w.lengthSq() ? c.w : this.pos).normalize().applyQuaternion(PI); qR.premultiply(_q2.identity().slerp(_q.setFromUnitVectors(_a, _b), aim)); } if (qR.w < 0) qR.set(-qR.x, -qR.y, -qR.z, -qR.w);
      c.b.quaternion.copy(_I).slerp(qR, .40); c.b2.quaternion.copy(_I).slerp(qR, .34); c.c.quaternion.copy(_I).slerp(qR, .26); c.c.position.copy(c.c.p0); if (c.rc > .01) c.c.position.addScaledVector(c.d, -c.rc * .45); }
  }
  drawB(dt) {
    let n = 0; this.bU.t.value = (this.bU.t.value + dt) % 100; for (let i = this.bms.length - 1; i >= 0; i--) { const b = this.bms[i]; b.t += dt; if (b.t >= b.life) this.bms.splice(i, 1); }
    for (const b of this.bms) { this.aimB(b); if (b.i >= 0) this.can[b.i].rc = Math.max(this.can[b.i].rc, .5); const k = b.t / b.life, w = b.w * clamp(b.t * 16, .25, 1) * (1 - .75 * smooth(.62, 1, k)) * (1 + .05 * Math.sin(b.t * 60)), A = this.bA; A[0].setXYZW(n, b.p.x, b.p.y, b.p.z, w); A[1].setXYZW(n, b.d.x, b.d.y, b.d.z, b.L * clamp(b.t * 14, .15, 1)); A[2].setXYZW(n, b.c.r, b.c.g, b.c.b, b.a * (1 - smooth(.70, 1, k))); n++; } this.beam.visible = n > 0; if (n) this.beam.geometry.instanceCount = n; if (n) for (const a of this.bA) a.needsUpdate = true;
  }
}
SB.Lynx = Lynx; SB.LYNX = {};
}
