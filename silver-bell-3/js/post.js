'use strict';
// HDR 描画 → ブルーム → 光芒 → 合成(トーンマップ・色調・レンズ演出)
{
// 消えている灯りと、届かない所の灯りは計算を飛ばす(絵は変わらない)
{ const C = THREE.ShaderChunk, a = C.lights_fragment_begin; if (a && !/directLight\.visible \) RE_Direct/.test(a)) C.lights_fragment_begin = a.replace(/(getPointLightInfo\([^;]*;[\s\S]*?)RE_Direct\(/, '$1if ( directLight.visible ) RE_Direct('); }
const VS = `varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
quad.frustumCulled = false;
const qs = new THREE.Scene(); qs.add(quad);
const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const mat = (fs, u, o = {}) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, ...o });

SB.Post = class {
  constructor(renderer) {
    this.r = renderer;
    this.pre = mat(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;
      vec3 s(vec2 o){vec3 c=texture2D(t,vUv+o*px).rgb;if(!(c.r+c.g+c.b<1e5&&c.r+c.g+c.b>=0.))c=vec3(0.);c=min(c,vec3(24.));float l=max(c.r,max(c.g,c.b));float k=clamp(l-.72,0.,.9);k=k*k*.6;c*=max(k,l-1.15)/max(l,1e-4);return c/(1.+.25*max(c.r,max(c.g,c.b)));}
      void main(){vec3 c=s(vec2(0))*.28+(s(vec2(1,1))+s(vec2(-1,1))+s(vec2(1,-1))+s(vec2(-1,-1)))*.18;gl_FragColor=vec4(max(c,0.),1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.down = mat(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;
      void main(){vec3 c=texture2D(t,vUv).rgb*.25;
      c+=(texture2D(t,vUv+px*vec2(1,1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,-1)).rgb)*.125;
      c+=(texture2D(t,vUv+px*vec2(2,0)).rgb+texture2D(t,vUv+px*vec2(-2,0)).rgb+texture2D(t,vUv+px*vec2(0,2)).rgb+texture2D(t,vUv+px*vec2(0,-2)).rgb)*.0625;
      gl_FragColor=vec4(c,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() } });
    this.up = mat(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float k;
      void main(){vec3 c=texture2D(t,vUv).rgb*4.;
      c+=(texture2D(t,vUv+px*vec2(1,0)).rgb+texture2D(t,vUv+px*vec2(-1,0)).rgb+texture2D(t,vUv+px*vec2(0,1)).rgb+texture2D(t,vUv+px*vec2(0,-1)).rgb)*2.;
      c+=texture2D(t,vUv+px).rgb+texture2D(t,vUv-px).rgb+texture2D(t,vUv+px*vec2(1,-1)).rgb+texture2D(t,vUv+px*vec2(-1,1)).rgb;
      gl_FragColor=vec4(c/16.*k,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 1 } }, { blending: THREE.AdditiveBlending, transparent: true });
    this.ray = mat(`varying vec2 vUv;uniform sampler2D t;uniform vec2 sun;
      void main(){vec2 d=(sun-vUv)*.055;vec2 p=vUv;vec3 c=vec3(0.);float w=1.;for(int i=0;i<18;i++){p+=d;c+=texture2D(t,clamp(p,0.,1.)).rgb*w;w*=.93;}gl_FragColor=vec4(c/11.,1.);}`, { t: { value: null }, sun: { value: new THREE.Vector2(.5, .5) } });
    this.u = {
      t: { value: null }, b: { value: null }, g: { value: null }, time: { value: 0 }, asp: { value: 1 },
      bloom: { value: 1 }, rays: { value: 0 }, ab: { value: 0 }, radial: { value: 0 }, center: { value: new THREE.Vector2(.5, .5) },
      vig: { value: .35 }, danger: { value: 0 }, flash: { value: new THREE.Vector4(1, 1, 1, 0) }, fade: { value: 0 }, desat: { value: 0 }, uKeep: { value: 0 }, rage: { value: 0 }, expo: { value: 1 }, warm: { value: 0 },
      s: { value: null }, m5: { value: null }, gh: { value: null }, gk: { value: 1 }, spl: { value: new THREE.Vector4(1, 0, 0, 0) }, streak: { value: .5 }, lines: { value: 0 }, linesC: { value: new THREE.Color('#fff') }, ink: { value: 0 }, shk: { value: [0, 1, 2, 3].map(() => new THREE.Vector4(0, 0, 1, 0)) },
    };
    this.stk = mat(`varying vec2 vUv;uniform sampler2D t;uniform vec2 px;uniform float k;
      void main(){vec3 c=vec3(0.);float w=0.;for(int i=-7;i<=7;i++){float f=float(i),q=exp(-f*f*.045);vec3 s=texture2D(t,vUv+vec2(px.x*f*k,0.)).rgb;if(k<6.)s=max(s-.35,0.);c+=s*q;w+=q;}gl_FragColor=vec4(c/w,1.);}`, { t: { value: null }, px: { value: new THREE.Vector2() }, k: { value: 4 } });
    this.comp = mat(`varying vec2 vUv;uniform sampler2D t,b,g,s,m5,gh;uniform float gk,time,asp,bloom,rays,ab,radial,vig,danger,fade,desat,uKeep,rage,expo,warm,streak,lines,ink;uniform vec4 spl;uniform vec2 center;uniform vec4 flash,shk[4];uniform vec3 linesC;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      void main(){vec2 uv=vUv;float sw=0.;for(int i=0;i<4;i++){vec4 q=shk[i];if(q.w!=0.){vec2 e=(vUv-q.xy)*vec2(asp,1.);float l=length(e),z=(l-q.z)/(.035+q.z*.22);float f=exp(-z*z);uv-=e/max(l,1e-3)/vec2(asp,1.)*f*z*q.w;sw+=f*abs(q.w);}}
        float sd=1.;if(spl.w>0.){vec2 e=(vUv-.5)*vec2(asp,1.);sd=dot(e,spl.xy);uv+=vec2(-spl.y,spl.x)/vec2(asp,1.)*sign(sd)*spl.z;}
        vec2 d=vUv-.5;float r2=dot(d,d);vec3 c;float a=ab*(.25+r2*2.)+sw*.10,hm=1.-smoothstep(.5,.9,texture2D(t,uv).a);
        if(radial>.002&&ink<.01){vec2 v=(center-uv)*radial;float j=h(vUv*917.+time);c=vec3(0.);for(int i=0;i<9;i++){vec2 p=uv+v*(float(i)+j)/9.;c+=vec3(texture2D(t,p+d*a).r,texture2D(t,p).g,texture2D(t,p-d*a).b);}c/=9.;}
        else if(a>.0005)c=vec3(texture2D(t,uv+d*a).r,texture2D(t,uv).g,texture2D(t,uv-d*a).b);
        else c=texture2D(t,uv).rgb;
        if(hm>.01&&radial>.002)c=mix(c,texture2D(t,uv).rgb,hm*.85);
        c=max(c,0.);
        // にじみの自動絞り: 画面が光で埋まるほど弱める / 主人公の上では薄く(アルファ<.6 が主人公)
        vec3 av=(texture2D(m5,vec2(.5)).rgb*2.+texture2D(m5,vec2(.2,.3)).rgb+texture2D(m5,vec2(.8,.3)).rgb+texture2D(m5,vec2(.2,.7)).rgb+texture2D(m5,vec2(.8,.7)).rgb)/6.;
        float am=max(av.r,max(av.g,av.b));
        vec3 B=texture2D(b,uv).rgb*bloom+texture2D(g,uv).rgb*rays+texture2D(s,uv).rgb*vec3(1.,.80,.90)*streak;
        c+=B*(1.-.62*hm)/(1.+3.2*max(0.,am-.10));
        // 色みを保ったまま明るさだけ頭打ちにする
        float pk=max(c.r,max(c.g,c.b));if(pk>1.){c=mix(c,vec3(pk),smoothstep(3.,14.,pk)*.62);c*=(1.+(pk-1.)/(1.+(pk-1.)*.80))/pk;}
        if(lines>.01){vec2 e=(vUv-center)*vec2(asp,1.);float an=atan(e.y,e.x),l=length(e),q=floor(an*26.),lt=time*9.+h(vec2(q,3.)),n=mix(h(vec2(q,floor(lt))),h(vec2(q,floor(lt)+1.)),smoothstep(0.,1.,fract(lt)));float y=abs(fract(an*26.)-.5);c+=linesC*smoothstep(.62,1.,n)*smoothstep(.5,.0,y+.35*(1.-smoothstep(.3,1.1,l)))*smoothstep(.30+.25*n*.5,.95,l)*lines;}
        if(spl.w>0.){float q=abs(sd);c+=(vec3(1.,.95,.97)*smoothstep(.006,.0015,q)*3.+vec3(1.,.12,.32)*exp(-q*42.)*1.3)*spl.w;}
        c*=expo;
        float q=length(d*vec2(asp,1.)*vec2(.8,1.));
        c*=1.-vig*smoothstep(.28,1.05,q);
        c=aces(c*.82);
        float l=dot(c,vec3(.25,.65,.1));
        vec3 sh=mix(vec3(-.012,.010,.012),vec3(.004,-.006,.022),rage);
        c+=sh*(1.-l)*(1.-l);
        {float dk=0.;if(uKeep>.01){float dm=max(c.r,max(c.g,c.b));dk=uKeep*smoothstep(.45,.70,(dm-min(c.r,min(c.g,c.b)))/(dm+1e-3))*smoothstep(.10,.30,dm)*min(1.,smoothstep(.03,.14,(c.b-c.g)/(dm+1e-3))+smoothstep(.45,.75,(c.r-max(c.g,c.b))/(dm+1e-3)));}c=mix(vec3(l),c,1.1-desat*(1.-dk*.85));}
        c=mix(c,c*vec3(1.06,1.,.92)+vec3(.01,.004,0.),warm);
        c=mix(c,vec3(.62,.02,.03)*(.35+l),danger*smoothstep(.32,.95,q));
        if(ink>.002){float q=max(smoothstep(.20,.30,l),hm);vec3 k=mix(vec3(1.,.90,.93),vec3(.035,.0,.012),q);k=mix(k,vec3(.80,.0,.06),smoothstep(.62,.80,l)*(1.-hm));c=mix(c,k,ink);}
        c=mix(c,flash.rgb,flash.a);
        // 明滅ならし: 直前までの明るさ(x)から急に外れたぶん(y)だけを抑える。ゆっくりした変化はそのまま通す
        if(gk<.999){vec2 z=texture2D(gh,vUv).rg;c*=mix(clamp((z.x+(z.y-z.x)*gk+.012)/(z.y+.012),.4,1.6),1.,hm*.35);}
        c=pow(max(c,0.),vec3(1./2.2));
        c+=(h(vUv*vec2(1931.,1177.)+fract(time)*7.)-.5)*.022;
        gl_FragColor=vec4(c*(1.-fade),1.);}`, this.u);
    this.gdM = mat(`varying vec2 vUv;uniform sampler2D t,o;uniform vec2 px;uniform float a;
      void main(){float l=0.;for(int j=0;j<4;j++)for(int i=0;i<4;i++){vec3 c=texture2D(t,vUv+(vec2(float(i),float(j))-1.5)*px).rgb;l+=pow(max(dot(c,vec3(.2126,.7152,.0722)),0.),2.2);}l/=16.;gl_FragColor=vec4(mix(texture2D(o,vUv).r,l,a),l,0.,1.);}`, { t: { value: null }, o: { value: null }, px: { value: new THREE.Vector2(1 / 160, 1 / 90) }, a: { value: 1 } });
    { const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false }; this.gA = new THREE.WebGLRenderTarget(160, 90, o); this.gH = [0, 1].map(() => new THREE.WebGLRenderTarget(40, 22, o)); this.gN = 1; this.guard = 1; this.dt = 1 / 60; }
    this.mips = [];
    const S = this.su = { t: { value: null }, asp: { value: 1.78 }, k: { value: 0 }, cr: { value: 0 }, c0: { value: new THREE.Vector2() }, cB: { value: new THREE.Color() }, sd: { value: 1 }, n: { value: 5 }, px: { value: .001 } };
    this.shM = mat(`varying vec2 vUv;uniform sampler2D t;uniform float asp,k,cr,sd,n,px;uniform vec2 c0;uniform vec3 cB;
      vec2 h2(vec2 p){p+=sd;vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.xx+a.yz)*a.zy);}
      void main(){vec2 p=(vUv-.5)*vec2(asp,1.);if(cr<=0.){gl_FragColor=vec4(texture2D(t,vUv).rgb,1.);return;}
        // 飛び散るほど手前へ広がる
        vec2 v=p-c0;float e=k*k*.55+k*.45;v/=1.+e*1.5;v.y+=e*e*.16;vec2 q=c0+v;
        vec2 g=q*n,ip=floor(g),f=fract(g);vec2 mg=vec2(0.),mr=vec2(0.);float md=9.;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 o=vec2(float(i),float(j)),r=o+.1+.8*h2(ip+o)-f;float d=dot(r,r);if(d<md){md=d;mr=r;mg=o;}}
        float bd=9.;for(int j=-2;j<=2;j++)for(int i=-2;i<=2;i++){vec2 o=mg+vec2(float(i),float(j)),r=o+.1+.8*h2(ip+o)-f;if(dot(mr-r,mr-r)>1e-5)bd=min(bd,dot(.5*(mr+r),normalize(r-mr)));}
        vec2 rn=h2(ip+mg+41.);vec2 cc=q+mr/n;float dist=length(cc-c0);
        float d=clamp(k*1.7-rn.x*.40-dist*.22,0.,1.);
        // 破片ごとに回り、縮み、傾いて光る
        float a=(rn.y-.5)*2.6*d,c=cos(a),s=sin(a);vec2 w=q-cc,z=mat2(c,s,-s,c)*w*(1.+d*.5)+cc+(rn-.5)*.05*cr;
        float ed=bd/n,lim=d*.085,m=smoothstep(lim-px,lim+px,ed)*(1.-smoothstep(.72,1.,d))*(1.-.78*smoothstep(.06,.46,k));
        vec2 u=z/vec2(asp,1.)+.5;vec3 col=vec3(texture2D(t,u+vec2(.004,0.)*cr).r,texture2D(t,u).g,texture2D(t,u-vec2(.004,0.)*cr).b);
        float gl=pow(max(0.,sin(rn.x*31.+d*7.+(w.x+w.y)*6.)),10.);col=col*(1.+(rn.y-.5)*.5*cr)+gl*cB*.55*cr;
        float ln=1.-smoothstep(px*.8,px*2.6,ed-lim);float hr=exp(-(ed-lim)*70.);col=mix(col,vec3(1.,.97,.98),ln*cr*.9);col+=cB*hr*.5*cr;
        float ap=k<=0.?1.:m;ap=max(ap,(1.-step(.001,k)));gl_FragColor=vec4(col,ap);}`, S, { transparent: true });
    // カットイン: 人物だけを別に描いた絵を、斜めの帯に収めて画面へ重ねる
    const C = this.cu = { T: { value: null }, N: { value: null }, asp: { value: 1.78 }, tm: { value: 0 }, op: { value: 0 }, rv: { value: 0 }, ex: { value: 0 }, hgt: { value: .24 }, cy: { value: 0 }, ang: { value: .16 }, dk: { value: .5 }, px: { value: .001 }, fl: { value: 0 }, gl: { value: 0 }, pt: { value: 0 }, sw: { value: -9 }, gp: { value: new THREE.Vector2() }, fc: { value: new THREE.Vector2(-.3, 0) }, nc: { value: new THREE.Vector4(.4, 0, .4, .2) }, cA: { value: new THREE.Color() }, cB: { value: new THREE.Color() } };
    this.cutM = new THREE.ShaderMaterial({ vertexShader: VS, uniforms: C, transparent: true, depthTest: false, depthWrite: false, fragmentShader: `varying vec2 vUv;uniform sampler2D T,N;uniform float asp,tm,op,rv,ex,hgt,cy,ang,dk,px,fl,gl,pt,sw;uniform vec2 gp,fc;uniform vec4 nc;uniform vec3 cA,cB;${NOISE}
      vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
      vec4 ch(vec2 q){vec2 u=vec2(q.x/(asp*1.15)+.5,q.y/.72+.5);if(u.x<.001||u.x>.999||u.y<.001||u.y>.999)return vec4(0.);vec4 t=texture2D(T,u);return vec4(t.rgb,smoothstep(.03,.34,t.a));}
      // 流れる花びら
      float petal(vec2 q,float n,float sp,float s0){vec2 g=q*n;g.x+=tm*sp*n;float r0=floor(g.y);g.x+=fract(sin(r0*17.3+s0)*43.7)*9.;vec2 id=floor(g),f=fract(g)-.5;float r=fract(sin(dot(id,vec2(12.98,78.23))+s0)*4375.5),r1=fract(r*57.3);if(r<.42)return 0.;f-=(vec2(r1,fract(r*91.7))-.5)*.36;float a=r*6.28+tm*(2.+r1*5.)*(r1>.5?1.:-1.),c=cos(a),s=sin(a);f=mat2(c,s,-s,c)*f;f.x*=1.+1.6*abs(sin(tm*(3.+r1*4.)+r*9.));float w=.13*(1.-pow(abs(f.y+.02)/.26,2.))+.02*step(.12,f.y)*abs(f.x)*9.;return smoothstep(.02,-.02,abs(f.x)-w)*step(abs(f.y),.25);}
      void main(){vec2 p=(vUv-.5)*vec2(asp,1.)-vec2(0.,cy);
        vec2 sn=vec2(.829,.559);float sd=dot(p,sn);p-=vec2(-sn.y,sn.x)*sign(sd)*ex*ex*1.5;
        float c=cos(ang),s=sin(ang);vec2 q=vec2(c*p.x+s*p.y,-s*p.x+c*p.y);
        float h=hgt*op*(1.+.20*q.x/asp)+(vn(vec2(q.x*11.+tm*5.,3.))-.5)*.010*op,ay=abs(q.y);
        float w=smoothstep((rv*1.5-.75)*asp+.05,(rv*1.5-.75)*asp-.05,q.x),in1=smoothstep(h+px,h-px,ay)*w;
        float st=vn(vec2(q.x*1.5-tm*9.,q.y*52.)),s2=vn(vec2(q.x*.7-tm*17.,q.y*120.+7.)),s3=vn(vec2(q.x*3.-tm*4.,q.y*9.));
        float g=clamp(.5+.5*q.x/asp*1.7,0.,1.);vec3 b=mix(cA*.85,cA*.16,g)*(.55+.5*st+.35*s3);b+=cB*(pow(st,8.)*.9+pow(s2,8.)*1.5)*(1.-.5*pt);
        vec2 fd=(q-fc)*vec2(1.,1.25);b+=cB*.55*exp(-dot(fd,fd)*11.);
        if(pt>.01){float an=atan(fd.y,fd.x),ry=vn(vec2(an*7.,tm*2.2)),r2=vn(vec2(an*19.+3.,tm*4.));b+=cB*pow(ry*r2,2.2)*3.4*smoothstep(.04,.30,length(fd))*pt;b=mix(b,mix(cB,vec3(1.),.35),petal(q,9.,1.5,3.)*.75*pt);b=mix(b,mix(cB,vec3(1.),.55),petal(q+.31,5.6,2.3,11.)*.85*pt);}
        // 残像 → 縁の光 → 本体
        b=mix(b,mix(cA,cB,.35),ch(q+vec2(.085,-.004)).a*.38);b=mix(b,mix(cA,cB,.75),ch(q+vec2(.040,-.002)).a*.55);
        float o=0.,o2=0.;for(int i=0;i<10;i++){float a=float(i)*.6283;vec2 e=vec2(cos(a),sin(a));o=max(o,ch(q+e*.0042).a);o2+=ch(q+e*.020).a;}
        b+=cB*o2*.075;b=mix(b,vec3(1.,.97,.98),o);
        vec4 k=ch(q);vec3 kc=pow(aces(max(k.rgb,0.)*1.02),vec3(1./2.2));kc=mix(vec3(dot(kc,vec3(.3,.6,.1))),kc,1.12);b=mix(b,kc,k.a);
        // 閃き
        vec2 z=q-gp;float fr=exp(-abs(z.y)*150.)*exp(-abs(z.x)*5.)+exp(-abs(z.x)*150.)*exp(-abs(z.y)*13.)+exp(-dot(z,z)*900.);b+=vec3(1.,.93,.95)*fr*gl*1.6;
        // 書き文字
        vec2 t=(q-nc.xy)/nc.zw*.5+.5;if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){vec4 n=texture2D(N,t);b=mix(b,cA*.10,n.g*.92);float gs=exp(-pow((q.x+q.y*.5-sw)*9.,2.));b=mix(b,mix(vec3(1.),cB,.35*pt*(1.-gs)),n.r);b+=vec3(1.,.9,.95)*n.g*gs*.8;}
        if(pt>.01){vec2 z2=mat2(.8,.6,-.6,.8)*q;b=mix(b,mix(cA,cB,.8),petal(z2+.7,2.5,3.4,23.)*.55*pt*(1.-.9*k.a));}
        b=mix(b,vec3(1.),fl);
        // 帯の縁
        float e1=smoothstep(.0052,.0022,abs(ay-h)),e3=smoothstep(.0034,.0014,abs(ay-h-.016));b=mix(b,vec3(1.),e1);
        float a=max(in1,e1*w);vec3 col=mix(vec3(.02,.0,.012),b,a);float al=max(a,dk*op*(1.-ex));
        // 帯の外: 並走する細い帯と、流れる光の筋
        if(pt>.01){float od=ay-h,ou=1.-a;for(int i=0;i<3;i++){float fi=float(i),c1=.040+fi*.034,hw=.0085-fi*.0022,m=smoothstep(hw+px,hw-px,abs(od-c1))*w*step(.18,vn(vec2(q.x*(2.+fi)+tm*(9.+fi*5.)*(q.y>0.?1.:-1.),fi*7.)));col=mix(col,mix(cB,cA,fi*.3),m*ou*pt);al=max(al,m*ou*pt*op*.95);}float lf=pow(vn(vec2(q.x*.9-tm*14.,q.y*70.)),9.)*1.3*op*w*pt;col+=mix(cB,vec3(1.),.3)*lf*ou;al=max(al,min(.9,lf)*ou);float pf=petal(q+.13,4.2,2.7,31.)*op*w*pt;col=mix(col,cB,pf*ou);al=max(al,pf*ou*.9);}
        col=mix(col,cB,e3*w*(1.-a));al=max(al,e3*w*.95);
        float sl=smoothstep(0.,.10,ex)*(1.-ex);col=mix(col,vec3(1.),clamp(exp(-abs(sd)*70.)*sl*1.6,0.,1.));al=max(al,clamp(exp(-abs(sd)*70.)*sl*1.6,0.,1.));
        gl_FragColor=vec4(col,al);}` });
  }
  // 画面が割れて飛び散る。いま映っている絵を写し取り、破片にして次の場面へ重ねる
  shatter(o = {}) { this.sh = { t: 0, d: o.d || .7, hold: o.hold || 0, k: o.k || 1, grab: 1 }; const u = this.su; u.c0.value.set(o.x || 0, o.y || 0); u.cB.value.set(o.c || '#ff8fb2').convertLinearToSRGB(); u.sd.value = (o.sd || 1) * 7.3; u.n.value = o.n || 5; }
  glass(dt) { const q = this.sh; if (!q || q.grab) return; q.t += dt; if (q.t >= q.hold + q.d) this.sh = null; }
  // 一枚絵を人物の代わりに置く。c: 帯の中心に来る絵の点(px) / z: 1px の大きさ / fx: 横の位置。仕上げの色変換を先に打ち消し、絵の色を保つ
  cutPic(a, c, z, fx) {
    if (!this.pcS) { const U = this.pcU = { m: { value: null }, b: { value: new THREE.Vector4() }, o: { value: new THREE.Vector3() }, r: { value: new THREE.Vector2() } }; const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `varying vec2 u;uniform sampler2D m;uniform vec4 b;uniform vec3 o;uniform vec2 r;
      vec3 inv(vec3 d){vec3 y=pow(clamp(d,0.,.992),vec3(2.2)),a=2.51-2.43*y,e=.03-.59*y,c=-.14*y;return (-e+sqrt(max(e*e-4.*a*c,0.)))/(2.*a)/1.02;}
      void main(){vec2 p=(u-.5)*r/o.z,k=vec2(o.x+p.x,o.y-p.y),t=(k-b.xy)/(b.zw-b.xy);t.y=1.-t.y;vec4 c=texture2D(m,clamp(t,.001,.999));if(t.x<0.||t.x>1.||t.y<0.||t.y>1.)c.a=0.;vec3 z=mix(vec3(dot(c.rgb,vec3(.3,.6,.1))),c.rgb,.94);gl_FragColor=vec4(inv(clamp((z-.03)*1.05,0.,1.)),c.a*.31+.03*step(.004,c.a));}` })); q.frustumCulled = false; this.pcS = new THREE.Scene(); this.pcS.add(q); this.pcC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); }
    const U = this.pcU, as = this.u.asp.value; U.m.value = a.t; U.b.value.set(...a.b); U.r.value.set(as * 1.15, .72); U.o.value.set(c[0] - fx / z, c[1], z); this.cutScene(this.pcS, this.pcC);
  }
  // cam: 人物を写すカメラ
  cutScene(scene, cam) {
    const r = this.r, w = Math.min(3200, Math.round(this.w * .95)) | 0, h = Math.max(2, Math.round(w / (this.u.asp.value * 1.15 / .72))) | 0; if (!this.cutT || this.cutW !== w || this.cutH !== h) { this.cutT && this.cutT.dispose(); this.cutT = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.s ? 4 : 0 }); this.cutW = w; this.cutH = h; }
    const c = r.getClearColor(new THREE.Color()), a = r.getClearAlpha(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; r.setClearColor(0x000000, 0); r.autoClear = true; r.setRenderTarget(this.cutT); r.clear(); r.render(scene, cam); r.setClearColor(c, a); r.shadowMap.autoUpdate = au; this.cu.T.value = this.cutT.texture; this.cu.asp.value = this.u.asp.value; this.cu.px.value = 1.2 / this.h;
  }
  setSize(w, h, samples) {
    if (this.w === w && this.h === h && this.s === samples) return;
    this.w = w; this.h = h; this.s = samples;
    this.scene && this.scene.dispose(); this.mips.forEach(m => m.dispose()); this.rayT && this.rayT.dispose(); this.st && this.st.forEach(x => x.dispose());
    const o = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
    this.scene = new THREE.WebGLRenderTarget(w, h, { ...o, depthBuffer: true, samples });
    if (this.sten) this.scene.stencilBuffer = true; // 型ぬき(ここねの髪ごしのまつげ)を使う人が出ている間だけ
    this.mips = []; let mw = w, mh = h;
    for (let i = 0; i < 6; i++) { mw = Math.max(2, mw >> 1); mh = Math.max(2, mh >> 1); this.mips.push(new THREE.WebGLRenderTarget(mw, mh, o)); }
    this.rayT = new THREE.WebGLRenderTarget(this.mips[1].width, this.mips[1].height, o);
    this.st = [0, 1].map(() => new THREE.WebGLRenderTarget(this.mips[1].width, this.mips[2].height, o)); this.u.asp.value = w / h;
  }
  // 光の筋・横の光・防御の絵は、使うまで描かれない。使い始めに画面が止まらないよう、先に作っておく
  ready() { const q = quad.material; this.r.setRenderTarget(this.rayT); for (const m of [this.ray, this.stk, this.gdM, this.comp]) if (m) { quad.material = m; this.r.compile(qs, qc); } quad.material = q; this.r.setRenderTarget(null); }
  pass(m, target) { quad.material = m; this.r.setRenderTarget(target); this.r.render(qs, qc); }
  render(scene, cam) {
    const r = this.r, M = this.mips; if (this.cutCam && !this.cutHold) this.cutScene(scene, this.cutCam); r.autoClear = true;
    r.setRenderTarget(this.scene); r.render(scene, cam);
    r.shadowMap.autoUpdate = false;
    this.pre.uniforms.t.value = this.scene.texture; this.pre.uniforms.px.value.set(1 / this.w, 1 / this.h); this.pass(this.pre, M[0]);
    for (let i = 1; i < M.length; i++) { this.down.uniforms.t.value = M[i - 1].texture; this.down.uniforms.px.value.set(1 / M[i - 1].width, 1 / M[i - 1].height); this.pass(this.down, M[i]); }
    if (this.u.rays.value > .01) { this.ray.uniforms.t.value = M[1].texture; this.pass(this.ray, this.rayT); }
    if (this.u.streak.value > .01) { const q = this.stk.uniforms; q.px.value.set(1 / this.st[0].width, 1 / this.st[0].height); q.t.value = M[1].texture; q.k.value = 2; this.pass(this.stk, this.st[0]); q.t.value = this.st[0].texture; q.k.value = 11; this.pass(this.stk, this.st[1]); }
    r.autoClear = false;
    for (let i = M.length - 1; i > 0; i--) { this.up.uniforms.t.value = M[i].texture; this.up.uniforms.px.value.set(1 / M[i].width, 1 / M[i].height); this.up.uniforms.k.value = .92; this.pass(this.up, M[i - 1]); }
    r.autoClear = true;
    this.u.t.value = this.scene.texture; this.u.b.value = M[0].texture; this.u.g.value = this.rayT.texture; this.u.s.value = this.st[1].texture; this.u.m5.value = M[5].texture;
    const sh = this.sh; let out = null; if (sh && sh.grab) { if (!this.glT || this.glT.width !== this.w || this.glT.height !== this.h) { this.glT && this.glT.dispose(); this.glT = new THREE.WebGLRenderTarget(this.w, this.h, { depthBuffer: false }); } out = this.glT; }
    if (this.guard < .999) { const g = this.gdM.uniforms, [p, n] = this.gH; r.autoClear = true; this.u.gk.value = 1; this.pass(this.comp, this.gA); g.t.value = this.gA.texture; g.o.value = p.texture; g.a.value = this.gN ? 1 : 1 - Math.exp(-5 * clamp(this.dt, .001, .1)); this.gN = 0; this.pass(this.gdM, n); this.gH.reverse(); this.u.gh.value = n.texture; } else this.gN = 1; this.u.gk.value = this.guard;
    this.pass(this.comp, out); if (this.cutCam) { r.autoClear = false; this.pass(this.cutM, out); r.autoClear = true; }
    if (sh) { const u = this.su; u.t.value = this.glT.texture; u.asp.value = this.u.asp.value; u.px.value = 1 / this.h; if (sh.grab) { sh.grab = 0; u.cr.value = 0; u.k.value = 0; } else { u.cr.value = clamp(sh.t / .03 + .4) * sh.k; u.k.value = clamp((sh.t - sh.hold) / sh.d); } r.autoClear = false; this.pass(this.shM, null); r.autoClear = true; }
    r.shadowMap.autoUpdate = true;
  }
};
}
