'use strict';
// カメラの切り替え(一人用と4人バトルで共通)
//   自動 = もとからのカメラ。後ろ・引き・横・前 = 主人公と相手の両方が入る所から、いつも同じ向きで写す
//   ロックを外す = どの見え方でも、カメラが相手を追うのをやめて、本人のまわりを自由に見まわす(攻撃は、いままでどおり近くの相手へ向く)
//   ズーム = どの見え方でも、近さを変えられる
//   奥義やとどめなど、決まった絵で見せる場面(g.cs)は、どの見え方でも変えない
{
const L = SB.VIEWS = [['auto', '自動'], ['back', '後ろ'], ['wide', '引き'], ['side', '横'], ['front', '前']];
// az 本人の背中側から何度まわるか(90 真横、180 正面)、azf 離れているときの分 / d 離れる長さ + dD×二人の間 / h カメラの高さ / k 見る所(0 本人 1 相手) / y 見る高さ / f 画角 / wb 相手の半幅(小さくすると、相手は半分だけ入ればよい)
const T = {
  man: { back: { az: 17, d: 4.3, dD: .42, h: 1.95, k: .34, y: 1.12, f: 48 }, wide: { az: 26, d: 8.6, dD: .55, h: 4.7, k: .42, y: .85, f: 48 }, side: { az: 90, d: 4.6, dD: .30, h: 1.55, k: .46, y: 1.10, f: 44 }, front: { az: 146, azf: 112, d: 3.9, dD: .30, h: 1.60, k: .32, y: 1.10, f: 44 }, wb: .75 },
  big: { back: { az: 16, d: 5.6, dD: .46, h: 2.9, k: .34, y: 2.3, f: 54 }, wide: { az: 26, d: 12, dD: .55, h: 6.8, k: .46, y: 2.2, f: 54 }, side: { az: 90, d: 10.2, dD: .30, h: 2.8, k: .46, y: 2.9, f: 52 }, front: { az: 114, azf: 102, d: 5.4, dD: .16, h: 1.9, k: .12, y: 1.55, f: 52, wb: -.6 }, wb: 2.8 },
  four: { back: { az: 15, d: 9.0, dD: .34, h: 3.5, k: .34, y: 2.3, f: 48 }, wide: { az: 34, d: 16, dD: .40, h: 8.2, k: .46, y: 2.0, f: 48 }, side: { az: 90, d: 12.5, dD: .30, h: 3.0, k: .46, y: 3.0, f: 46 }, front: { az: 110, azf: 100, d: 7.2, dD: .18, h: 2.1, k: .14, y: 1.7, f: 46, wb: -.4 }, wb: 2.8 },
};
// ロックを外したとき: d 本人から離れる長さ / y 見る高さ / f 画角 / p はじめの見下ろし(ラジアン)
const FR = { man: { d: 4.7, y: 1.16, f: 48, p: .20 }, big: { d: 7.0, y: 1.75, f: 54, p: .17 }, four: { d: 9.4, y: 1.75, f: 48, p: .20 } }, PL = -.42, PH = 1.1, ZL = .6, ZH = 1.7, ZS = [1, 1.4, .7]; // ZS ボタンを押すたびの大きさ
const CSS = '#offar{position:absolute;top:42%;display:flex;align-items:center;gap:7px;padding:8px 12px;font-weight:700;font-size:15px;line-height:1;background:#12090fb8;color:#fff;pointer-events:none;transition:opacity .15s;text-shadow:none}#offar.l{left:max(14px,env(safe-area-inset-left))}#offar.r{right:max(14px,env(safe-area-inset-right));flex-direction:row-reverse}#offar i{width:0;height:0;border:8px solid transparent;border-left:0;border-right:11px solid #ff8f7a}#offar.r i{transform:scaleX(-1)}#camtip{position:absolute;left:0;right:0;margin:0 auto;width:fit-content;top:21%;max-width:86vw;padding:9px 16px;font-weight:700;font-size:15px;line-height:1.5;text-align:center;text-wrap:balance;background:#12090fe6;color:#fff;text-shadow:none;pointer-events:none;z-index:6;opacity:0;transition:opacity .25s}#camtip.on{opacity:1}#offar[hidden]{display:none}.cine #offar,.fin #offar{opacity:0}@media(orientation:portrait){.tc #camtip{top:27.5%}}@media(orientation:landscape){.tc #offar{top:46%}.tc #offar.l{left:20%}.tc #offar.r{right:21%}.tc #camtip{top:31%}}';
class View {
  constructor(g, key) { this.g = g; this.key = key; let k = null; try { k = JSON.parse(localStorage.getItem(key)); } catch (e) {} this.k = L.some(q => q[0] === k) ? k : 'auto'; this.rest(); this.c = undefined; this.s = 1; this.tr = 0; const rd = (n, d) => { try { const v = JSON.parse(localStorage.getItem(key + n)); return v === null || v === undefined ? d : v; } catch (e) { return d; } }; this.lock = rd('.lock', 1) !== 0; this.zoom = clamp(+rd('.zoom', 1) || 1, ZL, ZH); }
  get on() { return !this.lock || this.k !== 'auto'; } // 自動のカメラから離れているか
  get name() { return L.find(q => q[0] === this.k)[1]; }
  rest() { this.oy = this.up = 0; this.hold = 0; } // oy・up: 指や右スティックで動かした分
  keepv(n, v) { try { localStorage.setItem(this.key + n, JSON.stringify(v)); } catch (e) {} }
  set(k) { if (!L.some(q => q[0] === k) || k === this.k) return; this.k = k; this.rest(); this.sw = 1; if (!this.lock) this.setLock(1); try { localStorage.setItem(this.key, JSON.stringify(k)); } catch (e) {} this.show(); }
  next(d = 1) { const i = L.findIndex(q => q[0] === this.k); SB.audio.init(); SB.se.ui(0); this.set(L[(i + d + L.length) % L.length][0]); }
  // ロックを入れる(1)・外す(0)
  setLock(v) { v = !!v; if (v === this.lock) return; this.lock = v; this.rest(); this.sw = 1; this.c = this.fy = undefined; this.keepv('.lock', v ? 1 : 0); this.show(); this.mouse(); this.tip(v ? 'ロック 入: カメラが相手を追います' : document.body.classList.contains('tc') ? 'ロック 切: 画面を引いて見まわせます' : 'ロック 切: マウスか右スティックで見まわせます'); }
  flip() { SB.audio.init(); SB.se.ui(0); this.setLock(!this.lock); }
  tip(t) { const e = this.tp; if (!e) return; e.textContent = t; e.classList.add('on'); clearTimeout(this.tpT); this.tpT = setTimeout(() => e.classList.remove('on'), 2200); }
  turn(x, y) { if (!this.lock) { if (this.fy === undefined) return; this.fy -= x; this.fp = clamp(this.fp + y * .36, PL, PH); this.rt = 1.2; return; } this.oy = clamp(this.oy - x, -2.6, 2.6); this.up = clamp(this.up + y, -.8, 5); }
  zoomBy(d) { this.setZoom(this.zoom * Math.exp(d)); }
  setZoom(z) { this.zoom = clamp(z, ZL, ZH); this.keepv('.zoom', +this.zoom.toFixed(3)); this.show(); }
  // ボタンと Z キー: ふつう → 近い → 遠い の順
  nextZoom() { SB.audio.init(); SB.se.ui(0); const p = 1 / this.zoom, i = ZS.findIndex(s => Math.abs(s - p) < .04); this.setZoom(1 / ZS[(i + 1) % ZS.length]); }
  // 毎コマ。o: h 本人 b 相手 p カメラの置き場所 l 見る所 f 画角(どれも自動の分)、cp cl いまの場所、asp 縦横比、snap すぐに切り替える、kind 大きさの組、wide 大技で引く分、own 自動でも指の分を自分で足しているか
  // 返すのは画角。p と l は書きかえる
  step(dt, o) {
    const { h, b, p, l, cp, cl } = o; this.oy = damp(this.oy, 0, this.hold ? 0 : .6, dt); if (Math.abs(this.oy) < .002 && !this.hold) this.oy = 0; this.arrow(o); { const w = !this.lock && this.play() && (!this.skip || this.skip.hidden); if (w !== this.wm) { this.wm = w; this.mouse(); } } // 勝ち負けの画面や「演出をとばす」が出ている間は、矢印を出す
   
    if (!this.lock) return this.free(dt, o);
    if (this.k === 'auto') {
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
  // ロックを外しているとき: 本人のまわりを、好きな向きから見る。見まわしていない間は、横へ歩くほうへゆっくり回る
  free(dt, o) {
    const { h, b, p, l, cp, cl } = o, q = FR[o.kind], tall = clamp((1.35 - o.asp) / .8), I = this.g.input || { x: 0 };
    if (o.snap) { this.fy = Math.atan2(h.x - b.x, h.z - b.z); this.fp = q.p; } else if (this.fy === undefined) { this.fy = Math.atan2(cp.x - cl.x, cp.z - cl.z); this.fp = clamp(Math.asin(clamp((cp.y - q.y) / (cp.distanceTo(h) || 1), -1, 1)), .02, .7); }
    this.sw = 0; this.rt = Math.max(0, (this.rt || 0) - dt); if (!this.hold && !this.rt) this.fy -= clamp(I.x || 0, -1, 1) * 1.05 * dt;
    const P = Math.max(0, this.fp), cs = Math.cos(P); let d = (q.d * (1 + .28 * tall) + (o.wide || 0) * (o.kind === 'man' ? 1.4 : 3)) * this.zoom;
    if (o.alive) { // 相手の体が本人とカメラの間に入るとき: 離れていれば手前まで寄り、近ければ体の横へまわる
      const bx = b.x - h.x, bz = b.z - h.z, D = Math.hypot(bx, bz) || .01, R = o.kind === 'man' ? .8 : 2.7, al = angDiff(Math.atan2(bx, bz), this.fy), A = Math.abs(al), nd = D > R ? Math.asin(R / D) : Math.PI / 2;
      if (A < nd && d * cs > D - R) { const n = D * Math.sin(al), rm = D * Math.cos(al) - Math.sqrt(Math.max(0, o.near * o.near - n * n)); if (rm > 2.4) d = Math.min(d, rm / cs); else this.fy += (al < 0 ? -1 : 1) * Math.min(nd - A, 3.4 * dt); }
    }
    const s = Math.sin(this.fy), c = Math.cos(this.fy); while (d > 1.8 && Math.hypot(h.x + s * cs * d, h.z + c * cs * d) > o.wall) d -= .2;
    p.set(h.x + s * cs * d, Math.max(1.2, q.y + Math.sin(P) * d + .1), h.z + c * cs * d); l.set(h.x - s * .8, q.y - tall * .25 + Math.max(0, -this.fp) * d * .8, h.z - c * .8); this.keep(o, p); return q.f + 8 * tall;
  }
  // 相手が画面の外にいるとき、いる側の端に印を出す
  arrow(o) {
    const e = this.ar; if (!e) return; let s = 0; if (!this.lock && o.alive && this.g.state === 'battle' && !this.g.cs) { const { cp, cl, b } = o, a = angDiff(Math.atan2(cl.x - cp.x, cl.z - cp.z), Math.atan2(b.x - cp.x, b.z - cp.z)), w = Math.atan(Math.tan((this.g.fov || 50) * D2R / 2) * o.asp); if (Math.abs(a) > w * .98) s = a < 0 ? 1 : -1; } if (s !== this.as) { this.as = s; e.hidden = !s; e.className = s < 0 ? 'l' : 'r'; }
  }
  // マウスで見まわす: ロックを外して戦っている間だけ、矢印をしまってマウスの動きを受ける。Esc で矢印がもどり、一時停止になる
  mouse(click) {
    // 矢印をしまえないところ(埋めこみの画面など)では nopl にして、矢印を出したまま、マウスの動きで見まわす
    const cv = this.cv, g = this.g, tc = document.body.classList.contains('tc'); if (!cv || !cv.requestPointerLock) return; const on = !this.lock && !g.paused && this.play() && (!this.skip || this.skip.hidden) && !tc && !document.querySelector('dialog[open]');
    if (on && document.pointerLockElement !== cv && (click || matchMedia('(pointer:fine)').matches)) { try { const r = cv.requestPointerLock(); if (r && r.catch) r.catch(() => { this.nopl = 1; }); } catch (e) { this.nopl = 1; } } else if (!on && document.pointerLockElement === cv) { this.mine = 1; document.exitPointerLock(); }
  }
  ease(v, dt) { const n = v - clamp(v * (1 - Math.exp(-4.5 * dt)), -3.2 * dt, 3.2 * dt); return Math.abs(n) < .003 ? 0 : n; }
  // 壁の外と、相手の体の中へは入らない
  keep(o, p) { const b = o.b, w = o.wall, L = Math.hypot(p.x, p.z); if (L > w) { p.x *= w / L; p.z *= w / L; p.y += (L - w) * .3; } if (!o.alive) return; const x = p.x - b.x, z = p.z - b.z, d = Math.hypot(x, z) || .01; if (d < o.near) { p.x = b.x + x / d * o.near; p.z = b.z + z / d * o.near; p.y += (o.near - d) * .4; } }
  // 移動の向き: 見えている向きに合わせる。自動で指の分も無いときは、もとの向き y のまま
  yaw(y) { const g = this.g; if (!this.lock && this.fy !== undefined) return this.fy + Math.PI; if (this.on) return Math.atan2(g.cl.x - g.cp.x, g.cl.z - g.cp.z); return y + this.tr + this.oy; }
  // ── ボタン・キー・指 ── btn: 押すと次の見え方になるボタン、play: 切り替えてよいときか
  bind(btn, html, play) {
    { // カメラのボタンのとなりに、ロックとズームのボタンを足す
      const st = document.createElement('style'); st.textContent = CSS; document.head.append(st); const row = document.createElement('div'), mk = (id, lb, f) => { const b = document.createElement('button'); b.type = 'button'; b.id = id; b.setAttribute('aria-label', lb); b.addEventListener('click', e => { e.stopPropagation(); f(); back(); }); row.append(b); return b; }; row.id = 'camrow'; btn.replaceWith(row); row.append(btn); const back = () => document.querySelector('#view').focus({ preventScroll: true });
      this.lb = mk('lockbtn', 'ロックを切り替える', () => this.flip()); this.zb = mk('zoombtn', 'ズームを切り替える', () => this.nextZoom()); const hud = document.querySelector('#hud'), put = id => { const e = document.createElement('div'); e.id = id; hud.append(e); return e; }; this.ar = put('offar'); this.ar.hidden = true; this.ar.innerHTML = '<i></i><b>敵</b>'; this.as = 0; this.tp = put('camtip'); this.tp.setAttribute('role', 'status');
    }
    this.play = play; this.cv = document.querySelector('#view'); this.skip = document.querySelector('#skip'); this.btn = btn; this.html = html; this.zs = document.querySelector('#v-zoom'); if (this.zs) { this.zs.min = Math.round(100 / ZH); this.zs.max = Math.round(100 / ZL); this.zs.addEventListener('input', e => { e.stopPropagation(); this.setZoom(100 / this.zs.value); }); } this.ls = document.querySelector('#v-lock'); if (this.ls) this.ls.addEventListener('input', e => { e.stopPropagation(); this.setLock(this.ls.checked); }); this.sel = document.querySelector('#v-cam'); const g = this.g, back = () => document.querySelector('#view').focus({ preventScroll: true });
    btn.addEventListener('click', e => { e.stopPropagation(); this.next(); back(); }); if (this.sel) { for (const [k, n] of L) this.sel.append(new Option(n, k)); this.sel.addEventListener('input', e => { e.stopPropagation(); this.set(this.sel.value); }); }
    addEventListener('keydown', e => { if (!/^Key[CXZ]$/.test(e.code) || e.repeat || e.ctrlKey || e.metaKey || e.altKey || g.paused || !play() || document.querySelector('dialog[open]')) return; e.preventDefault(); if (e.code === 'KeyX') this.flip(); else if (e.code === 'KeyZ') this.nextZoom(); else this.next(e.shiftKey ? -1 : 1); });
    addEventListener('mousemove', e => { if (!this.lock && !g.paused && (document.pointerLockElement === this.cv || this.nopl && play() && !document.body.classList.contains('tc'))) this.turn(clamp(e.movementX, -160, 160) * .0026, clamp(e.movementY, -160, 160) * .0058); }); this.cv.addEventListener('mousedown', () => { if (!this.lock) this.mouse(1); });
    document.addEventListener('pointerlockchange', () => { if (document.pointerLockElement === this.cv) { this.pl = 1; this.nopl = 0; return; } if (!this.pl) return; this.pl = 0; if (this.mine) { this.mine = 0; return; } if (play() && !g.paused && !this.lock) g.pause(true); }); { const f = g.pause; g.pause = v => { const r = f.call(g, v); this.mouse(); return r; }; }
    // 指: 何もない所を引くと、見まわせる。2本の指を広げる・せばめると、ズーム
    const T2 = new Map(), gap = () => { const [a, b] = [...T2.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }; let g0 = 0; { const c = this.cv; c.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || !play() || g.paused) return; T2.set(e.pointerId, [e.clientX, e.clientY]); if (T2.size === 2) g0 = gap(); }); c.addEventListener('pointermove', e => { if (!T2.has(e.pointerId)) return; T2.set(e.pointerId, [e.clientX, e.clientY]); if (T2.size === 2) { const n = gap(); if (g0 > 20 && n > 20) this.zoomBy(Math.log(g0 / n)); g0 = n; } }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) c.addEventListener(n, e => T2.delete(e.pointerId)); }
    const cv = document.querySelector('#view'); let id = null, x = 0, y = 0; const end = e => { if (e.pointerId === id) { id = null; this.hold = 0; } }; cv.addEventListener('pointerdown', e => { if (e.pointerType !== 'touch' || id !== null || !play() || g.paused) return; id = e.pointerId; x = e.clientX; y = e.clientY; this.hold = 1; try { cv.setPointerCapture(id); } catch (e) {} });
    cv.addEventListener('pointermove', e => { if (e.pointerId !== id) return; if (T2.size > 1) { x = e.clientX; y = e.clientY; return; } const m = Math.min(innerWidth, innerHeight); this.turn((e.clientX - x) / m * 2.6, (e.clientY - y) / m * 4); x = e.clientX; y = e.clientY; }); for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) cv.addEventListener(n, end); this.show();
  }
  show() { if (this.btn) this.btn.innerHTML = this.html(this.name); if (this.sel) this.sel.value = this.k; if (this.lb) { this.lb.innerHTML = this.html(this.lock ? '入' : '切', 'lock'); this.lb.setAttribute('aria-pressed', String(this.lock)); this.zb.innerHTML = this.html(Math.round(100 / this.zoom) + '%', 'zoom'); } if (this.zs) this.zs.value = Math.round(100 / this.zoom); if (this.ls) this.ls.checked = this.lock; }
  // ゲームパッドの右スティックで見まわす
  pad(rx, ry, dt) { if (Math.hypot(rx, ry) > .2) { this.hold = 2; this.turn(rx * dt * 2.2, ry * dt * 3); } else if (this.hold === 2) this.hold = 0; }
}
SB.View = View;
}
