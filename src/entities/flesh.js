// Da, mắt, tóc, vải của người: ảnh da thật + vân da phóng to, nắng xuyên qua da, sợi tóc bắt sáng hai lớp, vải có sợi dệt.
import * as THREE from 'three';
import { patch } from '../gfx/globals.js';
import { WATER_Y } from '../world/layout.js';
const VERT = [['#include <common>', /* glsl */`#include <common>
 attribute vec4 aS,aB,aO,aM; uniform vec4 uMor; flat varying vec3 vK; varying vec4 vB; varying vec3 vU;`], ['#include <begin_vertex>', /* glsl */`#include <begin_vertex>
 transformed+=(aB.xyz*uMor.x+aO.xyz*uMor.y+aM.xyz*uMor.z)*uMor.w; vK=vec3(aS.xy,aS.w); vB=vec4(position,aB.w); vU=vec3(uv,aS.z/255.);`]];
const HEAD = /* glsl */`precision highp sampler2DArray; uniform sampler2DArray uPS,uPG; flat varying vec3 vK; varying vec4 vB; varying vec3 vU;
float jit(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*fract(uFrame*.0625)*16.,vec2(.06711056,.00583715)))); }
float grow(vec2 x,vec2 y){ return 1.+clamp(log2(max(length(x),length(y))*1024.)*.30,0.,1.6); }`;
/** Mật độ ảnh từng món đồ: một đơn vị uv dài bao nhiêu mét (do bộ dựng đo). */
const GD = [2.33, 2.2, 1.89, 1.76, 1.85, 1.85, 1.6, 1.24, 0.41, 0.42, 0.55];
export function fleshMat(u) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, side: THREE.DoubleSide }); m.defines = { STANDARD: '', SUNCAP: '' }; return patch(m, 'flesh', (s) => {
    Object.assign(s.uniforms, u); for (const [a, b] of VERT) s.vertexShader = s.vertexShader.replace(a, b);
    s.fragmentShader = s.fragmentShader.replace('void main() {', /* glsl */`${HEAD}
uniform sampler2DArray uCloth; uniform vec3 uCol[12],uEyeL,uEyeR,uIris; uniform vec2 uGaze; uniform float uGone,uAge,uBlush,uId,uSkin,uEyeS,uHan,uFlip,uSelfK,uSelfR,uLip,uBw[6]; uniform vec4 uBk; uniform vec3 uStitch,uSoak; uniform float uSubK; uniform highp sampler2DShadow uSelf; uniform mat4 uSelfM;
const float GD[11]=float[11](${GD.map((v) => v.toFixed(3)).join(',')});
#define TAG(f) (uId+(f))
#undef SBIAS
#define SBIAS (-.0007*uSelfK)
#define SELF selfCol(cWP,cWN,sss,hr)
// bóng nét của chính người này: da có viền đỏ hồng ở mép bóng vì nắng thấm qua da
vec3 selfCol(vec3 p,vec3 n,float sss,float hr){ if(uSelfK<.5||uLite>.5) return vec3(1.); float o=hr>0.?.013:.0035+.004*(1.-max(dot(n,uSunDir),0.)); vec4 q=uSelfM*vec4(p+n*o+uSunDir*o,1.); vec2 qe=abs(fract(q.xy*2.)-.5); float s=0.,a=jit()*6.2832,R=uSelfR*max(.13,max(sss*.62,hr*.35)); for(int i=0;i<16;i++){ float r=sqrt((float(i)+.5)*.0625),t=a+float(i)*2.39996; s+=texture(uSelf,vec3(q.xy+vec2(cos(t),sin(t))*r*R,q.z)); } s*=.0625; s=mix(s,1.,smoothstep(.44,.485,max(qe.x,qe.y))); return mix(vec3(s),pow(vec3(s),vec3(.70,1.,1.08)),sss); }
// một chữ số bảy vạch
float seg(vec2 p,vec2 a,vec2 b){ vec2 d=b-a; float t=clamp(dot(p-a,d)/dot(d,d),0.,1.); return smoothstep(.115,.075,length(p-a-d*t)); }
float digit(vec2 p,int n){ int m=n==0?119:n==1?36:n==2?93:n==3?109:n==4?46:n==5?107:n==6?123:n==7?37:n==8?127:111; float s=0.; const vec2 A=vec2(-.32,.62),B=vec2(.32,.62),C=vec2(-.32,0.),D=vec2(.32,0.),E=vec2(-.32,-.62),F=vec2(.32,-.62);
 if((m&1)>0) s=max(s,seg(p,A,B)); if((m&2)>0) s=max(s,seg(p,A,C)); if((m&4)>0) s=max(s,seg(p,B,D)); if((m&8)>0) s=max(s,seg(p,C,D)); if((m&16)>0) s=max(s,seg(p,C,E)); if((m&32)>0) s=max(s,seg(p,D,F)); if((m&64)>0) s=max(s,seg(p,E,F)); return s; }
// lông mày mọc từng sợi: đầu mày dựng, thân nằm ngả, đuôi thưa dần
float browHair(vec2 q,float a,float n,vec2 dx,vec2 dy){ vec2 m=vec2(q.x-q.y*a,.30+q.y*.02); vec2 k=vec2(1./(.0125*8.),1.); float c=5.+n; return textureGrad(uPG,vec3((c+.06+.88*fract(m.x/.0125))/8.,m.y+n*.07,12.),vec2((dx.x-dx.y*a)*k.x,0.)*.7,vec2((dy.x-dy.y*a)*k.x,0.)*.7).a; }
float brow(vec3 p,out float hh){ hh=0.; vec2 x=vec2(abs(p.x),p.y); float s=(x.x-uBw[0])/(uBw[4]-uBw[0]); if(s<-.12||s>1.08) return 0.; float m=(uBw[2]-uBw[0])/(uBw[4]-uBw[0]), l0=(s-m)*(s-1.)/m, l1=s*(s-1.)/(m*(m-1.)), l2=s*(s-m)/(1.-m); float y=uBw[1]*l0+uBw[3]*l1+uBw[5]*l2+uBk.z*.001+uBk.w*.001*(s-.35); float th=uBk.x*.001*(.86+.26*smoothstep(0.,.35,s))*(1.-.74*smoothstep(.42,1.02,s)), t=(x.y-y)/th; if(abs(t)>1.7) return 0.;
 vec2 q=vec2(x.x,x.y-y), dx=dFdx(q), dy=dFdy(q); float a=mix(.25,2.6,smoothstep(-.02,.45,s)); a=mix(a,-2.4,smoothstep(.15,1.,t)*smoothstep(.15,.5,s)*.75); float wb=textureLod(uNoise,x*vec2(61.,83.),0.).r-.5; a+=wb*1.3; float h1=browHair(q+wb*.0011,a,0.,dx,dy), h2=browHair(q+vec2(.0043,.0011),a*.72+.25,1.,dx,dy), h3=browHair(q+vec2(.0091,-.0007),a*1.25,2.,dx,dy);
 float e=1.-smoothstep(.55,1.05,abs(t+(h1-.5)*.35)); e*=smoothstep(-.10,.10,s+(h2-.5)*.06)*(1.-smoothstep(.90,1.06,s)); float w=max(length(dx),length(dy)), far=smoothstep(.0003,.0011,w); hh=mix(clamp(h1*.75+h2*.65+h3*.45,0.,1.),.78,far); return e*uBk.y*mix(.30+.95*hh,1.,far*.6)*(1.-.35*smoothstep(.75,1.,s)); }
mat3 tanFrame(vec3 N,vec2 uv){ vec3 a=dFdx(-vViewPosition),b=dFdy(-vViewPosition); vec2 x=dFdx(uv),y=dFdy(uv); vec3 p=cross(b,N),q=cross(N,a); vec3 T=p*x.x+q*y.x,B=p*x.y+q*y.y; float d=max(dot(T,T),dot(B,B)); float k=d<=0.?0.:inversesqrt(d); return mat3(T*k,B*k,N); }
void main() {`).replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
 float dip=0.; if(uSubK>.5){ dip=${WATER_Y.toFixed(3)}+.012-(cameraPosition+vFogV*mat3(viewMatrix)).y; if(dip<0.) discard; }
 int sl=int(vK.x+.5), fl=int(vK.z+.5); float ao=clamp(vB.w,0.,1.), nd=length(vFogV), jt=jit(), hr=0., kR=.8, kM=0., kF=.04, sss=0., fuzz=0., thin=0., hB=.5, eye=0.; vec2 tx=dFdx(vU.xy), ty=dFdy(vU.xy); vec3 c=uCol[sl], kE=vec3(0.), dn=vec3(0.);
 if(sl==0){
  if(fl==4){ c=vec3(.74,.69,.60)*ao; kR=.25; }
  else { vec4 t=textureGrad(uPS,vec3(vU.xy,uSkin),tx,ty); float lu=dot(t.rgb,vec3(.3,.59,.11)), lip=fl==1?smoothstep(1.75,2.7,t.r/max(t.g,.01))*step(abs(vB.x),.034)*step(vB.y,uEyeL.y-.045):0.; vec3 ch=t.rgb/max(lu,.02); ch=mix(vec3(1.33,.895,.665),ch,fl==1?mix(.50,.72,lip):.30); c=mix(vec3(lu),ch*mix(lu,.52,fl==1?.22*(1.-lip):.10),.80-.24*lip*uLip); c=mix(c,c*1.16,lip*uLip)*uCol[0]; sss=fl==1?1.:.5; float hg=(t.a-.627)*2.;
   if(fl==2||fl==3){ c*=vec3(.42,.24,.22); kR=.35; sss=0.; }
   else { float sc=vU.z; if(sc>.01){ float st=textureLod(uNoise,vec2(atan(vB.x,vB.z)*3.,vB.y*9.),0.).b; c=mix(c,uCol[4]*(.38+.35*st),smoothstep(.05,.75,sc+(st-.5)*.35)*.92); sss=1.-sc; }
    float q=fl==1?11.:26., dd=smoothstep(3.4,.6,nd); vec2 pu=vU.xy*q; vec4 p=textureGrad(uPG,vec3(pu,uAge>.5?14.:13.),tx*q,ty*q); dn.xy=(p.xy*2.-1.)*(.42+.25*uAge)*dd; float mt=textureLod(uNoise,vB.xy*vec2(2.3,1.7)+vB.z*1.9,0.).r-.5; c*=1.+(p.z-.45)*.20*dd+hg*.34; c*=vec3(1.)+mt*vec3(.07,.12,.13);
    float ck=0.; if(fl==1){ vec3 d=vec3(abs(vB.x)-(uEyeL.x+.012),vB.y-(uEyeL.y-.034),0.)*vec3(1.,1.25,0.); ck=exp(-dot(d,d)*2600.)*step(uEyeL.z-.055,vB.z); c*=mix(vec3(1.),vec3(1.06,.87,.84),ck*(.25+.75*uBlush)); thin=smoothstep(.062,.074,abs(vB.x))*smoothstep(.055,.03,abs(vB.y-uEyeL.y+.012))*smoothstep(uEyeL.z-.055,uEyeL.z-.085,vB.z)*(1.-sc); }
    float bh=0., bw=fl==1&&vB.z>uEyeL.z-.02?clamp(brow(vB.xyz,bh),0.,1.):0.; if(bw>0.){ c=mix(c,(uCol[4]*1.15+.004)*(.75+.5*bh),bw*.93); sss*=1.-bw*.8; }
    kR=clamp(.58-hg*.38+.12*(1.-p.z)*dd-mt*.14+.05*uAge-.16*lip,.36,.82); kF=.024; } } }
 else if(sl==8){ vec3 ec=vB.x>0.?uEyeL:uEyeR, e=normalize(vB.xyz-ec), g=normalize(vec3(uGaze,1.)), gx=normalize(vec3(g.z,0.,-g.x)), gy=cross(g,gx); vec2 p=vec2(dot(e,gx),dot(e,gy)); float r=length(p), a=atan(p.y,p.x), RI=.470;
  float f1=textureLod(uNoise,vec2(a*1.2732,r*.30),0.).b, f2=textureLod(uNoise,vec2(a*3.8197,r*.75),0.).r, w=max(fwidth(r),1e-4); vec3 ir=uIris*(.40+1.35*(f1*.6+f2*.4))*mix(1.35,.62,smoothstep(RI*.35,RI*.98,r)); ir=mix(ir,ir*vec3(1.35,1.1,.8),smoothstep(.10,.0,abs(r-RI*.45))*.45); ir*=mix(.22,1.,smoothstep(RI,RI*.80,r)); ir*=.75+.5*smoothstep(.25,-.35,p.y);
  float vn=textureLod(uNoise,e.xy*vec2(2.1,3.3)+vB.x*3.,0.).b; vec3 wh=mix(vec3(.80,.76,.72),vec3(.70,.44,.38),smoothstep(.55,1.,abs(e.x))*.34+smoothstep(.64,.82,vn)*.08); wh*=1.-.34*smoothstep(.50,1.,length(e.xy)); c=mix(wh,ir,smoothstep(RI+.03+w,RI-.03-w,r)); c*=mix(1.,.012,smoothstep(.185+w,.155-w,r)); c*=mix(1.,.46,smoothstep(.08,.56,e.y))*mix(1.,.80,smoothstep(-.35,-.6,e.y)); kR=.045; kF=.03; ao=mix(1.,.62,smoothstep(.2,.65,e.y)); eye=1.; }
 else if(fl>=8){ vec4 h=textureGrad(uPG,vec3(vU.xy,fl<10?11.:12.),tx*.6,ty*.6); float cv=h.a*grow(tx,ty)*(fl==8?1.05:fl==9?(vB.y<uEyeL.y-.002?.30:.80)*mix(1.,.82,uLip):smoothstep(0.,.13,vU.y+(h.z-.45)*.12)); if(cv<mix(.42,.03+.94*jt,fl<10?1.:.74)) discard; hB=h.z;
  if(fl<10){ c=fl==9?vec3(.014,.011,.010):(uCol[4]+.006)*(.8+h.z*.6); kR=.75; kF=.02; } else { c=uCol[4]*mix(.42,1.62,h.z)*(.80+.40*fract(vU.z*7.31)); c=mix(c,c*vec3(1.25,1.08,.92),smoothstep(.55,1.,vU.y)*.35); dn.x=(h.x*2.-1.)*.55; hr=1.; kR=1.; kF=0.; } }
 else if(sl==9){ vec2 p=(vU.xy-vec2(.5))*vec2(3.4,2.75)*uFlip; float n=clamp(floor(uHan+.0001),0.,99.); int d1=int(n/10.),d0=int(n)-d1*10; float s=max(digit(p-vec2(-.47,.05),d1),digit(p-vec2(.47,.05),d0)); float fr=fract(uHan), bar=step(abs(p.y+1.08),.07)*step(p.x,-1.35+2.7*fr)*step(-1.35,p.x); float px=smoothstep(3.2,1.2,nd); s=mix(.32,s,px); float rm=uHan<1.?.55+.45*sin(uTime*7.):1.; vec3 hc=mix(vec3(1.,.13,.10),uCol[9],smoothstep(.9,1.1,uHan)); c=vec3(.006); kE=hc*(s*2.6+bar*1.2+.035)*rm*mix(1.,.55,uNight); kR=.06; }
 else if(sl==10){ kM=.9; c*=.8+.3*texture2D(uNoise,vB.xy*4.).r; kR=.34; }
 else { float l=1.; if(vK.y<200.){ vec4 g=textureGrad(uPG,vec3(vU.xy,vK.y),tx,ty); dn.xy=(g.xy*2.-1.)*1.2; l=g.z*1.992; c*=mix(l,l*l,.45); float st=clamp((1.-g.a)*1.28,0.,1.); c=mix(c,uStitch,st*.8); }
  kR=.9; fuzz=1.; if(fl>0){ float q=vK.y<200.?GD[int(vK.y+.5)]/.15:.16/.15; q*=fl==4?.55:1.; vec4 d=textureGrad(uCloth,vec3(vU.xy*q,float(fl-1)),tx*q,ty*q); float fd=smoothstep(7.,1.2,nd); dn.xy+=(d.xy*2.-1.)*fd*(fl==6?.55:.75); c*=mix(1.,d.z*1.992,.35+.45*fd); }
  if(fl==6||sl==3){ fuzz=0.; kR=clamp(.62-.22*(l-1.),.3,.8); } else if(sl==7){ fuzz=0.; kR=.55; }
  float dt=smoothstep(.50,.78,texture2D(uNoise,vB.xz*1.3+vB.y*.9).r)*.16+smoothstep(.42,.02,vB.y)*.30; c=mix(c,vec3(.15,.125,.085)*(.6+.4*l),dt); c=mix(vec3(dot(c,vec3(.3,.59,.11))),c,.84); }
 // ướt: vải sẫm và bóng hơn, sợi dệt ngậm nước; da đọng giọt; tóc bết lại
 float wt=0.; if(uSoak.x>.004){ float wn=textureLod(uNoise,vB.xz*2.1+vB.y*1.7,0.).r-.5; wt=uSoak.x*smoothstep(uSoak.y+.05,uSoak.y-.05,vB.y+wn*.06); if(hr>0.||fl==8){ wt=uSoak.z; c*=mix(1.,.50,wt); } else if(sss>0.){ float dp=textureLod(uNoise,vU.xy*31.,0.).b; kR=mix(kR,.30-.12*smoothstep(.58,.70,dp),wt*.85); c*=mix(1.,.90,wt); kF=mix(kF,.034,wt); } else if(sl!=8&&sl!=9&&sl!=10){ wt=clamp(wt*1.25-(.5+wn)*.25*(1.-uSoak.x),0.,1.); c*=mix(vec3(1.),vec3(.33,.36,.39),wt); float fo=textureLod(uNoise,vec2(vB.x*1.9+vB.z*1.3,vB.y*.62),0.).r-.5, fo2=textureLod(uNoise,vec2(vB.x*1.9+vB.z*1.3+.03,vB.y*.62),0.).r-.5; dn.x+=(fo-fo2)*5.*wt; c*=1.+fo*.5*wt; kR=mix(kR,.42+.24*(.5+wn),wt); kF=mix(kF,.034,wt); fuzz*=1.-wt; dn.xy*=mix(1.,.62,wt); } }
 if(uGone>0.){ float n=texture2D(uNoise,vB.xy*2.7+vB.z).b*.6+texture2D(uNoise,vB.yz*7.).b*.4; float q=n-uGone*1.25+vB.y*.10; if(q<0.) discard; kE+=vec3(1.7,1.75,1.5)*smoothstep(.10,.0,q)*2.; }
 diffuseColor.rgb=max(c,0.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(kR,.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=kM;')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
 mat3 tf=mat3(1.); if(hr>0.||dn.x!=0.||dn.y!=0.){ tf=tanFrame(normal,vU.xy); normal=normalize(tf*vec3(dn.xy,sqrt(max(1.-dot(dn.xy,dn.xy),.12)))); }`)
      .replace('#include <lights_physical_fragment>', '#include <lights_physical_fragment>\n if(kM<.5) material.specularColor=vec3(kF);')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=kE;')
      .replace('#include <fog_fragment>', '#include <fog_fragment>\n if(uSubK>.5){ float a=exp(-max(dip,0.)*2.1); gl_FragColor=vec4(gl_FragColor.rgb*mix(vec3(.16,.42,.38),vec3(.82,.95,.92),exp(-max(dip,0.)*3.2))*a,a); }')
      .replace('#include <aomap_fragment>', /* glsl */`{ vec3 V=normalize(vViewPosition), P=diffuseColor.rgb*RECIPROCAL_PI; float nl=dot(normal,sunL), nv=max(dot(normal,V),0.);
  vec3 open=uSunLit*citySun(cWP,cWN);
  if(sss>0.){ vec3 w=vec3(.38,.19,.12), k=max((nl+w)/(1.+w),0.); k=k*k*(3.-2.*k)*.5+k*.5; vec3 ex=max(k-max(nl,0.),0.)*vec3(1.,.66,.55); reflectedLight.directDiffuse+=P*ex*mix(sunC,open*ao,.55)*sss; float bk=pow(max(dot(-V,sunL),0.),2.)*thin; reflectedLight.directDiffuse+=P*vec3(1.,.22,.10)*open*(bk*1.6+thin*.10*max(-nl,0.))*(1.-uNight*.92); reflectedLight.indirectDiffuse*=mix(vec3(1.),vec3(1.06,.99,.96),sss); }
  vec3 sheen=vec3(0.); if(hr>0.){ vec3 T=normalize(tf[1]+1e-5), H=normalize(sunL+V); float sh=(hB-.43)*.9; vec3 T1=normalize(T+normal*(.10+sh*.30)), T2=normalize(T-normal*(.06-sh*.35)); float h1=dot(T1,H),h2=dot(T2,H),tl=dot(T,sunL); float a1=pow(max(1.-h1*h1,0.),70.), a2=pow(max(1.-h2*h2,0.),11.), wl=clamp((nl+.45)/1.45,0.,1.), vis=smoothstep(-.35,.25,nl); vec3 dc=P*sqrt(max(1.-tl*tl,0.))*wl*1.15; reflectedLight.directDiffuse=mix(reflectedLight.directDiffuse,sunC*dc,.75); reflectedLight.directSpecular=sunC*vis*(vec3(.024,.025,.027)*a1*(1.+uSoak.z*1.8)+(diffuseColor.rgb*.62+.0015)*a2*.34); reflectedLight.directDiffuse+=sunC*P*2.2*pow(max(dot(-V,sunL),0.),5.); vec3 up=normalize((viewMatrix*vec4(.15,1.,.1,0.)).xyz); float h3=dot(T1,normalize(up+V)); reflectedLight.indirectSpecular=(uMidC*.5+uFogB*.2)*pow(max(1.-h3*h3,0.),22.)*(.009+diffuseColor.rgb*.16)*(1.-uNight*.8); float h4=dot(T2,V); float lk=smoothstep(.15,.95,hB*.75+.35*fract(vU.z*13.7)); sheen=(uMidC*.6+uFogB*.4)*pow(max(1.-h4*h4,0.),3.)*(.085+diffuseColor.rgb*1.6)*lk*lk*(.25+.75*nv)*(1.-uNight*.8); }
  if(eye>0.){ vec3 Rf=reflect(-V,normal), kd=normalize(vec3(-.30,.52,.80)); float g=smoothstep(.952,.985,dot(Rf,kd))+.35*smoothstep(.975,.992,dot(Rf,normalize(vec3(.34,.10,.93)))); reflectedLight.directSpecular*=.45; reflectedLight.indirectSpecular+=(uMidC*.55+uFogB*.45)*g*mix(.95,.5,uNight)*smoothstep(.25,.5,ao); }
  if(fuzz>0.){ float rm=pow(1.-nv,3.5); reflectedLight.indirectDiffuse+=reflectedLight.indirectDiffuse*rm*.55; reflectedLight.directDiffuse+=P*sunC*rm*.35*max(nl+.3,0.); }
  float A=ao; reflectedLight.indirectDiffuse*=mix(vec3(A),vec3(pow(A,.78),A,A),sss*.55); reflectedLight.indirectSpecular=reflectedLight.indirectSpecular*A*A+sheen*mix(.45,1.,A); reflectedLight.directSpecular*=smoothstep(0.,.45,A); reflectedLight.directDiffuse*=mix(.55,1.,smoothstep(.05,.55,A)); }`);
  });
}
export function fleshDepth(u) { const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); return patch(m, 'fleshD', (s) => { s.uniforms.uMor = u.uMor; for (const [a, b] of VERT) s.vertexShader = s.vertexShader.replace(a, b); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n precision highp sampler2DArray; uniform sampler2DArray uPG; flat varying vec3 vK; varying vec4 vB; varying vec3 vU;').replace('#include <alphatest_fragment>', 'if(vK.z>7.5){ if(texture(uPG,vec3(vU.xy,vK.z<9.5?11.:12.)).a<.45||fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<(vK.z<9.5?.55:.38)) discard; }'); }); }
