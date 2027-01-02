import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { G, GLSL_COMMON, MOVERS } from './globals.js';
import { clamp } from '../core/util.js';

const VS = `varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }`;
const mat = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: 'varying vec2 vUv;\n' + frag, uniforms, depthTest: false, depthWrite: false, fog: false });
const V2 = () => ({ value: new THREE.Vector2() }), M4 = () => ({ value: new THREE.Matrix4() }), T = () => ({ value: null }), F1 = (v = 0) => ({ value: v });

/** Bốn mức đồ họa. pi: độ phân giải dựng cảnh, po: độ phân giải ảnh ra sau khi dồn nhiều khung hình. Khi máy yếu chỉ pi co lại nên mắt không thấy đổi. */
export const QUALITY = {
  low: { name: 'Thấp', cloud: [1536, 416], self: 0, tex: 512, pi: 0.7, po: 1, shadow: 1024, refl: 0, ao: false, vol: 0, detail: 0, grass: 0.3, lod: 0.55, bloom: 5 },
  medium: { name: 'Vừa', cloud: [2048, 576], self: 512, tex: 512, pi: 0.85, po: 1.25, shadow: 1536, refl: 0.4, ao: true, vol: 6, detail: 1, grass: 0.6, lod: 0.8, bloom: 6 },
  high: { name: 'Cao', cloud: [2560, 704], self: 1024, tex: 1024, pi: 1, po: 1.5, shadow: 2048, refl: 0.45, ao: true, vol: 8, detail: 1, grass: 1, lod: 1, bloom: 6 },
  ultra: { name: 'Siêu đẹp', cloud: [3600, 992], self: 1536, tex: 1024, pi: 1.5, po: 2, shadow: 4096, refl: 0.6, ao: true, vol: 14, detail: 1, grass: 1, lod: 1.6, bloom: 7 },
};
const LIN = 'uniform float near,far; float lin(float d){ return near*far/(far-d*(far-near)); }\n', IGN = 'uniform float uFrame; float ign(vec2 p){ return fract(52.9829189*fract(dot(p+5.588238*uFrame,vec2(.06711056,.00583715)))); }\n';
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; }, JIT = Array.from({ length: 24 }, (_, i) => [halton(i + 1, 2) - 0.5, halton(i + 1, 3) - 0.5]);

/** Chuỗi dựng hình: gương nước → cảnh (rung nhẹ theo khung) → bóng kẽ + bóng tiếp xúc → nắng xuyên sương → ghép → dồn khung hình → quầng sáng → màu phim. */
export class Pipeline {
  constructor(renderer, scene, camera) {
    this.r = renderer; this.scene = scene; this.camera = camera; this.quad = new FullScreenQuad(); this.scale = 1; this.w = this.h = this.ow = this.oh = 1; this.planeY = 0; this.frame = 0; this.fresh = 1;
    /** hurt: viền tối khi bị thương, fade: 0..1 tối dần, gray: bạc màu, exposure: hệ số phơi sáng thêm. */
    this.fx = { hurt: 0, exposure: 1, fade: 0, gray: 0 };
    this.reflCam = new THREE.PerspectiveCamera(); this.reflCam.layers.set(1);
    // ảnh đã dồn nằm trong không gian nén c/(1+max): trung bình ở đó nên đốm chói không nhấp nháy
    this.mPre = mat(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 s=vec3(0.); for(int i=-1;i<=1;i+=2)for(int j=-1;j<=1;j+=2) s+=texture2D(t,vUv+vec2(i,j)*px).rgb; s*=.25; gl_FragColor=vec4(s/max(1.-max(s.r,max(s.g,s.b)),.016),1.); }`, { t: T(), px: V2() });
    this.mDown = mat(`uniform sampler2D t; uniform vec2 px; void main(){ vec3 c=texture2D(t,vUv).rgb*.25;
      c+=(texture2D(t,vUv+px*vec2(1.,1.)).rgb+texture2D(t,vUv+px*vec2(-1.,1.)).rgb+texture2D(t,vUv+px*vec2(1.,-1.)).rgb+texture2D(t,vUv-px).rgb)*.125;
      c+=(texture2D(t,vUv+px*vec2(2.,0.)).rgb+texture2D(t,vUv-px*vec2(2.,0.)).rgb+texture2D(t,vUv+px*vec2(0.,2.)).rgb+texture2D(t,vUv-px*vec2(0.,2.)).rgb)*.0625; gl_FragColor=vec4(c,1.); }`, { t: T(), px: V2() });
    this.mUp = mat(`uniform sampler2D t; uniform vec2 px; uniform float k; vec3 S(float x,float y){return texture2D(t,vUv+vec2(x,y)*px).rgb;} void main(){
      vec3 c=S(0.,0.)*4.+(S(-1.,0.)+S(1.,0.)+S(0.,1.)+S(0.,-1.))*2.+S(-1.,-1.)+S(1.,-1.)+S(-1.,1.)+S(1.,1.); gl_FragColor=vec4(c/16.,k); }`, { t: T(), px: V2(), k: F1(0.6) });
    Object.assign(this.mUp, { transparent: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor });

    // Bóng kẽ hai cỡ và bóng tiếp xúc: chỗ vật chạm đất, khe lá, mái hiên… những bóng quá nhỏ mà bản đồ bóng nắng bỏ sót
    this.mAO = mat(/* glsl */`uniform sampler2D tD; uniform vec2 px; uniform float asp, fov; uniform vec3 sunV; ${LIN}${IGN}
      vec3 P(vec2 u){ float z=lin(texture2D(tD,u).r); return vec3((u*2.-1.)*vec2(asp,1.)*fov*z,-z); }
      void main(){ float d0=texture2D(tD,vUv).r; if(d0>.99999){gl_FragColor=vec4(1.);return;}
        vec3 p=P(vUv); float z=-p.z; if(z>260.){gl_FragColor=vec4(1.,1.,z,1.);return;}
        vec3 r1=P(vUv+vec2(px.x,0.))-p, r2=p-P(vUv-vec2(px.x,0.)), u1=P(vUv+vec2(0.,px.y))-p, u2=p-P(vUv-vec2(0.,px.y));
        vec3 n=normalize(cross(abs(r1.z)<abs(r2.z)?r1:r2, abs(u1.z)<abs(u2.z)?u1:u2)); float j=ign(gl_FragCoord.xy), a=j*6.2832, j2=fract(j*7.31+.37);
        float o1=0.,o2=0.; float R1=clamp(z*.020,.20,1.3), R2=clamp(z*.075,1.3,5.5);
        for(int i=0;i<9;i++){ bool big=i>=4; float R=big?R2:R1; float f=big?(float(i-4)+j2)/5.:(float(i)+j2)/4.; float an=a+float(i)*2.4; vec2 o=vec2(cos(an),sin(an))*sqrt(f)*R/z/fov*vec2(1./asp,1.)*.5;
          vec3 v=P(vUv+o)-p; float l=dot(v,v); float c=max(dot(v,n)-.0016*z,0.)/sqrt(l+1e-4)*smoothstep(R*R*1.8,0.,l); if(big)o2+=c; else o1+=c; }
        float cs=1.; float nl=dot(n,sunV); if(z<70.&&nl>.02){ float S=clamp(z*.022,.16,1.3); vec3 q0=p+n*(.004+z*.0011);
          for(int i=0;i<9;i++){ float t=(float(i)+j2)/9.; t*=t; vec3 q=q0+sunV*S*t; vec2 u=q.xy/(-q.z)/fov*vec2(1./asp,1.)*.5+.5; if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) break; float dz=-q.z-lin(texture2D(tD,u).r); if(dz>.004+z*.0011&&dz<.10+z*.016){ cs=smoothstep(.55,1.,t)*.8; break; } }
          cs=mix(cs,1.,smoothstep(40.,70.,z)); }
        gl_FragColor=vec4(clamp(1.-o1/4.*1.45,0.,1.)*clamp(1.-o2/5.*1.65,0.,1.),cs,z,1.); }`,
      { tD: T(), px: V2(), near: F1(), far: F1(), asp: F1(1), fov: F1(1), sunV: { value: new THREE.Vector3() }, uFrame: G.uFrame });

    // Nắng xuyên sương thật: đi dọc tia nhìn, hỏi bản đồ bóng của cả thành phố xem chỗ đó có nắng không
    this.mVol = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, fog: false, defines: { N: 8 }, uniforms: { ...G, tD: T(), ipv: M4(), near: F1(), far: F1(), k: F1(1) }, vertexShader: VS, fragmentShader: /* glsl */`
      varying vec2 vUv; uniform sampler2D tD; uniform mat4 ipv; uniform float near,far,k;
      ${GLSL_COMMON}
      void main(){ float d=texture2D(tD,vUv).r; vec4 q=ipv*vec4(vUv*2.-1.,d*2.-1.,1.); vec3 v=q.xyz/q.w-cameraPosition; float L=length(v); vec3 rd=v/L; L=min(L,230.);
        float j=fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFrame,vec2(.06711056,.00583715)))), s=max(dot(rd,uSunDir),0.); float ph=.021+.26*pow(s,6.)+.95*pow(s,30.);
        vec3 sum=vec3(0.), sl=vec3(0.); float pt=0.; for(int i=0;i<N;i++){ float f=(float(i)+j)/float(N); float t=L*f*f; float dt=max(t-pt,.02); pt=t; vec3 p=cameraPosition+rd*t; if(p.y<-2.) break;
          float dn=exp(-max(p.y,0.)*.021)*(.55+.9*texture2D(uNoise,p.xz*.006+vec2(uTime*.0011,p.y*.01)).r); vec2 e=abs(cityUV(p.xz)-.5); float lit=smoothstep(-1.4,1.4,p.y-textureLod(uSunMap,cityUV(p.xz),0.).r); lit=max(lit,step(.49,max(e.x,e.y)));
          sl+=uSunLit*lit*ph*dn*dt*.00135;
          for(int a=0;a<4;a++){ vec4 q=uArena[a]; if(q.w<=.001||q.z<=.001) continue; vec3 l=vec3(q.x,5.,q.y)-p; sum+=vec3(1.,.90,.70)*q.w*dn*dt*.0020/(1.+dot(l,l)*.012); }
          if(uBeam.w>0.){ vec2 l=p.xz-uBeam.xz; sum+=vec3(1.,.78,.42)*uBeam.w*dt*.045*(1.-.88*uNight)/(1.+dot(l,l)*.25); } }
        sum+=sl/(1.+max(sl.r,sl.g)*.60); /* nén chỗ quá chói để trời quanh mặt trời còn màu */ gl_FragColor=vec4(max(sum,0.)*k,L); }` });

    // Ghép: bóng kẽ chỉ làm tối phần sáng trời, bóng tiếp xúc chỉ cắt phần nắng (tỉ lệ nắng nằm trong kênh alpha của cảnh)
    this.mMix = mat(/* glsl */`uniform sampler2D tS,tD,tA,tV; uniform vec2 apx,vpx; uniform float aoOn,volOn,night; ${LIN}
      void main(){ vec4 s=texture2D(tS,vUv); float d=texture2D(tD,vUv).r, z=lin(d); vec3 c=max(s.rgb,0.);
        if(aoOn>.5&&d<.99999){ vec2 g=vUv/apx-.5, b=floor(g), f=g-b; vec2 A=vec2(0.); float W=1e-4; for(int j=0;j<2;j++)for(int i=0;i<2;i++){ vec3 q=texture2D(tA,(b+vec2(i,j)+.5)*apx).rgb; float w=(i==0?1.-f.x:f.x)*(j==0?1.-f.y:f.y)+.12; w*=exp(-abs(q.b-z)/(z*.02+.02)); A+=q.rg*w; W+=w; } A/=W; if(W<.02) A=texture2D(tA,vUv).rg;
          float a=s.a, fr=clamp(fract(abs(a))/.96,0.,1.); float ao=mix(A.x,1.,smoothstep(150.,260.,z)); if(a>.985){ A.y=1.; ao=mix(ao,1.,.55); } if(a<16.&&abs(fract(max(a,0.))-.98)<.006){ A.y=1.; ao=1.; } c*=mix(ao,mix(1.,A.y,mix(1.,.5,night))*mix(1.,ao,.18),fr); }
        if(volOn>.5){ vec3 v=vec3(0.); float w=1e-4, L=min(z,230.); for(int i=0;i<5;i++){ vec2 o=i==0?vec2(0.):vec2(i==1||i==3?-1.:1.,i<3?-1.:1.)*.75; vec4 q=texture2D(tV,vUv+o*vpx); float k=exp(-abs(q.a-L)/(L*.15+.05))+1e-3; v+=q.rgb*k; w+=k; } c+=v/w; }
        gl_FragColor=vec4(c/(1.+max(c.r,max(c.g,c.b))),1.); }`, { tS: T(), tD: T(), tA: T(), tV: T(), apx: V2(), vpx: V2(), near: F1(), far: F1(), aoOn: F1(), volOn: F1(), night: G.uNight });

    // Dồn khung hình: mỗi khung cảnh lệch đi chưa tới một điểm ảnh, chiếu ngược về khung trước rồi trộn dần → nét như dựng gấp mấy lần độ phân giải
    this.mTAA = mat(/* glsl */`uniform sampler2D tC,tH,tD,tS; uniform vec2 isz,osz,jit; uniform mat4 ipv,ppv; uniform highp sampler2D tM; uniform float fresh;
      vec3 toY(vec3 c){ return vec3(dot(c,vec3(.25,.5,.25)),.5*(c.r-c.b),.5*c.g-.25*(c.r+c.b)); } vec3 toR(vec3 c){ float t=c.x-c.z; return vec3(t+c.y,c.x+c.z,t-c.y); }
      vec3 H(vec2 uv){ vec2 p=uv*osz, c=floor(p-.5)+.5, f=p-c; vec2 w0=f*(-.5+f*(1.-.5*f)), w1=1.+f*f*(-2.5+1.5*f), w2=f*(.5+f*(2.-1.5*f)), w3=f*f*(-.5+.5*f), w=w1+w2, a=(c-1.)/osz, b=(c+w2/w)/osz, e=(c+2.)/osz;
        vec4 s=vec4(texture2D(tH,vec2(b.x,a.y)).rgb,1.)*(w.x*w0.y)+vec4(texture2D(tH,vec2(a.x,b.y)).rgb,1.)*(w0.x*w.y)+vec4(texture2D(tH,b).rgb,1.)*(w.x*w.y)+vec4(texture2D(tH,vec2(e.x,b.y)).rgb,1.)*(w3.x*w.y)+vec4(texture2D(tH,vec2(b.x,e.y)).rgb,1.)*(w.x*w3.y); return max(s.rgb/s.w,0.); }
      void main(){ vec2 p=(vUv+jit)*isz; ivec2 c=ivec2(floor(p)), mx=ivec2(isz)-1; vec2 d0=vec2(c)+.5-p; vec3 m1=vec3(0.),m2=vec3(0.),cur=vec3(0.),lo=vec3(9.),hi=vec3(-9.); float W=0., zn=2.; ivec2 zc=c;
        for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){ ivec2 q=clamp(c+ivec2(i,j),ivec2(0),mx); vec3 s=toY(texelFetch(tC,q,0).rgb); vec2 d=d0+vec2(i,j); float w=exp(-2.1*dot(d,d)); cur+=s*w; W+=w; m1+=s; m2+=s*s; lo=min(lo,s); hi=max(hi,s); float z=texelFetch(tD,q,0).r; if(z<zn){ zn=z; zc=q; } }
        cur=clamp(cur/W,lo,hi); float a=texelFetch(tS,zc,0).a; int id=zn>.999995?0:int(floor(max(a,0.)));
        vec2 un=(vec2(zc)+.5)/isz-jit; vec4 h=ipv*vec4(un*2.-1.,zn*2.-1.,1.); vec3 wp=h.xyz/h.w; if(id>0&&id<41){ vec3 mv=vec3(0.); float ws=0.; for(int i=0;i<16;i++){ vec3 e=wp-texelFetch(tM,ivec2(i,id),0).xyz; float e2=dot(e,e), wt=1./(e2*e2+2e-5); mv+=texelFetch(tM,ivec2(i+16,id),0).xyz*wt; ws+=wt; } wp-=mv/ws; } vec4 q=ppv*vec4(wp,1.); vec2 vel=q.xy/q.w*.5+.5-un, pu=vUv+vel; float sp=length(vel*osz);
        m1/=9.; m2/=9.; vec3 sg=sqrt(max(m2-m1*m1,0.)); float ga=a<0.?1.15:mix(1.5,1.,clamp(sp*.35,0.,1.)); vec3 bl=max(lo,m1-ga*sg), bh=min(hi,m1+ga*sg); vec3 hy=toY(H(pu)); vec3 ce=.5*(bl+bh), ex=.5*(bh-bl)+6e-4, dv=(hy-ce)/ex; vec3 ad=abs(dv); float mu=max(ad.x,max(ad.y,ad.z)); vec3 hc=mu>1.?ce+(hy-ce)/mu:hy;
        vec2 dd=d0*osz/isz; float near1=exp(-1.6*dot(dd,dd)); float al=mix(.025,.115,near1)*(1.+clamp(sp*.25,0.,.9)); if(a<0.) al=max(al,.085); if(id>0) al=max(al,.10); al=mix(al,.35,smoothstep(1.6,5.,mu)*.35);
        if(fresh>.5||pu.x<0.||pu.y<0.||pu.x>1.||pu.y>1.) al=1.;
        gl_FragColor=vec4(max(toR(mix(hc,cur,al)),0.),1.); }`,
      { tC: T(), tH: T(), tD: T(), tS: T(), isz: V2(), osz: V2(), jit: V2(), ipv: M4(), ppv: M4(), tM: { value: (this.moves = Object.assign(new THREE.DataTexture(new Float32Array(32 * 41 * 4), 32, 41, THREE.RGBAFormat, THREE.FloatType), { needsUpdate: true })) }, fresh: F1(1) });

    this.mFinal = mat(/* glsl */ `
      uniform sampler2D t,tB; uniform float uTime,exposure,hurt,fade,gray,flare,night,sharp; uniform vec2 res,sun; uniform vec3 sunCol,grade;
      vec3 film(vec3 x){ float a=grade.x; const float P=1.,m=.20,ln=.42,c=1.30; float l0=(P-m)*ln/a, S0=m+l0, S1=m+a*l0, C2=a*P/(P-S1); vec3 w0=1.-smoothstep(0.,m,x), w2=step(m+l0,x), w1=1.-w0-w2; vec3 T=m*pow(max(x/m,0.),vec3(c)), SS=P-(P-S1)*exp(-C2*(x-S0)/P), L=m+a*(x-m); return T*w0+L*w1+SS*w2; }
      vec3 S(float x,float y){ return texture2D(t,vUv+vec2(x,y)/res).rgb; }
      void main(){ vec2 u=vUv, c=u-.5; float r2=dot(c,c);
        // làm nét có kìm: không để viền sáng tối quanh mép vật
        vec3 e=S(0.,0.), a=S(0.,-1.), b=S(-1.,0.), d=S(1.,0.), g=S(0.,1.); vec3 mn=min(min(a,b),min(d,g)), mx=max(max(a,b),max(d,g)); vec3 h1=min(mn,e)/(4.*mx+1e-4), h2=(1.-max(mx,e))/(4.*mn-4.); vec3 lb=max(-h1,h2); float k=max(-.1875,min(max(lb.r,max(lb.g,lb.b)),0.))*sharp; vec3 q=clamp((k*(a+b+d+g)+e)/(4.*k+1.),0.,1.);
        vec3 col=q/max(1.-max(q.r,max(q.g,q.b)),.016); vec3 bl=texture2D(tB,u).rgb; col=mix(col,bl,mix(.030,.085,night));
        if(flare>.001){ vec2 A=vec2(res.x/res.y,1.); vec2 D=(u-sun)*A; col+=sunCol*exp(-dot(D,D)*22.)*.10*flare; }
        // đường cong phim: vùng tối nén nhẹ, vùng giữa giữ nguyên tỉ lệ, chỗ chói ngả trắng dần như ảnh chụp
        col*=exposure*grade.z; float l=dot(col,vec3(.2126,.7152,.0722)); col=max(mix(vec3(l),col,grade.y*(1.-gray*.95)),0.); float pk=max(col.r,max(col.g,col.b)); col=mix(col,vec3(pk),smoothstep(.7,6.,pk)*.55); col=film(col); 
        col*=1.-smoothstep(.16,.75,r2)*.20; l=dot(col,vec3(.2126,.7152,.0722));
        col=mix(col,vec3(l)*vec3(.30,.35,.38),hurt*smoothstep(.02,.40,r2)); // bị thương: viền tối và nhạt màu, không dùng màu đỏ
        col*=1.-fade; col=pow(clamp(col,0.,1.),vec3(1./2.2));
        col+=(fract(sin(dot(gl_FragCoord.xy+mod(uTime,10.)*61.,vec2(12.9898,78.233)))*43758.5453)-.5)*.010; gl_FragColor=vec4(col,1.); }`,
      { t: T(), tB: T(), uTime: G.uTime, night: G.uNight, exposure: F1(1), hurt: F1(), fade: F1(), gray: F1(), flare: F1(), sharp: F1(0.6), res: V2(), sun: V2(), sunCol: { value: new THREE.Color() }, grade: { value: new THREE.Vector3(1.15, 1.05, 1.15) } }); this.mFinal.toneMapped = false;
    this.black = new THREE.DataTexture(new Uint8Array([0, 0, 0, 0]), 1, 1); this.black.needsUpdate = true;
  }

  setQuality(q) { this.q = q; this.scale = 1; if (q.vol && this.mVol.defines.N !== q.vol) { this.mVol.defines.N = q.vol; this.mVol.needsUpdate = true; } this.resize(); }

  resize() {
    const q = this.q, W = innerWidth, H = innerHeight, dpr = Math.min(devicePixelRatio || 1, 2), po = Math.min(q.po, dpr), pi = Math.max(0.45, Math.min(q.pi, po) * this.scale), w = Math.max(320, Math.round(W * pi)), h = Math.max(180, Math.round(H * pi)), ow = Math.max(w, Math.round(W * po)), oh = Math.max(h, Math.round(H * po));
    this.camera.aspect = W / H; this.camera.updateProjectionMatrix(); const hf = { type: THREE.HalfFloatType, depthBuffer: false, magFilter: THREE.LinearFilter, minFilter: THREE.LinearFilter }, nf = { ...hf, magFilter: THREE.NearestFilter, minFilter: THREE.NearestFilter }, RT = (a, b, o) => new THREE.WebGLRenderTarget(Math.max(2, Math.round(a)), Math.max(2, Math.round(b)), o);
    if (ow !== this.ow || oh !== this.oh || this.builtFor !== q) { this.ow = ow; this.oh = oh; this.r.setPixelRatio(1); this.r.setSize(ow, oh, false); this.r.domElement.style.width = '100%'; this.r.domElement.style.height = '100%'; this.free(this.hist, this.mips); this.hist = [RT(ow, oh, hf), RT(ow, oh, hf)]; this.mips = []; for (let i = 0, mw = ow, mh = oh; i < q.bloom; i++) this.mips.push(RT((mw = Math.max(2, mw >> 1)), (mh = Math.max(2, mh >> 1)), hf)); this.fresh = 1; this.w = 0; }
    if (w === this.w && h === this.h) return; this.w = w; this.h = h; this.builtFor = q; this.free(this.rtScene, this.comp, this.ao, this.vol, this.refl); this.ao = this.vol = this.refl = null;
    this.rtScene = RT(w, h, { ...nf, depthBuffer: true, depthTexture: new THREE.DepthTexture(w, h, THREE.UnsignedIntType) }); this.comp = RT(w, h, nf);
    if (q.ao) this.ao = RT(w / 2, h / 2, nf); if (q.vol) this.vol = RT(w / 4, h / 4, hf);
    if (q.refl) this.refl = RT(w * q.refl, h * q.refl, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); G.uRefl.value = this.refl ? this.refl.texture : this.black; G.uReflOn.value = this.refl ? 1 : 0;
  }
  free(...L) { for (const t of L.flat()) { t?.depthTexture?.dispose(); t?.dispose(); } }
  /** Đổi cảnh đột ngột: bỏ khung cũ để không bị bóng ma. */
  cut() { this.fresh = 1; }
  pass(m, target) { this.quad.material = m; this.r.setRenderTarget(target); this.quad.render(this.r); }

  /** Vận tốc từng khúc xương của mỗi người, để khử răng cưa bám đúng mặt, tay, chân đang chuyển động. */
  motion() {
    const L = MOVERS.list, A = this.moves.image.data; for (let i = 1; i < 41; i++) {
      const m = L[i], o = i * 128; if (!m) continue; const B = (m.anchors ??= ['Hips', 'Spine2', 'Neck', 'Head', 'Head', 'Head', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand', 'LeftLeg', 'LeftFoot', 'RightLeg', 'RightFoot'].map((n) => m.b[n]));
      for (let k = 0; k < 16; k++) { const e = B[k].matrixWorld.elements, q = o + k * 4; let x = e[12], y = e[13], z = e[14]; if (k === 4 || k === 5) { const c = k === 4 ? 4 : 8, s = (k === 4 ? 0.2 : 0.12) / Math.hypot(e[c], e[c + 1], e[c + 2]); x += e[c] * s; y += e[c + 1] * s; z += e[c + 2] * s; } const dx = x - A[q], dy = y - A[q + 1], dz = z - A[q + 2], ok = m.seen && dx * dx + dy * dy + dz * dz < 1; A[q] = x; A[q + 1] = y; A[q + 2] = z; A[q + 64] = ok ? dx : 0; A[q + 65] = ok ? dy : 0; A[q + 66] = ok ? dz : 0; } m.seen = true;
    } this.moves.needsUpdate = true;
  }
  /** Gương phẳng tại planeY: mặt đường đọng nước hoặc mặt kênh, tuỳ người chơi đang ở gần cái nào. */
  renderReflection() {
    const c = this.camera, v = this.reflCam, p = c.position, Y = this.planeY; if (p.y > 140 || p.y < Y + 0.05) { G.uReflOn.value = 0; return; } G.uReflOn.value = 1;
    _d.set(0, 0, -1).applyQuaternion(c.quaternion); _t.copy(p).add(_d); v.position.set(p.x, 2 * Y - p.y, p.z); v.up.set(0, 1, 0).applyQuaternion(c.quaternion); v.up.y *= -1; _t.y = 2 * Y - _t.y; v.lookAt(_t); v.near = c.near; v.far = 900; v.fov = c.fov; v.aspect = c.aspect; v.updateProjectionMatrix(); v.updateMatrixWorld();
    G.uReflMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    _pl.setFromNormalAndCoplanarPoint(_n.set(0, 1, 0), _o.set(0, Y + 0.03, 0)).applyMatrix4(v.matrixWorldInverse); _cp.set(_pl.normal.x, _pl.normal.y, _pl.normal.z, _pl.constant);
    const e = v.projectionMatrix.elements; _q.set((Math.sign(_cp.x) + e[8]) / e[0], (Math.sign(_cp.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); _cp.multiplyScalar(2 / _cp.dot(_q)); e[2] = _cp.x; e[6] = _cp.y; e[10] = _cp.z + 1; e[14] = _cp.w;
    const sm = this.r.shadowMap, au = sm.autoUpdate, tex = G.uRefl.value, dt = G.uDetail.value; sm.autoUpdate = false; G.uRefl.value = this.black; G.uDetail.value = 0; G.uLite.value = 1;
    this.r.setRenderTarget(this.refl); this.r.clear(); this.r.render(this.scene, v); G.uRefl.value = tex; G.uDetail.value = dt; G.uLite.value = 0; sm.autoUpdate = au;
  }

  render() {
    const { r, scene, camera, q, fx } = this, { w, h, ow, oh } = this; camera.updateMatrixWorld(); G.uDetail.value = q.detail; G.uFrame.value = this.frame = (this.frame + 1) % 64;
    const odd = this.frame & 1, alt = camera.position.y, jump = this.lastP.distanceToSquared(camera.position) > 225; this.lastP.copy(camera.position); if (jump) this.fresh = 1;
    // Gương và bóng đổ thay phiên nhau khi bay cao: mắt không nhận ra mà nhẹ hẳn
    if (this.refl && this.wantRefl !== false && (odd || jump)) this.renderReflection(); r.shadowMap.autoUpdate = alt < 40 || !odd || jump;
    // rung máy quay dưới một điểm ảnh rồi trả lại ngay sau khi vẽ
    const e = camera.projectionMatrix.elements, [jx, jy] = JIT[this.frame % JIT.length], ox = (jx * 2) / w, oy = (jy * 2) / h; _vp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); if (this.fresh) _pv.copy(_vp); _iv.copy(_vp).invert();
    e[8] += ox; e[9] += oy; this.under?.(w, h); r.setRenderTarget(this.rtScene); r.clear(); r.render(scene, camera); e[8] -= ox; e[9] -= oy; const S = this.rtScene.texture, D = this.rtScene.depthTexture, nr = camera.near, fr = camera.far;
    const X = this.mMix.uniforms; X.tS.value = S; X.tD.value = D; X.near.value = nr; X.far.value = fr; X.aoOn.value = this.ao ? 1 : 0; X.volOn.value = this.vol ? 1 : 0; X.tA.value = X.tV.value = this.black;
    if (this.ao) { const u = this.mAO.uniforms, a = this.ao; u.tD.value = D; u.px.value.set(1 / a.width, 1 / a.height); u.near.value = nr; u.far.value = fr; u.asp.value = camera.aspect; u.fov.value = Math.tan((camera.fov * Math.PI) / 360); u.sunV.value.copy(G.uSunDir.value).transformDirection(camera.matrixWorldInverse); this.pass(this.mAO, a); X.tA.value = a.texture; X.apx.value.set(1 / a.width, 1 / a.height); }
    if (this.vol) { const u = this.mVol.uniforms; u.tD.value = D; u.near.value = nr; u.far.value = fr; u.ipv.value.copy(_iv); u.cameraPosition = CAM; CAM.value.copy(camera.position); this.pass(this.mVol, this.vol); X.tV.value = this.vol.texture; X.vpx.value.set(1 / this.vol.width, 1 / this.vol.height); }
    this.pass(this.mMix, this.comp);
    { const u = this.mTAA.uniforms, [now, old] = this.hist; u.tC.value = this.comp.texture; u.tH.value = old.texture; u.tD.value = D; u.tS.value = S; u.isz.value.set(w, h); u.osz.value.set(ow, oh); u.jit.value.set(-ox / 2, -oy / 2); u.ipv.value.copy(_iv); u.ppv.value.copy(_pv); u.fresh.value = this.fresh;
      this.motion();
      this.pass(this.mTAA, now); this.hist = [old, now]; _pv.copy(_vp); this.fresh = 0; }
    const img = this.hist[1].texture; this.mPre.uniforms.t.value = img; this.mPre.uniforms.px.value.set(0.5 / this.mips[0].width, 0.5 / this.mips[0].height); this.pass(this.mPre, this.mips[0]);
    for (let i = 1; i < this.mips.length; i++) { const s = this.mips[i - 1]; this.mDown.uniforms.t.value = s.texture; this.mDown.uniforms.px.value.set(1 / s.width, 1 / s.height); this.pass(this.mDown, this.mips[i]); }
    const ac = r.autoClear; r.autoClear = false; for (let i = this.mips.length - 1; i > 0; i--) { const s = this.mips[i]; this.mUp.uniforms.t.value = s.texture; this.mUp.uniforms.px.value.set(1 / s.width, 1 / s.height); this.mUp.uniforms.k.value = 0.62; this.pass(this.mUp, this.mips[i - 1]); } r.autoClear = ac;
    _t.copy(camera.position).addScaledVector(G.uSunDir.value, 1000).project(camera); _d.set(0, 0, -1).applyQuaternion(camera.quaternion); const facing = clamp(_d.dot(G.uSunDir.value) * 1.6 - 0.2), F = this.mFinal.uniforms;
    F.t.value = img; F.tB.value = this.mips[0].texture; F.exposure.value = fx.exposure; F.hurt.value = fx.hurt; F.fade.value = fx.fade; F.gray.value = fx.gray; F.res.value.set(ow, oh); F.sun.value.set(_t.x * 0.5 + 0.5, _t.y * 0.5 + 0.5); F.sunCol.value.copy(G.uFogB.value); F.flare.value = this.flareVis * facing * (1 - G.uNight.value) * (Math.abs(_t.x) < 1.1 && Math.abs(_t.y) < 1.1 ? 1 : 0); this.pass(this.mFinal, null);
  }
  flareVis = 0; lastP = new THREE.Vector3(1e6, 0, 0);
}
const CAM = { value: new THREE.Vector3() }, _vp = new THREE.Matrix4(), _pv = new THREE.Matrix4(), _iv = new THREE.Matrix4();
const _d = new THREE.Vector3(), _t = new THREE.Vector3(), _n = new THREE.Vector3(), _o = new THREE.Vector3(), _pl = new THREE.Plane(), _cp = new THREE.Vector4(), _q = new THREE.Vector4();
