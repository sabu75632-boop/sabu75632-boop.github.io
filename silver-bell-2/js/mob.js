'use strict';
// 帝国兵の連戦: 人の大きさの弱い敵(ゾルダー兵)が、数人ずつ波になって攻めてくる。最後の波に隊長が一人いる
// ゲームは「相手は一体」の形で作ってあるので、この Mob が相手の役をつとめ、中で何人もの兵(Unit)を動かす。pos はいま狙っている兵の場所。主人公の技の当たりは、ここで近くの兵たちへ配る
{
const T = SB.PT, X = (x = 0, y = 0, z = 0) => new V3(x, y, z), K = .345, UP = X(0, 1, 0), _a = X(), _b = X(), _v = X(), $ = s => document.querySelector(s);
// 兵の種類。d: 好きな間合い L: 使う技と出やすさ  c: 鎧の色 s: 服の色
const KIND = {
  r: { name: '銃兵', hp: 280, d: 7.0, c: '#ffffff', s: '#ffffff' }, a: { name: '突撃兵', hp: 320, d: 3.6, c: '#ffe2c4', s: '#ffd9c8' }, g: { name: '擲弾兵', hp: 260, d: 7.8, c: '#cfd8ff', s: '#c8d2f0' }, c: { name: '隊長', hp: 1500, d: 4.8, c: '#ff9c8c', s: '#ff8a86' },
};
const WAVES = ['ar', 'raa', 'agra', 'argra', 'cagra'], NUM = ['一', '二', '三', '四', '五'], MAXA = { very: 1, easy: 1, normal: 2, hard: 3 };

// ── 兵 一人 ──
class Unit {
  constructor(M, i) { this.M = M; this.i = i; const z = this.z = new M.Body(M.scene, M.S, i ? M.u[0].z : undefined, this); if (i) M.u[0].z.squad = null; /* 塗りは一人ずつ分ける(光り方と消え方を別にするため) */ z.maxR = 40; this.root = z.root; this.pos = z.pos; this.vel = X(); this.kb = X(); this.tl = []; this.slot = X(); this.gear(); this.sheer(); this.off(); }
  // 種類が見て分かるように、銃剣・弾の袋・兜の飾りを付けておき、使う物だけ見せる
  gear() {
    const { M, z } = this, I = M.ns.gunInfo, tint = (g, c) => { g = g.index ? g.toNonIndexed() : g; const n = g.attributes.position.count, k = new THREE.Color(c), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) k.toArray(a, i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); return g; }, G = M.gg || (M.gg = (() => {
      const bl = new THREE.CylinderGeometry(.001, .021, .34, 4).rotateY(Math.PI / 4).scale(.34, 1, 1).rotateX(Math.PI / 2).translate(0, I.BY - .012, I.MUZ + .10), hl = new THREE.CylinderGeometry(.013, .013, .10, 8).rotateX(Math.PI / 2).translate(0, I.BY - .026, I.MUZ - .10);
      const bag = [tint(new THREE.BoxGeometry(.27, .27, .13), '#57523f'), tint(new THREE.BoxGeometry(.28, .08, .14).translate(0, .105, 0), '#4a4434'), ...[-1, 0, 1].map(s => tint(new THREE.CylinderGeometry(.034, .034, .10, 8).translate(s * .08, .17, 0), '#3f4a31')), ...[-1, 1].map(s => tint(new THREE.BoxGeometry(.032, .27, .15).translate(s * .09, 0, 0), '#6f6446'))];
      const pl = []; for (let i = 0; i < 9; i++) { const k = i / 8, a = lerp(-.62, 1.30, k), r = .148; pl.push(tint(new THREE.ConeGeometry(.034, lerp(.17, .24, Math.sin(k * 3)), 5).translate(0, .08, 0).rotateX(-a).translate(0, Math.cos(a) * r, -Math.sin(a) * r), i % 2 ? '#c4203a' : '#8e1328')); }
      return { knife: [tint(bl, '#dfe6e6'), tint(hl, '#3a3942')], bag, pl }; })());
    const put = (L, p) => { const o = new THREE.Group(); for (const g of L) { const m = new THREE.Mesh(g, z.gM); m.castShadow = true; o.add(m); const l = new THREE.Mesh(g, z.gL); l.userData.noRefl = 1; o.add(l); } p.add(o); return o; };
    this.knife = put(G.knife, z.gun); const at = (o, b, x, y, zz) => { const w = z.Rw[z.id[b]], p = z.Rp[z.id[b]]; o.position.set(x, y, zz).sub(p).applyQuaternion(w.clone().invert()); o.quaternion.copy(w).invert(); }; // 骨の中に、立ち姿で見た場所(モデル全体から見た x y z)で付ける
    this.bag = put(G.bag, z.bn[z.id.UpperChest]); at(this.bag, 'UpperChest', 0, 1.36, -.235); this.plume = put(G.pl, z.bn[z.id.Head]); at(this.plume, 'Head', 0, 1.735, -.012);
  }
  // カメラと主人公の間に立った兵は、細かい点で抜いて向こうを透かす
  sheer() {
    const z = this.z, U = this.uSee = { value: 1 }, S = 'if(uSee<.99){if(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))>uSee)discard;}'; this.see = 1;
    for (const m of [z.Mt.armor, z.Mt.suit, z.Mt.face, z.gM]) { const was = m.onBeforeCompile, key = m.customProgramCacheKey(); m.onBeforeCompile = s => { was(s); s.uniforms.uSee = U; const a = 'float dn=1.;'; if (!s.fragmentShader.includes(a)) throw new Error('兵の塗り'); s.fragmentShader = s.fragmentShader.replace('uniform float uDis;', 'uniform float uDis,uSee;').replace(a, S + a); }; m.customProgramCacheKey = () => 'm' + key; }
    for (const m of [z.Ln.armor, z.Ln.suit, z.Ln.face, z.gL]) { m.uniforms.uSee = U; m.fragmentShader = m.fragmentShader.replace('uniform float uDis;', 'uniform float uDis,uSee;').replace('float dn=1.;', S + 'float dn=1.;'); }
  }
  // 透かす度合い
  seen(dt) { const g = this.M.g; let k = 1; if (g.state === 'battle') { const c = g.cam.position, h = g.hero.pos, dx = h.x - c.x, dz = h.z - c.z, L = dx * dx + dz * dz || 1, px = this.pos.x - c.x, pz = this.pos.z - c.z, t = (px * dx + pz * dz) / L, w = Math.abs(px * dz - pz * dx) / Math.sqrt(L), d = Math.hypot(px, pz); if (t > -.1 && t < .9 && w < .95) k = .22; else if (d < 1.7) k = .3; } this.see = damp(this.see, k, k < this.see ? 14 : 6, dt); this.uSee.value = this.see > .985 ? 1 : this.see; this.z.emM.opacity = this.uSee.value; }
  off() { this.on = false; this.dead = true; this.ko = false; this.atk = ''; this.script = null; this.root.visible = false; this.G = null; this.fly = null; this.lie = 0; }
  start(k, p, yaw, inn) {
    const z = this.z, D = KIND[k], g = this.M.g; this.k = k; this.D = D; this.on = true; this.dead = this.ko = false; this.lie = 0; this.fly = null; this.brk = 0; this.pz = 0; this.heavy = 0; this.fl = 0; this.atk = ''; this.script = null; this.born = this.M.t; this.maxHp = this.hp = Math.round(D.hp * (g.diff ? g.diff.hp : 1)); this.vel.set(0, 0, 0); this.kb.set(0, 0, 0); this.dis = inn ? 1 : 0; this.disT = 0; this.said = 0; this.lag = 1;
    z.pos.copy(p); z.yaw = yaw; z.reset(); z.Mt.armor.color.set(D.c); z.Mt.suit.color.set(D.s); this.knife.visible = k === 'a' || k === 'c'; this.bag.visible = k === 'g'; this.plume.visible = k === 'c'; this.root.visible = true; this.cd = rnd(.5, 1.4); this.side = rnd() < .5 ? -1 : 1; this.aimSlot();
  }
  get yaw() { return this.z.yaw; } set yaw(v) { this.z.yaw = v; }
  po(k, w = 9, z = .84) { this.pn = k; this.z.po(k, w, z); }
  get chest() { return X(this.pos.x, 1.2 + this.z.alt, this.pos.z); }
  get hero() { return this.M.g.hero; }
  dist() { return Math.hypot(this.hero.pos.x - this.pos.x, this.hero.pos.z - this.pos.z); }
  aim() { return Math.atan2(this.hero.pos.x - this.pos.x, this.hero.pos.z - this.pos.z); }
  turn(dt, r = 6) { this.yaw += clamp(angDiff(this.yaw, this.aim()), -r * dt, r * dt); }
  dir(o = X()) { return o.set(Math.sin(this.yaw), 0, Math.cos(this.yaw)); }
  go(v) { this.stop(); this.script = v; }
  // いましていることをやめる。床に出した予告も片づける
  stop() { const f = this.M.g.fx; for (const s of this.tl) if (s.on && s.own === this) f.drop(s); this.tl.length = 0; this.atk = ''; this.script = null; this.z.look = null; }
  tele(o) { const s = this.M.g.fx.telegraph(o); s.own = this; this.tl.push(s); return s; }
  // 主人公のまわりの、画面に入る場所へ散る
  aimSlot() {
    const M = this.M, L = M.u.filter(u => u.on && !u.dead), n = Math.max(1, L.length), i = Math.max(0, L.slice().sort((a, b) => a.ang - b.ang).indexOf(this)), sp = Math.min(1.15, .42 + n * .20), o = n > 1 ? lerp(-sp, sp, i / (n - 1)) : rnd(-.3, .3), h = this.hero ? this.hero.pos : X(), a = M.g.camYaw + o + rnd(-.16, .16), d = this.D.d * rnd(.88, 1.12); this.slot.set(h.x + Math.sin(a) * d, 0, h.z + Math.cos(a) * d); const R = Math.hypot(this.slot.x, this.slot.z); if (R > 19) this.slot.multiplyScalar(19 / R); this.sT = rnd(1.4, 2.6);
  }
  get ang() { const h = this.hero.pos; return angDiff(this.M.g.camYaw, Math.atan2(this.pos.x - h.x, this.pos.z - h.z)); }
  // 間合いを取って動く
  roam(dt, k = 1) {
    this.sT -= dt; const h = this.hero.pos, dh = this.dist(); if (this.sT > .3 && Math.abs(this.ang) > 1.45) this.sT = .3; if (this.sT < 0) this.aimSlot(); const dx = this.slot.x - this.pos.x, dz = this.slot.z - this.pos.z, d = Math.hypot(dx, dz) || .01, far = dh > 9.5 || d > 5, sp = d < .5 ? 0 : (far ? 5.4 : d > 2 ? 2.9 : 1.5) * k; this.vel.lerp(_a.set(dx / d * sp, 0, dz / d * sp), 1 - Math.exp(-5 * dt)); void h;
    if (far && sp > 4) { this.yaw += clamp(angDiff(this.yaw, Math.atan2(this.vel.x, this.vel.z)), -8 * dt, 8 * dt); if (this.pn !== 'run') this.po('run', 9, .9); this.z.noLook = 1; } else { this.turn(dt, 7); this.z.noLook = 0; const p = this.k === 'c' ? 'hip' : 'g'; if (this.pn !== p) this.po(p, 8, .88); }
  }
  *wait(t) { while (t > 0) { const dt = yield; t -= dt; this.vel.multiplyScalar(Math.exp(-9 * dt)); } }
  *think() {
    const M = this.M; while (true) {
      while (this.cd > 0 || !M.turnOK(this)) { const dt = yield; this.cd -= dt; this.roam(dt); }
      this.atk = '1'; const L = this.moves(this.dist()); let r = Math.random() * L.reduce((s, e) => s + (e[0] === this.last ? e[1] * .3 : e[1]), 0), k = L[0][0]; for (const e of L) if ((r -= e[0] === this.last ? e[1] * .3 : e[1]) <= 0) { k = e[0]; break; } this.last = k; this.z.noLook = 0; yield* this[k](); this.atk = ''; this.tl.length = 0; M.gap = rnd(.5, 1.1) * M.g.diff.gap; this.cd = rnd(1.0, 2.2) * M.g.diff.gap; this.aimSlot();
    }
  }
  moves(d) {
    if (this.k === 'a') return [['butt', 3], ['kick', d < 4 ? 2 : 1], ['stab', d > 2.6 ? 3 : 1]]; if (this.k === 'g') return d < 2.6 ? [['kick', 2], ['nade', 1]] : [['nade', 3], ['shoot', 1]];
    if (this.k === 'c') return [['volley', this.M.count() > 1 ? 3 : 0], ['rush', d > 3.5 ? 3 : 1], ['three', 2], ['smash', d < 4.5 ? 3 : 1.2], ['shoot', 1]]; return d < 2.4 ? [['butt', 2], ['shoot', 1]] : [['shoot', 3], ['butt', d < 5 ? .7 : 0]];
  }
  hurt(o) { this.M.by = this; const r = this.hero.receive({ from: this.pos.clone(), ...o, onParry: () => this.parried(o) }); if (r === 'hit' && this.hero.dead) this.M.won = this; return r; }
  // 弾かれた: 大きくよろける
  parried(o) { const M = this.M; if (this.dead) return; if (o.shot) { const a = this.hero.pos.clone().setY(1.25); M.S.guns.shot({ who: null, a, to: this.chest, hit: false, c: '#ffd0dd', v: 60, w: 1.6, mute: 1 }); M.after(.10, () => { if (!this.dead) M.take(this, 90, 20, X(this.pos.x, 1.3, this.pos.z)); }); return; } if (this.k === 'c') { this.poise(46); if (this.brk) return; } this.go(this.dizzy(1.5)); }
  *dizzy(t) { this.po('knock', 20, .7); this.push(-4.5); yield* this.wait(.35); this.po('eek', 8, .8); yield* this.wait(t); this.cd = .5; }
  push(v) { this.kb.addScaledVector(this.dir(_b), v); }
  // ── 技 ──
  // 点射: 床に射線を出してから、三、四発撃つ
  *shoot(o = {}) {
    const M = this.M, z = this.z, W = o.W || M.beat(.92), L = 17, n = this.k === 'c' ? 5 : 4; this.po('ready', 13, .88); M.cue(); let ya = this.aim(), t = 0; if (!o.W && Math.random() < .5) M.say('sht'); this.tele({ type: 'line', r: L, w: .62, p: this.pos, a: ya, dur: W, follow: m => { m.rotation.y = ya; m.position.x = this.pos.x; m.position.z = this.pos.z; } });
    while (t < W) { const dt = yield; t += dt; this.vel.multiplyScalar(Math.exp(-9 * dt)); if (t < W * .72) ya += clamp(angDiff(ya, this.aim() + (o.off || 0)), -5 * dt, 5 * dt); this.yaw += clamp(angDiff(this.yaw, ya), -9 * dt, 9 * dt); } this.po('fire', 20, .8); let got = 0;
    for (let i = 0; i < n; i++) {
      const s = Math.sin(ya), c = Math.cos(ya), h = this.hero.pos, dx = h.x - this.pos.x, dz = h.z - this.pos.z, al = dx * s + dz * c, si = Math.abs(dx * c - dz * s), on = al > 0 && al < L && si < .62 && !got; const to = on ? X(h.x, 1.15 + (this.hero.ly0 || 0) * .5, h.z) : X(this.pos.x + s * L, .3, this.pos.z + c * L); z.tgt = to; z.fire({ to, sp: .10, p: .8 }); if (on && this.hurt({ dmg: 9, knock: 5, shot: 1 }) !== 'none') got = 1; let q = 0; while (q < .085) q += yield;
    } z.tgt = null; yield* this.wait(.5); this.po('g', 7);
  }
  // 走り寄って銃床でなぐる / 蹴る
  *close(r) { let t = 0; this.po('run', 11, .9); while (this.dist() > r && t < 2.2) { const dt = yield; t += dt; const a = this.aim(), v = Math.min(5.8, (this.dist() - r) * 6 + 1.5); this.vel.lerp(_a.set(Math.sin(a) * v, 0, Math.cos(a) * v), 1 - Math.exp(-9 * dt)); this.turn(dt, 9); } return this.dist() < r + 1.2; }
  *hitBox(R, w, o, a, b, W, lunge, fx) {
    const M = this.M, z = this.z; this.po(a, 11, .86); M.cue(); this.tele({ type: 'sector', r: R, w, p: this.pos, a: this.yaw, dur: W, hold: .06, follow: m => { m.rotation.y = this.yaw; m.position.x = this.pos.x; m.position.z = this.pos.z; } }); let t = 0; while (t < W) { const dt = yield; t += dt; this.vel.multiplyScalar(Math.exp(-10 * dt)); if (t < W * .7) this.turn(dt, 5); }
    this.po(b, 26, .8); this.push(lunge); M.ns.zse.sw(1, 1); if (Math.random() < .7) M.say('mel'); t = 0; let hit = 0, arc = 0; while (t < .16) { t += yield; if (!arc && t > .06) { arc = 1; if (fx) fx(); } if (!hit && t > .05 && this.dist() < R + .1 && Math.abs(angDiff(this.yaw, this.aim())) < w + .15) { hit = 1; if (this.hurt(o) === 'hit') M.ns.zse.blow(.9); } } z.kick = .6;
  }
  *butt() { if (!(yield* this.close(1.9))) return; yield* this.hitBox(2.5, .95, { dmg: 13, knock: 8 }, 'b0', 'b1', this.M.beat(.62), 6, () => this.arc(1.0)); yield* this.wait(.6); }
  *kick() { if (!(yield* this.close(1.7))) return; yield* this.hitBox(2.3, .7, { dmg: 10, knock: 13 }, 'k0', 'k1', this.M.beat(.54), 5, () => this.arc(.8)); yield* this.wait(.5); }
  arc(k, o = {}) { const f = this.M.g.fx; f.arc(this.loc(0, 1.15, .35), this.yaw, { r: 1.5 * k / BK(1, .85) * 1.1, span: 2.4, dir: 1, dur: .22, c: '#ffb048', k: .9, w: .5, ...o }); }
  loc(x, y, z, o = X()) { const s = Math.sin(this.yaw), c = Math.cos(this.yaw); return o.set(this.pos.x + x * c + z * s, y, this.pos.z - x * s + z * c); }
  // まっすぐ突く。R: 長さ v: 速さ
  *lunge(R, v, W, o, a = 't0', b = 't1') {
    const M = this.M, f = M.g.fx; this.po(a, 10, .86); M.cue(); let ya = this.aim(), t = 0; this.tele({ type: 'line', r: R, w: o.w || .8, p: this.pos, a: ya, dur: W, follow: m => { m.rotation.y = ya; m.position.x = this.pos.x; m.position.z = this.pos.z; } }); while (t < W) { const dt = yield; t += dt; this.vel.multiplyScalar(Math.exp(-10 * dt)); if (t < W * .72) ya += clamp(angDiff(ya, this.aim()), -5 * dt, 5 * dt); this.yaw += clamp(angDiff(this.yaw, ya), -10 * dt, 10 * dt); }
    this.yaw = ya; this.po(b, 26, .82); SB.se.whoosh(.7); M.ns.zse.step(1); f.snowBurst(this.pos, .4, 8, 5); let d = 0, hit = 0; const T0 = (R - .8) / v; t = 0; while (t < T0) { const dt = yield; t += dt; const s = v * dt; d += s; this.pos.x += Math.sin(ya) * s; this.pos.z += Math.cos(ya) * s; if (Math.random() < .6) f.snowBurst(this.pos, .25, 2, 3); if (!hit && this.dist() < 1.25 + (o.w || .8) * .3) { hit = 1; const r = this.hurt(o); if (r === 'hit') M.ns.zse.blow(1); if (r === 'parry') return 0; if (r === 'hit') break; } } void d; this.vel.set(0, 0, 0); this.kb.set(Math.sin(ya) * v * .25, 0, Math.cos(ya) * v * .25); return hit;
  }
  *stab() { this.M.say('mel'); yield* this.lunge(6.2, 14, this.M.beat(.8), { dmg: 14, knock: 10 }); yield* this.wait(.75); }
  // 手投げ弾: 落ちる所を先に床へ出す
  *nade(n = 1) {
    const M = this.M, z = this.z, f = M.g.fx, W = .52 * M.g.diff.wind, T0 = .95 * M.g.diff.wind; for (let i = 0; i < n; i++) {
      const h = this.hero, a = this.aim() + (n > 1 ? [0, 1.5, -1.5][i % 3] : 0), q = n > 1 && i ? 2.7 : 0, p = X(h.pos.x + h.vel.x * .22 + Math.sin(a) * q, 0, h.pos.z + h.vel.z * .22 + Math.cos(a) * q); { const R = Math.hypot(p.x, p.z); if (R > 20) p.multiplyScalar(20 / R); } this.po('th0', 11, .86); const w = i ? W * .55 : W; if (!i) { M.cue(); M.say('nad'); M.ns.zse.pin(); } const te = this.tele({ type: 'circle', r: 2.25, p, dur: w + T0 }); let t = 0; while (t < w) { const dt = yield; t += dt; this.vel.multiplyScalar(Math.exp(-9 * dt)); this.turn(dt, 7); }
      this.po('th1', 22, .82); M.ns.zse.throw_(); this.tl = this.tl.filter(s => s !== te); te.own = null; M.S.guns.toss({ k: 'frag', p: z.seg('hl')[0].clone(), to: X(p.x, .08, p.z), T: T0, w: 13, fuse: T0 + .02, end: () => {} }); M.after(T0, () => { M.S.guns.boom(X(p.x, .3, p.z), .92, { hit: 0, v: .75 }); const d = Math.hypot(h.pos.x - p.x, h.pos.z - p.z); if (d < 2.3 && M.g.state === 'battle') { M.by = null; h.receive({ dmg: 16, heavy: true, from: p, knock: 8, noStg: 1 }); } }); void f; yield* this.wait(n > 1 ? .16 : .3);
    } yield* this.wait(.45); this.po('g', 7);
  }
  // ── 隊長だけの技 ──
  *three() { yield* this.nade(3); }
  *volley() { const M = this.M, W = M.beat(1.3), L = M.u.filter(u => u !== this && u.on && !u.dead && !u.lie && !u.fly && !u.brk); M.say('vol'); this.po('hold', 11, .86); let t = 0; while (t < .35) t += yield; for (const u of L) { u.go(u.shoot({ W })); u.atk = '1'; } yield* this.shoot({ W }); this.po('cmd', 10); yield* this.wait(.5); }
  *rush() { const M = this.M; M.say('rsh'); yield* this.lunge(11, 17, M.beat(1.0), { dmg: 21, knock: 11, heavy: true, w: 1.15 }); yield* this.wait(1.0); }
  *smash() {
    const M = this.M, f = M.g.fx; if (!(yield* this.close(2.0))) return; yield* this.hitBox(2.6, 1.0, { dmg: 13, knock: 5 }, 'b0', 'b1', M.beat(.66), 6, () => this.arc(1.1)); if (this.hero.state === 'ring') return; yield* this.wait(.12);
    const W = M.beat(.7), p = X(); this.po('ov0', 11, .86); this.tele({ type: 'circle', r: 2.7, p: this.loc(0, 0, 1.2), dur: W, follow: m => { this.loc(0, 0, 1.2, p); m.position.x = p.x; m.position.z = p.z; } }); let t = 0; while (t < W) { const dt = yield; t += dt; if (t < W * .7) this.turn(dt, 3.5); } this.po('ov1', 28, .8); this.push(4); t = 0; while (t < .09) t += yield; this.loc(0, 0, 1.2, p); f.slam(p, 2.0, .5); SB.se.slam(.6); M.g.shake(.3); if (Math.hypot(this.hero.pos.x - p.x, this.hero.pos.z - p.z) < 2.75) this.hurt({ dmg: 18, knock: 9, heavy: true }); yield* this.wait(1.0);
  }
  // ── 受ける ──
  poise(v) { if (this.brk || this.dead) return; this.pz += v; if (this.pz >= 100) { this.pz = 0; this.brk = 4.0; const g = this.M.g; this.go(this.down_()); g.stats.breaks++; g.ui.call('体勢崩し', 1); SB.se.brk(); g.shake(.5); g.slow(.3, .4); g.fx.shock(this.chest, 9, .04, .5); g.fx.sparks(this.chest, 40); SB.say('chance'); } }
  *down_() { this.po('knock', 18, .7); this.push(-3.5); yield* this.wait(.4); this.po('kn2', 9, .85); while (this.brk > .4) yield* this.wait(.05); this.po('g', 8); yield* this.wait(.4); }
  *flinch() { this.hn = ((this.hn || 0) + 1) % 3; this.po(['hu', 'knock', 'oops'][this.hn], 24, .62); yield* this.wait(.40); this.po('g', 9); yield* this.wait(.12); }
  // 吹きとんで、あおむけに落ちる
  blow(d, v, up) { this.stop(); this.fly = { v: up }; this.lie = 0; this.kb.copy(d).multiplyScalar(v); this.vel.set(0, 0, 0); this.yaw = Math.atan2(-d.x, -d.z); this.po('mbBlow', 17, .82); this.z.noLook = 1; }
  land() {
    const M = this.M, f = M.g.fx; this.fly = null; this.lie = this.dead ? 9 : .95; this.po('mbLie', 13, .9); this.z.rg = 1; this.z.noLook = 1; f.snowBurst(this.pos, .7, 14, 6); M.ns.zse.step(1.6); SB.audio.play('clank', { gain: .16, rate: .7, rev: .4 }); this.kb.multiplyScalar(.45);
    if (this.dead) this.disW = .30;
  }
  *rise() { this.po('kn2', 8, .9); yield* this.wait(.42); this.po('g', 8); this.z.noLook = 0; yield* this.wait(.35); }
  update(dt, act) {
    const M = this.M, z = this.z, g = M.g; if (!this.on) return; this.heavy = Math.max(0, this.heavy - 95 * dt); this.fl *= Math.exp(-13 * dt); this.lag = damp(this.lag, this.hp / this.maxHp, 5, dt);
    if (this.brk > 0) { this.brk -= dt; if (this.brk <= 0) this.brk = 0; } if (this.lie > 0 && !this.dead) { this.lie -= dt; if (this.lie <= 0) { this.lie = 0; this.go(this.rise()); } }
    if (this.dead) { if (this.disW !== undefined && !this.fly) { this.disW -= dt; if (this.disW <= 0) this.disT = 1; } if (this.dis > .985) { this.off(); return; } }
    if (act && !this.fly && !this.lie && !this.dead) { if (!this.script) { this.script = this.think(); this.script.next(0); } else { const s = this.script, r = s.next(dt); if (r.done && this.script === s) { this.script = null; this.atk = ''; this.tl.length = 0; } } } else if (!act) this.vel.multiplyScalar(Math.exp(-6 * dt));
    if (!this.on) return; if (this.fly || this.lie || this.dead) this.vel.set(0, 0, 0); this.pos.addScaledVector(this.vel, dt).addScaledVector(this.kb, dt); this.kb.multiplyScalar(Math.exp(-(this.fly ? 1.0 : 6.5) * dt)); { const R = Math.hypot(this.pos.x, this.pos.z), m = this.M.t - this.born < 3 ? 26 : 20.6; if (R > m) { this.pos.x *= m / R; this.pos.z *= m / R; } }
    this.dis = this.disT ? Math.min(1, this.dis + dt * 1.5) : Math.max(0, this.dis - dt * 2.2); if (this.disT && Math.random() < dt * 40) g.fx.emit({ p: X(this.pos.x, .3, this.pos.z), n: 1, disc: .6, c: ['#ffd9a0', '#ff9a4a', '#ffffff'], k: 2.2, v: [.1, .5], rise: 2.2, L: [.5, 1.1], s: [.04, .10], T: T.GLOW });
    this.root.visible = !(g.state !== 'cut' && _a.copy(g.cam.position).setY(0).distanceTo(_b.copy(this.pos).setY(0)) < .75); this.seen(dt); z.update(dt);
  }
}

class Mob extends SB.Boss {
  // ── 組み立て ── 兵の部品も同じ名前(Gait など)を使うので、別の入れ物(ns)の中で動かす
  build() {
    const g = this.g, sc = this.scene, F = g.fx, me = this, B0 = BS.k; sc.remove(this.root); const was = new Set(sc.children), ns = this.ns = Object.create(SB); BS.k = K; this.mob = 1; this.t = 0;
    try {
      ns.solTex = SBG.solTex; SBG.sol(ns); SBG.sol = SBG.solTex = null; const li = F.light.bind(F), db = F.debris.bind(F), hero = () => g.hero && g.hero.pos || X(0, 0, 8);
      const S = this.S = { r: g.r, scene: sc, foe: { get pos() { return hero(); }, y: 0, get c() { const p = hero(); return X(p.x, 1.15, p.z); } }, fx: SB.fxView(F, { debris: (p, n, sp, s = .22, t) => db(p, Math.ceil(n * .6), sp, s * .4, t), light: (p, c, k, d) => li(p, c, k * .7, d) }), hit() {}, shake: v => g.shake(v * .5), glare: k => g.glare(k * .5), pace: () => g.pace(), after: (t, f) => this.after(t, f), z: { mv: null } }; this.tm = [];
      { const Z = ns.zse; for (const k of ['shot', 'far', 'heavy', 'mech', 'clack', 'blow', 'boom', 'launch', 'sw', 'step']) { const f = Z[k]; Z[k] = function (p = 1, ...a) { return f.call(Z, p * .62, ...a); }; } } // 一人で鳴らす前提の大きさなので、何人もいるときは控えめに
      const { W } = ns.Z; W('hu', { p: [0, -.14, -.16], y: [16, 18], x: [-12, -18], z: [0, 6], G: [-.26, -.10, .18], D: [-30, 34, 0], L: [.44, .06, .10], lc: .2, st: [.17, .30, -.34], h: [14, 10, 6] }); W('oops', { p: [0, -.12, -.08], y: [-10, -6], x: [-8, -8], G: [-.16, -.06, .24], D: [22, 30, 0], st: [.20, .20, -.26], h: [-4, 0, 6] });
      W('mbBlow', { p: [0, -.10, -.10], y: [-10, 8], x: [-40, -14], G: [-.18, .02, .28], D: [16, 52, 0], L: [.46, .22, .10], lc: .1, h: [16, 0, 8], wl: 1, wr: 1, fl: [14, -34, .86, 24], fr: [-12, -16, .78, 28], st: [.2, .2, -.2] }); W('mbLie', { p: [0, -.80, -.06], y: [-4, 6], x: [-86, 2], G: [-.32, -.30, .20], D: [30, 8, 0], L: [.50, -.12, .10], lc: .2, h: [8, 10, 10], wl: 1, wr: 1, fl: [17, -5, .97, 16], fr: [-13, 6, .80, 20], st: [.2, .2, -.2] });
      this.Body = class extends ns.Soldier {
        constructor(scene, S, of, u) { super(scene, S, of); this.u = u; }
        run_(dt) { const u = this.u, f = u && u.fly; if (!f) return super.run_(dt); f.v -= 17 * dt; this.alt += f.v * dt; if (this.alt <= 0 && f.v < 0) { this.alt = 0; u.land(); } }
        after(dt) { const U = this.U, u = this.u; void dt; if (!u) return; U.uDis.value = clamp(u.dis); U.uT.value = this.t; U.uEy.value = u.k === 'c' ? 1.1 : .6 + (u.atk ? .5 : 0); const f = u.fl; U.uGl.value.setRGB(f * .85, f * .62, f * .60); const b = u.brk ? .5 : 0; U.uRi.value.setRGB(.62 + b, .70, .66 + b * .4); this.flk = Math.max(0, this.flk - dt * 6); }
      };
      this.u = []; const N = this.max = SB.small ? 3 : 4; for (let i = 0; i < N; i++) { this.u.push(new Unit(this, i)); if (!i) { this.ready = this.u[0].z.ready; this.u[0].z.squad = null; } } S.guns = new ns.Guns(S);
    } finally { BS.k = B0; }
    this.G = new THREE.Group(); for (const o of sc.children.slice()) if (!was.has(o)) this.G.add(o); sc.add(this.G);
    this.h = []; this.chain = { visible: true }; this.capeU = { t: { value: 0 }, k: { value: 1 } }; this.bells = []; this.orbs = []; this.k = K; this.camP = X(0, 0, -7); this.pos = X(0, 0, -7);
    // 兵の頭の上の、小さな体力の線
    const H = this.hud = document.createElement('div'); H.id = 'mobs'; H.innerHTML = '<i><b></b><s></s></i>'.repeat(this.u.length); $('#nums').after(H); this.bars = [...H.children].map(e => ({ e, a: e.children[1], b: e.children[0], on: null, k: -1, l: -1 })); void me;
  }
  get head() { const u = this.tgt || this.u[0]; return u.z.head; }
  after(t, f) { this.tm.push({ t, f }); }
  reset() {
    super.reset(); this.lastU = null; $('#hud').classList.remove('fin'); this.rad = .42; this.wave = -1; this.q = []; this.tm.length = 0; this.tgt = null; this.gap = 1; this.by = null; this.won = null; this.fight = 0; this.over = 0; this.kills = 0; this.wT = 0; this.alive = true; this.stg = 0; this.maxHp = this.hp = 1; for (const u of this.u) { u.stop(); u.off(); u.disW = undefined; } if (this.S.guns) this.S.guns.clear(); this.G.visible = true; this.camP.copy(this.pos); this.form();
  }
  // 題の画面と登場の場面では、最初の波の兵が並んで立つ
  form() { const L = WAVES[0]; [...L].forEach((k, i) => { const u = this.u[i]; u.start(k, X(), 0, 0); u.po('rest'); }); this.place(); }
  place() { const w = this.g.state === 'title' || !this.g.state, L = this.u.filter(u => u.on); L.forEach((u, i) => { const o = w ? [[0, 0], [-1.5, -1.5]][i] : [[-.75, .2], [.85, -.3]][i]; u.pos.set(this.pos.x + o[0], 0, this.pos.z + o[1]); u.yaw = [.10, .22][i] * (w ? 1 : -.6); u.z.lp.copy(u.pos); }); }
  vis(v) { this.G.visible = v; if (this.hud && !v) this.hud.hidden = true; }
  each(f) { this.G.traverse(f); }
  dismiss() { this.reset(); this.vis(false); }
  intro(n) { const Z = this.ns.zse; for (const u of this.u) if (u.on) u.po(n % 2 ? 'cmd' : 'g', 10, .86); if (n % 2 === 0) { Z.mech(1.2); this.after(.12, () => Z.clack(1, .9)); } }
  run(gen) { this.script = gen; const r = gen.next(0); if (r.done && this.script === gen) this.script = null; }
  cancel() { this.g.fx.clear(); for (const u of this.u) if (u.on && !u.dead && !u.fly && !u.lie) { u.stop(); u.po('g', 8); } this.tm.length = 0; this.S.guns.clear(); }
  // ── 数える ──
  live() { return this.u.filter(u => u.on && !u.dead); } count() { return this.live().length; } left() { return this.count() + this.q.length; }
  // 一度に攻めてくる人数を、難しさで決める。画面の外からは攻めない
  turnOK(u) { const g = this.g; if (this.gap > 0 || g.hero.dead || Math.abs(u.ang) > 1.25 || u.dist() > 12) return false; return this.u.filter(q => q.on && !q.dead && q.atk).length < (MAXA[g.diffKey] || 2); }
  cue() { const t = this.t; if (t - (this.cT || -9) < .12) return; this.cT = t; SB.se.cue(); }
  // ── 判定 ──
  surf(p) { return Math.hypot(p.x - this.pos.x, p.z - this.pos.z) - .45; }
  rel(p) { return p; }
  near_(p, r, f) { let b = null, bd = 1e9; for (const u of this.u) { if (!u.on || u.dead || f && !f(u)) continue; const d = Math.hypot(u.pos.x - p.x, u.pos.z - p.z); if (d < bd && d < r) { bd = d; b = u; } } return b; }
  hitTest(c, r) { if (!this.alive) return null; const t = this.tgt, ok = u => u && u.on && !u.dead && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < r + .5; const u = ok(t) ? t : this.near_(c, r + .5); if (!u) return null; const dx = c.x - u.pos.x, dz = c.z - u.pos.z, d = Math.hypot(dx, dz) || .01, k = Math.min(.36, d) / d; return { p: X(u.pos.x + dx * k, (u.lie ? .35 : rnd(.9, 1.45)) + u.z.alt, u.pos.z + dz * k), u }; }
  shotHit(p, r) { if (!this.alive || p.y > 2.6) return null; const u = this.near_(p, r + .55); return u ? { p: X(p.x, clamp(p.y, .4, 1.8), p.z), u } : null; }
  damage(v, st, r) {
    if (!this.alive || this.over) return; if (SB.grow) v *= SB.grow.K('atk'); /* 強化の分 */ const g = this.g, p = r && r.p || this.pos, ult = g.state === 'ult', a = r && r.u && !r.u.dead ? r.u : this.near_(p, ult ? 12 : 4.6) || this.near_(this.pos, 3); if (!a) return; const R = ult ? 7 : r && r.quiet ? 1.35 : 1.7 + 1.7 * clamp(v / 80);
    for (const u of this.live()) { if (u === a) continue; const d = Math.min(Math.hypot(u.pos.x - p.x, u.pos.z - p.z), Math.hypot(u.pos.x - a.pos.x, u.pos.z - a.pos.z)); if (d < R) this.take(u, v * (ult ? .85 : .6), (st || 0) * .6, null, r && r.quiet); } this.take(a, v, st || 0, r && r.p, r && r.quiet);
  }
  take(u, v, st, p, quiet) {
    if (u.dead || !u.on) return; const g = this.g, z = u.z; if (u.brk) v *= 1.5; v = Math.max(1, Math.round(v * rnd(.95, 1.05))); const eff = Math.min(v, u.hp); u.hp -= v; g.stats.dmg += eff; this.hp = Math.max(0, this.hp - eff); g.ui.num(p || X(u.pos.x + rnd(-.2, .2), 1.4 + z.alt, u.pos.z), v, u.brk); g.ui.boss(); u.fl = Math.max(u.fl, quiet ? .3 : .6);
    const h = g.hero.pos, d = X(u.pos.x - h.x, 0, u.pos.z - h.z); if (d.lengthSq() < .01) d.set(Math.sin(g.hero.face), 0, Math.cos(g.hero.face)); d.normalize(); const w = clamp(v / 60, .3, 1.6); z.jolt.addScaledVector(d, .05 * w); z.nodv -= 2.6 * w; z.twv += rnd(-1, 1) * 2.4 * w; z.rg = Math.min(1.6, z.rg + .5 * w); u.heavy += v;
    if (u.hp <= 0) { u.hp = 0; this.kill(u, d, v); return; } if (u.fly) { u.fly.v = Math.max(u.fly.v, 1.6 + w); u.kb.addScaledVector(d, .6 * w); return; } if (u.lie) return;
    if (u.k === 'c') { u.poise(st * .8 + v * .055); if (u.brk) { if (v > 20) { z.kick = 1; u.kb.addScaledVector(d, 1.2 * w); } return; } if (u.atk && v < 60) return; if (!u.atk && v > 14) { u.kb.addScaledVector(d, 2.0 * w); if (u.pn !== 'hu' && this.t - (u.hT || 0) > .5) { u.hT = this.t; u.go(u.flinch()); } } return; }
    if (g.state === 'ult' ? v > 60 : v >= 62 || u.heavy > 150) { u.heavy = 0; u.blow(d, 4.5 + 2.2 * w, 4.2 + w); this.ns.zse.blow(1); return; }
    u.kb.addScaledVector(d, (1.4 + 2.0 * w) * (u.kb.lengthSq() > 9 ? .3 : 1)); if (Math.random() < .35) this.say('hrt'); u.go(u.flinch());
  }
  kill(u, d, v) {
    const g = this.g, f = g.fx, c = u.chest, w = clamp(v / 70, .5, 1.6), P = SB.WHO[g.who].pal || ['#ffb9cf', '#ffc4d8']; u.dead = true; this.lastU = u; u.disT = 0; u.disW = undefined; this.kills++; g.stats.kills = this.kills; u.blow(d, 6.5 + 2.5 * w, 4.6 + 1.2 * w); this.ns.zse.blow(1.4); SB.se.cuthit(0, .5); f.burst(c, 2.6, P[0], .26, .9); f.sparks(c, 26, { v: [4, 14] }); f.emit({ p: c, n: 1, c: '#fff', k: 1.6, L: [.12, .14], s: [1.1, 1.3], e: .3, T: T.STAR }); f.petals(c, 14, 8); f.shock(c, 5, .022, .35); g.shake(.28); if (g.state === 'battle') g.hero.addReso(5 * g.diff.reso);
    const n = this.left(); if (u.k === 'c') { this.say('cko'); if (g.state === 'battle') g.slow(.3, .5); } else if (!n) { if (g.state === 'battle' && this.wave < WAVES.length - 1) g.slow(.4, .35); this.say('ko'); } else if (n === 1 && this.wave > 0 && this.live().every(q => q.k !== 'c')) { this.say('one', { wait: .5 }); const q = this.live()[0]; if (q && !q.fly && !q.lie) { q.cd = Math.max(q.cd, 1.2); q.go(function* () { q.po('eek', 12, .8); yield* q.wait(.9); }()); } } else this.say(this.kills > 3 && Math.random() < .3 ? 'pro' : 'ko'); if (u === this.tgt) this.retarget(1); g.ui.boss();
  }
  stagger(v) { const u = this.by; if (u && !u.dead && u.k === 'c') u.poise(v * .6); }
  // ── 狙う相手 ── 近さと、主人公が向いている(スティックを倒した)方で選ぶ。技の途中では、倒すまで変えない
  retarget(force) {
    const g = this.g, h = g.hero, L = this.live(); if (!L.length) { this.tgt = null; return; } if (!force && this.tgt && !this.tgt.dead && this.tgt.on && (h.state === 'atk' || g.state === 'ult')) return; const m = g.canControl ? g.moveVec() : X(), ml = m.length(), fa = ml > .35 ? Math.atan2(m.x, m.z) : h.face; let b = null, bs = 1e9;
    for (const u of L) { const dx = u.pos.x - h.pos.x, dz = u.pos.z - h.pos.z, s = Math.hypot(dx, dz) + Math.abs(angDiff(fa, Math.atan2(dx, dz))) * (ml > .35 ? 2.6 : 1.1) + (u === this.tgt ? -1.1 : 0) + (u.lie || u.fly ? 1.2 : 0) + (this.t - u.born < .6 ? 4 : 0); if (s < bs) { bs = s; b = u; } } this.tgt = b;
  }
  // ── 波 ──
  spawn(k, i, n) {
    const g = this.g, h = g.hero.pos, u = this.u.find(u => !u.on); if (!u) return false; let a = g.camYaw + (n > 1 ? lerp(-.75, .75, i / (n - 1)) : rnd(-.6, .6)), p = X(); for (let q = 0; q < 12; q++) { const b = a + (q % 2 ? 1 : -1) * Math.ceil(q / 2) * .42; p.set(h.x + Math.sin(b) * 13, 0, h.z + Math.cos(b) * 13); if (Math.hypot(p.x, p.z) < 24) break; } const R = Math.hypot(p.x, p.z); if (R > 25) p.multiplyScalar(25 / R); u.start(k, p, Math.atan2(h.x - p.x, h.z - p.z), 1); u.cd = rnd(1.0, 1.8) + i * .3; u.po('run', 12, .9); return true;
  }
  next_() {
    const g = this.g, w = ++this.wave, L = [...WAVES[w]], last = w === WAVES.length - 1; this.maxHp = this.hp = L.reduce((s, k) => s + Math.round(KIND[k].hp * g.diff.hp), 0); this.gap = 1.2; if (w === 0) { this.u.filter(u => u.on).forEach((u, i) => { u.cd = 1.0 + i * .8; u.maxHp = u.hp = Math.round(u.D.hp * g.diff.hp); u.aimSlot(); }); this.q = []; } else { this.q = L.slice(); let i = 0; const n = Math.min(this.max, L.length); while (this.q.length && i < n && this.spawn(this.q[0], i++, n)) this.q.shift(); }
    if (w) this.say(last ? 'cap' : 'wav', { wait: .3 }); g.ui.call(last ? '最後の波' : `第${NUM[w]}波`, 0, 1.5); SB.se.toll(last ? 1 : .6); if (last) { SB.music.start('battle2', .05); } g.ui.last = {}; g.ui.boss(); this.fight = 1; this.alive = true; this.retarget(1);
  }
  // 波を破ったあと: 少し回復して、次の波を待つ
  clear_() { const g = this.g, h = g.hero; this.fight = 0; this.wT = 2.1; this.alive = false; g.ui.call(`第${NUM[this.wave]}波、突破`, 1, 1.4); if (!h.dead) { h.hp = Math.min(h.maxHp, h.hp + 18); const m = SB.HEALS || 3; if (h.heals < m && this.wave % 2) h.heals++; g.fx.swirl(h.pos, 1.0, 14, 4, 2.2); SB.audio.chime(4, .3, 1); g.ui.hud(); } }
  bar(ui) { const c = this.live().find(u => u.k === 'c'), n = this.left(); ui.bar(ui.B, this.hp / this.maxHp, 'b'); const s = c ? c.brk ? 1 : c.pz / 100 : 0; ui.sg.firstChild.style.transform = `scaleX(${s})`; ui.sg.classList.toggle('hot', s > .8); ui.sg.style.visibility = c ? '' : 'hidden'; $('#phase').textContent = this.wave < 0 ? '' : c && c.brk ? '隊長の体勢崩し' : `第${NUM[this.wave]}波 あと${n}人`; }
  // ── 決着 ── 最後の兵がとけて消えるのをゆっくり見せて、主人公の決めポーズへ
  won_() { this.over = 1; this.hud.hidden = true; this.tm.length = 0; this.S.guns.clear(); }
  *finale(win) {
    const g = this.g, f = g.fx, h = g.hero, c = this.pos.clone(), e = this.lastU ? this.lastU.pos : c, a = Math.atan2(h.pos.x - c.x, h.pos.z - c.z), c0 = g.cam.position.clone(), l0 = g.lookNow.clone(), f0 = g.fov, p = X(), l = X(); let t = 0, n = 0; h.go('free', { bl: .3 }); h.state = 'scene';
    g.shot(() => { const k = Ease.io(clamp(t / 1.3)), an = a + 1.15 + t * .06, D = Math.hypot(e.x - h.pos.x, e.z - h.pos.z), R = (g.cam.aspect < 1 ? 4.8 + D * 1.5 : 3.8 + D * .85), mx = lerp(e.x, h.pos.x, .45), mz = lerp(e.z, h.pos.z, .45); p.set(mx + Math.sin(an) * R, 1.6, mz + Math.cos(an) * R); { const Q = Math.hypot(p.x, p.z); if (Q > 24) { p.x *= 24 / Q; p.z *= 24 / Q; } } l.set(mx, .95, mz); p.lerpVectors(c0, p, k); l.lerpVectors(l0, l, k); return [p, l, lerp(f0, 46, k)]; });
    while (t < 2.5) { const dt = yield; t += dt; if (t > .55 && !n) { n = 1; $('#hud').classList.add('fin'); g.ui.show('#hud'); g.ui.call('全員撃破', 1, 1.8); SB.se.toll(1); f.shock(X(e.x, .4, e.z), 12, .03, .8); f.petals(X(e.x, 1.6, e.z), 60, 10, 2); f.swirl(e, 1.6, 26, 5, 2.4); } if (Math.random() < dt * 10) f.petals(X(c.x + rnd(-3, 3), 3.4, c.z + rnd(-3, 3)), 1, 1, 1); }
    g.ui.show('#hud', false); $('#hud').classList.remove('fin'); g.flash('#fff6ee', .7); this.vis(false); f.clear(); yield* win();
  }
  // 負けたときに、あとどれだけ残っていたか(強化のかけらの計算に使う)
  get leftK() { return clamp(1 - (Math.max(0, this.wave) + 1 - this.hp / this.maxHp) / WAVES.length); }
  failText(g) { return `第${NUM[Math.max(0, this.wave)]}波まで進み、${this.kills}人を倒しました。戦った時間 ${SB.fmt(g.stats.t)}`; }
  // ── 毎コマ ──
  update(dt) {
    const g = this.g, bt = g.state === 'battle'; this.t += dt; if (!this.G.visible) return; if (SB.audio.ctx && !this.snd) { this.snd = 1; this.ns.sndInit(); } for (let i = this.tm.length - 1; i >= 0; i--) { const q = this.tm[i]; if ((q.t -= dt) <= 0) { this.tm.splice(i, 1); q.f(); } }
    if (this.script) { const s = this.script, r = s.next(dt); if (r.done && this.script === s) this.script = null; } const act = bt && !this.script && !this.sleep && !g.hero.dead;
    if (g.state === 'title' || g.state === 'cut' && this.wave < 0) this.place();
    if (act && !this.over) {
      if (this.wave < 0) this.next_(); else if (!this.fight) { this.wT -= dt; if (this.wT <= 0) this.next_(); } this.gap -= dt; while (this.fight && this.q.length && this.spawn(this.q[0], 0, 1)) { this.q.shift(); if (Math.random() < .5) this.say('wav'); }
      if (this.fight && !this.left()) { if (this.wave >= WAVES.length - 1) { this.over = 1; this.fight = 0; this.alive = true; g.startVictory(); } else this.clear_(); }
    }
    if (g.state === 'dead' && !this.cheer) { this.cheer = 1; this.live().forEach((u, i) => { u.stop(); this.after(.8 + i * .25, () => { if (!u.dead && !u.fly && !u.lie) u.po('cheer', 8, .84); }); }); } else if (g.state !== 'dead') this.cheer = 0;
    // 兵どうしと、主人公との間をあける
    const L = this.u.filter(u => u.on), h = g.hero.pos; if (g.state !== 'title') for (let i = 0; i < L.length; i++) { const u = L[i]; if (u.dead) continue; for (let j = i + 1; j < L.length; j++) { const q = L[j]; if (q.dead) continue; const dx = q.pos.x - u.pos.x, dz = q.pos.z - u.pos.z, d = Math.hypot(dx, dz) || .01, m = 1.35; if (d < m) { const k = (m - d) * .5 * (1 - Math.exp(-9 * dt)) / d; u.pos.x -= dx * k; u.pos.z -= dz * k; q.pos.x += dx * k; q.pos.z += dz * k; } } if (bt && !u.fly && !u.lie) { const dx = u.pos.x - h.x, dz = u.pos.z - h.z, d = Math.hypot(dx, dz) || .01; if (d < .95) { u.pos.x = h.x + dx / d * .95; u.pos.z = h.z + dz / d * .95; } } }
    for (const u of this.u) u.update(dt, act); this.S.guns.update(dt);
    if (bt || g.state === 'ult') { this.retarget(); const live = this.live(), t = this.tgt; if (g.state === 'battle') this.alive = !this.over && (!!live.length || !!this.fight); /* 最後の一人を倒した直後は、決着か次の波へ進むまで生きている扱いにする */ if (t) { this.pos.copy(t.pos); this.solid = !t.lie && !t.fly && g.hero.state !== 'atk'; } else this.solid = false;
      // カメラは、狙う兵と、全員のまんなかの間を見る。誰もいない間は、いま向いている先を見たままにする
      if (live.length && t) { _a.set(0, 0, 0); for (const u of live) _a.add(u.pos); _a.multiplyScalar(1 / live.length); _a.lerp(t.pos, .55); const dx = _a.x - h.x, dz = _a.z - h.z, d = Math.hypot(dx, dz) || .01; if (d < 1.6) { _a.x = h.x + dx / d * 1.6; _a.z = h.z + dz / d * 1.6; } } else _a.set(h.x + Math.sin(g.camYaw) * 6, 0, h.z + Math.cos(g.camYaw) * 6); if (g.camSnap) this.camP.copy(_a); else this.camP.lerp(_a, 1 - Math.exp(-3.2 * dt)); } else this.camP.copy(this.pos);
    this.hudStep();
  }
  hudStep() {
    const g = this.g, on = g.state === 'battle' && !g.paused; if (this.hud.hidden === on) this.hud.hidden = !on; if (!on) return; this.u.forEach((u, i) => { const b = this.bars[i]; let v = u.on && !u.dead && u.root.visible && this.t - u.born > .3; if (v) { _v.set(u.pos.x, (u.lie ? .75 : u.k === 'c' ? 2.22 : 2.02) + u.z.alt, u.pos.z).project(g.cam); if (_v.z > 1 || Math.abs(_v.x) > 1.05 || Math.abs(_v.y) > 1.1) v = false; } if (b.on !== v) { b.on = v; b.e.style.opacity = v ? 1 : 0; } if (!v) return; b.e.style.transform = `translate(${((_v.x * .5 + .5) * g.w) | 0}px,${((-_v.y * .5 + .5) * g.hh) | 0}px)`; const k = u.hp / u.maxHp; if (b.k !== k) { b.k = k; b.b.style.transform = `scaleX(${k})`; } const c = (u === this.tgt ? 't' : '') + (u.k === 'c' ? ' c' : ''); if (b.c !== c) { b.c = c; b.e.className = c; } });
  }
}
SB.Mob = Mob;
}
