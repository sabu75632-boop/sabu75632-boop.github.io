'use strict';
// 凍った大聖堂前の円形広場
{
const C = h => new THREE.Color(h);
const PAL = { zen: [C('#07191a'), C('#120406')], hor: [C('#4f8580'), C('#86202a')], fog: [C('#3c6763'), C('#3d1420')], moon: [C('#d9f3ec'), C('#ffb6a2')], hemiS: [C('#8fc4bd'), C('#8d7ba0')], hemiG: [C('#4e6a66'), C('#36263a')] };
const MOON = new V3(-.62, .5, -.6).normalize();

// 上を向いた面に雪を積もらせる
function snowy(m, amt = .5, scale = 1.4) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN;varying vec3 vWP;')
      .replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n{vec3 on=objectNormal;\n#ifdef USE_INSTANCING\non=mat3(instanceMatrix)*on;\n#endif\nvWN=normalize(mat3(modelMatrix)*on);}')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec4 wp=vec4(position,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvWP=(modelMatrix*wp).xyz;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWN;varying vec3 vWP;' + NOISE)
      .replace('#include <color_fragment>', `#include <color_fragment>\n float sn=smoothstep(${amt.toFixed(2)},${(amt + .22).toFixed(2)},normalize(vWN).y+(fbm(vWP.xz*${scale.toFixed(2)}+vWP.y*.6)-.5)*.7);diffuseColor.rgb*=.78+.44*fbm(vWP.xz*.9+vWP.y*1.1);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.68,.78,.78),sn);`);
  };
  return m;
}

// 針葉のむらと雪の途切れ
function needle(m) {
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec4 wp=vec4(position,1.);\n#ifdef USE_INSTANCING\nwp=instanceMatrix*wp;\n#endif\nvWP=(modelMatrix*wp).xyz;}');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;' + NOISE).replace('#include <color_fragment>', `#include <color_fragment>\n float n1=fbm(vec2(vWP.x*3.1+vWP.z*2.3,vWP.y*1.5+vWP.z)),n2=fbm(vec2(vWP.x*9.-vWP.z*7.,vWP.y*5.));float lum=dot(diffuseColor.rgb,vec3(.33));float sn=smoothstep(.16,.42,lum+(n1-.5)*.55+(n2-.5)*.35);diffuseColor.rgb=mix(vec3(.020,.070,.058)*(.5+1.3*n2),vec3(.55,.68,.67)*(.75+.4*n2),sn);`);
  };
  return m;
}

function crackCanvas(g, S, rays, seed) {
  const r = seeded(seed); g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  const walk = (x, y, a, len, w, dep) => {
    let px = x, py = y;
    for (let i = 0; i < len; i++) {
      a += (r() - .5) * .9; const st = S * .012 * (1 + r()); const nx = px + Math.cos(a) * st, ny = py + Math.sin(a) * st, k = 1 - i / len;
      g.strokeStyle = `rgba(255,255,255,${.35 + .65 * k})`; g.lineWidth = Math.max(.7, w * k); g.beginPath(); g.moveTo(px, py); g.lineTo(nx, ny); g.stroke();
      if (dep && r() < .16) walk(nx, ny, a + (r() < .5 ? -1 : 1) * (.5 + r() * .7), len * .45 * k | 0, w * .6 * k, dep - 1);
      px = nx; py = ny;
    }
  };
  for (let i = 0; i < rays; i++) walk(S / 2, S / 2, i / rays * TAU + r() * .4, 34, S * .007, 2);
}
SB.crackTex = canvasTex(1024, 1024, (g, S) => crackCanvas(g, S, 11, 7), { srgb: false });

class World {
  constructor(scene, renderer) {
    this.scene = scene; this.r = renderer; this.rage = 0; this.lit = 0; this.t = 0;
    this.fogC = PAL.fog[0].clone(); scene.fog = new THREE.FogExp2(this.fogC, .0135);
    this.sky(); this.lights(); this.stoneTex();
    this.floor(); this.terrain(); this.cathedral(); this.arches(); this.trees(); this.bigTree(); this.candles(); this.snow();
    this.refl = new THREE.WebGLRenderTarget(512, 512, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
    this.floorU.uRefl.value = this.refl.texture; this.vcam = new THREE.PerspectiveCamera(); this.reflOn = true;
    this.env();
  }
  sky() {
    this.skyU = { t: { value: 0 }, rage: { value: 0 }, dawn: { value: 0 }, moon: { value: MOON }, z0: { value: PAL.zen[0] }, z1: { value: PAL.zen[1] }, h0: { value: PAL.hor[0] }, h1: { value: PAL.hor[1] } };
    const m = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU,
      vertexShader: `varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}`,
      fragmentShader: `varying vec3 d;uniform float t,rage,dawn;uniform vec3 moon,z0,z1,h0,h1;${NOISE}
      void main(){vec3 n=normalize(d);float y=max(n.y,0.);
        vec3 z=mix(z0,z1,rage),h=mix(h0,h1,rage);
        vec3 c=mix(h,z,pow(smoothstep(-.02,.62,n.y),.55));
        // 地平の明るみ
        c+=h*.35*exp(-y*9.);
        vec2 q=n.xz/(n.y+.35);
        // 雲
        float cl=fbm(q*1.7+vec2(t*.006,0.));float cl2=fbm(q*3.4-vec2(t*.01,t*.004)+cl);
        c=mix(c,h*.62,smoothstep(.45,.85,cl*.6+cl2*.5)*.55*smoothstep(.02,.25,n.y));
        // 星
        vec2 sg=q*46.;vec2 id=floor(sg);float r=h21(id);vec2 o=fract(sg)-.5-(vec2(h21(id+3.1),h21(id+9.7))-.5)*.6;
        float st=smoothstep(.09,.0,length(o))*step(.93,r)*(.6+.4*sin(t*2.+r*90.))*smoothstep(.08,.4,n.y);
        c+=vec3(.85,1.,.97)*st*1.1*(1.-rage*.7)*(1.-dawn);
        // オーロラ
        float a1=fbm(vec2(q.x*1.2+t*.02,q.y*.5));float band=exp(-pow((q.y*.55+a1*2.2-1.1+sin(q.x*.9+t*.05)*.35),2.)*7.);
        float ray=.5+.5*vn(vec2(q.x*13.+a1*6.,t*.25));
        vec3 au=mix(vec3(.16,.62,.50),vec3(.75,.10,.06),rage);
        c+=au*band*ray*.55*smoothstep(.05,.3,n.y);
        // 月 (第二幕では蝕になる)
        float md=dot(n,moon);float ang=acos(clamp(md,-1.,1.));
        float disc=smoothstep(.088,.085,ang);vec3 mt=normalize(cross(moon,vec3(0,1,0)));vec3 mb=cross(mt,moon);vec2 mp=vec2(dot(n,mt),dot(n,mb));
        float crater=fbm(mp*34.+3.);
        vec3 mc=vec3(.93,1.,.96)*(1.25+.9*smoothstep(.3,.75,crater));
        c+=mix(vec3(.55,.85,.78),vec3(1.,.22,.10),rage)*(.055/(ang*ang*9.+.05))*.42;
        c=mix(c,mc,disc*(1.-rage));
        float cor=smoothstep(.085,.092,ang)*exp(-(ang-.088)*(26.+10.*vn(vec2(atan(mp.y,mp.x)*4.,t*.4))));
        c=mix(c,vec3(.02,.0,.0),disc*rage);c+=vec3(2.6,.55,.2)*cor*rage*step(.085,ang);
        // 夜明け
        c=mix(c,mix(vec3(.95,.72,.55),vec3(.22,.42,.45),smoothstep(0.,.5,y))+vec3(.9,.8,.6)*st*.4,dawn*.8);
        gl_FragColor=vec4(c,1.);}` });
    const s = this.skyM = new THREE.Mesh(new THREE.SphereGeometry(10, 48, 24), m); s.frustumCulled = false; s.renderOrder = 1e4; /* 空は最後に。隠れる所を塗らずに済む */ this.scene.add(s);
  }
  lights() {
    const d = this.sun = new THREE.DirectionalLight(PAL.moon[0].clone(), 3.4); d.position.copy(MOON).multiplyScalar(60);
    d.castShadow = true; d.shadow.mapSize.set(2048, 2048); const c = d.shadow.camera; c.left = c.bottom = -27; c.right = c.top = 27; c.near = 10; c.far = 110; d.shadow.bias = -.0006; d.shadow.normalBias = .04; d.shadow.radius = 3;
    this.hemi = new THREE.HemisphereLight(PAL.hemiS[0].clone(), PAL.hemiG[0].clone(), 1.9);
    // 手前からの弱い補助光: 主役の背中が影でつぶれないように
    this.fill = new THREE.DirectionalLight('#c9dcd8', .9); this.fill.position.set(20, 22, 40);
    this.scene.add(d, d.target, this.hemi, this.fill, this.fill.target);
  }
  stoneTex() {
    this.stone = canvasTex(512, 512, (g, S) => {
      const r = seeded(4); g.fillStyle = '#6d7a78'; g.fillRect(0, 0, S, S);
      for (let y = 0; y < 8; y++) for (let x = -1; x < 5; x++) { const o = y % 2 ? 51 : 0, k = 92 + r() * 38; g.fillStyle = `rgb(${k * .92},${k * 1.02},${k})`; g.fillRect(x * 102.4 + o + 1.5, y * 64 + 1.5, 99, 61); g.fillStyle = 'rgba(255,255,255,.10)'; g.fillRect(x * 102.4 + o + 1.5, y * 64 + 1.5, 99, 2); }
      for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '255,255,255'},${r() * .07})`; g.fillRect(r() * S, r() * S, 1 + r() * 4, 1 + r() * 4); }
    }, { repeat: true });
    this.stone.repeat.set(.18, .18);
    this.stoneM = snowy(new THREE.MeshStandardMaterial({ map: this.stone, bumpMap: this.stone, bumpScale: 1.2, roughness: .92, metalness: 0, color: '#93a5a2' }));
  }
  floor() {
    const S = 2048, r = seeded(11);
    const tex = canvasTex(S, S, g => {
      const c = S / 2; g.fillStyle = '#3f5150'; g.fillRect(0, 0, S, S); g.translate(c, c);
      const rings = [0, 150, 292, 430, 560, 690, 830, 970, 1100];
      for (let i = 1; i < rings.length; i++) { const n = i < 2 ? 8 : 16 * Math.ceil(i / 2); for (let j = 0; j < n; j++) { const a0 = j / n * TAU + (i % 2) * Math.PI / n, a1 = a0 + TAU / n, k = 62 + r() * 30; g.fillStyle = `rgb(${k * .84 | 0},${k * 1.05 | 0},${k * 1.02 | 0})`; g.beginPath(); g.arc(0, 0, rings[i] - 2.5, a0 + .004, a1 - .004); g.arc(0, 0, rings[i - 1] + 2.5, a1 - .004, a0 + .004, true); g.fill(); } }
      // 十六芒の銀の象嵌
      const star = (n, R, q, f, o) => { g.beginPath(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + (o || 0), rr = i % 2 ? q : R; g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } g.closePath(); g.fillStyle = f; g.fill(); };
      star(16, 800, 330, '#2f4241', Math.PI / 16); star(8, 820, 260, '#8fa5a1', 0); star(8, 800, 238, '#46605d', 0); star(8, 600, 200, '#a9bcb8', Math.PI / 8); star(8, 575, 180, '#3a5351', Math.PI / 8);
      for (const [R, w, cl] of [[292, 10, '#b5c7c3'], [270, 3, '#b5c7c3'], [836, 12, '#a3b6b2'], [858, 4, '#a3b6b2'], [968, 16, '#7f1f2c'], [990, 4, '#a3b6b2']]) { g.strokeStyle = cl; g.lineWidth = w; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.stroke(); }
      // 中央の鈴の紋
      g.fillStyle = '#33494777'; g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.fill(); g.fillStyle = '#c5d4d0'; g.beginPath(); g.moveTo(-88, 62); g.quadraticCurveTo(-56, 40, -56, -20); g.quadraticCurveTo(-50, -92, 0, -94); g.quadraticCurveTo(50, -92, 56, -20); g.quadraticCurveTo(56, 40, 88, 62); g.closePath(); g.fill(); g.beginPath(); g.arc(0, 78, 20, 0, TAU); g.fill();
      for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; g.fillStyle = '#a3b6b2'; g.beginPath(); g.arc(Math.cos(a) * 905, Math.sin(a) * 905, i % 4 ? 5 : 13, 0, TAU); g.fill(); }
      for (let i = 0; i < 9000; i++) { const a = r() * TAU, R = Math.sqrt(r()) * 1020; g.fillStyle = `rgba(${r() < .6 ? '10,20,20' : '210,230,228'},${r() * .09})`; g.fillRect(Math.cos(a) * R, Math.sin(a) * R, 1 + r() * 7, 1 + r() * 7); }
    }, { aniso: 16 });
    this.floorU = { uRefl: { value: null }, uReflM: { value: new THREE.Matrix4() }, uRage: { value: 0 }, uT: { value: 0 }, uCrack: { value: SB.crackTex }, uRk: { value: 1 }, uCrackK: { value: 0 } };
    const m = new THREE.MeshStandardMaterial({ map: tex, roughness: .62, metalness: .05, color: '#c4d2cf' });
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, this.floorU);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec4 vR;uniform mat4 uReflM;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWP=(modelMatrix*vec4(position,1.)).xyz;vR=uReflM*vec4(vWP,1.);');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vWP;varying vec4 vR;uniform sampler2D uRefl,uCrack;uniform float uRage,uT,uRk,uCrackK;float sN,iC;' + NOISE)
        .replace('#include <color_fragment>', `#include <color_fragment>
          float rr=length(vWP.xz);float f1=fbm(vWP.xz*.42+3.),f2=fbm(vWP.xz*2.6);
          sN=smoothstep(.52,.72,f1*.8+f2*.22+smoothstep(15.,23.,rr)*.62-.02);
          iC=(1.-sN)*smoothstep(.30,.62,fbm(vWP.xz*.23+20.)+.12);
          diffuseColor.rgb*=mix(1.,.62,iC)*(.8+.4*f2);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.66,.77,.77)*(.88+.2*f2),sN);`)
        .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(mix(.62,.16,iC),.95,sN);')
        .replace('#include <opaque_fragment>', `
          vec2 ruv=vR.xy/vR.w+(vec2(f2,vn(vWP.xz*3.1+9.))-.5)*mix(.035,.010,iC);
          float ndv=clamp(dot(normalize(vViewPosition),normal),0.,1.);float fr=.05+.95*pow(1.-ndv,4.);
          vec3 rf=texture2D(uRefl,ruv,mix(3.2,.6,iC)).rgb;
          outgoingLight=mix(outgoingLight,rf*mix(vec3(.82,.95,.93),vec3(1.,.85,.82),uRage),uRk*(1.-sN)*mix(.12,.42,iC)*(.45+.9*fr));
          float ck=texture2D(uCrack,vWP.xz/44.+.5).r;ck+=texture2D(uCrack,vWP.zx/27.+.62).r*.5;
          float pul=.7+.3*sin(uT*3.-rr*.6);
          outgoingLight+=vec3(1.5,.13,.03)*ck*uCrackK*pul*(1.-sN*.75);
          #include <opaque_fragment>`);
    };
    const f = this.floorM = new THREE.Mesh(new THREE.CircleGeometry(23.2, 96), m); f.rotation.x = -Math.PI / 2; f.receiveShadow = true; this.scene.add(f);
    // 縁石
    const k = new THREE.Mesh(latheGeo([[22.9, 0], [22.9, .28], [23.05, .34], [23.7, .34], [23.8, .62], [24.6, .62], [24.7, .5], [24.7, 0]].reverse().map(p => p), 96), this.stoneM.clone()); k.material.side = THREE.DoubleSide; k.material.onBeforeCompile = this.stoneM.onBeforeCompile; k.receiveShadow = true; this.scene.add(k);
  }
  terrain() {
    const g = new THREE.RingGeometry(24.2, 170, 96, 26), p = g.attributes.position, r = seeded(9);
    const n2 = (x, y) => Math.sin(x * .11 + 1.3) * Math.cos(y * .13) + .5 * Math.sin(x * .27 + y * .21);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), d = Math.hypot(x, y); p.setZ(i, .42 + smooth(25, 34, d) * (n2(x, y) * .7 + .3) + smooth(55, 170, d) * 9 + r() * .06); }
    g.computeVertexNormals();
    const m = this.snowM = new THREE.MeshStandardMaterial({ color: '#a9bfbd', roughness: .96 });
    const t = new THREE.Mesh(g, m); t.rotation.x = -Math.PI / 2; t.receiveShadow = true; this.scene.add(t);
    this.mts = [];
    [[230, 46, 5, .42], [180, 26, 8, .7]].forEach(([R, H, sd, k], li) => {
      const N = 220, pos = [], idx = [];
      const hf = a => { let s = 0; for (let o = 1; o < 6; o++) s += Math.abs(Math.sin(a * o * 2.5 + sd * o * 1.7)) / o; return s; };
      for (let i = 0; i <= N; i++) { const a = i / N * TAU, h = H * (.35 + .42 * hf(a % TAU) * (.5 + .5 * Math.cos((a - 4.7) * (i ? 1 : 1))) + .1 * Math.sin(a * 41) + .08 * Math.sin(a * 23 + 1)); pos.push(Math.cos(a) * R, -4, Math.sin(a) * R, Math.cos(a) * R, h, Math.sin(a) * R); if (i < N) { const b = i * 2; idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); } }
      const gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setIndex(idx);
      const mm = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, fog: false }); mm.userData.k = k; this.mts.push(mm); this.scene.add(new THREE.Mesh(gg, mm));
    });
  }
  cathedral() {
    const G = new THREE.Group(); G.position.set(0, 0, -39); this.scene.add(G);
    const sm = this.stoneM, ex = (sh, d, b = .18) => new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelSegments: 1, curveSegments: 28 });
    const lancet = (s, x, y, w, h) => { const p = new THREE.Path(); p.moveTo(x - w / 2, y); p.lineTo(x - w / 2, y + h - w * .9); p.quadraticCurveTo(x - w / 2, y + h - w * .25, x, y + h); p.quadraticCurveTo(x + w / 2, y + h - w * .25, x + w / 2, y + h - w * .9); p.lineTo(x + w / 2, y); p.closePath(); s.holes.push(p); };
    const w = new THREE.Shape(); w.moveTo(-13, 0); w.lineTo(-13, 25); w.lineTo(-11, 25.5); w.lineTo(0, 38); w.lineTo(11, 25.5); w.lineTo(13, 25); w.lineTo(13, 0); w.closePath();
    const rose = new THREE.Path(); rose.absarc(0, 20, 6, 0, TAU); w.holes.push(rose);
    lancet(w, 0, 0, 6.6, 11.5); lancet(w, -8.6, 2, 2.6, 8.5); lancet(w, 8.6, 2, 2.6, 8.5); lancet(w, 0, 28.4, 1.6, 4.6);
    const add = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.castShadow = false; o.receiveShadow = sh; G.add(o); return o; };
    add(ex(w, 2.4), sm);
    // 階段状の飾り迫縁
    for (let i = 0; i < 3; i++) { const o = new THREE.Shape(), W = 8.6 + i * 1.5, H = 13.4 + i * 1.2; const arc = (s, W, H) => { s.moveTo(-W / 2, 0); s.lineTo(-W / 2, H - W * .85); s.quadraticCurveTo(-W / 2, H - W * .25, 0, H); s.quadraticCurveTo(W / 2, H - W * .25, W / 2, H - W * .85); s.lineTo(W / 2, 0); s.closePath(); }; arc(o, W, H); const h = new THREE.Path(); arc(h, W - 1.1, H - .9); o.holes.push(h); add(ex(o, .8), sm, 0, 0, 2.4 + (2 - i) * .55); }
    // 薔薇窓
    const N = 12;
    const tx = canvasTex(1024, 1024, (g, S) => {
      const c = S / 2, r = seeded(21); g.fillStyle = '#020505'; g.fillRect(0, 0, S, S); g.translate(c, c);
      const cols = ['#d7f7ee', '#4fb7a4', '#1c7a6c', '#e8fffa', '#c01f3a', '#8fe0cf'];
      const cell = (a0, a1, r0, r1, col) => { g.fillStyle = col; g.beginPath(); g.arc(0, 0, r1, a0, a1); g.arc(0, 0, r0, a1, a0, true); g.fill(); g.strokeStyle = '#010404'; g.lineWidth = 5; g.stroke(); };
      for (const [n, r0, r1, set] of [[8, 0, 62, ['#fff', '#bff3e6']], [24, 70, 120, ['#c01f3a', '#e8fffa', '#4fb7a4']], [24, 128, 200, ['#1c7a6c', '#8fe0cf']], [48, 200, 262, ['#d7f7ee', '#4fb7a4', '#1c7a6c']], [48, 270, 330, ['#c01f3a', '#7d1226', '#e8fffa']], [72, 336, 404, ['#4fb7a4', '#1c7a6c', '#8fe0cf']], [72, 410, 470, ['#d7f7ee', '#8fe0cf', '#1c7a6c']], [96, 476, 510, ['#c01f3a', '#4fb7a4']]])
        for (let i = 0; i < n; i++) cell(i / n * TAU, (i + 1) / n * TAU, r0, r1, set[i % set.length]);
      for (let i = 0; i < 700; i++) { g.fillStyle = `rgba(0,0,0,${r() * .25})`; const a = r() * TAU, R = r() * 510; g.beginPath(); g.arc(Math.cos(a) * R, Math.sin(a) * R, 3 + r() * 14, 0, TAU); g.fill(); }
    });
    this.roseMat = new THREE.MeshBasicMaterial({ map: tx, fog: false });
    add(new THREE.CircleGeometry(6.1, 64), this.roseMat, 0, 20, 1.2, false);
    const tr = []; const bar = (R0, R1, a, t) => tr.push({ g: new THREE.BoxGeometry(t, R1 - R0, .55), m: new THREE.Matrix4().makeRotationZ(a).multiply(M4(0, (R0 + R1) / 2, 0)) });
    for (let i = 0; i < N; i++) { bar(1.4, 5.9, i / N * TAU, .26); const a = (i + .5) / N * TAU; tr.push({ g: new THREE.TorusGeometry(.92, .11, 6, 20), m: M4(-Math.sin(a) * 4.7, Math.cos(a) * 4.7, 0) }); tr.push({ g: new THREE.TorusGeometry(.5, .09, 6, 16), m: M4(-Math.sin(a) * 2.75, Math.cos(a) * 2.75, 0) }); }
    for (const R of [1.4, 3.4, 6.1]) tr.push({ g: new THREE.TorusGeometry(R, R > 6 ? .42 : .16, 8, 72) });
    add(mergeGeos(tr), sm, 0, 20, 1.9);
    // 細窓
    const lt = canvasTex(64, 256, (g, W, H) => { const r = seeded(3); g.fillStyle = '#010303'; g.fillRect(0, 0, W, H); for (let y = 0; y < 14; y++) for (let x = 0; x < 3; x++) { g.fillStyle = pick(['#4fb7a4', '#1c7a6c', '#8fe0cf', '#0f4a42', r() < .3 ? '#c01f3a' : '#1c7a6c']); g.fillRect(x * 21 + 2, y * 18 + 2, 18, 15); } });
    this.lanM = new THREE.MeshBasicMaterial({ map: lt, fog: false });
    for (const x of [-8.6, 8.6]) add(new THREE.PlaneGeometry(2.8, 9), this.lanM, x, 6.4, .8, false);
    add(new THREE.PlaneGeometry(1.8, 5), this.lanM, 0, 30.6, .8, false);
    // 扉の奥
    add(new THREE.PlaneGeometry(7, 12), new THREE.MeshBasicMaterial({ color: '#04100f' }), 0, 6, .4, false);
    // 塔
    for (const sx of [-1, 1]) {
      const H = sx < 0 ? 40 : 29, T = new THREE.Group(); T.position.set(sx * 18, 0, -1); G.add(T);
      const gs = [{ g: new THREE.BoxGeometry(8.5, H, 8.5), m: M4(0, H / 2, 0) }];
      for (const a of [-1, 1]) for (const b of [-1, 1]) { gs.push({ g: new THREE.BoxGeometry(1.7, H * (sx > 0 && a > 0 ? .82 : 1) + 1.5, 1.7), m: M4(a * 4.3, H / 2, b * 4.3) }); if (sx < 0) gs.push({ g: new THREE.ConeGeometry(1.1, 5, 4), m: M4(a * 4.3, H + 3.2, b * 4.3, 0, Math.PI / 4) }); }
      for (const y of [9, 18, 27, 36]) if (y < H) gs.push({ g: new THREE.BoxGeometry(9.3, .6, 9.3), m: M4(0, y, 0) });
      if (sx < 0) gs.push({ g: new THREE.ConeGeometry(5.6, 19, 8), m: M4(0, H + 9.5, 0, 0, Math.PI / 8) });
      else { const r = seeded(8); for (let i = 0; i < 16; i++) gs.push({ g: new THREE.BoxGeometry(1.2 + r() * 2, 1 + r() * 4.5, 1.2 + r() * 2), m: M4((r() - .5) * 7, H + r() * 1.5, (r() - .5) * 7, (r() - .5) * .3, r() * 3, (r() - .5) * .3) }); }
      const o = new THREE.Mesh(mergeGeos(gs), sm); T.add(o);
      for (const y of [11, 20.3, 29.2]) if (y + 6 < H) for (const x of [-1.6, 1.6]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 5.4), this.lanM); q.position.set(x, y + 2.8, 4.3); T.add(q); }
    }
    const nave = new THREE.Mesh(new THREE.CylinderGeometry(13, 13, 44, 3, 1), sm); nave.rotation.set(Math.PI / 2, 0, 0); nave.position.set(0, 23, -23); nave.scale.set(1, 1, 1); nave.rotation.order = 'YXZ'; nave.rotation.y = 0; G.add(nave);
    const body = new THREE.Mesh(new THREE.BoxGeometry(24, 25, 44), sm); body.position.set(0, 12.4, -22.3); G.add(body);
    // 窓から落ちる光の帯
    this.shaftM = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, c: { value: C('#7fd8c6') }, k: { value: 1 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec2 u;uniform float t,k;uniform vec3 c;${NOISE} void main(){float e=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x);float a=e*pow(max(0.,u.y),1.4)*smoothstep(1.,.93,u.y)*(.55+.45*vn(vec2(u.x*7.,t*.15+u.y*1.5)));gl_FragColor=vec4(c*a*.16*k,1.);}` });
    for (let i = 0; i < 5; i++) { const L = 46, g = new THREE.PlaneGeometry(2.6 + (i % 2) * 1.6, L); g.translate(0, -L / 2, 0); const m = new THREE.Mesh(g, this.shaftM); m.position.set((i - 2) * 2.2, 20 + (i % 2 ? 1.6 : -1), 1.6); m.rotation.set(-1.05, 0, (i - 2) * .11, 'YXZ'); m.renderOrder = 3; G.add(m); m.userData.noRefl = 1; }
  }
  arches() {
    const arc = (s, W, H) => { s.moveTo(-W / 2, 0); s.lineTo(-W / 2, H - W * .8); s.quadraticCurveTo(-W / 2, H - W * .22, 0, H); s.quadraticCurveTo(W / 2, H - W * .22, W / 2, H - W * .8); s.lineTo(W / 2, 0); s.closePath(); };
    const ex = s => new THREE.ExtrudeGeometry(s, { depth: 1.3, bevelEnabled: true, bevelSize: .12, bevelThickness: .12, bevelSegments: 1, curveSegments: 14 });
    const full = new THREE.Shape(); arc(full, 7, 13.4); const h = new THREE.Path(); arc(h, 4.9, 11.6); full.holes.push(h);
    const half = new THREE.Shape(); half.moveTo(-3.5, 0); half.lineTo(-3.5, 7.8); half.quadraticCurveTo(-3.5, 11.4, -.9, 12.8); half.lineTo(-.3, 11.9); half.lineTo(-.9, 11.4); half.lineTo(-.55, 10.7); half.quadraticCurveTo(-2.4, 9.6, -2.45, 7.7); half.lineTo(-2.45, 0); half.closePath();
    const stump = new THREE.Shape(); stump.moveTo(-3.5, 0); stump.lineTo(-3.5, 4.4); stump.lineTo(-3.1, 5.2); stump.lineTo(-2.8, 4.6); stump.lineTo(-2.45, 5); stump.lineTo(-2.45, 0); stump.closePath();
    const base = x => [{ g: new THREE.BoxGeometry(1.7, .7, 2.1), m: M4(x, .35, .65) }, { g: new THREE.BoxGeometry(1.45, .4, 1.8), m: M4(x, .85, .65) }], cap = (x, y) => ({ g: new THREE.BoxGeometry(1.5, .45, 1.8), m: M4(x, y, .65) });
    const mir = M4(0, 0, 0, 0, 0, 0, -1, 1, 1);
    const V = [
      mergeGeos([{ g: ex(full) }, ...base(-2.97), ...base(2.97), cap(-2.97, 7.8), cap(2.97, 7.8)]),
      mergeGeos([{ g: ex(half) }, ...base(-2.97), cap(-2.97, 7.8), { g: ex(stump), m: mir }, ...base(2.97)]),
      mergeGeos([{ g: ex(stump) }, ...base(-2.97), { g: new THREE.BoxGeometry(1.05, 5.4, 1.3), m: M4(1.2, .7, 1.8, 0, .5, 1.45) }, { g: ex(stump), m: mir }, ...base(2.97)])];
    const seq = [0, 1, 0, 2, 1, 0, 0, 2, 0, 1, 0, 0, 2]; const n = seq.length;
    seq.forEach((v, i) => { const a = -Math.PI / 2 + .62 + (i / (n - 1)) * (TAU - 1.24), R = 31; const m = new THREE.Mesh(V[v], this.stoneM); m.position.set(Math.cos(a) * R, .3, Math.sin(a) * R); m.rotation.y = -a - Math.PI / 2; m.castShadow = true; m.receiveShadow = true; this.scene.add(m); });
    // 瓦礫
    const rk = new THREE.InstancedMesh(new THREE.DodecahedronGeometry(1, 0), this.stoneM, 90), r = seeded(77); for (let i = 0; i < 90; i++) { const a = r() * TAU, R = 25.5 + r() * 13, s = .2 + r() * r() * 1.1; rk.setMatrixAt(i, M4(Math.cos(a) * R, .4, Math.sin(a) * R, r() * 3, r() * 3, r() * 3, s, s * .7, s * 1.1)); } this.scene.add(rk);
  }
  spruce(layers, H, W, seed) {
    const r = seeded(seed), L = []; 
    L.push({ g: new THREE.CylinderGeometry(W * .07, W * .1, H * .25, 6), m: M4(0, H * .1, 0), c: '#2c2420' });
    for (let i = 0; i < layers; i++) {
      const k = i / layers, y = H * (.14 + k * .82), R = W * Math.pow(1 - k, .85) * .95 + .08, h = H * (layers > 8 ? .20 : .32) * (1 - k * .45), N = layers > 15 ? 46 : 26, g = new THREE.ConeGeometry(R, h, N, 3), p = g.attributes.position;
      for (let j = 0; j < p.count; j++) { const yy = (p.getY(j) + h / 2) / h, a = Math.atan2(p.getZ(j), p.getX(j)), z = (Math.round(a / TAU * N) % 2 ? .74 : 1.14) + (r() - .5) * .16, f = 1 - yy; p.setX(j, p.getX(j) * lerp(1, z, f)); p.setZ(j, p.getZ(j) * lerp(1, z, f)); p.setY(j, p.getY(j) - f * f * R * .28 * z); }
      g.computeVertexNormals();
      L.push({ g, m: M4(0, y, 0, 0, r() * 3, 0), cf: (x, yy, zz, ny) => { const s = clamp((ny - .25) * 1.5 + (r() - .5) * .5); return [lerp(.022, .5, s), lerp(.075, .64, s), lerp(.062, .63, s)]; } });
    }
    return mergeGeos(L);
  }
  trees() {
    const m = needle(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 })), r = seeded(31), Q = [this.spruce(11, 11, 3.0, 1), this.spruce(13, 14, 3.3, 2)];
    for (let k = 0; k < 2; k++) {
      const N = 130, im = new THREE.InstancedMesh(Q[k], m, N); let i = 0, guard = 0;
      while (i < N && guard++ < 4000) { const a = r() * TAU, R = 39 + Math.pow(r(), 1.3) * 72, x = Math.cos(a) * R, z = Math.sin(a) * R; if (z < -30 && Math.abs(x) < 29) continue; if (Math.hypot(x - 12, z - 47) < 12) continue; const s = .7 + r() * .85; im.setMatrixAt(i++, M4(x, smooth(55, 170, R) * 9 + .2, z, 0, r() * 6, (r() - .5) * .05, s, s * (.9 + r() * .35), s)); }
      this.scene.add(im);
    }
  }
  bigTree() { // 勝利したときに灯る大樹
    const G = new THREE.Group(); G.position.set(12, 0, 47); this.scene.add(G);
    G.add(new THREE.Mesh(this.spruce(19, 34, 9.4, 5), needle(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .95 }))));
    const N = 420, r = seeded(12), pos = [], col = [], ph = [];
    for (let i = 0; i < N; i++) { const k = Math.pow(r(), 1.35), y = 5 + k * 30, R = 9.4 * Math.pow(1 - k, .9) + .5, a = i * 2.399 + r(); pos.push(Math.cos(a) * R, y, Math.sin(a) * R); const c = C(pick(['#ffe2ad', '#ffd38a', '#ffe9c8', '#ff5a4a', '#c8fff0'])); col.push(c.r, c.g, c.b); ph.push(r()); }
    for (let i = 0; i < 6; i++) { pos.push(0, 36.4, 0); col.push(1, .92, .7); ph.push(-1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1));
    this.treeU = { t: { value: 0 }, lit: { value: 0 }, px: { value: 1 } };
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.treeU, vertexShader: 'attribute vec3 color;attribute float ph;uniform float t,lit,px;varying vec3 c;void main(){float on=smoothstep(0.,.15,lit*1.25-(ph<0.?1.05:position.y/36.*.95));float tw=.65+.35*sin(t*(1.5+ph*2.)+ph*40.);c=color*(on*tw*(ph<0.?3.:2.2)+.05);vec4 m=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*m;gl_PointSize=px*(ph<0.?(60.+90.*on):26.+20.*on)/-m.z*10.;}', fragmentShader: 'varying vec3 c;void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float a=smoothstep(.5,.0,d);a=a*a*.6+smoothstep(.16,.08,d);gl_FragColor=vec4(c*a,1.);}' })); G.add(p);
  }
  candles() {
    const pos = [], ph = [], r = seeded(55);
    for (let i = 0; i < 130; i++) { const a = r() * TAU, k = r(); let R = 24.15; if (k > .55) R = 29 + r() * 1.2; pos.push(Math.cos(a) * R, (k > .55 ? .75 : .72) + r() * .35, Math.sin(a) * R); ph.push(r()); }
    const N = pos.length / 3, wax = new THREE.InstancedMesh(new THREE.CylinderGeometry(.05, .065, .4, 7), new THREE.MeshStandardMaterial({ color: '#cfc9b8', roughness: .7, emissive: '#6b3a1a', emissiveIntensity: .5 }), N);
    for (let i = 0; i < N; i++) wax.setMatrixAt(i, M4(pos[i * 3], pos[i * 3 + 1] - .24, pos[i * 3 + 2])); this.scene.add(wax);
    this.canU = { t: { value: 0 }, rage: { value: 0 }, px: { value: 1 } };
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1));
    const p = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.canU, vertexShader: 'attribute float ph;uniform float t,px;varying float f;void main(){f=.72+.28*sin(t*9.+ph*60.)*sin(t*5.3+ph*31.);vec4 m=modelViewMatrix*vec4(position+vec3(0,.06,0),1.);gl_Position=projectionMatrix*m;gl_PointSize=px*13./-m.z*10.;}', fragmentShader: 'varying float f;uniform float rage;void main(){vec2 p=(gl_PointCoord-.5)*2.;float g=exp(-dot(p,p)*5.)*.55;p.y+=.12;float w=.16*(1.-smoothstep(-.42,.24,-p.y));float fl=smoothstep(.2,.0,length(p*vec2(2.1,1.)));vec3 c=mix(vec3(1.,.62,.28),vec3(1.,.13,.05),rage);gl_FragColor=vec4(c*g*f+mix(vec3(2.4,1.7,.9),vec3(2.6,.5,.2),rage)*fl*f,1.);}' })); p.frustumCulled = false; this.scene.add(p);
  }
  snow() {
    const N = 5200, p = new Float32Array(N * 3), s = new Float32Array(N); for (let i = 0; i < N; i++) { p[i * 3] = rnd(); p[i * 3 + 1] = rnd(); p[i * 3 + 2] = rnd(); s[i] = rnd(); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('s', new THREE.BufferAttribute(s, 1));
    this.snowU = { t: { value: 0 }, cam: { value: new V3() }, rage: { value: 0 }, px: { value: 1 }, dawn: { value: 0 } };
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.snowU, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute float s;uniform float t,rage,px;uniform vec3 cam;varying float a;varying float e;void main(){vec3 B=vec3(54.,30.,54.);e=step(1.-rage*.42,s);float up=mix(-1.,.75,e);vec3 v=vec3(1.1+sin(t*.3)*.5,(1.3+s*1.7)*up,.5);vec3 q=position*B+v*t+vec3(sin(t*.8+s*40.)*.7,0.,cos(t*.7+s*70.)*.7);q=mod(q-cam,B)-B*.5+cam;q.y=max(q.y,.02);vec4 m=modelViewMatrix*vec4(q,1.);gl_Position=projectionMatrix*m;float d=-m.z;a=smoothstep(.6,2.5,d)*smoothstep(30.,16.,d);gl_PointSize=px*(.35+s*.75)*mix(9.,6.,e)/d*10.;}`,
      fragmentShader: `varying float a,e;uniform float dawn;void main(){float d=length(gl_PointCoord-.5);float k=smoothstep(.5,.12,d)*a;vec3 sn=mix(vec3(.72,.86,.85),vec3(1.,.9,.78),dawn);gl_FragColor=mix(vec4(sn*k*.75,k*.75),vec4(vec3(3.2,.62,.14)*k,0.),e);}` });
    const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 5; o.userData.noRefl = 1; this.scene.add(o); this.snowP = o;
  }
  env() { // 金属の映り込み用
    const s = new THREE.Scene(), sk = this.skyM.clone(); s.add(sk);
    const card = (c, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
    card('#d8fff4', 9, -5, 5, -5, 2.2, 2.2); card('#a5e6d8', 3, 0, 3, -7, 3, 3); card('#c8d8d6', 2.6, 6, 2.5, 5, 1.2, 5); card('#9fc4be', 1.6, -7, 1, 4, 1, 5);
    const fl = new THREE.Mesh(new THREE.CircleGeometry(12, 32), new THREE.MeshBasicMaterial({ color: '#2f4644' })); fl.rotation.x = -Math.PI / 2; fl.position.y = -1.2; s.add(fl);
    const pm = new THREE.PMREMGenerator(this.r); this.scene.environment = pm.fromScene(s, .02, .1, 60).texture; pm.dispose();
    this.scene.traverse(o => { if (o.isMesh && o.material.isMeshStandardMaterial) o.material.envMapIntensity = .35; });
  }
  collectHide() { this.hide = [this.floorM]; this.scene.traverse(o => { if (o.userData.noRefl) this.hide.push(o); }); }
  reflect(cam) {
    if (!this.reflOn) return;
    const v = this.vcam, T = this.refl, P = cam.position;
    v.position.set(P.x, -P.y, P.z); const f = new V3(0, 0, -1).applyQuaternion(cam.quaternion); f.y *= -1; const up = new V3(0, 1, 0).applyQuaternion(cam.quaternion); up.y *= -1; up.negate(); v.up.copy(up);
    v.lookAt(f.add(v.position)); v.near = cam.near; v.far = cam.far; v.projectionMatrix.copy(cam.projectionMatrix); v.updateMatrixWorld();
    this.floorU.uReflM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    const vis = this.hide.map(o => o.visible); this.hide.forEach(o => o.visible = false);
    const au = this.r.shadowMap.autoUpdate; this.r.shadowMap.autoUpdate = false;
    this.r.setRenderTarget(T); this.r.render(this.scene, v); this.r.shadowMap.autoUpdate = au;
    this.hide.forEach((o, i) => o.visible = vis[i]);
  }
  update(dt, cam, px) {
    this.t += dt; const k = this.rage, d = this.lit;
    for (const u of [this.skyU, this.snowU, this.canU, this.treeU]) u.t.value = this.t;
    this.shaftM.uniforms.t.value = this.t; this.floorU.uT.value = this.t;
    this.skyU.rage.value = this.snowU.rage.value = this.canU.rage.value = this.floorU.uRage.value = k; this.skyU.dawn.value = this.snowU.dawn.value = smooth(.3, 1, d); this.treeU.lit.value = d;
    this.floorU.uCrackK.value = damp(this.floorU.uCrackK.value, this.crack || 0, 1.5, dt);
    this.snowU.cam.value.copy(cam.position); this.snowU.px.value = this.canU.px.value = this.treeU.px.value = px / 1000;
    const mix = (p, o) => o.copy(p[0]).lerp(p[1], k);
    mix(PAL.fog, this.fogC); this.scene.fog.color.copy(this.fogC); mix(PAL.moon, this.sun.color); mix(PAL.hemiS, this.hemi.color); mix(PAL.hemiG, this.hemi.groundColor);
    if (d > 0) { const e = smooth(.3, 1, d); this.scene.fog.color.lerp(C('#c79a83'), e * .7); this.hemi.color.lerp(C('#ffdcc0'), e * .7); this.sun.color.lerp(C('#ffe0bd'), e * .8); }
    const H = PAL.hor[0].clone().lerp(PAL.hor[1], k), Z = PAL.zen[0].clone().lerp(PAL.zen[1], k); if (d > 0) H.lerp(C('#d19a80'), smooth(.3, 1, d) * .7);
    this.mts.forEach(m => m.color.copy(Z).lerp(H, m.userData.k));
    const fl = 1 + .06 * Math.sin(this.t * 1.7);
    this.roseMat.color.setRGB(lerp(1.5, 3.4, k) * fl, lerp(1.7, .42, k) * fl, lerp(1.65, .3, k) * fl); this.lanM.color.setRGB(lerp(.75, 1.9, k), lerp(.9, .22, k), lerp(.85, .15, k));
    this.shaftM.uniforms.c.value.setRGB(lerp(.35, .9, k), lerp(.8, .12, k), lerp(.72, .06, k));
  }
}
SB.World = World; SB.MOON = MOON;
}
