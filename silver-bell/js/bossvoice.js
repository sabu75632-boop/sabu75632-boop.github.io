'use strict';
// 主人公の声とぶつからないように: 技名や気合いは、主人公が大事なことを言っている間は言わない。場面の言葉は、主人公が言い終えるのを待つ。相手が話している間は、主人公は短い気合いを休む
{
const A = SB.audio;
// f: 言葉 p: 強さ(4 場面の言葉 / 3 戦いの中の反応 / 2 技名 / 1 気合い / 0 待っているとき) cd: 次に言うまでの秒 k: 言う割合 d: 言うあいだの曲の大きさ
const w4 = f => ({ f, p: 4, d: .65 }), w3 = (f, cd = [6, 10], k = 1) => ({ f, p: 3, cd, k, d: .8 }), w2 = (f, cd = [5, 9], k = .85) => ({ f, p: 2, cd, k, d: .85 }), big = f => ({ f, p: 4, d: .6 });
const TB = {
  sho: { file: 'js/boss3-voice.js', pre: 'zb_', q: {
    in: w4('in_1 in_2 in_3'), in_i: w4('in_i in_1 in_2'), in_k: w4('in_k in_2'), in_l: w4('in_l in_2'), in_n: w4('in_n in_2'), in_f: w4('in_f in_1 in_2'), re: w4('re_1 re_2 re_3'), p2: big('p2_1 p2_2'), big: big('big_1 big_2'), win: w4('win_1 win_2 win_3'), end: w4('end_1 end_2'),
    brk: w3('brk_1 brk_2 brk_3', [1, 2]), rec: w3('rec_1 rec_2', [2, 3]), par: w3('par_1 par_2 par_3', [7, 12]), hit: w3('hit_1 hit_2 hit_3', [13, 20], .7), hrt: w3('hrt_1 hrt_2 hrt_3', [9, 16], .6), low: w3('low_1', [99, 99]),
    over: w2('ovr_1 ovr_2 ovr_3'), spin: w2('spn_1 spn_2'), dash: w2('dsh_1 dsh_2'), moons: w2('mon_1 mon_2'), swords: w2('swd_1 swd_2'), blink: w2('blk_1 blk_2'), waltz: w2('wlz_1 wlz_2'), rain: w2('ran_1 ran_2'), bloom: w2('blm_1 blm_2'),
    atk: { f: 'atk_1 atk_2 atk_3 atk_4 atk_5 atk_6 atk_7', p: 1, cd: [1.3, 2.6], k: .55, d: .92 }, tnt: { f: 'tnt_1 tnt_2 tnt_3', p: 0, cd: [24, 38], d: .8 } } },
  toki: { file: 'js/boss4-voice.js', pre: 'nb_', q: {
    in: w4('in_1 in_2 in_3'), in_i: w4('in_i in_i2'), re: w4('re_1 re_2'), p2: big('p2_1 p2_2'), big: big('big_1 big_2'), win: w4('win_1 win_2'), end: w4('end_1 end_2'), end_i: w4('end_i end_1'),
    brk: w3('brk_1 brk_2', [1, 2]), rec: w3('rec_1 rec_2', [2, 3]), par: w3('par_1 par_2 par_3', [7, 12]), hit: w3('hit_1 hit_2', [14, 22], .7), hrt: w3('*hurt_1 *hurt_2 *hurt_3 *hurt_4', [8, 15], .6), low: w3('low_1', [99, 99]), mov: w3('*tail_1 *pre_5', [20, 30], .6),
    sec: w2('*sec_2 *sec_3 *sec_1 *han_1 *han_2'), twr: w2('*twr_1 *n25_1 *n25_2'), ard: w2('*twr_2 *gea_1'), dsh: w2('*han_4 *shd_3 *run_1'), gea: w2('*cog_1 *gea_1 *n15_2'), ndl: w2('*ndl_4 *pre_3'), skp: w2('*dodge_3 *dodge_1 *pre_8'), ech: w2('ech_1 ech_2 *shd_4'), stp: { f: 'stp_1 stp_2 *n5_1', p: 3, cd: [4, 6], d: .7 }, dnc: w2('*atk_13 *atk_15 *atk_11'), spk: w2('*twn_2 *zer_3 *pre_9'), bel: w2('*bel_1 *bel_2 *n35_1 *n35_2'),
    atk: { f: '*atk_1 *atk_2 *atk_3 *atk_4 *atk_5 *atk_6 *atk_7 *atk_8 *atk_9 *atk_12 *atk_14 *atk_16', p: 1, cd: [1.3, 2.6], k: .55, d: .92 }, tnt: { f: 'tnt_1 tnt_2', p: 0, cd: [24, 38], d: .8 } } },
  mob: { file: 'js/mob-voice.js', pre: 'mb_', q: {
    in: w4('in_1 in_2 in_3'), re: w4('re_1 re_2'), end: w4('end_1 end_2'), win: w4('win_1 win_2'), wav: w4('wv_1 wv_2 wv_3 wv_4'), cap: big('cp_1 cp_2'), cko: w4('cko_1'), par: w3('%dodge_3 %dodge_1', [5, 9], .8), hit: w3('%kime_1 %mid_2 %mid_1', [9, 15], .7),
    one: w3('one_1 one_2 %eek_1', [6, 10]), pro: w3('pro_1 %eek_2', [16, 26]), ko: w3('%hurt_1 %hurt_2 %hurt_3', [1.6, 3], .75), vol: w2('vol_1 vol_2 %sq_2', [3, 5], 1), rsh: w2('rsh_1 %go_2', [3, 5], 1), nad: w2('%gren_1 %gren_2 %rock_3', [6, 10], .8), sht: w2('%aim_1 %aim_2 %atk_9 %atk_11', [7, 12], .6),
    mel: { f: '%atk_1 %atk_2 %atk_3 %atk_4 %atk_7 %atk_8 %atk_10 %atk_12 %atk_13 %atk_14', p: 1, cd: [1.6, 3.2], k: .6, d: .92 }, hrt: { f: '%hurt_1 %hurt_2 %hurt_3 %dodge_2', p: 1, cd: [2.2, 4.5], k: .5, d: .92 } } },
};
let vol = .8;
class BossVoice {
  constructor(key) { const D = TB[key]; this.key = key; this.file = D.file; this.q = {}; for (const k in D.q) { const v = D.q[k]; this.q[k] = { ...v, L: v.f.split(' ').map(n => n[0] === '*' ? 'nr_' + n.slice(1) : n[0] === '%' ? 's_' + n.slice(1) : D.pre + n) }; } this.b = {}; this.next = {}; this.rec = []; this.cur = null; this.ok = false; this.W = null; this.log = null; }
  // 中身を読む(get)→ 音の準備ができていれば、鳴らせる形にほどく(boot)
  get() { return this.gt || (this.gt = SB.loadBossVoice(this.key).then(() => { this.W = window.SBV[this.key]; window.SBV[this.key] = null; if (!this.W) throw new Error('声がない'); }).catch(e => { this.gt = null; throw e; })); }
  async boot() {
    if (this.bt) return this.bt; return this.bt = (async () => {
      try {
        await this.get(); const c = A.ctx; if (!c) { this.bt = null; return; }
        if (!this.g) { this.g = c.createGain(); this.g.gain.value = vol * 2.0; const k = c.createDynamicsCompressor(); k.threshold.value = -20; k.knee.value = 10; k.ratio.value = 3; k.attack.value = .004; k.release.value = .14; this.g.connect(k); k.connect(A.master); const r = c.createGain(); r.gain.value = .24; this.g.connect(r); r.connect(A.seR); }
        let d = c; if (SB.small) try { const o = new OfflineAudioContext(1, 1, 24000); d = { decodeAudioData: b => o.decodeAudioData(b) }; } catch (e) {} const id = this.id = {}, N = {};
        await Promise.all(Object.keys(this.W).map(async n => { try { N[n] = await open(d, this.W[n]); } catch (e) { console.warn('声を読めません', n); } })); if (this.id !== id) return; this.b = N; this.ok = true; this.lend(); if (this.want) { const [q, t] = this.want; this.want = null; if (c.currentTime - t < 2.5) this.say(q); }
      } catch (e) { this.bt = null; console.warn('相手の声なしで続けます', e); }
    })();
  }
  // 出番が終わったら、ほどいた音を手ばなす(元の声は小さいので残す)
  off() { this.hush(); this.id = null; this.b = {}; this.ok = false; this.bt = null; this.want = null; }
  // アイリス本人の、未来の自分への返事。主人公の声の入れ物へ渡す
  lend() { const V = SB.irisVoice; if (!V) return; for (const n in this.b) { const m = n.match(/^ib_(start|win)_/); if (!m) continue; const k = m[1] + '_' + this.key; V.b[n] = { ...this.b[n], k }; const L = V.tk[k] || (V.tk[k] = []); if (!L.includes(n)) L.push(n); V.V[k] = { f: [k], p: 8, o: 1, d: .6 }; } }
  has(q) { return !!this.q[q]; }
  reset() { this.next = {}; const c = A.ctx; if (c) this.next.tnt = c.currentTime + 16; }
  // 主人公の声 p を、いまは休ませるか
  hold(p) { const u = this.cur, t = A.ctx ? A.ctx.currentTime : 0; return !!u && p <= 1 && u.p >= 2 && t > u.a - .15 && t < u.e; }
  say(q, o = {}) {
    const v = this.q[q], c = A.ctx; if (!v || !c || !vol || A.quiet) return false; if (!this.ok) { if (v.p > 3) this.want = [q, c.currentTime]; return false; } if (c.state !== 'running') return false; const t = c.currentTime, u = this.cur, H = SB.voice && SB.voice.cur, hl = H && H.e > t ? H.e - t : 0, hp = hl ? H.p : 0; let w = o.wait || 0;
    if (t < (this.next[q] || 0) || u && t < u.e && (u.p > v.p || u.p === v.p && v.p < 4)) return false; if (v.k && Math.random() > v.k) { this.next[q] = t + .8; return false; }
    if (v.p === 0 && (hl || u && t < u.e + 3) || v.p === 1 && hl > .15 && hp > 1 || v.p === 2 && hl > .2 && hp > 2) return false; if (v.p === 3 && hl > w && hp > 3) { if (hl > w + 1.4) return false; w = hl + .06; } if (v.p === 4) w = Math.max(w, Math.min(hl + .12, 4));
    let F = v.L.filter(n => this.b[n]); if (!F.length) return false; const G = F.filter(n => !this.rec.includes(n)); if (G.length) F = G; /* 初めの言葉は、その人に向けた言葉を先に */ const n = o.first && F.includes(v.L[0]) && Math.random() < .6 ? v.L[0] : F[Math.random() * F.length | 0]; this.rec.push(n); if (this.rec.length > 14) this.rec.shift();
    if (u && u.e > t + w) this.hush(); const B = this.b[n], len = B.b.duration - B.at, s = c.createBufferSource(), g = c.createGain(); s.buffer = B.b; s.connect(g); g.connect(this.g); s.start(t + w, B.at); this.cur = { s, g, q, n, p: v.p, a: t + w, e: t + w + len }; if (v.cd) this.next[q] = t + w + v.cd[0] + Math.random() * (v.cd[1] - v.cd[0]);
    const V = SB.voice, dk = V && (V.dk || V.V && V.V.dk); if (dk && dk.gain) { const k = dk.gain; k.cancelScheduledValues(t); k.setTargetAtTime(v.d || 1, t + w, .05); k.setTargetAtTime(1, t + w + len - .05, .18); } if (this.log) this.log.push([+(t + w).toFixed(2), q, n, +len.toFixed(2)]); return true;
  }
  // 口の開き。話していなければ -1
  mouth() { const u = this.cur, c = A.ctx; if (!u || !c) return -1; const t = c.currentTime - u.a; if (t < 0 || c.currentTime > u.e) return -1; const e = this.b[u.n] && this.b[u.n].e; return e ? e[Math.min(e.length - 1, t * 60 | 0)] : -1; }
  hush() { const u = this.cur; this.cur = null; this.want = null; if (!u || !A.ctx) return; const t = A.ctx.currentTime; if (t >= u.e) return; u.g.gain.setTargetAtTime(0, t, .018); try { u.s.stop(t + .12); } catch (e) {} }
}
// 頭の静かな所をとばす場所(at)と、口の動き用の 1/60 秒ごとの大きさ(e)
const open = async (d, s) => { const b = await d.decodeAudioData(Uint8Array.from(atob(s), x => x.charCodeAt(0)).buffer), D = b.getChannelData(0); let i = 0; while (i < D.length && Math.abs(D[i]) < .012) i++; const at = Math.max(0, i / b.sampleRate - .012), h = b.sampleRate / 60, m = Math.max(1, Math.floor((D.length - at * b.sampleRate) / h)), e = new Float32Array(m); let mx = 0; for (let k = 0; k < m; k++) { let q = 0; const a = Math.floor(at * b.sampleRate + k * h); for (let j = 0; j < h; j += 4) q += (D[a + j | 0] || 0) ** 2; e[k] = Math.sqrt(q / (h / 4)); mx = Math.max(mx, e[k]); } for (let k = 0; k < m; k++) e[k] = Math.min(1, Math.pow(e[k] / (mx * .72 + 1e-6), .8)); return { b, at, e }; };
SB.BossVoice = BossVoice; SB.bossVoices = TB; SB.bvoice = null; SB.bossVol = v => { vol = v; const b = SB.bvoice; if (b && b.g && A.ctx) b.g.gain.setTargetAtTime(v * 2.0, A.ctx.currentTime, .05); };
}
