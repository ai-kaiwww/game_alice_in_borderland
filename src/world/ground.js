import * as THREE from 'three';
import { G, patch } from '../gfx/globals.js';
import { MATTER_GLSL } from '../gfx/matter.js';
import { SURF_GLSL } from '../gfx/surface.js';
import { clamp, smooth } from '../core/util.js';
import { HALF, SPAN, SIDE_Y, WATER_Y, COLS, ROWS, VX, HZ, CANAL, SHORE, POND, isRoad, isCanal, terrainY, blockKind } from './layout.js';

const N = 1024;
/** Bản đồ xanh (chỗ nào cây cỏ mọc) và bản đồ độ cao, dùng chung cho mặt đất, cỏ và mã đặt cây. */
export class Fields {
  constructor(masses) {
    const nz = G.uNoise.value.image.data, S = 256, no = (x, y, c) => { x = ((x % 1) + 1) % 1 * S; y = ((y % 1) + 1) % 1 * S; const i = x | 0, j = y | 0, u = x - i, v = y - j, a = (p, q) => nz[(((q & 255) * S + (p & 255)) << 2) + c]; return ((a(i, j) * (1 - u) + a(i + 1, j) * u) * (1 - v) + (a(i, j + 1) * (1 - u) + a(i + 1, j + 1) * u) * v) / 255; }; this.no = no;
    const g = (this.g = new Float32Array(N * N)), k = SPAN / N, edge = (v, R) => { let d = 99; for (const [c, w] of R) d = Math.min(d, Math.abs(Math.abs(v - c) - w / 2)); return d; };
    const EX = new Float32Array(N), EZ = new Float32Array(N); for (let i = 0; i < N; i++) { const v = (i + 0.5) * k - SPAN / 2; EX[i] = edge(v, VX); EZ[i] = edge(v, HZ); }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = (i + 0.5) * k - SPAN / 2, z = (j + 0.5) * k - SPAN / 2; if (z > SHORE) { g[j * N + i] = 0; continue; } const a = no(x * 0.0061, z * 0.0061, 0), b = no(x * 0.021, z * 0.021, 1), far = Math.hypot(x - 20, z * 1.05), old = smooth(60, 330, far); let v;
      if (Math.abs(x) > HALF || z < -HALF) v = 0.95; else if (isCanal(x, z)) v = 0; else if (isRoad(x, z)) { const e = Math.min(EX[i], EZ[j]); v = smooth(3.4, 0.2, e) * (0.35 + 0.6 * b) + smooth(0.56 - old * 0.10, 0.72 - old * 0.08, a * 0.65 + b * 0.35) * (0.55 + old * 0.5); v *= smooth(12, 60, far) * 0.74 + 0.26; } else { const c = COLS.findIndex(([p, q]) => x >= p && x <= q), r = ROWS.findIndex(([p, q]) => z >= p && z <= q), kd = c < 0 || r < 0 ? 'old' : blockKind(c, r), e = Math.min(EX[i], EZ[j]); if (kd === 'park' || kd === 'hill') v = e < 3.6 ? 0.4 + b * 0.4 : 1; else if (e < 4) v = 0.10 + smooth(0.42, 0.68, b * 0.6 + a * 0.4) * (0.55 + old * 0.4) + (e < 0.8 ? 0.2 : 0); else v = 0.06 + smooth(0.40, 0.66, a * 0.45 + b * 0.62) * (0.62 + old * 0.38) + old * 0.12; }
      g[j * N + i] = clamp(v);
    }
    this.ring = (cx, cz, rx, rz, val, soft = 2) => { const i0 = Math.floor((cx - rx - soft + SPAN / 2) / k), i1 = Math.ceil((cx + rx + soft + SPAN / 2) / k), j0 = Math.floor((cz - rz - soft + SPAN / 2) / k), j1 = Math.ceil((cz + rz + soft + SPAN / 2) / k); for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) { const x = (i + 0.5) * k - SPAN / 2, z = (j + 0.5) * k - SPAN / 2, d = Math.hypot((x - cx) / rx, (z - cz) / rz); const q = smooth(1 + soft / Math.max(rx, rz), 1, d); g[j * N + i] += (val - g[j * N + i]) * q; } };
    for (const m of masses) { if (m.y0 > 3) continue; const rx = m.t ? m.r : m.hx, rz = m.t ? m.r : m.hz, E = 0.4; for (let j = Math.ceil((m.z - rz + E + SPAN / 2) / k - 0.5); j <= (m.z + rz - E + SPAN / 2) / k - 0.5; j++) for (let i = Math.ceil((m.x - rx + E + SPAN / 2) / k - 0.5); i <= (m.x + rx - E + SPAN / 2) / k - 0.5; i++) if (i >= 0 && j >= 0 && i < N && j < N) g[j * N + i] = 0; }
  }
  at(x, z) { const k = N / SPAN, i = ((x + SPAN / 2) * k) | 0, j = ((z + SPAN / 2) * k) | 0; return i < 0 || j < 0 || i >= N || j >= N ? 0 : this.g[j * N + i]; }
  gy(x, z) { const i = (x + 700) | 0, j = (z + 700) | 0; return i < 0 || j < 0 || i > 1399 || j > 1399 ? 0 : this.gh[j * 1400 + i]; }
  upload() {
    const d = new Uint8Array(N * N * 4); for (let q = 0; q < N * N; q++) { d[q * 4] = this.g[q] * 255; d[q * 4 + 3] = 255; } const t = new THREE.DataTexture(d, N, N); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; G.uGreen.value = t;
    const M = 1400, h = new Float32Array(M * M); for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) h[j * M + i] = terrainY(i + 0.5 - 700, j + 0.5 - 700); const hf = new Uint16Array(M * M); for (let q = 0; q < hf.length; q++) hf[q] = THREE.DataUtils.toHalfFloat(h[q]); const u = new THREE.DataTexture(hf, M, M, THREE.RedFormat, THREE.HalfFloatType); u.magFilter = u.minFilter = THREE.LinearFilter; u.needsUpdate = true; G.uHeight.value = u; this.gh = h;
  }
}

/** Chất liệu mặt đất: 0 nhựa đường, 1 gạch lát, 2 sân xi măng, 3 đất cỏ, 4 vạch sơn, 5 sỏi. */
export function groundMat(paint) {
  const m = new THREE.MeshStandardMaterial(paint ? { polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 } : {}); return patch(m, 'ground' + !!paint, (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute float aK; varying float vK; varying vec3 vP;').replace('#include <begin_vertex>', '#include <begin_vertex>\n vK=aK; vP=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vK; varying vec3 vP;\n${SURF_GLSL}\n${MATTER_GLSL}
      // lá rụng: mỗi ô một chiếc lá thật, xoay ngẫu nhiên, dồn vào mép đường và chỗ khuất gió
      vec4 fallen(vec2 p,vec2 dx,vec2 dy,float S,float dens,float sd,out vec2 nn){ nn=vec2(0.); vec2 q=p*S+sd; vec2 id=floor(q); vec3 r=h23(id+sd*7.); if(h21(id+sd+7.)>dens) return vec4(0.); mat2 M=rot(r.z*6.283); vec2 f=M*(fract(q)-.5-(r.xy-.5)*.3)*1.32; vec4 l=leafAt(f,M*dx*S*1.32,M*dy*S*1.32,8.+floor(r.x*7.99),nn); nn=nn*M; float g=dot(l.rgb,vec3(.3,.6,.1)); l.rgb=mix(l.rgb*vec3(.8,.62,.7),g*mix(vec3(1.5,.86,.36),vec3(.95,.58,.30),r.y),r.x>.5?.92:.55)*(.28+.42*r.y); return l; }
      void main() {`).replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      int k=int(vK+.5); vec3 gN=normalize(cross(dFdx(vP),dFdy(vP))); bool side=abs(gN.y)<.5; vec2 p=side?vec2(vP.x+vP.z,vP.y):vP.xz, dx=dFdx(p), dy=dFdy(p); float cd=length(cameraPosition-vP), nearK=smoothstep(55.,12.,cd)*uDetail, midK=smoothstep(240.,60.,cd); sJit=ignF(); float kR=.92,hh=.5; vec3 col; vec2 tn=vec2(0.); vec4 gm=texture2D(uGreen,cityUV(p)); float gr=gm.r; float n1=N1(p*.021),n2=N3(p*.17),n3=N3(p*1.31),n4=N3(p*4.7); SF q0;
      float dmg=smoothstep(.40,.66,n2*.42+gr*.42+n1*.34), ch=1.; // chỗ hư hỏng nhiều thì nứt nhiều
      if(k<3){ ch=surfH(p+n1*3.,dx,dy,L_crack,.36); }
      if(k==0){ float old=smoothstep(.40,.60,n1+(n2-.5)*.3); int L=sJit<old?L_asphalt2:L_asphalt; q0=surf(p,dx,dy,L,true); hh=surfH(p+sShift(p,float(L)),dx,dy,L,1.); col=mix(vec3(.098,.097,.095),vec3(.158,.154,.144),old)*(.80+.38*n1+.16*n2)*q0.t; tn=q0.n; kR=q0.r;
        vec2 pq=(p+vec2(n1,n2)*.05)/vec2(7.3,11.), pf=abs(fract(pq)-.5)*vec2(7.3,11.); float pt=step(.88,h21(floor(pq))); float ed=max(pf.x-3.05,pf.y-4.75); pt*=smoothstep(.02,-.02,ed); col=mix(col,vec3(.070,.070,.071)*q0.t,pt*.62); col*=1.-.5*step(.88,h21(floor(pq)))*smoothstep(.05,.0,abs(ed))*midK; dmg*=1.-pt*.8;
        if(cd<90.){ float zone=smoothstep(.47,.56,N1(p*.0093+.71)); if(zone>.01&&uLite<.5){ float t2=textureGrad(uSH,vec3((p+n2*1.7+19.)*SQ[L_crack]*.115,float(L_crack)),dx*SQ[L_crack]*.115,dy*SQ[L_crack]*.115).r, tar=smoothstep(.40,.26,t2)*zone*(1.-pt); col=mix(col,vec3(.026,.026,.028)*(.8+.5*n4),tar*.86); kR=mix(kR,.46,tar); tn*=1.-tar*.75; hh=mix(hh,.55,tar); dmg*=1.-tar*.7; }
          float oil=smoothstep(.60,.80,N1(p*.137+2.3))*smoothstep(.36,.62,N3(p*.9+4.)); col*=1.-oil*.38; kR=mix(kR,kR*.80,oil);
          vec2 mg=vec2(13.7,17.3), mi=floor(p/mg+.31); vec3 mh=h23(mi+3.7); if(mh.z>.62){ vec2 mc=p-(mi-.31+.5)*mg-(mh.xy-.5)*vec2(6.,9.); float mr=length(mc); if(mr<.47){ float ma=atan(mc.y,mc.x)+mh.x*6.; float pet=.150+.050*cos(ma*6.), aa=max(length(dx)*1.5,.004); float ln=1.-smoothstep(.007,.007+aa,abs(mr-pet)); ln=max(ln,1.-smoothstep(.006,.006+aa,abs(mr-.265))); ln=max(ln,1.-smoothstep(.006,.006+aa,abs(mr-.06))); float sp=step(mr,.255)*step(.21,mr)*smoothstep(.15,.35,abs(sin(ma*12.)))+step(.28,mr)*step(mr,.33)*smoothstep(.2,.4,abs(sin(ma*24.)));
            float in1=smoothstep(.345,.345-aa,mr), rim=smoothstep(.435,.435-aa,mr)*(1.-in1), gap=1.-smoothstep(.006,.006+aa,abs(mr-.352)); vec3 iron=mix(vec3(.088,.080,.070),vec3(.140,.088,.050),smoothstep(.45,.75,n3)*.8)*(.72+.55*n4); vec3 mcx=iron*mix(1.,.42,ln)*mix(1.,1.28,sp); col=mix(col,vec3(.115,.110,.100)*(.8+.4*n3),rim); col=mix(col,mcx,in1); col*=1.-gap*.75; kR=mix(kR,.52,in1); tn*=1.-in1*.8; dmg*=1.-in1; ch=mix(ch,1.,in1); hh=mix(hh,.5,in1); } } } } // miếng vá nhựa mới
      else if(k==1){ q0=surf(p,dx,dy,L_paver,false); hh=surfH(p,dx,dy,L_paver,1.); float v=N1(p*.31+.2); col=mix(vec3(.190,.180,.160),vec3(.262,.247,.218),n1*.6+v*.4)*mix(vec3(1.),q0.t,.80); tn=q0.n*1.1; kR=q0.r; gr=max(gr*.8,smoothstep(.42,.18,hh)*smoothstep(.22,.55,n2*.6+gr*.8)*.9); }
      else if(k==2){ q0=surf(p,dx,dy,L_cfloor,true); hh=surfH(p+sShift(p,float(L_cfloor)),dx,dy,L_cfloor,1.); col=vec3(.285,.272,.240)*(.74+.42*n1+.14*n2)*q0.t; tn=q0.n; kR=q0.r; vec2 f=abs(fract(p/3.)-.5)*3.; float jn=smoothstep(1.482,1.494,max(f.x,f.y)); col*=1.-jn*.6*midK; ch=min(ch,1.-jn); gr=max(gr,jn*.8*step(.35,n2)); }
      else if(k==3){ float lt=smoothstep(.40,.62,n1*.7+n2*.4); int L=sJit<lt?L_litter:L_soil; q0=surf(p,dx,dy,L,true); hh=surfH(p+sShift(p,float(L)),dx,dy,L,1.); col=SC[L]*.62*(.75+.4*n2)*q0.t; tn=q0.n; kR=q0.r; gr*=.72; }
      else if(k==5){ q0=surf(p,dx,dy,L_gravel,true); hh=surfH(p+sShift(p,float(L_gravel)),dx,dy,L_gravel,1.); col=vec3(.265,.245,.212)*(.7+.45*n1)*q0.t; tn=q0.n; kR=max(q0.r,.6); }
      else { q0=surf(p,dx,dy,L_asphalt,true); hh=surfH(p+sShift(p,0.),dx,dy,L_asphalt,1.); col=vec3(.50,.49,.455)*(.62+.42*n1)*mix(vec3(1.),q0.t,.55); tn=q0.n*.7; kR=.72; ch=surfH(p+n1*3.,dx,dy,L_crack,.36); float wear=hh*.30+n3*.34+n2*.34+n4*.16; if(wear>.66||(ch<.24&&dmg>.25)||gr>.62) discard; }
      if(k<3){ // khe nứt: đáy là đất, mép vụn, rêu cỏ bám vào
        float ck=smoothstep(.34,.14,ch)*smoothstep(.12,.55,dmg)*midK; vec3 cn=uLite>.5||cd>45.?vec3(.5,.5,.7):textureGrad(uSN,vec3((p+n1*3.)*SQ[L_crack]*.36,float(L_crack)),dx*SQ[L_crack]*.25,dy*SQ[L_crack]*.25).rgb; float cw=smoothstep(.75,.3,ch)*smoothstep(.12,.55,dmg); tn+=(cn.xy*2.-1.)*cw*.9; col=mix(col,vec3(.040,.034,.026)*(.6+.8*n4),ck*.88); hh=mix(hh,.05,ck); gr=max(gr,ck*smoothstep(.30,.60,n2*.5+gm.r+.15)*.95); }
      // rêu và cỏ thấp: mọc từ chỗ trũng lên trước
      float gk=smoothstep(.0,.20,(gr+(n3-.5)*.34+(n2-.5)*.22)-.36-(hh-.35)*.42); if(k!=4){ if(gk>.01){ int L=sJit<smoothstep(.62,.9,gr)*.6?L_litter:L_moss; SF m=surf(p*1.6,dx*1.6,dy*1.6,L,true); vec3 gc=mix(vec3(.050,.072,.019),vec3(.118,.140,.042),n2*.6+n3*.4); gc=mix(gc,vec3(.165,.142,.066),smoothstep(.52,.8,N1(p*.013+.6))*.6); gc*=mix(vec3(dot(m.t,vec3(.3,.6,.1))),m.t,.45); float g=gk*(k==5?.55:.96); col=mix(col,gc,g); tn=mix(tn,m.n*1.3,g*.85); kR=mix(kR,.97,g); } } else gk=0.;
      if(k<4&&cd<38.&&uLite<.5){ float dn=smoothstep(.42,.86,n2*.50+gm.r*.62+n1*.24); dn*=dn; vec2 ln; for(int i=0;i<2;i++){ vec4 l=fallen(p,dx,dy,i==0?6.2:8.7,.018+dn*.70,float(i)*13.7,ln); if(l.a>.4){ float w=smoothstep(38.,24.,cd); col=mix(col,l.rgb,w); tn=mix(tn,ln*1.2,w); kR=mix(kR,.72,w); hh=max(hh,.75); } else col*=1.-l.a*.9; } }
      // vũng nước đọng ở chỗ trũng: nước lấp khe trước, mép vũng ăn theo hạt đá
      float pud=0.; if(k<3){ float low=N1(p*.017+.13)*.72+n2*.20+(.5-hh)*.07; pud=smoothstep(.628,.662,low+(uWet-.35)*.35)*(1.-gk*.85); float damp1=smoothstep(.55,.64,low+(uWet-.35)*.35); col*=1.-damp1*.42; kR=mix(kR,kR*.72,damp1); col=mix(col,vec3(.020,.022,.019),pud*.82); kR=mix(kR,.035,pud); tn*=1.-pud*.97; }
      diffuseColor.rgb=max(col,0.);`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=kR;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=0.;')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n { vec3 wN=inverseTransformDirection(normal,viewMatrix); normal=normalize((viewMatrix*vec4(normalize(wN+(abs(wN.y)>.5?vec3(tn.x,0.,-tn.y):vec3(0.))*uDetail),0.)).xyz); }`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>
      if(pud>.01&&uReflOn>.5&&uLite<.5){ vec4 q=uReflMat*vec4(vP,1.); vec2 uv=q.xy/q.w; vec2 rp=(vec2(N3(p*.9+uTime*.02),N3(p*.9+3.-uTime*.017))-.5)*.012; vec3 rf=texture2D(uRefl,uv+rp).rgb; float fr=.04+.96*pow(1.-max(dot(normalize(cameraPosition-vP),vec3(0.,1.,0.)),0.),4.2); gl_FragColor.rgb=mix(gl_FragColor.rgb,rf,pud*clamp(fr*1.15,0.,.92)*smoothstep(1.2,.2,abs(vP.y-.05))); }`);
  });
}

/** Gom các mảng mặt đất vào một lưới. */
export class Flat {
  constructor() { this.P = []; this.N = []; this.K = []; this.I = []; this.n = 0; }
  poly(pts, y, k, n = [0, 1, 0]) { const s = this.n; for (const [x, z] of pts) { this.P.push(x, y, z); this.N.push(...n); this.K.push(k); this.n++; } for (let i = 1; i < pts.length - 1; i++) { const [ax, az] = pts[0], [bx, bz] = pts[i], [cx, cz] = pts[i + 1]; (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0 ? this.I.push(s, s + i, s + i + 1) : this.I.push(s, s + i + 1, s + i); } }
  rect(x0, z0, x1, z1, y, k) { this.poly([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], y, k); }
  /** Vỉa hè bo góc: vành lát gạch, lòng ô và gờ đá. */
  slab(x0, z0, x1, z1, w, inner, y = SIDE_Y, R = 3.2) {
    const out = [], ins = [], corner = [[x1 - R, z1 - R, 0], [x0 + R, z1 - R, 1], [x0 + R, z0 + R, 2], [x1 - R, z0 + R, 3]], ic = [[x1 - w, z1 - w], [x0 + w, z1 - w], [x0 + w, z0 + w], [x1 - w, z0 + w]]; for (const [cx, cz, q] of corner) for (let k = 0; k <= 5; k++) { const a = (q + k / 5) * Math.PI / 2; out.push([cx + Math.cos(a) * R, cz + Math.sin(a) * R]); ins.push(ic[q]); }
    const n = out.length; for (let i = 0; i < n; i++) { const j = (i + 1) % n, s = this.n; for (const [p, yy] of [[out[i], y], [out[j], y], [ins[j], y], [ins[i], y]]) { this.P.push(p[0], yy, p[1]); this.N.push(0, 1, 0); this.K.push(1); this.n++; } this.I.push(s, s + 3, s + 1, s + 1, s + 3, s + 2); const dx = out[j][0] - out[i][0], dz = out[j][1] - out[i][1], l = Math.hypot(dx, dz) || 1, t = this.n; for (const [p, yy] of [[out[i], -0.02], [out[j], -0.02], [out[j], y], [out[i], y]]) { this.P.push(p[0], yy, p[1]); this.N.push(dz / l, 0, -dx / l); this.K.push(2); this.n++; } this.I.push(t, t + 1, t + 2, t, t + 2, t + 3, t, t + 2, t + 1, t, t + 3, t + 2); } if (inner >= 0) this.rect(x0 + w, z0 + w, x1 - w, z1 - w, y, inner);
  }
  /** Địa hình gồ ghề trong một ô phố. */
  field(x0, z0, x1, z1, st, k, h) { const nx = Math.round((x1 - x0) / st), nz = Math.round((z1 - z0) / st), s = this.n; for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = x0 + (x1 - x0) * i / nx, z = z0 + (z1 - z0) * j / nz, e = 0.6; this.P.push(x, h(x, z), z); const a = h(x - e, z) - h(x + e, z), b = h(x, z - e) - h(x, z + e), l = Math.hypot(a, 2 * e, b); this.N.push(a / l, 2 * e / l, b / l); this.K.push(k); this.n++; } for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = s + j * (nx + 1) + i; this.I.push(a, a + nx + 1, a + 1, a + 1, a + nx + 1, a + nx + 2); } }
  mesh(mat) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('aK', new THREE.Float32BufferAttribute(this.K, 1)); g.setIndex(this.I); const m = new THREE.Mesh(g, mat); m.receiveShadow = true; return m; }
}

/** Mặt nước vịnh, kênh và ao: soi gương thật, gợn theo gió, bèo dạt từng mảng.
 *  patch: ô lưới mịn quanh người bơi, nhấp nhô thật theo sóng do tay chân đẩy ra (src/gfx/ripple.js). */
function waterMat(near) {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.06, color: 0x0a1a18 }), RIP = 'uniform sampler2D uRip; uniform vec4 uRipO;\n'; return patch(m, near ? 'waterN' : 'water', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n ${near ? RIP : 'attribute float aK;'} varying float vK; varying vec3 vP;`).replace('#include <begin_vertex>', near ? `#include <begin_vertex>\n vec4 wp=modelMatrix*vec4(position,1.); vK=wp.z>${(SHORE - 0.5).toFixed(2)}?0.:1.; vec2 ru=(wp.xz-uRipO.xy)*uRipO.z; transformed.y+=textureLod(uRip,ru+.5,0.).r*smoothstep(.495,.41,max(abs(ru.x),abs(ru.y))); vP=vec3(wp.x,transformed.y,wp.z);` : '#include <begin_vertex>\n vK=aK; vP=position;');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying float vK; varying vec3 vP;\n${RIP}uniform sampler2D uSub; uniform vec4 uSubOn;\n${SURF_GLSL}\n${MATTER_GLSL}\nvec2 wv(vec2 p){ vec2 a=vec2(texture2D(uNoise,p*.021+uTime*.006).r,texture2D(uNoise,p*.021+.4-uTime*.005).g)-.5; vec2 b=vec2(texture2D(uNoise,p*.09-uTime*.013).b,texture2D(uNoise,p*.09+.7+uTime*.011).b)-.5; vec2 c=vec2(texture2D(uNoise,p*.33+uTime*.03).b,texture2D(uNoise,p*.33+.2-uTime*.026).b)-.5; float d=length(cameraPosition-vP); return a*.5+b*.42*smoothstep(500.,60.,d)+c*.26*smoothstep(90.,10.,d); }\nvoid main() {\n vec2 rq=abs((vP.xz-uRipO.xy)*uRipO.z); ${near ? 'if(max(rq.x,rq.y)>=.498) discard;' : 'if(uRipO.w>.5&&max(rq.x,rq.y)<.498) discard;'}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n float cd=length(cameraPosition-vP), foam=0.; vec2 w=wv(vP.xz)*mix(1.,.30,vK), rs=vec2(0.); float weed=0.; vec3 wc=vec3(.012,.040,.038);${near ? `
 { vec2 u=(vP.xz-uRipO.xy)*uRipO.z+.5; const float e=1./256.; vec4 m=textureLod(uRip,u,0.); float ef=smoothstep(.495,.41,max(rq.x,rq.y)); rs=vec2(textureLod(uRip,u+vec2(e,0.),0.).r-textureLod(uRip,u-vec2(e,0.),0.).r,textureLod(uRip,u+vec2(0.,e),0.).r-textureLod(uRip,u-vec2(0.,e),0.).r)*10.; rs*=ef/(1.+length(rs)*.9);
  // bọt: mảng bong bóng thưa dần, viền sáng theo ngọn sóng
  float b1=texture2D(uNoise,vP.xz*1.7+rs*.05+uTime*.012).a, b2=texture2D(uNoise,vP.xz*4.3-uTime*.02).b, b3=texture2D(uNoise,vP.xz*.53).g; float f=min(m.b,1.1)*ef*(.55+.75*b3); foam=clamp(smoothstep(1.02-f,1.42-f,b1*.45+b2*.40+b3*.25)*.72+smoothstep(.014,.040,m.r)*.12*b2*ef,0.,1.); w+=rs*1.5; }` : ''} if(vK>.5){ float a=N1(vP.xz*.045+uTime*.0006)*.7+N3(vP.xz*.21)*.35; weed=smoothstep(.56,.62,a); vec2 q=vP.xz*2.6; vec2 id=floor(q); vec3 r=h23(id); float pd=length(fract(q)-.5-(r.xy-.5)*.3)-.30-.14*r.z; weed*=mix(1.,smoothstep(.03,-.03,pd),smoothstep(60.,20.,cd)); wc=mix(vec3(.020,.045,.030),mix(vec3(.075,.135,.030),vec3(.17,.23,.055),r.x),weed); } wc=mix(wc,vec3(.62,.68,.66),foam); diffuseColor.rgb=wc;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(.07,.8,max(weed,foam));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n vec3 wn=normalize(vec3(-w.x*(1.-weed),1.6,-w.y*(1.-weed))); normal=normalize((viewMatrix*vec4(mix(wn,vec3(0.,1.,0.),foam*.7),0.)).xyz);`)
      .replace('#include <opaque_fragment>', `#include <opaque_fragment>\n { vec3 V=normalize(cameraPosition-vP); float fr=.03+.97*pow(1.-max(dot(V,wn),0.),4.5); vec3 rf; vec4 q=uReflMat*vec4(vP,1.); vec2 uv=q.xy/q.w+w*.055; vec3 R=reflect(-V,wn); R.y=abs(R.y); vec3 sk=mix(atmoColor(R),uMidC,smoothstep(0.,.35,R.y)); rf=uReflOn>.5&&uLite<.5?texture2D(uRefl,clamp(uv,.002,.998)).rgb:sk; rf=mix(rf,sk,smoothstep(420.,900.,cd)); rf+=uSunLit*pow(max(dot(R,uSunDir),0.),240.)*1.6*citySun(vP,vec3(0.));${near ? `
  // thân người dưới nước: lệch theo độ dốc của sóng, càng sâu càng chìm vào màu nước
  if(uSubOn.z>.5){ vec2 su=gl_FragCoord.xy*uSubOn.xy, k=(viewMatrix*vec4(w.x,0.,w.y,0.)).xy*vec2(.11,.16)/max(cd,.6); vec4 b=texture2D(uSub,clamp(su+k,.001,.999)); gl_FragColor.rgb=gl_FragColor.rgb*(1.-b.a)+b.rgb*(1.-foam); if(b.a>.35) gl_FragColor.a+=uSubOn.w; }` : ''} gl_FragColor.rgb=mix(gl_FragColor.rgb,rf,clamp(fr*1.05,0.,.96)*(1.-weed*.92)*(1.-foam*.8)); gl_FragColor.a=floor(gl_FragColor.a)+.98; }`);
  });
}
export function waterMesh() {
  const f = new Flat(); f.rect(-9600, SHORE - 0.5, 9600, 9600, WATER_Y, 0); f.rect(CANAL[0] - 0.5, -HALF, CANAL[1] + 0.5, SHORE, WATER_Y, 1); f.rect(POND.x - 27, POND.z - 18, POND.x + 27, POND.z + 18, WATER_Y, 1); const q = f.mesh(waterMat(false)); q.name = 'water'; return q;
}
/** Ô lưới mịn quanh người bơi. */
export function waterPatch() { const g = new THREE.PlaneGeometry(12.8, 12.8, 160, 160).rotateX(-Math.PI / 2).translate(0, WATER_Y, 0), q = new THREE.Mesh(g, waterMat(true)); q.name = 'waterN'; q.receiveShadow = true; q.frustumCulled = false; q.visible = false; return q; }
