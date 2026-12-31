'use strict';
// 主人公アイリス・ミラリアの声。読めないときは声なしで遊べる
{
const A = SB.audio;
// f: セリフ p: 強さ(鳴っている声より強いときだけ割り込む) o: 同じ強さなら割り込む cd: 次に言うまでの秒 k: 言う割合 d: 言うあいだの曲の大きさ
const V = {
  idle: { f: ['idle_1', 'idle_2', 'idle_3', 'idle_4'], p: 0, cd: [20, 28], d: .8 },
  atk: { f: ['atk_1', 'atk_2', 'atk_3', 'atk_4', 'atk_5', 'atk_6', 'atk_7', 'atk_8', 'atk_9'], p: 1, cd: [.55, 1.3], d: .9 },
  phrase: { f: ['ph_1', 'ph_2', 'ph_3', 'ph_4', 'ph_5', 'ph_6', 'big_4'], p: 1, cd: [5, 9], d: .85 },
  far: { f: ['far_1', 'far_2', 'far_3', 'far_4', 'far_5', 'far_6'], p: 1, cd: [5, 9], d: .85 },
  big: { f: ['big_1', 'big_2', 'big_3'], p: 2, cd: [1.6, 3.0], d: .8 },
  parry: { f: ['parry', 'parry2', 'parry3'], p: 4, cd: [3, 5], d: .75 }, dodge: { f: ['dodge_1', 'dodge_2', 'dodge_3', 'dodge_4'], p: 4, cd: [4, 7], d: .75 },
  chance: { f: ['chance', 'chance2'], p: 4, cd: [4, 5], d: .75 }, full: { f: ['full', 'full2'], p: 4, cd: [4, 5], d: .75 }, heal: { f: ['heal', 'heal_b', 'heal2'], p: 4, cd: [.5, .6], d: .7 }, brace: { f: ['brace', 'brace2'], p: 4, cd: [8, 9], d: .75 },
  hurt: { f: ['hurt_1', 'hurt_2', 'hurt_3', 'hurt_4'], p: 5, o: 1, cd: [.35, .4], d: .85 }, down: { f: ['down'], p: 5, o: 1, cd: [9, 12], d: .7 }, low: { f: ['low'], p: 5, cd: [15, 16], d: .65 },
  counter: { f: ['counter', 'counter2'], p: 6, cd: [2, 3], d: .7 }, fin: { f: ['fin', 'finb'], p: 6, d: .65 }, farfin: { f: ['farfin', 'farb', 'farc'], p: 6, d: .65 }, snow: { f: ['snow', 'snowb'], p: 6, d: .65 }, star: { f: ['star', 'starb', 'starc'], p: 6, d: .65 }, kacho: { f: ['kacho', 'kachob'], p: 6, d: .65 },
  call: { f: ['call_1', 'call_2', 'call_3'], p: 6, d: .7 }, lynx: { f: ['lynx', 'lynxb', 'lynxc'], p: 6, d: .65 }, duo: { f: ['lx_1', 'lx_2', 'lx_3', 'lx_4'], p: 1, cd: [3, 6], d: .85 },
  ult1: { f: ['ult_1', 'ultb_1'], p: 7, o: 1, d: .6 }, ult2: { f: ['ult_2', 'ultb_2'], p: 7, o: 1, d: .6 }, ult3: { f: ['ult_3', 'ultb_3'], p: 7, o: 1, d: .6 }, pierce: { f: ['pierce', 'pierce2'], p: 7, o: 1, d: .6 }, pierceN: { f: ['piercen'], p: 7, o: 1, d: .6 },
  hello: { f: ['idle_1', 'idle_3', 'idle_4'], p: 1, d: .7 }, start: { f: ['start_1', 'start_2', 'start_3'], p: 8, o: 1, d: .6 }, retry: { f: ['retry', 'retry2'], p: 8, o: 1, d: .6 }, phase: { f: ['phase', 'phase2'], p: 8, o: 1, d: .6 }, win: { f: ['win_1', 'win_2', 'win_3'], p: 8, o: 1, d: .6 }, lose: { f: ['lose'], p: 8, o: 1, d: .6 },
};
// 相手や戦いぶりで変わるひとこと
for (const n of ['start_bell', 'start_robo', 'start_sho', 'win_sho', 'win_low', 'win_clean']) V[n] = { f: [n], p: 8, o: 1, d: .6 };
const A_now = () => A.now;
const Voice = SB.voice = {
  V, b: {}, tk: {}, next: {}, last: {}, art: {}, rest: 0, run: 0, cur: null, vol: .8, log: null,
  load() { return this.ld || (this.ld = SB.pack('v').then(() => this.mix()).catch(e => { this.ld = null; throw e; })); },
  // ホワイトリンクスを呼ぶ声を、いつもの声に合わせる(一人用のアイリスだけ)
  mix() { const L = SB.lynxVoice; if (L) { Object.assign(SB.voiceData, L.data); Object.assign(SB.voiceArt, L.art); Object.assign(SB.voiceOff, L.off); SB.lynxVoice = null; } },
  // 音の準備ができたときに audio.js から一度だけ呼ばれる
  async boot() {
    const c = A.ctx; this.g = c.createGain(); const k = c.createDynamicsCompressor(); k.threshold.value = -20; k.knee.value = 10; k.ratio.value = 3; k.attack.value = .004; k.release.value = .14; this.g.connect(k); k.connect(A.master); // 効果音の圧縮には通さず、埋もれないようにする
    const r = c.createGain(); r.gain.value = .26; this.g.connect(r); r.connect(A.seR); const dk = c.createGain(), two = [dk.gain, A.bgmD.gain]; A.bgmV.disconnect(); A.bgmV.connect(dk); dk.connect(A.comp); /* 声の間は、曲の本体と響きをいっしょに下げる */ this.dk = { gain: { cancelScheduledValues: t => two.forEach(g => g.cancelScheduledValues(t)), setTargetAtTime: (v, t, k) => two.forEach(g => g.setTargetAtTime(v, t, k)) } }; this.dkn = dk; this.setVol();
    try {
      await this.load(); const D = SB.voiceData; SB.voiceData = null;
      await Promise.all(Object.keys(D).map(async n => { const s = atob(D[n]), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); const b = await c.decodeAudioData(u.buffer), d = b.getChannelData(0); let i = 0; while (i < d.length && Math.abs(d[i]) < .012) i++; this.b[n] = { b, at: Math.max(0, i / b.sampleRate - .012) }; }));
      for (const n in this.b) { const k = this.b[n].k = n.replace(/@.*/, ''); (this.tk[k] || (this.tk[k] = [])).push(n); } this.ok = true; if (this.want) { const [q, t] = this.want; this.want = null; if (c.currentTime - t < 1.2) this.say(q); }
    } catch (e) { console.warn('声なしで続けます', e); }
  },
  setVol() { if (this.g) this.g.gain.setTargetAtTime(this.vol * 2.1, A.now, .05); },
  // o.wait: 何秒後に言うか
  say(q, o = {}) {
    const v = V[q], c = A.ctx; if (!v || !c || !this.vol || SB.bvoice && SB.bvoice.hold(v.p)) return false; if (!this.ok) { if (v.p > 7) this.want = [q, c.currentTime]; return false; } if (c.state !== 'running') return false;
    const t = c.currentTime, w = o.wait || 0, u = this.cur; if (t < (this.next[q] || 0)) return false; if (u && t < u.e && (u.p > v.p || u.p === v.p && !v.o)) return false; if (v.p < 2 && u && t < u.e + .12) return false;
    if (q === 'ult2' && u && u.q === 'ult1' && t < u.e - .35) return false; // 長い前口上は最後まで言わせる
    if (v.k && Math.random() > v.k) { this.next[q] = t + .6; return false; }
    const n = this.pick(v.f, q, o.max), B = this.b[n]; if (!B) return false;
    if (!u || u.e > t + w + .04) this.hush(); const s = c.createBufferSource(), g = c.createGain(), len = B.b.duration - B.at; s.buffer = B.b; s.connect(g); g.connect(this.g); s.start(t + w, B.at);
    this.cur = { s, g, q, n, p: v.p, e: t + w + len }; this.next[q] = t + w + (v.cd ? v.cd[0] + Math.random() * (v.cd[1] - v.cd[0]) : 0); const k = this.dk.gain; k.cancelScheduledValues(t); k.setTargetAtTime(v.d || 1, t + w, .05); k.setTargetAtTime(1, t + w + len - .05, .18);
    if (this.log) this.log.push([+(t + w).toFixed(2), q, n, +len.toFixed(2)]); return true;
  },
  // 続けて同じ声にならないように選ぶ。L: セリフの名前(言い方違いは「名前@番号」) max: 長さの上限(秒)
  pick(L, q, max = 99) {
    const A = L.flatMap(k => this.tk[k] || []).filter(n => this.b[n].b.duration - this.b[n].at <= max); if (!A.length) return null; const M = this.last[q] || (this.last[q] = []); let F = A.filter(n => !M.includes(n)); if (!F.length) F = A.filter(n => n !== M[M.length - 1]); if (!F.length) F = A;
    const K = [...new Set(F.map(n => this.b[n].k))], fr = K.filter(k => !M.slice(-Math.ceil(L.length / 2)).some(m => this.b[m].k === k)), k = (fr.length ? fr : K)[Math.random() * (fr.length || K.length) | 0]; F = F.filter(n => this.b[n].k === k); const n = F[Math.random() * F.length | 0]; M.push(n); while (M.length > Math.min(8, A.length - 1)) M.shift(); return n;
  },
  // 技を振った瞬間に呼ぶ。技名を叫ぶか、気合いか、黙るかを決める。i: いまの手 L: 手の並び
  swing(A, i, L) {
    if (!this.ok) return; const t = A_now(), u = this.cur, busy = u && t < u.e, name = A.name || A.name2, S = name && (this.art[name] || (this.art[name] = { skip: 1, long: Math.random() < .5 })), K = SB.voiceArt[name];
    if (A.big === 2) { this.run = 0; if (!(busy && u.p >= 6)) this.say({ 千鈴万華: 'fin', 雪月一閃: 'snow', 花鳥風月: 'kacho', 万鈴一矢: 'farfin', 天弓星落: 'star', 白銀六連星: 'lynx' }[name] || 'big'); return; }
    if (name === '白猫招来') { this.run = 0; if (!(busy && u.p >= 6)) this.say('call'); return; }
    if (A.big && K) { this.run = 0; const pre = S.pre && t < S.pre; S.pre = 0; if (K[1]) S.long = !S.long; if (!pre) this.say(this.kind(name, 'n', K.slice(0, 1), 3, .75)); return; } // 締めの技名は必ず言う
    // 次の締めまでの時間を見て、前置きの付いた言い方なら手前から言い始める。ほかの声は、締めにかからない長さの物だけ
    let room = 9; if (i !== undefined) for (let j = 1, T = A.next - A.sw; j < 6; j++) { const N = SB.ATK[L[(i + j) % L.length]], nm = N.name || N.name2, k = SB.voiceArt[nm]; if (N.big === 2) { room = T; break; } if (N.big && k) { T += N.sw; const Q = this.art[nm] || (this.art[nm] = { skip: 1, long: Math.random() < .5 }); room = T; if (Q.long && k[1]) { const n = (this.tk[k[1]] || [])[0], off = SB.voiceOff[n] || 0, w = T - off; if (w > -.12 && w < A.next - .02 && !(busy && u.e > t + w + .1)) { this.say(this.kind(nm, 'p', [k[1]], 3, .75), { wait: Math.max(0, w) }); Q.pre = t + T + 1; this.run = 0; return; } room = Math.max(0, w); } break; } T += N.next; }
    room += .15; if (busy || t < this.rest) { if (S) S.skip = 1; return; }
    if (K && this.run < 3 && Math.random() < (S.skip ? .85 : .3) && this.say(this.kind(name, 'n', K, 2, .85), { max: room })) { S.skip = 0; this.run++; this.rest = t + .05; return; } // 前の周で言わなかった技を優先
    if (S) S.skip = 1; const go = this.run >= 3 || Math.random() < .92; this.run = 0; if (!go) return; if (Math.random() < (A.lynx ? .5 : .3) && this.say(A.lynx ? 'duo' : A.far ? 'far' : 'phrase', { max: room })) return; this.say('atk', { max: room });
  },
  kind(name, s, f, p, d) { const q = 'art:' + s + name; if (!V[q]) V[q] = { f, p, d }; return q; },
  // 鳴っている声を止める。q を渡すと、その種類のときだけ
  hush(q) { const u = this.cur, c = A.ctx; if (!u || q && u.q !== q) return; this.cur = null; const t = c.currentTime; if (t >= u.e) return; u.g.gain.setTargetAtTime(0, t, .018); try { u.s.stop(t + .12); } catch (e) {} const k = this.dk.gain; k.cancelScheduledValues(t); k.setTargetAtTime(1, t, .1); },
};
// 待機のセリフは、何か操作したら止める
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { Voice.hush('idle'); if (SB.game) SB.game.ttT = 0; }, true);
// 最初に触るまで音を止めているブラウザが多い。題の画面のどこを触っても、音が出るようにする(koko: 四人の戦いの、ここねの音)
for (const e of ['pointerdown', 'pointerup', 'keydown']) addEventListener(e, () => { const g = SB.game; if (g && g.state === 'title') for (const c of [A.ctx, g.koko && g.koko.G.se.ctx]) if (c && c.state !== 'running' && c.state !== 'closed') c.resume(); }, true);
}
