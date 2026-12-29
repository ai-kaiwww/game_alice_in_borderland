import * as THREE from 'three';
import { G } from './globals.js';
import { SURF, CLOTH } from './surfdata.js';

/** Số lớp của từng loại bề mặt quét, và của từng loại lá. */
export const SI = Object.fromEntries(SURF.map((s, i) => [s[0], i])), FL = { zelA: 0, zelB: 1, camA: 2, broA: 3, mapA: 4, kudzu: 5, ivy: 6, vines: 7, tuft: 8, pampas: 9, sheet: 10, farA: 11, farB: 12 };
export const FLORA = 11, CL = Object.fromEntries(CLOTH.map((c, i) => [c, i]));
const n = SURF.length, f = (v) => (Number.isInteger(v) ? v + '.' : String(v)), D = Object.entries(SI).map(([k, i]) => `#define L_${k} ${i}`).join('\n');
/** Đọc bề mặt quét. t: màu đã chuẩn hoá (trung bình 1), n: độ nghiêng, r: độ nhám. Hai lần đọc lệch chỗ được pha bằng hạt nhiễu theo khung hình nên chỉ tốn một lần đọc. */
export const SURF_GLSL = /* glsl */ `
precision highp sampler2DArray;
${D}
uniform sampler2DArray uSA,uSN,uSH,uFA,uFN;
const vec3 SC[${n}]=vec3[${n}](${SURF.map((s) => `vec3(${s[2].map(f).join()})`).join()});
const float SQ[${n}]=float[${n}](${SURF.map((s) => f(+(1 / s[1]).toFixed(5))).join()}), SR[${n}]=float[${n}](${SURF.map((s) => f(s[3])).join()});
struct SF{ vec3 t; vec2 n; float r; };
float sJit=.5;
float ignF(){ return fract(52.9829189*fract(dot(gl_FragCoord.xy+5.588238*uFrame,vec2(.06711056,.00583715)))); }
vec2 sShift(vec2 m,float L){ float i=floor(texture2D(uNoise,m*.019+L*.17).r*11.+(sJit-.5)*.5); return fract(sin(vec2(i*12.9898,i*78.233)+L)*43758.5453)*23.; }
SF surf(vec2 m,vec2 dx,vec2 dy,int L,bool rnd){ if(uLite>.5) return SF(vec3(1.),vec2(0.),SR[L]); float q=SQ[L]; if(rnd) m+=sShift(m,float(L)); vec3 u=vec3(m*q,float(L)); dx*=q*.7; dy*=q*.7; vec3 a=textureGrad(uSA,u,dx,dy).rgb, b=textureGrad(uSN,u,dx,dy).rgb; return SF(a*2.5,b.xy*2.-1.,b.z); }
float surfH(vec2 m,vec2 dx,vec2 dy,int L,float z){ float q=SQ[L]*z; return textureGrad(uSH,vec3(m*q,float(L)),dx*q*.7,dy*q*.7).r; }
mat2 rot(float a){ float c=cos(a), s=sin(a); return mat2(c,-s,s,c); }
// một chiếc lá trong bảng 4×4: f tính từ tâm lá (±.5), trả màu và độ phủ
vec4 leafAt(vec2 f,vec2 dx,vec2 dy,float cell,out vec2 nn){ nn=vec2(0.); vec2 u=f+.5; if(u.x<.01||u.y<.01||u.x>.99||u.y>.99) return vec4(0.); vec3 q=vec3((vec2(mod(cell,4.),floor(cell*.25))+vec2(u.x,1.-u.y))*.25,10.); vec3 b=textureGrad(uFN,q,dx*.25,dy*.25).rgb; if(b.b<.4) return vec4(0.,0.,0.,b.b*.5); nn=b.xy*2.-1.; return vec4(textureGrad(uFA,q,dx*.25,dy*.25).rgb,1.); }
`;

const arr = (size, count, srgb, data, aniso, fmt = THREE.RGBAFormat) => { const t = new THREE.DataArrayTexture(data, size, size, count); t.format = fmt; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.unpackAlignment = 1; if (data) t.needsUpdate = true; else { t.source.dataReady = false; t.needsUpdate = true; } return t; };
const bmp = async (u, o = {}) => createImageBitmap(await (await fetch(u)).blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none', ...o });
const pixels = (b) => { const c = new OffscreenCanvas(b.width, b.height), g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(b, 0, 0); b.close?.(); return g.getImageData(0, 0, c.width, c.height).data; };

const SKIN = 6, WEAR = 15; // số lớp ảnh da và ảnh áo quần
/** Bộ ảnh quét: nạp bản nhỏ trước để vào game nhanh, bản nét nạp dần từng lớp mỗi khung hình nên không khựng. */
export class Skins {
  constructor(r) { this.r = r; this.q = []; this.size = 0; this.job = 0; this.sharp = false; }
  async small() {
    const [a, b, h, c, d, e, f, g] = await Promise.all(['sa.webp', 'sn.webp', 'h.webp', 'cloth.avif', 'fsa.webp', 'fsn.webp', 'sd.webp', 'sg.webp'].map(async (u) => pixels(await bmp('/tex/' + u)))), r8 = new Uint8Array(h.length / 4); for (let i = 0; i < r8.length; i++) r8[i] = h[i * 4]; const u8 = (x) => new Uint8Array(x.buffer);
    G.uSA.value = arr(256, n, 1, u8(a), 4); G.uSN.value = arr(256, n, 0, u8(b), 4); G.uSH.value = arr(512, n, 0, r8, 4, THREE.RedFormat); G.uCloth.value = arr(512, CLOTH.length, 0, u8(c), 4); G.uFA.value = arr(256, FLORA, 1, u8(d), 4); G.uFN.value = arr(256, FLORA, 0, u8(e), 4); G.uPS.value = arr(256, SKIN, 1, u8(f), 4); G.uPG.value = arr(256, WEAR, 0, u8(g), 4); for (const k of ['uSA', 'uSN', 'uSH', 'uCloth', 'uFA', 'uFN', 'uPS', 'uPG']) this.r.initTexture(G[k].value);
  }
  /** Chọn cỡ ảnh theo mức đồ họa: 1024 hoặc 512. */
  want(size) {
    if (size === this.size) return; this.size = size; const job = ++this.job; this.q.length = 0; this.sharp = false; const A = Math.min(8, this.r.capabilities.getMaxAnisotropy()), sets = [['uPS', SKIN, 1, (i) => 'd' + i], ['uPG', WEAR, 0, (i) => 'g' + i], ['uSA', n, 1, (i) => 'a' + i], ['uSN', n, 0, (i) => 'n' + i], ['uFA', FLORA, 1, (i) => 'f' + i + 'a'], ['uFN', FLORA, 0, (i) => 'f' + i + 'n']].map(([k, c, s, l]) => ({ k, c, l, left: c, t: arr(size, c, s, null, A) })); this.sets = sets; const list = []; for (const s of sets) for (let i = 0; i < s.c; i++) list.push([s, i]);
    const run = async () => { while (list.length && job === this.job) { const [s, i] = list.shift(), id = String(i).padStart(2, '0'); const b = await bmp(`/tex/${s.l(id)}.avif`, size === 1024 ? {} : { resizeWidth: size, resizeHeight: size, resizeQuality: 'high' }); if (job === this.job) this.q.push([s, i, b]); else b.close(); } }; for (let i = 0; i < 6; i++) run().catch((e) => console.warn('ảnh quét', e));
  }
  /** Gọi mỗi khung hình: đẩy tối đa `k` lớp lên card đồ họa. */
  step(k = 1) {
    while (k-- > 0 && this.q.length) { const [s, i, b] = this.q.shift(); if (!s.up) { this.r.initTexture(s.t); s.up = 1; } s.t.generateMipmaps = s.left === 1; const src = new THREE.Texture(b); this.r.copyTextureToTexture(src, s.t, null, _p.set(0, 0, i)); b.close(); s.t.generateMipmaps = true; if (--s.left === 0) { const old = G[s.k].value; G[s.k].value = s.t; old?.dispose(); this.sharp = this.sets.every((x) => x.left === 0); } }
  }
}
const _p = new THREE.Vector3();
