'use strict';
// Silver Bell 3 の四人。合図や立ち姿はそれぞれの pose.js と extra.js、技は guest-*.js から。
// 共通動作と連撃の決まりは fleet.js と同じ。画面に出す短い名前と正式名を分ける。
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

// 長い技名は連撃の印の下へ。画面の比率に合わせ、「体勢崩し」などの合図と操作案内に別の場所をあける。
// 並びや色は版2のまま。文字の長さか表示領域が変わったときだけ測り直す。
const dreamText = (ui, w, h) => {
  const $ = SB.$, combo = $('#combo'), name = $('#fin'), call = $('#call'), prompt = $('#prompt');
  const port = h > w, wide = !port && h <= 560, touch = document.body.classList.contains('tc');
  const size = [w, h, touch, name.className, name.textContent.length, call.textContent.length].join('/');
  if (size === ui.digitSize) return;
  ui.digitSize = size;
  const tips = $('#hint').getBoundingClientRect();
  const big = name.classList.contains('big'), room = w - (wide && touch ? 236 : 48);
  name.style.fontSize = Math.min(big ? 40 : wide ? 24 : 30, Math.floor(room / (1.3 * Math.max(1, name.textContent.length)))) + 'px';
  name.style.marginTop = '17px'; name.style.transformOrigin = 'right top';
  const y = Math.max(122, Math.min(.34 * h, tips.height ? tips.top - 197 : h));
  combo.style.top = !port && !wide ? y + 'px' : '';
  prompt.style.bottom = port && touch ? '40%' : '';
  // 横長のタッチ画面では左上の空き、縦長では体力と連撃の間、PCでは相手の体力の下。
  const left = wide && touch, room2 = left ? w * .49 : port ? w - 136 : w - 100;
  const fs = Math.min(port ? 30 : left ? 34 : 56, w * (port ? .08 : .046), (room2 - 16) / (1.26 * Math.max(1, call.textContent.length)));
  call.style.fontSize = Math.floor(fs) + 'px'; call.style.right = left ? '51%' : '';
  call.style.top = (port ? Math.max(163, h * .235) : wide ? Math.max(91, h * .245) : Math.max(95, Math.min(h * .27, y - fs * 1.5 - 12))) + 'px';
};

// 連続で当たった数字は、敵の近くで空いている所を使う。連撃の数や体力、操作ボタンと重ねない。
// 出した時のずれを保つと、先の数字が消えた瞬間にも後の数字が跳ばない。
SB.dreamDigits = (ui, w, h) => {
  dreamText(ui, w, h);
  if (!ui.nums.some(n => n.t <= .8)) return null;
  const busy = [], elems = ui.digitAvoid || (ui.digitAvoid = document.querySelectorAll('#bossbar,#herobar,#combo,#combo b,#fin,#call,#prompt,#hint,#pausebtn,#lockbtn,#cambtn,#zoombtn,#stick,#btns'));
  for (const e of elems) {
    if (e.hidden || ((e.id === 'call' || e.id === 'prompt') && (!e.classList.contains('on') || +getComputedStyle(e).opacity < .02))) continue;
    const b = e.getBoundingClientRect();
    if (!b.width || !b.height) continue;
    // 連撃の数字は行の高さより大きく弾むので、文字の上下も保護する。
    busy.push(e.parentElement.id === 'combo' && e.tagName === 'B'
      ? { left: b.left - 4, right: b.right + 4, top: b.top - 22, bottom: b.bottom + 22 } : b);
  }
  // 寸法は数字の出現時にまとめて読み、配置の途中でレイアウトを計算し直さない。
  for (const n of ui.nums) if (n.t === 0 || (n.t < .8 && !n.dw)) {
    n.dw = n.e.offsetWidth; n.dh = n.e.offsetHeight; n.ox = n.oy = 0;
  }
  return (n, x, y, s) => {
    if (!n.dw) return [x, y, s];
    if (w < 900) s *= .84;
    const a = Math.ceil(n.dw * s / 2) + 3, b = Math.ceil(n.dh * s / 2) + 3;
    const cx = x + n.dw / 2, cy = y + n.dh / 2;
    const free = (u, v) => !busy.some(q => u + a > q.left && u - a < q.right && v + b > q.top && v - b < q.bottom);
    let X = clamp(cx + n.ox, a, w - a), Y = clamp(cy + n.oy, b, h - b);
    if (!free(X, Y)) {
      // いちばん近い、表示中のものの上下左右の境界へよける。
      const xs = [X], ys = [Y];
      for (const q of busy) { xs.push(q.left - a, q.right + a); ys.push(q.top - b, q.bottom + b); }
      let d = Infinity;
      for (const u of xs) if (u >= a && u <= w - a) for (const v of ys) if (v >= b && v <= h - b) {
        const cost = (u - xs[0]) ** 2 + (v - ys[0]) ** 2;
        if (cost < d && free(u, v)) { X = u; Y = v; d = cost; }
      }
      n.ox = X - cx; n.oy = Y - cy;
    }
    busy.push({ left: X - a, right: X + a, top: Y - b, bottom: Y + b });
    return [Math.round(X - n.dw / 2), Math.round(Y - n.dh / 2), s];
  };
};

// 鐘の実際の下端は半径 2.83。とどめでは、傾いた鐘の中から振り子も張り出す。
SB.dreamSpace = h => {
  const b = h.g.boss;
  if ((h.g.foe !== 'bell' && h.g.foe !== 'robo') || !b.alive || !b.solid || h.state === 'scene') return;
  const p = h.pos, x = p.x - b.pos.x, y = p.z - b.pos.z, r = Math.hypot(x, y);
  // 重装機の足は前後よりも左右に長く張り出す。
  const min = b.po ? (h.big ? 4.25 : (r > .01 ? b.edge(p) : 2.95) + .75) : b.down && h.big ? 3.85 : 3.2;
  if (r >= min) return;
  const a = r > .01 ? Math.atan2(x, y) : h.face + Math.PI;
  p.x = b.pos.x + Math.sin(a) * min; p.z = b.pos.z + Math.cos(a) * min;
};

// 連撃のカメラは本来の方角を使い、足元から帽子まで入る範囲に収める。
// カメラを回す前の位置には戻さず、揺れ・画面比率・画角を反映した最後の段階で調整する。
const look = new V3(), head = new V3();
SB.dreamFrame = (g, c, l) => {
  const h = g.hero, z = h.z, p = c.position, a = h.pos;
  if (!z || g.state === 'title' || g.state === 'boot') return l;
  // 小鐘が真上から落ちた場合は、着弾の光で砕けて姿が見えるようにする。
  if (g.foe === 'bell') for (const q of g.boss.bells) {
    if (q.on && q.hit && q.p.distanceToSquared(a) < 2.25) q.m.visible = false;
  }
  // 巨人のすそや、体勢を崩して傾いた鐘が手前にかぶる時は、同じ側のまま横から見る。
  // 元のカメラの補間が終わってから、主人公の向きに沿った成分だけを補正する。
  if (h.big && h.big.show && h.giant) {
    const b = g.boss, x = a.x - b.pos.x, y = a.z - b.pos.z, r = Math.hypot(x, y) || .01;
    const gap = b.po ? 5.0 : b.down ? 4.15 : 3.55;
    const along = ((p.x - b.pos.x) * x + (p.z - b.pos.z) * y) / r;
    // 壁ぎわで相手の反対側から回りこむと、押し出した先に本人がいることがある。
    // 正面を横切る所だけ、横の距離に応じて本人の後方へゆるく弧を描いて逃がす。
    const side = ((p.x - a.x) * y - (p.z - a.z) * x) / r, back = 2.95;
    const edgeOfBoss = Math.min(gap, r + 1.3);
    const arc = Math.max(0, r + back - side * side / (2 * back) - edgeOfBoss);
    const push = Math.max(0, edgeOfBoss + arc * (1 - smooth(.7, back, r - gap)) - along) / r;
    p.x += push * x; p.z += push * y;
    const edge = Math.max(1, Math.hypot(p.x, p.z) / 26.5);
    p.x /= edge; p.z /= edge;
  }
  const dx = a.x - p.x, dz = a.z - p.z, d = Math.hypot(dx, dz);
  // 相手だけを見せる登場・第二幕・決着の演出は、元の構図を保つ。
  if (g.state === 'cut' && !h.mood && !h.big && d > 4.2) return l;
  z.head.getWorldPosition(head);
  const foot = a.y + (z.alt || 0), low = foot - .13, high = Math.max(foot + 1.24, head.y + .38);
  p.y = Math.max(p.y, foot + (h.key === 't' ? 1.47 : 1.32));
  const yaw = Math.atan2(dx, dz), lens = Math.max(.1, Math.tan(c.fov * D2R / 2)), aspect = c.aspect;
  const reach = Math.max(2.5, (high - low) * .57 / lens, .68 / (aspect * lens));
  // 大技の最後の寄りは全身が入る距離まで引く。壁の外へ出たり、巨人の中へ下がったりしない。
  if (d < reach) {
    const x = a.x - Math.sin(yaw) * reach, y = a.z - Math.cos(yaw) * reach, b = g.boss;
    if (Math.hypot(x, y) < 26.9 && (!b.alive || Math.hypot(x - b.pos.x, y - b.pos.z) > (h.giant ? (b.po ? 4.6 : 3.3) : .95))) {
      p.x = x; p.z = y;
    }
  }
  const dist = Math.max(.05, Math.hypot(a.x - p.x, a.z - p.z));
  const ox = l.x - p.x, oz = l.z - p.z, len = Math.max(.05, Math.hypot(ox, oz));
  const hw = Math.max(0, Math.atan(lens * aspect * .87) - Math.atan2(.61, dist));
  const turn = clamp(angDiff(yaw, Math.atan2(ox, oz)), -hw, hw), depth = dist * Math.cos(turn);
  const up = Math.atan2(high - p.y, depth), down = Math.atan2(low - p.y, depth);
  const width = .63 / (dist * aspect), height = Math.tan((up - down) * .5);
  const adj = Math.max(lens, width / .85, height / .84);
  c.fov = Math.min(88, 2 * Math.atan(adj) / D2R);
  const span = Math.atan(Math.tan(c.fov * D2R / 2) * .86), pitch = clamp(Math.atan2(l.y - p.y, len), up - span, down + span);
  return look.set(p.x + Math.sin(yaw + turn) * len, p.y + Math.tan(pitch) * len, p.z + Math.cos(yaw + turn) * len);
};

// 白い靴や裾を雪と区別できるよう、練習用の舞台と同じ雪の色を使う。交代時は色だけ替える。
SB.dreamFloor = (w, snow) => {
  if (!w.floorU.uSnow) {
    const m = w.floorM.material, build = m.onBeforeCompile;
    w.floorU.uSnow = { value: new THREE.Vector3() };
    m.onBeforeCompile = s => {
      build(s);
      s.fragmentShader = 'uniform vec3 uSnow;\n' + s.fragmentShader.replace('vec3(.66,.77,.77)', 'uSnow').replace('vec2 ruv=', 'outgoingLight-=reflectedLight.directSpecular*.8;vec2 ruv=');
    };
    m.needsUpdate = true;
  }
  w.floorU.uSnow.value.fromArray(snow);
};

Object.assign(W0, {
  t: { ...base,
    btn: 'ネスト', full: '群体の代弁者ネスト', hud: 'ネスト', ogi: '女王の夜', fullMsg: '群れの声が重なる', fail: 'もう少し、羽を休めて', win: '星の下に、静けさが戻る', load: 'ネストを呼んでいます', key: 't.',
    icon: 'M32 4L59 20V52L32 68 5 52V20ZM32 17L16 26V46L32 55 48 46V26ZM32 23L42 29V42L32 48 22 42V29Z',
    gk: [.973, 1.022], stand: 'fo', speed: 6.55, line: '#ffecc0', trail: ['#fff8df', '#ffb42e'], pet: ['#ffdb85', '#1fb8a6', '#ffecc0', '#ffb42e'], pal: ['#ffb42e', '#ffecc0', '#1fb8a6'], hv: ['n22', 'n25'], warm: ['n5', 'n10', 'n20', 'n25', 'n30', 'n40', 'f10', 'f20', 'f30'],
    say: say({ hello: ['name_2 name_1 name_3 name_4', 4], retry: ['tail_4 go_1', 4], phase: ['pre_2 pre_6', 6], full: ['pre_6', 4, [4, 5]], heal: ['tail_4 low_1', 4], brace: ['mur_3', 4, [8, 9]], low: ['low_1', 5, [15, 16]], lose: ['tail_3', 9], win: ['win_2 win_3 kime_4', 6], win_low: ['kime_4 win_3', 6], win_clean: ['kime_6 win_2', 6], counter: ['atk_5 atk_11', 2], parry: ['han_3 atk_13', 4, [3, 5]], chance: ['pre_3 atk_6', 4, [4, 5]] }),
    acts: c => { const { S, z, front } = c, E = S.ex; return common(c, { fc: { shout: 'shout', smile: 'soft', dodge: 'calm', shut: 'shut' },
      guard: { w: {}, k: 'pp0', ok: 'pp', g: () => E.comb(front(1.12, .76), { wall: 1, T: .48, r: .98 }) },
      dodge: () => E.dust(front(.5, -.10), { T: .38, n: 22, r: .26 }),
      heal: { w: {}, fc: [[0, 'shut'], [.49, 'soft']], k: [[0, 'sg', 13, .9], [.37, 'sgu', 15, .86], [.82, 'fo', 10, .9]], ev: [[.38, () => E.song(z.pos, { n: 2, r: 1.36, T: .86 })]] },
      charge: { w: { G: 'scp' }, k: [[0, 'sc', 15, .86]] },
      win: { w: {}, fc: [[0, 'soft'], [1.75, 'shut'], [2.7, 'soft']], k: [[0, 'op', 10, .92], [1.15, 'fo', 8, .9], [1.76, 'fob', 10, .94], [2.68, 'fo', 8, .94]], ev: [[.12, () => E.wings(.93, 2, { flap: 6, hz: 1.2 })], [.36, () => E.dust(front(1.05, .18), { T: 1.2, n: 30, r: .66 })]] },
    }); } },
  z: { ...base,
    btn: 'ミモザ', full: 'ミモザ', hud: 'ミモザ', ogi: '森の星の、おまつり', fullMsg: 'おまつり、始まるよ！', fail: 'ちょっとだけ、ひと休み', win: '地球って、すごーい！', load: 'ミモザを呼んでいます', key: 'z.',
    icon: 'M32 52C17 50 7 45 3 33L9 18 23 10 31 19 36 7 51 13 61 28C59 42 45 49 36 52L40 65 34 67ZM29 45L15 25 24 44ZM36 45L49 23 39 44Z',
    gk: [.983, .982], stand: 'hh', speed: 6.85, line: '#fff0b0', trail: ['#fff3b8', '#ff6a3a'], pet: ['#ffc62a', '#ff6a3a', '#fff0b0', '#7ed04a'], pal: ['#ffc62a', '#fff0b0', '#ff6a3a'], hv: ['n6', 'n10'], warm: ['n5', 'n10', 'n15', 'n20', 'n25', 'n30', 'n40', 'f5', 'f20', 'f30'],
    say: say({ hello: ['name_2 name_3 name_1 name_4', 4], retry: ['kime_8 tail_3', 4], phase: ['pre_1 tail_3', 6], full: ['pre_4', 4, [4, 5]], heal: ['mor_2 kime_2', 4], brace: ['atk_12', 4, [8, 9]], low: ['low_1', 5, [15, 16]], lose: ['low_2', 9], win: ['win_1 win_2 win_3', 6], win_low: ['kime_7 win_1', 6], win_clean: ['kime_3 win_2', 6], counter: ['atk_7 atk_10', 2], parry: ['kime_1 atk_8', 4, [3, 5]], chance: ['pre_6 atk_16', 4, [4, 5]] }),
    acts: c => { const { S, z, front } = c, E = S.ex; return common(c, { fc: { shout: 'shout', smile: 'joy', dodge: 'smile' },
      guard: { w: {}, k: 'ps0', ok: 'ps1', g: () => E.leafs(front(.95, .65), { m: 'pop', c: 'm', n: 15, T: .49, r: .48 }) },
      dodge: () => E.leafs(front(.28, -.1), { m: 'swirl', n: 10, T: .44, h: .45, r: .54 }),
      heal: { w: {}, fc: [[0, 'calm'], [.41, 'joy']], k: [[0, 'gsy', 16, .86], [.37, 'up', 19, .78], [.82, 'g', 12, .85]], ev: [[.38, () => E.grow(z.pos.clone(), { k: 'flower', r: .68, n: 7, T: 1.1 })]] },
      charge: { w: { G: 'ham' }, k: [[0, 'hk', 14, .86]] },
      win: { w: {}, fc: [[0, 'joy'], [1.12, 'smile'], [2.3, 'wink'], [3.2, 'smile']], k: [[0, 'yay', 15, .81], [.72, 'cl0', 18, .85], [.94, 'cl1', 22, .86], [1.13, 'cl0', 20, .88], [1.34, 'cl1', 22, .85], [1.8, 'gu', 14, .85], [2.24, 'pc', 16, .86], [3.4, 'hh', 11, .88]], ev: [[.15, () => E.leafs(z.pos.clone(), { m: 'fall', n: 30, h: 2.6, r: 1.3, T: 2.5 })], [1.33, () => E.bloom(front(.65, .4), { n: 5, r: .52, T: 1 })]] },
    }); } },
  q: { ...base,
    btn: 'ナナセ', full: 'ナナセ', hud: 'ナナセ', ogi: 'ななつ星の約束', fullMsg: '七つの星がそろった', fail: 'まだ、配達の途中', win: '願いのお届け、完了です', load: 'ナナセを呼んでいます', key: 'q.',
    icon: 'M32 5L41 25 62 28 46 43 50 65 32 54 14 65 18 43 2 28 23 25Z',
    gk: [.962, .972], stand: 'cap', speed: 6.9, line: '#fff2b8', trail: ['#fff2b8', '#7fd0ff'], pet: ['#7fd0ff', '#fff2b8', '#ff9ccc', '#ffd84a'], pal: ['#7fd0ff', '#fff2b8', '#ff9ccc'], hv: ['n6', 'n10'], warm: ['n5', 'n10', 'n15', 'n20', 'n25', 'n30', 'n40', 'f10', 'f20', 'f30'],
    say: say({ hello: ['name_2 name_3 name_1 name_4', 4], retry: ['tail_3 tail_5', 4], phase: ['pre_4 tail_5', 6], full: ['pre_4', 4, [4, 5]], heal: ['kime_6 tail_4', 4], brace: ['atk_12', 4, [8, 9]], low: ['low_1', 5, [15, 16]], lose: ['low_2', 9], win: ['win_1 win_2 win_3', 6], win_low: ['kime_3 win_2', 6], win_clean: ['kime_8 win_1', 6], counter: ['atk_8 atk_13', 2], parry: ['kime_3 atk_11', 4, [3, 5]], chance: ['pre_1 pre_6', 4, [4, 5]] }),
    acts: c => { const { S, z, front } = c, E = S.ex; return common(c, { fc: { shout: 'shout', smile: 'soft', dodge: 'calm', shut: 'shut' },
      guard: { w: { R: 'plw' }, k: 'lg', ok: 'lf', g: () => E.puff(front(1, .75)(), { s: .86 }) },
      dodge: () => E.dust(z.loc(0, .37, 0), 16, { r: .35, up: .4, v: 1.3 }),
      heal: { w: {}, fc: [[0, 'shut'], [.49, 'soft']], k: [[0, 'pry', 14, .86], [.38, 'prh', 15, .87], [.76, 'both', 12, .9]], ev: [[.28, () => E.wish(front(.99, .41), { T: .82, r: .33, n: 7 })]] },
      charge: { w: { R: 'wnd' }, k: [[0, 'whg', 15, .86]] },
      win: { w: {}, fc: [[0, 'soft'], [1.3, 'joy'], [2.1, 'calm'], [2.98, 'soft']], k: [[0, 'cap', 14, .9], [.88, 'wv0', 14, .83], [1.19, 'wv1', 13, .88], [1.51, 'wv0', 14, .9], [2, 'both', 11, .9], [2.47, 'bow', 10, .9], [3.15, 'both', 10, .93]], ev: [[.34, () => E.sring(z.loc(0, .28, 0), { r: .83, T: 1.7, n: 7 })]] },
    }); } },
  r: { ...base,
    btn: 'アカリ', full: 'アカリ', hud: 'アカリ', ogi: '夜明けの灯', fullMsg: '灯りが集まりました', fail: 'もう少しだけ、ひと休み', win: '夜明けまで、あと少し', load: 'アカリを呼んでいます', key: 'r.',
    icon: 'M32 4C38 4 42 9 42 15L55 25 50 56 36 62 32 69 28 62 14 56 9 25 22 15C22 9 26 4 32 4ZM32 10C29 10 28 12 28 15L36 15C36 12 35 10 32 10ZM32 26L27 37 18 40 27 44 32 54 37 44 46 40 37 37Z',
    gk: [.958, .960], stand: 'hd', speed: 6.5, line: '#ffe8c8', trail: ['#ffe8c8', '#ff8fbe'], pet: ['#ffb87a', '#ffe8c8', '#ff8fbe', '#fff5d4'], pal: ['#ffb87a', '#ffe8c8', '#ff8fbe'], hv: ['n17', 'n19'], warm: ['n5', 'n10', 'n15', 'n20', 'n25', 'n30', 'n40', 'f10', 'f20', 'f30'],
    say: say({ hello: ['name_1 name_2 name_3 name_4', 4], retry: ['tail_3 tail_5', 4], phase: ['pre_1 tail_4', 6], full: ['pre_4 pre_5', 4, [4, 5]], heal: ['tune_2 tail_3', 4], brace: ['lmp_3', 4, [8, 9]], low: ['low_1', 5, [15, 16]], lose: ['tail_2', 9], win: ['win_1 win_2 win_3', 6], win_low: ['kime_2 win_2', 6], win_clean: ['win_3 kime_4', 6], counter: ['atk_13 atk_15', 2], parry: ['kime_5 atk_11', 4, [3, 5]], chance: ['pre_4 atk_16', 4, [4, 5]] }),
    acts: c => { const { S, z, front } = c, E = S.ex; return common(c, { fc: { shout: 'shout', smile: 'soft', dodge: 'calm', shut: 'shut' },
      guard: { w: { G: 'lmp' }, k: 'sg0', ok: 'sg1', g: () => E.sprinkle(z.loc(0, .96, .75), 13, { star: 1, bow: 1 }) },
      dodge: () => E.sprinkle(z.loc(0, .40, 0), 10, { bow: 1 }),
      heal: { w: {}, fc: [[0, 'shut'], [.5, 'soft']], k: [[0, 'hdh', 15, .88], [.35, 'hd', 14, .86], [.54, 'op', 12, .9], [.82, 'hd', 11, .9]], ev: [[.1, () => E.glow(() => z.hand(-1).lerp(z.hand(1), .5).add(new V3(0, .06, 0)), { r: .16, T: .75 })]] },
      charge: { w: { G: 'lmp' }, k: [[0, 'st', 14, .88]] },
      win: { w: { R: 'lan' }, fc: [[0, 'shut'], [.7, 'soft'], [1.57, 'joy'], [2.8, 'soft']], k: [[0, 'lg', 10, .93], [.7, 'lh', 12, .89], [1.32, 'lum', 18, .86], [1.48, 'lu', 16, .86], [2.62, 'lum', 12, .9], [2.86, 'lh', 10, .92]], ev: [[1.55, () => E.sprinkle(E.lamp(), 16, { star: 1, bow: 1 })]] },
    }); } },
});
}
