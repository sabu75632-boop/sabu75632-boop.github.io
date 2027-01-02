'use strict';
// 主人公を四人から選ぶ。アイリスはもとのまま(hero.js)。キルシェ・ルミ・ここねは、それぞれの体・技・声(guest-k.js / guest-l.js / guest-n.js)を、このゲームの決まり(回避・弾き・ゲージ・被弾・とどめ)で動かす
// アイリスのほかの三人の部品は同じ名前(Stage や MV など)を使うので、SB を下じきにした別々の入れ物の中で動かす。ここねは体の作りがちがうので、ここの Guest を土台にした自分の形(solo/dev/koko.js の Miko)を持つ
{
const X = (x = 0, y = 0, z = 0) => new V3(x, y, z), T = SB.PT, HP = SB.Hero.prototype, K = .345, _a = X(), _b = X(), nap = (t = 16) => new Promise(r => setTimeout(r, t)), idle = function* () { while (true) yield; };
const C4 = L => L.map(c => c);

// ── 人ごとの言葉 ── 画面に出る文字。アイリスは、もとの文字のまま
const WHO = SB.WHO = {
  i: { btn: 'アイリス', full: 'アイリス・ミラリア', hud: 'Silver Bell', ogi: '銀鈴', fullMsg: '銀鈴、満ちる', near: '斬る', far: '放つ', heavy: '溜め斬り', prompt: '突き刺す', fail: '鈴の音は、まだ消えていない', win: '聖夜に、鈴が鳴る', load: 'Silver Bell を呼んでいます', key: '' },
  k: {
    btn: 'キルシェ', full: 'キルシェ・ノワール', hud: 'キルシェ・ノワール', ogi: 'デビルズ・フィナーレ', fullMsg: '魔力、満ちる', near: '攻める', far: '放つ', heavy: '溜め技', prompt: 'とどめの技', fail: '宴は、まだ終わっていない', win: '聖夜は、小悪魔のもの', load: 'キルシェ・ノワールを呼んでいます', key: 'k.',
    icon: 'M32 64C10 46 4 34 4 22 4 13 11 7 18 7c6 0 11 3 14 9 3-6 8-9 14-9 7 0 14 6 14 15 0 12-6 24-28 42z',
    minY: .30, speed: 6.8, streak: [1, .30, .75], line: '#ffd0ee', trail: ['#ffe6f7', '#ff3fae'], pet: ['#ffc4ec', '#ff5ab8', '#fff0fb', '#9a5cff'], pal: ['#ff5ab8', '#ffd0f2', '#b48cff'], hv: ['n21', 'n25'], ult: ['n40', 'f30'], fin: ['n20', 'n30'], sq: /^(n38|n39|n40)$/, dash: 4.3, warm: ['n26', 'n40', 'f12', 'f20'],
    say: {
      hello: ['name_1 name_2 name_4 name_3', 4], idle: ['idle_1 idle_2 idle_3', 0, [20, 28]], start: ['go_1 go_2 go_3', 4], retry: ['rise_1', 4], phase: ['kime_1 rise_1', 6], dodge: ['dodge_1 dodge_2 dodge_3 dodge_4', 4, [4, 7]], full: ['kime_1', 4, [4, 5]], heal: ['rise_1', 4], brace: ['big_1', 4, [8, 9]],
      hurt: ['hurt_1 hurt_2 hurt_3 hurt_4', 5, [.35, .4], 1], down: ['hurt_1 hurt_2 hurt_4', 5, [9, 12], 1], low: ['low_1', 5, [15, 16]], lose: ['ko_1', 9], win: ['win_1 win_2 name_6', 6], win_low: ['win_1 kime_2', 6], win_clean: ['name_6 win_2', 6], counter: ['atk_1 atk_2 atk_3', 2], parry: ['kime_1 back_1', 4, [3, 5]],
    },
  },
  l: {
    btn: 'ルミ', full: 'ルミ・ブライト', hud: 'ルミ・ブライト', ogi: 'ブライト・フィナーレ', fullMsg: '声援、満ちる', near: '攻める', far: '放つ', heavy: '溜め技', prompt: 'とどめの技', fail: 'ステージは、まだ続いている', win: '聖夜のステージ、大成功', load: 'ルミ・ブライトを呼んでいます', key: 'l.',
    icon: 'M32 5l8.300 17.800 19.500 2.600-14.300 13.500 3.600 19.300L32 48.700 14.900 58.200l3.600-19.300L4.200 25.400l19.500-2.600z',
    minY: 1.0, speed: 6.4, line: '#fff0d8', trail: ['#fffaf0', '#ff9a24'], pet: ['#ffe0a8', '#ff9a24', '#fff6e0', '#ff7f9f'], pal: ['#ff9a24', '#ffe0a8', '#ff7f9f'], hv: ['n21', 'n25'], ult: ['n40', 'f30'], fin: ['n20', 'n30'], dash: 4.3, warm: ['n16', 'n17', 'n20', 'n25', 'f20'],
    say: {
      hello: ['name_2 name_3 name_4 name_1', 4], idle: ['idle_1 idle_2 idle_3', 0, [20, 28]], start: ['go_1 go_2 go_3', 4], retry: ['rise_1', 4], phase: ['go_3 rise_1', 6], dodge: ['dodge_1 dodge_2 dodge_3 dodge_4', 4, [4, 7]], full: ['kime_2', 4, [4, 5]], heal: ['heal_1', 4], brace: ['dodge_2', 4, [8, 9]],
      hurt: ['hurt_1 hurt_2 hurt_3 hurt_4', 5, [.35, .4], 1], down: ['hurt_1 hurt_2 hurt_4', 5, [9, 12], 1], low: ['low_1', 5, [15, 16]], lose: ['ko_1', 9], win: ['win_1 win_2', 6], win_low: ['win_2 kime_1', 6], win_clean: ['win_1 win_2', 6], counter: ['atk_8 atk_11 atk_16', 2], parry: ['kime_2 atk_13', 4, [3, 5]], chance: ['chance_1', 4, [4, 5]],
    },
  },
  n: {
    btn: 'ここね', full: '桜守ここね', hud: '桜守ここね', ogi: '大封印・夢見桜', fullMsg: '桜、満ちる', near: '舞う', far: '放つ', heavy: '溜め技', prompt: 'とどめの技', fail: '桜は、まだ散っていない', win: '聖夜に、桜が咲く', load: '桜守ここねを呼んでいます', key: 'n.',
    icon: 'M32 30C19 23 20 9 27 4L32 10L37 4C44 9 45 23 32 30zM34.9 32.1C37.5 17.5 51.1 14.2 58 19.3L53.9 25.9L61.1 28.8C58.5 37 45.5 42.3 34.9 32.1zM33.8 35.4C48.4 33.4 55.8 45.4 53.1 53.5L45.5 51.6L45 59.4C36.4 59.5 27.4 48.7 33.8 35.4zM30.2 35.4C36.6 48.7 27.6 59.5 19 59.4L18.5 51.6L10.9 53.5C8.2 45.4 15.6 33.4 30.2 35.4zM29.1 32.1C18.5 42.3 5.5 37 2.9 28.8L10.1 25.9L6 19.3C12.9 14.2 26.5 17.5 29.1 32.1z',
    speed: 6.2, streak: [1, .52, .80], line: '#ffe3f0', pet: ['#ffd0e4', '#ff9fc8', '#fff3fa', '#9fd4ff'], pal: ['#ff8fc4', '#ffe3f0', '#6fc4ff'], hv: ['n10', 'n35'], ult: ['ult', 'f30'], fin: ['kime', 'n30'], dash: 2.5, warm: ['n8', 'n9', 'n25', 'n40', 'f5', 'f20', 'f30', 'ult'],
    say: {
      hello: ['start_2 atk_13 start_3', 4], idle: ['idle_1 idle_2 idle_3', 0, [20, 28]], start: ['test_1 start_2 start_3', 4], retry: ['start_2 test_1', 4], phase: ['ult_1 ultb_2', 6], dodge: ['dodge_1 dodge_2 dodge_3', 4, [4, 7]], full: ['ultb_1', 4, [4, 5]], heal: ['pt_heal1 pt_heal2', 4], brace: ['pt_big', 4, [8, 9]],
      hurt: ['hurt_1 hurt_2 hurt_3 test_4', 5, [.35, .4], 1], down: ['hurt_2 hurt_3', 5, [9, 12], 1], low: ['low', 5, [15, 16]], lose: ['lose', 9], win: ['win ult_4', 6], win_low: ['win', 6], win_clean: ['win ultb_4', 6], counter: ['atk_9 atk_10', 2], parry: ['dodge_3 atk_9', 4, [3, 5]], chance: ['stun_1 stun_2', 4, [4, 5]],
    },
  },
};

// ── 声 ── このゲームの場面の名前(SB.say の言葉)を、その人の声に読みかえる
class Voice {
  constructor(G) { this.G = G; this.V = G.ns.dvoice || G.ns.tvoice; this.pre = G.ns.dvoice ? 'd_' : G.ns.VT ? G.ns.VT.pre + '_' : 'lm_'; this.vol = 1; const V = this.V, say = V.say; V.say = function (L, q, p = 1, o) { return SB.bvoice && SB.bvoice.hold(p) ? false : say.call(this, L, q, p, o); }; /* 相手が話している間は、短い気合いを休む */ }
  get ok() { return this.V.ok; } get cur() { return this.V.cur; }
  setVol() { this.V.vol = this.vol; }
  async boot() {
    if (this.bt) return this.bt; const A = SB.audio, c = A.ctx, V = this.V; if (!c) return; return this.bt = (async () => {
      V.g = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -20; k.knee.value = 10; k.ratio.value = 3; k.attack.value = .004; k.release.value = .14; V.g.connect(k); k.connect(A.master); const r = c.createGain(); r.gain.value = .22; V.g.connect(r); r.connect(A.seR); this.dkn = c.createGain(); this.dkn.connect(A.comp); const two = [this.dkn.gain, A.bgmD.gain]; V.dk = { gain: { cancelScheduledValues: t => two.forEach(g => g.cancelScheduledValues(t)), setTargetAtTime: (v, t, k) => two.forEach(g => g.setTargetAtTime(v, t, k)) } }; if (SB.voice === this) this.route(); this.setVol(); this.G.ns.sndInit();
      try { const W = await SB.voicePack(this.G.key); let d = c; if (SB.small) try { const o = new OfflineAudioContext(1, 1, 24000); d = { decodeAudioData: b => o.decodeAudioData(b) }; } catch (e) {} await V.load(d, W); V.ok = true; if (this.want) { const [q, t] = this.want; this.want = null; if (c.currentTime - t < 1.2) this.say(q); } } catch (e) { console.warn('声なしで続けます', e); }
    })();
  }
  route() { const A = SB.audio; if (this.dkn) { A.bgmV.disconnect(); A.bgmV.connect(this.dkn); } }
  say(q, o = {}) {
    const S = WHO[this.G.key].say, e = S[q] || S[q.split('_')[0]]; if (!e) return false; const V = this.V; if (!V.ok) { if (SB.audio.ctx) this.want = [q, SB.audio.ctx.currentTime]; return false; }
    return !!V.say(e[0].split(' ').map(n => this.pre + n), q, e[1], { wait: o.wait, over: e[3], cd: e[2], d: .78 });
  }
  hush(q) { const V = this.V; if (!q) { V.pl = []; V.mq = null; } if (V.cur && (!q || V.cur.q === q)) V.hush(); }
  swing() {}
}

// 光の部品の見せ方だけを人ごとに変える包み。中身はゲームの物を使う
const fxView = (F, ex) => { const v = {}; for (let o = F; o && o !== Object.prototype; o = Object.getPrototypeOf(o)) for (const k of Object.getOwnPropertyNames(o)) { if (k === 'constructor' || k in v) continue; if (typeof F[k] === 'function') v[k] = F[k].bind(F); else Object.defineProperty(v, k, { get: () => F[k], set: x => { F[k] = x; }, enumerable: true, configurable: true }); } return Object.assign(v, ex); };

// スマホやメモリの少ない機械では、大きな絵を2048まで縮める。透ける所のある絵は、色が変わらないようにそのまま使う
const squeeze = async (u, w, h, cap) => { const c = (a, b) => { const e = document.createElement('canvas'); e.width = a; e.height = b; return e; }, b = await (await fetch(u)).blob(), a = await createImageBitmap(b, { resizeWidth: 48, resizeHeight: 48 }), s = c(48, 48), x = s.getContext('2d', { willReadFrequently: true }); x.drawImage(a, 0, 0, 48, 48); a.close(); const d = x.getImageData(0, 0, 48, 48).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return null; const k = cap / Math.max(w, h), t = c(Math.round(w * k), Math.round(h * k)), m = await createImageBitmap(b, { resizeWidth: t.width, resizeHeight: t.height, resizeQuality: 'high' }), y = t.getContext('2d'); y.imageSmoothingQuality = 'high'; y.drawImage(m, 0, 0, t.width, t.height); m.close(); return t; }; // 絵をほどいて縮める仕事を裏でさせる
const shrink = load => { const cap = 2048, solid = im => { const c = document.createElement('canvas'); c.width = c.height = 48; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, 48, 48); const d = x.getImageData(0, 0, 48, 48).data; for (let i = 3; i < d.length; i += 4) if (d[i] < 255) return false; return true; }; return function (u, ok, ...a) { return load.call(this, u, t => { const im = t.image, go = () => { const w = im && im.width, h = im && im.height; if (w && Math.max(w, h) > cap && solid(im)) { const k = cap / Math.max(w, h), c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); t.image = c; } if (ok) ok(t); }; if (im && im.width && Math.max(im.width, im.height) > cap && window.createImageBitmap) squeeze(u, im.width, im.height, cap).then(c => { if (c) t.image = c; if (ok) ok(t); }, go); /* 裏でできない機械では、今までどおり */ else go(); }, ...a); }; };

SB.fxView = fxView; SB.shrink = shrink; // 相手になる未来のアイリス(boss4.js)も使う

class Guest {
  constructor(g, key, ns) { this.g = g; this.key = key; this.ns = ns; this.D = WHO[key]; this.guest = true; this.scene = g.scene; this.vel = X(); this.atk = null; this.view = null; this.ly0 = 0; this.G = new THREE.Group(); this.li = []; }
  static async make(g, key) {
    if (!(window.SBG && SBG[key])) await SB.pack(key); g.hold = 1; const ns = Object.create(SB), P = THREE.TextureLoader.prototype, load = P.load; if (SB.small) P.load = shrink(load); try { SBG[key](ns); SBG[key] = null; await nap(); const h = new (ns.Kind || Guest)(g, key, ns); await h.build(); if (ns.Stride3) h.z.stride3 = new ns.Stride3(h);
      if (key === 't') fitNestMotion(h.z);
      return h; } finally { P.load = load; }
  }
  // 体と道具を作る。舞台・光・カメラはゲームの物をそのまま渡す
  async build() {
    const g = this.g, ns = this.ns, D = this.D, F = g.fx, me = this, sc = this.scene, was = new Set(sc.children), Z = ns.Body || ns.Devil, B0 = BS.k;
    const F2 = this.fist = [0, 1].map(() => { const t = new F.trail.constructor(40, D.trail[0], D.trail[1], 1.1); t.life = .17; sc.add(t.mesh); return t; }), db = F.debris.bind(F), li = F.light.bind(F);
    const fp = this.fp = { pos: X(), y: 0, vy: 0, pin: 0, v: X(), tl: X(), tv: X(), yaw: 0, yv: 0, roll: 0, rv: 0, idle: 0, fe: 0, ex: 0, G: new THREE.Group(), B: new THREE.Group(), arm: [1, -1].map(s => { const a = new THREE.Object3D(); a.v = a.r = 0; a.s = s; a.position.set(s * .3, 1.45, 0); return a; }), PT: Array.from({ length: 6 }, () => ({ o: new THREE.Object3D() })), get c() { return X(this.pos.x, this.y + (me.giant ? 1.75 : 1.1), this.pos.z); }, hit: (d, o) => this.push(d, o), scar() {}, hole() {}, open() {}, reset() {}, update() {}, lift: (y, t) => { fp.ty = y; fp.pin = t; fp.vy = 0; } }; fp.G.add(fp.B); fp.B.add(...fp.arm); this.sp = X();
    const S = this.S = Object.create(ns.Stage.prototype); ns.game = S; ns.fx = F;
    Object.assign(S, { r: g.r, scene: sc, cam: g.cam, post: g.post, world: g.world, foe: fp, boss: { phase: 1 }, ui: { get set() { return g.ui.set; }, call() {}, hud() {}, boss() {} }, stats: {}, timers: [], time: 0, state: 'play', stopT: 0, slowT: 0, slowK: 1, ts: 1, tr: 0, trT: 0, pn: 0, cp: X(0, 1.6, 6), cl: X(0, 1.1, 0), fov: 42, speed: 1, lv: 2, sec: -1, sc: 1, mode: 'near', dimT: 1, dim: 1, rageT: 0, cin: null, shots: null, hz: null, manual: false, squad: [], sqK: 1, sqT: 1, minY: D.minY, fx: fxView(F, { fist: F2, debris: (p, n, sp, s = .22, t) => db(p, Math.ceil(n * .7), sp, s * .42, t), light: (p, c, k, d) => li(p, c, k * (me.big ? 1 : .8), d) }) });
    S.shake = v => g.shake(v * .6); S.stop = t => g.stop(t * (this.big ? .75 : .55)); S.slow = (k, t) => { if (this.big) g.slow(k, t); }; S.centerOn = p => g.centerOn(p); S.blink = () => g.blink(); S.impact = (k, t) => { if (this.big) g.impact(k, t); }; S.pace = () => g.pace(); S.glare = k => g.glare(k * (this.big ? .9 : .5)); S.punch = v => g.punch(v * .6); S.flash = (c, a) => { if (this.big) g.flash(c, a); }; S.split = (a, k) => { if (this.big) g.split(a, k); };
    // 巨人が相手のときは、相手を入れる画だけ引いて、少し上を向く
    S.setCam = (c, cut) => { const q = ns.CF && ns.CF.cam ? ns.CF.cam({ ...c }, g.cam.aspect) : { ...c }; if (this.giant) { const w = smooth(.04, .2, q.k || 0); q.d = (q.d || 4) * lerp(1.10, 1.45, w); q.y = (q.y || 1.1) + .7 * w; q.h = (q.h || 1.2) + .2 * w; } S.shots = q; if (cut) S.snap = 1; };
    // アカリの「ぽふん」は一時的に火花を消し、delete で元に戻す。元の関数は一段下に残す。
    if (SB.v3 && this.key === 'r') S.fx = Object.create(S.fx);
    // アカリの灯りは練習用の舞台と同じ形の空気の色を参照する。
    if (SB.v3) { const sky = ns.CF.sky, colors = a => a.map(c => new THREE.Color(c)); S.wc = { fog: colors(sky.fog), hemi: colors(sky.hemi) }; fp.fl = 0; }
    S.keep = (P, m) => this.D.acts ? this.keepF(P, m) : this.keep(P, m); const cut = S.cutIn; S.cutIn0 = k => cut.call(S, k); S.cutIn = (k, o) => { if (this.big && this.big.show) { g.cin = null; cut.call(S, k, o); SB.$('#combo').classList.add('cut'); } };
    const hit = S.hit; S.hit = (o = {}) => this.strike(o, hit); S.onHit = (o, q) => this.deal(o, q);
    BS.k = K; try {
      const z = this.z = S.z = S.hero = new Z(sc, S); z.root.visible = false; if (z.ready) await z.ready; BS.k = K; z.maxR = 21.6; z.lim = to => this.lim(to);
      if (ns.Magic) { for (let i = 0; i < 4; i++) { const m = new Z(sc, S, z); m.root.visible = false; m.maxR = 40; m.i = i; S.squad.push(m); } z.root.updateMatrixWorld(true); S.magic = new ns.Magic(S); } else { z.root.updateMatrixWorld(true); S.guns = new ns.Guns(S); S.ex = new ns.Extra(S); }
      z.reset(); S.cutInit(); this.poses(); this.rig = { root: z.root, sp: [], texs: [], bones: z.bn, i: z.id, Rw: z.Rw, morph() {}, skeleton: z.sk };
    } finally { BS.k = B0; }
    for (const o of sc.children.slice()) if (!was.has(o) && o !== this.G) o.isPointLight ? this.li.push(o) : this.G.add(o); for (const l of this.li) sc.remove(l); this.gv = new Voice(this); this.reset(); this.G.visible = true;
  }
  // 技の途中で初めて作られる光を、読み込みの間に作っておく(戦いの途中で画面が止まらないように)。絵はときどき描くだけで、技を早回しで進める
  async warm(say) {
    const g = this.g, R = g.r, S = this.S, A = SB.audio, q0 = A.quiet, seen = new Set(), P = this.pos.clone(), f0 = this.face, look = () => { R.setRenderTarget(g.post.scene); this.scene.traverse(o => { const m = o.material; if (!m || seen.has(m)) return; seen.add(m); if (!R.properties.get(m).currentProgram) try { R.compile(o, g.cam, this.scene); } catch (e) { console.warn(e); } }); R.setRenderTarget(null); };
    A.quiet = 1; this.dry = 1; this.state = 'scene'; this.pos.set(0, 0, 4); this.face = Math.PI; this.settle(); this.aim(0, 1); look(); const b = BS.k; try { { S.cutIn0(Object.keys(S.kj)[0]); S.cutStep(.2); g.post.render(this.scene, g.cam); S.cin = null; g.post.cutCam = null; } let nw = 0; for (const id of this.D.warm) { const m = this.ns.MV.BM[id]; this.far = id[0] === 'f'; this.act(m); for (let t = 0, n = 0; t < m.dur + .3; t += 1 / 20) { this.update(1 / 20); if (S.drawLeaves) S.drawLeaves(); g.fx.update(1 / 20); if (n++ % 2 === 0) look(); if (n % 8 === 0) { await g.built(); g.post.render(this.scene, g.cam); if (n % 16 === 0) await nap(0); } } this.end(1); g.fx.wipe(); await say('光を準備しています', ++nw / this.D.warm.length); } } finally { this.dry = 0; A.quiet = q0; BS.k = b; }
    const all = R.info.programs.slice(), t0 = performance.now(); while (all.some(p => !p.isReady()) && performance.now() - t0 < 60000) await nap(60); this.end(1); g.fx.wipe(); g.timers.length = 0; g.stopT = g.slowT = 0; g.tr = 0; g.post.u.flash.value.w = 0; this.pos.copy(P); this.face = f0; this.warmed = 1; this.settle(); this.still();
  }
  // 途中で足された物も、その人の組へ入れてからしまう
  leave() { this.end(1); this.G.removeFromParent(); for (const l of this.li) l.removeFromParent(); SB.PET.splice(0, 4, ...PET0); this.g.stk.value.set(...STK0); const W = this.g.world; if (this.fl0) { W.fill.position.copy(this.fl0[0]); W.fill.target.position.copy(this.fl0[1]); W.fill.intensity = this.fl0[2]; } }
  enter() { if (SB.v3) SB.dreamFloor(this.g.world, this.ns.CF.snow); this.scene.add(this.G, ...this.li); SB.PET.splice(0, 4, ...this.D.pet); this.g.stk.value.set(...(this.ns.CF ? this.ns.CF.streak.split(',').map(Number) : this.D.streak)); const f = this.g.world.fill; this.fl0 = [f.position.clone(), f.target.position.clone(), f.intensity]; }
  get pos() { return this.z.pos; } get root() { return this.z.root; } get face() { return this.z.yaw; } set face(v) { this.z.yaw = v; } get giant() { return (this.g.boss.k || 1) === 1; }
  get iframe() { const s = this.state; return this.inv > 0 || !!this.big || s === 'dodge' && this.t < (this.dodgeN > 2 ? .20 : .33) || s === 'down' || s === 'ult' || s === 'scene' || s === 'dead'; }
  ghost() {} shade() { return { p: this.pos.clone(), f: this.face }; }

  // ── この場だけの姿と動き ── どれもその人の姿勢の中から。武器や飾りは外さない
  poses() {
    const ns = this.ns, W = ns.MV.W, dev = this.key === 'k', m = (id, o) => ({ id, misc: 1, mark: 0, ja: '', yomi: '', ev: [], k: [], ...o }), hold = [[0, 99]];
    if (dev) { W('gGd', 'g', { p: [0, -.22, -.03], y: [-10, -8], x: [10, 8], R: [-.12, .02, .40], L: [.12, -.06, .40], rc: 0, lc: 0, st: [.15, .22, -.22], h: [2, 0, 0], wg: [66, 20, 34, 0] }); W('gKn', 'land', { p: [0, -.42, 0], x: [24, 20], h: [16, 0, 6], wg: [6, 40, -14, 30] }); W('gKo', 'gKn', { p: [0, -.46, 0], x: [32, 30], h: [30, 0, 8], wg: [2, 46, -22, 34] }); }
    else { W('gKn', 'g', { p: [0, -.26, -.02], y: [-10, -6], x: [18, 18], R: [-.18, -.30, .22], L: [.18, -.30, .24], st: [.10, .14, -.14], h: [14, 0, 6] }); W('gKo', 'gKn', { p: [0, -.36, -.02], x: [26, 26], h: [28, 0, 8] }); }
    const S = this.S, z = this.z, front = (y, f) => () => z.loc(0, y, f), fw = () => z.loc(0, 0, 1).sub(z.pos).setY(0);
    const shield = (T_, r) => dev ? [.01, () => { const c = S.magic.circle({ p: z.loc(0, 1.05, .62), n: fw(), r, T: T_, inn: .05, out: .14, k: 1.1, spin: 5, se: 0 }); c.fo = s => { s.m.position.copy(z.loc(0, 1.05, .62)); }; }] : [.01, () => { S.ex.ring(front(1.05, .35), front(1.05, .95), { n: 2, r0: .3, r1: r * .85, w: .14, T: T_ * .6, gap: .06, hit: 0, se: 0 }); }];
    const paw = { R: 'paw', L: 'paw' }, G = { ring: m('gring', { dur: .62, next: .5, w: paw, k: [[0, dev ? 'gGd' : 'pwh', 40, .82]], ev: [shield(.44, .95)] }), ringOk: m('gringok', { dur: .60, next: .34, w: paw, face: 'grin', fc: [[0, 'shout'], [.3, 'joy']], k: [[0, dev ? 'spr' : 'pwh', 44, .72]], wz: [[0, .5, 2.2]], ev: [shield(.40, 1.25)] }) };
    G.dodge = m('dodge', { dur: .70, next: .52, fix: hold, gl: [[0, .44]], ...(dev ? { k: [[0, 'ro', 24, .88], [.36, 'land', 15, .86]], ev: [[0, () => { SB.se.dodge(); ns.MV.F.gone(z, S, 14); ns.MV.F.dust(z, S, S.fx, 1.2); }], [.22, () => { z.disT = 0; S.magic.gather(() => z.loc(0, .9, 0), 9, 1.2, .2, .2); }], [.36, ns.MV.F.step]] } : { w: this.ns.CF.idle, k: [[0, 'ro', 24, .86], [.36, 'g', 15, .85]], fc: [[0, 'smile']], ev: [[0, () => { SB.se.dodge(); ns.zse.roll(.35); ns.MV.F.dust(z, S, S.fx, 1.5); }], [.38, ns.MV.F.step]] }) });
    const sp = () => { z.rg = 1; z.kick = 1.5; const p = z.loc(0, 1.2, .2); S.fx.sparks(p, 24, { c: ['#fff', ...C4(this.D.pal)], v: [3, 10] }); };
    G.hurt = m('hurt', { dur: .74, next: .44, fix: hold, face: 'hurt', w: dev ? undefined : ns.CF.idle, fc: [[0, 'hurt'], [.5, 'smile']], k: [[0, 'hu', 24, .6], [.36, 'g', 10, .85]], gl: [[0, .34]], ev: [[0, sp]] });
    G.down = m('gdown', { dur: 1.7, next: 1.4, fix: hold, face: 'hurt', w: dev ? undefined : ns.CF.idle, fc: [[0, 'hurt'], [1.1, 'cool']], k: [[0, 'hu', 26, .6], [.24, 'gKn', 15, .82], [1.12, 'g', 9, .9]], gl: [[0, .46]], ev: [[0, sp], [.42, ns.MV.F.step]] });
    G.dead = m('gdead', { dur: 999, next: 999, fix: hold, face: 'hurt', w: dev ? undefined : ns.CF.idle, fc: [[0, 'hurt']], k: [[0, 'hu', 22, .7], [.45, 'gKn', 9, .9], [1.3, 'gKo', 5, .95]], gl: [[0, .5]], ev: [[0, sp]] });
    G.heal = m('gheal', dev ? { dur: .95, next: .62, face: 'joy', k: [[0, 'hb', 20, .86], [.80, 'g', 12, .9]], wz: [[.1, .8, 1.8]], ev: [[.44, () => { S.magic.pop(z.loc(0, 1.25, .25), 9, { v: 2.4, up: 1.6 }); }]] } : { dur: .95, next: .62, w: { R: 'mic' }, fc: [[0, 'smile'], [.40, 'joy']], k: [[0, 'mm', 18, .86], [.40, 'mu', 18, .82], [.82, 'g', 12, .9]], ev: [[.44, () => { S.ex.stars(z.loc(0, 1.5, .2), 9, { v: 2.2 }); S.ex.notes(front(1.5, .2), 5, { v: 1.2 }); }]] });
    G.charge = m('gcharge', dev ? { dur: 999, next: 999, face: 'grin', scy: hold, k: [[0, 'sa0', 18, .87]] } : { dur: 999, next: 999, w: { G: 'bhm' }, fc: [[0, 'cool']], k: [[0, 'bhu', 16, .85]] });
    G.win = m('gwin', dev ? { dur: 999, next: 999, fix: hold, face: 'joy', k: [[0, 'up', 13, .85], [1.1, 'hb', 9, .9]], wz: [[.3, 2.6, 1.7]], ev: [[.5, () => { S.magic.pop(z.loc(0, 1.3, .3), 9, { v: 2.4, up: 1.4 }); ns.zse.heart(.6, 2); }]] } : { dur: 999, next: 999, fix: hold, w: {}, fc: [[0, 'joy'], [2.6, 'smile'], [3.6, 'joy']], k: [[0, 'wv', 12, .84], ...[.5, .85, 1.2, 1.55, 1.9, 2.25].map((t, i) => [t, i % 2 ? 'wv' : 'wv2', 14, .8]), [2.8, 'pc', 9, .88]], ev: [[.5, () => S.ex.stars(z.loc(0, 1.5, .2), 8, { v: 2.0 })]] });
    if (this.D.acts) Object.assign(G, this.D.acts({ me: this, ns, S, z, m, W, hold, sp, front })); // 版2(fleet.js)と版3(dream.js)は、自分の受け・回避・回復などを持つ
    for (const k in G) G[k].ev.sort((a, b) => a[0] - b[0]); this.M = G;
  }
  // その場の動きを始める。姿勢と時間の計算は、人の大きさ(K)で行う
  act(m) { const b = BS.k; BS.k = K; this.z.play(m); BS.k = b; }
  still() { const z = this.z; if (z.mv) z.stopMove(); z.spn = z.flp = 0; if (z.equip) z.equip(this.ns.CF.idle); z.face(z.equip ? this.ns.CF.FC[0] : 'calm'); z.po('rest', 9, .9); }

  // ── 状態 ──
  reset() {
    this.hp = this.maxHp = 100; this.reso = 0; this.heals = 3; this.state = 'free'; this.t = 0; this.inv = 0; this.buf = null; this.combo = 0; this.comboT = 0; this.counter = 0; this.dead = false; this.ch = 0; this.cf = 0; this.pk = null; this.chT = 0; this.vel.set(0, 0, 0); this.kb = X(); this.scenePose = 0; this.dodgeN = 0; this.dodgeT = 0; this.mood = null; this.sub = ''; this.cid = ''; this.view = null; this.big = null; this.power = 1; this.vl = 0; this.idT = 0; this.lc = 0; this.hitDone = {};
    const z = this.z, b = BS.k; BS.k = K; this.end(1); z.reset(); if (z.equip) z.equip(this.ns.CF.idle); BS.k = b; this.fp.y = this.fp.vy = 0; this.aim(0, 1); this.gv.hush();
  }
  // 出ている技・呼んだ物・大技のカメラを片づける
  end(all) {
    const S = this.S, g = this.g; this.bigEnd(); if (all) { S.timers.length = 0; for (const k of ['magic', 'guns', 'ex']) if (S[k]) S[k].clear(); if (S.magic) S.squadOff(); else if (S.ex) S.bye(); for (const t of this.fist) t.s.length = 0; } this.sub = ''; this.fp.hold = null; if (this.z.mv) this.z.stopMove(); S.shots = null; S.dimT = 1;
    if (S.cin) { S.cin = null; g.post.cutCam = null; SB.$('#combo').classList.remove('cut'); }
  }
  go(s, o = {}) {
    if (this.state === 'atk' && s !== 'atk') { if (this.pk && !this.hitN && !(this.z.mv && this.z.mv.m.id === this.cid && this.z.mv.t > (this.z.mv.m.mark || .3))) { [this.ch, this.cf] = this.pk; this.chT = Math.max(this.chT, .01); } this.pk = null; } // 当たる前に中断した手は、次にもう一度出す
    const was = this.state; this.state = s; this.t = 0; this.hitDone = {}; if (s !== 'ult' && s !== 'atk') this.view = null; if (s === 'free') { if (was === 'scene' || was === 'ult' || was === 'dead' || was === 'charge') { this.end(was !== 'ult'); this.still(); } else this.bigEnd(); return; } if (s === 'atk') return;
    this.end(s === 'scene'); const M = this.M; if (s === 'scene') { this.still(); if (o.bl === 0) this.settle(); /* 場所を移した直後: 足を前の場所に残さない */ this.vel.set(0, 0, 0); } else if (s === 'ring') this.act(this.okp ? M.ringOk : M.ring); else if (M[s] && s !== 'dodge') this.act(M[s]);
  }
  warp(x, y, z) { const q = this.z; q.pos.set(x, 0, z); this.settle(); void y; }
  settle() { const z = this.z; z.lp.copy(z.pos); z.vel.set(0, 0, 0); z.vg.set(0, 0, 0); z.plant(); z.settle = 1; this.vel.set(0, 0, 0); }

  // ── 相手の面 ── 二人の技は、目の前の一点(fp)をめがけて動く。近い技は体の面の少し内側、遠い技は面の上に置く
  aim(dt, force) {
    const b = this.g.boss, f = this.fp.pos, z = this.z, q = z.mv, own = !force && q && !q.m.misc, s = own ? f : z.pos, a = Math.hypot(s.x - b.pos.x, s.z - b.pos.z) < .05 ? z.yaw + Math.PI : Math.atan2(s.x - b.pos.x, s.z - b.pos.z), P = _a.set(b.pos.x + Math.sin(a) * 6, 0, b.pos.z + Math.cos(a) * 6), R = clamp(6 - b.surf(P), .2, 4.5), r = Math.max(.05, R + (this.far ? .05 : -.5)), x = b.pos.x + Math.sin(a) * r, y = b.pos.z + Math.cos(a) * r; this.sp.set(b.pos.x + Math.sin(a) * R, 0, b.pos.z + Math.cos(a) * R); { const F = this.fp, G = F.G; if (this.D.acts) for (const m of F.arm) m.rotation.set(0, 0, m.s * .16); /* 練習用の相手と同じく、腕は毎回もとの位置から動かす */ if (!F.hold) F.yaw = a; G.position.set(f.x, F.y, f.z); G.rotation.y = F.yaw; G.updateMatrixWorld(true); }
    if (!own) { f.set(x, 0, y); return; } const dx = x - f.x, dz = y - f.z, l = Math.hypot(dx, dz), v = 9 * dt; if (l <= v || l < 1e-4) f.set(x, 0, y); else { f.x += dx / l * v; f.z += dz / l * v; } // 技の途中は、相手が速く逃げたら置いていかれる(当たらない)
  }
  // 技の踏みこみで、一度に遠くまで飛ばない。壁の外へも出ない
  lim(to) { const p = this.pos, dx = to.x - p.x, dz = to.z - p.z, l = Math.hypot(dx, dz), M = this.big ? 9 : 5; if (l > M) { to.x = p.x + dx / l * M; to.z = p.z + dz / l * M; } const R = Math.hypot(to.x, to.z); if (R > 21) { to.x *= 21 / R; to.z *= 21 / R; } }
  // 大技のカメラ: 相手の体の中や向こう側に入ったら、注視点のまわりを横へずらして外へ出す
  keep(P, m) {
    { const l = Math.hypot(P.x, P.z); if (l > 25.5) { P.x *= 25.5 / l; P.z *= 25.5 / l; } } const b = this.g.boss, h = this.pos, R = this.giant ? b.po ? 4.6 : 3.05 : 1.0; if (!b.alive) return; const bad = (x, z) => { const cx = x - b.pos.x, cz = z - b.pos.z; if (cx * cx + cz * cz < R * R) return true; const dx = h.x - x, dz = h.z - z, l = dx * dx + dz * dz || 1e-6, k = clamp(-(cx * dx + cz * dz) / l), qx = cx + dx * k, qz = cz + dz * k, r = this.giant ? 2.3 : .30; return k < .96 && qx * qx + qz * qz < r * r; };
    if (!bad(P.x, P.z)) { this.kS = 0; return; } const ox = P.x - m.x, oz = P.z - m.z; for (let i = 1; i < 23; i++) for (const s of this.kS ? [this.kS] : [1, -1]) { const a = i * s * .14, c = Math.cos(a), n = Math.sin(a), x = m.x + ox * c + oz * n, z = m.z - ox * n + oz * c; if (!bad(x, z) && Math.hypot(x, z) < 26) { P.x = x; P.z = z; this.kS = s; return; } }
  }

  // ── 当たり ── 二人の技の当たりは、このゲームの当たり判定に本当に触れたときだけ通す
  strike(o, hit) {
    const b = this.g.boss, F = this.fp, q = o.q || this.z.mv, id = q ? q.m.id : '', far = o.kind === 'shot' || id[0] === 'f' || !!(q && q.m.misc), p = o.p ? o.p.clone() : X(F.pos.x, F.y + (o.y || 1.15), F.pos.z), c = X(p.x, clamp(p.y, .3, 2.0), p.z); let r = null; if (this.dry) { this.pwN += o.pw || 1; hit.call(this.S, o); return p; } if (!b.alive) return p;
    if (far) { r = b.shotHit(c, 1.2) || (this.big ? b.hitTest(c, 1.6) : null) || (this.D.acts && Math.hypot(p.x - F.pos.x, p.z - F.pos.z) < 1.1 && F.pos.distanceTo(this.sp) < .8 ? b.shotHit(_b.set(this.sp.x, c.y, this.sp.z), 1.2) : null) /* 投げた物が、相手の面のすぐ手前で当たりになるとき */; if (r && r.orb) { b.pop(r.orb); return p; } } else if (this.big || Math.hypot(this.pos.x - F.pos.x, this.pos.z - F.pos.z) < 5.2) r = b.hitTest(c, 1.3) || (this.pos.distanceTo(this.sp) < 2.7 ? b.hitTest(_b.set(this.sp.x, 1.1, this.sp.z), .9) : null); if (!r) return p; this.hr = { ...r, p: X(p.x, Math.max(.6, p.y), p.z) }; return hit.call(this.S, o);
  }
  // 1手ぶんの強さ(アイリスの同じ時間の強さに合わせる)を、その手の当たりの重さで分ける
  goal(id) { const m = this.ns.MV.BM[id], n = +id.slice(1), W = SB.GP, far = id[0] === 'f', k = m.big ? 1.25 : m.fin || n % 5 === 0 ? 1.15 : 1, u = this.D.gk ? this.D.gk[far ? 1 : 0] : 1; return [W.dps[far ? 1 : 0] * m.next * k * u, W.stg[far ? 1 : 0] * m.next * k * u]; }
  deal(o, q) {
    if (this.dry) return;
    const g = this.g, id = q ? q.m.id : '', W = (this.ns.GW || {})[id], pw = o.pw || 1; let d, s; if (!W || q.m.misc) { d = 5 * pw; s = .7 * pw; } else { const T0 = q.tot || (q.tot = this.big && this.big.tot ? [this.big.tot, 0] : this.hv && this.hv[0] === id ? this.hv[1] : this.goal(id)); d = T0[0] * pw / W; s = T0[1] * pw / W; }
    if (q && q.m.id === this.cid) this.hitN++; if (g.time - this.lc > .07) { this.lc = g.time; this.combo++; g.stats.maxCombo = Math.max(g.stats.maxCombo, this.combo); g.ui.combo(this.combo); } this.comboT = 2.4; if (!(this.big && this.big.tot)) this.addReso(d * SB.GP.reso[this.far ? 1 : 0] * g.diff.reso); g.boss.damage(Math.max(1, d * (1 + Math.min(.25, this.combo * .008))), s, { ...this.hr, quiet: pw < .8 || o.kind === 'shot' });
  }
  push(d, o) { const F = this.fp; F.v.set(d.x, 0, d.z); if (!this.air || o.up === undefined) { if (this.air && F.y > .08 && o.kind === 'shot') F.vy = Math.max(F.vy, o.jug === undefined ? 1.1 : o.jug); return; } F.vy = o.up; F.y = Math.max(F.y, .02); }
  // 大技の間だけ、人の大きさの相手は打ち上げられる
  lift(dt) { const F = this.fp, b = this.g.boss, on = this.air; if (!on && !F.y) return; if (on && F.pin > 0) { F.pin -= dt; if (F.ty !== undefined) F.y = damp(F.y, F.ty, 13, dt); F.vy *= Math.exp(-14 * dt); } else { F.vy -= 20 * dt; F.y += F.vy * dt; if (F.y <= 0) { if (F.vy < -3) { this.g.fx.snowBurst(F.pos, .5, 14, 6); this.g.shake(.12); } F.y = 0; F.vy = 0; } } if (!this.giant && b.alt !== undefined) b.alt = F.y; }

  // ── 操作 ──
  addReso(v) { const o = this.reso; this.reso = Math.min(100, this.reso + v); if (o < 100 && this.reso >= 100) { this.g.ui.call(this.D.fullMsg, 1); SB.se.charge(2); SB.say('full'); } }
  tryBuf() {
    if (!this.buf) return false; if (this.g.time - this.buf.t > .32) { this.buf = null; return false; }
    const g = this.g, a = this.buf.a, s = this.state, q = this.z.mv, m = q && q.m, at = s === 'atk', run = at && this.sub, done = at && !run && (!q || q.t >= m.next), lock = at && this.big && !done; if (lock) return false;
    const free = s === 'free' || s === 'charge', can = free || done || at && !run && q && q.t > (m.mark || .3) + .16 || s === 'ring' && (this.t > .34 || this.parried) || s === 'dodge' && this.t > .30 || s === 'hurt' && this.t > .3 || s === 'heal' && this.t > .62;
    if (a === 'dodge' && (can || at || s === 'ring' && this.t > .26)) { this.buf = null; this.dodge(); return true; }
    if (a === 'ring' && (can || at)) { this.buf = null; this.ring(); return true; }
    if (a === 'ult' && (can || run)) { this.buf = null; if (this.reso >= 100) { g.startUlt(); return true; } g.ui.nudge('reso'); return false; }
    if (a === 'heal' && can) { this.buf = null; if (this.heals > 0 && this.hp < this.maxHp) { this.go('heal'); SB.se.ring(); return true; } g.ui.nudge('heal'); return false; }
    const ok = free || done || s === 'dodge' && this.t > .26 || s === 'ring' && (this.t > .3 || this.parried && this.t > .05);
    if (a === 'atk' && g.canPierce && (ok || can || at)) { this.buf = null; g.startPierce(); return true; }
    if ((a === 'atk' || a === 'shot') && ok) { this.buf = null; const far = a === 'shot', MV = this.ns.MV, L = far ? MV.FAR : MV.NEAR, own = far && this.ch >= L.length, i = own ? this.cf : this.ch; this.pk = [this.ch, this.cf]; if (far) this.cf = (i + 1) % L.length; if (!own) this.ch = (i + 1) % MV.NEAR.length; this.chT = 1.15; this.hv = null; this.attack(L[i]); return true; }
    if (a === 'heavy' && ok) { this.buf = null; if (this.counter > 0) { this.counter = 0; SB.say('counter'); g.ui.call('反撃'); this.power = 1; this.heavy(1); } else { this.go('charge'); this.lv = 0; } return true; }
    return false;
  }
  // 溜め技: 離したときの溜まり具合で、強さと技が変わる
  heavy(big) { this.pk = null; const id = this.D.hv[big ? 1 : 0]; this.hv = [id, big ? [SB.GP.h2[0], SB.GP.h2[1]] : [SB.GP.h1[0] * this.power, SB.GP.h1[1] * this.power]]; this.attack(id); }
  attack(id) {
    const m = this.ns.MV.BM[id], z = this.z, S = this.S; this.cid = id; this.far = id[0] === 'f'; this.go('atk'); this.hitN = 0; this.swung = false; this.sub = ''; S.mode = this.far ? 'far' : 'near'; if (z.mv) z.stopMove(); this.aim(0, 1); this.view = { far: this.far, sec: Math.floor((+id.slice(1) - 1) / 5) }; const d = this.dist;
    if (!this.far && d > this.D.dash) { this.sub = 'dash'; z.po('run', 12, .9); z.noLook = 1; } else if (this.far && !m.any && d < 4.4 && this.g.boss.solid) { this.sub = 'back'; this.act(this.back()); this.gv.V.move(this.ns.MV.BM.back, z); } else this.start(id);
  }
  back() { const m = this.ns.MV.BM.back; if (!this.bk) this.bk = { ...m }; return this.bk; }
  get dist() { const f = this.fp.pos, p = this.pos; return Math.hypot(f.x - p.x, f.z - p.z); }
  start(id) {
    const { MV, SEC, SECF } = this.ns, m = MV.BM[id], z = this.z, S = this.S, sec = this.view.sec; this.sub = ''; z.noLook = 0; this.aim(0, 1); if (this.dist > .3) z.yaw += clamp(angDiff(z.yaw, Math.atan2(this.fp.pos.x - z.pos.x, this.fp.pos.z - z.pos.z)), -1.2, 1.2);
    if (S.magic) { if (!this.D.sq.test(id) && S.sqT === 0) S.bye(); } else if (S.ex.busy) S.bye(0, m.keep || ''); S.sec = sec; z.col = (this.far ? SECF : SEC)[sec].c; if (m.big) this.bigStart(m); this.act(m); this.gv.V.move(m, z); this.gv.V.big = 0;
  }
  dodge() {
    const g = this.g, m = g.moveVec(), z = this.z, D = this.M.dodge; let a; if (m.lengthSq() > .02) a = Math.atan2(m.x, m.z); else a = this.toBoss() + Math.PI; const r = a - z.yaw, s = Math.sin(r), c = Math.cos(r), sd = s < 0 ? -1 : 1; this.dodgeN = g.time - this.dodgeT < .75 ? this.dodgeN + 1 : 0; this.dodgeT = g.time; this.just = false; this.go('dodge'); this.vel.set(0, 0, 0);
    D.go = [[0, .40, { s: s * 4.2, f: c * 4.2 }, Ease.out2]]; if (this.key === 'l') D.spn = [[0, .40, 0, 360 * sd, Ease.io2]]; if (this.D.lean) this.D.lean(D, s, c); this.act(D); g.fx.snowBurst(this.pos, .4, 12, 7); g.fx.arc(X(this.pos.x, .75, this.pos.z), a, { r: 1.5, span: 6.25, tilt: .2, dur: .34, c: this.D.pal[0], k: .5 });
  }
  ring() { this.parried = false; if (this.near(26)) this.face = this.toBoss(); this.go('ring'); this.vel.set(0, 0, 0); SB.se.ring(); this.g.fx.sphere(X(this.pos.x, 1.1, this.pos.z), 1.3, this.D.pal[1], .28, 1.0); }
  doParry(d) {
    const g = this.g, f = g.fx, C = this.D.pal; this.okp = 1; this.go('ring'); this.okp = 0; this.parried = true; this.counter = 1.7; this.inv = Math.max(this.inv, .45); this.addReso(10); g.stats.parry++; g.stop(.13); g.slow(.35, .28); g.shake(.3); SB.se.parry(); g.post.u.radial.value = .12; g.centerOn(this.pos, 1.2);
    const p = X(this.pos.x + Math.sin(this.face) * .6, 1.2, this.pos.z + Math.cos(this.face) * .6); g.impact(.85, .05); g.glare(1.5); f.lines = 1; f.linesC.set(C[1]); f.sphere(p, 4.4, C[1], .45, 1.2); f.shock(p, 11, .05, .55); f.burst(p, 4.2, C[0], .34, 1); f.wave({ p: this.pos, r0: .6, speed: 28, max: 13, w: .5, c: C[1], k: 1.6, wall: 1.1 }); f.light(p, C[1], 40, .3); f.arc(X(this.pos.x, 1.1, this.pos.z), this.face, { r: 3.2, span: 6.25, tilt: .22, dur: .42, c: C[0], k: .9 });
    f.sparks(p, 60, { v: [6, 20], c: ['#ffffff', C[1], C[0]], L: [.25, .8], s: [.06, .14] }); f.emit({ p, n: 1, c: '#fff', k: 1.8, L: [.16, .16], s: [1.7, 1.7], e: .2, T: T.STAR }); f.petals(p, 34, 11); f.swirl(this.pos, 1.8, 18, 8, 3); if (!d.noStg) g.boss.stagger(g.diff.parryStg); g.ui.call('弾き', 1); SB.say('parry'); if (d.onParry) d.onParry();
  }

  // ── 大技 ── 相手が大きな攻めの最中でなければ、その場に止めて、その人のカメラで見せる
  bigStart(m, o = {}) {
    const g = this.g, b = g.boss, S = this.S, B = this.big = { id: m.id, ...o }; this.fp.y = this.fp.vy = 0; B.show = !!o.tot || !b.inv; if (!B.show) return; if (!o.tot && !b.down) { b.cancel(); b.next = null; B.gen = idle(); b.run(B.gen); g.wide = 0; } this.air = !this.giant && b.alt !== undefined && !b.down; b.alt0 = b.alt;
    g.cin = null; S.shots = null; S.snap = 1; S.caz = undefined; S.fov = 42; S.rl = 0; this.kS = 0; B.v = () => this.shotView(); g.shot(B.v);
  }
  shotView() { const S = this.S, g = this.g, b = BS.k; BS.k = K; S.camera(g.cdt || .016); BS.k = b; const k = g.cam.aspect < 1 && g.state !== 'title' ? 1 / 1.45 : 1; return [S.cp, S.cl, S.fov * k, (S.rl || 0) * D2R]; }
  // 巨人の両手は、カメラの前へ来て二人を隠すので、大技の間だけ体のうしろへ下げておく
  hands(on) {
    const B = this.big, b = this.g.boss; if (!on && B && B.hv) { B.hv = 0; for (const q of b.h) q.G.visible = true; } if (!this.giant || !b.h || !B || !B.show) return; if (b.po) { if (on && !B.po) { const f = b.po; B.po = 1; b.po = function (k, w, z) { f.call(this, k === 'down' ? 'rest' : k, w, z); this.pn = k; }; b.po(b.pn, 7, .85); } else if (!on && B.po) { B.po = 0; delete b.po; b.po(b.down ? 'down' : 'rest', 7, .8); } return; } /* 重装機は、とどめの間は立たせておく(ひざをついた姿だと、機体がカメラに重なる) */ if (on) { if (!B.hs) B.hs = b.h.map(q => ({ m: q.m, rate: q.rate, tc: q.tc, hot: q.hot, tp: q.tp.clone(), tr: q.tr })); for (const q of b.h) { q.m = 'goal'; q.rate = 9; q.tc = .35; q.hot = 0; /* 大技の最中は、巨人の裏まで回った主人公にも手がかぶらない高さに引く。 */ b.loc(q.s * 4.3, SB.v3 ? 6.3 : 2.6, -3.6, q.tp); q.tr = [18, b.yaw / D2R - q.s * 12, q.s * 14]; } }
    else if (B.hs) { b.h.forEach((q, i) => { const s = B.hs[i]; if (!b.down) { q.m = 'rest'; q.tc = .35; q.hot = 0; return; } q.m = s.m; q.rate = s.rate; q.tc = s.tc; q.hot = s.hot; q.tp.copy(s.tp); q.tr = s.tr; }); B.hs = null; }
  }
  // 版2・3の大技のカメラ: 相手のまわりを回る技が多いので、相手のうしろを一瞬通るだけなら動かさず、長く隠れるときだけ、いまの向きに近い側へなめらかに回りこむ
  keepF(P, m) {
    { const l = Math.hypot(P.x, P.z); if (l > 25.5) { P.x *= 25.5 / l; P.z *= 25.5 / l; } } const S = this.S, b = this.g.boss, h = this.pos, G = this.giant, cut = S.snap, dt = clamp(S.time - (this.kt || 0), 0, .05); this.kt = S.time; if (!b.alive) return;
    const R = G ? b.po ? 4.6 : 3.3 : 1.0, r = G ? b.po ? 2.9 : 2.5 : .30, ox = P.x - m.x, oz = P.z - m.z, at = a => { const c = Math.cos(a), n = Math.sin(a); return [m.x + ox * c + oz * n, m.z - ox * n + oz * c]; }, inB = p => Math.hypot(p[0] - b.pos.x, p[1] - b.pos.z) < R, side = (p, q, w) => { const dx = h.x - p[0], dz = h.z - p[1], cx = p[0] - q.x, cz = p[1] - q.z, k = clamp(-(cx * dx + cz * dz) / (dx * dx + dz * dz || 1e-6)); return k < .96 && Math.hypot(cx + dx * k, cz + dz * k) < w; }, ah = Math.atan2(h.x - b.pos.x, h.z - b.pos.z), dh = Math.acos(Math.min(1, r / Math.max(.01, Math.hypot(h.x - b.pos.x, h.z - b.pos.z)))), hid = p => { const x = p[0] - b.pos.x, z = p[1] - b.pos.z; return Math.abs(angDiff(ah, Math.atan2(x, z))) > dh + Math.acos(Math.min(1, r / Math.max(.01, Math.hypot(x, z)))); }; // hid: 相手の太さ r のかげに主人公が入るか
    const a0 = cut ? 0 : this.kA || 0, now = at(a0), base = at(0); this.kT = hid(now) ? (this.kT || 0) + dt : 0; let to = a0;
    if (!inB(base) && !hid(base)) to = 0; else if (cut || inB(now) || this.kT > .35) { let best = 99; for (let i = -24; i < 25; i++) { const a = i * .125, p = at(a), c = Math.abs(a - a0) + Math.abs(a) * .25; if (c < best && !inB(p) && !hid(p) && Math.hypot(p[0], p[1]) < 26) { best = c; to = a; } } }
    this.kA = cut ? to : a0 + clamp((to - a0) * (1 - Math.exp(-6 * dt)), -2.8 * dt, 2.8 * dt); const p = at(this.kA), dx = p[0] - b.pos.x, dz = p[1] - b.pos.z, l = Math.hypot(dx, dz) || .01, k = l < R ? R / l : 1; P.x = b.pos.x + dx * k; P.z = b.pos.z + dz * k;
    // 巨人の手がカメラの前に来たら、大技の間だけ消しておく
    const B = this.big; if (B && G && b.h && !b.po) { B.hv = 1; for (const q of b.h) { const w = q.G.visible ? 0 : .8; q.G.visible = !(q.pos.distanceTo(S.cp) < 3.8 + w || side([S.cp.x, S.cp.z], q.pos, 1.3 + w)); } }
  }
  bigEnd() {
    const B = this.big, g = this.g, b = g.boss; if (!B) return; this.hands(0); this.big = null; this.air = false; this.fp.hold = null; this.fp.pin = 0; if (!this.giant && b.alt0 !== undefined) { b.alt = 0; this.fp.y = 0; } this.S.dimT = 1; this.S.shots = null; if (this.S.cin) { this.S.cin = null; g.post.cutCam = null; } SB.$('#combo').classList.remove('cut');
    if (B.gen && b.script === B.gen) { b.script = null; b.run(function* () { yield* b.wait(.6); }()); } if (B.v && g.cs && g.cs.p === B.v) g.endShot(.6);
  }
  // 奥義: 近い技の続きなら近接の大技、放ったあとなら遠くからの大技
  startUlt() {
    const g = this.g, b = g.boss, far = this.far && this.dist > 3, id = this.D.ult[far ? 1 : 0]; this.reso = 0; this.end(); g.state = 'ult'; this.go('ult'); SB.audio.duckTo(500, .05); g.fx.clear(); b.cancel(); b.script = null; b.next = null; if (b.inv) { b.inv = false; b.stg = 100; } b.down = false; g.wide = 0; b.run(idle()); g.ui.call(this.ogiName(id), 1, 1.4); this.stand(far ? 6.6 : 2.6); this.finale(id, 438);
    g.cut = (function* (h) { yield* h.watch(); g.fx.gb.on = 0; SB.audio.duckTo(20000, .2); b.tiltT.set(0, 0, 0); g.cut = null; h.bigEnd(); if (g.pend) { const q = g.pend; g.pend = null; g.state = 'battle'; h.go('free'); g[q](); return; } g.state = 'battle'; h.go('free'); h.inv = .8; const brk = b.stg >= 100; b.script = null; if (brk) { b.stg = 0; b.run(b.broken()); } else b.run(function* () { yield* b.wait(.9); }()); g.snapCam(); })(this);
  }
  // とどめ: 崩れた相手へ、近接の大技を交代で
  startPierce() {
    const g = this.g, b = g.boss, n = this.fn = ((this.fn || 0) + 1) % 2, id = this.D.fin[n]; this.end(); b.pierced = 1; b.hold = 1; g.state = 'ult'; g.fx.clear(); g.wide = 0; SB.$('#prompt').className = ''; SB.audio.duckTo(900, .08); this.far = false; this.go('ult'); this.stand(2.4); this.finale(id, 260);
    g.cut = (function* (h) { yield* h.watch(); b.crO = undefined; b.hold = 0; b.brkT = Math.max(b.brkT || 0, 1.9); SB.audio.duckTo(1400, .2); g.cut = null; h.bigEnd(); g.state = 'battle'; h.go('free'); h.inv = .5; if (g.pend) { const q = g.pend; g.pend = null; g[q](); return; } g.snapCam(); })(this);
  }
  ogiName(id) { return this.ns.MV.BM[id].ja; }
  *watch() { const z = this.z, q = z.mv; while (z.mv === q && q && q.t < q.m.next + .10) yield; }
  // 大技の立ち位置。壁ぎわなら、相手のまわりで背中に余裕のある所へ
  stand(r) { const b = this.g.boss.pos, p = this.pos; let a = Math.atan2(p.x - b.x, p.z - b.z); const R0 = 6 - this.g.boss.surf(_a.set(b.x + Math.sin(a) * 6, 0, b.z + Math.cos(a) * 6)) - .5 + r; for (let i = 0; i < 24; i++) { const q = a + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * .27; if (Math.hypot(b.x + Math.sin(q) * R0, b.z + Math.cos(q) * R0) < 19.5) { a = q; break; } } p.set(b.x + Math.sin(a) * R0, 0, b.z + Math.cos(a) * R0); this.z.yaw = a + Math.PI; this.settle(); this.aim(0, 1); }
  finale(id, tot) { const m = this.ns.MV.BM[id]; this.cid = id; this.far = id[0] === 'f'; this.S.mode = this.far ? 'far' : 'near'; this.view = { far: this.far, sec: Math.floor((+id.slice(1) - 1) / 5) }; this.aim(0, 1); this.S.sec = this.view.sec; this.z.col = (this.far ? this.ns.SECF : this.ns.SEC)[this.view.sec].c; this.bigStart(m, { tot }); this.act(m); this.gv.V.move(m, this.z); this.gv.V.big = 0; this.g.ui.fin(m.ja, true); }

  // ── 毎コマ ──
  update(dt) {
    const g = this.g, I = g.input, z = this.z, S = this.S, b = g.boss, B0 = BS.k; this.t += dt; this.inv = Math.max(0, this.inv - dt); this.counter = Math.max(0, this.counter - dt); if (this.state !== 'atk') this.comboT -= dt; if (this.comboT <= 0 && this.combo && this.state !== 'ult') { this.combo = 0; g.ui.combo(0); }
    if (g.canControl) this.tryBuf(); const mv = g.canControl ? g.moveVec() : X(), sp = Math.min(1, mv.length()), st = this.state, want = X(), F = g.fx, q = z.mv, bt = g.state === 'battle'; let look = null; BS.k = K;
    if ((st === 'free' || st === 'charge') && this.chT > 0 && (this.chT -= dt) <= 0) g.ui.chain(this.ch, 99, this.cf);
    if (st === 'free') {
      if (this.hp < 30) { if (!this.vl && SB.say('low')) this.vl = 1; } else if (this.hp > 45) this.vl = 0; if (sp > .08 || q) { if (this.idT) SB.hush('idle'); this.idT = 0; } else if (bt && (this.idT += dt) > 10) { this.idT = .01; SB.say('idle'); }
      if (q && (sp > .08 && q.t >= q.m.next || q.t >= q.m.dur - .02)) this.still();
      if (sp > .08) { want.copy(mv).normalize().multiplyScalar(this.D.speed * sp * (z.mv ? .6 : 1)); z.yaw += angDiff(z.yaw, Math.atan2(mv.x, mv.z)) * (1 - Math.exp(-14 * dt)); z.noLook = 1; } else { z.noLook = 0; if (!z.mv && this.near(18) && bt) z.yaw += clamp(angDiff(z.yaw, this.toBoss()) * (1 - Math.exp(-9 * dt)), -8 * dt, 8 * dt); } this.vel.lerp(want, 1 - Math.exp(-(sp > .08 ? 15 : 12) * dt));
    } else if (st === 'charge') {
      if (g.canControl && !I.heavy) { this.power = [.62, 1, 1][this.lv]; this.heavy(this.lv >= 2); }
      else { const C = this.D.pal; want.copy(mv).multiplyScalar(2); this.vel.lerp(want, 1 - Math.exp(-10 * dt)); const l = this.t > 1 ? 2 : this.t > .42 ? 1 : 0, p = X(this.pos.x, 1.1, this.pos.z); if (l > this.lv) { this.lv = l; SB.se.charge(l); F.sphere(p, .7 + l * .35, C[1], .3, 1.6); F.sparks(p, 14 * l, { c: ['#fff', C[0], C[1]], v: [2, 7] }); F.shock(p, 4 + l * 2, .012 + l * .010, .4); F.burst(p, 1.1 + l * .35, C[0], .26, .7); g.glare(.15 * l); } F.swirl(this.pos, 1.4, .4 + this.lv * .7, 5 + this.lv * 2, 2.4); }
    } else if (st === 'atk') {
      this.vel.multiplyScalar(Math.exp(-12 * dt)); const R = this.ns.MV.BM[this.cid];
      if (this.sub === 'dash') { this.aim(dt, 1); const d = this.dist, a = Math.atan2(this.fp.pos.x - z.pos.x, this.fp.pos.z - z.pos.z); z.yaw += angDiff(z.yaw, a) * (1 - Math.exp(-14 * dt)); this.vel.set(Math.sin(a), 0, Math.cos(a)).multiplyScalar(9.2 * smooth(0, .16, this.t)); if (d < 2.3 || this.t > 1.0) { this.vel.multiplyScalar(.2); this.start(this.cid); } }
      else if (this.sub === 'back') { if (!q || q.t >= q.m.next) this.start(this.cid); }
      else if (!q) { this.pk = null; this.state = 'free'; this.t = 0; this.bigEnd(); }
      else { if (!this.swung && q.t > Math.min(.14, (R.mark || .3) * .6)) { this.swung = true; const n = +this.cid.slice(1); if (!this.hv) g.ui.chain(n, this.far ? 30 : 40); if (R.fin || R.big || n % 5 === 0) g.ui.fin(R.ja, !!R.big); } if (sp > .08 && q.t >= R.next + .02) { this.pk = null; this.bigEnd(); this.go('free'); this.still(); } if (z.swing && !this.far) for (const o of b.orbs) if (o.on && !o.ref && o.G.position.distanceTo(_a.set(z.pos.x + Math.sin(z.yaw), 1.2, z.pos.z + Math.cos(z.yaw))) < 2.0) b.reflect(o); }
    } else if (st === 'dodge') { if (this.t > .44) { this.state = 'free'; this.t = 0; } }
    else if (st === 'ring') { this.vel.multiplyScalar(Math.exp(-14 * dt)); if (this.t > (this.parried ? .34 : .5)) { this.state = 'free'; this.t = 0; } }
    else if (st === 'heal') { this.vel.multiplyScalar(Math.exp(-10 * dt)); if (this.t > .48 && !this.hitDone.h) { this.hitDone.h = 1; this.heals--; this.hp = Math.min(this.maxHp, this.hp + g.diff.heal); SB.se.heal(); SB.say('heal'); const p = X(this.pos.x, 1.2, this.pos.z); F.sphere(p, 2, '#ffe9c4', .5, 1.4); F.emit({ p, n: 22, j: .7, c: ['#ffe9c4', '#fff8ea', this.D.pal[1]], k: 2.0, v: [.3, 1.4], rise: 2.4, L: [.6, 1.3], s: [.08, .2], T: T.STAR }); F.light(p, '#ffe2b8', 14, .6); F.pillar(this.pos, { r: 1.1, h: 4.5, c: '#ffd9a8', dur: .8, k: .5 }); F.swirl(this.pos, 1.2, 14, 4, 3); g.ui.hud(); } if (this.t > .85) { this.state = 'free'; this.t = 0; } }
    else if (st === 'hurt' || st === 'down') { this.vel.copy(this.kb); this.kb.multiplyScalar(Math.exp(-5.5 * dt)); if (this.t > (st === 'down' ? 1.4 : .44)) { this.state = 'free'; this.t = 0; } if (st === 'down' && this.t > .42 && !this.hitDone.d) { this.hitDone.d = 1; if (this.hp < 30) { if (SB.say('low', { wait: .3 })) this.vl = 1; } else SB.say('down', { wait: .3 }); F.snowBurst(this.pos, .5, 12, 5); SB.audio.play('taiko', { gain: .5 }); } }
    else if (st === 'dead') this.vel.copy(this.kb.multiplyScalar(Math.exp(-6 * dt)));
    else if (st === 'ult') this.vel.set(0, 0, 0);
    else if (st === 'scene') { this.vel.copy(this.sceneVel || X()); if (this.scenePose) { /* 第二幕に移るとき: 相手を見たまま飛びのく */ if (this.scenePose === 1) { this.scenePose = 2; this.act(this.M.dodge); } this.vel.multiplyScalar(this.giant ? 1 : .45); /* 将軍の場面はカメラが近い */ z.yaw += clamp(angDiff(z.yaw, this.toBoss()), -10 * dt, 10 * dt); z.noLook = 1; if (this.vel.lengthSq() < .1) { this.scenePose = 0; z.noLook = 0; } } else if (this.vel.lengthSq() > .1) { z.yaw += clamp(angDiff(z.yaw, Math.atan2(this.vel.x, this.vel.z)), -10 * dt, 10 * dt); z.noLook = 1; } else { z.noLook = 0; if (this.look) look = g.cam.position; } if (this.mood && !this.wn) { this.wn = 1; this.act(this.M.win); } }
    if (!this.mood) this.wn = 0; z.look = look || (z.mv ? z.look : null);
    // 動かす → 体の形を決める → 相手やかべの外へ
    this.aim(dt); { const d = z.pos.distanceTo(z.lp); if (d > 1.6 && !z.mv) this.settle(); } z.pos.addScaledVector(this.vel, dt); S.time += dt; for (let i = S.timers.length - 1; i >= 0; i--) { const e = S.timers[i]; if ((e.t -= dt) <= 0) { S.timers.splice(i, 1); e.f(); } } if (this.fp.hold) { try { if (this.fp.hold(0, this.fp) === false) this.fp.hold = null; } catch (e) { this.fp.hold = null; } }
    this.lift(dt); if (this.big) this.hands(1); z.update(dt); this.gv.V.tick(z); this.collide(); this.ly0 = this.big ? 0 : z.alt; const V = this.gv.V; if (!q) V.mq = null;
    if (S.magic) { S.sqK = damp(S.sqK, S.sqT, S.sqT ? 7 : 9, dt); const sq = z.squad; if (sq) { sq.U.uDis.value = S.sqK < .02 ? 0 : S.sqK; sq.U.uT.value = S.time; sq.U.uEy.value = .9; } for (const m of S.squad) if (m.root.visible) { m.update(dt); if (S.sqT && S.sqK > .97) { m.stopMove(); m.root.visible = false; } } S.magic.update(dt); } else if (this.D.acts) { try { S.ex.update(dt); S.guns.update(dt); } catch (e) { console.error('飾りの部品を片づけて続ける', this.cid, e); try { S.ex.clear(); S.guns.clear(); } catch (_) {} } } else { S.ex.update(dt); S.guns.update(dt); } for (const t of this.fist) t.update(F.now);
    // 光の群れが移動する間は ex.update も位置を動かす。姿を戻す前に相手と壁の外へ。
    if (SB.v3) {
      if (this.key === 't') this.collide();
      SB.dreamSpace(this);
    }
    // 奥義がたまっているときの光
    if (bt && !this.dead && this.reso >= 100) { this.au = (this.au || 0) + dt * 14; while (this.au > 1) { this.au--; F.swirl(this.pos, .85, 1, 4.2, 2.4); F.emit({ p: X(this.pos.x, .1, this.pos.z), n: 1, disc: .8, c: ['#ffffff', this.D.pal[1]], k: 2, v: [0, .3], rise: 2.6, L: [.4, .9], s: [.05, .14], T: T.STAR }); } }
    BS.k = B0;
  }
  // 補う明かりはカメラの後ろから当て、顔が暗くならないようにする(二人のページと同じ)。大技の間は、その技の暗さも使う
  light(dt) { if (this.S.drawLeaves) this.S.drawLeaves(); const g = this.g, F = g.world.fill, h = this.pos, dx = g.cam.position.x - h.x, dz = g.cam.position.z - h.z, l = Math.hypot(dx, dz) || 1, S = this.S; F.target.position.set(h.x, 1, h.z); F.position.set(h.x + (dx / l * .82 + dz / l * .57) * 30, 21, h.z + (dz / l * .82 - dx / l * .57) * 30); F.intensity = 1.25; F.target.updateMatrixWorld(); S.dim = damp(S.dim, this.big && S.dimT !== undefined ? S.dimT : 1, 6, dt); g.post.u.expo.value = S.dim; }
}
Object.setPrototypeOf(Guest.prototype, HP);
// ネストの靴底の中心線と、胸元の布・肌で共有する面の追従。ゲーム内の移動と判定は変えない。
function fitNestMotion(z) {
  const stride = z.stride3;
  if (!stride) return;
  const p = stride.p = { ...stride.p,
    w: [.057, .054], out: .064, knee: -.029, arc: [.006, .013],
    lift: [.036, .130], bounce: [.013, .024], alt: [.040, .050],
    support: [.712, .864], sole: [.174, .010, .012], sway: .020
  };
  Object.assign(stride.tuned, { w0: p.w[0], w1: p.w[1], out: p.out,
    H0: p.lift[0], H1: p.lift[1], up: 6, p0: 34 });
  const leg = z.leg, up = X(0, 1, 0), align = new THREE.Quaternion();
  // かかとから靴先まで 173.5 mm、内側へ 50 mm。足首の支点を動かさずにこの傾きを相殺する。
  const soleAngle = Math.atan2(.050, .1735);
  z.leg = function (i, pose) {
    leg.call(this, i, pose);
    if (!stride.use || !stride.weight) return;
    const r = i ? this.lg1 : this.lg0;
    if (!r) return;
    align.setFromAxisAngle(up, this.feet[i].s * soleAngle * stride.weight);
    this.D[r.f].multiply(align);
    this.D[r.o].multiply(align);
    this.P[r.o].copy(this.Rp[r.o]).sub(this.Rp[r.f]).applyQuaternion(this.D[r.f]).add(this.P[r.f]);
  };

  const panel = z.S0.geo.find(row => row[0] === 'aegis');
  if (!panel) return;
  const pos = panel[1].attributes.position, base = pos.array.slice();
  const normals = panel.slice(1, 3).map(g => g.attributes.normal);
  for (const attr of [pos, ...normals]) attr.setUsage(THREE.DynamicDrawUsage);
  const rest = normals.map(a => a.array.slice());
  // 首元・脇・裾で変位と勾配をゼロにし、表面と輪郭を一緒に変形する。
  const fade = (x, a, b) => {
    const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const weight = (x, y, v) => fade(y, 1.294, 1.356) * (1 - fade(y, 1.405, 1.472))
    * fade(v, .080, .172) * (1 - fade(Math.abs(x), .105, .139));
  const ids = [], kernel = [], e = .0001;
  for (let i = 0; i < base.length; i += 3) {
    const x = base[i], y = base[i + 1], v = base[i + 2], w = weight(x, y, v);
    if (!w) continue;
    ids.push(i);
    kernel.push(w, (weight(x + e, y, v) - weight(x - e, y, v)) / (2 * e),
      (weight(x, y + e, v) - weight(x, y - e, v)) / (2 * e),
      (weight(x, y, v + e) - weight(x, y, v - e)) / (2 * e));
  }
  if (!ids.length) return;
  const k = new Float32Array(kernel);
  const deform = (x, y, v) => {
    const a = pos.array;
    for (let t = 0, j = 0; t < ids.length; ++t, j += 4) {
      const i = ids[t], w = k[j], nx = k[j + 1], ny = k[j + 2], nz = k[j + 3];
      a[i] = base[i] + w * x; a[i + 1] = base[i + 1] + w * y; a[i + 2] = base[i + 2] + w * v;
      // 変形勾配の余因子行列で、陰影と外周線の法線を補正する。
      const det = 1 + nx * x + ny * y + nz * v;
      for (let m = 0; m < normals.length; ++m) {
        const n = normals[m].array, b = rest[m], d = x * b[i] + y * b[i + 1] + v * b[i + 2];
        n[i] = det * b[i] - d * nx;
        n[i + 1] = det * b[i + 1] - d * ny;
        n[i + 2] = det * b[i + 2] - d * nz;
      }
    }
    pos.needsUpdate = true;
    for (const n of normals) n.needsUpdate = true;
  };
  const uc = z.id.UpperChest, anchor = X(0, 1.376, .174).sub(z.Rp[uc]);
  const at = X(), last = X(), velocity = X(), previous = X(), offset = X(), rate = X(), local = X();
  const inverse = new THREE.Quaternion(), omega = 2 * Math.PI * 3.65;
  const reset = stride.reset, after = z.after;
  let fresh = true, moved = false;
  stride.reset = function () {
    reset.call(this);
    fresh = true;
    if (moved) { deform(0, 0, 0); moved = false; }
  };
  z.after = function (dt) {
    after.call(this, dt);
    if (!(dt > 0) || dt > .1 || !this.root.visible) { fresh = true; return; }
    // 体の座標で追従させる。ワールド移動、ワープ、カメラの回転は加速度に含めない。
    const q = this.D[uc];
    at.copy(anchor).applyQuaternion(q).add(this.P[uc]);
    if (fresh || at.distanceToSquared(last) > .0144) {
      last.copy(at); previous.setScalar(0); offset.setScalar(0); rate.setScalar(0); fresh = false;
    }
    velocity.subVectors(at, last).divideScalar(dt);
    last.copy(at); rate.add(previous).sub(velocity); previous.copy(velocity);
    const steps = Math.ceil(dt * 180), step = dt / steps, decay = Math.exp(-1.12 * omega * step);
    for (let i = 0; i < steps; ++i) {
      rate.addScaledVector(offset, -omega * omega * step).multiplyScalar(decay);
      offset.addScaledVector(rate, step);
    }
    local.copy(offset).applyQuaternion(inverse.copy(q).invert());
    if (local.lengthSq() < 1e-14) {
      if (moved) { deform(0, 0, 0); moved = false; }
      return;
    }
    deform(.004 * Math.tanh(local.x / .013), .011 * Math.tanh(local.y / .009), .004 * Math.tanh(local.z / .012));
    moved = true;
  };
}

const PET0 = SB.PET.slice(), STK0 = [1, .12, .32]; SB.Guest = Guest; SB.irisVoice = SB.voice;
// 横に伸びる光の色を、人ごとに替えられるようにする(アイリスの色は、もとの値のまま)
SB.stkInit = g => { const m = g.post.comp, a = 'vec3(1.,.12,.32)*exp'; g.stk = m.uniforms.uStk = { value: X(...STK0) }; if (!m.fragmentShader.includes(a)) { console.warn('光の線の色を替えられません'); return; } m.fragmentShader = 'uniform vec3 uStk;' + m.fragmentShader.replace(a, 'uStk*exp'); };
// 操作の手引き(アイリスのほかの三人用)
// 声のデータを読む。一度だけ使うので、渡したら手放す
const VG = {}; SB.voiceGet = key => window.SBV && SBV[key] ? Promise.resolve() : VG[key] || (VG[key] = (async () => { await SB.pack(key + 'v'); })().finally(() => { delete VG[key]; }));
SB.voicePack = async key => { await SB.voiceGet(key); const W = SBV[key]; SBV[key] = null; return W; };
SB.tips = W => `<p><b>赤い予兆が満ちる瞬間</b>に攻撃が来ます。着弾は曲の拍とそろいます。</p><p><b>${W.near}</b>を続けると40手の連撃になり、5手ごとに締め技が出ます。20手目、30手目、40手目は大技です。相手が遠いときは、走って近づいてから出します。手を止めても、回避や弾きをはさんでも、攻撃を受けても、止めたところの続きから出ます。当たる前に止まった技は、もう一度出せます。</p><p><b>放つ</b>を続けると、離れたまま30手の連撃になります。20手目と30手目は大技です。30手目までは${W.near}と同じ流れなので、途中で切り替えても次の手につながります。</p><p><b>大技</b>の間は攻撃を受けません。出している間は、ほかの動きに切り替えられません。</p><p><b>相手がのけぞったら</b>、近づいて${W.near}と、とどめの技が出ます。</p><p><b>弾き</b>が決まると相手の体勢が崩れやすくなり、直後の溜め技がいちばん強くなります。</p><p><b>広がる輪</b>は、くぐる瞬間に回避するか弾きます。</p><p><b>飛んでくる玉</b>は、技を当てるか弾くと防げます。</p><p>しるしが満ちたら<b>奥義</b>。${W.near}のあとなら${W.acts ? `「${W.ogi}」` : W.ogi}、放ったあとなら遠くからの大技になります。熱線だけは弾けません。</p><p>難しさの<b>とてもやさしい</b>では、攻撃を受けても、技・溜め・回復が止まりません。倒れこむこともなく、しばらく攻撃を受けなければ体力が少しずつ戻ります。</p>`;
// アイリスとほぼ同じ強さにするための目安(solo/tools で測る): 1秒あたりの強さと崩し [近い技, 遠い技]、溜め技、ゲージのたまり方
SB.GP = { dps: [83, 57], stg: [9.2, 5.7], h1: [66, 11], h2: [230, 26], reso: [.0415, .0625] };
}
