'use strict';
// 敵ではなく、手合わせの相手。見せ方の約束: カメラは低くしない(minY)、足を大きく開いて止まらない、宙返りや蹴りはしない、体勢を崩しても倒れこまず塔の針にもたれるだけ、血や傷は出さない
{
const T = SB.PT, X = (x = 0, y = 0, z = 0) => new V3(x, y, z), K = .345, _a = X(), _c = X(), _d = X(), _q = new THREE.Quaternion(), B3 = SB.Boss3.prototype, BP = SB.Boss.prototype;
const CY = '#2cd4f2', PALE = '#d4f8ff', OR = '#e0263c', ICE = ['#ffffff', '#a8f2ff', '#28c8f0'], EMB = ['#ffffff', '#8fe9ff', '#2cd4f2', '#2cd4f2', '#ff5a78'], WAVE = ['#2cd4f2', '#1c86d8', '#a8f2ff'];
const SEC = { R: 'sec' }, TWR = { G: 'twr' }, nil = {};

class Boss4 extends SB.Boss {
  // ── 組み立て ── 舞台・光・カメラはゲームの物を渡す。体の部品は同じ名前(Body や MV など)を使うので、別の入れ物(ns)の中で動かす
  build() {
    const g = this.g, sc = this.scene, F = g.fx, me = this, P = THREE.TextureLoader.prototype, load = P.load, B0 = BS.k; sc.remove(this.root); const was = new Set(sc.children), ns = this.ns = Object.create(SB); if (SB.small) P.load = SB.shrink(load); BS.k = K;
    try {
      SBG.noir(ns); const db = F.debris.bind(F), li = F.light.bind(F), F2 = this.fist = [0, 1].map(() => { const t = new F.trail.constructor(40, '#f0fcff', '#28b4e0', 1.1); t.life = .17; sc.add(t.mesh); return t; });
      const hp = () => g.hero && g.hero.pos || X(0, 0, 8), fp = this.fp = { pos: X(0, 0, 8), y: 0, vy: 0, pin: 0, v: X(), tl: X(), tv: X(), yaw: 0, yv: 0, roll: 0, rv: 0, idle: 0, fe: 0, ex: 0, G: new THREE.Group(), B: new THREE.Group(), arm: [1, -1].map(s => { const a = new THREE.Object3D(); a.v = a.r = 0; a.s = s; return a; }), PT: Array.from({ length: 6 }, () => ({ o: new THREE.Object3D() })), get c() { return X(this.pos.x, this.y + 1.1, this.pos.z); }, hit() {}, scar() {}, hole() {}, open() {}, reset() {}, update() {}, lift() {} }; fp.G.add(fp.B); this.hp_ = hp;
      const S = this.S = Object.create(ns.Stage.prototype); ns.game = S; ns.fx = F; Object.assign(S, { r: g.r, scene: sc, cam: g.cam, post: g.post, world: g.world, foe: fp, boss: { phase: 1 }, ui: { get set() { return g.ui.set; }, call() {}, hud() {}, boss() {} }, stats: {}, timers: [], time: 0, state: 'play', stopT: 0, slowT: 0, slowK: 1, ts: 1, tr: 0, trT: 0, pn: 0, cp: X(0, 1.6, 6), cl: X(0, 1.1, 0), fov: 42, speed: 1, lv: 2, sec: -1, sc: 1, mode: 'near', dimT: 1, dim: 1, rageT: 0, cin: null, shots: null, hz: null, manual: false, squad: [], sqK: 1, sqT: 1, minY: 1,
        fx: SB.fxView(F, { fist: F2, debris: (p, n, sp, s = .22, t) => db(p, Math.ceil(n * .6), sp, s * .4, t), light: (p, c, k, d) => li(p, c, k * .8, d) }) });
      // 部品が舞台に頼む当たり・止め・ゆれ・カメラは、相手のときは使わない(当たりはこのファイルで決める)
      for (const k of ['hit', 'onHit', 'stop', 'slow', 'impact', 'flash', 'split', 'cutIn', 'setCam', 'punch', 'centerOn']) S[k] = () => {}; S.shake = v => g.shake(v * .35); S.glare = k => g.glare(k * .4); S.blink = () => g.blink(); S.pace = () => g.pace();
      const z = this.z = S.z = S.hero = new ns.Body(sc, S); z.maxR = 21.6; z.root.updateMatrixWorld(true); S.guns = new ns.Guns(S); S.ex = new ns.Extra(S); this.ready = z.ready;
      this.root = z.root; this.pos = z.pos; this.head = z.head; this.poses(ns.MV.W);
      // 飛ばす針(弾)。弾き返せる
      const og = ns.gear.hnd().clone(); og.rotateX(Math.PI / 2); og.scale(.62, .62, .52); this.orbs = Array.from({ length: 12 }, () => { const G = new THREE.Group(), m = new THREE.MeshBasicMaterial({ color: '#fff' }), k = new THREE.Mesh(og, m); G.add(k); G.visible = false; sc.add(G); return { G, m, on: false, v: X(), t: 0, sp: 20 }; });
    } finally { P.load = load; BS.k = B0; }
    // 自分の持ち物をひとまとめにして、出番でないときはまとめて隠す
    this.G = new THREE.Group(); for (const o of sc.children.slice()) if (!was.has(o)) this.G.add(o); sc.add(this.G);
    this.h = [1, -1].map(s => ({ G: new THREE.Group(), s, L: { intensity: 0 }, pos: X(), q: new THREE.Quaternion(), m: 'rest', tp: X(), tr: [0, 0, 0], v: X(), lp: X(), hot: 0, tc: 0, rate: 8 })); this.chain = { visible: true }; this.capeU = { t: { value: 0 }, k: { value: 1 } }; this.bells = []; this.U.uCt = { value: null }; this.hd = { x: 0, y: 0 };
    this.blood = WAVE; this.emb = EMB; this.orbC = WAVE; this.orbRGB = [1.1, 2.3, 2.7]; this.orbDry = 1; this.fz = { y: .06, r: 1.26, s: -.52, u: .05, f: 18, b: .6 }; this.fcam = { y: .070, r: 1.05, a: .30, dy: .005, fov: 23, gx: -.09, gy: .03 }; this.minY = 1.0; this.k = K; this.nf = 4.4; this.nn = 1.6; this.zk = 1; this.free = 0; this.gears = []; this.drops = []; this.lines = [];
  }
  // この場だけの姿勢。どれも、もとの姿勢を少し変えた物
  poses(W) {
    W('b4lean', 'twp', { p: [0, -.13, .01], x: [12, 12], h: [16, 0, 5], G: [-.34, -.10, .30], L: [.10, -.04, .34], lc: .8, st: [.12, .12, -.10] }); // 体勢を崩したとき: 立てた塔の針にもたれる
    W('b4prc', 'hu', { p: [0, -.06, -.03], x: [4, 3], R: [-.32, -.20, .16], L: [.30, -.18, .16], rc: .5, lc: .5, st: [.12, .10, -.12], h: [6, 0, 4] }); // とどめを受けているとき
    W('b4sl', 'saw', { p: [0, -.09, .02], y: [-10, -8], R: [-.34, -.12, .40], st: [.13, -.20, .22] }); // 右へ払い終わり(踏みこみ)
    W('b4sr', 'sax', { p: [0, -.10, .03], y: [26, 20], R: [.02, -.12, .44], st: [.13, -.24, .26] }); // 左へ払い終わり
    W('b4dash', 'sat', { p: [0, -.10, .09], st: [.12, -.24, .28] }); // 駆けぬける間(残像が残るので、歩幅は小さめ)
    W('b4end', 'mun', { h: [4, 0, 3], x: [0, 0] });
  }
  get yaw() { return this.z ? this.z.yaw : 0; } set yaw(v) { if (this.z) this.z.yaw = v; }
  get spn() { return this.z.spn; } set spn(v) { this.z.spn = v; } get glide() { return this.z.glide; } set glide(v) { this.z.glide = v; } get disT() { return this.z.disT; } set disT(v) { this.z.disT = v; }
  get swing() { return this.z.swing; } set swing(v) { this.z.swing = v ? this.z.eq.G ? 'b' : 'h' : 0; }
  reset() {
    const b = BS.k; BS.k = K; super.reset(); const z = this.z, S = this.S; this.rad = .42; this.zk = 1; this.free = 0; S.timers.length = 0; S.time = this.t; z.reset(); S.ex.clear(); S.guns.clear(); for (const t of this.fist) t.s.length = 0; this.drop_(); this.G.visible = true; this.hd.x = this.hd.y = 0; this.cutN = 0; this.act = ''; this.hc = 0; this.snap(); this.keep(0); BS.k = b;
  }
  // 飛んでいる物・降ってくる物・置いた線を片づける
  drop_() { for (const o of this.gears) if (o.e) o.e.kill(); this.gears.length = this.drops.length = this.lines.length = 0; }
  // 一瞬で場所を移したあと、足とコートを前の場所に残さない
  snap() { const z = this.z; z.lp.copy(z.pos); z.vel.set(0, 0, 0); z.vg.set(0, 0, 0); z.plant(); z.settle = 1; }
  cancel() { super.cancel(); const z = this.z, S = this.S; S.timers.length = 0; S.ex.clear(); S.guns.clear(); this.drop_(); this.zk = 1; this.free = 0; z.spn = 0; z.swing = 0; z.glide = 0; z.disT = 0; z.flp = 0; z.look = null; z.noLook = 0; this.keep(0); this.act = ''; this.eq(SEC); this.po('sa', 8, .9); z.face('calm'); }
  keep(v) { this.g.post.u.uKeep.value = v; }
  eq(e) { this.z.equip(e); }
  po(k, w = 9, z = .84) { const b = BS.k; BS.k = K; this.z.po(k, w, z); BS.k = b; this.pn = k; }
  vis(v) { this.G.visible = v; }
  each(f) { this.G.traverse(f); }
  dismiss() { this.reset(); this.vis(false); }
  // ── 判定 ── 緋眼の将軍と同じ人の大きさ
  surf(p) { return B3.surf.call(this, p); } rel(p) { return B3.rel.call(this, p); } hitTest(c, r) { return this.solid || this.orbs.some(o => o.on) ? B3.hitTest.call(this, c, r) : null; } shotHit(p, r) { return B3.shotHit.call(this, p, r); } orbSpin(o, dt) { B3.orbSpin.call(this, o, dt); }
  tip(o = X(), k = 1) { const z = this.z; return z.eq.G ? z.muz(o) : z.eq.R ? z.tip(o) : o.copy(z.hand(-1)); }
  // ── 音と声 ──
  cry(k = 1) { this.S.ex.toll(.8 * k, .72); this.S.ex.revSe(.7, .8 * k); }
  // ── 予告 ── 足元の光の文字盤。秒針が十二時に届いた瞬間に、技が当たる
  clock(W, r = 1.35, o = {}) { return this.S.ex.dial(() => X(this.pos.x, .05, this.pos.z), { r, T: W + .24, in: .12, out: .2, s: 0, vs: 360 / W, m: 0, h: 0, tick: .30, k: .75, sp: 1, se: 0, qf: () => this.yaw + Math.PI, ...o }); }
  glint() { const p = this.tip(X(), .8); this.g.fx.emit({ p, n: 1, c: '#ffffff', k: 2.4, L: [.16, .2], s: [.7, .8], e: .2, T: T.STAR }); this.g.fx.burst(p, .9, CY, .2, .6); this.S.ex.tick(1, 1.5); }
  arcs(dir, r = 3.8, y = 1.05, tilt = 0, o = {}) { const f = this.g.fx, p = o.p || X(this.pos.x, y, this.pos.z), a = o.a === undefined ? this.yaw : o.a; f.arc(p, a, { r, span: 3.0, tilt, dir, dur: .34, c: CY, k: 1.1, w: .55, ...o.o }); f.arc(X(p.x, p.y + .07, p.z), a, { r: r * .86, span: 2.6, tilt, dir, dur: .28, c: PALE, k: .7, w: .3, delay: .02, ...o.o }); }
  *recoil() { const z = this.z; this.zk = 1; this.swing = 0; this.spn = 0; this.glide = 0; this.solid = true; this.po('hu', 15, .6); z.face('hurt', .5); this.rg = 1; SB.audio.play('clank', { gain: .3, rate: 1.4, rev: 1 }); this.S.ex.glass(.5); const a = this.yaw; yield* this.tw_(.26, () => { this.pos.x -= Math.sin(a) * .035; this.pos.z -= Math.cos(a) * .035; }); yield* this.wait(.80); this.eq(SEC); this.po('sa', 7, .9); z.face('calm'); }

  // ── 技 ──
  moves(d, p2) {
    const L = [['seconds', d < 6.5 ? 3.4 : .4], ['tower', d < 7.5 ? 2.0 : .3], ['around', d < 5 ? 2.2 : 0], ['dash', d > 4.5 ? 2.6 : .6], ['roll', d > 4.5 ? 2.4 : .7], ['needles', d > 4 ? 2.2 : 1], ['behind', d > 4 ? 2.2 : 1.5], ['twice', d < 7 ? 2.4 : .8], ['freeze', this.hc > 0 ? 0 : 2.2]]; if (p2) L.push(['dance', d < 7 ? 2.8 : .6], ['spikes', 2], ['bell', d < 9 ? 2 : 1]); return L;
  }
  // 一太刀。a 構え、b 振り抜き。line があれば縦の線、なければ扇。構えたら、時が止まったように静止し、秒針が回りきった瞬間に斬る
  *cut(o) {
    const g = this.g, f = g.fx, z = this.z, W = this.beat(o.wind || .9), D = o.D || .10, R = o.r || 3.9, w = o.w || 1.35, ln = o.line; SB.se.cue(); if (o.e) this.eq(o.e); this.po(o.a, o.wa || clamp(6.6 / W, 7, 16)); z.face('cold'); this.clock(W, o.cr); if (o.v) this.say(o.v);
    f.telegraph({ type: ln ? 'line' : 'sector', r: R, w: ln ? o.line : w, p: this.pos, a: this.yaw, dur: W, hold: .08, follow: m => { m.rotation.y = this.yaw; m.position.x = this.pos.x; m.position.z = this.pos.z; } }); let t = 0, go = 0, gl = 0;
    while (t < W) { const dt = yield; t += dt; if (t < W * .74) this.turn(dt, o.turn || 3.4); this.zk = t < W * .72 ? 1 : t < W - D ? .12 : 1.25; if (!gl && t > W - .30) { gl = 1; this.glint(); } if (!go && t > W - D) { go = 1; this.po(o.b, 28, .78); z.face('shout', .5); this.swing = 1; SB.se.whoosh(1.1); SB.se.swing(1); if (!o.v) this.say('atk'); if (o.at) o.at(); } if (go) { const v = clamp(this.dist() - 1.45, 0, o.step === undefined ? 2.2 : o.step) / D; this.pos.x += Math.sin(this.yaw) * v * dt; this.pos.z += Math.cos(this.yaw) * v * dt; } }
    this.zk = 1; const [x, zz, d] = this.rel(this.hero.pos); if (o.fx) o.fx(); else this.arcs(o.dir || 1, R, o.y || 1.05, o.tilt || 0); g.shake(o.heavy ? .4 : .16); f.snowBurst(this.loc(0, 0, 1.2), 1, 9, 7); let par = false; if (ln ? Math.abs(x) < ln + .15 && zz > -.6 && d < R + .2 : d < R + .2 && Math.abs(Math.atan2(x, zz)) < w + .05) par = this.hurt({ dmg: o.dmg || 16, heavy: !!o.heavy, from: this.pos, knock: o.heavy ? 13 : 9 }) === 'parry'; if (par) { yield* this.recoil(); return true; }
    yield* this.wait(.12); this.swing = 0; if (o.stay !== 0) { yield* this.wait(o.stay || .5); this.eq(SEC); this.po('sa', 7, .9); yield* this.wait(.12); }
  }
  // 突き: 遠くまで届く細い線
  thrust(o = {}) { const f = this.g.fx; return this.cut({ a: 'sab', b: 'sat', wind: .85, line: .62, r: 6.6, D: .09, dmg: 16, step: 3.2, stay: .8, turn: 3.8, ...o, fx: () => { const p = this.loc(0, 1.12, .6), q = this.loc(0, 1.08, 6.8); f.bolt(p, q, { c: CY, w: .20, dur: .26, j: 0, k: 1 }); this.S.ex.wave(() => this.loc(0, 1.12, 1.9), { r: .9, T: .32, n: 2, d: X(Math.sin(this.yaw), 0, Math.cos(this.yaw)) }); f.sparks(q, 14, { c: ICE, v: [2, 8], L: [.15, .4] }); } }); }
  // 一秒、二秒、三秒: 右、左、突き
  *seconds() { if (yield* this.cut({ a: 'sax', b: 'b4sl', wind: .9, dir: -1, tilt: .10, dmg: 14, stay: 0, v: 'sec' })) return; if (yield* this.cut({ a: 'saw', b: 'b4sr', wind: .56, dir: 1, tilt: -.10, dmg: 14, stay: 0 })) return; yield* this.thrust({ wind: .72, stay: .95 }); }
  // 時計塔の長針: 大きく振り下ろして、地を割る
  *tower(o = {}) {
    const g = this.g, f = g.fx, ex = this.S.ex; return yield* this.cut({ e: TWR, a: 'twu', b: 'twd', wind: 1.1, line: 1.15, r: 7.6, D: .12, dmg: 24, heavy: 1, step: 2.0, stay: .95, turn: 3.8, cr: 1.7, v: 'twr', ...o, fx: () => { f.arc(this.loc(0, 1.35, .3), this.yaw, { r: 3.0, span: 3.1, tilt: Math.PI / 2, dir: 1, dur: .38, c: CY, k: 1.2, w: .6 }); f.slam(this.loc(0, 0, 2.2), 1.45, .7, WAVE); SB.se.slam(.8); ex.toll(.5, 1.1); f.shock(this.loc(0, .6, 2.2), 10, .030, .5); for (let i = 0; i < 6; i++) { const p = this.loc(0, 0, 1.9 + i * 1.05); f.pillar(p, { r: .32, h: 2 + i * .4, c: i % 2 ? '#1c9fe0' : '#7fe6fa', dur: .5, delay: i * .035, k: .9 }); if (i % 2 === 0) f.crack(p, 2.2, 1.2, CY); } ex.bits(this.loc(0, .3, 2.4), 14, { v: 3, up: 4 }); g.shake(.3); } });
  }
  // 長針、回れ: 塔の長針を一周させて薙ぐ
  *around(o = {}) {
    const g = this.g, f = g.fx, z = this.z, R = 4.5, W = this.beat(o.wind || 1.0), D = .30; SB.se.cue(); this.eq(TWR); this.po('twr', 8); z.face('cold'); this.clock(W, 1.7); if (!o.q) this.say('ard'); f.telegraph({ type: 'circle', r: R, p: this.pos, dur: W, follow: m => { m.position.x = this.pos.x; m.position.z = this.pos.z; } }); let t = 0, gl = 0; while (t < W - D * .45) { const dt = yield; t += dt; if (t < W * .7) this.turn(dt, 3); this.zk = t < W * .68 ? 1 : .15; if (!gl && t > W - .36) { gl = 1; this.glint(); } }
    this.zk = 1; this.po('tws', 26, .84); z.face('shout', .5); this.swing = 1; SB.se.whoosh(1.4); SB.se.swing(1); let k = 0, hit = false; while (k < D) { const dt = yield; k += dt; this.spn = 360 * Ease.io2(clamp(k / D)); if (!hit && k > D * .4) { hit = true; this.arcs(-1, R, 1.05, 0, { o: { span: 6.25, dur: .4 } }); f.wave({ p: this.pos, r0: .7, speed: 20, max: 5.4, w: .4, k: 1.1, c: CY, wall: .6 }); f.snowBurst(this.pos, 1.8, 20, 8); g.shake(.3); if (this.dist() < R + .1 && this.hurt({ dmg: o.dmg || 20, heavy: 1, from: this.pos, knock: 12 }) === 'parry') { yield* this.recoil(); return true; } } }
    this.spn = 0; yield* this.wait(.06); this.swing = 0; if (o.stay === 0) return; yield* this.wait(o.stay || .75); this.eq(SEC); this.po('sa', 7, .9);
  }
  // すれ違う針: 残像を残して、一直線に駆けぬける
  *dash(o = {}) {
    const g = this.g, f = g.fx, z = this.z, ex = this.S.ex, W = this.beat(o.wind || .95), L = 19; SB.se.cue(); this.eq(SEC); this.po('sab', 8); z.face('cold'); this.clock(W); this.say('dsh'); f.telegraph({ type: 'line', r: L, w: 1.3, p: this.pos, a: this.yaw, dur: W, follow: m => { m.rotation.y = this.yaw; m.position.x = this.pos.x; m.position.z = this.pos.z; } }); let t = 0, gl = 0; while (t < W) { const dt = yield; t += dt; if (t < W * .74) this.turn(dt, 4.4); this.zk = t < W * .70 ? 1 : .12; if (!gl && t > W - .34) { gl = 1; this.glint(); } }
    this.zk = 1; const dx = Math.sin(this.yaw), dz = Math.cos(this.yaw); this.po('b4dash', 30, .84); z.face('shout', .4); this.swing = 1; this.solid = false; this.glide = 1; ex.stand({ T: .3, out: .5 }); SB.se.whoosh(1.5); SB.se.swing(1); f.snowBurst(this.pos, 1, 20, 10); f.shock(X(this.pos.x, 1.1, this.pos.z), 9, .030, .4); g.shake(.35); const p0 = this.pos.clone(); let done = false, run = 0, ft = 0, gh = 3.2;
    while (run < L) { const dt = yield, m = 44 * dt * (1 - smooth(L * .55, L, run) * .85); run += m; this.pos.x += dx * m; this.pos.z += dz * m; ft += dt; if (run > gh) { gh += 4.2; ex.stand({ T: .16, out: .45, k: .7 }); } if (ft > .03) { ft = 0; f.sparks(this.tip(), 6, { c: ICE, v: [2, 9], L: [.2, .5] }); ex.leaves(X(this.pos.x, 1, this.pos.z), 1, { v: 1.4, up: 1, h: .5, r: .3, L: 1.4 }); f.snowBurst(this.pos, .5, 4, 6); } const d = this.dist(); if (!done && d < 1.75) { done = true; f.slash(X(this.hero.pos.x, 1.15, this.hero.pos.z), { r: 2.6, dur: .26, c: CY }); if (this.hurt({ dmg: 21, heavy: 1, from: this.pos, knock: 12 }) === 'parry') { this.stagger(12); yield* this.recoil(); return true; } } if (Math.hypot(this.pos.x, this.pos.z) > 18.4) break; }
    f.bolt(X(p0.x, 1.1, p0.z), X(this.pos.x, 1.05, this.pos.z), { c: CY, w: .26, dur: .34, j: 0, k: .9 }); this.solid = true; this.glide = 0; this.swing = 0; z.plant(); f.snowBurst(this.pos, .9, 14, 7); g.shake(.2); this.po('sar', 9); yield* this.wait(o.stay === undefined ? .6 : o.stay); this.po('sa', 7, .9); yield* this.wait(.2);
  }
  // 歯車を転がす: 線の上を走る大きな歯車
  *roll() {
    const g = this.g, f = g.fx, z = this.z, ex = this.S.ex, n = this.phase === 2 ? 5 : 3;
    for (let i = 0; i < n; i++) { const W = this.beat(i ? .48 : .95), L = 23; let ya = this.aim(); if (!i) { SB.se.cue(); this.say('gea'); } this.eq({ R: 'geh' }); this.po('geb', i ? 14 : 8); z.face('cold'); f.telegraph({ type: 'line', r: L, w: 1.2, p: this.pos, a: ya, dur: W, follow: m => { m.rotation.y = ya; m.position.x = this.pos.x; m.position.z = this.pos.z; } }); if (!i) this.clock(W); let t = 0, go = 0; while (t < W) { const dt = yield; t += dt; this.turn(dt, 6); if (t < W * .62) ya = this.aim(); if (!go && t > W - .08) { go = 1; this.po('get', 26, .8); z.face('shout', .3); SB.se.swing(1); } } this.eq(nil); this.gear(ya); g.shake(.12); f.burst(this.loc(0, 1.05, 1.2), 1.6, CY, .2, .7); }
    yield* this.wait(.65); this.eq(SEC); this.po('sa', 7, .9); yield* this.wait(.25);
  }
  gear(a, v = 21) { const ex = this.S.ex, d = X(Math.sin(a), 0, Math.cos(a)), o = { on: true, t: 0, hit: false, a, d, p: X(this.pos.x + d.x * 1.1, .72, this.pos.z + d.z * 1.1), v }; o.e = ex.cog(() => o.p, { k: 'gea', sc: .72, yaw: a + Math.PI / 2, w: -v / .72, T: 3, pop: .08, out: .14, free: 1, se: .1 }); this.gears.push(o); SB.audio.play('slashH', { gain: .3, rate: .8, rev: .8 }); ex.tick(1.2, .7); }
  // 十二の針: 背に文字盤を開き、並べた針を、拍に合わせて放つ
  *needles() {
    const n = this.phase === 2 ? 8 : 5, f = this.g.fx, z = this.z, ex = this.S.ex, L = []; SB.se.cue(); this.eq(nil); this.po('ten', 9); z.face('eyel'); this.say('ndl'); const mid = () => this.loc(0, 1.75, -.75); let t = 0; ex.dial(mid, { r: 1.55, tilt: 82, T: 3.2, in: .3, qf: () => this.yaw, vm: 90, vh: 14, k: .85 }); ex.power(3);
    const at = i => { const a = (i / (n - 1) - .5) * 3.5; return this.loc(Math.sin(a) * 1.75, 1.75 + Math.cos(a) * 1.15, -.55); }, pose = dt => { t += dt; this.turn(dt, 3); L.forEach((o, i) => { if (o.on && o.st === 0) { o.G.position.lerp(at(i), .3); o.G.position.y += Math.sin(t * 4 + i) * .02; o.G.scale.setScalar(Math.min(1, o.G.scale.x + .08)); } }); };
    for (let i = 0; i < n; i++) { const o = this.orbs.find(o => !o.on); if (!o) break; Object.assign(o, { on: true, st: 0, t: 0, ref: false, sp: 20, aim: false }); o.G.visible = true; o.G.position.copy(at(i)); o.G.scale.setScalar(.01); L.push(o); f.burst(o.G.position, .9, CY, .2, .6); ex.tick(.7, 1 + i * .06); let w = .10; while (w > 0) { const dt = yield; w -= dt; pose(dt); } }
    let w = this.beat(.5); while (w > 0) { const dt = yield; w -= dt; if (w < .22) L[0].aim = true; pose(dt); } this.po('plm', 16, .8); z.face('shout', .6);
    for (const [i, o] of L.entries()) { if (L[i + 1]) L[i + 1].aim = true; if (o.on && o.st === 0) { o.st = 1; o.t = 0; _a.copy(this.hero.pos).addScaledVector(this.hero.vel, .16).setY(1.1).sub(o.G.position).normalize(); o.v.copy(_a).multiplyScalar(20); SB.se.fire(); ex.tick(1, 1.4); f.burst(o.G.position, 1.8, CY, .16, .8); f.sparks(o.G.position, 8, { c: ICE, v: [2, 8], L: [.15, .35] }); this.z.kick = .5; } let q = SB.music.toBeat(.2, this.phase === 2 ? .5 : 1); while (q > 0) { const dt = yield; q -= dt; pose(dt); } }
    z.face('calm'); yield* this.wait(.4); this.eq(SEC); this.po('sa', 7, .9); yield* this.wait(.45);
  }
  // 秒針が飛ぶように消えて、相手の後ろに立つ
  *behind() {
    const g = this.g, f = g.fx, z = this.z, ex = this.S.ex, n = this.phase === 2 ? 2 : 1;
    for (let k = 0; k < n; k++) {
      SB.se.cue(); this.po('sas', 12); z.face('shut'); if (!k) this.say('skp'); yield* this.wait(k ? .14 : .26); ex.stand({ T: .25, out: .55, k: .9 }); ex.tick(1.2, 1.25); ex.leaves(X(this.pos.x, 1.1, this.pos.z), 6, { v: 1.6, up: 1.2, h: .5, r: .25, L: 1.4 }); z.disT = 1; this.solid = false; yield* this.wait(.12);
      const W = this.beat(1.05), R = 4.1, h = this.hero, a = h.face + Math.PI + rnd(-.9, .9), q = X(h.pos.x + Math.sin(a) * 1.9, 0, h.pos.z + Math.cos(a) * 1.9), m = Math.hypot(q.x, q.z); if (m > 17) q.multiplyScalar(17 / m); f.telegraph({ type: 'circle', r: R, p: q, dur: W }); this.pos.copy(q); this.yaw = this.aim(); this.snap(); z.dis = 1; this.clock(W, 1.5); let t = 0, up = 0, gl = 0; const D = .30, t1 = W - D * .45; f.emit({ p: X(q.x, .2, q.z), n: 20, disc: .7, c: ICE, k: 2.2, v: [.5, 2], rise: 4, L: [.5, 1], s: [.05, .13], T: T.GLOW });
      while (t < t1) { const dt = yield; t += dt; if (!up && t > W - .66) { up = 1; this.solid = true; z.dis = .9; z.disT = 0; this.po('sax', 12); z.face('cold'); ex.tick(1.4, .8); ex.wave(X(q.x, .06, q.z), { r: 1.6, T: .4, fl: 1, n: 2 }); } if (up) { this.turn(dt, 4); this.zk = t > W - .40 ? .15 : 1; } if (!gl && t > W - .34) { gl = 1; this.glint(); } }
      this.zk = 1; this.po('b4sl', 26, .84); z.face('shout', .4); this.swing = 1; SB.se.whoosh(1.4); SB.se.swing(1); this.say('atk'); let u = 0, hit = false; while (u < D) { const dt = yield; u += dt; this.spn = -360 * Ease.io2(clamp(u / D)); if (!hit && u > D * .4) { hit = true; this.arcs(1, R, 1.0, 0, { o: { span: 6.25, dur: .4 } }); f.snowBurst(this.pos, 1.7, 20, 8); g.shake(.3); if (this.dist() < R + .1 && this.hurt({ dmg: 19, heavy: 1, from: this.pos, knock: 12 }) === 'parry') { yield* this.recoil(); return; } } } this.spn = 0; yield* this.wait(.05); this.swing = 0; yield* this.wait(k < n - 1 ? .18 : .7);
    }
    this.po('sa', 7, .9);
  }
  // 残像: 一度斬り、少し前の自分が、別の側から同じ太刀をくり返す
  *twice() {
    const g = this.g, f = g.fx, ex = this.S.ex, n = this.phase === 2 ? 3 : 2, T0 = ex.now(); let th = 0; const cl = this.t; if (yield* this.cut({ a: 'sax', b: 'b4sl', wind: .95, dir: -1, tilt: .10, dmg: 14, stay: 0, at: () => { th = this.t - cl; } })) return; th += .10; this.say('ech'); this.po('sar', 9); this.z.face('calm'); const s0 = rnd(1) < .5 ? 1 : -1;
    for (let i = 0; i < n; i++) {
      const h = this.hero.pos, W = this.beat(i ? .62 : .95), a = this.aim() + s0 * [1.35, -1.35, Math.PI][i], p = X(h.x + Math.sin(a) * 2.5, 0, h.z + Math.cos(a) * 2.5), R = 3.9; { const m = Math.hypot(p.x, p.z); if (m > 19) p.multiplyScalar(19 / m); } const ya = Math.atan2(h.x - p.x, h.z - p.z), ld = Math.min(th, W - .06); ex.echo({ at: T0 + th - ld, len: ld + .28, wait: W - ld, p, yaw: ya, out: .3, k: .95 }); f.telegraph({ type: 'sector', r: R, w: 1.35, p, a: ya, dur: W, hold: .08 }); ex.dial(X(p.x, .05, p.z), { r: 1.35, T: W + .2, in: .12, s: 0, vs: 360 / W, tick: .3, k: .7, se: 0, yaw: ya + Math.PI }); ex.tick(1, .9);
      let t = 0; while (t < W) { const dt = yield; t += dt; this.turn(dt, 2.4); } this.arcs(-1, R, 1.05, .10, { p: X(p.x, 1.05, p.z), a: ya }); SB.se.whoosh(1); SB.se.swing(1); g.shake(.14); const x = this.hero.pos.x - p.x, zz = this.hero.pos.z - p.z, d = Math.hypot(x, zz); if (d < R + .2 && Math.abs(angDiff(ya, Math.atan2(x, zz))) < 1.40) this.hurt({ dmg: 12, from: p, knock: 8 });
    }
    yield* this.wait(.75); this.po('sa', 7, .9); yield* this.wait(.2);
  }
  // 時止め: 世界が止まり、色がぬける。その間に斬り線を置いていき、動き出すと、置いた順に走る
  *freeze() {
    const g = this.g, f = g.fx, z = this.z, ex = this.S.ex, h = this.hero, n = this.phase === 2 ? 6 : 4, W = this.beat(1.0); this.hc = 3; SB.se.cue(); this.eq(SEC); this.po('sas', 9); z.face('eyel'); this.say('stp'); ex.power(W + 1.6); ex.dial(() => this.loc(0, 2.25, -.5), { r: 1.05, tilt: 82, T: W + 1.3, in: .3, qf: () => this.yaw, s: 0, vs: 360 / W, tick: .5, k: .95 }); let t = 0; while (t < W) { const dt = yield; t += dt; this.turn(dt, 3); }
    // 止まる(攻撃を受けている最中や、奥義の最中には止めない)
    const T_ = .22 + n * .13; this.free = 1; this.keep(1); this.solid = false; SB.audio.duckTo(700, .08); ex.toll(.8, .6); ex.wave(X(this.pos.x, .06, this.pos.z), { r: 9, T: .7, fl: 1, k: .8, n: 2 }); f.shock(X(this.pos.x, 1.2, this.pos.z), 12, .030, .6); const hp = h.pos.clone().setY(0), L = [], c0 = rnd(TAU); let u = 0, i = 0;
    while (u < T_) {
      g.slow(.03, .12); g.post.u.desat.value = Math.max(g.post.u.desat.value, .92); const dt = yield, r = dt / Math.max(g.ts || 1, .02); u += Math.min(r, .05);
      if (i < n && u > .14 + i * .13) { // 置く場所へ飛び、相手をつらぬく線を一本置く
        const a = c0 + i * 2.4, of = i % 2 ? rnd(.9, 1.7) * (i % 4 === 1 ? 1 : -1) : 0, R0 = 6.4, q = X(hp.x + Math.sin(a) * R0 + Math.cos(a) * of, 0, hp.z + Math.cos(a) * R0 - Math.sin(a) * of), ya = a + Math.PI, m = Math.hypot(q.x, q.z), cut = m > 20.5 ? m - 20.5 : 0; if (cut) q.multiplyScalar(20.5 / m); ex.stand({ T: .9, out: .6, k: .75 }); this.pos.copy(q); this.yaw = ya; this.snap(); this.po(i % 2 ? 'b4sr' : 'b4sl', 30, .9); ex.tick(1.1, 1 + i * .08); const d = X(Math.sin(ya), 0, Math.cos(ya)), len = 13.5, e = ex.cut(X(q.x + d.x * len / 2, 1.10, q.z + d.z * len / 2), { v: d, L: len, w: .085, hit: 0, own: 1, T: 99 }); L.push({ p: q.clone(), d, ya, len, e }); i++;
      }
    }
    // 動き出す
    this.free = 0; this.solid = true; SB.audio.duckTo(20000, .15); ex.glass(.8); ex.tick(1.6, 1); ex.revSe(.25, .7); this.yaw = this.aim(); this.po('snp', 14); z.face('cold'); const W1 = this.beat(.85), gp = SB.music.toBeat(.22, .5); L.forEach((o, i) => { o.W = W1 + i * clamp(gp, .16, .34); o.t = 0; f.telegraph({ type: 'line', r: o.len, w: .62, p: o.p, a: o.ya, dur: o.W, hold: .06 }); this.lines.push(o); });
    let w = L[L.length - 1].W + .25; while (w > 0) { const dt = yield; w -= dt; this.turn(dt, 3); } this.keep(0); this.say('mov'); yield* this.wait(.55); this.po('sa', 7, .9); yield* this.wait(.2);
  }
  // 十二時の舞(第二幕): 四つの太刀から、塔の長針へ
  *dance() { const c = (a, b, dir, wind, o) => this.cut({ a, b, dir, wind, dmg: 12, stay: 0, tilt: dir * -.12, turn: 5, step: 2.6, ...o }); if (yield* c('sax', 'b4sl', -1, .85, { v: 'dnc' })) return; if (yield* c('saw', 'b4sr', 1, .48)) return; if (yield* c('sal', 'saa', 1, .52, { tilt: -.95, y: 1.2 })) return; if (yield* this.around({ wind: .70, stay: 0, dmg: 15, q: 1 })) return; yield* this.tower({ wind: .78, stay: 1.15, v: 0 }); }
  // 針の雨(第二幕)
  *spikes() {
    const g = this.g, f = g.fx, z = this.z, ex = this.S.ex, n = 11; SB.se.cue(); this.eq(nil); this.po('sky', 9); z.face('eyel'); this.say('spk'); ex.dial(() => X(this.pos.x, 6.2, this.pos.z), { r: 3.4, T: 3.6, in: .5, k: .8, vm: 200, vh: 20, yaw: this.yaw, c: CY }); ex.power(3); yield* this.wait(.5);
    for (let i = 0; i < n; i++) { const me = i % 2 === 0, a = rnd(TAU), r = me ? 0 : rnd(2.5, 7), h = this.hero, p = X(h.pos.x + Math.sin(a) * r + (me ? h.vel.x * .35 : 0), 0, h.pos.z + Math.cos(a) * r + (me ? h.vel.z * .35 : 0)), d = Math.hypot(p.x, p.z); if (d > 20) p.multiplyScalar(20 / d); const W = this.beat(1.1); f.telegraph({ type: 'circle', r: 1.9, p, dur: W }); ex.spike(p, { T: .20, wait: Math.max(0, W - .20), h: 11, sc: 1.35, stay: .7, hit: 0, warn: 0 }); this.drops.push({ p, t: 0, W, r: 1.95 }); yield* this.wait(SB.music.toBeat(.16, .5)); }
    z.face('calm'); this.eq(SEC); this.po('sa', 7, .9); yield* this.wait(.95);
  }
  // 割れた鈴(第二幕): 頭上の大きな鈴を三度鳴らし、輪を広げる
  *bell() {
    const z = this.z, ex = this.S.ex, n = 3; SB.se.cue(); this.eq(nil); this.po('sky', 9); z.face('cold'); this.say('bel'); let w = this.beat(1.1, 1.5); const b = ex.bell(() => X(this.pos.x, 4.7, this.pos.z), { sc: 1.9, T: 9, in: .35 }); while (w > .14) { const dt = yield; w -= dt; this.turn(dt, 2); }
    for (let i = 0; i < n; i++) { this.po('osa', 24, .8); z.face('shout', .3); yield* this.wait(Math.max(.02, w)); b.toll(1.2, 1 - i * .06, 1.3); this.ringOut(13.5, 12, i === n - 1 ? 1.2 : .9); w = SB.music.toBeat(.62, 1.5); if (i < n - 1) { yield* this.wait(.18); this.po('sky', 14); let q = w - .32; while (q > 0) q -= yield; w = .14; } }
    yield* this.wait(.3); b.break(); z.face('calm'); yield* this.wait(.55); this.eq(SEC); this.po('sa', 7, .9);
  }
  ringOut(sp, dmg, k = 1) { const f = this.g.fx, p = this.pos.clone().setY(0); this.rings.push({ s: f.wave({ p, r0: .9, speed: sp, max: 27, w: .8, k: 1.7, wall: 1.5, c: CY }), d: dmg, p }); f.shock(X(p.x, .8, p.z), 16, .028 * k, .8); f.burst(X(p.x, 1.0, p.z), 3 * k, CY, .32, .7); this.g.glare(.6); this.rg = Math.max(this.rg, .3); SB.se.slam(.5); this.g.shake(.35 * k); f.light(X(p.x, 1.3, p.z), CY, 46, .4); f.snowBurst(p, 1.2, 12, 8); }
  // 十三時の鐘: 拍に合わせて弾き続ける見せ場
  *grandToll() {
    const g = this.g, f = g.fx, z = this.z, ex = this.S.ex; this.inv = true; g.cutIn('hour'); g.after(1.2, () => g.ui.call('拍に合わせて弾け', 0, 1.8)); this.cry(1); this.eq(SEC); this.po('sah', 9); z.face('shut'); this.say('big', { wait: .1 }); yield* this.wait(1.08); ex.stand({ T: .4, out: .6 }); z.disT = 1; this.solid = false; yield* this.wait(.28); this.pos.set(0, 0, -3); this.yaw = this.aim(); this.snap(); z.dis = 1; z.disT = 0; this.solid = true; yield* this.wait(.3); f.slam(this.pos, 1.9, .7, WAVE); SB.se.slam(.8); g.shake(.5); g.wide = 1; ex.power(14);
    const pat = [3, 3, 3, 1.5, 1.5, 3, 1.5, 1.5, 1.5, 3], be = SB.music.beat, D = ex.dial(X(0, .055, -3), { r: 5.6, T: 40, in: .7, k: .9, h: 0, m: 0, sp: 1, yaw: 0 }), b = ex.bell(X(0, 7.4, -3), { sc: 3.1, T: 40, in: .5, yaw: 0 }); let t0 = this.beat(1.2, 3), m0 = 0;
    for (let i = 0; i < pat.length; i++) {
      const last = i === pat.length - 1, a = i % 2 ? 'saw' : 'sax', c = i % 2 ? 'b4sr' : 'b4sl', m1 = m0 + 390 / pat.length; let t = 0, go = 0; this.po(last ? 'sau' : a, 11); while (t < t0) { const dt = yield; t += dt; D.m = lerp(m0, m1, Ease.io(clamp(t / t0))); D.h = D.m / 12; this.turn(dt, 1.6); if (!go && t > t0 - .09) { go = 1; this.po(last ? 'sal' : c, 26, .8); this.swing = 1; SB.se.swing(1); } } m0 = m1;
      this.arcs(i % 2 ? 1 : -1, last ? 5 : 4.4, 1.1, i % 2 ? -.1 : .1); b.toll(last ? 1.5 : 1, last ? .8 : 1 - (i % 3) * .05, 1.2); this.ringOut(15, 10, last ? 1.3 : .9); { const p = D.at(m1 / 30, .84); f.pillar(p, { r: .3, h: rnd(2.4, 5), c: i % 2 ? CY : '#7fe6fa', dur: .7, k: .8 }); } t0 = SB.music.toBeat(pat[i] * be * .72, 1.5);
    }
    this.swing = 0; yield* this.wait(.7); D.crack(1); b.break(); D.end(1.0); z.face('hurt', 1); yield* this.wait(.9); g.wide = 0; this.inv = false; g.ui.call('針が止まった', 1); this.po('sa', 6); this.script = null; this.next = this.broken();
  }
  // 登場: 時計を閉じて、剣を立てて礼をする
  intro(n) { const g = this.g, f = g.fx, z = this.z, ex = this.S.ex; if (n % 2) { this.act = 'in'; ex.lid(0); ex.tick(1.4, .8); ex.dial(X(this.pos.x, .05, this.pos.z), { r: 2.6, T: 2.6, in: .5, vm: 260, vh: 22, yaw: this.yaw + Math.PI, k: .8 }); g.after(.34, () => { if (this.act === 'in') { this.eq(SEC); this.po('sas', 11); } }); g.shake(.12); } else { this.po('sa', 13, .8); this.swing = 1; g.after(.3, () => { this.swing = 0; }); SB.se.swing(1); ex.toll(.7, .9); f.shock(this.loc(0, 1.4, 1), 10, .024, .6); f.wave({ p: this.pos, r0: .7, speed: 18, max: 26, w: .8, k: 1.1, c: CY }); g.shake(.25); g.after(.12, () => this.glint()); } }

  // ── 毎コマ ──
  update(dt) {
    const b0 = BS.k; BS.k = K; try { this.step(dt); } finally { BS.k = b0; }
  }
  step(dt) {
    const g = this.g, f = g.fx, z = this.z, S = this.S, U = this.U, h = g.hero, cut = g.state === 'cut' || g.state === 'title', fp = this.fp; if (!this.snd && SB.audio.ready) { this.snd = 1; try { this.ns.sndInit(); } catch (e) { console.warn(e); } }
    this.tick(dt); if (h && h.pos) { fp.pos.copy(h.pos).setY(0); fp.y = h.ly0 || 0; fp.yaw = h.face || 0; fp.G.position.copy(fp.pos); fp.G.updateMatrixWorld(true); }
    // 場面ごとの姿
    const set = (k, w, e, c, q) => { if (this.pn !== k || this.act !== q) { this.act = q; this.eq(e); this.po(k, w, .92); z.face(c); } };
    if (this.sleep) set('was', 5, { R: 'sec', L: 'wch' }, 'calm', 'sleep'); else if (this.act === 'sleep') { if (!cut) { this.act = ''; this.eq(SEC); this.po('sa', 7, .9); } }
    else if (this.dying) { if (this.act !== 'end') { this.act = 'end'; this.eq(nil); this.po('b4end', 6, .95); z.face('smile'); S.ex.dial(() => X(this.pos.x, .05, this.pos.z), { r: 2.4, T: 3, in: .4, rev: 1, vm: -420, vh: -40, k: .85 }); S.ex.power(3, -1); } if (this.dying > 1.05) z.disT = .85; }
    else if (this.down && this.hold && this.pierced) { if (this.act !== 'prc') { this.act = 'prc'; this.eq(nil); this.po('b4prc', 14, .8); z.face('hurt'); } }
    else if (this.down) { if (this.act !== 'down') { this.act = 'down'; this.eq(TWR); this.po('b4lean', 9, .85); z.face('hurt'); const D = S.ex.dial(X(this.pos.x, .05, this.pos.z), { r: 1.8, T: 3, in: .1, k: .8 }); S.after(.18, () => D.crack(1)); } }
    else if (this.act === 'down' || this.act === 'prc') { this.act = ''; this.eq(SEC); this.po('sa', 7, .9); z.face('calm'); }
    else if (g.state === 'cut' && this.phase === 2 && this.crO !== undefined) { if (this.act !== 'p2') { this.act = 'p2'; this.eq(SEC); this.po('sar', 7, .9); z.face('shut'); } else if (this.hP < -.32 && this.pn !== 'sky') { this.eq(nil); this.po('sky', 8, .85); z.face('cold'); S.ex.power(5); S.ex.dial(() => this.loc(0, 1.9, -1.1), { r: 2.3, tilt: 84, T: 4.6, in: .7, qf: () => this.yaw, vm: 620, vh: 52, k: 1 }); } }
    else if (this.act === 'p2') { this.act = ''; this.eq(SEC); this.po('sa', 7, .9); }
    const sp = this.vel.length(); if (this.pn === 'sa' && sp > 1.2) this.po('walk', 7, .9); else if ((this.pn === 'walk' || this.pn === 'rest') && sp < .6 && !this.sleep) this.po('sa', 7, .9); this.pn = z.pn; if (z.pn === 'run' && sp < 5.4) this.po('walk', 7, .9);
    // 揺れと光
    this.rg *= Math.exp(-6 * dt); this.jolt.multiplyScalar(Math.exp(-14 * dt)); z.jolt.copy(this.jolt); z.twv += this.twv; this.twv = 0; z.nodv += this.nodv * .6; this.nodv = 0; this.tv.set(0, 0, 0); this.hd.x = damp(this.hd.x, 0, 6, dt); z.rg = Math.max(z.rg, Math.min(.8, this.rg * .5)); U.uFl.value = Math.max(0, U.uFl.value - dt * 7); { const k = U.uFl.value; z.U.uGl.value.setRGB(.55 * k, .62 * k, .70 * k); }
    this.eyeK = damp(this.eyeK, this.sleep ? .3 : this.down ? .2 : this.phase === 2 ? 1.5 : 1, 5, dt); if (!z.mv) z.eyT = clamp(.25 + this.eyeK * .45, .2, 1.4); if (this.voice) z.talk = this.voice.mouth();
    // 時が止まっている間は、本人と仕掛けだけが、ふつうの速さで動く
    const real = this.free ? Math.min(.05, dt / Math.max(g.ts || 1, .02)) : dt, dz = real * this.zk; S.time += real; S.state = 'play'; for (let i = S.timers.length - 1; i >= 0; i--) { const e = S.timers[i]; if (e && (e.t -= real) <= 0) { S.timers.splice(i, 1); try { e.f(); } catch (x) { console.error(x); } } }
    z.update(dz); try { S.ex.update(real); S.guns.update(real); } catch (e) { console.error('飾りの部品を片づけて続ける', e); try { S.ex.clear(); S.guns.clear(); } catch (_) {} } for (const t of this.fist) t.update(f.now);
    if (this.hc > 0 && g.state === 'battle') this.hc = Math.max(0, this.hc - dt * .12);
    this.air(dt); this.ringStep(); this.orbStep(dt); this.gearStep(dt); this.lineStep(dt); f.beams.forEach(b => { b.m.visible = false; });
  }
  air(dt) { if (this.phase !== 2 || !this.alive && !this.dying) return; const f = this.g.fx; if (Math.random() < dt * 30) f.emit({ p: X(rnd(-20, 20), .1, rnd(-20, 20)), n: 1, c: ['#8fe9ff', CY, '#ff5a78'], k: 2.2, v: [.1, .6], rise: 2.8, L: [1.2, 2.8], s: [.05, .13], T: T.GLOW }); if (Math.random() < dt * 5) this.S.ex.leaves(X(this.pos.x + rnd(-4, 4), rnd(1.5, 4), this.pos.z + rnd(-4, 4)), 1, { v: .8, up: .4, L: 3 }); }
  // 走る歯車
  gearStep(dt) {
    const g = this.g, f = g.fx, h = this.hero; if (!this.gears.length) return; for (const o of this.gears) { o.t += dt; o.p.addScaledVector(o.d, o.v * dt); if (Math.random() < dt * 30) f.sparks(X(o.p.x, .08, o.p.z), 3, { c: ICE, v: [1, 5], up: 1, L: [.15, .4], s: [.03, .07] }); const x = h.pos.x - o.p.x, z = h.pos.z - o.p.z, al = x * o.d.x + z * o.d.z, sd = Math.abs(x * o.d.z - z * o.d.x); if (!o.hit && Math.abs(al) < .85 && sd < .85) { const r = this.hurt({ dmg: 13, from: o.p, knock: 8 }); if (r !== 'none') { o.hit = true; if (r === 'parry') { o.on = false; o.e.break(); } } } if (Math.hypot(o.p.x, o.p.z) > 24 || o.t > 2.6) { if (o.on) o.e.kill(); o.on = false; } } this.gears = this.gears.filter(o => o.on);
  }
  // 置いた斬り線と、降ってくる針
  lineStep(dt) {
    const g = this.g, f = g.fx, h = this.hero, ex = this.S.ex;
    if (this.lines.length) { for (const o of this.lines) { o.t += dt; if (o.t < o.W) continue; o.done = 1; ex.cutGo_(o.e); SB.se.swing(.8); g.shake(.10); const x = h.pos.x - o.p.x, z = h.pos.z - o.p.z, al = x * o.d.x + z * o.d.z, sd = Math.abs(x * o.d.z - z * o.d.x); f.sparks(X(o.p.x + o.d.x * clamp(al, 0, o.len), 1.1, o.p.z + o.d.z * clamp(al, 0, o.len)), 10, { c: ICE, v: [2, 8], L: [.15, .4] }); if (sd < .62 + .15 && al > -.4 && al < o.len + .3) this.hurt({ dmg: 11, from: X(h.pos.x - o.d.x, 0, h.pos.z - o.d.z), knock: 5 }); } this.lines = this.lines.filter(o => !o.done); }
    if (this.drops.length) { for (const o of this.drops) { o.t += dt; if (o.t < o.W) continue; o.done = 1; f.slam(o.p, o.r * .55, .25, WAVE); SB.se.slam(.4); g.shake(.16); if (Math.hypot(h.pos.x - o.p.x, h.pos.z - o.p.z) < o.r) this.hurt({ dmg: 13, from: o.p, knock: 8 }); } this.drops = this.drops.filter(o => !o.done); }
  }
}
SB.Boss4 = Boss4;
}
