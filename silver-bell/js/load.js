'use strict';
// 登場人物のデータを読み込む
SB.pack = (() => {
  let K; const key = () => K = K || crypto.subtle.digest('SHA-256', new TextEncoder().encode(["3a69cc9c428b","aaf3fef94f4d","76782f0fef37","eda1fb3e2b8c"].map(x => [...x].reverse().join('')).join(''))).then(b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']));
  const get = async (u, n) => { try { const r = await fetch(u); if (!r.ok) throw new Error(u + ' ' + r.status); return await r.arrayBuffer(); } catch (e) { if (n) { await new Promise(f => setTimeout(f, 700)); return get(u, n - 1); } throw e; } };
  return async n => {
    if (!window.DecompressionStream || !window.crypto || !crypto.subtle) throw Object.assign(new Error('unsupported'), { old: 1 });
    const [b, k] = await Promise.all([get('d/' + n + '.bin', 2), key()]), z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: new Uint8Array(b, 0, 12) }, k, new Uint8Array(b, 12));
    new Function(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text())();
  };
})();
SB.heroReady = (async () => { await SB.pack('a'); if (!SB.heroData || !SB.heroBin || !SB.heroTex) throw new Error('主人公のデータが欠けています'); return SB.heroKind = 'lo'; })();
SB.loadFoe = F => SB.pack(F.src);
// 声は、ゲームの準備が終わったあとに裏で先読みする(読めなくても声なしで遊べる)
addEventListener('load', () => SB.heroReady.then(() => SB.voice.load()).catch(() => {}));
SB.heroReady.catch(() => {}); // 失敗は起動処理が受け取り、画面に知らせる
