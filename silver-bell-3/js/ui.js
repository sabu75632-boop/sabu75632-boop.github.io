'use strict';
// 画面表示・メニュー・入力
{
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
// とてもやさしい: keep=攻撃を受けても技・溜め・回復が止まらず、倒れこまない  regen=しばらく受けないと戻る体力(1秒ごと)
const DIFF = {
  very: { name: 'とてもやさしい', btn: 'とても<wbr>やさしい', hp: .85, dmg: .24, parry: .45, wind: 1.35, gap: 1.7, heal: 80, parryStg: 28, reso: 1.6, brk: 7.5, keep: 1, regen: 2.5, note: '攻撃を受けても技が止まりません' },
  easy: { name: 'やさしい', hp: .85, dmg: .36, parry: .34, wind: 1.2, gap: 1.4, heal: 55, parryStg: 22, reso: 1.3, brk: 6.5 },
  normal: { name: 'ふつう', hp: 1, dmg: .64, parry: .25, wind: 1, gap: 1, heal: 45, parryStg: 17, reso: 1, brk: 5 },
  hard: { name: 'きびしい', hp: 1.15, dmg: 1, parry: .18, wind: .86, gap: .65, heal: 40, parryStg: 15, reso: .9, brk: 4.2 },
};
// 相手。src: モデルのデータ(パソコン用 / スマホ用) make: 作る関数
const FOES = {
  bell: { btn: '黒鐘の巨人', pre: '大聖堂に棲む', t: '黒鐘の巨人', n: 'レグナート', key: '', who: '巨人', dbg: '#3a3f46' },
  robo: { btn: '緑鋼の重装機', pre: '吹雪を割って降り立つ', t: '緑鋼の重装機', n: 'ゾルダー', key: '2.', who: '重装機', dbg: '#3f4a3a', src: 'b', make: g => new SB.Boss2(g.scene, g) },
  sho: { btn: '緋眼の将軍', pre: '緋き剣を従える', t: '緋眼の将軍', n: 'ザイラス', key: '3.', who: '将軍', dbg: '#6a1a26', src: 'c', make: g => new SB.Boss3(g.scene, g) },
  toki: { btn: '時計の細剣', pre: '止まった針を連れて', t: '時計の細剣', n: '未来のアイリス', key: '4.', who: '未来のアイリス', dbg: '#8fdcf0', src: 'o', make: g => new SB.Boss4(g.scene, g) },
  mob: { btn: '帝国兵の連戦', pre: '五つの波で押し寄せる', t: '帝国兵の連戦', n: 'ゾルダー隊', key: '5.', who: '帝国兵', dbg: '#4a5240', src: 's', make: g => new SB.Mob(g.scene, g) },
};
const Store = { get(k, d) { try { const v = JSON.parse(localStorage.getItem(SB.store + k)); return v === null ? d : v; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(SB.store + k, JSON.stringify(v)); } catch (e) {} } };
const KEYS = [['移動', 'WASD / 矢印', '左スティック'], ['斬る(四十連)', '左クリック / J', 'X'], ['放つ(遠距離四十連)', 'F / 中クリック / I', 'LT'], ['溜め斬り', '右クリック / K を長押し', 'Y を長押し'], ['回避', 'Space', 'A'], ['弾き', 'Shift / L', 'B / RB'], ['回復(三回)', 'E', 'LB'], ['奥義 銀鈴', 'Q', 'RT'], ['カメラを切り替える', 'C(画面のボタンでも)', '右スティック押し込み'], ['敵のロックを入れる・外す', 'X(画面のボタンでも)', '左スティック押し込み'], ['ズーム', 'Z / ホイール / 二本指', '十字 上下'], ['見まわす', 'ロックを外してマウス、指で引く', '右スティック'], ['一時停止', 'Esc / P', 'START']];

// アナログスティックと同じように、Vを添えたときだけキーボードで低速移動できる。
const walkKey = SB.v3 || SB.walkKey;
if (walkKey) {
  KEYS.splice(1, 0, ['歩く', 'V を押しながら移動', '左スティックを浅く倒す']);
  $('#hint li').insertAdjacentHTML('afterend', '<li><kbd>V ＋ 移動</kbd>歩く</li>');
}
class UI {
  constructor(g) {
    this.g = g; const mk = (id) => { const b = $(id); return { hp: b.querySelector('.hp'), lag: b.querySelector('.lag') }; }; this.B = mk('#bossbar'); this.H = mk('#herobar'); this.sg = $('.stg'); this.el = {}; this.last = {};
    $('#diff').innerHTML = Object.entries(DIFF).map(([k, d]) => `<label>${d.btn || d.name}<input type="radio" name="diff" id="d-${k}" value="${k}"></label>`).join(''); const dk = Store.get('diff', 'normal'); ($('#d-' + dk) || $('#d-normal')).checked = true; $('#diff').onchange = () => { Store.set('diff', this.diffKey); this.best(); };
    $('#who').innerHTML = SB.cast.map(k => [k, SB.WHO[k]]).map(([k, d]) => `<label>${d.btn}<input type="radio" name="who" id="w-${k}" value="${k}"></label>`).join(''); $('#w-' + SB.who).checked = true; $('#who').onchange = () => { SB.audio.init(); /* 人を変えたときは鐘を鳴らさない(びっくりするため) */ g.setWho(this.whoKey).then(() => Store.set('who', g.who)); };
    $('#foe').innerHTML = Object.entries(FOES).map(([k, d]) => `<label>${d.btn}<input type="radio" name="foe" id="e-${k}" value="${k}"></label>`).join(''); ($('#e-' + Store.get('foe', 'bell')) || $('#e-bell')).checked = true; $('#foe').onchange = () => { Store.set('foe', this.foeKey); SB.audio.init(); SB.se.ui(0); g.setFoe(this.foeKey); };
    $('#nums').innerHTML = '<span></span>'.repeat(16); this.nums = $$('#nums span').map(e => ({ e, t: 9, p: new V3(), cr: 0 })); this.ni = 0;
    this.set = Object.assign({ bgm: 70, se: 80, vo: 80, q: 'auto', shake: !matchMedia('(prefers-reduced-motion:reduce)').matches }, Store.get('set', {})); for (const k of ['bgm', 'se', 'vo', 'q']) $('#v-' + k).value = this.set[k]; $('#v-shake').checked = this.set.shake;
    $('#set').addEventListener('input', () => { this.set = { bgm: +$('#v-bgm').value, se: +$('#v-se').value, vo: +$('#v-vo').value, q: $('#v-q').value, shake: $('#v-shake').checked }; Store.set('set', this.set); this.apply(); });
    for (const d of $$('dialog')) { d.querySelector('.go').onclick = () => { d.close(); SB.se.ui(0); }; d.addEventListener('click', e => { if (e.target === d) d.close(); }); }
    const on = (id, f) => $(id).addEventListener('click', () => { SB.audio.init(); SB.se.ui(1); f(); }); const how = () => $('#how').showModal(), st = () => $('#set').showModal();
    on('#howbtn', how); on('#setbtn', st); on('#p-how', how); on('#p-set', st); on('#start', () => g.begin()); on('#resume', () => g.pause(false)); on('#p-retry', () => { g.pause(false); g.begin(true); }); on('#p-title', () => { g.pause(false); g.toTitle(); }); on('#retry', () => g.begin(true)); on('#f-title', () => g.toTitle()); on('#again', () => g.begin(true)); on('#r-title', () => g.toTitle()); on('#pausebtn', () => g.pause(true)); on('#skip', () => g.skip()); $('#reso').addEventListener('click', () => g.hero.press('ult')); this.best(); this.input();
  }
  get diffKey() { return ($('#diff input:checked') || {}).value || 'normal'; }
  get foeKey() { return ($('#foe input:checked') || {}).value || 'bell'; }
  get whoKey() { return ($('#who input:checked') || {}).value || SB.cast[0]; }
  // 主人公ごとの言葉を画面の各所へ。もとの文は最初に一度だけ控え、アイリスのときはそのまま戻す
  who(k) {
    const W = SB.WHO[k], q = s => $(s), T = this.t0 || (this.t0 = { tips: q('.tips').innerHTML, hint: q('#hint').innerHTML, prompt: q('#prompt').innerHTML, icon: q('#reso svg').innerHTML }), i = k === 'i', sw = s => i ? s : s.replace('>斬る<', '>' + W.near + '<').replace('>放つ<', '>' + W.far + '<').replace('溜め斬り', W.heavy);
    q('#w-' + k).checked = true; q('.hb b').textContent = W.hud; q('.hb b').classList.toggle('jp', !i); q('#reso').setAttribute('aria-label', '奥義 ' + W.ogi); q('#fail h2').textContent = W.fail; q('#result h2').textContent = W.win; q('#hint').innerHTML = sw(T.hint); q('#prompt').innerHTML = i ? T.prompt : `<kbd>${W.near}</kbd>${W.prompt}`; q('#btns [data-a=atk]').textContent = W.near; q('#btns [data-a=shot]').textContent = W.far;
    q('#reso svg').innerHTML = i ? T.icon : `<defs><clipPath id="bc"><path d="${W.icon}"/></clipPath></defs><g clip-path="url(#bc)"><rect width="64" height="72" fill="#140d12" opacity=".75"/><rect id="resofill" x="0" y="0" width="64" height="72" fill="#fff"/></g><path d="${W.icon}" fill="none" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>`; q('#reso').style.setProperty('--rc', i ? '' : W.pal[0]);
    q('.tips').innerHTML = i ? T.tips : SB.tips(W); q('#keys').innerHTML = KEYS.map(r => '<tr>' + r.map((c, j) => `<td>${j ? c : i ? c : c.replace('斬る(四十連)', W.near + '(四十連)').replace('遠距離四十連', '遠距離三十連').replace('溜め斬り', W.heavy).replace('銀鈴', W.ogi)}</td>`).join('') + '</tr>').join(''); this.last = {}; this.best(); this.chain(0);
  }
  // 相手の名前を画面の各所へ
  foe(k) { const F = FOES[k]; $('#bossbar').classList.toggle('mob', k === 'mob'); $('#bname').textContent = F.t + ' ' + F.n; $('#foename').textContent = F.t + ' ' + F.n; $('#c1').textContent = F.t; $('#c0').textContent = F.pre; $('#c2').textContent = F.n; this.last = {}; this.best(); }
  apply() { SB.audio.vol = { bgm: this.set.bgm / 100, se: this.set.se / 100 }; SB.audio.setVol(); if (SB.voice) { SB.voice.vol = this.set.vo / 100; SB.voice.setVol(); } SB.bossVol(this.set.vo / 100); this.g.quality(this.set.q); }
  // 戦いの表示(体力・連撃の数・技の名前・ダメージの数字)を、読み込みの幕の上でほぼ見えない濃さで一度塗っておく。初めて遊ぶ端末では、表示の塗りの仕上げが3Dの仕上げの順番待ちに巻きこまれ、戦いの中で1〜5秒止まるため。コマが落ち着くまで待つ(長くて6秒)
  async prime() {
    const E = ['#hud', '#card', '#skip', '#combo', ...this.tc || SB.small ? ['#touch'] : []].map($), H = E.map(e => e.hidden), N = [...document.querySelectorAll('#nums span')], M = [['#combo', 'b'], ['#fin'], ['#call'], ['#nx']].map(a => $(a.join('>'))), W = M.map(e => [e.textContent, e.className]), pr = $('#prompt'), rs = $('#reso'), t0 = performance.now(); let l = t0, ok = 0;
    document.body.classList.add('prime'); E.forEach(e => e.hidden = false);
    for (let i = 0; ok < 8 && performance.now() - t0 < 6000 && !document.hidden; i++) {
      if (i < 6) { N.forEach((e, j) => { e.textContent = 1234567890; e.className = (i + j) % 2 ? 'cr' : ''; e.style.transform = `translate(${40 + j * 40}px,${90 + i * 40}px)`; }); M[0].textContent = '1234567890'.slice(i, i + 3); this.fin('全員撃破' + i, i % 2); this.call('大技' + i, i % 2, 1); M[3].textContent = '次の技' + i; pr.className = i % 2 ? 'on' : ''; rs.classList.toggle('full', i % 2 > 0); }
      await Promise.race([new Promise(requestAnimationFrame), new Promise(f => setTimeout(f, 7000))]); const t = performance.now(); ok = t - l > 90 ? 0 : ok + 1; l = t;
    }
    N.forEach(e => { e.textContent = e.className = e.style.transform = ''; }); M.forEach((e, i) => { [e.textContent, e.className] = W[i]; }); pr.className = ''; rs.classList.remove('full'); E.forEach((e, i) => e.hidden = H[i]); document.body.classList.remove('prime'); return this.primeT = Math.round(performance.now() - t0);
  }
  show(id, v = true) { $(id).hidden = !v; }
  screen(n) { for (const s of ['title', 'pause', 'fail', 'result']) this.show('#' + s, s === n); if (n) { const b = $('#' + n + ' .go'); b && b.focus({ preventScroll: true }); } else $('#view').focus({ preventScroll: true }); }
  best() { const b = Store.get('best.' + SB.WHO[this.whoKey].key + FOES[this.foeKey].key + this.diffKey, null); $('#best').textContent = b ? `最高評価 ${b.r}、最短 ${fmt(b.t)}` : DIFF[this.diffKey].note || ''; }
  record(r, t) { const k = 'best.' + SB.WHO[this.g.who].key + FOES[this.g.foe].key + this.g.diffKey, b = Store.get(k, null), o = 'SABC'; Store.set(k, { r: b && o.indexOf(b.r) < o.indexOf(r) ? b.r : r, t: b ? Math.min(b.t, t) : t }); this.best(); return !b || t < b.t; }
  bar(o, k, id) { k = clamp(k); if (this.last[id] === k) return; this.last[id] = k; o.hp.style.transform = o.lag.style.transform = `scaleX(${k})`; }
  boss() { const b = this.g.boss; if (b.bar) return b.bar(this); this.sg.style.visibility = ''; this.bar(this.B, b.hp / b.maxHp, 'b'); const s = b.down ? 1 : b.stg / 100; this.sg.firstChild.style.transform = `scaleX(${s})`; this.sg.classList.toggle('hot', b.down || s > .8); $('#phase').textContent = b.down ? '体勢崩し' : b.phase === 2 ? '第二幕' : '第一幕'; }
  hud() { const h = this.g.hero; this.bar(this.H, h.hp / h.maxHp, 'h'); const r = h.reso / 100; if (this.last.r !== r) { this.last.r = r; const f = $('#resofill'); f.setAttribute('y', 68 - 62 * r); $('#reso').classList.toggle('full', r >= 1); } if (this.last.heals !== h.heals) { this.last.heals = h.heals; $('#heals').innerHTML = [0, 1, 2].map(i => `<i${i < h.heals ? '' : ' class="off"'}></i>`).join(''); } }
  combo(n) { const c = $('#combo'); this.cn = n; c.hidden = n < 3 && !this.hn; c.classList.toggle('idle', n < 3); if (n >= 3) { c.firstChild.textContent = n; c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } }
  chain(n, N = 99, cf = 0) { const c = $('#chain'); if (!c) return; this.hn = n; const cb = $('#combo'); cb.hidden = !(this.cn >= 3) && !n; cb.classList.toggle('act', N < 99); if (N >= 99) $('#fin').className = ''; const F = this.g.who && this.g.who !== 'i' ? 30 : SB.FAR.length; const m = n % SB.CHAIN.length; $('#nx').textContent = m >= F ? `${SB.WHO[this.g.who || SB.cast[0]].near}${m + 1}・放つ${cf + 1}` : `次は${m + 1}手目`; if (!c.childNodes.length) for (let i = 0; i < SB.CHAIN.length; i++) { if (i % 20 === 0) c.append(document.createElement('div')); c.lastChild.append(document.createElement('u')); } c.querySelectorAll('u').forEach((u, i) => { u.className = (i < N ? i === N - 1 ? 'e ' : '' : 'x ') + ((this.g.who && this.g.who !== 'i' ? (i + 1) % 5 === 0 : SB.KNOT.includes(i + 1)) ? 'k ' : '') + (i < n ? 'on' : ''); }); }
  fin(t, big) { const c = $('#fin'); c.textContent = t; c.className = ''; void c.offsetWidth; c.className = big ? 'on big' : 'on'; }
  call(t, sil, d = 1.1) { const c = $('#call'); c.textContent = t; c.className = ''; c.style.setProperty('--d', d + 's'); void c.offsetWidth; c.className = 'on' + (sil ? ' sil' : ''); }
  nudge(k) { const e = $(k === 'reso' ? '#reso' : '#heals'); e.classList.remove('nudge'); void e.offsetWidth; e.classList.add('nudge'); SB.se.ui(0); }
  num(p, v, cr) { const n = this.nums[this.ni++ % 16]; n.t = 0; n.p.copy(p); n.p.y += .5; n.dx = rnd(-46, 46); n.e.textContent = v; n.e.className = cr || v > 60 ? 'cr' : ''; }
  update(dt, cam, w, h) {
    const v = _v, fit = SB.v3 && SB.dreamDigits(this, w, h);
    for (const n of this.nums) {
      if (n.t > .8) { if (n.on) { n.on = false; n.e.style.opacity = 0; } continue; }
      n.on = true; n.t += dt; v.copy(n.p).project(cam);
      if (v.z > 1) { n.e.style.opacity = 0; continue; }
      const k = n.t / .8, lift = -70 * Ease.out(k);
      let x = ((v.x * .5 + .5) * w + n.dx * Ease.out(k)) | 0, y = ((-v.y * .5 + .5) * h + lift) | 0, s = 1.5 - .5 * Ease.out(clamp(k * 4));
      if (fit) [x, y, s] = fit(n, x, y, s);
      n.e.style.transform = `translate(${x}px,${y}px) scale(${s.toFixed(2)})`; n.e.style.opacity = 1 - smooth(.6, 1, k);
    }
  }
  // ── 入力 ──
  input() {
    const g = this.g, I = g.input = { x: 0, y: 0, heavy: false }, K = new Set(), act = { KeyJ: 'atk', KeyF: 'shot', KeyI: 'shot', KeyK: 'heavy', Space: 'dodge', ShiftLeft: 'ring', ShiftRight: 'ring', KeyL: 'ring', KeyE: 'heal', KeyH: 'heal', KeyQ: 'ult', KeyU: 'ult' }, move = { KeyW: [0, 1], ArrowUp: [0, 1], KeyS: [0, -1], ArrowDown: [0, -1], KeyA: [-1, 0], ArrowLeft: [-1, 0], KeyD: [1, 0], ArrowRight: [1, 0] };
    let kh = false, mh = false, th = false, ph = false, sx = 0, sy = 0; const sync = () => { I.heavy = kh || mh || th || ph; }; const press = a => { if (g.canControl) g.hero.press(a); };
    addEventListener('keydown', e => { if (document.querySelector('dialog[open]')) return; const playing = g.state === 'battle' || g.state === 'ult' || g.state === 'cut'; if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && (playing || g.paused)) { g.pause(!g.paused); e.preventDefault(); return; } if (!playing || g.paused) return; if (move[e.code] || act[e.code]) e.preventDefault(); if (e.repeat) return; K.add(e.code); if (g.state === 'cut' && (e.code === 'Space' || e.code === 'Enter')) { g.skip(); return; } const a = act[e.code]; if (a) { if (a === 'heavy') { kh = true; sync(); } press(a); } });
    addEventListener('keyup', e => { K.delete(e.code); if (e.code === 'KeyK') { kh = false; sync(); } }); const clear = () => { K.clear(); kh = mh = th = ph = false; sx = sy = 0; sync(); }; addEventListener('blur', () => { clear(); if (g.state === 'battle') g.pause(true); }); document.addEventListener('visibilitychange', () => { if (document.hidden) { clear(); if (g.state === 'battle') g.pause(true); } });
    const cv = $('#view'); cv.addEventListener('pointerdown', e => { if (e.pointerType === 'touch') return; cv.focus({ preventScroll: true }); if (e.button === 0) press('atk'); if (e.button === 1) press('shot'); if (e.button === 2) { mh = true; sync(); press('heavy'); } }); addEventListener('pointerup', e => { if (e.button === 2) { mh = false; sync(); } }); addEventListener('contextmenu', e => e.preventDefault()); cv.addEventListener('mousedown', e => { if (e.button === 1) e.preventDefault(); }); cv.addEventListener('wheel', e => { e.preventDefault(); if (g.state === 'battle' && !g.paused) g.view.zoomBy(clamp(e.deltaY, -120, 120) * .0009); }, { passive: false });
    // タッチ
    const st = $('#stick'), kn = st.firstElementChild; let sid = null; const mv = e => { const r = st.getBoundingClientRect(); let x = (e.clientX - r.left) / r.width * 2 - 1, y = (e.clientY - r.top) / r.height * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } sx = x; sy = -y; kn.style.transform = `translate(${x * 40}px,${y * 40}px)`; }; st.addEventListener('pointerdown', e => { sid = e.pointerId; st.setPointerCapture(sid); mv(e); }); st.addEventListener('pointermove', e => { if (e.pointerId === sid) mv(e); }); const end = () => { sid = null; sx = sy = 0; kn.style.transform = ''; }; st.addEventListener('pointerup', end); st.addEventListener('pointercancel', end);
    for (const b of $$('#btns button')) { const a = b.dataset.a; b.addEventListener('pointerdown', e => { e.preventDefault(); b.classList.add('on'); if (a === 'heavy') { th = true; sync(); } press(a); }); const up = () => { b.classList.remove('on'); if (a === 'heavy') { th = false; sync(); } }; for (const n of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(n, up); }
    const touch = () => { if (this.tc) return; this.tc = true; document.body.classList.add('tc'); this.show('#touch', g.state === 'battle'); }; if (matchMedia('(pointer:coarse)').matches) touch(); addEventListener('touchstart', touch, { once: true, passive: true });
    let pb = []; this.poll = (dt = 0) => { let x = sx, y = sy; for (const k of K) if (move[k]) { x += move[k][0]; y += move[k][1]; }
      if (walkKey && K.has('KeyV')) {
        const ix = x - sx, iy = y - sy, len = Math.hypot(ix, iy);
        if (len > 0) { const a = 1.48 / (g.hero?.D?.speed || 6.6) / len; x = sx + ix * a; y = sy + iy * a; }
      }
      const p = pads().find(p => p && p.connected); if (p) { const ax = p.axes[0] || 0, ay = p.axes[1] || 0; if (Math.hypot(ax, ay) > .22) { x += ax; y -= ay; } g.view.pad(p.axes[2] || 0, p.axes[3] || 0, dt); const now = p.buttons.map(b => b.pressed), hit = i => now[i] && !pb[i]; const m = { 0: 'dodge', 1: 'ring', 2: 'atk', 3: 'heavy', 4: 'heal', 5: 'ring', 6: 'shot', 7: 'ult' }; for (const i in m) if (hit(i)) press(m[i]); ph = !!now[3]; sync(); if (!g.paused && /^(battle|ult|cut)$/.test(g.state)) { if (hit(11)) g.view.next(); if (hit(10)) g.view.flip(); if (now[12] || now[13]) g.view.zoomBy((now[13] ? 1 : -1) * dt * .9); } if (hit(9) && (g.state === 'battle' || g.paused)) g.pause(!g.paused); if (g.state === 'cut' && hit(0)) g.skip(); if ((g.state === 'title' || g.paused || g.state === 'result' || g.state === 'dead') && hit(0)) { const b = document.activeElement; if (b && b.click) b.click(); } pb = now; } const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } I.x = x; I.y = y; }; this.clearInput = clear;
  }
}
let padOk = !!navigator.getGamepads; const pads = () => { if (!padOk) return []; try { return [...navigator.getGamepads()]; } catch (e) { padOk = false; return []; } }; // 埋め込み先で許可されない場合がある
const _v = new V3(); const fmt = t => `${t / 60 | 0}分${String(Math.floor(t % 60)).padStart(2, '0')}秒`;
SB.UI = UI; SB.DIFF = DIFF; SB.FOES = FOES; SB.fmt = fmt; SB.$ = $;
}
