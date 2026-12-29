// Mặt nước quanh người bơi: sóng lan thật trong một ô 12,8 m đi theo người, bọt, và phần thân chìm nhìn xuyên qua nước.
import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { G } from './globals.js';
import { WATER_Y } from '../world/layout.js';
import { clamp, smooth } from '../core/util.js';
const N = 256, SPAN = 12.8, DX = SPAN / N, K = 9, C = 0.88;
/** Chỗ thân người đẩy nước: xương, bán kính (m), sức đẩy, lượng bọt. */
const PART = [['Spine2', 0.25, 1.0, 0.25], ['Hips', 0.22, 0.7, 0.10], ['Head', 0.13, 0.55, 0.10], ['LeftHand', 0.10, 0.62, 0.9], ['RightHand', 0.10, 0.62, 0.9], ['LeftForeArm', 0.10, 0.45, 0.35], ['RightForeArm', 0.10, 0.45, 0.35], ['LeftFoot', 0.12, 0.8, 1.2], ['RightFoot', 0.12, 0.8, 1.2]];
export class Ripple {
  constructor(r, scene, camera) {
    this.r = r; this.scene = scene; this.cam = camera; this.on = 0; const o = { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false, generateMipmaps: false }; this.a = new THREE.WebGLRenderTarget(N, N, o); this.b = new THREE.WebGLRenderTarget(N, N, o); this.c = new THREE.Vector2(1e6, 0); this.old = PART.map(() => new THREE.Vector4()); this.now = PART.map(() => new THREE.Vector4()); this.foam = new Float32Array(K); this.dt = 1 / 60;
    this.m = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { t: { value: null }, sh: { value: new THREE.Vector2() }, c0: { value: new THREE.Vector2() }, cc: { value: 0 }, kd: { value: 1 }, fd: { value: 1 }, A: { value: this.old }, B: { value: this.now }, F: { value: this.foam }, uNoise: G.uNoise, uTime: G.uTime }, vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 vUv; uniform sampler2D t,uNoise; uniform vec2 sh,c0; uniform float cc,kd,fd,uTime,F[${K}]; uniform vec4 A[${K}],B[${K}];
      void main(){ const float e=1./${N}.; vec2 u=vUv+sh; vec4 s=texture2D(t,u); vec4 l=texture2D(t,u-vec2(e,0.)),q=texture2D(t,u+vec2(e,0.)),d=texture2D(t,u-vec2(0.,e)),p=texture2D(t,u+vec2(0.,e)); float dg=texture2D(t,u+e).r+texture2D(t,u-e).r+texture2D(t,u+vec2(e,-e)).r+texture2D(t,u+vec2(-e,e)).r; float lap=((l.r+q.r+d.r+p.r)*4.+dg-20.*s.r)/6.;
        float vs=(l.r+q.r+d.r+p.r)*.25-s.r-((l.g+q.g+d.g+p.g)*.25-s.g); float h=s.r+(s.r-s.g+vs*.10)*kd+cc*lap, f=mix(s.b,(l.b+q.b+d.b+p.b)*.25,.10)*fd; vec2 w=c0+(vUv-.5)*${SPAN.toFixed(1)};
        for(int i=0;i<${K};i++){ vec2 a=w-A[i].xy,b=w-B[i].xy; float g=exp(-dot(b,b)/(B[i].z*B[i].z)); h+=A[i].w*exp(-dot(a,a)/(A[i].z*A[i].z))-B[i].w*g; f+=F[i]*g; }
        vec2 o=abs(vUv-.5); float rim=smoothstep(.5,.43,max(o.x,o.y)); if(any(greaterThan(abs(u-.5),vec2(.5)))){ h=0.; s.r=0.; f=0.; } gl_FragColor=vec4((h/(1.+abs(h)*5.))*mix(.9,1.,rim),s.r*mix(.9,1.,rim),min(f,1.6)*rim,1.); }` }); this.q = new FullScreenQuad(this.m);
    this.sub = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false }); G.uSub.value = this.sub.texture; G.uRip.value = this.a.texture; this.patch = null; this.wipe();
  }
  wipe() { const o = this.r.getRenderTarget(), ca = this.r.getClearAlpha(); this.r.getClearColor(_c); this.r.setClearColor(0, 0); for (const t of [this.a, this.b, this.sub]) { this.r.setRenderTarget(t); this.r.clear(); } this.r.setRenderTarget(o); this.r.setClearColor(_c, ca); this.had = false; }
  /** Một giọt rơi hay cú nhảy xuống: đẩy mặt nước tại một điểm. */
  drop(x, z, r, k) { (this.hits ??= []).push([x, z, r, k]); }
  update(dt, P) {
    const b = P.body.b, near = P.body.near < 24, w = P.body.swim, live = w > 0.02 && near; this.on = live ? 1 : Math.max(0, this.on - dt / 5); if (this.patch) this.patch.visible = this.on > 0; G.uRipO.value.w = this.on > 0 ? 1 : 0; this.live = live; if (!(this.on > 0)) { this.had = false; return; } dt = clamp(dt, 0.002, 1 / 30);
    const x = Math.round(P.pos.x / DX) * DX, z = Math.round(P.pos.z / DX) * DX, far = Math.hypot(x - this.c.x, z - this.c.y) > SPAN * 0.4; if (far || !this.had) { this.wipe(); this.c.set(x, z); } const U = this.m.uniforms, sx = (x - this.c.x) / SPAN, sz = (z - this.c.y) / SPAN; this.c.set(x, z);
    PART.forEach(([n, r, k, f], i) => { const e = b[n].matrixWorld.elements, d = e[13] - (n === 'Head' ? -0.04 : 0) - WATER_Y, s = live ? smooth(r * 1.1, -r * 0.6, d) * Math.exp(Math.min(0, d + r) * 2.6) : 0, A = this.old[i], B = this.now[i]; if (!this.had) A.set(e[12], e[14], r, 0); else A.copy(B); B.set(e[12], e[14], r, s * k * 0.017 * w); const v = Math.hypot(B.x - A.x, B.y - A.y) / dt; this.foam[i] = f * s * smooth(0.8, 2.6, v) * dt * 10; });
    if (this.hits) { const [hx, hz, hr, hk] = this.hits.shift(); this.old[0].set(hx, hz, hr, 0); this.now[0].set(hx, hz, hr, hk); this.foam[0] = hk * 9; this.skip = 1; if (!this.hits.length) this.hits = null; } else if (this.skip) { this.old[0].w = 0; this.skip = 0; }
    U.sh.value.set(sx, sz); U.c0.value.set(x, z); U.cc.value = (C * dt / DX) ** 2; U.kd.value = Math.exp(-1.1 * dt) * (dt / this.dt); this.dt = dt; U.fd.value = Math.exp(-dt / 1.5); U.t.value = this.a.texture; const o = this.r.getRenderTarget(); this.r.setRenderTarget(this.b); this.q.render(this.r); this.r.setRenderTarget(o); [this.a, this.b] = [this.b, this.a]; G.uRip.value = this.a.texture; G.uRipO.value.set(x, z, 1 / SPAN, 1); if (this.patch) this.patch.position.set(x, 0, z); this.had = true;
  }
  /** Vẽ riêng phần thân dưới nước vào một ảnh phụ, để mặt nước soi xuống mà thấy (khúc xạ theo gợn sóng). */
  under(P, w, h) {
    const on = this.live && P.body.root.visible, r = this.r, cam = this.cam; G.uSubOn.value.set(1 / w, 1 / h, on ? 1 : 0, P.body.id); if (!on) return; const sw = Math.ceil(w * 0.6), sh = Math.ceil(h * 0.6); if (this.sub.width !== sw || this.sub.height !== sh) this.sub.setSize(sw, sh); if (!this.lit) { this.lit = 1; this.scene.traverse((o) => o.isLight && o.layers.enable(3)); } P.body.mesh.layers.enable(3); const mask = cam.layers.mask, old = r.getRenderTarget(), au = r.shadowMap.autoUpdate; r.shadowMap.autoUpdate = false; cam.layers.set(3); P.body.u.uSubK.value = 1; const ca = r.getClearAlpha(); r.getClearColor(_c); r.setClearColor(0, 0); r.setRenderTarget(this.sub); r.clear(); r.render(this.scene, cam); P.body.u.uSubK.value = 0; r.setClearColor(_c, ca); cam.layers.mask = mask; r.shadowMap.autoUpdate = au; r.setRenderTarget(old);
  }
}
const _c = new THREE.Color();
