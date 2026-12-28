'use strict';
// クリアするとたまる「鈴のかけら」と、それを使う強化。一人用(SB.UI)と4人バトル(SB.PUI)の両方で使う。ui.js のあと、ゲームを始める前に読む
//   もらえる数 = 難しさの分 × 評価 + はじめて倒した分。負けても、削った分だけ少しもらえる
//   残す所はブラウザの記憶(ゲームごとに別)。記憶できない所でも、開いている間は使える
{
const party = !!SB.PUI, U0 = party ? SB.PUI : SB.UI, $ = s => document.querySelector(s), KEY = (party ? 'sanka.' : SB.store || 'silverbell.') + 'grow';
// v: 一段で上がる割合(%) m: 段の数
const UP = [
  { k: 'atk', n: '攻撃', d: '与えるダメージ', v: 5, m: 10 },
  { k: 'hp', n: '体力', d: party ? '四人の体力の上限' : '体力の上限', v: 6, m: 10 },
  { k: 'og', n: '奥義', d: '奥義がたまる速さ', v: 6, m: 5 },
  { k: 'heal', n: '回復', d: '回復する量', v: 10, m: 5 },
  { k: 'par', n: party ? '防御' : '弾き', d: party ? '見事な防御が決まる時間' : '弾きが決まる時間', v: 10, m: 5 },
], cost = (u, l) => u.m > 5 ? 30 + 15 * l : 50 + 30 * l;
const BASE = { very: 40, easy: 60, normal: 100, hard: 160 }, RANK = { S: 1.5, A: 1.25, B: 1.1, C: 1 }, FIRST = 100, LOSE = .4;
const int = (v, a, b) => Math.min(b, Math.max(a, Math.floor(+v) || 0));
// p: 持っている数 l: 段 on: 強化を使うか w: はじめて倒した印
const S = { p: 0, l: {}, on: 1, w: {} };
{ let o = null; try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) {} o = o && typeof o === 'object' ? o : {}; S.p = int(o.p, 0, 999999); for (const u of UP) S.l[u.k] = int(o.l && o.l[u.k], 0, u.m); S.on = o.on === 0 ? 0 : 1; if (o.w && typeof o.w === 'object') for (const k in o.w) S.w[k] = 1; }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const K = k => S.on ? 1 + S.l[k] * UP.find(u => u.k === k).v / 100 : 1, next = u => S.l[u.k] < u.m ? cost(u, S.l[u.k]) : 0, can = u => next(u) > 0 && S.p >= next(u), spent = () => UP.reduce((a, u) => { for (let i = 0; i < S.l[u.k]; i++) a += cost(u, i); return a; }, 0);
const G = SB.grow = {
  UP, S, K, cost, spent, next,
  win(diff, rank, foe, auto) { const b = BASE[diff] || 100, r = Math.round(b * ((RANK[rank] || 1) - 1)), id = foe + '.' + diff, L = [['勝利', b]]; if (r) L.push(['評価' + rank, r]); let n = b + r; if (auto) { n = Math.round(n / 2); L.push(['おまかせは半分', n - b - r]); } else if (!S.w[id]) { S.w[id] = 1; n += FIRST; L.push(['はじめての勝利', FIRST]); } S.p = Math.min(999999, S.p + n); save(); return { n, L }; },
  lose(diff, left, auto) { const n = Math.round((BASE[diff] || 100) * LOSE * int((1 - left) * 100, 0, 100) / 100 * (auto ? .5 : 1)); if (n) { S.p = Math.min(999999, S.p + n); save(); } return { n, L: [] }; },
  buy(k) { const u = UP.find(q => q.k === k); if (!u || !can(u)) return false; S.p -= next(u); S.l[k]++; save(); return true; },
  clear() { S.p += spent(); for (const u of UP) S.l[u.k] = 0; save(); },
  // 戦いを始めるたびに、強化の分を体力などへ入れる
  fit(g) {
    g.diff = { ...g.diff, parry: g.diff.parry * K('par') };
    if (!party) { const h = g.hero; if (!h) return; g.diff.heal *= K('heal'); h.hp = h.maxHp = Math.round(100 * K('hp')); if (!h.grown) { h.grown = 1; const f = h.addReso; h.addReso = function (v) { return f.call(this, v > 0 ? v * K('og') : v); }; } return; }
    for (const m of g.mem || []) {
      if (!m.grown) { m.grown = { hpK: m.hpK, def: m.def }; let og = m.og; Object.defineProperty(m, 'og', { configurable: true, enumerable: true, get: () => og, set: v => { og = v > og && v < 100 ? Math.min(100, og + (v - og) * K('og')) : v; } }); const f = m.heal; m.heal = function (v) { return f.call(this, v * K('heal')); }; }
      m.hpK = Math.round(m.grown.hpK * K('hp') * 4) / 4; /* 画面では100倍して出すので、端数の出ない数に */ m.def = m.grown.def / K('hp'); // 中では体力をいつも100で数えているので、受ける分を減らして同じ意味にする
    }
  },
};
if (!party) { const B = SB.Boss.prototype, f = B.damage; B.damage = function (v, st, r) { return f.call(this, v * K('atk'), st, r); }; }

// ── 画面 ──
const css = `#growbtn b{font-weight:700;margin-left:.45em;color:#ffd6e2}#growbtn.can b::after{content:"";display:inline-block;width:.5em;height:.5em;margin-left:.4em;border-radius:50%;background:#ff5c8f;vertical-align:.12em}
#grow{width:min(42rem,calc(100vw - 24px))}#grow .gh{display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:.2em 1.5em;width:100%}#grow .gh h2{margin:0}#grow .gh p{font-weight:700;white-space:nowrap}#grow .gh p b{font-size:1.7em;line-height:1;margin-left:.35em;color:#ffd6e2}
#grow ul{list-style:none;margin:.6em 0 .8em;padding:0;width:100%}#grow li{display:grid;grid-template-columns:minmax(0,1fr) 6.4em 7.6em 7.4em;gap:.3em 1em;align-items:center;padding:.55em 0;border-top:1px solid #ffffff2e}
#grow .n b{display:block;font-size:1.08em}#grow .n span{display:block;font-size:.84em;opacity:.82;line-height:1.4}#grow .lv{display:flex;gap:.16em}#grow .lv i{flex:1;height:.62em;max-width:.8em;background:#ffffff30}#grow .lv i.on{background:#ff9dbb}
#grow .v{font-variant-numeric:tabular-nums;white-space:nowrap;text-align:right}#grow .v em{font-style:normal;font-weight:700;color:#ffd6e2}#grow .v em::before{content:"→";margin:0 .35em;opacity:.7;color:#fff;font-weight:400}#grow .v em:empty{display:none}
#grow .buy{min-height:44px;width:100%;padding:0 .4em;background:#f6dfe6;color:#2a0f18;font-weight:700;border-radius:2px;line-height:1.15;cursor:pointer}#grow .buy:hover{background:#fff}#grow .buy:focus-visible{outline:2px solid #fff;outline-offset:3px}#grow .buy b{margin-left:.4em}#grow .buy:disabled{background:#ffffff1f;color:#ffffffa6;cursor:default}
#grow li.gt{display:block;font-size:.88em;line-height:1.7;padding:.8em 0 0}#grow label.go-on{display:flex;align-items:center;gap:.7em;font-weight:700;margin:0;padding:0;min-height:0;cursor:pointer;flex:1 0 100%;justify-content:flex-start}#grow label.go-on input{width:24px;height:24px;margin:0;accent-color:#d8456f}#grow .row{display:flex;flex-wrap:wrap;align-items:center;gap:.8em 1.8em;width:100%}#grow .row .go{margin:0}#grow .ln:disabled{opacity:.4;border-color:#0000;cursor:default}
#grow .gt span{margin-right:.25em}.gwin{display:flex;flex-wrap:wrap;align-items:baseline;gap:0 .6em;margin:0;line-height:1.5;text-align:left}.gwin[hidden]{display:none}.gwin>b{font-size:1.5em;line-height:1.1;color:#ffd6e2}.gwin small{font-size:.84em;opacity:.85}.gwin small i{font-style:normal;margin-right:.8em;white-space:nowrap}#fail .gwin{justify-content:center}#result .gwin{margin-bottom:.7em}
@media(max-width:600px),(max-height:480px){#grow[open]{gap:.5em}#grow ul{margin:.2em 0 .3em}#grow li{grid-template-columns:minmax(0,1fr) auto 6.8em;gap:.35em .9em;padding:.5em 0}#grow .n{grid-column:1/3}#grow .n b,#grow .n span{display:inline}#grow .n span{margin-left:.7em}#grow .buy{grid-column:3;grid-row:1/3}#grow .v{font-size:.92em}#grow .lv{align-self:center}#grow li.gt{line-height:1.5;padding:.5em 0 .2em}#grow .row{gap:.5em 1.6em}}
@media(max-height:480px){.gwin>b{font-size:1.25em}#result .gwin{margin-bottom:.3em}}
@media(max-height:480px) and (min-width:600px){#grow{width:min(50rem,calc(100vw - 24px))}#grow ul{display:grid;grid-template-columns:1fr 1fr;gap:0 2em}#grow li.gt{font-size:.8em;line-height:1.45}#grow label.go-on{flex:0 1 auto;order:9;margin-left:auto}#grow .gh p b{font-size:1.3em}#grow .go{min-height:44px}#grow h2{font-size:1.3rem;line-height:1.2}#grow li{padding:.36em 0}}
${party ? '@media(max-height:480px) and (min-width:600px){#result{background:linear-gradient(270deg,#0a0910e8,#0a0910c4 62%,#0a091000)}#result #share span{font-size:.85rem;white-space:nowrap}#result #share em{font-size:.62rem;margin-left:.4em}#result .in{gap:.4rem}#result .rk{gap:.9rem}#result #rank{font-size:3.4rem}#result h2{font-size:1.35rem}#result dl{gap:0 1rem;font-size:.82rem}#result dd{font-size:1rem}#result #share{grid-template-columns:1fr 1fr;gap:.3rem 1.2rem}#result #share li{grid-template-columns:2rem 1fr 2.6rem;column-gap:.6rem}#result #share img{width:2rem;height:2rem}#result #share b{font-size:1rem}#result .go{font-size:1.05rem;padding:.5em 1.8em}}' : '@media(max-height:480px) and (min-width:600px){#result{flex-direction:row;align-items:center;gap:26px;padding:16px 28px}#result .rk{display:block}#result .rk b{font-size:92px}#result dl{grid-template-columns:auto auto auto auto;gap:3px 22px;margin:8px 0 10px;font-size:.92em}#result h2{font-size:1.35rem}}'}`;
const mk = (t, a, h) => { const e = document.createElement(t); Object.assign(e, a); if (h !== undefined) e.innerHTML = h; return e; };
const mount = ui => {
  document.head.append(mk('style', { textContent: css })); const press = f => () => { SB.audio.init(); f(); }, open = press(() => { SB.se.ui(1); show(); $('#grow').showModal(); });
  const D = mk('dialog', { id: 'grow' }, `<div class="gh"><h2>強化</h2><p><span>鈴のかけら</span><b></b></p></div><ul>${UP.map(u => `<li data-k="${u.k}"><div class="n"><b>${u.n}</b><span>${u.d}</span></div><div class="lv" role="img">${'<i></i>'.repeat(u.m)}</div><div class="v"><span></span><em></em></div><button class="buy" type="button"><span></span><b></b></button></li>`).join('')}<li class="gt"><span>ボスに勝つと、鈴のかけらがもらえます。難しいほど、評価が高いほど多くなり、負けても少しもらえます。</span>${party ? '<span>おまかせで観た戦いは半分です。</span>' : ''}<span>記録はこのブラウザに残ります。</span></li></ul><div class="row"><label class="go-on"><input type="checkbox" id="g-on"><span>強化を使って戦う</span></label><button class="go sm" type="button">閉じる</button><button class="ln" type="button" id="g-clear">ふり直す(全部戻る)</button></div>`);
  $('#set').after(D); D.addEventListener('click', e => { if (e.target === D) D.close(); }); D.querySelector('.go').onclick = () => { D.close(); SB.se.ui(0); };
  const b = mk('button', { id: 'growbtn', className: 'ln', type: 'button' }, '<span>強化</span><b></b>'); b.onclick = open; $('#howbtn').before(b);
  for (const [s, f] of [['#again', '#result'], ['#retry', '#fail']]) { const w = mk('div', { className: 'gwin' }), q = $(s), c = mk('button', { className: 'ln', type: 'button', textContent: '強化する' }); c.onclick = open; q.after(c); (f === '#result' ? q.parentElement : q).before(w); }
  for (const u of UP) D.querySelector(`[data-k=${u.k}] .buy`).onclick = press(() => { if (!G.buy(u.k)) return; try { SB.se.heal(); } catch (e) {} show(); const q = D.querySelector(`[data-k=${u.k}] .buy`); (q.disabled ? D.querySelector('.buy:not(:disabled)') || D.querySelector('.go') : q).focus({ preventScroll: true }); });
  $('#g-on').onchange = e => { S.on = e.target.checked ? 1 : 0; save(); show(); }; $('#g-clear').onclick = press(() => { SB.se.ui(0); G.clear(); show(); });
  const tx = (e, t) => { if (e.dataset.t !== t) { e.dataset.t = t; e.textContent = t; } }; // 英語版では画面の文字が置きかわるので、もとの文字で比べる
  const show = ui.growShow = () => {
    tx(D.querySelector('.gh b'), String(S.p)); $('#g-on').checked = !!S.on; $('#g-clear').disabled = !spent(); tx(b.querySelector('b'), String(S.p)); b.classList.toggle('can', UP.some(can));
    for (const u of UP) { const e = D.querySelector(`[data-k=${u.k}]`), l = S.l[u.k], q = e.querySelector('.buy'), c = next(u); e.querySelectorAll('.lv i').forEach((x, i) => x.classList.toggle('on', i < l)); e.querySelector('.lv').setAttribute('aria-label', `${l} / ${u.m}`); tx(e.querySelector('.v span'), `+${l * u.v}%`); tx(e.querySelector('.v em'), c ? `+${(l + 1) * u.v}%` : ''); tx(q.querySelector('span'), c ? '強化する' : '最大'); tx(q.querySelector('b'), c ? String(c) : ''); q.disabled = !can(u); }
  };
  show();
};
const said = (id, a) => { const w = $(id + ' .gwin'); w.hidden = !a.n; w.innerHTML = `<span>鈴のかけら</span><b>+${a.n}</b><small>${a.L.length > 1 ? a.L.map(([t, v]) => `<i><span>${t}</span> ${v > 0 ? '+' : ''}${v}</i> `).join('') : ''}<i><span>持っている数</span> ${S.p}</i></small>`; };
const U1 = class extends U0 {
  constructor(g) { super(g); mount(this); const rs = g.resetWorld; g.resetWorld = function (...a) { const r = rs.apply(this, a); G.fit(this); this.ui.gv = 0; this.ui.autoT = 0; return r; }; if (party) { const dl = g.deal; g.deal = function (m, v, st, r) { return dl.call(this, m, v * K('atk'), st, r); }; } }
  update(dt, ...a) { if (this.g.auto && this.g.state === 'battle') this.autoT = (this.autoT || 0) + dt; return super.update(dt, ...a); }
  screen(n) {
    if ((n === 'result' || n === 'fail') && !this.gv) { this.gv = 1; const g = this.g, b = g.boss, auto = party && (this.autoT || 0) > g.stats.t * .5; said('#' + n, n === 'result' ? G.win(g.diffKey, $('#rank').textContent, party ? window.GFOE || 'bell' : g.foe, auto) : G.lose(g.diffKey, b.leftK !== undefined ? b.leftK : b.maxHp ? b.hp / b.maxHp : 1, auto)); }
    if (n) this.growShow(); return super.screen(n);
  }
};
if (party) SB.PUI = U1; else SB.UI = U1;
}
