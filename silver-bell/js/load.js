'use strict';
// 登場人物のデータを、要るときに要る分だけ読み込む
SB.pack = (() => {
  const V = {"a":"157be104","b":"7c49576a","c":"29963171","v":"7ade6dfb","k":"1e9b3b5e","kv":"fadf7ecf","l":"e5ee4192","lv":"9e344ba4","n":"a222aba2","nv":"84563d5f"}, W = {}; let K; const key = () => K = K || crypto.subtle.digest('SHA-256', new TextEncoder().encode(["3a69cc9c428b","aaf3fef94f4d","76782f0fef37","eda1fb3e2b8c"].map(x => [...x].reverse().join('')).join(''))).then(b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']));
  const get = async (u, n) => { try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return await r.arrayBuffer(); } catch (e) { if (n) { await new Promise(f => setTimeout(f, 700)); return get(u, n - 1); } throw e; } };
  const run = async n => {
    if (!window.DecompressionStream || !window.crypto || !crypto.subtle) throw Object.assign(new Error('unsupported'), { old: 1 });
    const [b, k] = await Promise.all([get('d/' + n + '.bin?v=' + V[n], 2), key()]), z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b, 0, 12) }, k, new Uint8Array(b, 12));
    new Function(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text())();
  };
  return n => W[n] || (W[n] = run(n).finally(() => { delete W[n]; })); // 読んでいる途中で同じ物を頼まれたら、いっしょに待つ
})();
{
  const ls = k => { try { return JSON.parse(localStorage.getItem('silverbell.' + k)); } catch (e) { return null; } }, n = navigator;
  SB.heroKind = 'lo'; SB.small = matchMedia('(pointer:coarse)').matches || /Android|iPhone|iPad|iPod|Mobile/i.test(n.userAgent) || (n.deviceMemory || 8) <= 4 || !!(n.connection && n.connection.saveData) || (ls('set') || {}).q === 'low';
  let iris = null; SB.loadIris = () => iris || (iris = SB.pack('a').then(() => { if (!SB.heroData || !SB.heroBin || !SB.heroTex) throw new Error('主人公のデータが欠けています'); }).catch(e => { iris = null; throw e; }));
  // 誰で戦うか。前に選んだ人から始める。その人を読めないときはアイリスで始める
  const w = /[?&]who=([ikln])\b/.exec(location.search); SB.who = w ? w[1] : ['k', 'l', 'n'].includes(ls('who')) ? ls('who') : 'i';
  SB.heroReady = SB.who === 'i' ? SB.loadIris() : SB.pack(SB.who).catch(e => { console.warn('選んだ人を読めないため、アイリスで始めます', e); SB.who = 'i'; return SB.loadIris(); });
  SB.loadFoe = F => SB.pack(F.src);
  // 声は、ゲームの準備が終わったあとに裏で先読みする(読めなくても声なしで遊べる)
  addEventListener('load', () => SB.heroReady.then(() => SB.who === 'i' ? SB.irisVoice.load() : window.SBV && SBV[SB.who] ? 0 : SB.pack(SB.who + 'v')).catch(() => {}));
  SB.heroReady.catch(() => {}); // 失敗は起動処理が受け取り、画面に知らせる
}
