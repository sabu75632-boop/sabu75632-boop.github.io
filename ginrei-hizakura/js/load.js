'use strict';
// ゲームのデータを読み込み、順番どおりに組み立てる
(async () => {
  const $ = s => document.querySelector(s), msg = t => { $('#loadmsg').textContent = t; }, S = {"z":600568,"e":8095590,"a":2483672,"b":4296550,"c":5203169,"d":4320993}, O = [["z",0],["z",1],["z",2],["z",3],["e",0],["z",4],["z",5],["z",6],["z",7],["a",0],["a",1],["a",2],["z",8],["z",9],["z",10],["z",11],["z",12],["z",13],["z",14],["z",15],["b",0],["b",1],["z",16],["z",17],["z",18],["z",19],["z",20],["z",21],["z",22],["z",23],["z",24],["c",0],["z",25],["z",26],["d",0],["d",1],["c",1],["d",2],["z",27],["e",1],["d",3],["e",2],["z",28],["z",29],["z",30],["b",2],["b",3],["z",31],["z",32],["z",33],["z",34],["z",35],["z",36],["z",37],["z",38],["z",39],["z",40],["z",41],["z",42],["z",43],["z",44],["z",45],["z",46],["b",4],["z",47],["z",48],["z",49],["z",50],["z",51],["z",52],["z",53],["z",54]], V = '328c76ff', got = {}, all = Object.values(S).reduce((a, b) => a + b, 0);
  if (!window.DecompressionStream || !window.crypto || !crypto.subtle || !window.WebGL2RenderingContext) return msg('お使いのブラウザでは遊べません。新しい版でお試しください。');
  const show = () => { const n = Object.values(got).reduce((a, b) => a + b, 0); $('#loadbar').style.transform = 'scaleX(' + n / all + ')'; msg('読み込んでいます ' + (n / 1e6).toFixed(0) + ' / ' + (all / 1e6).toFixed(0) + ' MB'); };
  const get = async (n, k = 2) => { try { got[n] = 0; const r = await fetch('d/' + n + '.bin?v=' + V); if (!r.ok) throw new Error(n + ' ' + r.status); const R = r.body.getReader(), B = []; for (;;) { const { done, value } = await R.read(); if (done) break; B.push(value); got[n] += value.length; show(); } return new Uint8Array(await new Blob(B).arrayBuffer()); } catch (e) { if (!k) throw e; await new Promise(f => setTimeout(f, 800)); return get(n, k - 1); } };
  try {
    const K = crypto.subtle.digest('SHA-256', new TextEncoder().encode(["a2fa91c0dae5","f4949507bb3d","8245771dcd72","a82695c9afa4"].map(x => [...x].reverse().join('')).join(''))).then(b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt'])), P = {};
    await Promise.all(Object.keys(S).map(async n => { const b = await get(n), z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, await K, b.subarray(12)); P[n] = JSON.parse(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); }));
    msg('組み立てています'); await new Promise(f => setTimeout(f, 30));
    for (const [n, i] of O) { const s = document.createElement('script'); s.textContent = P[n][i]; P[n][i] = null; document.body.append(s); s.remove(); }
  } catch (e) { console.error(e); msg('読み込みに失敗しました。ページを開き直してください。'); }
})();
