'use strict';
// ゲームのデータを、要るときに要る分だけ読む
(() => {
  const S = {"a":[2202662,"82cd622e"],"p":[2915325,"3485d4b5"],"c":[102706,"7e3adaaf"],"vi":[426438,"09b908bc"],"vl":[330890,"f144fe92"],"vk":[361441,"36e4e253"],"vh":[303732,"9668d91c"],"b":[1147043,"23dc8c57"]}, W = {}, $ = s => document.querySelector(s), stop = t => { document.body.dataset.s = 'bad'; $('#lmsg').textContent = t; };
  if (!window.THREE || !window.DecompressionStream || !window.crypto || !crypto.subtle || !window.WebGL2RenderingContext) return stop('ブラウザの版が古いため、遊べません。iPhone・iPad は iOS 16.4 以上の Safari、ほかは最新の Chrome か Edge でお試しください。');
  { const g = document.createElement('canvas').getContext('webgl2'); if (!g) return stop('3Dの描画(WebGL2)が止まっています。ブラウザの設定で「グラフィック アクセラレーション」を入にするか、別のブラウザでお試しください。'); const x = g.getExtension('WEBGL_lose_context'); if (x) x.loseContext(); }
  const K = crypto.subtle.digest('SHA-256', new TextEncoder().encode(["67a00f7f3cfe","fe5ae52ae017","ab462789cae2","dabd5bec3c62"].map(x => [...x].reverse().join('')).join(''))).then(b => crypto.subtle.importKey('raw', b, 'AES-GCM', false, ['decrypt']));
  const N = { a: 0, p: 0, c: 0 }, bar = () => { $('#lbar').style.width = 60 * (N.a + N.p + N.c) / (S.a[0] + S.p[0] + S.c[0]) + '%'; };
  const load = async (n, k = 2) => { try { const r = await fetch('d/' + n + '.bin?v=' + S[n][1]); if (!r.ok) throw new Error(n + ' ' + r.status); const R = r.body.getReader(), B = []; let m = 0; for (;;) { const { done, value } = await R.read(); if (done) break; B.push(value); m += value.length; if (n in N) { N[n] = m; bar(); } } const b = new Uint8Array(await new Blob(B).arrayBuffer()), z = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, await K, b.subarray(12)); return JSON.parse(await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text()); } catch (x) { if (!k) throw x; await new Promise(f => setTimeout(f, 800)); return load(n, k - 1); } };
  const run = t => { const s = document.createElement('script'); s.textContent = t; document.body.append(s); s.remove(); };
  const pk = n => W[n] || (W[n] = load(n).then(L => { L.forEach(run); }).catch(e => { delete W[n]; throw e; }));
  const code = load('c'), body = load('a'), pals = load('p'); for (const q of [code, body, pals]) q.catch(() => {});
  code.then(async C => { const A = await body; run(C[0]); SB.pk = pk; A.forEach(run); (await pals).forEach(run); C.slice(1).forEach(run); }).catch(e => { console.error(e); stop('読み込みに失敗しました。通信のよい所で、ページを開き直してください。'); });
})();
