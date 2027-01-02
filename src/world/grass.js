import * as THREE from 'three';
import { G, patch, GLSL_COMMON } from '../gfx/globals.js';
import { mulberry, TAU, smooth } from '../core/util.js';
import { SPAN } from './layout.js';

/** Cỏ thật từng lá: ba vành ô cỏ quanh máy quay. CPU chỉ chọn những ô có cỏ và nằm trong tầm nhìn, hình dáng từng lá do card đồ họa tính. */
const RINGS = [{ S: 2.4, a: 0, b: 10, n: 150, bl: 8, seg: 3, w: 0.0050 }, { S: 4.8, a: 10, b: 30, n: 330, bl: 5, seg: 2, w: 0.0078 }, { S: 9.6, a: 30, b: 90, n: 540, bl: 3, seg: 1, w: 0.0185 }];
export class Grass {
  constructor(scene, fields) { this.f = fields; this.k = 1; this.fr = new THREE.Frustum(); this.pm = new THREE.Matrix4(); this.sp = new THREE.Sphere(); this.rings = RINGS.map((o, i) => this.ring(o, i)); for (const r of this.rings) scene.add(r.mesh); }
  ring(o, i) {
    const r = mulberry(77 + i), C = [], T = [], I = [], q = Math.ceil(Math.sqrt(o.n)), cells = []; for (let c = 0; c < q * q; c++) cells.push(c); for (let c = cells.length - 1; c > 0; c--) { const j = (r() * (c + 1)) | 0; [cells[c], cells[j]] = [cells[j], cells[c]]; } let v = 0;
    for (const c of cells) { const x = ((c % q) + r()) / q, z = (((c / q) | 0) + r()) / q, cr = r(), a0 = r() * TAU; for (let b = 0; b < o.bl; b++) { const br = r(), a = a0 + b * 2.39996 + r.range(-0.4, 0.4), s = v; for (let k = 0; k <= o.seg; k++) { const t = k / o.seg; for (const e of k === o.seg ? [0] : [-1, 1]) { C.push(x, z, cr, br); T.push(t, e, a, b / o.bl); v++; } } for (let k = 0; k < o.seg; k++) { const p = s + k * 2; if (k === o.seg - 1) I.push(p, p + 1, p + 2); else I.push(p, p + 1, p + 2, p + 2, p + 1, p + 3); } } }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(v * 3), 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(v * 3), 3)); g.setAttribute('aC', new THREE.Float32BufferAttribute(C, 4)); g.setAttribute('aT', new THREE.Float32BufferAttribute(T, 4)); g.setIndex(I);
    const cap = Math.ceil((2 * o.b) / o.S + 2) ** 2, at = new THREE.InstancedBufferAttribute(new Float32Array(cap * 2), 2); at.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aO', at); g.instanceCount = 0;
    const mesh = new THREE.Mesh(g, this.mat(o, i)); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.name = 'grass'; const N = Math.ceil(SPAN / o.S); return { o, mesh, at, idx: I.length, N, memo: new Int8Array(N * N).fill(-1) };
  }
  /** Ô này có cỏ không: hỏi đúng công thức mà shader dùng, nhớ lại kết quả. */
  has(R, i, j) { const q = j * R.N + i; if (R.memo[q] >= 0) return R.memo[q]; const S = R.o.S, x0 = i * S - SPAN / 2, z0 = j * S - SPAN / 2, n = Math.max(3, Math.ceil(S / 1.2)); let ok = 0; for (let a = 0; a <= n && !ok; a++) for (let b = 0; b <= n; b++) { const x = x0 + (S * a) / n, z = z0 + (S * b) / n; if (smooth(0.28, 0.8, this.f.at(x, z) + (this.f.no(x * 0.043, z * 0.043, 0) - 0.5) * 0.5 + (this.f.no(x * 0.17, z * 0.17, 2) - 0.5) * 0.35) > 0.004) { ok = 1; break; } } return (R.memo[q] = ok); }
  mat(o, i) {
    const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.62 }), u = (this.u ??= { uPx: { value: 0.001 } }), R = { uR: { value: new THREE.Vector4(o.S, o.a, o.b, o.w) } }; if (!i) this.gan = R.uR.value; // gan.y: bán kính không mọc cỏ quanh ống kính (phim dùng để cỏ khỏi che mặt)
    return patch(m, 'grassB' + i, (s) => { Object.assign(s.uniforms, u, R);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${GLSL_COMMON}\n attribute vec2 aO; attribute vec4 aC,aT; uniform vec4 uR; uniform float uPx; varying vec4 vG; varying vec3 vGP,vGN; varying float vE;`)
        .replace('#include <beginnormal_vertex>', /* glsl */`vec3 transformed=vec3(0.,-9999.,0.), objectNormal=vec3(0.,1.,0.); vG=vec4(0.); vGP=vec3(0.); vGN=objectNormal; vE=aT.y;
        { vec3 th=h23(floor(aO*3.)+.5); vec2 cc=aC.xy; if(th.x>.5) cc=cc.yx; if(th.y>.5) cc.x=1.-cc.x; if(th.z>.5) cc.y=1.-cc.y; float rc=fract(aC.z+th.x*7.3), rb=fract(aC.w+th.y*5.1), r3=fract(rb*17.3+rc*5.7), r4=fract(rc*31.7+.13);
          vec2 w=aO+cc*uR.x; float d=length(w-cameraPosition.xz), cl=textureLod(uNoise,w*.043,0.).r, c2=textureLod(uNoise,w*.17,0.).b, gr=textureLod(uGreen,cityUV(w),0.).r, keep=smoothstep(.30,.80,gr+(cl-.5)*.5+(c2-.5)*.35)*1.15;
          if(rc<keep&&d>uR.y*(1.-.24*r4)&&d<uR.z*(1.-.24*r4)*(uR.z>80.?1.-.35*r3:1.)){
            float tall=step(.965,r4)*keep, h=(.09+.42*keep*(.40+rc/max(keep,.3)*.75)*mix(.5,1.35,cl))*(.45+.75*rb)*(1.+tall*.9)*(1.+smoothstep(.78,.98,gr)*(.35+1.1*smoothstep(.35,.65,cl))), a=aT.z+th.z*6.283, t=aT.x, ln=(.18+.75*r3*r3)*(1.-tall*.6); vec2 D=vec2(cos(a),sin(a)), S=vec2(-D.y,D.x);
            float gust=textureLod(uNoise,w*.012-uTime*vec2(.022,.013),0.).r, wd=(sin(uTime*2.1+w.x*.9+w.y*.6+rb*3.)*.30+gust*1.7-.55)*t*t*h*.42*uWind;
            float wp=mix(.72,1.,smoothstep(0.,.22,t))*pow(max(1.-t,0.),.55)*1.25, ww=max(uR.w*(.65+.9*r3)*(1.-tall*.55),d*uPx*.62)*wp; if(uR.z>80.) ww*=1.5;
            vec2 q=D*(.012+.05*rb*step(.01,aT.w)+h*ln*t*t)+S*aT.y*ww+vec2(wd,wd*.55); float y=h*(t-.42*ln*t*t);
            vec2 pd=w-uFocus.xz; float pl=length(pd); q+=pd/max(pl,.05)*smoothstep(.75,.15,pl)*t*.28; y*=1.-.5*smoothstep(.6,.1,pl)*t;
            vec2 hu=cityUV(w); float gl=textureLod(uHeight,hu,0.).r, gn=texelFetch(uHeight,ivec2(floor(w+700.)),0).r, gy=abs(gl-gn)<.45?gl:gn;
            if(gy>-1.) transformed=vec3(w.x+q.x,gy+y-.012,w.y+q.y); float Ty=1.-.84*ln*t, Th=2.*ln*t+.15; vec3 nb=normalize(vec3(-D.x*Ty,Th,-D.y*Ty)); objectNormal=normalize(nb*.55+vec3(0.,.80,0.)+vec3(S.x,0.,S.y)*aT.y*.42); vGN=nb; vG=vec4(t,r3,max(tall,step(.90,fract(rb*7.7))*.8),cl); vGP=transformed; } }`)
        .replace('#include <begin_vertex>', '');
      s.fragmentShader = s.fragmentShader.replace('void main() {', 'varying vec4 vG; varying vec3 vGP,vGN; varying float vE;\n#define TAG(f) (-(f)-.002)\nvoid main() {')
        .replace('#include <color_fragment>', `#include <color_fragment>\n { float t=vG.x, big=texture2D(uNoise,vGP.xz*.013+.6).r; vec3 a=mix(vec3(.030,.052,.013),vec3(.052,.076,.020),vG.y), b=mix(vec3(.100,.150,.036),vec3(.180,.205,.064),vG.y*.65+vG.w*.35); float dry=clamp(smoothstep(.50,.78,big)*.62+vG.z*.55,0.,1.); b=mix(b,mix(vec3(.40,.335,.185),vec3(.285,.215,.110),vG.y),dry); a=mix(a,vec3(.105,.088,.045),dry*.6); b=mix(b,vec3(.36,.30,.165),smoothstep(.80,1.,t)*.55*vG.y); vec3 c=mix(a,b,smoothstep(0.,.85,t)); c*=1.+.16*(1.-abs(vE)*2.2); diffuseColor.rgb=c; }`)
        .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal=normalize(vNormal);')
        .replace('#include <emissivemap_fragment>', `{ vec3 fv=normalize(vFogV*mat3(viewMatrix)); float bk=max(dot(fv,uSunDir),0.); float tr=(.10+.30*abs(dot(normalize(vGN),uSunDir)))*(.25+.75*bk*bk); totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.15,1.25,.45)*uSunLit*RECIPROCAL_PI*1.6*tr*vG.x*citySun(vGP,vec3(0.,1.,0.)); }`)
        .replace('#include <aomap_fragment>', 'float gao=mix(.16,1.,smoothstep(0.,.75,vG.x)); reflectedLight.indirectDiffuse*=gao; reflectedLight.directDiffuse*=mix(.40,1.,vG.x); reflectedLight.directSpecular*=.45*vG.x; reflectedLight.indirectSpecular*=.35*gao;'); });
  }
  quality(k) { this.k = k; for (const R of this.rings) R.mesh.geometry.setDrawRange(0, Math.floor((R.idx / 3) * k) * 3); }
  update(cam, H = 900) {
    const p = cam.position; this.u.uPx.value = (2 * Math.tan((cam.fov * Math.PI) / 360)) / H; this.pm.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); this.fr.setFromProjectionMatrix(this.pm); const top = [24, 40, 70];
    this.rings.forEach((R, l) => { const { S, b, a } = R.o, A = R.at.array; let n = 0; if (p.y < top[l]) { const i0 = Math.floor((p.x - b + SPAN / 2) / S), i1 = Math.floor((p.x + b + SPAN / 2) / S), j0 = Math.floor((p.z - b + SPAN / 2) / S), j1 = Math.floor((p.z + b + SPAN / 2) / S), h = S * 0.72; for (let j = Math.max(0, j0); j <= Math.min(R.N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(R.N - 1, i1); i++) { const x = (i + 0.5) * S - SPAN / 2, z = (j + 0.5) * S - SPAN / 2, d = Math.hypot(x - p.x, z - p.z); if (d - h > b || d + h < a * 0.75 || !this.has(R, i, j)) continue; this.sp.center.set(x, this.f.gy(x, z) + 0.4, z); this.sp.radius = h + 1.2; if (!this.fr.intersectsSphere(this.sp)) continue; A[n * 2] = i * S - SPAN / 2; A[n * 2 + 1] = j * S - SPAN / 2; n++; } }
      R.mesh.geometry.instanceCount = n; R.mesh.visible = n > 0; if (n) { R.at.clearUpdateRanges(); R.at.addUpdateRange(0, n * 2); R.at.needsUpdate = true; } });
  }
}
void G;
