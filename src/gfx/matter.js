import * as THREE from 'three';
import { G, patch } from './globals.js';
import { SURF_GLSL } from './surface.js';

/** Loại bề mặt, ghi trong aM.x (×16). 0–8 cho đồ vật tạc sẵn, 9–15 cho nhà cửa. */
export const K = { matte: 0, paint: 1, rubber: 2, glass: 3, metal: 4, wood: 5, lamp: 6, card: 7, cloth: 8, grid: 9, concrete: 10, tile: 11, window: 12, roof: 13, kawara: 14, siding: 15 };

const VERT_PARS = `
 attribute vec4 aC, aM; varying vec4 vC; varying vec4 vM; varying vec3 vP, vWN; varying vec2 vQ; uniform float uTime;
 #ifdef ARCH
 attribute vec2 aQ;
 #endif
`;
const VERT = `
 #include <begin_vertex>
 { vC=vec4(pow(aC.rgb,vec3(2.2)),aC.a); vM=vec4(floor(aM.x*255./16.+.5),aM.yzw); vec4 w=vec4(transformed,1.); vec3 nn=normal;
 #ifdef USE_BATCHING
  w=batchingMatrix*w; nn=mat3(batchingMatrix)*nn;
 #endif
 #ifdef USE_INSTANCING
  w=instanceMatrix*w; nn=mat3(instanceMatrix)*nn;
 #endif
  w=modelMatrix*w; vP=w.xyz; vWN=normalize(mat3(modelMatrix)*nn);
 #ifdef ARCH
  vQ=aQ;
 #else
  vQ=vec2(0.);
 #endif
 }
`;

/** Hàm dùng chung cho nhà và đồ vật: rêu, bụi, vệt mưa, dây leo, phòng sau cửa kính. */
export const MATTER_GLSL = /* glsl */ `
float N1(vec2 p){ return texture2D(uNoise,p).r; } float N3(vec2 p){ return texture2D(uNoise,p).b; }
// Lá thường xuân thật phủ tường: bốn lớp lá chồng nhau, đầu lá rủ xuống; trả màu + độ cao, kèm độ nghiêng
vec4 leaves(vec2 p,vec2 dx,vec2 dy,out vec2 nn){ vec3 c=vec3(.013,.019,.008); float h=0.; nn=vec2(0.); for(int k=0;k<4;k++){ float fk=float(k), ro=.35+fk*1.13, S=4.6+fk*1.15; mat2 M=rot(ro); vec2 q=M*p*S+fk*vec2(3.37,7.71), id=floor(q); vec3 r=h23(id+fk*17.); if(r.x<.08) continue; mat2 Q=rot((r.z-.5)*1.9+3.14159-ro); float z=.82+.35*r.y; vec2 f=Q*(fract(q)-.5-(r.xy-.5)*.42)*z; vec2 l2; vec4 l=leafAt(f,Q*M*dx*S*z,Q*M*dy*S*z,floor(r.x*r.y*2.<.5?4.+r.z*3.99:r.y*7.99),l2); if(l.a>.5){ c=l.rgb*(.20+.10*fk+.12*r.z)*mix(vec3(1.12,.94,1.1),vec3(.80,.90,1.2),r.y); h=.2+fk*.25; nn=l2*Q*M; } else c*=1.-l.a*.8; } return vec4(c,h); }
// Phòng tối phía sau kính: hộp phòng giả, rèm, đồ đạc là vài mảng tối
vec3 room(vec2 uv, vec2 cell, vec3 rd, float seed){ vec3 v=vec3(rd.x,rd.y,max(rd.z,.08)); vec3 o=vec3(uv*2.-1.,0.); vec3 iv=1./v; vec3 t3=vec3((sign(v.x)-o.x)*iv.x,(sign(v.y)-o.y)*iv.y,1.7*iv.z); float t=min(t3.x,min(t3.y,t3.z)); vec3 p=o+v*t; float z=clamp(p.z/1.7,0.,1.); vec3 wall=mix(vec3(.42,.38,.31),vec3(.30,.36,.36),step(.5,seed)); vec3 c=t==t3.y?(v.y>0.?vec3(.46,.45,.42):vec3(.24,.18,.12)):wall; if(t==t3.z){ c*=.8; vec2 q=p.xy; c=mix(c,vec3(.10,.08,.06),step(abs(q.x-(seed-.5)),.34)*step(q.y,-.05)); } return c*(1.-z*.82)*(.55+.45*(1.-abs(p.x)))*.55; }
`;
const FRAG_PARS = `
 uniform float uQ; varying vec4 vC; varying vec4 vM; varying vec3 vP, vWN; varying vec2 vQ;
` + SURF_GLSL + MATTER_GLSL;
const FRAG_COLOR = /* glsl */ `
 #include <color_fragment>
 int kT=int(vM.x+.5); vec3 wN=normalize(vWN); vec3 cv=cameraPosition-vP; float cd=length(cv); float nearK=smoothstep(70.,18.,cd)*uDetail; float midK=smoothstep(260.,90.,cd);
 float kR=vM.y,kMt=vM.z,kG=0.,kAO=vC.a,bump=0.; vec3 kE=vec3(0.); bool wall=abs(wN.y)<.6; bool ax=abs(wN.x)>abs(wN.z); vec2 wp=ax?vec2(vP.z,vP.y):vec2(vP.x,vP.y); if(!wall) wp=vP.xz; vec3 col=vC.rgb; float ivy=0.; vec4 lf=vec4(0.); sJit=ignF();
 // chiếu ảnh quét theo ba trục; chỗ chéo thì mỗi điểm ảnh bốc thăm một trục rồi để bước dồn khung hình hoà lại
 vec3 aw=wN*wN; aw*=aw; aw/=aw.x+aw.y+aw.z; int aI=sJit<aw.x?0:sJit<aw.x+aw.z?2:1; vec3 P0=dFdx(vP),P1=dFdy(vP),sT,sV; vec2 sm,sx,sy; if(aI==0){ sm=vec2(vP.z,-vP.y); sx=vec2(P0.z,-P0.y); sy=vec2(P1.z,-P1.y); sT=vec3(0.,0.,1.); sV=vec3(0.,-1.,0.); } else if(aI==2){ sm=vec2(vP.x,-vP.y); sx=vec2(P0.x,-P0.y); sy=vec2(P1.x,-P1.y); sT=vec3(1.,0.,0.); sV=vec3(0.,-1.,0.); } else { sm=vP.xz; sx=P0.xz; sy=P1.xz; sT=vec3(1.,0.,0.); sV=vec3(0.,0.,1.); } vec2 tn=vec2(0.); SF q0; float bid=0.; bool tex=cd<170.&&uLite<.5;
 #ifdef USE_BATCHING_COLOR
  bid=fract(dot(vColor.rgb,vec3(13.13,57.71,29.37)));
 #endif
 #if !defined(ARCH)&&defined(USE_COLOR)
  if(kT==1) col*=vColor.rgb;
 #endif
 #ifdef USE_BATCHING_COLOR
  if(kT==11||kT==15||kT==1) col*=vColor.rgb;
  #ifdef ARCH
  if(kT==9&&vC.a<.5) col*=vColor.rgb;
  #endif
 #endif
 #ifdef ARCH
 bool isWin=kT==12; vec2 wuv=vec2(0.); float state=vM.w, seed=0.; vec2 cellId=vec2(0.);
 if(kT==9){ // mặt tiền nhìn xa: cửa sổ vẽ theo ô, khớp với bản dựng hình thật ở gần
  kAO=1.; vec2 f=fract(vQ); cellId=floor(vQ)+floor(vP.xz*.02+wN.xz*7.); vec2 fw=max(fwidth(vQ)*.75,1e-4); float mx=vM.y, si=vM.z, he=vM.w; float win=smoothstep(mx-fw.x,mx+fw.x,f.x)*smoothstep(1.-mx+fw.x,1.-mx-fw.x,f.x)*smoothstep(si-fw.y,si+fw.y,f.y)*smoothstep(he+fw.y,he-fw.y,f.y); float avg=(1.-2.*mx)*(he-si); win=mix(win,avg,smoothstep(.35,.9,max(fw.x,fw.y)));
  seed=h21(cellId); wuv=clamp((f-vec2(mx,si))/vec2(1.-2.*mx,he-si),0.,1.); kR=.8; kMt=0.; vec3 gcol=mix(vec3(.035,.05,.055),vec3(.09,.12,.125),h21(cellId+5.)); gcol*=.55+.6*smoothstep(1.,.6,wuv.y); col=mix(col*mix(1.,.86,step(f.y,.07)),gcol,win); kR=mix(.85,.12,win*step(.18,seed)); kAO=mix(1.,.85,win); if(vC.a<.5) kT=11; else kT=10; if(win>.5) kT=16; }
 if(isWin){ wuv=vQ; seed=vC.b; float cur=vC.r; vec3 T=ax?vec3(0.,0.,1.):vec3(1.,0.,0.); vec3 rd=-cv/cd; vec3 l=vec3(dot(rd,T),rd.y,max(dot(rd,-wN),.05)); float grime=N1(wp*.11+seed)*.6+N3(wp*vec2(.9,.25))*.5; float edge=smoothstep(.16,.0,min(min(wuv.x,1.-wuv.x),min(wuv.y,1.-wuv.y))); vec3 rm=cd<120.?room(wuv,vec2(0.),l,seed)*mix(1.,.05,uNight):vec3(.03); if(cur>.3){ float drop=step(1.-cur*.9,wuv.y); float fold=.75+.25*sin(wuv.x*46.+seed*20.); vec3 cc=mix(vec3(.62,.58,.50),vec3(.40,.48,.46),step(.5,seed))*fold*.6; float open=step(.62,seed)*step(.45,wuv.x); rm=mix(rm,cc*mix(1.,.08,uNight),(cur>.8?1.-open:drop)); }
  float dirt=clamp(grime*.7+edge*.55-.32,0.,1.); col=mix(vec3(.012,.018,.018),vec3(.24,.23,.18),dirt*.8); kE+=rm*(1.-dirt*.75)*(.18+.5*dot(uMidC,vec3(.33))+.10*dot(uSunLit,vec3(.33)))*(1.-uNight*.9); kR=mix(.05,.55,dirt); kMt=0.;
  if(state>.55){ vec2 q=wuv-vec2(.3+.4*seed,.45); float a=atan(q.y,q.x), r=length(q); float star=.16+.20*h11(floor(a*3.2+seed*9.))+.08*abs(fract(a*3.2+seed*9.)-.5); if(state>.85) star*=2.1; float hole=smoothstep(star+.01,star-.01,r); float crack=smoothstep(.02,.0,abs(fract(a*2.4+seed*5.)-.5)*r)*step(r,star*2.6); col=mix(col,vec3(.4),crack*.5); kE=mix(kE,rm*.5*(1.-uNight*.95),hole); col=mix(col,vec3(.004),hole); kR=mix(kR,.95,hole); } }
 #else
 bool isWin=false;
 #endif
 // ---- bề mặt quét thật
 float g1=N1(vP.xz*.037+vP.y*.013), g2=N3(vP.xz*.61+vP.y*.37), up=smoothstep(.35,.9,wN.y);
 if(kT==11){ q0=surf(sm*1.2,sx*1.2,sy*1.2,L_ftile,false); float m=smoothstep(170.,60.,cd); if(tex){ col*=mix(vec3(1.),q0.t*(.9+.2*N1(wp*.6)),m); tn=q0.n; } kR=mix(.72,q0.r*.62,m); }
 else if(kT==10||kT==0){ float a=N1(wp*.43); int L=kT==0?L_wallA:bid<.30?L_wallA:bid<.55?L_wallB:bid<.82?L_plaster:L_mossy; col*=.84+.24*a; if(tex){ q0=surf(sm,sx,sy,L,L!=L_wallB); col*=q0.t; tn=q0.n; kR=q0.r; } else kR=.85; }
 else if(kT==15){ if(tex){ bool sh=bid<.5; if(sh) q0=surf(sm*.62,sx*.62,sy*.62,L_shutter,false); else q0=surf(sm,sx,sy,L_plaster,true); col*=q0.t; tn=q0.n; kR=sh?.7:q0.r; } col*=.86+.24*N1(wp*.23); }
 else if(kT==14){ float d1=ax?sign(wN.x):sign(wN.z); vec2 u=ax?vec2(vP.z,vP.x*d1):vec2(vP.x,vP.z*d1), ux=ax?vec2(P0.z,P0.x*d1):vec2(P0.x,P0.z*d1), uy=ax?vec2(P1.z,P1.x*d1):vec2(P1.x,P1.z*d1); if(tex){ q0=surf(u,ux,uy,L_kawara,false); col=mix(col,SC[L_kawara],.45)*q0.t; tn=q0.n; kR=q0.r+.1; sT=ax?vec3(0.,0.,1.):vec3(1.,0.,0.); sV=normalize(cross(sT,wN)); if(sV.y>0.) sV=-sV; } col*=.75+.5*N1(vP.xz*.2); }
 else if(kT==5){ if(tex){ vec2 u=wall?sm.yx:sm, ux=wall?sx.yx:sx, uy=wall?sy.yx:sy; q0=surf(u,ux,uy,L_wood,false); col=mix(col,col*q0.t,.9); tn=wall?q0.n.yx*vec2(1.,-1.):q0.n; kR=max(q0.r,.55); } }
 else if(kT==13){ q0=surf(sm,sx,sy,L_cfloor,true); if(tex){ col*=q0.t; tn=q0.n; } kR=.92; col*=.78+.35*N1(vP.xz*.09); }
 else if(kT==8){ if(cd<14.){ bump+=(sin((vP.x+vP.y*.7)*900.)+sin((vP.z-vP.y*.6)*900.))*.02*smoothstep(4.,1.5,cd); } col*=.86+.22*N3(wp*3.); }
 // ---- phong hoá: bụi, vệt nước, gỉ sét, rêu
 if(kT==1||kT==4||kT==3||kT==2){ float dust=clamp(up*(.62+.5*g2)+.10*g2,0.,1.); float dk=kT==3?.55:.62; float run=N1(vec2(wp.x*1.7,wp.y*.16))*(1.-up); col=mix(col,vec3(.205,.190,.150),dust*dk*(1.-uLite)); col*=1.-smoothstep(.52,.75,run)*.34; kR=mix(kR,.92,dust*.85); kMt*=1.-dust*.8;
  if(kT==1||kT==4){ float ru=smoothstep(.50,.72,N1(wp*.55+3.1)*.72+g2*.36)*(kT==4?1.:.8); if(tex&&cd<60.){ float rm=textureGrad(uSH,vec3(sm*1.1,float(L_rust)),sx*.77,sy*.77).r; ru=smoothstep(.0,.22,rm*.75+ru*1.15-.78); if(ru>.01){ q0=surf(sm*1.1,sx*1.1,sy*1.1,L_rust,false); col=mix(col,mix(vec3(.175,.072,.026),vec3(.070,.030,.016),g2)*(.4+.6*q0.t.g),ru*.94); tn+=q0.n*ru; } } else col=mix(col,mix(vec3(.19,.078,.028),vec3(.080,.034,.018),g2),ru*.8); kR=mix(kR,.93,ru); kMt*=1.-ru; } }
 if(kT>=10&&kT!=12){ if(wall){ float st=smoothstep(.42,.85,N1(vec2(wp.x*.31,wp.y*.013))*.7+N3(vec2(wp.x*1.1,wp.y*.03))*.45); if(tex&&cd<90.){ vec3 gm=textureGrad(uSA,vec3(sm*vec2(.41,.27),float(L_mossy)),sx*.25,sy*.2).rgb*2.5; float gl=clamp(1.15-dot(gm,vec3(.33)),0.,1.); st=clamp(st*.55+gl*(.35+st*1.1),0.,1.); } col*=1.-st*.50*vec3(.88,.86,1.05); col*=mix(.70,1.,smoothstep(-.2,2.4,vP.y)); } }
 { float ms=smoothstep(.36,.72,g1*.62+g2*.36+N3(vP.xz*2.3)*.12)*up; if(kT==1||kT==4||kT==3) ms*=.40; if(kT==7||kT==6||kT==16) ms=0.; ms=max(ms,(kT==0||kT>=10)&&kT!=12&&kT!=16?smoothstep(.55,.8,g1*.8+g2*.5)*smoothstep(1.7,.0,vP.y)*.8:0.); float rf=0.; if(kT==13){ rf=smoothstep(.40,.56,N1(vP.xz*.071+bid*7.)*.62+g2*.30+(bid-.5)*.34); ms=max(ms,rf*.95); } if(ms>.01){ vec3 mc=mix(mix(vec3(.040,.062,.016),vec3(.105,.125,.036),g2),mix(vec3(.070,.098,.024),vec3(.185,.180,.066),N3(vP.xz*.23+bid)*.55+g2*.45),rf)*(.8+.5*N3(vP.xz*3.7+vP.y)); if(tex&&cd<60.){ q0=surf(sm*1.8,sx*1.8,sy*1.8,L_moss,true); ms=smoothstep(.25,.75,ms+(q0.t.g-1.)*.35); mc*=q0.t.g; tn=mix(tn,q0.n*1.4,ms); } col=mix(col,mc,ms*.92); kR=mix(kR,.98,ms); kMt*=1.-ms; } }
 #ifdef ARCH
 // ---- dây leo phủ tường: mọc từ chân nhà lên và rủ từ mái xuống
 if(uLite<.5||true){ float s=N1(vec2(wp.x*.0135+wN.x*.31,wp.y*.0045+wN.z*.17)), s2=N1(wp*.055+.4), s3=N3(wp*.33); float grow=smoothstep(.50,.74,s)*44.+smoothstep(.40,.62,s2)*6.-3.4; float fin=N1(vec2(wp.x*.19,wp.y*.021)+.7); float edge=(vP.y-grow)*.13+(s3-.5)*1.5+(fin-.5)*3.4; ivy=wall?smoothstep(.55,-.1,edge+(s2-.5)*2.4):0.; if(!wall&&kT!=12&&wN.y>.5) ivy=smoothstep(.50,.62,s2*.6+s3*.25+N1(vP.xz*.017)*.35)*.9; if(isWin||kT==16) ivy*=.72*smoothstep(.45,.75,s3+s2*.5); if(vM.w>.95&&kT!=12&&kT!=16) ivy=0.;
  vec2 ln=vec2(0.); if(ivy>.02){ if(cd<48.&&uLite<.5) lf=leaves(vec2(sm.x,-sm.y),vec2(sx.x,-sx.y),vec2(sy.x,-sy.y),ln); else lf=vec4(mix(vec3(.030,.052,.014),vec3(.075,.105,.028),N3(wp*.9)),.6); float fa=smoothstep(30.,60.,cd), f1=N3(wp*1.05+.3), f2=N3(wp*2.9); float m=smoothstep(mix(.45,.40,fa),mix(.55,.66,fa),ivy*.75+lf.a*.45*step(.2,ivy)+((f1-.5)*.55+(f2-.5)*.35)*fa); vec3 lc=lf.rgb*(.75+.65*N1(wp*.13)); lc=mix(lc,mix(vec3(.030,.050,.014),vec3(.090,.116,.031),s3)*(.42+.75*f1+.45*f2),smoothstep(26.,48.,cd)); tn=mix(tn,vec2(ln.x,ln.y)*1.3,m); col=mix(col,lc,m); kR=mix(kR,.62,m); kMt*=1.-m; kE*=1.-m; kAO=mix(kAO,min(1.,.45+lf.a*.7),m); bump*=1.-m; ivy=m; } else ivy=0.; }
 #endif
 if(kT==7){ float pip=smoothstep(.25,.55,vC.g); kE+=mix(vec3(1.05,.012,.022),vec3(.95,.90,.85),pip)*uQ*(.62+.38*pow(max(1.-abs(dot(wN,cv/cd)),0.),2.)); col*=.35; }
 if(kT==6){ float on=1.; for(int i=0;i<8;i++){ if(uBulb[i].z<.5) continue; vec2 q=vP.xz-uBulb[i].xy; if(dot(q,q)<1.) on=uBulb[i].w; } kE+=col*vM.w*mix(1.1,3.2,uNight)*on; col*=mix(.25,1.,on); }
 diffuseColor.rgb=max(col,0.)*mix(1.,kAO,.75);
`;
const FRAG_NORMAL = /* glsl */ `
 #include <normal_fragment_maps>
 { vec3 nW=wN; if(uLite<.5) nW=normalize(wN+(sT*tn.x-sV*tn.y)*uDetail); if(nearK>.01&&bump!=0.){ float hx=dFdx(bump),hy=dFdy(bump); vec3 r1=cross(P1,wN),r2=cross(wN,P0); float dt=dot(P0,r1); nW=normalize(abs(dt)*nW*42.+sign(dt)*(hx*r1+hy*r2)*1.3*nearK); } normal=normalize((viewMatrix*vec4(gl_FrontFacing?nW:-nW,0.)).xyz); }
`;
const wrap = (m, key) => patch(m, key, (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>' + VERT_PARS).replace('#include <begin_vertex>', VERT);
  s.fragmentShader = s.fragmentShader.replace('void main() {', FRAG_PARS + '\nvoid main() {').replace('#include <color_fragment>', FRAG_COLOR).replace('#include <normal_fragment_maps>', FRAG_NORMAL)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(kR,.04,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=clamp(kMt,0.,1.);')
    .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=max(kE,0.); { vec3 fv=vFogV*mat3(viewMatrix); totalEmissiveRadiance+=diffuseColor.rgb*uSunLit*ivy*.05*citySun(cameraPosition+fv,vec3(0.)); }')
    .replace('#include <aomap_fragment>', `{ float o=kAO; reflectedLight.indirectDiffuse*=o; reflectedLight.directDiffuse*=mix(1.,o,.35); reflectedLight.indirectSpecular*=o*o; reflectedLight.directSpecular*=o; }`);
});
/** Chất liệu cho đồ vật tạc sẵn (dùng với InstancedMesh). */
export const propMat = () => (PM ??= wrap(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), 'matter-prop'));
/** Chất liệu cho nhà cửa (có toạ độ mặt tiền aQ). */
export const archMat = () => { if (AMt) return AMt; AMt = wrap(new THREE.MeshStandardMaterial({ side: THREE.DoubleSide }), 'matter-arch'); AMt.defines = { ...AMt.defines, ARCH: '' }; return AMt; };
let PM, AMt;

/** Biển hiệu bạc màu: ảnh vẽ bằng canvas, ban đêm không sáng vì mất điện. */
export function signMat(tex) { return patch(new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6 }), 'sign', (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n varying vec3 vP;').replace('#include <begin_vertex>', `#include <begin_vertex>\n { vec4 w=vec4(transformed,1.);\n #ifdef USE_BATCHING\n w=batchingMatrix*w;\n #endif\n vP=(modelMatrix*w).xyz; }`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n varying vec3 vP;').replace('#include <color_fragment>', `#include <color_fragment>\n { float a=texture2D(uNoise,vec2((vP.x+vP.z)*.7,vP.y*.06)).r, b=texture2D(uNoise,(vP.xy+vP.zz)*.6).b; diffuseColor.rgb=mix(diffuseColor.rgb,vec3(dot(diffuseColor.rgb,vec3(.33))),.25); diffuseColor.rgb*=1.-.55*smoothstep(.45,.75,a); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.16,.09,.05),smoothstep(.66,.78,a*.6+b*.5)*.8); }`); }); }
export { G };
