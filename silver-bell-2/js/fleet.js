'use strict';
// Silver Bell 2 の主人公: 転移艦隊の四人。体・技・声は guest-h.js(風祭ひより) guest-m.js(神代澪) guest-e.js(エヴリン) guest-w.js(ウィノナ)。動かし方は guest.js の Guest をそのまま使う
// ここには、画面の言葉・しるし・場面ごとの声の割り当てと、このゲームだけの動き(受け・回避・被弾・回復・溜め・勝ち)を、その人の姿勢の中から選んで書く
// 見せ方の約束: カメラは 1.0 より下げない(minY)、宙返り・逆さ・大きく足を開いて止まる姿は使わない
{
const W0 = SB.WHO, hold = [[0, 99]]; for (const k in W0) delete W0[k];
// ── 四人に共通の、その場の姿 ── 回避は、動く向きへ体を倒して足をそろえてすべる(前・後ろ・左・右)。被弾は、ひざを軽く曲げてこらえる
const common = (c, o) => {
  const { ns, S, z, m, W, sp, front } = c, F = ns.MV.F, idle = ns.CF.idle, X = (x = 0, y = 0, q = 0) => new V3(x, y, q), fc = o.fc, zero = o.zero || {};
  const D = (n, q) => W(n, 'g', { ...zero, rc: .55, lc: .5, ...q });
  D('gDf', { p: [0, -.20, .05], y: [0, 0], x: [18, 12], R: [-.28, -.28, -.06], L: [.28, -.28, -.04], st: [.10, .16, -.20], h: [-12, 0, 0] });
  D('gDb', { p: [0, -.19, -.08], y: [0, 0], x: [8, 10], R: [-.30, -.18, .22], L: [.30, -.18, .22], st: [.11, .18, -.12], h: [-6, 0, 0] });
  D('gDl', { p: [.06, -.19, 0], y: [8, 4], x: [8, 6], z: [-7, -7], R: [-.24, -.14, .28], L: [.34, -.26, .04], st: [.13, .06, -.06], h: [0, 0, 6] });
  D('gDr', { p: [-.06, -.19, 0], y: [-8, -4], x: [8, 6], z: [7, 7], R: [-.34, -.26, .04], L: [.24, -.14, .28], st: [.13, -.06, .06], h: [0, 0, -6] });
  D('gHu', { p: [0, -.12, -.10], y: [12, 14], x: [-6, -10], z: [0, 4], R: [-.30, .02, .22], L: [.28, -.02, .20], st: [.11, .16, -.20], h: [10, 8, 5] });
  D('gKn', { p: [0, -.27, -.03], y: [-8, -5], x: [17, 16], R: [-.20, -.30, .22], L: [.20, -.30, .22], st: [.10, .13, -.13], h: [14, 0, 5] }); W('gKo', 'gKn', { p: [0, -.36, -.03], x: [24, 24], h: [26, 0, 7] });
  const G = {
    ring: m('gring', { dur: .62, next: .5, w: o.guard.w, fc: [[0, 'cool']], k: [[0, o.guard.k, 40, .82]], ev: [[.02, o.guard.f || (() => {})]] }),
    ringOk: m('gringok', { dur: .60, next: .34, w: o.guard.w, fc: [[0, fc.shout], [.3, fc.smile]], k: [[0, o.guard.k, 60, .8], [.05, o.guard.ok, 44, .74]], ev: [[.05, o.guard.g]] }),
    dodge: m('dodge', { dur: .70, next: .52, fix: hold, gl: [[0, .42]], w: idle, fc: [[0, fc.dodge || 'cool'], [.42, fc.smile]], k: [[0, 'gDb', 26, .86], [.36, 'g', 14, .86]], ev: [[0, () => { SB.se.dodge(); ns.zse.roll(.30); F.dust(z, S, S.fx, 1.3); o.dodge && o.dodge(); }], [.38, F.step]] }),
    hurt: m('hurt', { dur: .74, next: .44, fix: hold, w: idle, fc: [[0, 'hurt'], [.5, 'cool']], k: [[0, 'gHu', 24, .6], [.36, 'g', 10, .85]], gl: [[0, .34]], ev: [[0, sp]] }),
    down: m('gdown', { dur: 1.7, next: 1.4, fix: hold, w: idle, fc: [[0, 'hurt'], [1.1, 'cool']], k: [[0, 'gHu', 26, .6], [.24, 'gKn', 15, .82], [1.12, 'g', 9, .9]], gl: [[0, .46]], ev: [[0, sp], [.42, F.step]] }),
    dead: m('gdead', { dur: 999, next: 999, fix: hold, w: idle, fc: [[0, 'hurt'], [1.5, fc.shut || 'hurt']], k: [[0, 'gHu', 22, .7], [.45, 'gKn', 9, .9], [1.3, 'gKo', 5, .95]], gl: [[0, .5]], ev: [[0, sp]] }),
    heal: m('gheal', { dur: .95, next: .62, ...o.heal }),
    charge: m('gcharge', { dur: 999, next: 999, fc: [[0, 'cool']], ...o.charge }),
    win: m('gwin', { dur: 999, next: 999, fix: hold, ...o.win }),
  };
  return G;
};
// 動く向きに合った姿をえらぶ(s 左右 +左 / c 前後 +前)
const lean = (D, s, c) => { D.k = [[0, Math.abs(c) >= Math.abs(s) ? c > 0 ? 'gDf' : 'gDb' : s > 0 ? 'gDl' : 'gDr', 26, .86], [.36, 'g', 14, .86]]; };
const say = o => ({ idle: ['idle_1 idle_2 idle_3', 0, [20, 28]], start: ['go_1 go_2 go_3', 4], dodge: ['dodge_1 dodge_2 dodge_3 dodge_4', 4, [4, 7]], hurt: ['hurt_1 hurt_2 hurt_3 hurt_4', 5, [.35, .4], 1], down: ['hurt_1 hurt_2 hurt_4', 5, [9, 12], 1], ...o });
// gk: 強さの微調整 [近い技, 遠い技]。ひと回り全部の技で測って、アイリスと2%ほどの差に収める
const base = { near: '攻める', far: '放つ', heavy: '溜め技', prompt: 'とどめの技', minY: 1.0, ult: ['n40', 'f30'], fin: ['n20', 'n30'], dash: 4.3, lean };

Object.assign(W0, {
  h: { ...base,
    btn: 'ひより', full: '風祭ひより', hud: '風祭ひより', ogi: '僕が拾いに行く', fullMsg: '追い風、満ちる', fail: '船は、まだ沈んでいない', win: '聖夜に、いい風が吹く', load: '風祭ひよりを呼んでいます', key: 'h.',
    icon: 'M29 5V46H7C9 30 17 14 29 5zM34 13C46 21 54 33 56 46H34zM4 50H60C58 60 52 66 45 67H19C12 66 6 60 4 50z',
    gk: [1, 1.07], stand: 'hh', speed: 6.8, line: '#dcf8ff', trail: ['#f4fdff', '#38ccf4'], pet: ['#c8f4ff', '#38ccf4', '#f4fdff', '#ffb27a'], pal: ['#38ccf4', '#dcf8ff', '#ff8a2a'], hv: ['n22', 'n25'], warm: ['n5', 'n20', 'n25', 'n30', 'n35', 'f10', 'f20', 'f30'],
    say: say({ hello: ['name_2 name_3 name_4 name_1', 4], retry: ['tail_3 go_1', 4], phase: ['pre_1 atk_16', 6], full: ['kime_4', 4, [4, 5]], heal: ['tail_3 kime_4', 4], brace: ['dodge_4', 4, [8, 9]], low: ['low_1', 5, [15, 16]], lose: ['low_2', 9], win: ['win_1 win_2 win_3', 6], win_low: ['kime_3 win_1', 6], win_clean: ['win_2 kime_2', 6], counter: ['atk_10 atk_11 pre_2', 2], parry: ['kime_1 atk_10', 4, [3, 5]], chance: ['pre_5 pre_2', 4, [4, 5]] }),
    acts: c => { const { S, z, front } = c, E = S.ex; return common(c, { fc: { shout: 'shout', smile: 'joy', dodge: 'smile' },
      guard: { w: { R: 'rng' }, k: 'a_g0', ok: 'bp', g: () => { E.drops(front(1.1, .7), 14, { v: 3.4, up: .6, r: .2 }); } }, dodge: () => E.wake(.40, { w: 1.0, h: .28 }),
      heal: { w: {}, fc: [[0, 'calm'], [.38, 'joy']], k: [[0, 'b_v1', 14, .88], [.40, 'thu', 20, .82], [.82, 'g', 12, .9]], ev: [[.42, () => E.drops(front(1.4, .3), 9, { k: 3, r: .2, g: 0, v: .7, up: .4, s: [.03, .07], L: .8 })]] },
      charge: { w: { G: 'oar' }, k: [[0, 'b_a0', 18, .86]] },
      win: { w: {}, fc: [[0, 'joy'], [2.4, 'smile'], [3.3, 'wink'], [4.2, 'smile']], k: [[0, 'yay', 13, .82], ...[.75, 1.05, 1.35, 1.65, 1.95].map((t, i) => [t, i % 2 ? 'wv2' : 'wv', 14, .8]), [2.7, 'thu', 11, .86], [4.3, 'hh', 9, .9]], ev: [[.10, () => E.drops(front(1.7, .2), 14, { v: 3, up: 1.4, r: .2, L: .9 })], [.3, () => E.breeze(1.6)]] },
    }); } },
  m: { ...base,
    btn: '澪', full: '神代澪', hud: '神代澪', ogi: '全員、必ず帰ります', fullMsg: '灯火、満ちる', fail: '明かりは、まだ消えていない', win: '聖夜の海に、灯がともる', load: '神代澪を呼んでいます', key: 'm.',
    icon: 'M32 66L26 58 3 27C10 14 20 7 32 7S54 14 61 27L38 58zM32 50',
    gk: [.99, 1.06], stand: 'std', speed: 6.2, line: '#e4ebff', trail: ['#f8faff', '#86a6ff'], pet: ['#d8e2ff', '#86a6ff', '#fffaf0', '#ffd27a'], pal: ['#86a6ff', '#fff0cc', '#ffd27a'], hv: ['n6', 'n10'], warm: ['n10', 'n20', 'n30', 'n33', 'f10', 'f15', 'f20', 'f30'],
    say: say({ hello: ['name_3 name_4 name_1 name_2', 4], retry: ['go_2 go_1', 4], phase: ['kime_6 go_3', 6], full: ['pre_2', 4, [4, 5]], heal: ['tail_5', 4], brace: ['back_1', 4, [8, 9]], low: ['low_1', 5, [15, 16]], lose: ['low_2', 9], win: ['win_1 win_2', 6], win_low: ['win_1 kime_4', 6], win_clean: ['win_3 win_2', 6], counter: ['atk_5 atk_12', 2], parry: ['dodge_1 atk_11', 4, [3, 5]], chance: ['pre_6 atk_15', 4, [4, 5]] }),
    acts: c => { const { S, z, front } = c, E = S.ex; return common(c, { zero: { lp: 0, lq: 0 }, fc: { shout: 'cool', smile: 'calm', dodge: 'cool', shut: 'shut' },
      guard: { w: { R: 'kat' }, k: 'uk', ok: 'un', g: () => { E.pika(front(1.35, .45), .55, .28); E.chin(1); } }, dodge: () => { E.manto(.7); E.wa(z.pos, 1.2, { T: .8 }); },
      heal: { w: { L: 'lmp' }, fc: [[0, 'calm'], [.38, 'soft']], k: [[0, 'lm', 16, .9], [.38, 'lmu', 14, .88], [.82, 'lm', 10, .92]], ev: [[.42, () => E.pika(() => z.pmz(1), .6, .5)]] },
      charge: { w: {}, k: [[0, 'nu', 16, .9]] },
      win: { w: {}, fc: [[0, 'calm'], [.5, 'shut'], [1.7, 'soft']], k: [[0, 'std', 11, .92], [.45, 'rei', 9, .94], [1.65, 'std', 8, .94], [2.5, 'bou', 9, .92], [4.2, 'g', 7, .95]], ev: [[.2, () => E.wa(z.pos, 2.2, { T: 1.6 })]] },
    }); } },
  e: { ...base,
    btn: 'エヴリン', full: 'エヴリン・ストームウェル', hud: 'エヴリン・ストームウェル', ogi: 'グランドフィナーレ', fullMsg: '喝采、満ちる', fail: '幕は、まだ下りていない', win: '聖夜の公演、大成功', load: 'エヴリンを呼んでいます', key: 'e.',
    icon: 'M32 6L42 30 60 17 54 50H10L4 17 22 30zM10 54H54V65H10z',
    gk: [1.01, 1.01], stand: 'hip', speed: 6.4, line: '#fff6d0', trail: ['#fffdf0', '#ffd23c'], pet: ['#fff2b0', '#ffd23c', '#fffdf0', '#7ea2ff'], pal: ['#ffd23c', '#fff6d0', '#7ea2ff'], hv: ['n22', 'n25'], warm: ['n10', 'n20', 'n25', 'n30', 'f10', 'f15', 'f20', 'f30'],
    say: say({ hello: ['name_1 name_2 name_3 name_4', 4], retry: ['back_2', 4], phase: ['kime_3 pre_6', 6], full: ['pre_3', 4, [4, 5]], heal: ['tail_5 tail_1', 4], brace: ['back_1', 4, [8, 9]], low: ['low_1', 5, [15, 16]], lose: ['low_2', 9], win: ['win_1 win_2 win_3', 6], win_low: ['win_2 kime_6', 6], win_clean: ['win_2 win_1', 6], counter: ['atk_13 atk_15', 2], parry: ['dodge_1 atk_12', 4, [3, 5]], chance: ['pre_4 atk_16', 4, [4, 5]] }),
    acts: c => { const { S, z, front } = c, E = S.ex; return common(c, { fc: { shout: 'shout', smile: 'smirk', dodge: 'smirk' },
      guard: { w: { R: 'ctl' }, k: 'kg', ok: 'kh', g: () => E.crackle(front(1.35, .55), .30, { r: .3 }) }, dodge: () => E.sweep(.85),
      heal: { w: {}, fc: [[0, 'calm'], [.38, 'grin']], k: [[0, 'su0', 17, .86], [.40, 'su1', 28, .84], [.82, 'g', 12, .9]], ev: [[.42, () => { E.snapF(-1); E.confetti(z.loc(-.1, 1.9, .3), 26, { v: 1.6, r: .3 }); }]] },
      charge: { w: { G: 'bcn' }, k: [[0, 'cq', 16, .86]] },
      win: { w: {}, fc: [[0, 'smirk'], [1.5, 'grin'], [2.7, 'wink'], [3.6, 'grin']], k: [[0, 'co0', 13, .86], [.34, 'co1', 17, .80], [.95, 'bw', 9, .92], [2.05, 'cpk', 11, .88], [3.4, 'hi', 11, .86], [5.0, 'hip', 8, .92]], ev: [[.34, () => E.sweep(1)], [3.5, () => { E.snapF(1); E.confetti(z.pos, 90, { rain: 1, r: 2.0, h: 3.2, T: .8 }); }]] },
    }); } },
  w: { ...base,
    btn: 'ウィノナ', full: 'ウィノナ・スカイラー', hud: 'ウィノナ・スカイラー', ogi: 'みんな、帰ってきてね', fullMsg: '翼、満ちる', fail: '翼は、まだ折れていない', win: '聖夜の空を、みんなで帰る', load: 'ウィノナを呼んでいます', key: 'w.',
    icon: 'M61 7L3 34 20 43zM61 7L25 46 27 65 36 52zM61 7L38 51 52 60z',
    gk: [1.015, 1.05], stand: 'std', speed: 6.3, line: '#ffeede', trail: ['#fff8f0', '#ffa468'], pet: ['#ffe2cc', '#ffa468', '#fff8f0', '#8fe0ff'], pal: ['#ffa468', '#ffeede', '#8fe0ff'], hv: ['n12', 'n15'], warm: ['n15', 'n20', 'n30', 'f10', 'f15', 'f20', 'f25', 'f30'],
    say: say({ hello: ['name_2 name_3 name_4 name_1', 4], retry: ['go_1 hurt_3', 4], phase: ['go_2 pre_2', 6], full: ['pre_1', 4, [4, 5]], heal: ['tail_4', 4], brace: ['back_1', 4, [8, 9]], low: ['low_1', 5, [15, 16]], lose: ['low_2', 9], win: ['win_1 win_2 win_3', 6], win_low: ['win_2 kime_3', 6], win_clean: ['win_3 win_1', 6], counter: ['atk_5 atk_6', 2], parry: ['dodge_1 dodge_4', 4, [3, 5]], chance: ['pre_6 atk_14', 4, [4, 5]] }),
    acts: c => { const { S, z, front } = c, E = S.ex; return common(c, { fc: { shout: 'cool', smile: 'soft', dodge: 'cool' },
      guard: { w: { G: 'dck' }, k: 'dkv', ok: 'dkp', g: () => E.gust(front(1.2, .5), { T: .25, n: 9, len: 3, snow: 0, se: .5 }) }, dodge: () => E.air(.6, 1.3),
      heal: { w: {}, keep: 'so', fc: [[0, 'calm'], [.38, 'soft']], k: [[0, 'lnd', 15, .9], [.50, 'fng', 13, .9], [.84, 'g', 10, .92]], ev: [[.02, () => { const e = E.perch('palm', { s: -1, T: .55, sc: .5 }); S.after(.95, () => e && e.on && e.fly([[.5, z.loc(.35, 2.1, 1.3)], [1.0, z.loc(1.9, 3.0, .9)], [1.9, z.loc(6, 6, -5)]], { sc: .9, sr: 2.2, snd: .4 })); }]] },
      charge: { w: { G: 'dck' }, k: [[0, 'a_w0', 16, .88]] },
      win: { w: [[0, { R: 'wnd' }], [3.0, {}]], keep: 'so', fc: [[0, 'soft'], [3.1, 'calm']], k: [[0, 'wgh', 11, .9], ...[.7, 1.1, 1.5, 1.9, 2.3].map((t, i) => [t, i % 2 ? 'wv2' : 'wv1', 11, .86]), [3.0, 'sky', 7, .94]], ev: [[.6, () => E.sortie('ftr', { n: 3, T: 2.6, at: 1.3, gap: .16, sc: .8, from: z.loc(1.4, 4.2, -9), via: () => z.loc(.4, 3.0, -2.2), to: z.loc(-2.4, 5.2, 6.5), hit: 0, trail: .6, tL: 1.6 })]] },
    }); } },
});
}
