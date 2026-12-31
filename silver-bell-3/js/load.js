'use strict';
// 登場人物のデータを、要るときに要る分だけ読み込む
SB.pack = (() => {
  const V = {"b":"093f264d","c":"f961b7a5","o":"2d132f92","s":"71167e19","cv":"f3e0d80f","ov":"14a72014","sv":"cbf294b7","t":"6fd2ed95","tv":"c73cf8cf","z":"a566bf2a","zv":"02a29bba","q":"a9f2d65a","qv":"7879ff52","r":"72e7c187","rv":"b62ab1b3"}, W = {}; let K; const key = () => K = K || crypto.subtle.digest('SHA-256', new TextEncoder().encode(["9b2b6dfada18","ceaf353b818d","d0bc5959edec","b6b8a4227c18"].map(x => [...x].reverse().join('')).join(''))).then(b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']));
  // 届いた分を SB.dl(名前, 割合) へ知らせながら読む(読み込みのバー用)
  const Z = {"b":447856,"c":1876130,"o":5416040,"s":586607,"cv":855175,"ov":1100529,"sv":863020,"t":5095875,"tv":1596364,"z":5469380,"zv":1792445,"q":3155298,"qv":1766387,"r":3795978,"rv":2107240}, body = async (r, m) => { if (!r.body || !SB.dl) return r.arrayBuffer(); const R = r.body.getReader(), L = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; L.push(value); n += value.length; if (SB.dl) SB.dl(m, Math.min(.99, n / Z[m])); } if (SB.dl) SB.dl(m, 1); return new Blob(L).arrayBuffer(); };
  const get = async (m, n) => { const u = 'd/' + m + '.bin?v=' + V[m]; try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return await body(r, m); } catch (e) { if (n) { await new Promise(f => setTimeout(f, 700)); return get(m, n - 1); } throw e; } };
  const run = async n => {
    if (!window.DecompressionStream || !window.crypto || !crypto.subtle) throw Object.assign(new Error('unsupported'), { old: 1 });
    const [b, k] = await Promise.all([get(n, 2), key()]), z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b, 0, 12) }, k, new Uint8Array(b, 12));
    new Function(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text())();
  };
  return n => W[n] || (W[n] = run(n).finally(() => { delete W[n]; })); // 読んでいる途中で同じ物を頼まれたら、いっしょに待つ
})();
{
  // 選べる人と、記録や設定をしまう名前(版ごとに別)
  SB.v2 = true; SB.v3 = true; SB.cast = ["t","z","q","r"]; SB.store = 'silverbell3.';
  const ls = k => { try { return JSON.parse(localStorage.getItem(SB.store + k)); } catch (e) { return null; } }, n = navigator;
  SB.heroKind = 'lo'; SB.small = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent) || (n.deviceMemory || 8) <= 4 || !!(n.connection && n.connection.saveData) || (ls('set') || {}).q === 'low';
  let iris = null; SB.loadIris = () => iris || (iris = SB.pack('a').then(() => { if (!SB.heroData || !SB.heroBin || !SB.heroTex) throw new Error('主人公のデータが欠けています'); }).catch(e => { iris = null; throw e; }));
  // 誰で戦うか。前に選んだ人から始める。その人を読めないときは一人目で始める
  const w = (/[?&]who=(\w)\b/.exec(location.search) || [])[1], one = k => k === 'i' ? SB.loadIris() : SB.pack(k); SB.who = [w, ls('who'), SB.cast[0]].find(k => SB.cast.includes(k));
  SB.heroReady = one(SB.who).catch(e => { if (SB.who === SB.cast[0]) throw e; console.warn('選んだ人を読めないため、一人目で始めます', e); SB.who = SB.cast[0]; return one(SB.who); });
  SB.loadFoe = F => SB.pack(F.src);
  SB.loadBossVoice = k => SB.pack({ sho: 'cv', toki: 'ov', mob: 'sv' }[k]);
  // 声は、ゲームの準備が終わったあとに裏で先読みする(読めなくても声なしで遊べる)
  addEventListener('load', () => SB.heroReady.then(() => SB.who === 'i' ? SB.irisVoice.load() : window.SBV && SBV[SB.who] ? 0 : SB.pack(SB.who + 'v')).catch(() => {}));
  SB.heroReady.catch(() => {}); // 失敗は起動処理が受け取り、画面に知らせる
}
