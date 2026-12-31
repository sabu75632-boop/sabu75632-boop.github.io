'use strict';
// 音源はすべて実行時に合成。曲は『シチェドリック』(M.レオントーヴィチ, 1916・著作権消滅)の自作アレンジ
{
const SR = 44100;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
const blep = (t, dt) => t < dt ? (t /= dt, t + t - t * t - 1) : t > 1 - dt ? (t = (t - 1) / dt, t * t + t + t + 1) : 0;

class BP { // 2次バンドパス
  constructor(f, q) { const w = TAU * f / SR, a = Math.sin(w) / (2 * q), c = Math.cos(w), n = 1 + a; this.b = a / n; this.a1 = -2 * c / n; this.a2 = (1 - a) / n; this.x1 = this.x2 = this.y1 = this.y2 = 0; }
  p(x) { const y = this.b * (x - this.x2) - this.a1 * this.y1 - this.a2 * this.y2; this.x2 = this.x1; this.x1 = x; this.y2 = this.y1; this.y1 = y; return y; }
}
class SV { // 中心を動かせるバンドパス(風切り用)
  constructor() { this.l = this.b = 0; }
  p(x, f, q) { const g = 2 * Math.sin(Math.PI * Math.min(f, 9500) / SR); for (let i = 0; i < 2; i++) { this.l += g * .5 * this.b; this.b += g * .5 * (x - this.l - this.b * q); } return this.b * q; }
}
class LP { constructor(f) { this.set(f); this.y = 0; this.z = 0; } set(f) { this.k = 1 - Math.exp(-TAU * f / SR); } p(x) { this.y += (x - this.y) * this.k; this.z += (this.y - this.z) * this.k; return this.z; } }

const Synth = {
  buf(ctx, dur, ch, make) {
    const n = dur * SR | 0, b = ctx.createBuffer(ch, n, SR);
    for (let c = 0; c < ch; c++) {
      const d = b.getChannelData(c), f = make(c); let pk = 0;
      for (let i = 0; i < n; i++) { d[i] = f(i / SR, i); pk = Math.max(pk, Math.abs(d[i])); }
      const g = pk ? .9 / pk : 1, fade = 400;
      for (let i = 0; i < n; i++) d[i] *= g * Math.min(1, (n - i) / fade);
    }
    return b;
  },
  partials(list) { return c => { const ph = list.map(() => rnd(TAU)); return t => { let s = 0; for (let i = 0; i < list.length; i++) { const p = list[i]; s += Math.sin(TAU * p[0] * (1 + (c ? .0007 : -.0007)) * t + ph[i]) * p[1] * Math.exp(-t * p[2]); } return s * Math.min(1, t * 900); }; }; },
  hand(f) { return this.partials([[f, 1, 1.6], [f * 2.003, .35, 2.4], [f * 3.01, .5, 3.4], [f * 4.2, .16, 6], [f * 5.43, .12, 9], [f * 8.1, .06, 16]]); },
  church(f) { return this.partials([[f * .5, .6, .45], [f, .8, .7], [f * 1.19, .55, .9], [f * 1.5, .3, 1.2], [f * 2, .8, 1.1], [f * 2.52, .25, 2], [f * 2.67, .25, 2.2], [f * 3.01, .3, 2.6], [f * 4.17, .2, 4], [f * 5.43, .12, 6], [f * 6.8, .08, 9]]); },
  saws(f, n, spread) { const o = []; for (let i = 0; i < n; i++) o.push({ p: Math.random(), d: f * (1 + (i / (n - 1 || 1) - .5) * spread) / SR }); return vib => { let s = 0; for (const v of o) { const d = v.d * vib; v.p += d; if (v.p >= 1) v.p -= 1; s += 2 * v.p - 1 - blep(v.p, d); } return s / n; }; },
  // 刃鳴り: 音程を感じさせない高い倍音の群れ。鐘と違い、旋律に聞こえない
  steel(n, lo, hi, d0, d1) { // 減衰する正弦波を漸化式で作る(sinを毎回計算しないので軽い)。わずかにずれた相方がうなりを作る
    const N = n * 2, a = new Float64Array(N), b = new Float64Array(N), y = new Float64Array(N), z = new Float64Array(N), q = 1 / Math.sqrt(n);
    for (let i = 0; i < n; i++) { const k = (i + Math.random()) / n, f = lo * Math.pow(hi / lo, k), A = (.5 + .5 * Math.random()) * Math.pow(1 - k * .55, 1.4), r = Math.exp(-lerp(d0, d1, k) / SR); for (let m = 0; m < 2; m++) { const o = i * 2 + m, w = TAU * (f + (m ? rnd(2, 9) : 0)) / SR, h = rnd(TAU), g = A * (m ? .25 : 1); a[o] = 2 * r * Math.cos(w); b[o] = r * r; y[o] = g * Math.sin(h - w) / r; z[o] = g * Math.sin(h - 2 * w) / (r * r); } }
    return () => { let s = 0; for (let o = 0; o < N; o++) { const v = a[o] * y[o] - b[o] * z[o]; z[o] = y[o]; y[o] = v; s += v; } return s * q; };
  },
  // 斬る: 風切り → 切り込み → 刃の余韻。w: 振りの長さ / at: 切り込む時刻
  slash({ w = .15, at = .05, f0 = 1500, f1 = 6800, n = 20, lo = 2300, hi = 8800, d0 = 4.2, d1 = 11, ring = .85, sub = 0 }) {
    return () => { const v = new SV(), a = new BP(4600, .7), b = new BP(1500, .8), c = new BP(5200, 1.2), st = this.steel(n, lo, hi, d0, d1); let p = 0; return t => {
      const x = Math.random() * 2 - 1, k = t / w, u = t - at; let s = k < 1 ? v.p(x, lerp(f0, f1, Math.sin(Math.PI * Math.min(1, k * 1.1) * .5)) * (k > .6 ? 1 - (k - .6) * .9 : 1), .55) * Math.pow(Math.sin(Math.PI * k), 1.3) * 1.5 : 0;
      if (u > 0) { const on = Math.min(1, u * 1600); s += a.p(x) * 1.7 * Math.exp(-u * 46) * on + b.p(x) * 1.2 * Math.exp(-u * 24) * on + c.p(x) * .16 * Math.exp(-u * d0 * .9) * on + st(u) * ring * Math.min(1, u * 420); if (sub) { p += (48 + 90 * Math.exp(-u * 16)) / SR; s += Math.sin(TAU * p) * sub * Math.exp(-u * 8); } }
      return s; }; };
  },
  // 斬り込む: 裂ける音と低い手応え、短い刃鳴り
  cut() { return () => { const a = new BP(2300, .6), b = new BP(5400, .8), l = new LP(700), st = this.steel(12, 2600, 7800, 7, 15); let g = 1, p = 0; return (t, i) => { if (i % 300 === 0) g = .45 + Math.random() * .9; const x = Math.random() * 2 - 1; p += (58 + 110 * Math.exp(-t * 26)) / SR; return (a.p(x) * 2 * Math.exp(-t * 19) + b.p(x) * 1.3 * Math.exp(-t * 30)) * g + x * .8 * Math.exp(-t * 190) + l.p(x) * 1.6 * Math.exp(-t * 26) + Math.sin(TAU * p) * .8 * Math.exp(-t * 17) + st(t) * .38 * Math.min(1, t * 500); }; }; },
  spic(f) { return () => { const s = this.saws(f, 5, .012), l = new LP(3000); return t => { l.set(600 + 5200 * Math.exp(-t * 9) + f); return l.p(s(1)) * Math.min(1, t * 160) * Math.exp(-t * 6.5) + (Math.random() - .5) * .12 * Math.exp(-t * 60); }; }; },
  pad(f) { return c => { const s = this.saws(f, 6, .014), l = new LP(Math.min(4200, f * 5 + 500)); return t => l.p(s(1 + .003 * Math.sin(TAU * 5.1 * t + c))) * Math.min(1, t * 9) * Math.min(1, (1.45 - t) * 3.2); }; },
  brass(f) { return () => { const s = this.saws(f, 3, .006), l = new LP(800); return t => { l.set(f * 2 + 2600 * Math.min(1, t * 14) * (.55 + .45 * Math.exp(-t * 3))); return l.p(s(1 + .004 * Math.sin(TAU * 5.4 * t) * Math.min(1, t * 2))) * Math.min(1, t * 40) * Math.min(1, (1.45 - t) * 4); }; }; },
  choir(f) { return c => { const s = this.saws(f, 5, .018), a = new BP(720, 5), b = new BP(1180, 7), d = new BP(2850, 8), l = new LP(f * 1.4 + 200); const ph = rnd(TAU); return t => { const x = s(1 + .006 * Math.sin(TAU * 5.3 * t + ph)) + (Math.random() - .5) * .05; return (a.p(x) * 1.1 + b.p(x) * .7 + d.p(x) * .35 + l.p(x) * .5) * Math.min(1, t * 8) * Math.min(1, (1.45 - t) * 3); }; }; },
  bass(f) { return () => { const s = this.saws(f, 2, .006), l = new LP(500); let p = 0; return t => { p += f / SR; l.set(180 + 1500 * Math.exp(-t * 11)); return Math.tanh((l.p(s(1)) * 1.6 + Math.sin(TAU * p) * .9) * 1.4) * Math.min(1, t * 300) * Math.exp(-t * 2.6); }; }; },
  gtr(f, mute) { return () => { const s = this.saws(f, 2, .007), q = this.saws(f * 1.498, 2, .007), o = this.saws(f * 2, 1, 0), l = new LP(mute ? 1900 : 3600), h = new BP(900, .35); return t => { const x = Math.tanh((s(1) + q(1) * .8 + o(1) * .4) * (mute ? 5 : 8) * (mute ? Math.exp(-t * 14) : Math.exp(-t * .7))); return (l.p(x) + h.p(x) * .5) * (mute ? Math.exp(-t * 12) : Math.min(1, (1.2 - t) * 5)); }; }; },
};

const Audio = SB.audio = {
  ctx: null, ready: false, quiet: 0 /* 1: 読み込み中。準備のために裏で描く演出の音を出さない */, vol: { bgm: .7, se: .8 }, b: {}, chord: [55, 58, 62], fallback: 0,
  // 音の準備に失敗しても、ゲームは音なしで続ける
  async init() { try { await this.open(); } catch (e) { console.warn('音なしで続けます', e); this.ctx = null; this.ready = false; } },
  async open() {
    if (this.ctx) { this.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return;
    const ctx = this.ctx = new C({ latencyHint: 'interactive' });
    ctx.resume();
    const comp = this.comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 12; comp.ratio.value = 5; comp.attack.value = .004; comp.release.value = .18;
    const master = this.master = ctx.createGain(); master.gain.value = .9; // 最後に天井を置き、音割れを防ぐ
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -4; lim.knee.value = 3; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .09; comp.connect(master); master.connect(lim); const out = ctx.createGain(); out.gain.value = .93; lim.connect(out); out.connect(ctx.destination);
    // 大聖堂の残響
    const HR = ctx.sampleRate, ir = ctx.createBuffer(2, HR * 3.4 | 0, HR); /* 残響は、機器と同じ細かさでないとエラーになる(44.1kHz以外の機器が多い) */
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c), l = new LP(5200); for (let i = 0; i < d.length; i++) { const t = i / HR; if (i % 512 === 0) l.set((5200 * Math.exp(-t * 1.1) + 500) * SR / HR); d[i] = l.p((Math.random() * 2 - 1)) * Math.exp(-t * 2.1) * (t < .012 ? t / .012 : 1); } }
    const rev = ctx.createConvolver(); rev.buffer = ir; const rg = ctx.createGain(); rg.gain.value = 1.15; rev.connect(rg); rg.connect(comp);
    this.duck = ctx.createBiquadFilter(); this.duck.type = 'lowpass'; this.duck.frequency.value = 20000; this.duck.Q.value = .4;
    this.bgm = ctx.createGain(); this.se = ctx.createGain();
    this.bgmV = ctx.createGain(); this.bgm.connect(this.duck); this.duck.connect(this.bgmV); this.bgmV.connect(comp); this.se.connect(comp);
    this.bgmR = ctx.createGain(); this.bgmR.gain.value = .55; /* 曲の響きも、曲の本体と同じように小さく・こもらせる(本体だけ下げると、響きだけが残って曲がおくれて聞こえる) */ this.bgmF = ctx.createGain(); this.duck2 = ctx.createBiquadFilter(); this.duck2.type = 'lowpass'; this.duck2.frequency.value = 20000; this.duck2.Q.value = .4; this.bgmR.connect(this.bgmF); this.bgmF.connect(this.duck2); this.duck2.connect(this.duckR = ctx.createGain()); this.duckR.connect(this.bgmD = ctx.createGain()); this.bgmD.connect(rev);
    this.seR = ctx.createGain(); this.seR.gain.value = .6; this.seR.connect(rev);
    this.setVol(); if (SB.voice) SB.voice.boot();
    const jobs = {
      hand: () => Synth.buf(ctx, 2.6, 2, Synth.hand(mtof(84))),
      handL: () => Synth.buf(ctx, 3.2, 2, Synth.hand(mtof(72))),
      church: () => Synth.buf(ctx, 6, 2, Synth.church(mtof(43))),
      churchH: () => Synth.buf(ctx, 4, 2, Synth.church(mtof(60))),
      spicL: () => Synth.buf(ctx, .55, 2, Synth.spic(mtof(55))), spic: () => Synth.buf(ctx, .55, 2, Synth.spic(mtof(67))), spicH: () => Synth.buf(ctx, .55, 2, Synth.spic(mtof(79))),
      padL: () => Synth.buf(ctx, 1.45, 2, Synth.pad(mtof(50))), pad: () => Synth.buf(ctx, 1.45, 2, Synth.pad(mtof(62))),
      brass: () => Synth.buf(ctx, 1.45, 1, Synth.brass(mtof(62))),
      choirL: () => Synth.buf(ctx, 1.45, 2, Synth.choir(mtof(55))), choir: () => Synth.buf(ctx, 1.45, 2, Synth.choir(mtof(67))), choirH: () => Synth.buf(ctx, 1.45, 2, Synth.choir(mtof(77))),
      bass: () => Synth.buf(ctx, .9, 1, Synth.bass(mtof(38))),
      chug: () => Synth.buf(ctx, .3, 2, Synth.gtr(mtof(43), true)), gtr: () => Synth.buf(ctx, 1.2, 2, Synth.gtr(mtof(43), false)),
      kick: () => Synth.buf(ctx, .45, 1, () => { let p = 0; return t => { p += (44 + 170 * Math.exp(-t * 38)) / SR; return Math.tanh(Math.sin(TAU * p) * 2) * Math.exp(-t * 8) + (Math.random() - .5) * .7 * Math.exp(-t * 180); }; }),
      snare: () => Synth.buf(ctx, .4, 2, () => { const b = new BP(2100, .5), h = new BP(5200, .6); return t => { const n = Math.random() * 2 - 1; return (b.p(n) * 1.3 + h.p(n)) * Math.exp(-t * 13) + Math.sin(TAU * (185 + 60 * Math.exp(-t * 40)) * t) * .6 * Math.exp(-t * 17); }; }),
      taiko: () => Synth.buf(ctx, 1.1, 1, () => { let p = 0; const l = new LP(900); return t => { p += (62 + 60 * Math.exp(-t * 18)) / SR; return Math.sin(TAU * p) * Math.exp(-t * 4.2) + l.p(Math.random() * 2 - 1) * 1.4 * Math.exp(-t * 24); }; }),
      hat: () => Synth.buf(ctx, .09, 1, () => { const h = new BP(9500, .8); return t => h.p(Math.random() * 2 - 1) * Math.exp(-t * 55); }),
      crash: () => Synth.buf(ctx, 2.2, 2, () => { const h = new BP(6800, .4), g = new BP(3900, .8); return t => { const n = Math.random() * 2 - 1; return (h.p(n) + g.p(n) * .5) * Math.exp(-t * 2.3) * Math.min(1, t * 400); }; }),
      noise: () => Synth.buf(ctx, 1.6, 2, () => () => Math.random() * 2 - 1),
      boom: () => Synth.buf(ctx, 1.8, 2, () => { let p = 0; const l = new LP(1400), r = new LP(260); return (t, i) => { if (i % 256 === 0) l.set(200 + 3800 * Math.exp(-t * 9)); p += (32 + 90 * Math.exp(-t * 11)) / SR; const n = Math.random() * 2 - 1; return Math.tanh(Math.sin(TAU * p) * 1.8 * Math.exp(-t * 2.6) + l.p(n) * 2.6 * Math.exp(-t * 5) + r.p(n) * 5 * Math.exp(-t * 2.4)); }; }),
      slash0: () => Synth.buf(ctx, 1.25, 2, Synth.slash({})), slash1: () => Synth.buf(ctx, 1.25, 2, Synth.slash({ w: .13, at: .04, f0: 1900, f1: 7600, lo: 2700, hi: 9400, d0: 4.8 })), slash2: () => Synth.buf(ctx, 1.25, 2, Synth.slash({ w: .17, at: .06, f0: 1200, f1: 5900, lo: 2000, hi: 8200, d0: 3.8 })),
      slashH: () => Synth.buf(ctx, 2.6, 2, Synth.slash({ w: .30, at: .11, f0: 520, f1: 4600, n: 28, lo: 1300, hi: 8600, d0: 1.9, d1: 6.5, ring: 1, sub: .55 })),
      cut: () => Synth.buf(ctx, .8, 2, Synth.cut()),
      ice: () => Synth.buf(ctx, .9, 2, () => { const gr = []; for (let k = 0; k < 26; k++) gr.push([rnd(.5) * rnd(), rnd(2200, 8200), rnd(.2, 1)]); return t => { let s = 0; for (const g of gr) { const d = t - g[0]; if (d > 0 && d < .2) s += Math.sin(TAU * g[1] * d) * g[2] * Math.exp(-d * 34); } return s; }; }),
      clank: () => Synth.buf(ctx, .7, 2, Synth.partials([[311, .8, 9], [523, .7, 11], [847, .8, 10], [1322, .6, 13], [2091, .5, 16], [3127, .4, 20], [4713, .25, 28]])),
      growl: () => Synth.buf(ctx, 2.4, 2, c => { const s = Synth.saws(46, 4, .05), a = new BP(330, 2), b = new BP(610, 3), d = new BP(1500, 3); return t => { const x = Math.tanh(s(1 + .12 * Math.sin(TAU * (23 + 9 * Math.sin(t * 5)) * t) - .1 * t) * 3) + (Math.random() - .5) * .5; return (a.p(x) + b.p(x) * .8 + d.p(x) * .3) * Math.min(1, t * 6) * Math.exp(-Math.max(0, t - .9) * 2.2); }; }),
    };
    for (const k in jobs) { this.b[k] = jobs[k](); await new Promise(r => setTimeout(r)); }
    this.ready = true;
    this.timer = setInterval(() => Music.tick(), 60);
  },
  setVol() { if (!this.ctx) return; const t = this.ctx.currentTime; this.bgmV.gain.setTargetAtTime(this.vol.bgm * .66, t, .05); this.duckR.gain.setTargetAtTime(this.vol.bgm * .66, t, .05); this.se.gain.setTargetAtTime(this.vol.se, t, .05); this.seR.gain.setTargetAtTime(this.vol.se * .6, t, .05); },
  get now() { return this.ctx ? this.ctx.currentTime : 0; },
  // o: rate, gain, when, pan, rev, filter, dest
  // 主人公が斬っているあいだ、主人公の側で鳴る鐘を控えめにして斬撃を立てる。巨人の攻撃を知らせる鐘(cue)と曲は変えない
  bellK(name, o) { if (o.cue || o.bus || !/^(hand|church)/.test(name)) return 1; const h = SB.game && SB.game.hero, s = h && h.state; return s === 'atk' ? .32 : s === 'ult' ? .5 : 1; },
  play(name, o = {}) {
    const b = this.b[name]; if (!b || this.quiet || this.ctx.state !== 'running' && !o.force) return null;
    const c = this.ctx, s = c.createBufferSource(); s.buffer = b; s.playbackRate.value = o.rate || 1;
    const g = c.createGain(), t = Math.max(o.when || 0, c.currentTime); const G = (o.gain === undefined ? 1 : o.gain) * this.bellK(name, o); g.gain.value = G;
    let n = s;
    if (o.f) { const f = c.createBiquadFilter(); f.type = o.ft || 'lowpass'; f.frequency.setValueAtTime(o.f, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.dur || .3)); f.Q.value = o.q || .7; n.connect(f); n = f; }
    n.connect(g);
    if (o.att) { g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(G, t + o.att); }
    if (o.dur) { g.gain.setTargetAtTime(0, t + o.dur * .6, o.dur * .16); }
    let out = g;
    if (o.pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = clamp(o.pan, -1, 1); g.connect(p); out = p; }
    out.connect(o.bus || this.se);
    if (o.rev !== 0) { const r = c.createGain(); r.gain.value = o.rev === undefined ? .4 : o.rev; out.connect(r); r.connect(o.bus === this.bgm ? this.bgmR : this.seR); }
    s.start(t); if (o.dur) s.stop(t + o.dur * 1.8); return s;
  },
  note(m) { return m; },
  // その瞬間の和音に合う銀鈴の音。攻撃がそのまま旋律になる
  chime(i = 0, gain = .5, rev = .7, cue = 0) {
    const c = this.chord, oct = Math.floor(i / c.length), m = c[((i % c.length) + c.length) % c.length] % 12 + 72 + 12 * oct;
    this.play('hand', { rate: Math.pow(2, (m - 84) / 12), gain, rev, cue });
  },
  duckTo(f, t = .1) { if (this.ctx) for (const d of [this.duck, this.duck2]) d.frequency.setTargetAtTime(f, this.ctx.currentTime, t); },
};

// 主人公の声(voice.js があるときだけ鳴る)。言えたら true
SB.say = (q, o) => !!SB.voice && !Audio.quiet && SB.voice.say(q, o); SB.hush = q => { if (SB.voice) SB.voice.hush(q); if (!q && SB.bvoice) SB.bvoice.hush(); };

const SE = SB.se = {
  swing(h = 0) { const n = this.sn = (this.sn || 0) + 1; if (h) { Audio.play('slashH', { gain: 1.25, rate: rnd(.94, 1.05), rev: 1.25 }); Audio.play('noise', { f: 500, f2: 2400, ft: 'bandpass', q: 1.1, dur: .24, gain: .4, att: .03, rev: .3 }); } else Audio.play('slash' + n % 3, { gain: .95, rate: rnd(.93, 1.09), rev: 1.15, pan: n % 2 ? .22 : -.22 }); },
  // 続けざまの命中では、二つめ以降を小さくして音の濁りを防ぐ
  cut(p = 1) { const t = Audio.now, near = Audio.ctx && t - (this.ct || -9) < .055; this.ct = t; Audio.play('cut', { gain: Math.min(1.3, 1.0 * Math.pow(p, .7)) * (near ? .45 : 1), rate: rnd(.9, 1.12), rev: .6, pan: rnd(-.25, .25) }); },
  hit(i, p = 1) { this.cut(p); Audio.play('kick', { gain: .48 * p, rate: 1.5, rev: .1 }); Audio.play('clank', { gain: .11 * p, rate: rnd(.9, 1.15) * (p > 1 ? .7 : 1), rev: .4 }); Audio.chime(i, .30 * p); if (p > 1.2) { Audio.play('boom', { gain: .6, rate: 1.4 }); Audio.play('slashH', { gain: .7, rate: 1.18, rev: 1.2 }); } },
  parry(perfect) { Audio.play('clank', { gain: .6, rate: 1.35, rev: .8 }); for (let i = 0; i < 4; i++) setTimeout(() => Audio.chime(i + 2, .55, 1), i * 38); Audio.play('churchH', { gain: .55, rate: 1.5, rev: 1 }); Audio.play('boom', { gain: .4, rate: 1.8 }); },
  ring() { Audio.chime(0, .3, .8); Audio.play('noise', { f: 2500, f2: 7000, ft: 'bandpass', dur: .16, gain: .15 }); },
  dodge() { Audio.play('noise', { f: 700, f2: 3200, ft: 'bandpass', q: .8, dur: .22, gain: .42, att: .02, rev: .2 }); },
  cutin(b, p) { Audio.play('noise', { f: b ? 160 : 700, f2: b ? 1500 : 7000, ft: 'bandpass', q: .7, dur: .30, gain: .7 * p, att: .10 }); Audio.play('hand', { rate: b ? .6 : 1.1, gain: (b ? .5 : .28) * p, rev: 1 }); },
  cuthit(b, p) { Audio.play('taiko', { gain: (b ? 1 : .8) * p, rate: b ? .6 : .95, rev: .6 }); Audio.play('clank', { gain: (b ? .5 : .2) * p, rate: b ? .6 : 1.7, rev: 1 }); Audio.play('boom', { gain: .5 * p, rate: 1.3 }); if (!b) { Audio.play('slashH', { gain: 1.35 * Math.min(1, p + .15), rate: rnd(.96, 1.06), rev: 1.3 }); Audio.chime(3, .30 * p, 1); Audio.chime(6, .22 * p, 1); } else Audio.play('churchH', { gain: .5 * p, rate: .7, rev: 1 }); },
  just() { Audio.play('hand', { rate: 1.5, gain: .5, rev: 1 }); Audio.play('noise', { f: 6000, f2: 400, ft: 'bandpass', dur: .6, gain: .3 }); },
  hurt() { Audio.play('boom', { gain: .75, rate: 1.5 }); Audio.play('clank', { gain: .4, rate: .6 }); Audio.play('ice', { gain: .4 }); },
  slam(p = 1) { Audio.play('boom', { gain: p, rate: rnd(.85, 1) }); Audio.play('ice', { gain: .35 * p, rate: .7 }); Audio.play('taiko', { gain: .8 * p, rate: .7 }); },
  toll(p = 1, cue = 0) { Audio.play('church', { gain: p, rate: rnd(.98, 1.02), rev: 1, cue }); Audio.play('boom', { gain: .5 * p, rate: .8 }); },
  cue() { Audio.play('clank', { gain: .16, rate: 1.9, rev: .6 }); Audio.play('churchH', { gain: .16, rate: .75, rev: .5, dur: .6, cue: 1 }); },
  fire() { Audio.play('noise', { f: 300, f2: 1600, dur: .4, gain: .5, att: .05 }); },
  shot(i = 0, p = 1) { Audio.play('noise', { f: 1500, f2: 6800, ft: 'bandpass', q: 1.1, dur: .16, gain: Math.min(.34, .20 * p), rate: rnd(.95, 1.08) }); if (p > .65) { Audio.chime(i % 7, .13 * Math.min(1.8, p), .8); Audio.play('slash' + (i % 3 + 3) % 3, { gain: .32 * Math.min(1.6, p), rate: rnd(1.25, 1.42), rev: .9 }); Audio.play('noise', { f: 260, f2: 900, ft: 'bandpass', dur: .14, gain: .20 * Math.min(1.6, p) }); } },
  whoosh(p = 1) { Audio.play('noise', { f: 180, f2: 1300, ft: 'bandpass', q: .7, dur: .5, gain: .9 * p, att: .12, rate: .8 }); },
  roar(p = 1) { if (this.cry) { this.cry(p); return; } Audio.play('growl', { gain: .9 * p, rate: rnd(.9, 1), rev: 1 }); },
  heal() { [0, 1, 2, 4].forEach((n, i) => setTimeout(() => Audio.chime(n, .32, 1), i * 90)); },
  charge(l) { Audio.chime(l * 2 + 1, .5, .8); Audio.play('noise', { f: 900, f2: 5200, ft: 'bandpass', dur: .3, gain: .2 }); },
  brk() { Audio.play('church', { gain: .9, rate: 1.5, rev: 1 }); Audio.play('boom', { gain: 1, rate: .7 }); Audio.play('ice', { gain: .8, rate: .6 }); Audio.play('crash', { gain: .5 }); },
  shatter() { for (let i = 0; i < 3; i++) setTimeout(() => Audio.play('ice', { gain: .8, rate: .5 + i * .3, rev: 1 }), i * 110); },
  beam() { Audio.play('growl', { gain: .5, rate: 1.7, rev: .7 }); Audio.play('noise', { f: 400, f2: 2200, dur: 1, gain: .4 }); },
  ui(k) { Audio.play('hand', { rate: k ? 1.335 : 1, gain: .22, rev: .5, force: 1 }); },
  start() { Audio.play('churchH', { gain: .6, rate: 1, rev: 1, force: 1 }); [0, 1, 2, 3, 4].forEach(i => setTimeout(() => Audio.chime(i, .3, 1), 60 * i)); },
};

// ── 楽曲 ── 3/4拍子。1小節 = 8分音符6つ
const GM = [55, 58, 62], O1 = [70, 69, 70, 67], O2 = [74, 72, 74, 70];
const bar = (o, b, c, m) => ({ o, b, c, m });
const A = [bar(O1, 43, GM), bar(O1, 43, GM), bar(O1, 43, GM), bar(O1, 43, GM)];
const A2 = [bar(O1, 43, GM), bar(O1, 41, [53, 58, 62]), bar(O1, 39, [55, 58, 63]), bar(O1, 38, [54, 57, 62])];
const B = [bar(O2, 43, [58, 62, 67], [[0, 6, 62]]), bar(O2, 46, [58, 62, 65], [[0, 4, 65], [4, 2, 67]]), bar(O2, 39, [58, 63, 67], [[0, 6, 67]]), bar(O2, 41, [57, 60, 65], [[0, 4, 69], [4, 2, 65]]),
  bar(O2, 43, [58, 62, 67], [[0, 6, 70]]), bar(O2, 39, [58, 63, 67], [[0, 4, 70], [4, 2, 69]]), bar(O2, 36, [60, 63, 67], [[0, 6, 67]]), bar(O2, 38, [57, 60, 66], [[0, 3, 66], [3, 3, 69]])];
const C1 = [bar([79, 79, 77, 75], 39, [58, 63, 67], [[0, 6, 67]]), bar([74, 74, 72, 70], 46, [58, 62, 65], [[0, 6, 65]]), bar([72, 72, 74, 72], 41, [57, 60, 65], [[0, 6, 69]]), bar([67, 67, 69, 70], 43, [58, 62, 67], [[0, 3, 70], [3, 3, 74]]),
  bar([79, 79, 77, 75], 39, [58, 63, 67], [[0, 6, 75]]), bar([74, 74, 72, 70], 43, [58, 62, 67], [[0, 6, 74]]), bar([72, 72, 74, 72], 36, [60, 63, 67], [[0, 4, 72], [4, 2, 70]]), bar([69, 69, 70, 72], 38, [57, 60, 66], [[0, 6, 69]])];
const D = [{ r: [62, 64, 66, 67, 69, 70], b: 38, c: [57, 60, 66] }, { r: [72, 70, 69, 67, 66, 64], b: 38, c: [57, 60, 66] }, { r: [62, 64, 66, 67, 69, 70], b: 38, c: [57, 62, 66] }, { r: [72, 74, 75, 74, 72, 69], b: 38, c: [60, 66, 69], roll: 1 }];
const Mj = [bar([71, 69, 71, 67], 43, [59, 62, 67], [[0, 6, 74]]), bar([71, 69, 71, 67], 48, [60, 64, 67], [[0, 4, 76], [4, 2, 74]]), bar([71, 69, 71, 67], 38, [57, 62, 66], [[0, 6, 72]]), bar([74, 72, 74, 71], 43, [59, 62, 67], [[0, 3, 71], [3, 3, 74]]),
  bar([79, 78, 79, 76], 40, [59, 64, 67], [[0, 6, 76]]), bar([79, 78, 79, 76], 48, [60, 64, 67], [[0, 4, 79], [4, 2, 76]]), bar([78, 76, 78, 74], 38, [57, 62, 66], [[0, 6, 78]]), bar([79, 74, 71, 67], 43, [59, 62, 67], [[0, 6, 79]])];
const tag = (a, x) => a.map((v, i) => ({ ...v, ...x, last: i === a.length - 1, first: i === 0 }));
const TRACKS = {
  title: { bpm: 104, tr: 0, bars: [...tag(A, { box: 1 }), ...tag(A2, { box: 1, pad: 1, low: 1 }), ...tag(B, { box: 1, pad: 1, low: 1 }), ...tag(A2, { box: 1, pad: 1, low: 1 })] },
  intro: { bpm: 180, tr: 0, bars: [...tag(A, { box: 1, tom: 1 }), ...tag(A2, { box: 1, str: 1, tom: 1, pad: 1 })] },
  battle1: { bpm: 180, tr: 0, loop: 0, bars: [...tag(A, { str: 1, drum: 1, bass: 1 }), ...tag(A2, { str: 1, drum: 1, bass: 1, pad: 1 }), ...tag(A2, { str: 1, box: 1, drum: 2, bass: 1, pad: 1 }), ...tag(B, { str: 1, drum: 2, bass: 1, pad: 1, br: 1 }), ...tag(C1, { str: 1, box: 1, drum: 2, bass: 1, ch: 1, br: 1 }), ...tag(D, { str: 1, drum: 1, bass: 1, ch: 1 }), ...tag(A, { box: 1, tom: 1, pad: 1 })] },
  bridge: { bpm: 180, tr: 2, bars: [{ b: 38, c: [50, 57, 62], ch: 1, tom: 1, r: [62, 62, 62, 62, 62, 62], low: 1 }, { b: 38, c: [50, 57, 63], ch: 1, tom: 1, r: [62, 63, 62, 63, 62, 63] }, { b: 38, c: [54, 60, 66], ch: 1, tom: 1, r: [62, 64, 66, 67, 69, 70], str: 1 }, { b: 38, c: [57, 63, 69], ch: 1, roll: 1, r: [72, 74, 75, 74, 75, 78], str: 1 }] },
  battle2: { bpm: 200, tr: 2, loop: 0, bars: [...tag(A2, { str: 1, box: 1, drum: 3, gtr: 1, ch: 1, bass: 1 }), ...tag(B, { str: 1, drum: 3, gtr: 1, br: 1, ch: 1, bass: 1 }), ...tag(C1, { str: 1, box: 1, drum: 3, gtr: 1, br: 1, ch: 2, bass: 1 }), ...tag(D, { str: 1, drum: 2, gtr: 2, ch: 1, bass: 1 }), ...tag(A2, { str: 1, box: 1, drum: 2, bass: 1, pad: 1 }), ...tag(C1, { str: 1, box: 1, drum: 3, gtr: 1, br: 1, ch: 2, bass: 1 }), ...tag(D, { str: 1, drum: 3, gtr: 2, ch: 1, bass: 1 })] },
  victory: { bpm: 126, tr: 0, bars: tag(Mj, { box: 1, pad: 1, br: 1, low: 1, peal: 1 }) },
  fail: { bpm: 70, tr: 0, bars: [{ b: 31, c: [50, 55, 58], low: 1, pad: 1, box: 1, o: O1 }, { b: 31, c: [50, 55, 58], pad: 1 }] },
};

const Music = SB.music = {
  track: null, i: 0, next: 0, t0: 0, beat: 1 / 3, clock: 0, q: [], live: [], sn: 0, gap: .06,
  start(name, delay = .08) {
    const T = TRACKS[name]; this.name = name; this.track = T; this.ft = null; this.q = []; this.sn++; this.i = 0; this.beat = 60 / T.bpm;
    this.next = this.t0 = (Audio.ctx ? Audio.now : 0) + delay; this.c0 = this.clock + delay;
    if (Audio.ctx) { const t = Audio.now; for (const g of [Audio.bgm.gain, Audio.bgmF.gain]) { g.cancelScheduledValues(t); g.setValueAtTime(1, t); } }
    for (const x of this.live) try { x.s.stop(Audio.now + .02); } catch (e) {} this.live = [];
  },
  fade(t = 1.2) { if (this.track) { this.ft = this.track; this.fe = Audio.now + t * 1.5; } this.track = null; if (Audio.ctx) for (const g of [Audio.bgm.gain, Audio.bgmF.gain]) g.setTargetAtTime(0, Audio.now, t / 3); },
  // min秒以上先の、いちばん近い拍までの残り時間
  toBeat(min, unit = 1) {
    const u = this.beat * unit, run = Audio.ctx && Audio.ctx.state === 'running' && this.track;
    const e = run ? Audio.now - this.t0 : this.clock - (this.c0 || 0);
    let d = u - (((e % u) + u) % u); while (d < min) d += u; return d;
  },
  tick() {
    // 画面が重いと、この番がおくれて回ってくる。おくれの大きさに合わせて先の音まで並べておき、曲がつまずかないようにする
    const p = performance.now(); this.gap = Math.max(Math.min(.7, (p - (this.tk || p)) / 1000), .06, this.gap * .997); this.tk = p;
    if (!Audio.ready || Audio.ctx.state !== 'running') return; const now = Audio.now, T = this.track || (this.ft && now < this.fe ? this.ft : null); if (!T) return;
    const len = this.beat * 3, to = now + clamp(.3 + this.gap * 1.6, .45, 1.4);
    if (this.next < now - len) { const k = Math.ceil((now - this.next) / len); this.next += k * len; this.i += k; }
    while (this.next < to) { this.bar(T, T.bars[this.i % T.bars.length], this.next); this.next += len; this.i++; this.q.sort((a, b) => a.o.when - b.o.when); }
    let n = 0; while (n < this.q.length && this.q[n].o.when < to) this.emit(this.q[n++], now); if (n) this.q.splice(0, n); if (this.live.length > 90) this.live = this.live.filter(x => x.e > now);
  },
  // それでも間に合わなかった音は、まとめて鳴らさずに休む(同じ音が重なって、おくれて聞こえるため)。長い音だけ途中から入る
  emit(x, now) {
    const o = x.o, l = now - o.when; if (l > .03) { if (!(o.dur > .35) || l > o.dur * .6) return; o.dur -= l; o.when = now; o.att = Math.max(o.att || 0, .04); }
    const s = Audio.play(x.n, o); if (s) this.live.push({ s, e: o.when + (o.dur ? o.dur * 1.8 : (Audio.b[x.n].duration || 3) / o.rate) });
  },
  v(n, base, m, when, gain, o = {}) { this.q.push({ n, o: { rate: Math.pow(2, (m - base) / 12), when, gain, bus: Audio.bgm, rev: .4, ...o } }); },
  st(m, w, g, o) { if (m < 61) this.v('spicL', 55, m, w, g, o); else if (m < 74) this.v('spic', 67, m, w, g, o); else this.v('spicH', 79, m, w, g, o); },
  chr(m, w, g, o) { if (m < 61) this.v('choirL', 55, m, w, g, o); else if (m < 72) this.v('choir', 67, m, w, g, o); else this.v('choirH', 77, m, w, g, o); },
  bar(T, b, t) {
    const e = this.beat / 2, tr = T.tr, L = e * 6;
    const sn = this.sn; setTimeout(() => { if (sn === this.sn) Audio.chord = b.c.map(x => x + tr); }, Math.max(0, (t - Audio.now) * 1000));
    const notes = b.r ? b.r.map((m, i) => [i, m]) : b.o ? [[0, b.o[0]], [2, b.o[1]], [3, b.o[2]], [4, b.o[3]]] : [];
    for (const [i, m] of notes) {
      const w = t + i * e, ac = i === 0 ? 1 : .78;
      if (b.str) { this.st(m + tr, w, .5 * ac, { pan: -.25 }); this.st(m + tr - 12, w, .42 * ac, { pan: .3 }); if (b.drum > 2) this.st(m + tr + 12, w, .22 * ac, { pan: -.4 }); }
      if (b.box) this.v('hand', 84, m + tr + 12, w, (b.str ? .17 : .27) * ac, { rev: .9, pan: .2 });
      if (b.peal) this.v('handL', 72, m + tr, w, .22 * ac, { rev: 1, pan: -.3 });
    }
    if (b.low) this.v('church', 43, b.b + tr, t, .32, { rev: .9 });
    if (b.pad) for (const c of b.c) this.v(c < 57 ? 'padL' : 'pad', c < 57 ? 50 : 62, c + tr, t, .13, { dur: L * 1.1, rev: .5 });
    if (b.ch) for (const c of b.c) { this.chr(c + tr, t, .17, { dur: L * 1.15, rev: .8 }); if (b.ch > 1) this.chr(c + tr + 12, t, .13, { dur: L * 1.15, rev: .9 }); }
    if (b.br && b.m) for (const [p, d, m] of b.m) { this.v('brass', 62, m + tr, t + p * e, .26, { dur: d * e * 1.15, rev: .6, pan: .15 }); if (b.drum > 2) this.v('brass', 62, m + tr - 12, t + p * e, .22, { dur: d * e * 1.15, rev: .5, pan: -.2 }); }
    if (b.bass) for (const p of b.drum > 1 ? [0, 1, 2, 3, 4, 5] : [0, 3, 4]) this.v('bass', 38, (p === 5 ? b.b + 12 : b.b) + tr, t + p * e, p % 3 ? .3 : .42, { dur: e * 1.5, rev: .08 });
    if (b.gtr) {
      if (b.gtr > 1) this.v('gtr', 43, b.b + tr, t, .26, { dur: L, rev: .25 });
      for (let p = 0; p < 12; p++) { if ([1, 7].includes(p)) continue; const o = p % 6 === 0; if (o && b.gtr < 2) this.v('gtr', 43, b.b + tr, t + p * e / 2, .24, { dur: e * 1.1, rev: .2 }); else this.v('chug', 43, b.b + tr, t + p * e / 2, .24, { rev: .1, pan: p % 2 ? .3 : -.3 }); }
    }
    const dr = (n, p, g, o) => this.v(n, 0, 0, t + p * e, g, { rev: .22, ...o });
    if (b.tom) { dr('taiko', 0, .55); dr('taiko', 3, .35, { rate: 1.2 }); dr('taiko', 4, .3, { rate: 1.35 }); }
    if (b.drum) {
      if (b.first) dr('crash', 0, .34, { rev: .5 });
      dr('kick', 0, .8); dr('taiko', 0, .42); if (b.drum > 1) dr('kick', 2, .55); dr('snare', 3, .52); dr('kick', b.drum > 1 ? 5 : 4, .5);
      for (let p = 0; p < 6; p++) dr('hat', p, p % 3 ? .1 : .18, { rev: .05 });
      if (b.drum > 2) for (let p = 0; p < 12; p++) if (p % 6) dr('kick', p / 2, .34, { rev: .02 });
      if (b.last) [4, 4.5, 5, 5.5].forEach((p, i) => { dr('snare', p, .3 + i * .07); dr('taiko', p, .4, { rate: 1.5 - i * .15 }); });
    }
    if (b.roll) for (let p = 0; p < 12; p++) { dr('snare', p / 2, .1 + p * .035); dr('taiko', p / 2, .12 + p * .03, { rate: 1.1 }); }
  },
};
}
