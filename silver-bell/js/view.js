'use strict';
// カメラの切り替え(一人用と4人バトルで共通)
//   自動 = もとからのカメラ。後ろ・引き・横・前 = 主人公と相手の両方が入る所から、いつも同じ向きで写す
//   奥義やとどめなど、決まった絵で見せる場面(g.cs)は、どの見え方でも変えない
{
const L = SB.VIEWS = [['auto', '自動'], ['back', '後ろ'], ['wide', '引き'], ['side', '横'], ['front', '前']];
// az 本人の背中側から何度まわるか(90 真横、180 正面)、azf 離れているときの分 / d 離れる長さ + dD×二人の間 / h カメラの高さ / k 見る所(0 本人 1 相手) / y 見る高さ / f 画角 / wb 相手の半幅(小さくすると、相手は半分だけ入ればよい)
const T = {
  man: { back: { az: 17, d: 4.3, dD: .42, h: 1.95, k: .34, y: 1.12, f: 48 }, wide: { az: 26, d: 8.6, dD: .55, h: 4.7, k: .42, y: .85, f: 48 }, side: { az: 90, d: 4.6, dD: .30, h: 1.55, k: .46, y: 1.10, f: 44 }, front: { az: 146, azf: 112, d: 3.9, dD: .30, h: 1.60, k: .32, y: 1.10, f: 44 }, wb: .75 },
  big: { back: { az: 16, d: 5.6, dD: .46, h: 2.9, k: .34, y: 2.3, f: 54 }, wide: { az: 26, d: 12, dD: .55, h: 6.8, k: .46, y: 2.2, f: 54 }, side: { az: 90, d: 10.2, dD: .30, h: 2.8, k: .46, y: 2.9, f: 52 }, front: { az: 114, azf: 102, d: 5.4, dD: .16, h: 1.9, k: .12, y: 1.55, f: 52, wb: -.6 }, wb: 2.8 },
  four: { back: { az: 15, d: 9.0, dD: .34, h: 3.5, k: .34, y: 2.3, f: 48 }, wide: { az: 34, d: 16, dD: .40, h: 8.2, k: .46, y: 2.0, f: 48 }, side: { az: 90, d: 12.5, dD: .30, h: 3.0, k: .46, y: 3.0, f: 46 }, front: { az: 110, azf: 100, d: 7.2, dD: .18, h: 2.1, k: .14, y: 1.7, f: 46, wb: -.4 }, wb: 2.8 },
};
class View {
  constructor(g, key) { this.g = g; this.key = key; let k = null; try { k = JSON.parse(localStorage.getItem(key)); } catch (e) {} this.k = L.some(q => q[0] === k) ? k : 'auto'; this.rest(); this.c = undefined; this.s = 1; this.tr = 0; }
  get on() { return this.k !== 'auto'; }
  get name() { return L.find(q => q[0] === this.k)[1]; }
  rest() { this.oy = this.up = 0; this.zoom = 1; this.hold = 0; } // oy・up・zoom: 指や右スティック、ホイールで動かした分
  set(k) { if (!L.some(q => q[0] === k) || k === this.k) return; this.k = k; this.rest(); this.sw = 1; try { localStorage.setItem(this.key, JSON.stringify(k)); } catch (e) {} this.show(); }
  next(d = 1) { const i = L.findIndex(q => q[0] === this.k); SB.audio.init(); SB.se.ui(0); this.set(L[(i + d + L.length) % L.length][0]); }
  turn(x, y) { this.oy = clamp(this.oy - x, -2.6, 2.6); this.up = clamp(this.up + y, -.8, 5); }
  zoomBy(d) { this.zoom = clamp(this.zoom * Math.exp(d), .75, 1.6); }
  // 毎コマ。o: h 本人 b 相手 p カメラの置き場所 l 見る所 f 画角(どれも自動の分)、cp cl いまの場所、asp 縦横比、snap すぐに切り替える、kind 大きさの組、wide 大技で引く分、own 自動でも指の分を自分で足しているか
  // 返すのは画角。p と l は書きかえる
  step(dt, o) {
    const { h, b, p, l, cp, cl } = o; this.oy = damp(this.oy, 0, this.hold ? 0 : .6, dt); if (Math.abs(this.oy) < .002 && !this.hold) this.oy = 0;
    if (!this.on) {
      if (this.sw) { this.sw = 0; this.tr = o.snap ? 0 : angDiff(Math.atan2(p.x - l.x, p.z - l.z), Math.atan2(cp.x - cl.x, cp.z - cl.z)); } this.tr = o.snap ? 0 : this.ease(this.tr, dt); this.c = undefined;
      const a = this.tr + (o.own ? 0 : this.oy), z = this.zoom; if (a || z !== 1 || !o.own && this.up) { const x = p.x - l.x, y = p.z - l.z, s = Math.sin(a), c = Math.cos(a); p.x = l.x + (x * c + y * s) * z; p.z = l.z + (y * c - x * s) * z; if (!o.own) p.y = Math.max(1.2, l.y + (p.y - l.y) * z + this.up); this.keep(o, p); }
      return o.f;
    }
    const V = T[o.kind], q = V[this.k], dx = b.x - h.x, dz = b.z - h.z, D = Math.hypot(dx, dz), ax = D > .5 || this.ax === undefined ? Math.atan2(dx, dz) : this.ax; this.ax = ax; const tall = clamp((1.35 - o.asp) / .8), z = this.zoom, f = q.f + 8 * tall, k = q.k, mx = lerp(h.x, b.x, k), mz = lerp(h.z, b.z, k);
    // 左右は、いま写している側に近いほうを選ぶ(相手の向こうへ抜けても、画面がぐるりと回らない)
    const az = lerp(q.az, q.azf || q.az, clamp((D - 2) / 6)) * (this.k === 'side' ? 1 - .42 * tall : 1) * D2R, want = s => ax + Math.PI - s * az, off = s => Math.abs(angDiff(this.c, want(s)));
    if (o.snap) { this.c = want(this.s); this.sw = 0; } else { if (this.c === undefined || this.sw) { this.c = Math.atan2(cp.x - mx, cp.z - mz); this.sw = 0; this.s = off(1) <= off(-1) ? 1 : -1; } if (off(-this.s) < off(this.s) - .5) this.s = -this.s; const e = angDiff(this.c, want(this.s)); this.c += clamp(e * (1 - Math.exp(-4.5 * dt)) * clamp((D - .3) / 2, .25, 1), -3.2 * dt, 3.2 * dt); }
    // 二人とも画面の幅に入るところまで離れる
    const a = this.c + this.oy, sx = Math.sin(a), sz = Math.cos(a), tn = Math.tan(f * D2R / 2) * o.asp * .9; let d = q.d + q.dD * D + (o.wide || 0) * (o.kind === 'man' ? 1.4 : 3); for (const [r, w] of [[h, .8], [b, q.wb === undefined ? V.wb : q.wb]]) { const rx = r.x - mx, rz = r.z - mz; d = Math.max(d, (Math.abs(rx * sz - rz * sx) + w) / tn + rx * sx + rz * sz); } d = Math.min(d, (o.kind === 'man' ? 15 : 24)) * z;
    p.set(mx + sx * d, Math.max(1.2, q.y + (q.h - q.y) * z + tall * (o.kind === 'man' ? .5 : 1.4) + (o.wide || 0) * .8 + this.up), mz + sz * d); l.set(mx, q.y - tall * (o.kind === 'man' ? .3 : .9), mz); this.keep(o, p);
    // 大きく離れて二人とも入りきらないときは、本人のほうを見る
    { const x = l.x - p.x, z = l.z - p.z, e = angDiff(Math.atan2(x, z), Math.atan2(h.x - p.x, h.z - p.z)), m = Math.atan(tn * .82), t = e - clamp(e, -m, m); if (t) { const c = Math.cos(t), s = Math.sin(t); l.x = p.x + x * c + z * s; l.z = p.z + z * c - x * s; } } return f;
  }
  ease(v, dt) { const n = v - clamp(v * (1 - Math.exp(-4.5 * dt)), -3.2 * dt, 3.2 * dt); return Math.abs(n) < .003 ? 0 : n; }
  // 壁の外と、相手の体の中へは入らない
  keep(o, p) { const b = o.b, w = o.wall, L = Math.hypot(p.x, p.z); if (L > w) { p.x *= w / L; p.z *= w / L; p.y += (L - w) * .3; } if (!o.alive) return; const x = p.x - b.x, z = p.z - b.z, d = Math.hypot(x, z) || .01; if (d < o.near) { p.x = b.x + x / d * o.near; p.z = b.z + z / d * o.near; p.y += (o.near - d) * .4; } }
  // 移動の向き: 見えている向きに合わせる。自動で指の分も無いときは、もとの向き y のまま
  yaw(y) { const g = this.g; if (this.on) return Math.atan2(g.cl.x - g.cp.x, g.cl.z - g.cp.z); return y + this.tr + this.oy; }
  // ── ボタン・キー・指 ── btn: 押すと次の見え方になるボタン、play: 切り替えてよいときか
  bind(btn, html, play) {
    this.btn = btn; this.html = html; this.sel = document.querySelector('#v-cam'); const g = this.g, back = () => document.querySelector('#view').focus({ preventScroll: true });
    btn.addEventListener('click', e => { e.stopPropagation(); this.next(); back(); }); if (this.sel) { for (const [k, n] of L) this.sel.append(new Option(n, k)); this.sel.addEventListener('input', e => { e.stopPropagation(); this.set(this.sel.value); }); }
    addEventListener('keydown', e => { if (e.code !== 'KeyC' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || g.paused || !play() || document.querySelector('dialog[open]')) return; e.preventDefault(); this.next(e.shiftKey ? -1 : 1); });
    // 指: 何もない所を引くと、見まわせる
    const cv = document.querySelector('#view'); let id = null, x = 0, y = 0; const end = e => { if (e.pointerId === id) { id = null; this.hold = 0; } }; cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || id !== null || !play() || g.paused) return; id = e.pointerId; x = e.clientX; y = e.clientY; this.hold = 1; try { cv.setPointerCapture(id); } catch (e) {} });
    cv.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const m = Math.min(innerWidth, innerHeight); this.turn((e.clientX - x) / m * 2.6, (e.clientY - y) / m * 4); x = e.clientX; y = e.clientY; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, end); this.show();
  }
  show() { if (this.btn) this.btn.innerHTML = this.html(this.name); if (this.sel) this.sel.value = this.k; }
  // ゲームパッドの右スティックで見まわす
  pad(rx, ry, dt) { if (Math.hypot(rx, ry) > .2) { this.hold = 2; this.turn(rx * dt * 2.2, ry * dt * 3); } else if (this.hold === 2) this.hold = 0; }
}
SB.View = View;
}
