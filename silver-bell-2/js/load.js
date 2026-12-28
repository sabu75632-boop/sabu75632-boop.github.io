'use strict';
// 登場人物のデータを、要るときに要る分だけ読み込む
SB.pack = (() => {
  const V = {"b":"7c49576a","c":"29963171","h":"b01b6fa8","hv":"7f156b20","m":"deefec9d","mv":"cce885ee","e":"e36995b5","ev":"47cc8996","w":"93b5b0b0","wv":"02296d9b"}, W = {}; let K; const key = () => K = K || crypto.subtle.digest('SHA-256', new TextEncoder().encode(["3a69cc9c428b","aaf3fef94f4d","76782f0fef37","eda1fb3e2b8c"].map(x => [...x].reverse().join('')).join(''))).then(b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']));
  const get = async (u, n) => { try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return await r.arrayBuffer(); } catch (e) { if (n) { await new Promise(f => setTimeout(f, 700)); return get(u, n - 1); } throw e; } };
  const run = async n => {
    if (!window.DecompressionStream || !window.crypto || !crypto.subtle) throw Object.assign(new Error('unsupported'), { old: 1 });
    const [b, k] = await Promise.all([get('d/' + n + '.bin?v=' + V[n], 2), key()]), z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b, 0, 12) }, k, new Uint8Array(b, 12));
    new Function(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text())();
  };
  return n => W[n] || (W[n] = run(n).finally(() => { delete W[n]; })); // 読んでいる途中で同じ物を頼まれたら、いっしょに待つ
})();
{
  // 選べる人と、記録や設定をしまう名前(版ごとに別)
  SB.v2 = true; SB.cast = ["h","m","e","w"]; SB.store = 'silverbell2.';
  const ls = k => { try { return JSON.parse(localStorage.getItem(SB.store + k)); } catch (e) { return null; } }, n = navigator;
  SB.heroKind = 'lo'; SB.small = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent) || (n.deviceMemory || 8) <= 4 || !!(n.connection && n.connection.saveData) || (ls('set') || {}).q === 'low';
  let iris = null; SB.loadIris = () => iris || (iris = SB.pack('a').then(() => { if (!SB.heroData || !SB.heroBin || !SB.heroTex) throw new Error('主人公のデータが欠けています'); }).catch(e => { iris = null; throw e; }));
  // 誰で戦うか。前に選んだ人から始める。その人を読めないときは一人目で始める
  const w = (/[?&]who=(\w)\b/.exec(location.search) || [])[1], one = k => k === 'i' ? SB.loadIris() : SB.pack(k); SB.who = [w, ls('who'), SB.cast[0]].find(k => SB.cast.includes(k));
  SB.heroReady = one(SB.who).catch(e => { if (SB.who === SB.cast[0]) throw e; console.warn('選んだ人を読めないため、一人目で始めます', e); SB.who = SB.cast[0]; return one(SB.who); });
  SB.loadFoe = F => SB.pack(F.src);
  // 声は、ゲームの準備が終わったあとに裏で先読みする(読めなくても声なしで遊べる)
  addEventListener('load', () => SB.heroReady.then(() => SB.who === 'i' ? SB.irisVoice.load() : window.SBV && SBV[SB.who] ? 0 : SB.pack(SB.who + 'v')).catch(() => {}));
  SB.heroReady.catch(() => {}); // 失敗は起動処理が受け取り、画面に知らせる
}
