'use strict';
// 共通の数学・乱数・ジオメトリ補助
window.SB = {};
// 文字にしてあるデータを元へ戻す(一文字ずつ関数を呼ぶ書き方より、ずっと速い)
SB.b64 = s => { const t = atob(s), n = t.length, u = new Uint8Array(n); for (let i = 0; i < n; i++) u[i] = t.charCodeAt(i); return u; };
const V3 = THREE.Vector3;
const TAU = Math.PI * 2;
const D2R = Math.PI / 180;
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const angDiff = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const pick = a => a[Math.random() * a.length | 0];
// 相手の大きさ: 巨人は 1、人の大きさの相手は 1 より小さい。技が当たる高さ BY と、まわりに広がる幅 BR を体に合わせる
const BS = SB.bs = { k: 1 }, BY = y => BS.k === 1 ? y : y * .42, BR = r => BS.k === 1 ? r : Math.sign(r) * (Math.abs(r) < 2.5 ? Math.abs(r) * .34 : .85 + (Math.abs(r) - 2.5) * .6), BK = (a, b) => BS.k === 1 ? a : b;
const Ease = {
  lin: t => t,
  in: t => t * t * t,
  in2: t => t * t,
  out: t => 1 - Math.pow(1 - t, 3),
  out2: t => 1 - (1 - t) * (1 - t),
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  expo: t => t >= 1 ? 1 : 1 - Math.pow(2, -10 * t),
};
// 決定的な乱数(背景の配置用)
function seeded(s) { return () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

function canvasTex(w, h, draw, opt = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (opt.srgb !== false) t.colorSpace = THREE.SRGBColorSpace;
  if (opt.repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
  t.anisotropy = opt.aniso || 4;
  return t;
}

// 太さの変わる管(髪・角・枝・指)
function tubeGeo(pts, radii, seg = 8, flat = 1, div = 0) {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => p.isVector3 ? p : new V3(...p)));
  const n = div || (pts.length - 1) * 4;
  const fr = curve.computeFrenetFrames(n, false);
  const pos = [], nor = [], uv = [], idx = [];
  const P = new V3(), N = new V3();
  for (let i = 0; i <= n; i++) {
    const t = i / n; curve.getPointAt(t, P);
    const f = t * (radii.length - 1), a = Math.floor(f), r = lerp(radii[a], radii[Math.min(a + 1, radii.length - 1)], f - a);
    for (let j = 0; j <= seg; j++) {
      const an = j / seg * TAU, c = Math.cos(an), s = Math.sin(an);
      N.set(0, 0, 0).addScaledVector(fr.normals[i], c * flat).addScaledVector(fr.binormals[i], s);
      pos.push(P.x + N.x * r, P.y + N.y * r, P.z + N.z * r);
      N.set(0, 0, 0).addScaledVector(fr.normals[i], c).addScaledVector(fr.binormals[i], s * flat).normalize();
      nor.push(N.x, N.y, N.z); uv.push(j / seg, t);
    }
  }
  for (let i = 0; i < n; i++) for (let j = 0; j < seg; j++) {
    const a = i * (seg + 1) + j, b = a + seg + 1;
    idx.push(a, a + 1, b, b, a + 1, b + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  // 法線の向きを確かめ、裏返っていれば面を反転
  const A = new V3(pos[0], pos[1], pos[2]), B = new V3(pos[3], pos[4], pos[5]), C = new V3().fromArray(pos, (seg + 1) * 3);
  const fn = B.sub(A).cross(C.sub(A));
  if (fn.dot(new V3(nor[0], nor[1], nor[2])) < 0) for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
  g.setIndex(idx);
  return g;
}

// 複数ジオメトリの結合(色は頂点カラーとして焼く)
function mergeGeos(list) {
  let vc = 0, ic = 0;
  for (const it of list) { const g = it.g; vc += g.attributes.position.count; ic += g.index ? g.index.count : g.attributes.position.count; }
  const pos = new Float32Array(vc * 3), nor = new Float32Array(vc * 3), uv = new Float32Array(vc * 2), col = new Float32Array(vc * 3), idx = new Uint32Array(ic);
  let vo = 0, io = 0; const v = new V3(), nm = new THREE.Matrix3(), c = new THREE.Color();
  for (const it of list) {
    const g = it.g, m = it.m || new THREE.Matrix4(), p = g.attributes.position, n = g.attributes.normal, u = g.attributes.uv;
    nm.getNormalMatrix(m); c.set(it.c === undefined ? 0xffffff : it.c);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(m); pos.set([v.x, v.y, v.z], (vo + i) * 3);
      v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize(); nor.set([v.x, v.y, v.z], (vo + i) * 3);
      if (u) uv.set([u.getX(i), u.getY(i)], (vo + i) * 2);
      const k = it.cf ? it.cf(pos[(vo + i) * 3], pos[(vo + i) * 3 + 1], pos[(vo + i) * 3 + 2], nor[(vo + i) * 3 + 1]) : null;
      if (k) c.setRGB(k[0], k[1], k[2]);
      col.set([c.r, c.g, c.b], (vo + i) * 3);
    }
    const flip = m.determinant() < 0;
    if (g.index) for (let i = 0; i < g.index.count; i++) idx[io + i] = g.index.getX(i) + vo; else for (let i = 0; i < p.count; i++) idx[io + i] = i + vo;
    const cnt = g.index ? g.index.count : p.count;
    if (flip) for (let i = 0; i < cnt; i += 3) { const t = idx[io + i]; idx[io + i] = idx[io + i + 1]; idx[io + i + 1] = t; }
    vo += p.count; io += cnt;
  }
  const o = new THREE.BufferGeometry();
  o.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  o.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  o.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  o.setAttribute('color', new THREE.BufferAttribute(col, 3));
  o.setIndex(new THREE.BufferAttribute(idx, 1));
  return o;
}
const M4 = (x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) =>
  new THREE.Matrix4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new V3(sx, sy, sz));
const latheGeo = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg);

// GLSL ノイズ
const NOISE = `
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+7.1;a*=.5;}return s;}
`;
