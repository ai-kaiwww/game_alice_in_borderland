import * as THREE from 'three';
import { patch } from '../gfx/globals.js';
import { SURF_GLSL, FL, SI } from '../gfx/surface.js';
import { mulberry, TAU } from '../core/util.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0);

// ---------------------------------------------------------------- vật liệu
const SWAY = `{ vec4 o=vec4(0.,0.,0.,1.);
 #ifdef USE_BATCHING
  o=batchingMatrix*o;
 #endif
 #ifdef USE_INSTANCING
  o=instanceMatrix*o;
 #endif
 float ph=o.x*.13+o.z*.17+position.y*.35, t=uTime*1.15+ph, g=texture2D(uNoise,o.xz*.004-uTime*vec2(.011,.007)).r; float k=aL.y*uWind*(.35+1.5*g*g); transformed+=vec3(sin(t)+.35*sin(t*2.7+position.x*2.),.35*sin(t*1.9+position.z*2.),cos(t*.83)+.35*sin(t*2.2+position.y*2.))*k*.055; vTint=fract(o.x*.0713+o.z*.1137); }`;
/** Lá thật: đọc bảng nhành lá theo lớp, nắng xuyên qua phiến lá, mép lá mịn nhờ dồn khung hình. */
export function floraMat() {
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.6, metalness: 0 }); m.shadowSide = THREE.DoubleSide; m.userData.leaf = true;
  return patch(m, 'flora', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec4 aL; varying vec4 vL; varying vec3 vP,vWN; varying vec2 vQ; varying float vTint; uniform float uTime,uWind; uniform sampler2D uNoise;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n vL=aL; vQ=uv; ${SWAY}\n { vec4 w=vec4(transformed,1.); vec3 nn=normal;\n #ifdef USE_BATCHING\n w=batchingMatrix*w; nn=mat3(batchingMatrix)*nn;\n #endif\n #ifdef USE_INSTANCING\n w=instanceMatrix*w; nn=mat3(instanceMatrix)*nn;\n #endif\n vP=(modelMatrix*w).xyz; vWN=nn; }`);
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec4 vL; varying vec3 vP,vWN; varying vec2 vQ; varying float vTint;\n#define TAG(f) (-(f)-.002)\n${SURF_GLSL}\nvoid main() {`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
      sJit=ignF(); float cd=length(vFogV); vec2 ux=dFdx(vQ),uy=dFdy(vQ); float ly=floor(vL.x+.5); vec3 nb=textureGrad(uFN,vec3(vQ,ly),ux*.75,uy*.75).rgb; vec3 p1=dFdx(vP),p2=dFdy(vP), vd=normalize(vP-cameraPosition), fN=normalize(cross(p1,p2)); if(dot(fN,vd)>0.) fN=-fN;
      { float lod=.5*log2(max(max(dot(ux,ux),dot(uy,uy))*1048576.,1e-6)), al=nb.b*(1.+max(lod-.5,0.)*.26), rz=h21(gl_FragCoord.xy+fract(uFrame*.61803)*97.); if(al<mix(.42,.30+.30*sJit,smoothstep(-1.,1.,lod))) discard; if(cd<2.4&&rz>smoothstep(.6,2.4,cd)) discard; if(ly<4.5&&-dot(fN,vd)<.03+.34*rz) discard; } // tấm nghiêng cạnh thì tan dần, không lộ mép phẳng
      vec3 lc=textureGrad(uFA,vec3(vQ,ly),ux*.5,uy*.5).rgb; float tex=texture2D(uNoise,vec2(vP.x+vP.y*.6,vP.z-vP.y*.8)*.83).b, clump=texture2D(uNoise,vec2(vP.x-vP.y*.5,vP.z+vP.y*.7)*.21+.4).r; float inA=clamp(.52+(tex-.5)*1.5+(clump-.5)*1.1,.22,1.12); float hv=vTint*2.-1.+(vL.w-.5)*.9; lc*=vec3(1.+.16*hv,1.+.02*hv,1.-.15*hv)*(.40+.12*fract(vTint*7.3)); lc=mix(lc,vec3(dot(lc,vec3(.3,.6,.1)))*vec3(1.05,1.,.82),.16); diffuseColor.rgb=lc;
      vec3 nW; { float dt=sign(ux.x*uy.y-ux.y*uy.x); vec3 T=normalize((p1*uy.y-p2*ux.y)*dt+1e-6), B=normalize((p2*ux.x-p1*uy.x)*dt+1e-6); vec2 t=nb.xy*2.-1.; nW=normalize(T*t.x-B*t.y+fN*sqrt(max(1.-dot(t,t),.08))); nW=normalize(nW+normalize(vWN)*.95); }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=ly==2.?.42:.58;')
      .replace('#include <normal_fragment_maps>', 'normal=normalize((viewMatrix*vec4(nW,0.)).xyz);')
      .replace('#include <aomap_fragment>', /* glsl */`{ float ao=vL.z*(ly<4.5?inA:1.); float open=clamp(vL.z*1.25,0.,1.);
      #if NUM_DIR_LIGHTS > 0
       float bt=max(dot(-nW,uSunDir),0.)*.55+max(dot(-fN,uSunDir),0.)*.35+pow(max(dot(vd,uSunDir),0.),6.)*.7; reflectedLight.directDiffuse+=directLight.color*RECIPROCAL_PI*lc*vec3(1.15,1.32,.40)*bt*.72;
      #endif
      reflectedLight.directDiffuse*=mix(.45,1.,ao); reflectedLight.directSpecular*=ao*.7; reflectedLight.indirectDiffuse*=mix(.26,1.05,ao); reflectedLight.indirectSpecular*=ao*ao*.55; }`);
  });
}
/** Bản đổ bóng của lá: chỉ cần độ phủ. */
export function floraDepth() { const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); return patch(m, 'floraD', (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec4 aL; varying vec3 vL3; varying float vTint; uniform float uTime,uWind; uniform sampler2D uNoise;').replace('#include <begin_vertex>', `#include <begin_vertex>\n vL3=vec3(uv,aL.x); ${SWAY}`); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n precision highp sampler2DArray; uniform sampler2DArray uFN; varying vec3 vL3;').replace('#include <alphatest_fragment>', 'if(texture(uFN,vec3(vL3.xy,floor(vL3.z+.5))).b<.40) discard;'); }); }
/** Vỏ cây quét thật quấn quanh thân; gốc bám rêu. aB: vòng quanh thân (m), dọc thân (m), lớp ảnh. */
export function barkMat() {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.9, metalness: 0 });
  return patch(m, 'bark2', (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n attribute vec4 aB; attribute vec3 aT; varying vec4 vB; varying vec3 vT,vU,vP; ').replace('#include <begin_vertex>', '#include <begin_vertex>\n vB=aB; { vec4 w=vec4(position,1.); vec3 t=aT,u=cross(aT,normal);\n #ifdef USE_INSTANCING\n w=instanceMatrix*w; t=mat3(instanceMatrix)*t; u=mat3(instanceMatrix)*u;\n #endif\n vP=(modelMatrix*w).xyz; vT=t; vU=u; }');
    s.fragmentShader = s.fragmentShader.replace('void main() {', `varying vec4 vB; varying vec3 vT,vU,vP;\n${SURF_GLSL}\nvoid main() {`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>\n sJit=ignF(); vec2 bu=vec2(vB.x,-vB.y); int bl=int(vB.z+.5); SF q0=surf(bu,dFdx(bu),dFdy(bu),bl,true); vec3 bc=mix(SC[bl],vec3(dot(SC[bl],vec3(.33))),.45)*.62*q0.t; float ms=smoothstep(1.6,.1,vB.y)*smoothstep(.35,.62,texture2D(uNoise,vP.xz*.7+vP.y*.4).b)*.85; bc=mix(bc,vec3(.060,.080,.022)*q0.t.g,ms); diffuseColor.rgb=bc*vB.w;`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(q0.r+.1,.4,1.);')
      .replace('#include <normal_fragment_maps>', 'if(uLite<.5){ vec3 wN=inverseTransformDirection(normal,viewMatrix); normal=normalize((viewMatrix*vec4(normalize(wN+(normalize(vU+1e-5)*q0.n.x+normalize(vT+1e-5)*q0.n.y)*1.25),0.)).xyz); }')
      .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse*=vB.w; reflectedLight.directDiffuse*=mix(.5,1.,vB.w); reflectedLight.indirectSpecular*=.4*vB.w;');
  });
}

// ---------------------------------------------------------------- lưới
/** Gom các tấm lá: mỗi tấm có lớp ảnh, độ đung đưa, độ che khuất và sắc riêng. */
export class Leafs {
  constructor() { this.P = []; this.N = []; this.U = []; this.L = []; this.I = []; this.n = 0; }
  v(p, n, u, w, l, sway, ao, h) { const q = Math.hypot(n.x, n.y, n.z) || 1; this.P.push(p.x, p.y, p.z); this.N.push(n.x / q, n.y / q, n.z / q); this.U.push(u, w); this.L.push(l, sway, ao, h); return this.n++; }
  /** Tấm nhành lá: gốc p, mọc theo d, mặt ngửa n, cỡ s, võng đầu `sag`, chia `seg` đốt. fn(p) → {n, ao}. */
  spray(p, d, n, s, layer, seg, sag, h, fn, sway = 1, asp = 1) { const Y = d.clone().normalize(), Z = n.clone().addScaledVector(Y, -n.dot(Y)).normalize(), X = V(0, 0, 0).crossVectors(Y, Z); let a = null; for (let k = 0; k <= seg; k++) { const t = k / seg, c = p.clone().addScaledVector(Y, s * t).addScaledVector(UP, -sag * s * t * t); const q = [-1, 1].map((e) => { const w = c.clone().addScaledVector(X, e * s * 0.5 * asp), f = fn(w); return this.v(w, f.n, e * 0.5 + 0.5, 1 - t, layer, sway * (0.3 + 0.7 * t), f.ao, h); }); if (a) this.I.push(a[0], a[1], q[1], a[0], q[1], q[0]); a = q; } }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2)); g.setAttribute('aL', new THREE.Float32BufferAttribute(this.L, 4)); g.setIndex(this.I); return g; }
}
class Wood {
  constructor(layer) { this.P = []; this.N = []; this.B = []; this.T = []; this.I = []; this.layer = layer; }
  tube(pts, rad, sides, flare, ao) {
    const D = V(0, 0, 0), X = V(1, 0, 0), Y = V(0, 0, 0), base = this.P.length / 3; let len = 0; pts.forEach((p, i) => { D.copy(pts[Math.min(i + 1, pts.length - 1)]).sub(pts[Math.max(0, i - 1)]).normalize(); X.addScaledVector(D, -X.dot(D)); if (X.lengthSq() < 1e-4) X.set(D.z, 0, -D.x); X.normalize(); Y.crossVectors(D, X); if (i) len += p.distanceTo(pts[i - 1]);
      for (let k = 0; k <= sides; k++) { const a = k / sides * TAU, f = flare && i < 4 ? 1 + flare * (0.5 + 0.5 * Math.cos(a * 5 + 0.6)) * (1 - i / 4) ** 2 + 0.25 * flare * (1 - i / 4) ** 2 : 1, R = rad[i] * f, c = Math.cos(a), s = Math.sin(a), nx = X.x * c + Y.x * s, ny = X.y * c + Y.y * s, nz = X.z * c + Y.z * s; this.P.push(p.x + nx * R, p.y + ny * R, p.z + nz * R); this.N.push(nx, ny, nz); this.B.push(a * Math.max(rad[0], 0.05), (flare ? 0 : 3) + len, this.layer, ao(p)); this.T.push(D.x, D.y, D.z); }
      if (i) for (let k = 0; k < sides; k++) { const q = base + (i - 1) * (sides + 1) + k, w = q + sides + 1; this.I.push(q, q + 1, w, q + 1, w + 1, w); } });
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3)); g.setAttribute('aB', new THREE.Float32BufferAttribute(this.B, 4)); g.setAttribute('aT', new THREE.Float32BufferAttribute(this.T, 3)); g.setIndex(this.I); return g; }
}

// ---------------------------------------------------------------- dáng cây
/** kids: số cành con mỗi cấp, at: bắt đầu mọc từ đâu, sp: góc xoè, ra: tỉ lệ dài, up: vươn lên (+) hay rủ (−). */
export const SPECIES = {
  zel: { seed: 5, leaf: [FL.zelA, FL.zelB], bark: SI.barkZ, len: 2.7, rad: 0.25, kids: [5, 6, 4], at: [0.74, 0.28, 0.30], sp: [[0.42, 0.72], [0.55, 0.95], [0.5, 1.0]], ra: [[1.55, 1.85], [0.40, 0.56], [0.42, 0.6]], up: [0.01, 0.035, -0.01, -0.06], wob: [0.05, 0.10, 0.16, 0.2], card: 1.28, flat: 0.55 },
  zelS: { seed: 12, leaf: [FL.zelB, FL.zelA], bark: SI.barkZ, len: 1.9, rad: 0.13, kids: [4, 5, 3], at: [0.62, 0.22, 0.30], sp: [[0.40, 0.75], [0.6, 1.0], [0.5, 1.0]], ra: [[1.2, 1.5], [0.42, 0.6], [0.5, 0.7]], up: [0.01, 0.04, 0, -0.05], wob: [0.05, 0.10, 0.16, 0.2], card: 1.08, flat: 0.5 },
  cam: { seed: 31, leaf: [FL.camA, FL.camA], bark: SI.barkC, len: 2.3, rad: 0.33, kids: [6, 6, 4], at: [0.60, 0.25, 0.25], sp: [[0.55, 1.05], [0.6, 1.1], [0.6, 1.1]], ra: [[1.45, 1.8], [0.42, 0.62], [0.42, 0.6]], up: [0.01, 0.02, 0.03, 0], wob: [0.08, 0.16, 0.2, 0.24], card: 1.32, flat: 0.35 },
  map: { seed: 47, leaf: [FL.mapA, FL.mapA], bark: SI.barkS, len: 1.35, rad: 0.13, kids: [5, 5, 3], at: [0.45, 0.20, 0.25], sp: [[0.6, 1.0], [0.55, 1.0], [0.5, 1.0]], ra: [[1.7, 2.2], [0.42, 0.62], [0.45, 0.65]], up: [0.01, 0, -0.02, -0.08], wob: [0.10, 0.16, 0.2, 0.2], card: 1.05, flat: 0.8 },
};
const memo = {};
function grow(id) {
  if (memo[id]) return memo[id]; const o = SPECIES[id], r = mulberry(o.seed), segs = [], tips = [];
  const rec = (p, d, len, rad, lv) => {
    const n = [9, 8, 5, 3][lv], P = [p.clone()], R = [rad], E = [d.clone()]; let q = p, e = d.clone(); for (let i = 1; i <= n; i++) { e = e.clone(); e.x += r.range(-1, 1) * o.wob[lv]; e.z += r.range(-1, 1) * o.wob[lv]; e.y += o.up[lv] + r.range(-0.5, 0.5) * o.wob[lv]; e.normalize(); q = q.clone().addScaledVector(e, len / n); P.push(q); E.push(e); R.push(rad * (1 - (i / n) * [0.42, 0.72, 0.75, 0.7][lv])); } segs.push([P, R, lv]);
    const at = (t) => { const f = Math.min(n - 1e-3, t * n), i = f | 0; return [P[i].clone().lerp(P[i + 1], f - i), E[i + 1], R[i] + (R[i + 1] - R[i]) * (f - i)]; };
    if (lv === 3) { for (let i = 1; i <= n; i++) tips.push([P[i], E[i], 0.86 + 0.06 * i]); return; } if (lv === 2) for (let i = 2; i < n; i++) tips.push([P[i], E[i], 0.9]); const K = o.kids[lv], az0 = r() * TAU; for (let k = 0; k < K; k++) { const t = o.at[lv] + (1 - o.at[lv]) * ((k + 0.35 + r() * 0.4) / K), [b, ax, rr] = at(Math.min(1, t)), s = r.range(...o.sp[lv]) * (lv === 0 && k === K - 1 ? 0.35 : 1), a = az0 + k * 2.39996 + r.range(-0.3, 0.3), side = V(Math.cos(a), 0, Math.sin(a)); side.addScaledVector(ax, -side.dot(ax)).normalize(); const nd = ax.clone().multiplyScalar(Math.cos(s)).addScaledVector(side, Math.sin(s)).normalize(); rec(b, nd, len * r.range(...o.ra[lv]) * (lv ? 1 - 0.42 * t : 1), rr * [0.62, 0.55, 0.5][lv], lv + 1); }
    tips.push([P[n], E[n], 1.05]);
  }; rec(V(0, -0.15, 0), V(0.02, 1, 0.015).normalize(), o.len + 0.15, o.rad, 0);
  const lo = V(9, 9, 9), hi = V(-9, -9, -9); for (const [p] of tips) { lo.min(p); hi.max(p); } const c = lo.clone().add(hi).multiplyScalar(0.5), h = hi.clone().sub(lo).multiplyScalar(0.5).addScalar(o.card * 0.45); return (memo[id] = { o, segs, tips, c, h, H: hi.y + o.card * 0.5, R: Math.max(h.x, h.z) });
}
/** lvl: 0 gần, 1 vừa, 2 xa. Trả về lưới gỗ và lưới lá. */
export function treeGeo(id, lvl) {
  const T = grow(id), { o, segs, tips, c, h } = T, w = new Wood(o.bark), K = new Leafs(), r = mulberry(o.seed * 7 + lvl), rel = (p) => V((p.x - c.x) / h.x, (p.y - c.y) / h.y, (p.z - c.z) / h.z), wao = (p) => { const k = Math.min(1, rel(p).length()); return p.y < c.y - h.y * 0.75 ? 1 : 0.42 + 0.5 * k * k; };
  for (const [P, R, lv] of segs) { if (lvl && lv > (lvl === 1 ? 2 : 1)) continue; const S = [[14, 8, 5, 3], [8, 5, 3, 0], [5, 3, 0, 0]][lvl][lv], st = lvl === 0 ? 1 : lvl === 1 ? 2 : 4, p = [], q = []; P.forEach((x, i) => { if (i % st === 0 || i === P.length - 1) { p.push(x); q.push(R[i]); } }); w.tube(p, q, S, lv || lvl === 2 ? 0 : 0.75, wao); }
  const f = (p) => { const q = rel(p), k = Math.min(1.1, q.length()); return { n: V(q.x, q.y * 0.9 + 0.35, q.z), ao: Math.max(0.12, Math.min(1, (0.16 + 0.84 * Math.max(0, (k - 0.3) / 0.7) ** 1.4) * (0.66 + 0.34 * Math.min(1, Math.max(0, q.y * 0.5 + 0.62))))) }; };
  // xa thì ít tấm hơn nhưng to hơn, chọn các đầu cành cách đều nhau để tán không thủng
  let pick = tips, per = 2, sz = o.card * 0.84; if (lvl) { const want = lvl === 1 ? Math.round(tips.length * 0.42) : 30, D = tips.map(() => 1e9); pick = []; let i = 0; for (let k = 0; k < want; k++) { pick.push(tips[i]); let b = 0, bi = 0; tips.forEach(([p], j) => { D[j] = Math.min(D[j], p.distanceToSquared(pick[k][0])); if (D[j] > b) { b = D[j]; bi = j; } }); i = bi; } per = 2; sz = o.card * (lvl === 1 ? 1.12 : 2.25); }
  for (const [p, d, s] of pick) for (let q = 0; q < per; q++) { const out = V(p.x - c.x, 0, p.z - c.z).normalize(), a = r() * TAU, dir = d.clone().multiplyScalar(0.9).addScaledVector(out, 0.35).add(V(Math.cos(a) * 0.75, r.range(-0.35, 0.45), Math.sin(a) * 0.75)).normalize(), nn = V(r.range(-1, 1), 0, r.range(-1, 1)).multiplyScalar(1 - o.flat * 0.6).addScaledVector(UP, o.flat).add(V(r.range(-0.4, 0.4), r.range(-0.3, 0.3), r.range(-0.4, 0.4))); const z = sz * s * r.range(0.82, 1.14); K.spray(p.clone().addScaledVector(dir, -z * 0.34), dir, nn, z, o.leaf[r() < 0.6 ? 0 : 1], lvl === 0 ? 2 : 1, r.range(0.04, 0.22), r(), f, 0.8); }
  if (lvl < 2 && id !== 'map') for (let k = 0; k < (lvl ? 5 : 9); k++) { const a = k * 2.4 + r(), y = r.range(0, 1.5), R = o.rad * 1.02 + 0.05, n = V(Math.cos(a), 0.25, Math.sin(a)); K.spray(V(Math.cos(a) * R, y - 0.1, Math.sin(a) * R), V(r.range(-0.2, 0.2), 1, r.range(-0.2, 0.2)), n, o.rad * r.range(3.0, 4.4), FL.ivy, 1, 0, r(), () => ({ n, ao: 0.8 }), 0.05); }
  return { wood: w.geo(), leaf: K.geo(), R: T.R, H: T.H };
}
/** Bụi: nhành toả từ gốc. */
export function bushGeo(lvl, layer = FL.broA, seed = 3) { const K = new Leafs(), r = mulberry(seed), n = [30, 15, 6][lvl], f = (p) => { const k = Math.min(1, Math.hypot(p.x, p.y * 0.9, p.z) / 0.95); return { n: V(p.x, p.y * 0.8 + 0.4, p.z), ao: 0.16 + 0.84 * k * k * (0.55 + 0.45 * Math.min(1, Math.max(0, p.y))) }; }; for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 0.5, e = Math.acos(1 - ((i + 0.5) / n) * 0.92), d = V(Math.cos(a) * Math.sin(e), Math.cos(e) + 0.12, Math.sin(a) * Math.sin(e)).normalize(), z = [0.78, 0.98, 1.35][lvl] * r.range(0.8, 1.2); K.spray(V(d.x * 0.10, 0.02 + d.y * 0.08, d.z * 0.10), d, V(r.range(-1, 1), 0.9, r.range(-1, 1)), z, layer, lvl ? 1 : 2, r.range(0.05, 0.25), r(), f, 0.5); } return K.geo(); }
/** Ụ sắn dây hay thường xuân trùm: các thảm lá áp lên một mô tròn. */
export function moundGeo(lvl, layer = FL.kudzu, seed = 9, rx = 1.25, ry = 0.85) { const K = new Leafs(), r = mulberry(seed), n = [26, 14, 6][lvl]; for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * 0.4, e = Math.acos(1 - ((i + 0.5) / n) * 1.02), nn = V(Math.cos(a) * Math.sin(e) / rx, Math.cos(e) / ry, Math.sin(a) * Math.sin(e) / rx).normalize(), c = V(Math.cos(a) * Math.sin(e) * rx, Math.max(0.02, Math.cos(e) * ry), Math.sin(a) * Math.sin(e) * rx), z = [0.95, 1.2, 1.8][lvl] * r.range(0.85, 1.2), up = V(r.range(-0.4, 0.4), 1, r.range(-0.4, 0.4)).addScaledVector(nn, 0.2); up.addScaledVector(nn, -up.dot(nn)).normalize(); K.spray(c.clone().addScaledVector(up, -z * 0.5).addScaledVector(nn, r.range(0, 0.12)), up, nn, z, layer, lvl ? 1 : 2, 0.03, r(), (p) => ({ n: nn, ao: 0.35 + 0.65 * Math.min(1, Math.max(0, p.y / ry)) }), 0.35); } return K.geo(); }
/** Khóm cỏ cao: ba tấm bắt chéo. */
export function tuftGeo(layer, lvl) { const K = new Leafs(), n = lvl ? 2 : 3; for (let i = 0; i < n; i++) { const a = i / n * Math.PI + 0.3, d = V(Math.sin(a) * 0.12, 1, -Math.cos(a) * 0.12); K.spray(V(Math.sin(a) * 0.06, -0.03, -Math.cos(a) * 0.06), d, V(Math.sin(a), 0, -Math.cos(a)), 1, layer, lvl ? 1 : 2, 0, 0.3 + i * 0.2, (p) => ({ n: V(p.x * 0.8, 1, p.z * 0.8), ao: 0.30 + 0.70 * Math.min(1, Math.max(0, p.y * 1.4)) }), 1.5); } return K.geo(); }
/** Rèm dây leo rủ từ mép tường: xếp nhiều đoạn cho lá không bị kéo dãn. */
export function vine(K, x, y, z, a, w, L, r) { const n = V(Math.cos(a), 0.25, Math.sin(a)), t = V(-Math.sin(a), 0, Math.cos(a)), W = Math.max(0.55, w * 1.25), u0 = r() * 0.45, u1 = u0 + 0.55, pc = Math.max(1, Math.round((L - 0.9) / 0.62) + 1), sc = W / 0.55; let Y = y, h = r(); for (let k = 0; k < pc; k++) { const last = k === pc - 1, v0 = last ? 0 : 0.02, v1 = last ? 1 : 0.55, H = Math.min((v1 - v0) * sc, last ? Math.max(0.5, Y - y + L) : 9), ox = r.range(-0.05, 0.05), oz = 0.03 + r() * 0.10, q = []; for (const [yy, vv] of [[Y + 0.06, v0], [Y - H, v1]]) for (const e of [0, 1]) { const s = (e - 0.5) * W + ox; q.push(K.v(V(x + t.x * s + n.x * oz, yy, z + t.z * s + n.z * oz), n, e ? u1 : u0, vv, FL.vines, 0.25 + 0.5 * Math.min(1, (y - yy) / 3), 0.85, h)); } K.I.push(q[0], q[2], q[3], q[0], q[3], q[1]); Y -= H * 0.9; if (Y < y - L) break; } }
