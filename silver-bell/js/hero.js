'use strict';
// 主人公 Silver Bell: ご本人のモデルとモーション + 骨格IK + 揺れ骨 + 操作ロジック
{
const T = SB.PT, X = (x = 0, y = 0, z = 0) => new V3(x, y, z), UP = X(0, 1, 0), Q = () => new THREE.Quaternion();
const _a = X(), _b = X(), _c = X(), _d = X(), _e = X(), _f = X(), _q = Q(), _q2 = Q(), _q3 = Q(), _m = new THREE.Matrix4(), _eu = new THREE.Euler();
const SCALE = 1.18;

// ── トゥーン素材 ──
const mkRamp = f => { const n = 64, d = new Uint8Array(n); for (let i = 0; i < n; i++) d[i] = 255 * f(i / (n - 1)); const t = new THREE.DataTexture(d, n, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true; return t; };
const RAMP = { std: mkRamp(t => .20 + .42 * smooth(.42, .50, t) + .38 * smooth(.66, .74, t)), hero: mkRamp(t => .40 + .60 * smooth(.47, .56, t)), face: mkRamp(t => .74 + .26 * smooth(.40, .60, t)) };
SB.glow = { uGlow: { value: new THREE.Color(0, 0, 0) }, uRimC: { value: new THREE.Color('#d9d6ff') } };
function toon(color, o = {}) {
  const m = new THREE.MeshToonMaterial({ color, gradientMap: RAMP[o.ramp || 'std'], map: o.map || null, side: o.side || THREE.FrontSide, vertexColors: !!o.vc });
  const rim = { value: o.rim === undefined ? 1 : o.rim }, own = { value: o.blade || new THREE.Color(0, 0, 0) }; if (o.hair) m.defines = { ...m.defines, HAIR: 1 };
  m.onBeforeCompile = s => {
    s.uniforms.uRim = rim; s.uniforms.uGlow = SB.glow.uGlow; s.uniforms.uRimC = SB.glow.uRimC; s.uniforms.uOwn = own;
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uRim;uniform vec3 uGlow,uRimC,uOwn;').replace('#include <opaque_fragment>', `
      float Lm=max(max(outgoingLight.r,outgoingLight.g),outgoingLight.b);if(Lm>.80)outgoingLight*=(.80+.30*(1.-exp((.80-Lm)*1.4)))/Lm;vec3 vd=normalize(vViewPosition);float nv=clamp(abs(dot(normal,vd)),0.,1.);float rm=smoothstep(.58,.92,1.-nv);
      outgoingLight+=uRimC*rm*uRim*(.10+.42*clamp(normal.y*.6+.5,0.,1.))*(.30+diffuseColor.rgb);
      #ifdef HAIR
      float bd=smoothstep(.09,.0,abs(normal.y-.42+.05*sin(normal.x*22.)));outgoingLight+=vec3(.9,.92,1.)*bd*.10;
      #endif
      outgoingLight+=uGlow*(.25+rm*1.6)+uOwn;
      #include <opaque_fragment>`);
  };
  return m;
}
// b: 線を少し奥へ下げる(髪の先の線が顔を突き抜けて見えるのを防ぐ)
const outline = (c, w, b = 0) => new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { c: { value: new THREE.Color(c) }, w: { value: w }, b: { value: b } }, defaultAttributeValues: { oe: [0] }, vertexShader: `#include <common>
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
uniform float w,b;attribute float oe;varying float vo;void main(){vo=oe;
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
vec4 m=modelViewMatrix*vec4(transformed,1.);vec3 n=normalize(normalMatrix*objectNormal);float k=w*clamp(-m.z*.15,.30,2.0)*(1.-.35*oe);m.xyz+=n*k;m.xyz*=1.+k*(b+3.*oe)/max(.2,-m.z);gl_Position=projectionMatrix*m;}`, fragmentShader: 'uniform vec3 c;varying float vo;void main(){gl_FragColor=vec4(mix(c,vec3(.13,.115,.21),vo),1.);}' });
SB.toon = toon; SB.outline = outline;
const bellProfile = (R, H) => [[R * .10, H * 1.0], [R * .30, H * .985], [R * .46, H * .93], [R * .55, H * .80], [R * .60, H * .60], [R * .66, H * .40], [R * .76, H * .22], [R * .92, H * .08], [R * 1.0, H * .02], [R * 1.0, 0], [R * .93, -H * .01], [R * .86, H * .05], [R * .66, H * .25], [R * .56, H * .5], [R * .48, H * .8], [R * .2, H * .9], [0, H * .9]].reverse();
SB.bellProfile = bellProfile;

// ── 骨格 ──
// アイリス専用。向きの計算と補正はすべて腰の座標系で行う。
function skirtCurve(x) {
  x = clamp(x);
  return x * x * (3 - 2 * x);
}
// 太腿の断面を保つ補助骨。膝を高く引き上げた時だけ、根元に曲がりを足す。
// 太腿と同じ逆バインド行列を使い、膝や足首の位置は変えない。
function skirtSkeleton(r, joints, inverse) {
  const bones = joints.slice(), bind = inverse.slice();
  r.skirtDrivers = ['L', 'R'].map(side => {
    const u = r.i['UpperLeg_' + side], idx = bones.length;
    const bone = new THREE.Bone();
    bone.name = 'ThighBend_' + side;
    joints[u].add(bone);
    bones.push(bone);
    bind.push(inverse[u].clone());
    return { u, idx, bone };
  });
  return new THREE.Skeleton(bones, bind);
}
function prepareSkirt(r) {
  // 元々太腿に結びついた分だけを主骨と補助骨に分配する。
  // 既存の腰の割合は残す。通常の歩行では両方の変換行列が一致する。
  const byJoint = new Map(r.skirtDrivers.map(driver => [driver.u, driver]));
  for (const g of [r.geos.parts, r.geos.outfit]) {
    const { position, skinIndex, skinWeight } = g.attributes;
    const id = skinIndex.array, w = skinWeight.array;
    for (let j = 0; j < position.count; j++) {
      const y = position.getY(j);
      if (y <= 0.55) continue;
      const at = j * 4;
      if (w[at + 3]) continue;
      for (let c = at; c < at + 3; c++) {
        if (!w[c]) continue;
        const driver = byJoint.get(id[c]);
        if (!driver) continue;
        const share = Math.round(w[c] * skirtCurve((y - 0.55) / 0.13));
        if (share) {
          w[c] -= share;
          id[at + 3] = driver.idx;
          w[at + 3] = share;
        }
        break;
      }
    }
    skinIndex.needsUpdate = skinWeight.needsUpdate = true;
  }
  const legs = ['L', 'R'].map((side, j) => ({
    thigh: r.i['UpperLeg_' + side], knee: r.i['LowerLeg_' + side],
    dir: X(), center: X(), driver: r.skirtDrivers[j].bone
  }));
  const panels = Array.from({ length: 10 }, (_, j) => {
    const upper = r.i['Skirt_' + j + '_1'], hem = r.i['Skirt_' + j + '_2'];
    const normal = X().copy(r.rt[upper]).setY(0).normalize();
    const axis = X(-normal.z, 0, normal.x);
    const bend = axis.clone().applyQuaternion(Q().copy(r.rq[upper]).invert());
    return { upper, hem, normal, axis, bend };
  });
  return { legs, panels, edge: X(), turn: Q() };
}
function fitSkirt(r) {
  const { legs, panels, edge, turn } = r.skirtFit || (r.skirtFit = prepareSkirt(r));
  for (const leg of legs) {
    const v = leg.dir.copy(r.rt[leg.knee]).applyQuaternion(r.cq[leg.thigh]).normalize();
    const c = leg.center.copy(r.rt[leg.thigh]).addScaledVector(v, .163).setY(0);
    c.multiplyScalar(1 / Math.max(.085, c.length()));
    const angle = Math.acos(clamp(-v.y, -1, 1));
    // 0.93ラジアンまでの通常の歩幅では補助骨を回さず、元の脚の輪郭を保つ。
    const rise = skirtCurve((angle - .8) / .8);
    const high = skirtCurve((angle - 1.45) / 0.77);
    const d = 0.43 * rise * skirtCurve((angle - .93) / .095) + 0.62 * high;
    const lateral = Math.hypot(v.x, v.z);
    const inv = turn.copy(r.cq[leg.thigh]).invert();
    const axis = edge.set(v.z, 0, -v.x).applyQuaternion(inv).normalize();
    leg.driver.quaternion.setFromAxisAngle(axis, d);
    leg.open = angle * (1.07 + .156 * skirtCurve(angle - 1.05));
    leg.radius = Math.max(.25, lateral);
  }
  for (const { upper, hem, normal, axis, bend } of panels) {
    // 脚が交差しても、布に向かう両膝のうち大きな方へ逃がす。
    let lift = 0;
    for (const leg of legs) {
      const near = skirtCurve((normal.dot(leg.center) + .15) / .84);
      const across = skirtCurve((normal.dot(leg.dir) / leg.radius + .6) / 1.21);
      lift = Math.max(lift, near * across * leg.open);
    }
    const tuck = skirtCurve((lift - 2.57) / 0.28);
    const back = Math.max(0, -normal.z);
    const a = Math.min(2.84 + 0.06 * tuck, .305 + lift + 0.1 * back * (1 - skirtCurve(lift - 1.05)));
    const fold = skirtCurve((a - 1.45) / 1.13);
    // 元々の裾の揺れを拾う。大きく屈むときは接触の回避を優先する。
    edge.copy(r.rt[hem]).normalize().applyQuaternion(r.cq[hem]).applyQuaternion(r.cq[upper]);
    const swing = clamp((normal.dot(edge) + .32) * .124, .018, .146) * (1 - skirtCurve((a - 1) / .75));
    const curl = -.283 * skirtCurve((a - .2) / .75) * (1 - fold) - .52 * fold + swing;
    r.cq[upper].copy(r.rq[upper]).premultiply(turn.setFromAxisAngle(axis, a - .25));
    r.cq[hem].copy(r.rq[hem]).premultiply(turn.setFromAxisAngle(bend, curl));
    const base = r.bones[upper].position.copy(r.rt[upper]);
    base.addScaledVector(normal, .008 * skirtCurve((a - .35) / 1.4) - .026 * fold - 0.02 * tuck);
    base.y += .10 * fold + 0.025 * tuck;
    r.bones[hem].position.copy(r.rt[hem]).multiplyScalar(1 - .47 * fold - 0.16 * tuck);
  }
}

class Rig {
  constructor(scene) {
    const D = SB.heroData, bin = SB.b64(SB.heroBin).buffer; SB.heroBin = null;
    const f32 = ([o, n]) => new Float32Array(bin, o, n), i16 = ([o, n]) => new Int16Array(bin, o, n);
    this.root = new THREE.Group(); this.root.scale.setScalar(SCALE); scene.add(this.root);
    const B = this.bones = [], N = this.N = D.bones.length; this.i = {}; this.par = []; this.rt = []; this.rq = []; this.Rw = []; this.Rp = [];
    D.bones.forEach(([n, p, t, r], i) => { const b = new THREE.Bone(); b.name = n; b.position.fromArray(t); b.quaternion.fromArray(r); (p < 0 ? this.root : B[p]).add(b); B.push(b); this.i[n] = i; this.par.push(p); this.rt.push(X(...t)); this.rq.push(new THREE.Quaternion(...r)); const w = Q(), q = X(); if (p < 0) { w.copy(this.rq[i]); q.copy(this.rt[i]); } else { w.copy(this.Rw[p]).multiply(this.rq[i]); q.copy(this.rt[i]).applyQuaternion(this.Rw[p]).add(this.Rp[p]); } this.Rw.push(w); this.Rp.push(q); });
    const ib = f32(D.ib), inv = B.map((_, i) => new THREE.Matrix4().fromArray(ib, i * 16)); this.skeleton = skirtSkeleton(this, B, inv);
    const load = new THREE.TextureLoader(); this.texs = []; const tex = k => { let ok; this.texs.push(new Promise(r => ok = r)); const t = load.load(SB.heroTex[k], () => ok(t), undefined, () => ok(null)); t.colorSpace = THREE.SRGBColorSpace; t.flipY = false; t.anisotropy = 4; return t; };
    this.bladeGlow = new THREE.Color(0, 0, 0);
    const Mt = { parts: toon('#fff', { map: tex('parts'), ramp: 'hero', side: THREE.DoubleSide, rim: .8 }), outfit: toon('#fff', { map: tex('outfit'), ramp: 'hero', side: THREE.DoubleSide, rim: 1.2 }), face: toon('#fff', { map: tex('face'), ramp: 'face', side: THREE.DoubleSide, rim: .25 }), ribbon: toon('#fff', { map: tex('ribbon'), ramp: 'hero', side: THREE.DoubleSide, rim: 1.1 }), hair: toon('#fff', { map: tex('hair'), ramp: 'hero', side: THREE.DoubleSide, hair: 1, rim: .9 }), sword: toon('#fff', { map: tex('sword'), ramp: 'hero', side: THREE.DoubleSide, rim: 1.4, blade: this.bladeGlow }) };
    const Ol = { parts: outline('#2a1c26', .0040), outfit: outline('#140d12', .0042), hair: outline('#5d5878', .0036, 2.5), ribbon: outline('#0c0a0d', .0036), sword: outline('#1c1620', .0030) };
    this.meshes = []; this.geos = {}; this.face = [];
    for (const k in D.parts) {
      const P = D.parts[k], g = new THREE.BufferGeometry(), src = i16(P.p), pos = new Float32Array(P.c * 3), n8 = new Int8Array(bin, ...P.n), nor = new Float32Array(P.c * 3), u16 = new Uint16Array(bin, ...P.u), uv = new Float32Array(P.c * 2);
      for (let i = 0; i < pos.length; i++) { pos[i] = src[i] / 32767 * P.ps; nor[i] = n8[i] / 127; } for (let i = 0; i < uv.length; i++) uv[i] = u16[i] / 65535 * P.us + P.u0;
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bin, ...P.j), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(bin, ...P.w), 4, true)); g.setIndex(new THREE.BufferAttribute(P.c > 65535 ? new Uint32Array(bin, ...P.i) : new Uint16Array(bin, ...P.i), 1));
      if (k === 'parts') { // 耳の毛は細かいので、輪郭線を細く、髪と同じ薄紫にして奥へ下げる
        const e = new Float32Array(P.c), y0 = this.Rp[this.i.Head].y + .08; for (let i = 0; i < P.c; i++) e[i] = pos[i * 3 + 1] > y0 ? 1 : 0; g.setAttribute('oe', new THREE.BufferAttribute(e, 1)); }
      const mn = Object.keys(P.m); if (mn.length) { g.morphTargetsRelative = true; g.morphAttributes.position = mn.map(n => { const [ms, r] = P.m[n], s = i16(r), a = new Float32Array(s.length); for (let i = 0; i < a.length; i++) a[i] = s[i] / 32767 * ms; const b = new THREE.BufferAttribute(a, 3); b.name = n; return b; }); }
      const add = (m, sh) => { const s = new THREE.SkinnedMesh(g, m); s.bind(this.skeleton, new THREE.Matrix4()); s.frustumCulled = false; s.castShadow = sh; s.receiveShadow = sh && k !== 'face' && k !== 'hair'; this.root.add(s); return s; };
      const s = add(Mt[k], true); this.geos[k] = g; this.meshes.push(s); if (mn.length) { this.face.push(s); this.mi = s.morphTargetDictionary; } if (Ol[k]) add(Ol[k], false);
    }
    // 光の演出より手前に描き、アルファで「主人公の画素」と印をつける(合成側でにじみを薄くする)
    for (const k in Mt) { const m = Mt[k]; m.transparent = true; m.forceSinglePass = true; m.blending = THREE.NoBlending; m.opacity = k === 'sword' ? 1 : .4; } for (const k in Ol) { Ol[k].transparent = true; Ol[k].blending = THREE.NoBlending; } for (const o of this.root.children) if (o.isSkinnedMesh) o.renderOrder = 6.5;
    // モーション
    this.clips = {}; for (const k in D.clips) { const c = D.clips[k]; this.clips[k] = { n: c.n, dur: c.dur, hip: f32(c.hip), b: Object.entries(c.b).map(([i, r]) => [+i, i16(r)]) }; }
    this.body = this.clips.slash.b.map(x => x[0]); const mk = () => { const o = []; for (let i = 0; i < N; i++) o.push(this.rq[i].clone()); o.hip = this.rt[this.i.Hips].clone(); return o; };
    this.tq = mk(); this.cq = mk(); this.snap = mk(); this.tmp = mk(); this.bt = 1; this.bd = .12;
    this.wq = this.rq.map(q => q.clone()); this.wp = this.rt.map(t => t.clone());
    this.grip = {}; for (const [i, a] of this.clips.slash.b) if (/^(Thumb|Index|Middle|Ring|Little)\d_R$/.test(B[i].name)) this.grip[i] = new THREE.Quaternion(a[0] / 32767, a[1] / 32767, a[2] / 32767, a[3] / 32767).normalize();
    this.swordL = this.rq[this.i.Sword_R].clone(); this.swordP = this.rt[this.i.Sword_R].clone(); this.blade = D.blade[1][1];
    // 骨の休止方向と曲げ軸
    this.lim = {}; const frame = (a, b, bend) => { const d = this.Rp[this.i[b]].clone().sub(this.Rp[this.i[a]]), l = d.length(); d.normalize(); const n = X().crossVectors(d, bend).normalize(); this.lim[a] = { d, n, l, inv: this.basis(d, n, Q()).invert() }; };
    for (const s of ['L', 'R']) { frame('UpperArm_' + s, 'LowerArm_' + s, X(0, 0, 1)); frame('LowerArm_' + s, 'Hand_' + s, X(0, 0, 1)); frame('UpperLeg_' + s, 'LowerLeg_' + s, X(0, 0, -1)); frame('LowerLeg_' + s, 'Foot_' + s, X(0, 0, -1)); }
    this.springs();
  }
  basis(d, n, q) { _f.crossVectors(d, n); return q.setFromRotationMatrix(_m.makeBasis(n, d, _f.negate())); }
  clip(name, t, loop, out) { // 4点の3次補間。コマの間でも速度が途切れない
    const c = this.clips[name], M = c.n - 1; let f = t / c.dur * M; f = loop ? ((f % M) + M) % M : clamp(f, 0, M - .001); const a = Math.floor(f), k = f - a, b = a + 1, w = i => loop ? ((i % M) + M) % M : clamp(i, 0, M), i0 = w(a - 1), i1 = w(a), i2 = w(b), i3 = w(b + 1), k2 = k * k, k3 = k2 * k;
    const c0 = (-k + 2 * k2 - k3) / 2, c1 = (2 - 5 * k2 + 3 * k3) / 2, c2 = (k + 4 * k2 - 3 * k3) / 2, c3 = (k3 - k2) / 2, dot = (v, p, q) => v[p] * v[q] + v[p + 1] * v[q + 1] + v[p + 2] * v[q + 2] + v[p + 3] * v[q + 3];
    for (const [i, v] of c.b) { if (v.length === 4) { out[i].set(v[0], v[1], v[2], v[3]).normalize(); continue; } const p0 = i0 * 4, p1 = i1 * 4, p2 = i2 * 4, p3 = i3 * 4, s0 = dot(v, p0, p1) < 0 ? -c0 : c0, g2 = dot(v, p1, p2) < 0 ? -1 : 1, s3 = (dot(v, p2, p3) < 0 ? -1 : 1) * g2 * c3, s2 = c2 * g2; out[i].set(v[p0] * s0 + v[p1] * c1 + v[p2] * s2 + v[p3] * s3, v[p0 + 1] * s0 + v[p1 + 1] * c1 + v[p2 + 1] * s2 + v[p3 + 1] * s3, v[p0 + 2] * s0 + v[p1 + 2] * c1 + v[p2 + 2] * s2 + v[p3 + 2] * s3, v[p0 + 3] * s0 + v[p1 + 3] * c1 + v[p2 + 3] * s2 + v[p3 + 3] * s3).normalize(); }
    const h = c.hip, H = q => h[i0 * 3 + q] * c0 + h[i1 * 3 + q] * c1 + h[i2 * 3 + q] * c2 + h[i3 * 3 + q] * c3; out.hip.set(H(0), H(1), H(2)); for (const i in this.grip) out[i].copy(this.grip[i]); return out;
  }
  // ── 仕上げの層 (体の中心から見た座標で計算) ──
  chain(out, n) { const L = this._ch || (this._ch = {}); const c = L[n] || (L[n] = (() => { const a = []; let i = this.i[n]; while (i >= 0) { a.unshift(i); i = this.par[i]; } return a; })()); _q.set(0, 0, 0, 1); for (const i of c) _q.multiply(out[i]); return _q; }
  // 骨 n を体の座標系で D だけ回す
  turnBone(out, n, D) { const i = this.i[n], W = Q().copy(this.chain(out, n)), P = Q().copy(W).multiply(_q2.copy(out[i]).invert()); out[i].copy(P.invert()).multiply(_q2.copy(D).multiply(W)); }
  legFK(out, s) { const I = this.i, u = I['UpperLeg_' + s], l = I['LowerLeg_' + s], f = I['Foot_' + s], L = this['_leg' + s] || (this['_leg' + s] = { A: X(), K: X(), F: X(), h: Q(), u: Q(), l: Q(), f: Q(), s }); L.h.copy(out[I.Hips]); L.A.copy(this.rt[u]).applyQuaternion(L.h).add(out.hip); L.u.copy(L.h).multiply(out[u]); L.K.copy(this.rt[l]).applyQuaternion(L.u).add(L.A); L.l.copy(L.u).multiply(out[l]); L.F.copy(this.rt[f]).applyQuaternion(L.l).add(L.K); L.f.copy(L.l).multiply(out[f]); return L; }
  // 足首を T へ。膝の向きは今の姿勢を保つ
  legIK(out, L, T, fq, guideSide) {
    const I = this.i, s = L.s, a = L.A.distanceTo(L.K), b = L.K.distanceTo(L.F), v = X().subVectors(L.F, L.A), k = X().subVectors(L.K, L.A), t = X().subVectors(T, L.A), c0 = v.length(), c = clamp(t.length(), Math.abs(a - b) + .04, (a + b) * .9985); const ac = x => Math.acos(clamp(x, -1, 1)); const ax = X().crossVectors(v, k); if (ax.lengthSq() < 1e-8) ax.set(1, 0, 0).applyQuaternion(L.h).negate(); ax.normalize();
    const a0 = ac(v.dot(k) / (c0 * a)), a1 = ac((a * a + c * c - b * b) / (2 * a * c)), b0 = ac((a * a + b * b - c0 * c0) / (2 * a * b)), b1 = ac((a * a + b * b - c * c) / (2 * a * b)); const r2 = Q().setFromUnitVectors(v.normalize(), t.normalize()), r0 = Q().setFromAxisAngle(ax, a1 - a0), r1 = Q().setFromAxisAngle(ax, b1 - b0); const wu = r2.multiply(r0), wl = Q().copy(wu).multiply(r1).multiply(L.l); if(guideSide){
      const want=X(guideSide*.018,0,1),bend=k.clone().applyQuaternion(wu);
      want.addScaledVector(t,-want.dot(t));bend.addScaledVector(t,-bend.dot(t));
      if(want.lengthSq()>1e-7&&bend.lengthSq()>1e-7){
       want.normalize();bend.normalize();
       const a=Math.atan2(X().crossVectors(bend,want).dot(t),bend.dot(want));
       const q=Q().setFromAxisAngle(t,clamp(a,-.58,.58)*.90);
       wu.premultiply(q);wl.premultiply(q);
      }
    }
    wu.multiply(L.u);
    out[I['UpperLeg_' + s]].copy(L.h).invert().multiply(wu); out[I['LowerLeg_' + s]].copy(wu).invert().multiply(wl); out[I['Foot_' + s]].copy(wl).invert().multiply(fq || L.f);
  }
  // 元のモーションに、腰の落とし・踏み込み・ひねりを足して線を大きくする
  amplify(out, a) {
    const E = (x, y, z) => Q().setFromEuler(_eu.set(x * D2R, y * D2R, z * D2R, 'YXZ')), g = ['L', 'R'].map(s => { const L = this.legFK(out, s); return { s, p: L.F.clone(), q: L.f.clone() }; });
    out.hip.y += a.dy; out.hip.z += a.dz; out.hip.x += a.dx; this.turnBone(out, 'Hips', E(a.hp, a.hy, a.hr)); this.turnBone(out, 'Spine', E(a.cp * .45, a.cy * .45, a.cr * .45)); this.turnBone(out, 'Chest', E(a.cp * .55, a.cy * .55, a.cr * .55)); if (a.hd) this.turnBone(out, 'Head', E(a.cp * -.5 * a.hd, a.cy * -.7 * a.hd, 0));
    for (const f of g) { const sg = f.s === 'L' ? 1 : -1, fz = sg > 0 ? a.lz : a.rz, up = sg > 0 ? a.ly : a.ry; f.p.x += sg * a.sw; f.p.z += fz; f.p.y = Math.max(f.p.y + up, .118); this.legIK(out, this.legFK(out, f.s), f.p, f.q); }
  }
  // 歩き・走りの脚: 接地中の足が地面と同じ速さで後ろへ流れるように運ぶ。ph: 0=左足の接地
  gaitT(v) { const r = smooth(2.2, 5, v); return lerp(lerp(1.0, .64, clamp(v / 1.5)), .43, r); }
  gait(out, v, ph) {
    const r = smooth(2.2, 5, v), T1 = this.gaitT(v), d = lerp(.60, .27, r), len = v * d * T1 / SCALE, a = len * lerp(.52, .42, r), b = len - a, H = lerp(.056,.228,r), E = (x, y, z) => Q().setFromEuler(_eu.set(x * D2R, y * D2R, z * D2R, 'YXZ')), c2 = Math.cos(ph * TAU), s2 = Math.sin(ph * TAU);
    out.hip.y = lerp(.753, .702, r) + lerp(.013 * Math.cos(TAU * 2 * (ph - .30)), -.030 * Math.cos(TAU * 2 * (ph - .15)), r); out.hip.x = lerp(.012, .004, r) * s2; out[this.i.Hips].copy(E(lerp(1, 9, r), -lerp(6, 11, r) * c2, lerp(2.2, 3.5, r) * s2)).multiply(this.Rw[this.i.Hips]);
    for (const [s, off, sg] of [['L', 0, 1], ['R', .5, -1]]) {
      const p = (((ph + off) % 1) + 1) % 1, w = v * T1 * (1 - d) / SCALE * .55; let z, y, pt; const heel = lerp(.045, .085, r); if (p < d) { const u = p / d; z = a - len * u; y = heel * smooth(.55, 1, u); pt = lerp(-lerp(16, 8, r) * (1 - smooth(0, .25, u)), lerp(26, 42, r), smooth(.5, 1, u)); } else { const u = (p - d) / (1 - d), u2 = u * u, u3 = u2 * u; z = (2 * u3 - 3 * u2 + 1) * -b + (u3 - 2 * u2 + u) * -w + (3 * u2 - 2 * u3) * a + (u3 - u2) * -w * .6; y = heel * (1 - u) * (1 - u) + H * Math.pow(Math.sin(Math.PI * Math.pow(u, lerp(.8, .66, r))), 1.25); pt = lerp(lerp(26, 42, r), -lerp(16, 8, r), smooth(.12, .95, u)) + lerp(6, 26, r) * Math.sin(Math.PI * clamp(u * 1.6)); }
      {
        const pass=p<d?0:Math.pow(Math.sin(Math.PI*(p-d)/(1-d)),2);
        const x=lerp(.052,.047,r)+lerp(.004,.009,r)*pass;
        this.legIK(out,this.legFK(out,s),X(sg*x,.1325+y,z+.01),E(pt,sg*1.65,0).multiply(this.Rw[this.i['Foot_'+s]]),sg);
      }
    }
  }
  // 剣先を D へ向ける: 前腕の軸まわりにひねり、残りだけ手首を曲げる(裏返りを防ぐ)
  aim(out, D, k = 1) {
    const I = this.i, li = I.LowerArm_R, hi = I.Hand_R, wl = Q().copy(this.chain(out, 'LowerArm_R')), pu = Q().copy(wl).multiply(_q2.copy(out[li]).invert()), h0 = Q().copy(wl).multiply(out[hi]); const el = Q().copy(wl).multiply(Q().copy(this.Rw[li]).invert()), ax = X().copy(this.lim.LowerArm_R.d).applyQuaternion(el).normalize(), b0 = X(0, 1, 0).applyQuaternion(Q().copy(el).multiply(this.Rw[hi]).multiply(this.swordL));
    const u = X().copy(b0).addScaledVector(ax, -b0.dot(ax)).normalize(), v = X().crossVectors(ax, u), th = Math.atan2(D.dot(v), D.dot(u) + .18), tw = Q().setFromAxisAngle(ax, th); b0.applyQuaternion(tw); const wh = Q().setFromUnitVectors(b0, D).multiply(tw).multiply(el).multiply(this.Rw[hi]); if (k < 1) wh.copy(Q().copy(h0).slerp(wh, k)); wl.premultiply(tw.setFromAxisAngle(ax, Math.sin(th) * .9 * k)); out[li].copy(pu.invert()).multiply(wl); out[hi].copy(wl.invert()).multiply(wh);
  }
  // 視線を目標へ向ける (dir: 体の座標系)
  gaze(out, dir, k, lim = .95) { if (k < .01) return; const n = 'Head', W = Q().copy(this.chain(out, n)), D = W.multiply(Q().copy(this.Rw[this.i[n]]).invert()), f = X(0, 0, 1).applyQuaternion(D), an = Math.acos(clamp(f.dot(dir), -1, 1)); if (an < .001) return; const q = Q().setFromUnitVectors(f, dir), u = Math.min(1, lim / an) * k; this.turnBone(out, 'Neck', Q().slerp(q, u * .4)); this.turnBone(out, 'Head', Q().slerp(q, u * .6)); }
  // 姿勢パラメータ → 骨の回転
  pose(c, out) {
    const I = this.i, W = this._W || (this._W = this.rq.map(() => Q())), P = this._P || (this._P = this.rt.map(() => X())); const e = (x, y, z, q) => q.setFromEuler(_eu.set(x * D2R, y * D2R, z * D2R, 'YXZ'));
    const setD = (n, dq) => { const i = I[n], p = this.par[i]; W[i].copy(dq).multiply(this.Rw[i]); if (p < 0) out[i].copy(W[i]); else out[i].copy(_q3.copy(W[p]).invert()).multiply(W[i]); }; const fk = n => { const i = I[n], p = this.par[i]; return P[i].copy(this.rt[i]).applyQuaternion(W[p]).add(P[p]); };
    const qh = e(c.hp, c.hyw, c.hr, Q()), qc = e(c.hp + c.cp, c.hyw * .4 + c.cy, c.hr + c.cr, Q()), qs = Q().slerpQuaternions(qh, qc, .5);
    out.hip.set(c.hx || 0, c.hy + .010, .0245 + c.hz); P[I.Hips].copy(out.hip); setD('Hips', qh); fk('Spine'); setD('Spine', qs); fk('Chest'); setD('Chest', qc); fk('Neck');
    const qhd = e(c.hp * .4 + c.hdp, c.hyw * .4 + c.cy + c.hdy, c.cr * .3, Q()); setD('Neck', Q().slerpQuaternions(qc, qhd, .4)); fk('Head'); setD('Head', qhd);
    // 剣の向きと手
    const G = X(), Dd = X(); this.gripXf(c, G, Dd, qc, P[I.Chest]);
    const lh = G.clone().addScaledVector(Dd, c.to), fr = X(c.lx, c.ly + (c.hy - .78), c.lz); lh.lerp(fr, 1 - c.two);
    const arm = (s, tgt) => { let pole;
      const sg = s === 'L' ? 1 : -1; fk('Shoulder_' + s); const lift = clamp((tgt.y - P[I.Chest].y - .05) * .9, 0, .5); _q2.setFromAxisAngle(_a.set(0, 0, 1), sg * lift); setD('Shoulder_' + s, Q().copy(qc).multiply(_q2));
      const A = fk('UpperArm_' + s), L1 = this.lim['UpperArm_' + s], L2 = this.lim['LowerArm_' + s], E = X(), dn = X().subVectors(tgt, A).normalize(); pole = X(sg * .35, -.9, -.28).applyQuaternion(_q2.setFromUnitVectors(_a.set(sg * .505, -.303, .808), dn)); this.ik(A, tgt, L1.l, L2.l, pole, E);
      const d1 = X().copy(E).sub(A).normalize(), d2 = X().copy(tgt).sub(E).normalize(); const n = X().crossVectors(pole, dn); n.addScaledVector(d1, -n.dot(d1)).normalize();
      setD('UpperArm_' + s, this.basis(d1, n, Q()).multiply(L1.inv)); fk('LowerArm_' + s); const q2 = this.basis(d2, n, Q()).multiply(L2.inv); setD('LowerArm_' + s, q2); fk('Hand_' + s); return q2;
    };
    const ql = arm('L', lh), qr = arm('R', G); setD('Hand_L', ql);
    this.aim(out, Dd, 1, W, P);
    for (const [s, x, y, z, sg] of [['L', c.flx, c.fly, c.flz, 1], ['R', c.frx, c.fry, c.frz, -1]]) {
      const A = fk('UpperLeg_' + s), an = X(x * .78, .132 + y * .85, z * .82), L1 = this.lim['UpperLeg_' + s], L2 = this.lim['LowerLeg_' + s], K = X(); this.ik(A, an, L1.l, L2.l, X(sg * .14, .1, 1), K); const d1 = X().copy(K).sub(A).normalize(), d2 = X().copy(an).sub(K).normalize(), n = X().crossVectors(d1, d2); if (n.lengthSq() < 1e-4) n.crossVectors(d1, _a.set(0, 0, -1)); n.normalize();
      setD('UpperLeg_' + s, this.basis(d1, n, Q()).multiply(L1.inv)); fk('LowerLeg_' + s); setD('LowerLeg_' + s, this.basis(d2, n, Q()).multiply(L2.inv)); fk('Foot_' + s); const ft = clamp(y * 1.9 + (z < -.12 ? (-z - .12) * 1.5 : 0) - (z > .24 && y < .05 ? .12 : 0), -.25, .85); setD('Foot_' + s, _q2.setFromEuler(_eu.set(ft, sg * .16, 0, 'YXZ')));
    }
    for (const i in this.grip) out[i].copy(this.grip[i]); return out;
  }
  ik(A, Tg, l1, l2, pole, out) { _d.copy(Tg).sub(A); let d = _d.length(); const mx = (l1 + l2) * .997, mn = Math.abs(l1 - l2) + .05; if (d > mx || d < mn) { const k = clamp(d, mn, mx); Tg.copy(A).addScaledVector(_d, k / (d || 1)); d = k; } _d.normalize(); const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)); _e.copy(pole).addScaledVector(_d, -pole.dot(_d)).normalize(); out.copy(A).addScaledVector(_d, a).addScaledVector(_e, h); }
  gripXf(c, G, D, qc, cp) { const wy = c.wy * D2R, wp = c.wp * D2R, hy = wy * .55, hp = wp * .6; D.set(Math.sin(wy) * Math.cos(wp), Math.sin(wp), Math.cos(wy) * Math.cos(wp)); _q.setFromEuler(_eu.set((c.hp + c.cp) * D2R, 0, 0)); _a.set(0, .165, -.02).applyQuaternion(_q).add(cp); G.set(Math.sin(hy) * Math.cos(hp), Math.sin(hp), Math.cos(hy) * Math.cos(hp)).multiplyScalar(c.rc).add(_a); G.x += c.gx; G.y += c.gy; G.z += c.gz; if (c.ab > 0) G.lerp(_b.set(c.ax, c.ay + (c.hy - .78), c.az), c.ab); }
  // 揺れ骨
  springs() {
    const S = this.sp = [], ch = {}; this.par.forEach((p, i) => (ch[p] ||= []).push(i));
    const def = n => /^Hair_Back/.test(n) ? { k: 92, d: 7.5, g: 8, c: 1, lv: 1, f: .62, up: .02 } : /^Hair_Tail/.test(n) ? { k: 150, d: 9, g: 6, f: .72, up: .10 } : /^Hair_/.test(n) ? { k: 330, d: 13, g: 1, f: .95, max: .35 } : /^Ear_/.test(n) ? { k: 700, d: 16, g: 0, f: .9 } : /^Skirt_/.test(n) ? { k: 230, d: 12, g: 5, c: 2, max: .45, f: .93 } : /^SleeveTassel|^HipTassel|^SwordTassel/.test(n) ? { k: 10, d: 3.2, g: 17, f: .6 } : /^Sleeve/.test(n) ? { k: 26, d: 5, g: 15, c: 3, max: 1.2, f: .72 } : null;
    this.bones.forEach((b, i) => { const o = def(b.name); if (!o) return; const kid = (ch[i] || [])[0]; const ax = kid !== undefined ? this.rt[kid].clone() : X(0, /Ear/.test(b.name) ? .10 : /Tassel/.test(b.name) ? .09 : .06, 0); if (kid === undefined && /Tassel/.test(b.name)) { /* 房は真下へ */ ax.set(0, -1, 0).applyQuaternion(this.Rw[i].clone().invert()).multiplyScalar(.1); } const lv = +(b.name.match(/_(\d)$/) || [0, 1])[1]; S.push({ i, ax: ax.clone().normalize(), l: ax.length() * SCALE, k: o.k * (o.lv ? [1, 1, .72, .5, .36, .3][lv] : 1), d: o.d, g: o.g, c: o.c || 0, max: o.max || 0, f: o.f || .6, up: o.up, cur: X(), vel: X(), init: false }); });
    // 前髪と横髪は、顔の外へ向く向きを覚えておき、顔の内側へは揺らさない
    for (const s of S) if (/^Hair_(Bang|Side)/.test(this.bones[s.i].name)) { const o = s.ax.clone().multiplyScalar(s.l / SCALE).applyQuaternion(this.Rw[s.i]).add(this.Rp[s.i]).sub(this.Rp[this.i.Head]); o.y = 0; s.out = o.normalize().applyQuaternion(this.Rw[this.par[s.i]].clone().invert()); }
    this.spset = new Map(S.map(s => [s.i, s])); const c = (a, b, r0, r1) => ({ a, b, r0: r0 * SCALE, r1: r1 * SCALE, A: X(), B: X() });
    this.col = { 1: [c('Chest', 'Neck', .078, .06), c('Hips', 'Chest', .085, .078), c('UpperArm_L', 'LowerArm_L', .034, .034), c('UpperArm_R', 'LowerArm_R', .034, .034)], 2: [c('UpperLeg_L', 'LowerLeg_L', .066, .05), c('UpperLeg_R', 'LowerLeg_R', .066, .05)], 3: [c('UpperLeg_L', 'LowerLeg_L', .06, .045), c('UpperLeg_R', 'LowerLeg_R', .06, .045), c('Hips', 'Chest', .09, .08)] };
  }
  snapshot(d = .12) { this.pend = true; this.bt = 0; this.bd = Math.max(.09, d * 1.75); }
  // 直前の姿勢との差とその速さを受け取り、5次式で0へ収める
  carry() {
    const O = this.off || (this.off = {}), T1 = this.bd, dt = Math.max(this.ldt || .016, 1e-4); const poly = (x0, v0) => { v0 = clamp(v0, -40, 0); let t1 = T1; if (v0 < 0) t1 = Math.min(t1, -5 * x0 / v0); if (t1 < 1e-3 || x0 < 1e-5) return null; const t2 = t1 * t1, a0 = Math.max(0, (-8 * v0 * t1 - 20 * x0) / t2); return { t1, x0, v0, a0, A: -(a0 * t2 + 6 * v0 * t1 + 12 * x0) / (2 * t2 * t2 * t1), B: (3 * a0 * t2 + 16 * v0 * t1 + 30 * x0) / (2 * t2 * t2), C: -(3 * a0 * t2 + 12 * v0 * t1 + 20 * x0) / (2 * t2 * t1) }; };
    for (const i of this.body) { const q = Q().copy(this.bq[i]).multiply(_q.copy(this.tq[i]).invert()); if (q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); const an = 2 * Math.acos(clamp(q.w, -1, 1)), ax = X(q.x, q.y, q.z); if (an < 1e-4) { O[i] = null; continue; } ax.normalize(); _q2.copy(this.bp[i]).multiply(_q.copy(this.tq[i]).invert()); const ap = 2 * Math.atan2(_q2.x * ax.x + _q2.y * ax.y + _q2.z * ax.z, _q2.w); O[i] = { ax, p: poly(an, angDiff(ap, an) / dt) }; }
    const d = X().subVectors(this.bq.hip, this.tq.hip), l = d.length(); O.hip = null; if (l > 1e-4) { d.multiplyScalar(1 / l); O.hip = { ax: d, p: poly(l, (l - _a.subVectors(this.bp.hip, this.tq.hip).dot(d)) / dt) }; }
  }
  // tq(目標)へ混ぜ、世界座標を求め、揺れものを解く
  solve(dt, pos, q, wind, foot) {
    if (!this.bq) { const mk = () => { const o = this.cq.map(x => x.clone()); o.hip = this.cq.hip.clone(); return o; }; this.bq = mk(); this.bp = mk(); } if (this.pend) { this.pend = false; this.carry(); } this.bt += dt; const bt = this.bt, ev = o => { const p = o && o.p; if (!p || bt >= p.t1) return 0; const t = bt; return ((((p.A * t + p.B) * t + p.C) * t + p.a0 / 2) * t + p.v0) * t + p.x0; }, O = this.off || {};
    for (const i of this.body) { this.bp[i].copy(this.bq[i]); const x = ev(O[i]); if (x) this.bq[i].setFromAxisAngle(O[i].ax, x).multiply(this.tq[i]); else this.bq[i].copy(this.tq[i]); this.cq[i].copy(this.bq[i]); } this.bp.hip.copy(this.bq.hip); { const x = ev(O.hip); this.bq.hip.copy(this.tq.hip); if (x) this.bq.hip.addScaledVector(O.hip.ax, x); this.cq.hip.copy(this.bq.hip); } this.ldt = dt; if (foot) this.plant(dt, pos, q, foot);
    const N = this.N, wq = this.wq, wp = this.wp, st = Math.max(1, Math.min(3, Math.ceil(dt / .017))), h = dt / st;
    const fkOne = i => { const p = this.par[i]; if (p < 0) { wp[i].copy(this.cq.hip).multiplyScalar(SCALE).applyQuaternion(q).add(pos); wq[i].copy(q).multiply(this.cq[i]); } else { wp[i].copy(this.rt[i]).multiplyScalar(SCALE).applyQuaternion(wq[p]).add(wp[p]); wq[i].copy(wq[p]).multiply(this.cq[i]); } };
    for (let i = 0; i < N; i++) if (!this.spset.has(i)) fkOne(i);
    for (const g in this.col) for (const c of this.col[g]) { c.A.copy(wp[this.i[c.a]]); c.B.copy(wp[this.i[c.b]]); }
    // 揺れの抵抗は体の速度を基準に取り、走っても前髪やスカートが流されすぎないようにする
    const rv = this.rv || (this.rv = X()), lp = this.lp || (this.lp = pos.clone()); _a.copy(pos).sub(lp); lp.copy(pos); if (_a.lengthSq() > 1) { for (const s of this.sp) s.init = false; rv.set(0, 0, 0); } else rv.copy(_a).multiplyScalar(1 / Math.max(dt, .001));
    for (let z = 0; z < st; z++) for (const s of this.sp) {
      const i = s.i, p = this.par[i]; wp[i].copy(this.rt[i]).multiplyScalar(SCALE).applyQuaternion(wq[p]).add(wp[p]); _q.copy(wq[p]).multiply(this.rq[i]); const rd = _a.copy(s.ax).applyQuaternion(_q), H = wp[i];
      if (!s.init || s.cur.distanceToSquared(H) > 4) { s.init = true; s.cur.copy(H).addScaledVector(rd, s.l); s.vel.set(0, 0, 0); }
      _b.copy(H).addScaledVector(rd, s.l).sub(s.cur); s.vel.addScaledVector(_b, s.k * h); s.vel.y -= s.g * h; const wk = s.k < 200 ? 1 : .3; s.vel.x += wind.x * wk * h; s.vel.y += wind.y * wk * h; s.vel.z += wind.z * wk * h; _b.copy(rv).multiplyScalar(s.f); s.vel.sub(_b).multiplyScalar(Math.exp(-s.d * h)).add(_b);
      const nx = _c.copy(s.cur).addScaledVector(s.vel, h); _d.copy(nx).sub(H).setLength(s.l); nx.copy(H).add(_d);
      if (s.c) for (const c of this.col[s.c]) { _e.copy(c.B).sub(c.A); const t = clamp(_f.copy(nx).sub(c.A).dot(_e) / _e.lengthSq()); _e.multiplyScalar(t).add(c.A); _f.copy(nx).sub(_e); const r = lerp(c.r0, c.r1, t), d = _f.length(); if (d < r) { nx.addScaledVector(_f, (r - d) / (d || 1e-3)); _d.copy(nx).sub(H).setLength(s.l); nx.copy(H).add(_d); } }
      _d.copy(nx).sub(H).multiplyScalar(1 / s.l); if (s.max) { const an = Math.acos(clamp(rd.dot(_d), -1, 1)); if (an > s.max) { _d.lerpVectors(rd, _d, s.max / an).normalize(); nx.copy(H).addScaledVector(_d, s.l); } }
      if (s.out) { _e.copy(s.out).applyQuaternion(wq[p]); const n = _f.copy(_d).sub(rd).dot(_e); if (n < 0) { _d.addScaledVector(_e, -n).normalize(); nx.copy(H).addScaledVector(_d, s.l); } }
      if (s.up !== undefined && _d.y > s.up) { const r = Math.sqrt((1 - s.up * s.up) / Math.max(1e-4, _d.x * _d.x + _d.z * _d.z)); _d.set(_d.x * r, s.up, _d.z * r); nx.copy(H).addScaledVector(_d, s.l); } if (nx.y < .03) nx.y = .03; s.vel.lerpVectors(s.vel, _e.copy(nx).sub(s.cur).multiplyScalar(1 / Math.max(h, .001)), .9); if (s.vel.lengthSq() > 900) s.vel.setLength(30); s.cur.copy(nx);
      wq[i].setFromUnitVectors(rd, _d).multiply(_q); if (z === st - 1) this.cq[i].copy(_q2.copy(wq[p]).invert()).multiply(wq[i]);
    }
    fitSkirt(this);
    for (let i = 0; i < N; i++) this.bones[i].quaternion.copy(this.cq[i]); this.bones[this.i.Hips].position.copy(this.cq.hip);
    this.root.position.copy(pos); this.root.quaternion.copy(q);
  }
  // 足を地面に留める。離れすぎたら一歩だけ踏み替える
  plant(dt, pos, q, o) {
    const S = this.ft || (this.ft = ['L', 'R'].map(s => ({ s, w: 0, on: false, p: X(), y: 0, a: X(), ay: 0, t: -1 }))), iq = Q().copy(q).invert(), G = .150, yawOf = w => { const f = X(0, 0, 1).applyQuaternion(Q().copy(w).multiply(_q.copy(this.Rw[this.i.Foot_L]).invert())); return Math.atan2(f.x, f.z); };
    S.forEach((f, n) => {
      const L = this.legFK(this.cq, f.s), P = X().copy(L.F).multiplyScalar(SCALE).applyQuaternion(q).add(pos), wf = Q().copy(q).multiply(L.f), low = P.y < .30, yw = yawOf(wf); let lift = 0, hold = o.lock && (low || f.t >= 0);
      if (hold) { if (!f.on) { f.on = true; f.w = 1; f.p.copy(P); f.y = yw; f.t = -1; } const er = Math.hypot(P.x - f.p.x, P.z - f.p.z), ey = Math.abs(angDiff(f.y, yw)), ot = S[1 - n]; if (er > 1.1) { f.p.copy(P); f.y = yw; f.t = -1; } else if (f.t < 0 && (er > o.r || ey > .5) && !(ot.t >= 0 && ot.t < .55)) { f.t = 0; f.a.copy(f.p); f.ay = f.y; if (o.step) o.step(f.p); } if (f.t >= 0) { f.t += dt / (o.d || .17); const k = smooth(0, 1, f.t); f.p.lerpVectors(f.a, P, k); f.y = f.ay + angDiff(f.ay, yw) * k; lift = Math.sin(clamp(f.t) * Math.PI) * (.05 + Math.min(.06, f.a.distanceTo(P) * .15)); if (f.t >= 1) { f.t = -1; f.p.copy(P); f.y = yw; } } }
      else if (f.on) { f.w -= dt / .09; if (f.w <= 0) { f.on = false; f.w = 0; } }
      const w = f.on ? smooth(0, 1, f.w) : 0, T = X().copy(P); if (w > 0) { T.x = lerp(P.x, f.p.x, w); T.z = lerp(P.z, f.p.z, w); } if (o.ground) { T.y = Math.max(T.y, G); } T.y += lift; if (T.distanceToSquared(P) < 1e-7 && w <= 0) return;
      const fq = _q3.copy(wf); if (w > 0) { _q2.setFromAxisAngle(UP, angDiff(yw, f.y) * w); fq.premultiply(_q2); } T.sub(pos).applyQuaternion(iq).multiplyScalar(1 / SCALE); this.legIK(this.cq, L, T, Q().copy(iq).multiply(fq));
    });
  }
  morph(n, v) { for (const f of this.face) f.morphTargetInfluences[this.mi[n]] = v; }
}

// ── 姿勢 (角度は度) ──
const CUTT = SB.CUTT = 1.08;
const BASE = { hy: .78, hz: 0, hp: 0, hyw: 0, hr: 0, cp: 0, cy: 0, cr: 0, hdp: 0, hdy: 0, wy: -150, wp: -34, rc: .24, gx: -.04, gy: -.14, gz: 0, two: 0, to: -.09, ab: 0, ax: -.24, ay: .80, az: .06, lx: .25, ly: .78, lz: .04, flx: .11, fly: 0, flz: .04, frx: -.11, fry: 0, frz: -.04, spin: 0, lift: 0, lean: 0, roll: 0 };
const POSE = {
  guard: { ...BASE, hy: .685, wy: -140, wp: -24, rc: .25, gx: -.06, gy: -.13, cy: -32, hyw: -20, cp: 12, hp: 5, cr: 3, hdy: 28, hdp: -4, flz: .30, frz: -.32, flx: .13, frx: -.18, lx: .25, ly: .94, lz: .20 },
  charge: { ...BASE, hy: .57, wy: 168, wp: -8, two: 1, rc: .17, gx: .02, gy: -.17, gz: .04, cy: 46, hyw: 24, cp: 20, hp: 8, hdy: -42, hdp: -6, flz: -.44, frz: .42, flx: .15, frx: -.14 },
};
Ease.io2 = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
// clip: [ゲーム内時刻, 元モーションの時刻] の対応表
const ATK = {
  l1: { dur: .52, dmg: 20, stg: 2.6, hit: [[.11, .23]], next: .27, can: .22, lunge: [.05, .2, 2.4], sw: .10, r: 2.0, f: 1.6, clip: [[0, .84], [.10, .915], [.205, 1.075], [.52, 1.20]], bl: .07,
    amp: [{ t: 0 }, { t: .085, dy: -.05, cy: -14, hy: -10, cp: 5, lz: -.06, rz: -.04 }, { t: .195, dy: -.135, dz: .05, cy: 14, hy: 12, cp: 13, cr: -7, lz: -.34, rz: .22, sw: .03 }, { t: .32, dy: -.125, cy: 24, hy: 14, cp: 14 }, { t: .52, dy: -.06, dz: .02, cy: 8, hy: 4, cp: 6, cr: 0, lz: -.20, rz: .08 }] },
  l2: { dur: .52, dmg: 22, stg: 2.8, hit: [[.09, .21]], next: .26, can: .21, lunge: [.03, .18, 1.9], sw: .07, r: 2.0, f: 1.6, bl: .05, keys: [
    { t: .075, wy: 156, wp: -20, cy: 58, hyw: 28, hy: .655, cp: 15, hp: 4, rc: .25, gy: -.07, two: 0, ab: 0, lx: .30, ly: .98, lz: .16, flz: -.12, frz: .22, flx: .12, frx: -.13, hdy: -40 }, { t: .20, wy: -100, wp: 20, cy: -52, hyw: -30, hy: .60, cp: 13, cr: 7, hdy: 34, frz: -.42, flz: .48, frx: -.16, rc: .37, gy: -.02, lx: .44, ly: 1.06, lz: -.08 }, { t: .30, wy: -138, wp: 34, cy: -64, hyw: -34, hy: .595, cp: 10, hdy: 40, rc: .34 }, { t: .52, wy: -150, wp: 6, cy: -42, hyw: -24, hy: .655, flz: .34, frz: -.34, rc: .28, cr: 3, lz: .06 }] },
  l3: { dur: .72, dmg: 16, stg: 2.2, hit: [[.13, .24], [.27, .40]], next: .46, can: .38, lunge: [.05, .38, 2.8], sw: .12, r: 2.2, f: 1.1, clip: [[0, 1.42], [.10, 1.49], [.40, 1.86], [.72, 2.02]], bl: .09,
    amp: [{ t: 0 }, { t: .10, dy: -.10, cp: 12, cy: -16, hy: -10, lz: -.12, rz: .12 }, { t: .21, dy: .02, cp: 4, cy: 0, hy: 0, cr: 14, hr: 8, hd: 0, lz: 0, rz: -.10, ry: .20, ly: 0 }, { t: .30, dy: .02, cr: 10, hr: 6, ry: .16, rz: -.16 }, { t: .42, dy: -.15, cp: 16, cr: -4, hr: 0, cy: 10, hy: 6, lz: .26, rz: -.32, ry: 0, sw: .03, hd: 1 }, { t: .54, dy: -.14, cp: 15, cy: 16 }, { t: .72, dy: -.06, cp: 6, cr: 0, cy: 4, hy: 2, lz: .12, rz: -.18 }] },
  l4: { dur: .95, dmg: 58, stg: 8, hit: [[.27, .38]], next: .66, can: .54, lunge: [.08, .32, 3.0], sw: .24, big: 1, r: 2.5, f: 1.8, clip: [[0, 2.12], [.20, 2.33], [.26, 2.37], [.36, 2.53], [.60, 2.66], [.95, 3.3]], lift: [.04, .33, 1.15], bl: .10,
    amp: [{ t: 0 }, { t: .05, dy: -.12, cp: 14, lz: .05, rz: -.10 }, { t: .15, dy: .03, cp: -10, cr: 6, ly: .20, lz: -.02, ry: .10, rz: -.26 }, { t: .25, dy: .02, cp: -18, ly: .24, ry: .20, rz: -.30 }, { t: .345, dy: -.19, dz: .04, cp: 18, cr: -4, ly: 0, ry: 0, lz: .14, rz: -.40, sw: .04 }, { t: .50, dy: -.18, cp: 17 }, { t: .95, dy: -.05, dz: 0, cp: 5, cr: 0, lz: 0, rz: -.14, sw: .02 }] },
  h1: { dur: .78, dmg: 66, stg: 11, hit: [[.05, .22]], next: .5, can: .42, lunge: [.0, .2, 6], sw: .02, big: 1, r: 2.6, f: 1.4, bl: .03, keys: [
    { t: .045, wy: 178, cy: 58, hyw: 32, two: 0, hy: .55 }, { t: .165, wy: -108, wp: 6, cy: -56, hyw: -36, hy: .555, cp: 18, cr: 8, rc: .37, gx: -.02, gy: -.03, gz: 0, hdy: 42, hdp: -10, flz: -.52, frz: .52, lx: .40, ly: .98, lz: -.22 }, { t: .27, wy: -146, wp: 18, cy: -68, hyw: -40, hy: .545, rc: .35 }, { t: .50, wy: -150, wp: 14, cy: -60, hyw: -34, hy: .57 }, { t: .78, wy: -146, wp: -14, cy: -36, hyw: -20, hy: .67, rc: .27, cr: 3, frz: .16, flz: -.20, lx: .28, lz: .06 }] },
  h2: { dur: 1.25, dmg: 96, stg: 14, hit: [[.05, .24]], next: .95, can: .8, lunge: [.0, .22, 9], sw: .02, big: 2, r: 3.0, f: 1.4, bl: .03, keys: [
    { t: .045, wy: 180, cy: 60, hyw: 34, two: 0, hy: .53, cp: 24 }, { t: .175, wy: -106, wp: 10, cy: -58, hyw: -38, hy: .515, cp: 20, cr: 9, rc: .38, gx: -.02, gy: -.02, gz: 0, hdy: 42, hdp: -12, flz: -.56, frz: .56, lx: .42, ly: .98, lz: -.24 }, { t: .32, wy: -148, wp: 26, cy: -70, hyw: -42, hy: .51, rc: .35 }, { t: .70, wy: -150, wp: 28, cy: -66, hyw: -38, hy: .53 }, { t: .86, wy: -44, wp: -44, cy: -20, hyw: -18, hy: .60, rc: .36, hdy: 10 }, { t: .98, wy: -60, wp: -52, cy: -24, hy: .62 }, { t: 1.25, wy: -146, wp: -20, cy: -32, hyw: -20, hy: .68, rc: .26, cr: 3, frz: .20, flz: -.22, lx: .27, lz: .10 }] },
};
const KEYS = {
  ring: [{ t: .045, ab: 1, ax: -.17, ay: 1.10, az: .29, wy: 82, wp: 20, two: 1, to: .30, hy: .655, cp: -2, cy: -10, hyw: -12, hp: 0, cr: 0, hdy: 8, hdp: 4, flz: .30, frz: -.34, frx: -.16 }, { t: .12, ay: 1.12, az: .33, wp: 16, hy: .645 }, { t: .26, ay: 1.10, az: .30 }, { t: .5, ay: 1.0, wp: 4, hy: .69 }],
  ringOk: [{ t: .075, ab: 1, ax: -.26, ay: 1.24, az: .06, wy: 60, wp: 60, two: 0, hy: .665, cp: -18, cy: -34, hyw: -18, cr: 6, hdy: 26, lx: .44, ly: 1.02, lz: -.04, flz: .36, frz: -.40, frx: -.18 }, { t: .20, ay: 1.27, wy: 34, wp: 72, hy: .655, cy: -38 }, { t: .36, ay: 1.2, wy: 20, wp: 66, hy: .67, cp: -8 }],
  dodge: [{ t: .06, hy: .53, lean: 30, wy: -172, wp: 2, two: 0, ab: 0, cp: 18, hp: 10, cy: 0, hyw: 0, cr: 0, hdy: 0, hdp: -22, flz: .48, frz: -.52, fry: .10, lx: .42, ly: .92, lz: -.20 }, { t: .19, hy: .52, spin: 190, lean: 26 }, { t: .31, spin: 360, lean: 14, hy: .555, flz: -.32, frz: .42, fly: .06, fry: 0 }, { t: .44, spin: 360, lean: -5, hy: .62, cp: 12, hp: 4, flz: .34, frz: -.34, fly: 0, hdp: -6 }],
  heal: [{ t: .16, ab: 0, two: 0, wy: -140, wp: -38, cy: 8, lx: .05, ly: 1.12, lz: .22, cp: 2, hdp: 14, hdy: 0, hyw: 0, hy: .755, flz: .06, frz: -.08, e: 'out2' }, { t: .5, ly: 1.24, lz: .20, hdp: -8, cp: -8, e: 'io' }, { t: .85, ly: 1.05, hdp: 0, cp: 0, e: 'io' }],
  hurt: [{ t: .055, ab: 0, cp: -30, hp: -16, hdp: -22, hy: .65, cy: 28, hyw: 14, cr: -10, wy: -120, wp: -30, two: 0, lx: .46, ly: 1.12, lz: .14, flz: .38, frz: -.14, lean: -10 }, { t: .22, cp: 28, hp: 14, hdp: 22, hy: .575, cy: -6, hyw: -4, cr: 6, lean: 6, lx: .20, ly: .86, lz: .26, frz: -.36 }, { t: .44, cp: 14, hp: 4, hdp: 2, hy: .665, cr: 2, lean: 0, flz: .32, frz: -.32 }],
  down: [{ t: .12, ab: 0, lift: .9, lean: -50, cp: -14, wy: -120, wp: 10, two: 0, lx: .42, ly: 1.1, lz: .2, flz: .22, frz: .08, fly: .2, fry: .1, e: 'out2' }, { t: .42, lift: .13, lean: -86, cp: 0, hy: .775, fly: .03, fry: 0, flz: .08, frz: .03, e: 'in2' }, { t: .52, lift: .24, lean: -84, e: 'out2' }, { t: .62, lift: .12, lean: -87, e: 'in2' }, { t: .84, lift: .12, e: 'lin' }, { t: 1.18, lift: 0, lean: 0, hy: .52, cp: 30, hdp: 10, flz: .3, frz: -.3, fly: 0, fry: 0, wy: -130, wp: -20, lx: .2, ly: .7, lz: .3, e: 'io' }, { t: 1.4, hy: .71, cp: 8, hdp: 0, e: 'io' }],
  dead: [{ t: .4, ab: 0, hy: .50, cp: 24, hdp: 24, two: 0, wy: -120, wp: -30, frz: -.36, flz: .24, lx: .16, ly: .74, lz: .26, cy: 0, hyw: 0, e: 'io' }, { t: 1.1, hy: .42, cp: 32, hdp: 34, wy: -90, wp: -44, e: 'io' }, { t: 2.2, hy: .38, cp: 38, hdp: 42, e: 'io' }],
  ult: [{ t: .14, hy: .70, cp: 5, cy: 14, hyw: 12, hdy: -22, hdp: -5, cr: 0, two: 1, to: .30, ab: 1, ax: -.16, ay: .955, az: .29, wy: 78, wp: 15, flz: .26, frz: -.30, frx: -.15, e: 'out' }, { t: CUTT, ay: .985, wp: 12, hy: .69, hdp: -7, hdy: -26, e: 'io' }],
  leap: [{ t: .14, hy: .46, cp: 34, hdp: -24, wy: -40, wp: -48, two: 1, rc: .24, gx: -.02, gy: -.18, gz: 0, cy: -14, hyw: -8, hdy: 0, hr: 0, cr: 0, ab: 0, spin: 0, lean: 0, roll: 0, lift: 0, flx: .13, frx: -.15, fly: 0, fry: 0, flz: .26, frz: -.28, e: 'out2' }, { t: .22, hy: .45 }, { t: .60, lift: 9, hy: .78, cp: -8, cy: 0, hyw: 0, hdp: -10, wy: 0, wp: 84, gy: .08, rc: .28, fly: .06, fry: .30, flz: -.04, frz: .04, e: 'out' }, { t: 1.0, lift: 10.2, wp: 96, e: 'io' }, { t: 1.72, lift: 10.4, wp: 124, cp: -24, hdp: 6, gy: .12, fry: .42, flz: -.18, frz: .10, e: 'io' }, { t: 1.90, wp: 40, cp: 4, lift: 9.8, e: 'in2' }, { t: 1.99, wp: -34, cp: 38, lift: 8.4, hy: .60, rc: .40, gy: -.10, hdp: -14, e: 'lin' }, { t: 2.3, lift: 4, wp: -42, e: 'in2' }],
  pierce: [{ t: .09, hy: .47, cp: 34, hdp: -22, wy: -20, wp: 24, two: 1, rc: .26, gx: -.02, gy: -.08, gz: 0, cy: -8, hyw: -4, hdy: 0, hr: 0, cr: 0, ab: 0, spin: 0, lean: 0, roll: 0, lift: 0, flx: .13, frx: -.15, fly: 0, fry: 0, flz: .24, frz: -.28, e: 'out2' }, { t: .28, ab: 1, ax: -.03, ay: 1.38, az: .20, wy: 4, wp: -80, lift: 4.7, hy: .77, cp: -18, hdp: 12, fly: .22, fry: .40, flz: -.08, frz: -.22, e: 'out' }, { t: .33, lift: 4.8 }, { t: .44, ay: .78, az: .34, wp: -72, lift: 3.05, hy: .56, cp: 30, hdp: 8, fly: .10, fry: 0, flz: .24, frz: -.26, flx: .20, frx: -.22, e: 'in2' }, { t: .52, hy: .53, cp: 34, ay: .74 }, { t: .80, hy: .54 }, { t: 1.3, hdp: -6, cp: 30, e: 'io' }, { t: 2.2, hdp: -8 }],
  pierceOut: [{ t: 0, ab: 0, two: .4, hy: .60, cp: 20, wy: 0, wp: -40, rc: .34, gx: -.03, gy: -.06, gz: 0, lift: 3.2, lean: 0, roll: 0, spin: 0, hdp: 0, hdy: 0, cy: 0, hyw: 0, hr: 0, cr: 0, fly: .1, fry: .1, flz: .14, frz: -.14 }, { t: .10, lift: 4.6, lean: -70, hy: .78, cp: -18, wp: 60, e: 'out2' }, { t: .26, lift: 4.6, lean: -210, cp: 6, fly: .32, fry: .38, wp: 30, two: 0, lx: .46, ly: 1.12, lz: .02 }, { t: .42, lift: 2.6, lean: -345, wy: -60, wp: 20, hy: .74, cp: 4 }, { t: .56, lift: 0, lean: -360, hy: .46, cp: 30, wy: -100, wp: -12, rc: .38, fly: 0, fry: 0, flz: .38, frz: -.36, cy: -26, hyw: -16, hdy: 24, hdp: -14, lx: .46, ly: 1.02, lz: -.02, e: 'in2' }, { t: .80, hy: .47, e: 'io' }, { t: 1.12, hy: .64, cp: 14, wy: -120, e: 'io' }],
  // 人の大きさの相手へは、踏み込んでまっすぐ貫く
  pierceH: [{ t: .09, hy: .47, cp: 30, hdp: -18, wy: -20, wp: 10, two: 1, rc: .26, gx: -.02, gy: -.08, gz: 0, cy: -8, hyw: -4, hdy: 0, hr: 0, cr: 0, ab: 0, spin: 0, lean: 0, roll: 0, lift: 0, flx: .13, frx: -.15, fly: 0, fry: 0, flz: .24, frz: -.28, e: 'out2' }, { t: .28, ab: 1, ax: -.22, ay: 1.10, az: -.02, wy: 6, wp: 4, hy: .60, cp: 8, cy: -34, hyw: -18, hdy: 24, hdp: -4, flz: .30, frz: -.36, e: 'out' }, { t: .33 }, { t: .44, ax: -.02, ay: 1.04, az: .50, wy: 0, wp: -5, hy: .54, cp: 22, cy: 8, hyw: 6, hdy: -4, hdp: -10, flx: .16, frx: -.18, flz: .46, frz: -.50, e: 'in2' }, { t: .52, hy: .53, cp: 24, az: .52 }, { t: .80, hy: .54 }, { t: 1.3, hdp: -14, cp: 20, e: 'io' }, { t: 2.2, hdp: -16 }],
  after: [{ t: 0, hy: .45, cp: 30, cy: -40, hyw: -26, wy: -112, wp: 6, rc: .42, gx: -.04, gy: -.04, gz: 0, two: 0, ab: 0, hr: 0, cr: 4, hdy: 34, hdp: -16, spin: 0, lean: 0, roll: 0, lift: 0, flx: .15, frx: -.17, fly: 0, fry: 0, flz: .40, frz: -.40, lx: .44, ly: .92, lz: -.10 }, { t: .40, hy: .44, cp: 32 }, { t: .74, hy: .72, cp: 0, cy: -6, hyw: -4, cr: 0, hdy: 4, hdp: 6, wy: -98, wp: -20, rc: .35, flz: .12, frz: -.14, lx: .27, ly: .82, lz: .02, e: 'io' }, { t: .82, wy: -78, wp: -42, rc: .39, hdp: 10, e: 'out2' }, { t: 1.2, wy: -84, wp: -40, hdy: 16, hdp: 2, e: 'io' }, { t: 1.7, hdy: 30, cy: -14 }],
};

// 腰から先に動き、胸・剣・頭・左手の順に遅れてついてくる(秒)
const LAG = { hyw: .022, hp: .02, hr: .02, hy: .012, hz: .012, cy: .008, cp: .004, cr: .004, wy: -.005, wp: -.005, hdy: -.03, hdp: -.03, lx: -.03, ly: -.03, lz: -.03 }, EASED = { in2: 1, lin: 1, snap: 1, hit: 1 };
Ease.snap = t => 1 - Math.pow(1 - t, 4); Ease.hit = t => { const u = 1 - t; return clamp(1 - u * u * u * (1 - t * .6) + .0, 0, 1); };
const curve = (K, n, t) => {
  const N = K.length; if (t <= K[0].t) return K[0][n]; if (t >= K[N - 1].t) return K[N - 1][n]; let i = 1; while (K[i].t < t) i++; const a = K[i - 1], b = K[i], h = b.t - a.t || 1e-4, u = (t - a.t) / h, va = a[n], vb = b[n]; if (va === vb && (i < 2 || K[i - 2][n] === va)) return va; if (EASED[b.e]) return lerp(va, vb, Ease[b.e](u));
  const s1 = (vb - va) / h, tan = (p, q, hp, hq) => p * q <= 0 ? 0 : 3 * (hp + hq) / ((2 * hq + hp) / p + (hp + 2 * hq) / q); let m0 = 0, m1 = 0; if (i > 1 && !EASED[a.e]) { const z = K[i - 2], hp = a.t - z.t || 1e-4; m0 = tan((va - z[n]) / hp, s1, hp, h); } if (i < N - 1 && !EASED[K[i + 1].e]) { const z = K[i + 1], hq = z.t - b.t || 1e-4; m1 = tan(s1, (z[n] - vb) / hq, h, hq); }
  const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * va + (u3 - 2 * u2 + u) * h * m0 + (3 * u2 - 2 * u3) * vb + (u3 - u2) * h * m1;
};
const PH = { run: .95, walk: .98 };
const ARC = { l1: { r: 2.9, span: 2.9, tilt: .16, dir: 1 }, l2: { r: 3.1, span: 3.0, tilt: .26, dir: -1 }, l3: { r: 3.1, span: 6.25, tilt: .10, dir: 1 }, l4: { r: 3.8, span: 2.8, tilt: Math.PI / 2 - .12, dir: -1, y: 1.5 }, h1: { r: 4.7, span: 3.3, tilt: -.12, dir: -1, dur: .36, k: 1.2, w: .6 }, h2: { r: 6.0, span: 3.5, tilt: -.16, dir: -1, dur: .42, k: 1.25, w: .6 } };
const TC = SB.TC = [['#ff5c8f', '#ffb9cf'], ['#ff3f7d', '#ffc4d8'], ['#ff2f50', '#ffd08a'], ['#ffb04a', '#fff0d8']];
const AMP0 = { dy: 0, dz: 0, dx: 0, hp: 0, hy: 0, hr: 0, cp: 0, cy: 0, cr: 0, hd: 1, sw: 0, lz: 0, rz: 0, ly: 0, ry: 0 };
const fill = (K, base) => { const o = []; for (const k of K) o.push({ ...(o[o.length - 1] || base), ...k }); return o; };
for (const k in ATK) { const A = ATK[k]; if (A.clip) A.clip = A.clip.map(([t, v]) => ({ t, v })); A.amp = A.amp ? fill(A.amp, AMP0) : null; }

class Hero {
  constructor(scene, game) {
    this.g = game; this.scene = scene; this.rig = new Rig(scene); this.root = this.rig.root; this.pos = X(); this.vel = X(); this.face = Math.PI; this.cur = { ...POSE.guard }; this.phase = 0; this.rq = Q(); this.expr = {};
    this.wLight = new THREE.PointLight('#ff9dbb', 0, 8, 1.8); scene.add(this.wLight); this.tipW = X(); this.baseW = X(); this.src = { k: 'clip', n: 'slash', t: 0 };
    // 残像: 骨の行列を凍結した複製
    this.ghosts = [0, 1, 2, 3, 4, 5, 6, 7, 8].map(() => { const sk = new THREE.Skeleton(this.rig.skeleton.bones, this.rig.skeleton.boneInverses); sk.update = () => {}; const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { a: { value: 0 }, pv: { value: new THREE.Vector4(0, 0, 1, 0) }, c: { value: new THREE.Color('#ff7fa8') } }, vertexShader: '#include <common>\n#include <skinning_pars_vertex>\nvarying float f;uniform vec4 pv;void main(){\n#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\n#include <begin_vertex>\n#include <skinning_vertex>\nmat2 Q=mat2(pv.z,-pv.w,pv.w,pv.z);vec4 w=modelMatrix*vec4(transformed,1.);vec3 N=mat3(modelMatrix)*objectNormal;w.xz=pv.xy+Q*(w.xz-pv.xy);N.xz=Q*N.xz;vec4 m=viewMatrix*w;vec3 n=normalize(mat3(viewMatrix)*N);f=1.-abs(dot(n,normalize(-m.xyz)));gl_Position=projectionMatrix*m;}', fragmentShader: 'varying float f;uniform float a;uniform vec3 c;void main(){gl_FragColor=vec4(c*(.03+.5*f*f*f)*a,1.);}' }); const g = new THREE.Group(); g.visible = false; g.userData.noRefl = 1; for (const k of ['outfit', 'hair', 'parts']) { const s = new THREE.SkinnedMesh(this.rig.geos[k], m); s.bind(sk, new THREE.Matrix4()); s.frustumCulled = false; g.add(s); } scene.add(g); return { g, m, sk, t: 9 }; }); this.gi = 0;
    this.reset();
  }
  // 一瞬で別の場所へ。髪や袖の揺れは保ったまま運ぶ
  warp(x, y, z) { const o = (this.cur.lift || 0) + (this.xl || 0), d = _a.set(x - this.pos.x, y - o, z - this.pos.z), R = this.rig; for (const s of R.sp) if (s.init) s.cur.add(d); if (R.lp) R.lp.add(d); if (this.pLast) this.pLast.add(d); this.pos.set(x, 0, z); this.pTrail = false; this.g.fx.trail.brk = true; this.vel.set(0, 0, 0); }
  // 巨人を軸に an だけ回した所へ分身を置く。その場所と向きを返す
  shade(an, life = .6, gain = 2.6) { this.ghost(); const h = this.ghosts[(this.gi - 1) % 9], b = this.g.boss.pos, c = Math.cos(an), s = Math.sin(an), x = this.pos.x - b.x, z = this.pos.z - b.z; h.m.uniforms.pv.value.set(b.x, b.z, c, s); h.L = life; h.K = gain; return { p: X(b.x + x * c + z * s, 0, b.z - x * s + z * c), f: this.face + an }; }
  ghost() { const h = this.ghosts[this.gi++ % 9]; h.t = 0; h.L = .42; h.K = 1.25; h.m.uniforms.pv.value.set(0, 0, 1, 0); h.m.uniforms.c.value.set(this.state === 'atk' && ATK[this.atk].far ? '#8a90ff' : '#ff7fa8'); h.g.visible = true; const S = this.rig.skeleton; if (!h.sk.boneTexture) h.sk.computeBoneTexture(); if (S.boneMatrices.length === h.sk.boneMatrices.length) h.sk.boneMatrices.set(S.boneMatrices); h.sk.boneTexture.needsUpdate = true; }
  reset() {
    this.hp = this.maxHp = 100; this.reso = 0; this.heals = 3; this.state = 'free'; this.t = 0; this.inv = 0; this.buf = null; this.track = null; this.combo = 0; this.comboT = 0; this.counter = 0; this.dead = false; this.ch = 0; this.cf = 0; this.pk = null; this.chT = 0; this.ei = 0; this.vel.set(0, 0, 0); this.kb = X(); this.dodgeN = 0; this.dodgeT = 0; this.cur = { ...POSE.guard }; this.glowK = 0; this.hitDone = {}; this.trailOn = false; this.pT = null; this.mood = null; for (const s of this.rig.sp) s.init = false; this.rig.bt = 9; this.rOff = null; this.pv = null; this.ln = null; if (this.rig.ft) for (const f of this.rig.ft) { f.on = false; f.w = 0; f.t = -1; }
  }
  go(s, o = {}) {
    if (this.state === 'atk' && s !== 'atk' && this.pk) { const A = ATK[this.atk]; if (A && A.i !== undefined && this.t < A.hit[0][0] && this.g.shots.relN === this.pk[2]) { [this.ch, this.cf] = this.pk; this.chT = Math.max(this.chT, .01); } this.pk = null; } // 当たる前(玉を放つ前)に中断した手は、次にもう一度出す
    this.state = s; this.t = 0; this.idT = 0; this.xl = 0; this.ph = 0; this.track = null; this.map = null; this.hitDone = {}; this.trailOn = false; this.slammed = false; this.swung = false; this.lunged = 0; this.rPend = true; this.rD = clamp((o.bl === undefined ? .1 : o.bl) * 1.6, .1, .3);
    this.ei = 0; this.cur.spin = 0; this.cur.lean = (this.cur.lean || 0) - 360 * Math.round((this.cur.lean || 0) / 360); if ((this.ly0 || 0) > .4) this.rD = Math.max(this.rD, .22); if (o.keys) { const own = s === 'atk' || s === 'ult', Z = own ? null : { lift: 0, roll: 0, lean: 0 }, f = [{ t: 0, ...(o.from || this.cur), ...Z }]; o.keys.forEach((k, i) => f.push({ ...f[f.length - 1], ...(i || own ? null : { fly: 0, fry: 0, hr: 0, gx: BASE.gx, gz: 0 }), ...k })); { const a = f[0], b = f[1]; a.wy += 360 * Math.round((b.wy - a.wy) / 360); } if (s === 'atk' && f[0].t === 0 && (f[1].lift || 0) - (f[0].lift || 0) > .8) f[0].t = this.t = -.10; this.track = f; } if (o.clip) this.map = o.clip; this.rig.snapshot(o.bl === undefined ? .1 : o.bl);
  }
  sample(tr, t, base = BASE) { const o = {}; for (const n in base) o[n] = curve(tr, n, t + (LAG[n] || 0)); return o; }
  toBoss() { const b = this.g.boss; return Math.atan2(b.pos.x - this.pos.x, b.pos.z - this.pos.z); }
  press(a) { this.buf = { a, t: this.g.time }; SB.hush('idle'); }
  tryBuf() {
    if (!this.buf) return false; if (this.g.time - this.buf.t > .3) { this.buf = null; return false; }
    const a = this.buf.a, s = this.state, A = ATK[this.atk], inAtk = s === 'atk'; const free = s === 'free' || s === 'charge', can = free || inAtk && this.t > A.can || s === 'ring' && (this.t > .34 || this.parried) || s === 'dodge' && this.t > .30 || s === 'hurt' && this.t > .3 || s === 'heal' && this.t > .62, early = inAtk && (A.far && !A.big || this.t < A.sw || this.t > A.hit[A.tl ? 0 : A.hit.length - 1][1] + .01);
    if (a === 'dodge' && (can || early || s === 'ring' && this.t > .26)) { this.buf = null; this.dodge(); return true; }
    if (a === 'ring' && (can || early)) { this.buf = null; this.ring(); return true; }
    if (a === 'ult' && can) { this.buf = null; if (this.reso >= 100) { this.g.startUlt(); return true; } this.g.ui.nudge('reso'); return false; }
    if (a === 'heal' && can) { this.buf = null; if (this.heals > 0 && this.hp < this.maxHp) { this.go('heal', { keys: KEYS.heal }); SB.se.ring(); return true; } this.g.ui.nudge('heal'); return false; }
    const ok = free || inAtk && this.t > A.next || s === 'dodge' && this.t > .26 || s === 'ring' && (this.t > .3 || this.parried && this.t > .05);
    if (a === 'atk' && this.g.canPierce && (ok || can || early)) { this.buf = null; this.g.startPierce(); return true; }
    if ((a === 'atk' || a === 'shot') && ok) { this.buf = null; const far = a === 'shot', L = far ? SB.FAR : SB.CHAIN, own = far && this.ch >= L.length, i = own ? this.cf : this.ch; this.pk = [this.ch, this.cf, this.g.shots.relN]; if (far) this.cf = (i + 1) % L.length; if (!own) this.ch = (i + 1) % SB.CHAIN.length; this.chT = 1.15; this.attack(L[i]); return true; } // 止めても、回避や被弾をはさんでも続きから。31手目以降は斬るだけなので、放つは自分の続き(cf)を使い、斬るの続きは残す
    if (a === 'heavy' && ok) { this.buf = null; if (this.counter > 0) { this.counter = 0; SB.say('counter'); if (this.g.time - this.g.cinT > 8) this.g.cutIn('h2'); else this.g.ui.call('反撃'); this.attack('h2'); } else { this.go('charge', { bl: .12 }); this.lv = 0; } return true; }
    return false;
  }
  attack(n) { const A = ATK[n]; this.atk = n; this.go('atk', { keys: A.keys, clip: A.clip, bl: A.bl, from: A.keys && (n === 'h1' || n === 'h2') ? POSE.charge : null }); if (this.near(A.far ? 60 : 11)) this.face = this.toBoss(); }
  near(d = 11) { return this.g.boss.alive && Math.hypot(this.g.boss.pos.x - this.pos.x, this.g.boss.pos.z - this.pos.z) < d; }
  dodge() {
    const m = this.g.moveVec(); if (m.lengthSq() > .02) this.face = Math.atan2(m.x, m.z), this.dd = m.clone().normalize(); else { const a = this.toBoss(); this.dd = X(-Math.sin(a), 0, -Math.cos(a)); this.face = a + Math.PI; }
    this.dodgeN = this.g.time - this.dodgeT < .75 ? this.dodgeN + 1 : 0; this.dodgeT = this.g.time; this.just = false; this.go('dodge', { keys: KEYS.dodge, bl: .07 }); SB.se.dodge(); this.ghost(); this.gt = 0; this.g.fx.snowBurst(this.pos, .4, 12, 7); this.g.fx.petals(X(this.pos.x, .8, this.pos.z), 14, 6, .6); this.g.fx.arc(X(this.pos.x, .75, this.pos.z), this.face, { r: 1.7, span: 6.25, tilt: .2, dur: .34, c: '#ff8fb2', k: .6 });
  }
  ring() { this.go('ring', { keys: KEYS.ring, bl: .045 }); this.parried = false; if (this.near(26)) this.face = this.toBoss(); SB.se.ring(); const p = X(this.pos.x, 1.2, this.pos.z); this.g.fx.sphere(p, 1.4, '#ffc4d8', .28, 1.1); }
  get tier() { const c = this.combo; return c >= 30 ? 3 : c >= 15 ? 2 : c >= 6 ? 1 : 0; }
  // 振りに合わせた三日月・斬撃波・足元の雪
  flourish(A) {
    const g = this.g, F = g.fx, n = this.atk, a = ARC[n], c = TC[this.tier], y = (a.y || 1.15) + (this.ly0 || 0), p = X(this.pos.x, y, this.pos.z), dx = Math.sin(this.face), dz = Math.cos(this.face), h = n[0] === 'h'; const o = { ...a, r: a.r * (1 + this.tier * .06), c: c[0] };
    F.arc(p, this.face, o); F.arc(X(p.x, p.y - .06, p.z), this.face, { ...o, r: o.r * 1.18, c: c[1], k: (a.k || 1) * .45, delay: .035, tilt: a.tilt + .05 }); if (n === 'l3') { F.arc(p, this.face + 2, { ...o, delay: .14, tilt: -.14 }); F.swirl(this.pos, 1.7, 9, 8, 2); }
    F.snowBurst(this.pos, .5, h ? 16 : 5, h ? 9 : 5); F.petals(X(p.x + dx, p.y, p.z + dz), h ? 14 : 5, 7, .8);
    if (h) { const big = n === 'h2'; this.ghost(); F.lines = big ? 1 : .55; F.linesC.set('#ffd0dd'); g.centerOn(p); g.glare(big ? .7 : .5); const w = { r: big ? 3.6 : 2.9, span: 2.1, dir: -1, v: big ? 20 : 17, dur: big ? .5 : .42, w: .42, c: c[0], grow: .5, k: 1.1 }; F.arc(X(p.x + dx, 1.3, p.z + dz), this.face, { ...w, tilt: -.12, delay: .10 }); if (big) { F.arc(X(p.x + dx, 1.6, p.z + dz), this.face, { ...w, tilt: .75, delay: .15 }); F.arc(X(p.x + dx, 1.6, p.z + dz), this.face, { ...w, tilt: -.75, delay: .19, c: c[1] }); } F.shock(X(p.x + dx, 1, p.z + dz), big ? 9 : 6, big ? .035 : .022, .4); }
  }
  get iframe() { const s = this.state; if (s === 'atk') { const q = ATK[this.atk].safe; if (q && this.t > q[0] && this.t < q[1]) return true; } return this.inv > 0 || s === 'dodge' && this.t < (this.dodgeN > 2 ? .20 : .33) || s === 'down' || s === 'ult' || s === 'scene' || s === 'dead'; }
  receive(d) {
    const g = this.g; if (this.dead || g.state !== 'battle') return 'none';
    if (this.state === 'ring' && this.t < g.diff.parry && !d.noParry) { this.doParry(d); return 'parry'; }
    if (this.iframe) { if (this.state === 'dodge' && !this.just && this.t < .26) { this.just = true; g.justDodge(); } return 'dodge'; }
    const dmg = Math.round(d.dmg * g.diff.dmg); this.hp = Math.max(0, this.hp - dmg); g.stats.hits++; g.stats.taken += dmg; this.hitAt = g.stats.t; const keep = g.diff.keep && this.hp > 0, on = keep && (this.state === 'atk' || this.state === 'charge' || this.state === 'heal'); if (!keep) { this.combo = 0; this.chT = .01; g.ui.combo(0); } SB.se.hurt(); if (this.hp > 0 && !on) SB.say('hurt'); g.shake(.55 + dmg * .012); g.post.u.ab.value = .05; g.hurtK = 1; g.stop(.09);
    const from = d.from || g.boss.pos; if (!on) { _a.set(this.pos.x - from.x, 0, this.pos.z - from.z); if (_a.lengthSq() < .01) _a.set(0, 0, 1); _a.normalize(); this.kb.copy(_a).multiplyScalar(d.knock || 9); this.face = Math.atan2(-_a.x, -_a.z); }
    g.fx.emit({ p: X(this.pos.x, 1.1, this.pos.z), n: 18, c: ['#ff5a2a', '#ffd0a0', '#ffffff'], k: 2.4, v: [3, 9], L: [.15, .45], s: [.05, .1], T: T.SPARK, st: .04, g: 10 }); g.fx.petals(X(this.pos.x, 1.1, this.pos.z), 10, 6);
    if (this.hp <= 0) { this.dead = true; this.go('dead', { keys: KEYS.dead, bl: .15 }); g.onDeath(); return 'hit'; }
    if (on) { this.inv = 1; return 'hit'; } // とてもやさしい: 技はそのまま続く
    if (d.heavy && !keep) { this.go('down', { keys: KEYS.down, bl: .08 }); this.kb.multiplyScalar(1.5); } else this.go('hurt', { keys: KEYS.hurt, bl: .05 }); this.inv = d.heavy || keep ? 1.7 : .85; return 'hit';
  }
  doParry(d) {
    const g = this.g; this.go('ring', { keys: KEYS.ringOk, bl: .04 }); this.parried = true; this.counter = 1.7; this.inv = Math.max(this.inv, .45); this.addReso(10); g.stats.parry++; g.stop(.13); g.slow(.35, .28); g.shake(.3); SB.se.parry(); g.post.u.radial.value = .12; g.centerOn(this.pos, 1.2);
    const p = X(this.pos.x + Math.sin(this.face) * .6, 1.3, this.pos.z + Math.cos(this.face) * .6); g.impact(.85, .05); g.glare(1.5); g.fx.lines = 1; g.fx.linesC.set('#ffe0ea'); g.fx.sphere(p, 4.6, '#ffe0ea', .45, 1.2); g.fx.shock(p, 11, .05, .55); g.fx.burst(p, 4.4, '#ff8fb2', .34, 1); g.fx.wave({ p: this.pos, r0: .6, speed: 28, max: 13, w: .5, c: '#ffb0c8', k: 1.6, wall: 1.1 }); g.fx.light(p, '#ffd9e4', 40, .3); g.fx.slash(p, { r: 3.4, a: .5, dur: .26, c: '#ff8fb2' }); g.fx.slash(p, { r: 3.0, a: 2.2, dur: .3, c: '#ffc4d8', delay: .04 }); g.fx.arc(X(this.pos.x, 1.2, this.pos.z), this.face, { r: 3.4, span: 6.25, tilt: .22, dur: .42, c: '#ff8fb2', k: .9 });
    for (let i = 0; i < 6; i++) { const a = this.face + rnd(-1.5, 1.5), q = rnd(3, 6); g.fx.bolt(p, X(p.x + Math.sin(a) * q, rnd(.1, 4), p.z + Math.cos(a) * q), { c: '#ff8fb2', w: .10, dur: rnd(.16, .3), delay: rnd(.06) }); }
    g.fx.sparks(p, 60, { v: [6, 20], c: ['#ffffff', '#ffd0dd', '#ffd9a0'], L: [.25, .8], s: [.06, .14] }); g.fx.emit({ p, n: 1, c: '#fff', k: 1.8, L: [.16, .16], s: [1.7, 1.7], e: .2, T: T.STAR }); g.fx.petals(p, 34, 11); g.fx.swirl(this.pos, 1.8, 18, 8, 3);
    if (!d.noStg) g.boss.stagger(g.diff.parryStg); g.ui.call('弾き', 1); SB.say('parry'); if (d.onParry) d.onParry();
  }
  addReso(v) { const o = this.reso; this.reso = Math.min(100, this.reso + v); if (o < 100 && this.reso >= 100) { this.g.ui.call('銀鈴、満ちる', 1); SB.se.charge(2); SB.say('full'); } }
  update(dt) {
    const g = this.g, I = g.input, F = g.fx; this.t += dt; this.inv = Math.max(0, this.inv - dt); this.counter = Math.max(0, this.counter - dt); this.comboT -= dt; if (this.comboT <= 0 && this.combo) { this.combo = 0; g.ui.combo(0); }
    const mv = g.canControl ? g.moveVec() : X(); if (g.canControl) this.tryBuf(); const st = this.state, want = X(), R = this.rig; let tp = null, rate = 14, lift = 0;
    if (st === 'free' || st === 'charge') { if (this.chT > 0 && (this.chT -= dt) <= 0) g.ui.chain(this.ch, 99, this.cf); }
    if (st === 'free') {
      const sp = Math.min(1, mv.length()); if (this.hp < 30) { if (!this.vl && SB.say('low')) this.vl = 1; } else if (this.hp > 45) this.vl = 0; if (sp > .08) { if (this.idT) SB.hush('idle'); this.idT = 0; } else if (g.state === 'battle' && (this.idT += dt) > 10) { this.idT = .01; SB.say('idle'); } if (sp > .08) { want.copy(mv).normalize().multiplyScalar(7.4 * sp); this.face += angDiff(this.face, Math.atan2(mv.x, mv.z)) * (1 - Math.exp(-16 * dt)); } else if (this.near(18) && g.state === 'battle') this.face += angDiff(this.face, this.toBoss()) * (1 - Math.exp(-9 * dt));
      this.vel.lerp(want, 1 - Math.exp(-(sp > .08 ? 15 : 12) * dt)); this.loco(dt);
    } else if (st === 'charge') {
      if (g.canControl && !I.heavy) { this.power = [.62, 1, 1][this.lv]; this.attack(this.lv >= 2 ? 'h2' : 'h1'); }
      else { if (this.near(26)) this.face += angDiff(this.face, this.toBoss()) * (1 - Math.exp(-10 * dt)); want.copy(mv).multiplyScalar(2.0); this.vel.lerp(want, 1 - Math.exp(-10 * dt)); this.cur = { ...POSE.charge }; this.cur.hy += Math.sin(this.t * 50) * .003 * (1 + this.lv); this.cur.cp += Math.sin(this.t * 5) * 1.2; const l = this.t > 1.0 ? 2 : this.t > .42 ? 1 : 0; if (l > this.lv) { this.lv = l; SB.se.charge(l); F.sphere(this.baseW, .5 + l * .35, '#ffd0dd', .3, 2); F.emit({ p: this.baseW, n: 8 * l, c: '#fff0f5', k: 3, v: [2, 7], L: [.2, .45], s: [.05, .1], T: T.SPARK, st: .04 }); F.petals(this.baseW, 10 * l, 6); F.shock(X(this.pos.x, .8, this.pos.z), 4 + l * 2, .012 + l * .010, .4); F.burst(this.baseW, .9 + l * .35, '#ff8fb2', .26, .7); g.glare(.15 * l); if (l > 1) for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; F.pillar(X(this.pos.x + Math.cos(a) * 1.5, 0, this.pos.z + Math.sin(a) * 1.5), { r: .22, h: 3.6, c: '#ff6f9c', dur: .55, delay: i * .03, k: .8 }); } } F.swirl(this.pos, 1.5, .4 + this.lv * .7, 5 + this.lv * 2, 2.4); if (this.lv && Math.random() < dt * (this.lv > 1 ? 16 : 7)) { const a = rnd(TAU); F.bolt(X(this.pos.x + Math.cos(a) * 1.5, .05, this.pos.z + Math.sin(a) * 1.5), this.baseW.clone().lerp(this.tipW, rnd()), { c: '#ff7fa6', w: .05, dur: .14 }); }
        F.emit({ p: X(this.pos.x, .1, this.pos.z), n: .8 + this.lv, disc: 1.3, c: ['#ffd9e4', '#ff9dbb', '#ffffff'], k: 1.5, v: [0, .3], rise: 3, L: [.35, .8], s: [.04, .11], T: T.STAR }); }
    } else if (st === 'atk') {
      const A = ATK[this.atk], [l0, l1, lm] = A.lunge; this.vel.multiplyScalar(Math.exp(-12 * dt));
      if (A.far) { if (this.near(60)) this.face += angDiff(this.face, this.toBoss()) * (1 - Math.exp(-16 * dt)); if (!A.free) { want.copy(mv).multiplyScalar(A.big ? 1.2 : 2.6); this.vel.lerp(want, 1 - Math.exp(-12 * dt)); } if (A.mv && this.t > A.mv[0] && this.t < A.mv[1]) { const v = A.mv[2] / (A.mv[1] - A.mv[0]) * dt; this.pos.x += Math.sin(this.face) * v; this.pos.z += Math.cos(this.face) * v; } if (A.sm && this.t > A.sm[0] && this.t < A.sm[1]) { const v = A.sm[2] / (A.sm[1] - A.sm[0]) * dt; this.pos.x += Math.cos(this.face) * v; this.pos.z -= Math.sin(this.face) * v; } }
      else if (this.near(14)) { if (this.t < A.sw + .06) this.face += angDiff(this.face, this.toBoss()) * (1 - Math.exp(-18 * dt)); if (this.t > l0 && this.t < l1) { const L = clamp(g.boss.surf(this.pos) - 1.0, 0, lm - this.lunged), v = Math.min(L / Math.max(.03, l1 - this.t), lm / (l1 - l0) * 1.2) * dt; this.lunged += v; this.pos.x += Math.sin(this.face) * v; this.pos.z += Math.cos(this.face) * v; } } else if (this.t > l0 && this.t < l1) { const v = lm * .4 / (l1 - l0) * dt; this.pos.x += Math.sin(this.face) * v; this.pos.z += Math.cos(this.face) * v; }
      if (A.sd) for (const [a, b, m] of A.sd) if (this.t > a && this.t < b) { const v = m / (b - a) * dt; this.pos.x += Math.cos(this.face) * v; this.pos.z -= Math.sin(this.face) * v; }
      if (A.lift) { const k = clamp((this.t - A.lift[0]) / (A.lift[1] - A.lift[0])); lift = A.lift[2] * Math.sin(Math.pow(k, .75) * Math.PI); }
      if (A.tl) while (this.ei < A.tl.length && this.t >= A.tl[this.ei][0]) A.tl[this.ei++][1](this, g, F, (A.far ? SB.FC : TC)[this.tier]); if (A.fr) A.fr(this, g, F, dt);
      if (!this.swung && this.t > A.sw) { this.swung = true; if (SB.voice) SB.voice.swing(A, A.i, A.far ? SB.FAR : SB.CHAIN); if (A.i !== undefined) { g.ui.chain(A.i + 1, (A.far ? SB.FAR : SB.CHAIN).length); if (A.name || A.name2) g.ui.fin(A.name || A.name2, !!A.name); } if (!A.tl) { SB.se.swing(A.big ? 1 : 0); if (this.atk === 'l3') setTimeout(() => SB.se.swing(0), 150); this.flourish(A); } }
      if (this.atk === 'l20' && this.t > .26 && this.t < .97) { const k = smooth(.26, .62, this.t); F.blade(this.baseW, _a.copy(this.tipW).sub(this.baseW).normalize(), 1.4 + 8.6 * k, .34 + .75 * k, k, TC[Math.max(1, this.tier)][0]); if (this.t < .8) { F.swirl(X(this.pos.x, (this.ly0 || 0), this.pos.z), 1.7, 2, 9, 3); F.sparks(this.tipW, 3, { v: [2, 8], c: ['#ffffff', '#ffd9a0'] }); } }
      this.trailOn = !A.nt && A.hit.some(h => this.t > h[0] - .05 && this.t < h[1] + .04); if (this.trailOn) { F.petals(this.tipW, 1.8, 3.5, .3); F.sparks(this.tipW, 1.6 + this.tier, { v: [1, 5], c: [TC[this.tier][0], TC[this.tier][1], '#ffffff'], L: [.2, .5], s: [.04, .1], g: 5 }); if (A.big || A.gh) { this.gt = (this.gt || 0) + dt; if (this.gt > (A.gh || .05)) { this.gt = 0; this.ghost(); } } }
      if (A.gh && A.nt && this.t > A.hit[0][0] - .05 && this.t < A.hit[0][1]) { this.gt = (this.gt || 0) + dt; if (this.gt > A.gh) { this.gt = 0; this.ghost(); } }
      if (!A.far) A.hit.forEach((h, i) => { if (this.t >= h[0] && this.t <= h[1] + dt && !this.hitDone[i]) { _c.set(this.pos.x + Math.sin(this.face) * A.f, 1.3, this.pos.z + Math.cos(this.face) * A.f); const r = g.boss.hitTest(_c, A.r); if (r) { this.hitDone[i] = 1; this.land(A, r, i); if (this.atk === 'h2') this.flurry(r); } } });
      if (this.atk === 'l4' && !this.slammed && this.t > .35) { this.slammed = true; const p = X(this.pos.x + Math.sin(this.face) * 1.5, 0, this.pos.z + Math.cos(this.face) * 1.5); F.crack(p, 2.6, 1.2, '#ff7fa6'); F.snowBurst(p, .8, 18, 10); F.wave({ p, r0: .4, speed: 19, max: 4.6, w: .4, c: '#ffb0c8', k: 1.5, wall: .9 }); F.debris(p, 9, 8, .2); F.shock(X(p.x, .6, p.z), 7, .03, .45); F.burst(X(p.x, .7, p.z), 3.2, '#ff7fa6', .26); F.sparks(X(p.x, .2, p.z), 26, { up: 1.2, v: [4, 13] }); for (let i = 0; i < 5; i++) { const a = this.face + (i - 2) * .55; F.pillar(X(p.x + Math.sin(a) * 1.7, 0, p.z + Math.cos(a) * 1.7), { r: .34, h: rnd(2.6, 4.4), c: TC[this.tier][0], dur: rnd(.35, .5), delay: Math.abs(i - 2) * .035, k: .9 }); } g.glare(.8); g.shake(.34); SB.se.slam(.45); }
      if (this.t >= A.dur) { this.lastAtk = g.time; this.go('free', { bl: .16 }); }
    } else if (st === 'dodge') {
      const k = clamp(this.t / .34), v = lerp(16.5, 4, k * k) * (this.t > .34 ? Math.exp(-(this.t - .34) * 14) : 1); this.vel.copy(this.dd).multiplyScalar(v); this.gt += dt; if (this.gt > .045 && this.t < .30) { this.gt = 0; this.ghost(); } if (this.t < .3) F.petals(X(this.pos.x, .8, this.pos.z), .7, 1.2, .5); if (this.t > .44) this.go('free', { bl: .14 });
    } else if (st === 'ring') { this.vel.multiplyScalar(Math.exp(-14 * dt)); if (this.t > (this.parried ? .34 : .5)) this.go('free', { bl: .16 }); }
    else if (st === 'heal') { this.vel.multiplyScalar(Math.exp(-10 * dt)); if (this.t > .48 && !this.hitDone.h) { this.hitDone.h = 1; this.heals--; this.hp = Math.min(this.maxHp, this.hp + g.diff.heal); SB.se.heal(); SB.say('heal'); const p = X(this.pos.x, 1.2, this.pos.z); F.sphere(p, 2, '#ffe9c4', .5, 1.4); F.emit({ p, n: 22, j: .7, c: ['#ffe9c4', '#fff8ea', '#ffd0dd'], k: 2.0, v: [.3, 1.4], rise: 2.4, L: [.6, 1.3], s: [.08, .2], T: T.STAR }); F.light(p, '#ffe2b8', 14, .6); F.pillar(this.pos, { r: 1.1, h: 4.5, c: '#ffd9a8', dur: .8, k: .5 }); F.swirl(this.pos, 1.2, 14, 4, 3); g.ui.hud(); } if (this.t > .85) this.go('free', { bl: .18 }); }
    else if (st === 'hurt' || st === 'down') { this.vel.copy(this.kb); this.kb.multiplyScalar(Math.exp(-5.5 * dt)); if (this.t > (st === 'down' ? 1.4 : .44)) this.go('free', { bl: .16 }); if (st === 'down' && this.t > .42 && !this.hitDone.d) { this.hitDone.d = 1; if (this.hp < 30) { if (SB.say('low', { wait: .3 })) this.vl = 1; } else SB.say('down', { wait: .3 }); F.snowBurst(this.pos, .5, 12, 5); SB.audio.play('taiko', { gain: .5 }); } }
    else if (st === 'dead') this.vel.copy(this.kb.multiplyScalar(Math.exp(-6 * dt)));
    else if (st === 'ult') this.vel.set(0, 0, 0);
    else if (st === 'scene') { this.vel.copy(this.sceneVel || X()); if (this.vel.lengthSq() > .1) this.face = Math.atan2(this.vel.x, this.vel.z); this.loco(dt); }
    this.pos.addScaledVector(this.vel, dt); if (!(st === 'ult' && this.ph > 3)) this.collide();
    // 姿勢の決定
    if (this.map) { R.clip('slash', curve(this.map, 'v', this.t), 0, R.tq); R.tq.hip.x = 0; R.tq.hip.z = .0245; const am = ATK[this.atk].amp; if (am) R.amplify(R.tq, this.sample(am, this.t, AMP0)); this.cur = { ...BASE, wy: this.atk === 'l1' ? 120 : -120, cy: this.atk === 'l1' ? 40 : 0 }; }
    else if (this.track) { this.cur = this.sample(this.track, this.t); R.pose(this.cur, R.tq); lift = this.cur.lift + (this.state === 'ult' ? this.xl || 0 : 0); }
    else if (this.state === 'charge') R.pose(this.cur, R.tq);
    else if (this.state === 'free' && st !== 'free') this.loco(0);
    if (this.state === 'atk') lift *= BK(1, .72); this.solve(dt, lift);
    if (g.state === 'battle' && !this.dead) { const tr = this.tier, fl = this.reso >= 100; this.au = (this.au || 0) + dt * (tr * 7 + (fl ? 14 : 0)); while (this.au > 1) { this.au--; F.swirl(this.pos, .85, 1, 4.2, 2.4); if (fl) F.emit({ p: X(this.pos.x, .1, this.pos.z), n: 1, disc: .8, c: ['#ffffff', '#ffd0dd'], k: 2, v: [0, .3], rise: 2.6, L: [.4, .9], s: [.05, .14], T: T.STAR }); if (tr > 1) F.sparks(this.tipW, 1, { v: [.5, 2], c: TC[tr], L: [.2, .5], s: [.04, .09], g: 3 }); } }
  }
  flurry(r) { // 溜め最大: 遅れて咲く連斬、最後に大きな十字
    const g = this.g, n = 10, F = g.fx, b = g.boss.pos, ct = TC[Math.max(1, this.tier)], fx = Math.sin(this.face), fz = Math.cos(this.face);
    for (let i = 0; i < 6; i++) { const q = X(this.pos.x + fx * (1.5 + i * 1.7), 0, this.pos.z + fz * (1.5 + i * 1.7)); g.after(.04 + i * .035, () => { F.pillar(q, { r: .42, h: 4 + i * .8, c: ct[i % 2], dur: .6, k: .9 }); F.snowBurst(q, .5, 7, 9); if (i % 2) F.crack(q, 2.6, 1.2, '#ff7fa6'); }); }
    for (let i = 0; i < n; i++) g.after(.22 + i * .05, () => { if (!g.boss.alive) return; const p = r.p.clone().add(X(BR(rnd(-1.8, 1.8)), BK(rnd(-.4, 3.2), rnd(-.3, .7)), BR(rnd(-1.8, 1.8)))), a = i * 2.4 + rnd(-.3, .3); F.slash(p, { r: rnd(3.4, 5.4), dur: .46, c: ct[i % 2], k: .48 }); F.arc(X(b.x, p.y, b.z), a, { r: rnd(3.8, 6), span: rnd(2.6, 3.4), tilt: rnd(-1.3, 1.3), dir: i % 2 ? 1 : -1, dur: .54, c: ct[i % 2], k: .42 }); F.bolt(X(b.x + Math.sin(a) * 6.5, p.y + rnd(-1, 2), b.z + Math.cos(a) * 6.5), X(b.x - Math.sin(a) * 6.5, p.y + rnd(-1, 2), b.z - Math.cos(a) * 6.5), { c: ct[(i + 1) % 2], w: .13, dur: .6, j: 0, k: .5 }); F.burst(p, 2.4, '#ff7fa6', .24, .28); F.petals(p, 12, 10); F.sparks(p, 14); g.boss.damage(9, 1, { p, quiet: 1 }); SB.se.hit(i % 7, .7); g.shake(.12); });
    g.after(.22 + n * .05 + .10, () => { if (!g.boss.alive) return; const p = X(b.x - fx * BR(1.6), BY(2.5), b.z - fz * BR(1.6)); for (const s of [-1, 1]) { F.arc(X(this.pos.x, 2.2, this.pos.z), this.face, { r: 7.4, span: 3.0, tilt: s * .86, dir: s, dur: .46, c: ct[0], k: 1.2, w: .5 }); F.slash(p, { r: 8.5, a: s * .80, dur: .44, c: s > 0 ? ct[0] : ct[1] }); F.slash(p, { r: 6.5, a: s * .84, dur: .36, delay: .04, c: '#ffffff' }); } SB.se.swing(1); SB.se.cuthit(0, .9); g.boss.damage(44, 3, { p }); g.split(.8, .8); g.stop(.09); g.shake(.65); g.punch(6); F.petals(p, 80, 17, 1.4); F.light(p, '#ff9dbb', 80, .35); F.shock(p, 16, .05, .65); F.burst(p, 7, '#ff8fb2', .45, .65); F.sparks(p, 80, { v: [6, 24], L: [.4, 1.1] }); F.crack(X(b.x - fx * BR(2), 0, b.z - fz * BR(2)), 5, 1.4, '#ff7fa6'); F.wave({ p: X(b.x, 0, b.z), r0: 2.4, speed: 26, max: 10, w: .6, c: '#ffb0c8', k: 1.7, wall: 1.6 }); g.glare(.9); for (let q = 0; q < 10; q++) { const a = q / 10 * TAU; F.pillar(X(b.x + Math.cos(a) * BR(3.8), 0, b.z + Math.sin(a) * BR(3.8)), { r: .5, h: rnd(6, 11), c: ct[q % 2], dur: .7, delay: q * .018, k: .8 }); } SB.audio.chime(6, .5, 1); });
  }
  // 状態ごとの足の扱い
  footing(lift) {
    const s = this.state, A = ATK[this.atk], sp = this.vel.length(), F = this.fo || (this.fo = { step: p => { if (this.g.state === 'battle') this.g.fx.emit({ p, n: 1, j: .1, c: '#cfe0de', v: [.1, .5], up: .4, L: [.25, .4], s: [.14, .26], e: 2, a: .25, T: T.SMOKE }); } }); F.ground = lift < .03; F.d = .17; F.r = .13;
    if (s === 'free' || s === 'scene') F.lock = sp < .5; else if (s === 'charge') { F.lock = true; F.r = .24; F.d = .14; } else if (s === 'atk') { F.lock = !(A.free && this.t < A.hit[A.hit.length - 1][1] + .06) && lift < .02 && (this.t < A.lunge[0] || this.t > A.lunge[1] + .01); F.r = A.far ? .27 : .34; F.d = .15; } else if (s === 'ring' || s === 'heal') { F.lock = sp < 1; F.r = .22; F.d = .11; } else if (s === 'hurt') { F.lock = sp < 1.6; F.r = .3; } else if (s === 'dead') F.lock = sp < 1; else F.lock = false; if (s === 'down' || s === 'ult') F.ground = false; return F;
  }
  // 遅れて咲く斬撃
  bloom(n, dmg, step, o = {}) {
    const g = this.g, F = g.fx, hit = this.hitDone[0]; for (let i = 0; i < n; i++) g.after(i * step, () => { const b = g.boss; if (!b.alive) return; const last = i === n - 1, q = b.pos, p = X(q.x + BR(rnd(-1.9, 1.9)), BY(rnd(1.1, 4.8)), q.z + BR(rnd(-1.9, 1.9))), c = TC[this.tier]; F.slash(p, { r: rnd(3.2, 5.2), dur: .3, c: c[i % 2] }); F.arc(X(q.x, p.y, q.z), rnd(TAU), { r: rnd(3.6, 5.4), span: rnd(2.4, 3.4), tilt: rnd(-1.3, 1.3), dir: i % 2 ? 1 : -1, dur: .32, c: c[i % 2] }); F.petals(p, 14, 10); if (i % 2 === 0) F.burst(p, 2.6, c[0], .2, .7); SB.se.hit(i % 7, .6); if (hit) { b.damage(dmg, .8, { p, quiet: 1 }); this.combo++; this.comboT = 2.4; g.stats.maxCombo = Math.max(g.stats.maxCombo, this.combo); g.ui.combo(this.combo); } if (last) { const m = X(q.x, BY(2.6), q.z); F.petals(m, 60, 16, 1.4); F.burst(m, o.r || 5, c[0], .36, .9); F.shock(m, 12, .036, .55); F.sparks(m, 44, { v: [6, 20], L: [.4, 1] }); g.shake(.4); g.glare(1.1); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; F.pillar(X(q.x + Math.cos(a) * BR(3.2), 0, q.z + Math.sin(a) * BR(3.2)), { r: .4, h: rnd(5, 8), c: c[k % 2], dur: .6, delay: k * .02, k: .8 }); } } });
  }
  // 二十手目「千鈴万華」の着弾
  grand(c) {
    const g = this.g, F = g.fx, s = Math.sin(this.face), k = Math.cos(this.face), at = (f, y = 0, q = 0) => X(this.pos.x + s * f + k * q, y, this.pos.z + k * f - s * q), p = at(2.4); g.split(.07, .9); SB.se.slam(1); SB.se.toll(.8); SB.se.cuthit(0, 1); SB.audio.play('churchH', { gain: .6, rev: 1 }); for (let i = 0; i < 7; i++) g.after(i * .05, () => SB.audio.chime(i, .4, 1));
    F.crack(p, 8, 1.6, '#ffb04a'); F.crack(at(5), 6, 1.4, '#ff7fa6'); F.debris(p, 24, 12, .3); F.snowBurst(p, 1.4, 30, 15); F.wave({ p, r0: .6, speed: 30, max: 15, w: .8, c: '#ffc48a', k: 1.8, wall: 2 }); F.shock(at(2.4, 1), 20, .055, .8); F.sphere(at(2.4, 1.4), 8, '#ffe0c0', .6, 1.2); F.burst(at(2.6, 1.8), 7, c[0], .42, .6); F.sparks(at(2.4, .5), 110, { j: .8, up: 1.4, c: ['#ffffff', '#ffd9a0', c[0]], v: [8, 26], L: [.4, 1.3], s: [.07, .17] }); F.petals(at(2.4, 1.4), 120, 19, 2); F.light(at(2.4, 2), '#ffd0a0', 260, .7);
    for (let i = 0; i < 9; i++) F.pillar(at(1.2 + i * 1.5), { r: .5 + i * .06, h: 6 + i * 1.3, c: i % 2 ? c[1] : c[0], dur: .8, delay: i * .028, k: .95 }); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; F.pillar(X(p.x + Math.cos(a) * 5, 0, p.z + Math.sin(a) * 5), { r: .42, h: rnd(5, 9), c: c[i % 2], dur: .8, delay: .12 + i * .02, k: .8 }); if (i % 2) F.bolt(at(2.4, .4), X(p.x + Math.cos(a) * 8, rnd(.1, 5), p.z + Math.sin(a) * 8), { c: '#ffc46a', w: .16, dur: .32, delay: i * .015 }); } g.shake(.8); g.punch(9); g.glare(1.1); g.after(.26, () => this.bloom(10, 7, .05, { r: 6.5 }));
  }
  land(A, r, i = 0) {
    const g = this.g, pw = A === ATK.h1 ? this.power || 1 : 1, big = A.bh ? A.bh[i] || 0 : A.big || 0, dm = A.dm ? A.dm[Math.min(i, A.dm.length - 1)] : A.dmg, st = A.st ? A.st[Math.min(i, A.st.length - 1)] : A.stg; this.power = 1; this.combo++; this.comboT = 2.4; g.stats.maxCombo = Math.max(g.stats.maxCombo, this.combo); g.ui.combo(this.combo);
    const dir = X(Math.sin(this.face + rnd(-.8, .8)), .4, Math.cos(this.face + rnd(-.8, .8))); if (A.ni) { g.paT = g.rt || 0; g.paK = .2; } else g.fx.hit(r.p, dir, 1 + big * .5, this.tier); if (big) { g.fx.shock(r.p, 5 + big * 3, .016 + big * .012, .38); if (!A.ni) g.glare(.5 + big * .5); g.fx.fire(r.p, 4 * big, { c: ['#ff2f6a', '#ff5a7a'], v: [3, 8], s: [.45, .9], rise: 1, L: [.16, .36] }); } if (big > 1 && !A.ni) g.impact(.9, .045); SB.se.hit(this.combo % 7, 1 + big * .4); g.stop(big ? .075 + big * .03 : A.hs || .04); g.shake(A.ni ? .12 : big ? .22 + big * .12 : .10);
    this.addReso((big ? 3 : A.hit.length > 2 ? .7 : 1.5) * g.diff.reso); g.boss.damage(dm * pw * (1 + Math.min(.25, this.combo * .008)), st * pw, r); if (big > 1) { g.post.u.radial.value = A.ni ? .04 : .12; g.centerOn(r.p); g.fx.lines = 1.1; }
  }
  collide() {
    const p = this.pos, R = 21.6, d = Math.hypot(p.x, p.z); if (d > R && !this.free3d) { p.x *= R / d; p.z *= R / d; }
    const b = this.g.boss; if (b.alive && b.solid && this.state !== 'scene') { const dx = p.x - b.pos.x, dz = p.z - b.pos.z, l = Math.hypot(dx, dz) || .01, m = b.rad + .35; if (l < m) { p.x = b.pos.x + dx / l * m; p.z = b.pos.z + dz / l * m; } }
  }
  // 走り・歩き・構え
  loco(dt) {
    const R = this.rig, sp = this.vel.length(), k = clamp(sp / 7.4), t = this.g.time, war = this.g.state === 'battle' || this.g.state === 'ult', md = sp > 4 ? 'run' : sp > .35 ? 'walk' : 'idle';
    if (md !== this.md) { this.md = md; if (R.bt > .05) R.snapshot(md === 'idle' ? .18 : .12); this.lf = this.face; }
    const turn = angDiff(this.lf === undefined ? this.face : this.lf, this.face) / Math.max(dt, .004); this.lf = this.face; if (!dt) this.lf = this.face; this.bank = damp(this.bank || 0, md === 'run' ? clamp(turn * -1.8, -14, 14) : 0, 10, dt);
    if (md === 'run') {
      this.phase = (this.phase + dt / R.gaitT(sp)) % 1; R.clip('run', (this.phase + PH.run) * .6667, 1, R.tq); R.gait(R.tq, sp, this.phase); this.trailArm(1);
      const s = Math.floor(this.phase * 2); if (s !== this.stp) { this.stp = s; this.g.fx.emit({ p: this.pos, n: 3, j: .2, c: ['#cfe0de', '#aebfbd'], v: [.3, 1.2], up: .5, L: [.3, .6], s: [.18, .4], e: 2, a: .35, T: T.SMOKE }); SB.audio.play('noise', { f: 900, dur: .05, gain: .07, rev: .1, rate: rnd(.8, 1.2) }); }
      this.cur = { ...BASE, wy: -150, hy: .72 }; this.cur.lean = 5 * k; this.cur.roll = this.bank;
    } else if (md === 'walk') { this.phase = (this.phase + dt / R.gaitT(sp)) % 1; R.clip('walk', (this.phase + PH.walk) * 1.0667, 1, R.tq); R.gait(R.tq, sp, this.phase); this.trailArm(1, -.30, -.80, .42); this.cur = { ...BASE }; }
    else if (war) { this.cur = { ...POSE.guard }; const b = Math.sin(t * 2.6); this.cur.hy += b * .006; this.cur.cp += Math.sin(t * 2.6 + .4) * 1.4; this.cur.wp += Math.sin(t * 2.6 - .5) * 1.6; this.cur.ly += b * .008; R.pose(this.cur, R.tq); }
    else { R.clip('slash', .1, 0, R.tq); const i = R.i, b = Math.sin(t * 1.7); R.tq[i.Chest].multiply(_q.setFromEuler(_eu.set(b * .018, 0, 0))); R.tq[i.Head].multiply(_q.setFromEuler(_eu.set((this.look ? this.look.x : 0) - b * .010, this.look ? this.look.y : 0, this.look ? this.look.z : 0))); R.tq.hip.y += b * .002; this.cur = { ...BASE }; }
  }
  trailArm(k, x = -.42, y = -.42, z = -.80) { this.rig.aim(this.rig.tq, X(x, y, z).normalize(), k); } // 歩き・走りのあいだ剣先を後ろへ流す (体から見た向き)
  solve(dt, lift) {
    const R = this.rig, c = this.cur, g = this.g, q = this.rq.setFromEuler(_eu.set(0, this.face, 0)); _q2.setFromEuler(_eu.set((c.lean || 0) * D2R, (c.spin || 0) * D2R, (c.roll || 0) * D2R, 'YXZ')); if (this.rPend) { this.rPend = false; this.rT = 0; this.rOff = Q().copy(this.rl || _q2).multiply(_q.copy(_q2).invert()); this.lOff = (this.ly0 || 0) - (lift || 0); } this.rT += dt; const rk = 1 - smooth(0, this.rD || .14, this.rT); if (rk > 0 && this.rOff) { _q.set(0, 0, 0, 1).slerp(this.rOff, rk); _q2.premultiply(_q); lift = (lift || 0) + this.lOff * rk; } this.rl = (this.rl || Q()).copy(_q2); this.ly0 = lift || 0;
    // 加速・減速で体が傾く
    { const v = this.vel, pv = this.pv || (this.pv = v.clone()), L = this.ln || (this.ln = { x: 0, z: 0, vx: 0, vz: 0 }), id = 1 / Math.max(dt, .004), ax = (v.x - pv.x) * id, az = (v.z - pv.z) * id, s = Math.sin(this.face), k = Math.cos(this.face), on = st_free[this.state] ? 1 : .35; pv.copy(v); const tx = clamp((ax * s + az * k) * .24, -15, 15) * on, tz = clamp((ax * k - az * s) * -.20, -13, 13) * on, n = Math.max(1, Math.ceil(dt / .009)), h = dt / n; for (let i = 0; i < n; i++) { L.vx += ((tx - L.x) * 130 - L.vx * 14) * h; L.x += L.vx * h; L.vz += ((tz - L.z) * 130 - L.vz * 14) * h; L.z += L.vz * h; } q.multiply(_q.setFromEuler(_eu.set(L.x * D2R, 0, L.z * D2R, 'YXZ'))); }
    const p = _p.copy(this.pos); p.y += (lift || 0); if (this.state === 'atk' && lift > .2) { const k = smooth(.2, .8, lift) * .98; _a.set(0, k, 0).applyQuaternion(_q2); p.add(_b.set(0, k, 0).sub(_a).applyQuaternion(q)); } q.multiply(_q2); const tt = g.time; // 空中では腰を軸に回る
    // 目線
    { const sl = this.state, tg = this.gz || (this.gz = { k: 0, d: X(0, 0, 1) }), b = g.boss; let w = 0; if (b.alive && b.head && g.state !== 'title' && !(sl === 'scene' && g.state === 'cut')) { w = sl === 'free' || sl === 'charge' ? .75 : sl === 'atk' ? .45 : sl === 'ring' ? .6 : sl === 'dodge' ? .35 : 0; if (this.vel.lengthSq() > 9 && sl === 'free') w *= .45; _a.copy(b.pos).setY(BK(b.down ? 2.2 : 4.6, b.down ? 1.1 : 1.62)).sub(p).addScaledVector(UP, -1.5).normalize().applyQuaternion(_q3.copy(q).invert()); if (_a.z < -.15) w = 0; tg.d.lerp(_a, 1 - Math.exp(-14 * dt)).normalize(); } tg.k = damp(tg.k, w, 9, dt); R.gaze(R.tq, tg.d, tg.k); }
    _w.set(4 + Math.sin(tt * .7) * 2.5 + Math.sin(tt * 2.3) * 1.5, .3, 1.8 + Math.sin(tt * 1.1) * 1.6); if (st_calm(this.state)) _w.multiplyScalar(this.g.windK || 1); R.solve(dt, p, q, _w, this.footing(lift || 0)); R.root.updateMatrixWorld(true);
    // 剣先
    const si = R.i.Sword_R, sw = R.bones[si].matrixWorld; const nb = X(0, .10, 0).applyMatrix4(sw), nt = X(0, R.blade * (this.trailOn ? 1.6 + this.tier * .12 + (ATK[this.atk] && ATK[this.atk].big ? .45 : 0) : 1), 0).applyMatrix4(sw);
    if (this.trailOn && this.pTip && this.pTrail) { const F = g.fx, A = ATK[this.atk]; F.trail.life = .20 + (A && A.big ? .08 : 0) + this.tier * .015; { const q = F.trail.U.c2.value.set((A && A.far ? SB.FC : TC)[this.tier][0]); q.g *= q.g < .5 ? .5 : 1; q.b *= .75; } const c0 = X(this.pLast.x, this.pLast.y + 1.25, this.pLast.z), c1 = X(p.x, p.y + 1.25, p.z), n = 8; const arc = (a, b, k) => { const u = a.clone().sub(c0), v = b.clone().sub(c1), lu = u.length(), lv = v.length(); u.normalize(); v.normalize(); _q.setFromUnitVectors(u, v); _q2.set(0, 0, 0, 1).slerp(_q, k); return u.applyQuaternion(_q2).multiplyScalar(lerp(lu, lv, k)).add(X().lerpVectors(c0, c1, k)); }; for (let i = 1; i <= n; i++) F.trail.push(arc(this.pBase, nb, i / n), arc(this.pTip, nt, i / n), F.now - dt * (1 - i / n)); }
    this.pTrail = this.trailOn; this.pBase = nb.clone(); this.pTip = nt.clone(); this.pLast = p.clone(); this.tipW.set(0, R.blade, 0).applyMatrix4(sw); this.baseW.copy(nb);
    // 光
    const full = this.reso >= 100 ? 1 : 0, gl = this.state === 'charge' ? .25 + this.lv * .45 : this.state === 'ult' ? (!this.ph ? .10 : this.ph === 3 ? .5 : 1.6) : this.counter > 0 ? .8 : 0; this.glowK = damp(this.glowK, Math.max(gl, full * (.32 + .18 * Math.sin(tt * 4)), this.trailOn ? .55 : 0), 12, dt); { const w = [[1.1, .28, .50], [1.25, .24, .50], [1.5, .26, .32], [1.6, .85, .35]][this.tier], q = this.glowK = Math.max(this.glowK, this.tier * .16); R.bladeGlow.setRGB(w[0] * q, w[1] * q, w[2] * q); } this.wLight.position.lerpVectors(nb, this.tipW, .5); this.wLight.intensity = this.glowK * 4;
    const gc = SB.glow.uGlow.value, dk = this.state === 'dodge' ? .34 : this.inv > 0 && this.state === 'free' ? .22 * (.5 + .5 * Math.sin(tt * 30)) : 0; gc.setRGB(damp(gc.r, dk, 14, dt), damp(gc.g, dk * .42, 14, dt), damp(gc.b, dk * .62, 14, dt));
    // 手を離れた剣と、姿を消すあいだ
    { const A = this.state === 'atk' ? ATK[this.atk] : 0, on = q => !!q && this.t > q[0] && this.t < q[1], hs = !!A && on(A.hid), gn = !!A && on(A.gone); if (hs !== !!this.hs) { this.hs = hs; for (const o of R.root.children) if (o.geometry === R.geos.sword) o.visible = !hs; } if (gn !== !!this.gn) { this.gn = gn; R.root.visible = !gn; } }
    // 表情とまばたき
    this.bl = (this.bl === undefined ? 2 : this.bl) - dt; if (this.bl < 0) this.bl = rnd(1.8, 5); const s = this.state, E = { Blink: this.bl < .13 ? 1 : 0, Joy: 0, Smile: 0, Mouth_A: 0, Mouth_O: 0 }; if (s === 'atk' && this.t < .35) E.Mouth_A = .45; if (s === 'atk' && this.atk === 'l20') { E.Mouth_A = this.t > .72 && this.t < 1.15 ? .85 : 0; E.Blink = this.t > .16 && this.t < .42 ? 1 : 0; } if (s === 'atk' && this.atk === 'l12' && this.t > .66) { E.Blink = 1; E.Mouth_A = 0; } if (s === 'atk' && ATK[this.atk].em) Object.assign(E, { Mouth_A: 0 }, ATK[this.atk].em(this.t)); if (s === 'hurt' || s === 'down') { E.Blink = 1; E.Mouth_A = .5; } if (s === 'dead') E.Blink = 1; if (s === 'heal') { E.Blink = 1; E.Smile = .6; } if (s === 'ult') { const q = this.t; if (!this.ph) E.Blink = q < .24 ? 1 : q < .60 ? .14 : 0; else if (this.ph === 2) E.Mouth_A = q > 1.70 ? .85 : 0; else if (this.ph === 3) { E.Blink = q > .62 ? 1 : 0; } else if (this.ph === 4) { E.Mouth_A = q > .30 && q < 1.3 ? .8 : 0; E.Blink = 0; } else E.Blink = 0; } if (this.mood) Object.assign(E, this.mood, this.mood.Joy ? { Blink: 0 } : {});
    for (const n in E) { this.expr[n] = damp(this.expr[n] || 0, E[n], n === 'Blink' ? 38 : 16, dt); R.morph(n, this.expr[n]); }
    for (const h of this.ghosts) if (h.g.visible) { h.t += dt; h.m.uniforms.a.value = Math.max(0, 1 - h.t / h.L) * h.K; if (h.t > h.L) h.g.visible = false; }
  }
}
const _p = X(), _w = X(), st_calm = s => s === 'scene', st_free = { free: 1, scene: 1, charge: 1 };
// 斬撃の弧・突きの光・出来事を、時刻順の一列にまとめる
SB.tl = A => { const L = []; for (const c of A.cut || []) L.push([c.t, (h, g, F, col) => { const y = c.y + (h.ly0 || 0), p = X(h.pos.x, y, h.pos.z), dt = (g.rt || 0) - (g.arT === undefined ? -9 : g.arT), ak = dt < 0 ? 1 : clamp(.45 + dt * 1.1, .5, 1); g.arT = g.rt || 0; const o = { r: c.r * (1 + h.tier * .06), span: c.span, tilt: c.tilt, dir: c.dir, dur: c.dur, k: (c.k || 1) * ak, w: c.w, v: c.v, c: col[0] }; F.arc(p, h.face, o); if (!c.v) F.arc(X(p.x, p.y - .06, p.z), h.face, { ...o, r: o.r * 1.16, c: col[1], k: o.k * .45, delay: .035, tilt: c.tilt + .05 }); SB.se.swing(A.big && c === A.cut[0] ? 1 : 0); F.petals(X(p.x + Math.sin(h.face), y, p.z + Math.cos(h.face)), 6, 7, .8); if (y < 1.6) F.snowBurst(h.pos, .5, 5, 5); }]);
  for (const [t, s, y, m = 1] of A.stab || []) L.push([t, (h, g, F, col) => { const a = h.face, q = (f, e = 0) => X(h.pos.x + Math.sin(a) * f + Math.cos(a) * (s + e), y, h.pos.z + Math.cos(a) * f - Math.sin(a) * (s + e)); F.bolt(q(.7), q(4.4 * m), { c: col[0], w: .30 * m, dur: .24, j: 0, k: 1.1 }); F.bolt(q(.5, .12), q(3.4 * m, .3), { c: col[1], w: .09, dur: .2, j: 0, delay: .02, k: .8 }); F.bolt(q(.5, -.12), q(3.4 * m, -.3), { c: col[1], w: .09, dur: .2, j: 0, delay: .03, k: .8 }); F.sparks(q(2.2), 14 * m, { d: X(Math.sin(a), .1, Math.cos(a)), dv: [6, 16], v: [1, 4] }); F.shock(q(2.6), 3.4 * m, .016, .26); F.petals(q(1.6), 7, 7, .4); SB.se.swing(0); }]);
  for (const e of A.ev || []) L.push(e); return L.length ? L.sort((a, b) => a[0] - b[0]) : null; };
SB.Hero = Hero; SB.POSE = POSE; SB.ATK = ATK; KEYS.pierceOutH = KEYS.pierceOut.map(k => k.lift ? { ...k, lift: k.lift * .34 } : k); SB.HKEYS = KEYS; SB.POSE_BASE = BASE;
}
