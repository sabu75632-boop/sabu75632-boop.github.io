'use strict';
// 登場人物のデータを、要るときに要る分だけ読み込む
SB.pack = (() => {
  const V = {"b":"7c49576a","c":"29963171","o":"9764de7b","s":"5cd55d1e","cv":"a095e93f","ov":"fb282beb","sv":"63cc63c9","h":"5c3c6b80","hv":"7f156b20","m":"0dde4f5d","mv":"cce885ee","e":"a3eb28ad","ev":"47cc8996","w":"c1227cf2","wv":"02296d9b"}, W = {}; let K; const key = () => K = K || crypto.subtle.digest('SHA-256', new TextEncoder().encode(["3a69cc9c428b","aaf3fef94f4d","76782f0fef37","eda1fb3e2b8c"].map(x => [...x].reverse().join('')).join(''))).then(b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']));
  // 届いた分を SB.dl(名前, 割合) へ知らせながら読む(読み込みのバー用)
  const Z = {"b":447856,"c":1876130,"o":5415475,"s":586607,"cv":855175,"ov":1100529,"sv":863020,"h":3210155,"hv":1676206,"m":3100138,"mv":1799548,"e":3404457,"ev":1979156,"w":3130875,"wv":1739733}, body = async (r, m) => { if (!r.body || !SB.dl) return r.arrayBuffer(); const R = r.body.getReader(), L = []; let n = 0; for (;;) { const { done, value } = await R.read(); if (done) break; L.push(value); n += value.length; if (SB.dl) SB.dl(m, Math.min(.99, n / Z[m])); } if (SB.dl) SB.dl(m, 1); return new Blob(L).arrayBuffer(); };
  const get = async (m, n) => { const u = 'd/' + m + '.bin?v=' + V[m]; try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return await body(r, m); } catch (e) { if (n) { await new Promise(f => setTimeout(f, 700)); return get(m, n - 1); } throw e; } };
  let motionKey;
  const getKey = n => ["h","m","e","w"].includes(n)
    ? motionKey ||= crypto.subtle.digest('SHA-256', new TextEncoder().encode(["5044d3a4cf21","b2ceba047000","1993766f2a24","c0d928f4c96d"].map(x => [...x].reverse().join('')).join(''))).then(b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']))
    : key();
  const run = async n => {
    if (!window.DecompressionStream || !window.crypto || !crypto.subtle) throw Object.assign(new Error('unsupported'), { old: 1 });
    const [b, k] = await Promise.all([get(n, 2), getKey(n)]), z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b, 0, 12) }, k, new Uint8Array(b, 12));
    new Function(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text())();
  };
  return n => W[n] || (W[n] = run(n).finally(() => { delete W[n]; })); // 読んでいる途中で同じ物を頼まれたら、いっしょに待つ
})();
{
  // 選べる人と、記録や設定をしまう名前(版ごとに別)
  SB.walkKey = true;
  SB.v2 = true; SB.cast = ["h","m","e","w"]; SB.store = 'silverbell2.';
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
