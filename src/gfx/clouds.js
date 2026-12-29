import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { G, GLSL_COMMON } from './globals.js';

const VS = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
/** Khối nhiễu 3 chiều lặp được: R bông mây, G gợn vừa, B sợi nhỏ. Card đồ họa tự sinh lúc tải. */
const NOISE = /* glsl */`varying vec2 vUv; uniform float z;
vec3 hs(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.xxy+p.yxx)*p.zyx); }
float wo(vec3 p,float n){ vec3 q=p*n, id=floor(q), f=fract(q); float d=1.; for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++)for(int k=-1;k<=1;k++){ vec3 o=vec3(i,j,k), r=o+hs(mod(id+o,n)+n)-f; d=min(d,dot(r,r)); } return 1.-sqrt(d); }
float gr(vec3 p,float n){ vec3 q=p*n, id=floor(q), f=fract(q), u=f*f*f*(f*(f*6.-15.)+10.); float r[8]; for(int k=0;k<8;k++){ vec3 o=vec3(k&1,(k>>1)&1,(k>>2)&1); r[k]=dot(hs(mod(id+o,n)+n*3.)*2.-1.,f-o); } return mix(mix(mix(r[0],r[1],u.x),mix(r[2],r[3],u.x),u.y),mix(mix(r[4],r[5],u.x),mix(r[6],r[7],u.x),u.y),u.z); }
void main(){ vec3 p=vec3(vUv,z); float pf=.5+.62*(gr(p,4.)+gr(p,8.)*.5+gr(p,16.)*.25); float w1=wo(p,4.)*.625+wo(p,8.)*.25+wo(p,16.)*.125, w2=wo(p,8.)*.625+wo(p,16.)*.25+wo(p,32.)*.125; float pw=clamp((pf-(w1-1.)*-.0-.0)*1.,0.,1.); pw=clamp(w1+pw*(1.-w1)*.0+ (pf-.5)*.75,0.,1.); gl_FragColor=vec4(pw,w1,w2,pf); }`;
/** Đi dọc tia nhìn xuyên tầng mây 1,1–3,1 km trên quả đất cong. Kết quả lưu vào ảnh nửa vòm trời: màu đã nhân sẵn, alpha là phần trời còn nhìn thấy. */
const MARCH = /* glsl */`precision highp sampler3D; varying vec2 vUv; uniform sampler3D uVol; uniform float uHi;
${GLSL_COMMON}
const float RE=6371., B=1.15, T=3.05;
float sh(float y,float R){ float b=RE*y; return -b+sqrt(b*b+R*R-RE*RE); }
bool gan(vec3 p,float h,float cv){ if(cv<.004||h<0.||h>1.) return false; vec4 n=textureLod(uVol,(p+vec3(uCld.x,0.,uCld.y))*vec3(.19,.23,.19),0.); float top=mix(.16,1.,smoothstep(.10,.95,cv)); return n.r*.72+n.g*.28+.10>1.-cv*smoothstep(0.,.07,h+.03)*smoothstep(top+.06,top*.35,h)*.86; }
float dens(vec3 p,float h,float cv,bool fine){ if(cv<.01) return 0.; vec3 q=(p+vec3(uCld.x,0.,uCld.y)); vec4 n=textureLod(uVol,q*vec3(.19,.23,.19),0.); float top=mix(.16,1.,smoothstep(.10,.95,cv)); float prof=smoothstep(0.,.07,h)*smoothstep(top,top*.35,h); float s=n.r*.72+n.g*.28; float d=clamp((s-(1.-cv*prof*.86))/max(cv*prof*.86,.05),0.,1.)*prof; if(d<=0.) return 0.; if(fine){ vec4 f=textureLod(uVol,q*vec3(.97,1.07,.97)+n.a*.12,0.); float e=mix(f.b,1.-f.b,smoothstep(.0,.25,h)*.0)*.75+textureLod(uVol,q*2.9,0.).b*.25; d=clamp((d-(1.-e)*.80*(1.-d*.55))/(1.-(1.-e)*.48),0.,1.); } return d; }
void main(){ float az=(vUv.x-.5)*6.2831853, y=vUv.y*vUv.y; float c=sqrt(max(1.-y*y,0.)); vec3 rd=vec3(sin(az)*c,y,-cos(az)*c); float y1=max(y,.004); float t0=sh(y1,RE+B), t1=sh(y1,RE+T); t1=min(t1,t0+15.);
  float mu=dot(rd,uSunDir); vec3 L=uSunDir; float hi=smoothstep(.10,.45,uSunDir.y)*(1.-uNight), lu=dot(uSunLit,vec3(.25,.6,.15));
  // nắng trưa trắng, nắng chiều hồng cam; bóng mây ăn màu trời nên xám xanh
  vec3 sun=mix(uSunLit*mix(vec3(1.,.90,1.10),vec3(1.),uNight),lu*vec3(1.03,1.,.95),hi*.72)*mix(.100,.075,uNight), amT=mix(uMidC,uZenC,.25); amT=mix(vec3(dot(amT,vec3(.25,.6,.15))),amT,.55)*1.05+uFogA*.10; vec3 amB=(uFogA*.25+uSunLit*.012)*mix(vec3(1.),vec3(.90,.98,1.12),1.-uNight);
  float j=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))), D=(t1-t0)/60., s0=D*.25, Tr=1., dm=0., wm=0.; vec3 S=vec3(0.); float t=t0+D*j; bool in_=false; int miss=0;
  // bước dài khi trời trống, chạm mây thì lùi lại đi bước ngắn: mép mây mịn mà không tốn thêm
  for(int i=0;i<230;i++){ if(t>t1) break; vec3 p=rd*t; float h=(length(p+vec3(0.,RE,0.))-RE-B)/(T-B); float cv=cldCover(p.xz);
    if(!in_){ if(gan(p,h,cv)){ in_=true; miss=0; t=max(t0,t-D+s0*j); } else t+=D; continue; }
    float d=dens(p,h,cv,true); if(d<=.002){ if(++miss>9){ in_=false; t+=D*.5; } else t+=s0; continue; } miss=0;
    float od=0., s=.055; vec3 q=p; for(int k=0;k<6;k++){ q+=L*s; float hq=(length(q+vec3(0.,RE,0.))-RE-B)/(T-B); if(hq>1.) break; od+=dens(q,hq,cldCover(q.xz),k<2)*s; s*=1.75; }
    float ex=d*26., tau=od*26.; float e=0.,a=1.,b=1.,g=1.; for(int k=0;k<3;k++){ float g1=.72*g,g2=-.25*g; float ph=mix((1.-g2*g2)/pow(1.+g2*g2-2.*g2*mu,1.5),(1.-g1*g1)/pow(1.+g1*g1-2.*g1*mu,1.5),.38); e+=a*exp(-tau*b)*ph; a*=.55; b*=.30; g*=.55; }
    vec3 li=sun*e*(1.-.60*exp(-tau*3.-d*5.)*(1.-smoothstep(.2,1.,mu)*.8)); li/=1.+max(max(li.r,li.g)-.85,0.)*.55; li+=mix(amB,amT,smoothstep(.0,.75,h))*(.45+.55*exp(-d*3.)); // nắng nén mềm: sát mặt trời vẫn còn khối, không cháy phẳng
    float st=exp(-ex*s0); S+=Tr*li*(1.-st); dm+=t*Tr*(1.-st); wm+=Tr*(1.-st); Tr*=st; if(Tr<.012){ Tr=0.; break; } t+=s0; }
  // tầng mây tơ mỏng trên cao
  if(uHi>.5){ float tc=sh(y1,RE+8.2); vec2 q=rd.xz*tc+uCld.xy*2.4; vec2 w=vec2(texture2D(uNoise,q*.011).r,texture2D(uNoise,q*.011+.5).g)-.5; vec2 u=mat2(.86,.5,-.5,.86)*(q+w*16.); float f=texture2D(uNoise,u*vec2(.012,.052)).r*.55+texture2D(uNoise,u*vec2(.037,.19)).g*.30+texture2D(uNoise,u*vec2(.11,.43)).b*.15; float cc=smoothstep(.47,.80,f)*smoothstep(.40,.66,texture2D(uNoise,q*.0052+.3).g)*.42; float f1=.06+.22*pow(max(mu,0.),6.); vec3 k=uSunLit*(.070+f1*.30)+amT*.5; S+=Tr*k*cc; Tr*=1.-cc; dm+=tc*.6*cc*.2; wm+=cc*.2; }
  float dist=dm/max(wm,1e-4), fg=1.-exp(-dist*.030); fg=max(fg,smoothstep(.075,.0,y)); S=mix(S,atmoColor(normalize(vec3(rd.x,.02,rd.z)))*(1.-Tr),fg); float low=smoothstep(.0,.030,y); gl_FragColor=vec4(max(S*low,0.),mix(1.,Tr,low)); }`;

/** Mây khối: ảnh vòm trời vẽ rải từng ô mỗi khung hình, hai ảnh kề nhau hoà vào nhau nên mây trôi và đổi nắng rất mượt. */
export class Clouds {
  constructor(r, W = 2560, H = 704) {
    this.r = r; const S = 96, v = (this.vol = new THREE.WebGL3DRenderTarget(S, S, S, { type: THREE.UnsignedByteType, format: THREE.RGBAFormat, depthBuffer: false })); v.texture.wrapS = v.texture.wrapT = v.texture.wrapR = THREE.RepeatWrapping; v.texture.minFilter = v.texture.magFilter = THREE.LinearFilter; v.texture.generateMipmaps = false;
    const old = r.getRenderTarget(), q = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: NOISE, uniforms: { z: { value: 0 } }, depthTest: false, depthWrite: false })); for (let i = 0; i < S; i++) { q.material.uniforms.z.value = (i + 0.5) / S; r.setRenderTarget(v, i); q.render(r); } r.setRenderTarget(old); q.material.dispose();
    this.quad = new FullScreenQuad(new THREE.ShaderMaterial({ vertexShader: VS, fragmentShader: MARCH, uniforms: { ...G, uVol: { value: v.texture }, uHi: { value: 1 } }, depthTest: false, depthWrite: false, blending: THREE.NoBlending })); this.off = new THREE.Vector2(3.1, 7.7); this.cols = 20; this.rows = 8; this.make(W, H);
  }
  make(W, H) { this.p?.forEach((t) => t.dispose()); this.W = W; this.H = H; this.p = [0, 1, 2].map(() => { const t = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }); t.texture.wrapS = THREE.RepeatWrapping; return t; }); this.k = 0; this.ready = false; }
  /** Đổi cỡ ảnh vòm trời theo mức đồ họa; trả về true thì phải vẽ lại trời ngay. */
  size(W, H) { if (W === this.W && H === this.H) return false; this.make(W, H); return true; }
  tile(k) { const { W, H, cols, rows } = this, t = this.p[2], x = k % cols, y = (k / cols) | 0, w = W / cols, h = H / rows; t.scissorTest = true; t.scissor.set(Math.floor(x * w), Math.floor(y * h), Math.ceil(w), Math.ceil(h)); this.r.setRenderTarget(t); this.quad.render(this.r); }
  swap() { const [a, b, c] = this.p; this.p = [b, c, a]; G.uCl0.value = this.p[0].texture; G.uCl1.value = this.p[1].texture; this.k = 0; }
  /** force: vẽ lại toàn bộ ngay (đổi giờ đột ngột). */
  update(dt, force, n = 1) {
    this.off.x += dt * 0.0062; this.off.y += dt * 0.0036; G.uCld.value.x = this.off.x; G.uCld.value.y = this.off.y; const r = this.r, old = r.getRenderTarget(), ac = r.autoClear; r.autoClear = false; const N = this.cols * this.rows;
    if (force || !this.ready) { this.k = 0; for (let i = 0; i < N; i++) this.tile(i); this.swap(); [this.p[0], this.p[1]] = [this.p[1], this.p[0]]; G.uCl0.value = this.p[0].texture; G.uCl1.value = this.p[0].texture; this.hold = true; G.uCld1.value = 0; this.ready = true; }
    else { while (n-- > 0) { this.tile(this.k++); if (this.k >= N) { if (this.hold) { this.hold = false; const [a, b, c] = this.p; this.p = [a, c, b]; G.uCl0.value = a.texture; G.uCl1.value = c.texture; this.k = 0; } else this.swap(); } } G.uCld1.value = this.hold ? 0 : this.k / N; }
    r.setRenderTarget(old); r.autoClear = ac;
  }
}
