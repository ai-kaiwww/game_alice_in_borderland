import { $t } from '../../core/lang.js';
import * as THREE from 'three';
import { Trial } from '../trial.js';
import { G, keepAlpha } from '../../gfx/globals.js';
import { clamp, damp, smooth } from '../../core/util.js';
const CX = 306, CZ = -384, RD = 9.4, RAIL = 14, N = 5, TALL = 1.74, RT = 1024, LAPS = [{ t: 23, h: 9.4 }, { t: 18, h: 6.6 }, { t: 15, h: 4.7 }], LOW = 3.9, GAP = 1.55, HALF = 0.27;
const TAU = Math.PI * 2, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
/**
 * ♠8 «Chạm Bóng» (trò tự nghĩ). Một ngọn đèn chạy vòng quanh sàn tròn, mỗi vòng một thấp và nhanh hơn nên bóng người dài mãi ra. Hai cái bóng chạm nhau thì cả hai người cùng tan.
 * Mọi cái bóng đều toả ra từ một ngọn đèn nên không bao giờ cắt nhau; chúng chỉ chạm khi hai người thẳng hàng với đèn. Đứng thành một hàng vuông góc với đèn rồi xoay theo như kim đồng hồ là sống cả.
 * Trong sáu người có một bản sao: nó không có bóng.
 */
export class ChamBong extends Trial {
  static info = { id: 'S8', suit: 'spade', rank: 8, name: $t('Chạm Bóng'), place: $t('Sân vận động Bắc'), at: [CX, CZ], R: RD - 0.35, desk: [CX + 19.5, CZ + 6.5, -1.2], players: 6, time: $t('khoảng 1 phút'), rules: [$t('Ngọn đèn chạy quanh sàn ba vòng. Mỗi vòng thấp hơn và nhanh hơn.'), $t('Hai cái bóng chạm nhau thì cả hai người tan biến.'), $t('Còn đứng trên sàn khi đèn tắt là sống.')], hint: $t('<kbd>E</kbd> gọi mọi người đứng thành hàng. Ai không có bóng? <kbd>Q</kbd> hai lần để chỉ ra.') };
  static stage(host) { const S = Object.create(ChamBong.prototype); Object.assign(S, { host, g: host.g, meshes: [], ang: 0.6, lh: LAPS[0].h, shade: [] }); S.rig(); S.glow(0); return S; }
  glow(k) { const on = k > 0.02; for (const m of this.meshes) m.visible = on; this.u.uK.value = k * 0.8; if (on) { this.ang += 0.0016; this.mast(); G.uBulb.value[0].set(this.lx, this.lz, 1, k * 1.1); } this.solid(on || this.host.cur); }
  solid(on) { if (this.host.bong) for (const b of this.host.bong) b.off = !on; }
  /** Sàn đá tròn như mặt đồng hồ mặt trời, ray, xe đèn cột rút. */
  rig() {
    const g = this.g, col = g.col, gy = (this.gy = 0.14); this.top = gy + 0.10; this.host.bong ??= [col.cyl(CX, CZ, RD, gy - 0.3, this.top)]; this.solid(true);
    for (let k = 0; k < 12; k++) this.prop('a_ray', CX, CZ, k * TAU / 12, gy); this.xe = this.prop('a_xe', CX, CZ, 0, gy - 0.02); this.cot = [1.28, 1.0, 0.74].map((s) => { const m = this.prop('a_cot', CX, CZ, 0, gy); m.scale.set(s, 1, s); return m; }); this.chao = this.prop('a_chao', CX, CZ, 0, gy); this.chao.rotation.order = 'YXZ';
    this.rt = this.host.bongRT ??= new THREE.WebGLRenderTarget(RT, RT, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false });
    this.u = { uK: { value: 0 }, uTime: G.uTime, uNight: G.uNight, uNoise: G.uNoise, uL: { value: new THREE.Vector3() }, tB: { value: this.rt.texture }, uC: { value: new THREE.Vector3(CX, this.top, CZ) }, uWarn: { value: new THREE.Vector4(0, 0, 0, 0) }, uSlot: { value: new THREE.Vector3(0, 0, 0) }, uLap: { value: 0 } };
    const S = 160, P = [], I = []; for (const [r, y] of [[RD, -0.12], [RD, -0.012], [RD - 0.05, 0]]) for (let i = 0; i <= S; i++) { const a = i / S * TAU; P.push(Math.sin(a) * r, y, Math.cos(a) * r); } for (let q = 0; q < 2; q++) for (let i = 0; i < S; i++) { const a = q * (S + 1) + i, b = a + S + 1; I.push(a, a + 1, b, a + 1, b + 1, b); } const c0 = P.length / 3; P.push(0, 0, 0); for (let i = 0; i < S; i++) I.push(2 * (S + 1) + i, 2 * (S + 1) + i + 1, c0);
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I);
    const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.u, vertexShader: 'varying vec3 vW; varying float vY; void main(){ vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; vY=position.y; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vW; varying float vY; uniform sampler2D uNoise,tB; uniform vec3 uL,uC,uSlot; uniform vec4 uWarn; uniform float uK,uTime,uNight,uLap;
      float ln(float d,float w){ float f=fwidth(d); return 1.-smoothstep(w,w+max(f*1.4,.004),abs(d)); }
      void main(){ vec2 p=vW.xz-uC.xz; float r=length(p), a=atan(p.x,p.y), R=${RD.toFixed(2)};
        float n1=texture2D(uNoise,vW.xz*.083).r, n2=texture2D(uNoise,vW.xz*.47+.3).g, n3=texture2D(uNoise,vW.xz*2.3+.7).b;
        vec3 st=mix(vec3(.50,.485,.44),vec3(.70,.68,.62),n1*.6+n2*.4)*(.86+.24*n3); float stain=smoothstep(.55,.80,n1*.55+n2*.45); st=mix(st,vec3(.33,.34,.29),stain*.45);
        // mạch đá: vòng đồng tâm và nan quạt so le
        float ri=floor(r/1.88), k=ri<1.?6.:ri<3.?12.:24., f=(fract((a/6.28318+.5)*k+mod(ri,2.)*.5)-.5)/k*6.28318*max(r,.3), g1=ln(mod(r+.94,1.88)-.94,.007), g2=ri<1.?0.:ln((abs(f)-3.14159/k*r),.007); st*=1.-.55*max(g1,g2); float tone=fract(sin(ri*17.3+floor((a/6.28318+.5)*k+mod(ri,2.)*.5)*4.7)*91.7); st*=.90+.18*tone;
        // vạch giờ khảm đồng
        float h=(fract(a/6.28318*12.+.5)-.5)/12.*6.28318*r, big=step(.5,fract((floor(a/6.28318*12.+.5)+.5)/3.)*1.); float tick=ln(h,.045)*step(R-1.15,r)*step(r,R-.42); float rim=max(ln(r-(R-.28),.022),ln(r-(R-1.30),.010)); float brass=max(tick,rim); st=mix(st,vec3(.62,.45,.20)*(.8+.4*n3),brass*.9);
        // ánh đèn rọi xiên thật từ chao đèn
        vec3 d=uL-vW; float l=length(d), nl=max(d.y/l,0.); vec2 e=texture2D(uNoise,vW.xz*1.9).rg-.5; nl=max(nl+dot(e,normalize(d.xz))*.055*(1.-brass),0.); float lit=(.16+.84*nl)*46./(l*l*.55+42.); 
        // bóng người: gần chân thì sắc, càng xa càng nhoà
        vec2 uv=p/(2.*R)+.5; float sh=0.; if(r<R){ vec2 q=textureLod(tB,uv,4.2).rg; float hh=q.g/max(q.r,1e-3), rad=.012+.115*hh, lod=max(log2(rad*${(RT / (2 * RD)).toFixed(1)}*.55),0.); float j=fract(52.98*fract(dot(gl_FragCoord.xy,vec2(.0671,.00584))))*6.283; for(int i=0;i<10;i++){ float t=(float(i)+.5)/10.; float an=j+float(i)*2.39996; sh+=textureLod(tB,uv+vec2(cos(an),sin(an))*sqrt(t)*rad/(2.*R),lod).r; } sh=smoothstep(.12,.88,sh/10.); }
        vec3 warm=vec3(1.,.83,.56), sky=vec3(.050,.075,.125)*mix(3.,.44,uNight); vec3 c=st*(sky+warm*pow(max(lit,0.),1.35)*1.62*uK*(1.-sh*.985)); c*=1.-sh*.45;
        // chỗ bóng sắp chạm: mép sáng đỏ cam báo trước; chỗ đứng của bạn trong hàng: vòng ngọc
        if(uWarn.w>0.){ float dw=length(vW.xz-uWarn.xy); c+=vec3(1.,.42,.12)*uWarn.w*(exp(-dw*dw*5.)*.55+ln(dw-uWarn.z,.02)*.8)*uK; }
        if(uSlot.z>0.){ float ds=length(vW.xz-uSlot.xy); c+=vec3(.42,1.,.80)*uSlot.z*(ln(ds-.42,.022)*(.75+.25*sin(uTime*4.))+.10*smoothstep(.42,.0,ds))*(1.-sh*.5); }
        if(vY<-.005) c*=.55; gl_FragColor=vec4(c,1.); }` })); keepAlpha(m.material); m.position.set(CX, this.top, CZ); m.layers.enable(1); g.scene.add(m); this.meshes.push(m); this.san = m;
    // quầng sáng quanh chao đèn, luôn quay về ống kính
    const hq = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec2 vU; uniform vec3 uL; void main(){ vU=uv*2.-1.; vec4 v=viewMatrix*vec4(uL,1.); v.xy+=position.xy*7.5; v.z+=.5; gl_Position=projectionMatrix*v; }', fragmentShader: 'varying vec2 vU; uniform float uK; void main(){ float r=length(vU); if(r>1.) discard; float g=pow(max(1.-r,0.),3.2)*.42+exp(-r*r*70.)*.9; gl_FragColor=vec4(vec3(1.,.84,.58)*g*uK,1.); }' })); keepAlpha(hq.material, true); hq.frustumCulled = false; hq.renderOrder = 5; g.scene.add(hq); this.meshes.push(hq);
    this.sc = new THREE.Scene(); this.sc.matrixWorldAutoUpdate = false; this.cam = new THREE.Camera(); this.shade = []; this.mast(); this.cast();
  }
  /** Đặt xe đèn theo góc và độ cao: ba đốt cột trượt vào nhau. */
  mast() {
    const a = this.ang, x = CX + Math.sin(a) * RAIL, z = CZ + Math.cos(a) * RAIL, H = this.lh, b = this.gy + 0.98; this.lx = x; this.lz = z; this.xe.position.set(x, this.gy, z); this.xe.rotation.y = a + Math.PI / 2; const room = Math.max(0, H - 0.95 - b - 3.1), off = [0, Math.min(2.85, room / 2), Math.min(5.7, room)]; this.cot.forEach((m, i) => { m.position.set(x, b + off[i], z); m.rotation.y = a + i * 0.35; const len = Math.min(1, (H - 0.95 - b) / 3.1); m.scale.y = i === 0 ? len : len; });
    this.chao.position.set(x, H, z); this.chao.rotation.set(Math.atan2(H - 0.6, RAIL), a + Math.PI, 0); this.u.uL.value.set(x - Math.sin(a) * 0.35, H - 0.1, z - Math.cos(a) * 0.35);
  }
  /** Mỗi người một cái bóng thật: ép chính thân người đang cử động lên mặt sàn theo tia đèn, vẽ vào một tấm ảnh nhìn từ trên xuống. */
  shades(list) {
    for (const s of this.shade) s.mesh.removeFromParent(); this.mat ??= new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthTest: false, depthWrite: false, blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, uniforms: { uL: this.u.uL, uC: this.u.uC }, vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      uniform vec3 uL,uC; varying float vH; void main(){
      #include <skinbase_vertex>
      vec3 transformed=position;
      #include <skinning_vertex>
      vec3 w=transformed; float h=max(w.y-uC.y,0.), dy=max(uL.y-w.y,.35); vec3 q=uL+(w-uL)*((uL.y-uC.y)/dy); vH=h/dy; gl_Position=vec4((q.x-uC.x)/${RD.toFixed(2)},(q.z-uC.z)/${RD.toFixed(2)},0.,1.); }`, fragmentShader: 'varying float vH; void main(){ gl_FragColor=vec4(1.,min(vH,4.),0.,1.); }' });
    this.shade = list.map((b) => { const mesh = new THREE.SkinnedMesh(b.geo[1], this.mat); mesh.bind(b.skel, _I); mesh.matrixAutoUpdate = false; mesh.frustumCulled = false; this.sc.add(mesh); return { b, mesh }; });
  }
  cast() {
    const r = this.g.r, old = r.getRenderTarget(), auto = r.autoClear, c = r.getClearColor(_c), al = r.getClearAlpha(); for (const s of this.shade) { s.mesh.visible = s.b.root.visible !== false && !s.off; if (s.mesh.visible) { s.b.root.updateMatrixWorld(true); s.b.skel.update(); } } r.setClearColor(0, 0); r.setRenderTarget(this.rt); r.clear(); r.autoClear = false; r.render(this.sc, this.cam); r.setRenderTarget(old); r.autoClear = auto; r.setClearColor(c, al);
  }
  bulbs(k) { const B = G.uBulb.value; B[0].set(this.lx, this.lz, 1, 2.1 * k); for (let i = 1; i < 8; i++) B[i].set(0, 0, 0, 0); }
  setup() {
    this.ang = this.r() * TAU; this.lh = LAPS[0].h; this.rig(); this.u.uK.value = 1; const g = this.g, F = this.recruit(N), P = g.player, D = (this.r() * 6) | 0; F.forEach((f, i) => { const a = (i + 1 + D) / 6 * TAU, q = 3.4 + this.r() * 2.2, x = CX + Math.sin(a) * q, z = CZ + Math.cos(a) * q; Object.assign(f, { goal: null, line: false, th: this.r() * 0.4, fake: false, sure: 0, asked: 0 }); f.kick.set(0, 0, 0); f.vel.set(0, 0, 0); f.pos.set(x, this.top, z); f.yaw = a + Math.PI; f.spin.v = 0; }); const a = D / 6 * TAU; P.put(CX + Math.sin(a) * 4, CZ + Math.cos(a) * 4, this.top, a + Math.PI);
    const c = F.filter((f) => !f.follow), q = c.filter((f) => f.guest); this.fake = (q.length ? q : c.length ? c : F)[(this.r() * (q.length || c.length || F.length)) | 0]; this.fake.fake = true; this.dir = this.r() < 0.5 ? 1 : -1; this.light = 0.25; this.shades([P.body, ...F.filter((f) => !f.fake).map((f) => f.body)]); this.mast(); this.bulbs(1); this.cast();
  }
  begin() { this.lap = 0; this.lt = -3.2; this.told = 0; this.chance = 1; this.calls = 0; this.callT = 0; this.lineA = null; this.om = 0; this.turnAt = 0.30 + this.r() * 0.35; this.g.sound('gong'); this.g.ui.toast($t('Đứng tản ra. Đừng để bóng chạm nhau.'), 3); }
  live() { return this.folk.filter((f) => !f.out); }
  /** Chiều dài bóng của người đứng ở (x, z). */
  reach(x, z, h = TALL) { const L = this.u.uL.value; return Math.hypot(x - L.x, z - L.z) * h / Math.max(0.5, L.y - this.top - h); }
  /** Khoảng hở giữa hai cái bóng (mét, ≤ 0 là chạm). Người gần đèn hơn phủ bóng ra xa, chỉ chạm khi bóng ấy tới được chân người kia. */
  gap(p, q, L = this.u.uL.value) {
    let ax = p.x - L.x, az = p.z - L.z, bx = q.x - L.x, bz = q.z - L.z, ra = Math.hypot(ax, az), rb = Math.hypot(bx, bz); if (ra > rb) [ax, az, bx, bz, ra, rb] = [bx, bz, ax, az, rb, ra]; const len = ra * TALL / Math.max(0.5, L.y - this.top - TALL), t = Math.abs(wrap(Math.atan2(ax, az) - Math.atan2(bx, bz))), wide = 1 + (rb - ra) / Math.max(ra, 1); const side = t * rb - HALF * (1 + wide) * 0.92, along = rb - 0.1 - (ra + len); return along > 0 ? Math.hypot(Math.max(side, 0), along) : side;
  }
  // ---------------------------------------------------------------- gọi đứng thành hàng
  aim() { if (this.state !== 'play' || this.callT > 0 || !this.live().some((f) => !f.line)) return null; return { label: $t('Gọi mọi người đứng thành một hàng'), go: () => this.call() }; }
  /** Hàng vuông góc với tia đèn, người nào đang ở bên nào thì giữ bên ấy. Tin bạn thì vào hàng ngay; bóng càng dài càng dễ nghe. */
  call() {
    const g = this.g; this.callT = 4; this.calls++; g.sound('voice', g.player.pos); g.ui.toast($t('Đứng thành một hàng! Xoay theo đèn!'), 2.2); this.g.player.body.gesture?.('agree'); let n = 0; for (const f of this.live()) if (!f.line) { if (f.mind.trust('an') + this.lap * 0.16 + this.calls * 0.22 > 0.34 + this.r() * 0.36) { f.line = true; f.th = 0; n++; f.mind.see({ who: 'an', act: 'share', t: g.clock, to: f.id }); } } const f = this.live().find((q) => (n ? q.line : !q.line)); if (f) { g.ui.say(f, n ? $t('Nghe đi! Vào hàng!') : $t('Đứng gần nhau để chết chùm à?')); f.body.gesture(n ? 'agree' : 'headshake'); } if (n) this.mine = true; this.slots();
  }
  /** Chia chỗ trong hàng theo thứ tự góc nhìn từ đèn. */
  slots() { const L = this.u.uL.value, me = this.g.player, A = this.live().filter((f) => f.line), a0 = Math.atan2(CX - L.x, CZ - L.z), k = (p) => wrap(Math.atan2(p.x - L.x, p.z - L.z) - a0) * 100; const all = [...A.map((f) => ({ f, k: k(f.pos) })), ...(this.mine ? [{ me: 1, k: k(me.pos) }] : [])].sort((a, b) => a.k - b.k), n = all.length; all.forEach((q, i) => { const s = (i - (n - 1) / 2) * GAP; if (q.me) this.slot = s; else q.f.slot = s; }); }
  spot(s) { const a = this.ang + this.om * 0.22, x = Math.cos(a), z = -Math.sin(a); return [CX - x * s, CZ - z * s]; }
  /** Người chưa vào hàng: nhìn bóng mà né, phản xạ nhanh chậm tuỳ người. */
  npc(f, dt) {
    f.th -= dt; if (f.line) { const [x, z] = this.spot(f.slot || 0), d = Math.hypot(x - f.pos.x, z - f.pos.z); if (d > 0.22) f.go(x, z, d > 1.4 ? 4.6 : 3.4, 0.12); f.face = _v.set(this.lx, 0, this.lz).clone(); return; } if (f.th > 0) return; const T = f.mind.trait; f.th = 0.24 + this.lap * 0.10 + this.r() * (0.45 + this.lap * 0.22) * (1.35 - T.sharp); if (this.stop > 0) f.th += 0.5; const L = this.u.uL.value, w = this.ang + this.om * 0.7 * (T.sharp > 0.6 ? 1 : 0.2), Lf = _l.set(CX + Math.sin(w) * RAIL, L.y, CZ + Math.cos(w) * RAIL), ux = f.pos.x - Lf.x, uz = f.pos.z - Lf.z, r = Math.hypot(ux, uz), tx = uz / r, tz = -ux / r, a = Math.atan2(ux, uz); let s = 0, near = 9;
    for (const q of [...this.live(), this.g.player]) { if (q === f || q.fake) continue; const g = this.gap(f.pos, q.pos, Lf); if (g < near) near = g; if (g < 1.25) { const dA = wrap(a - Math.atan2(q.pos.x - Lf.x, q.pos.z - Lf.z)); s += (dA >= 0 ? 1 : -1) * (1.25 - g); } } const back = Math.hypot(f.pos.x - CX, f.pos.z - CZ); let gx = tx * s * 1.6 - (f.pos.x - CX) * 0.10 * Math.max(0, back - 4), gz = tz * s * 1.6 - (f.pos.z - CZ) * 0.10 * Math.max(0, back - 4); const m = Math.hypot(gx, gz); f.body.sad = near < 0.6 ? 0.7 : 0; f.body.lookAt = _v.set(this.lx, L.y * 0.5, this.lz).clone(); if (m < 0.25) { f.face = _v.set(this.lx, 0, this.lz).clone(); return; } const q = (Math.min(1.5, m) + (near < 0.5 ? 0.9 * this.r() * (1.3 - T.brave) : 0)) / m; f.go(f.pos.x + gx * q, f.pos.z + gz * q, near < 0.9 ? 4.4 - (1 - T.brave) * 0.8 : 2.2, 0.15);
  }
  near(p = this.g.player.pos) { let b = null, d = 3.4; for (const f of this.live()) { const e = Math.hypot(f.pos.x - p.x, f.pos.z - p.z); if (e < d) { d = e; b = f; } } return b; }
  /** Chỉ ra kẻ không có bóng: đúng thì nó tan, thưởng thêm một ngày; sai thì mất lượt và mất lòng. */
  point(f) {
    const g = this.g; this.chance = 0; if (f.fake) { this.bonus = 1; g.ui.say(f, $t('Tiếc quá. Tôi bắt đầu quen làm người rồi.')); f.line = false; f.goal = null; f.out = true; f.dying = 0.001; g.sound('gone', f.pos, 1); g.ui.toast($t('Đúng rồi. Nó không có bóng.'), 3); if (this.mine) this.slots(); } else { f.mind.see({ who: 'an', act: 'accuse', t: g.clock, to: f.id }); f.line = false; g.ui.say(f, $t('Nhìn xuống chân tôi đi! Bóng tôi đây!')); f.body.gesture('headshake'); g.sound('warn'); this.slots(); }
  }
  tick(dt) {
    const g = this.g, P = g.player, Q = LAPS[this.lap]; this.lt += dt; this.callT = Math.max(0, this.callT - dt); const go = this.lt > 0; let want = go ? this.dir * TAU / Q.t : 0; if (go && this.lap === 2 && !this.flip && (this.done || 0) > this.turnAt) { this.flip = 1; this.dir *= -1; this.stop = 0.55; g.sound('warn'); g.sound('lampoff'); g.ui.toast($t('Đèn quay ngược!'), 1.8); } if (this.stop > 0) { this.stop -= dt; want = 0; } if (this.flip) want *= 1.28;
    this.om += (want - this.om) * damp(this.stop > 0 ? 12 : 2.4, dt); this.ang += this.om * dt; if (go) this.done = (this.done || 0) + Math.abs(this.om) * dt / TAU; const nx = LAPS[this.lap + 1]?.h ?? LOW; this.lh += (lerp(Q.h, nx, smooth(0.55, 1, this.done || 0)) - this.lh) * damp(3, dt); this.mast(); this.bulbs(1);
    if ((this.done || 0) >= 1) { this.lap++; this.done = 0; if (this.lap >= 3) { this.lap = 2; this.u.uK.value = 0; this.bulbs(0.1); g.sound('lampoff'); g.audio.tense = 0; return this.end(true); } g.sound('gong'); g.ui.toast(this.lap === 1 ? $t('Vòng hai. Đèn hạ xuống, bóng dài ra.') : $t('Vòng cuối. Đèn chạy nhanh hơn.'), 2.4); }
    for (const f of this.live()) this.npc(f, dt); const A = [{ me: 1, pos: P.pos }, ...this.live().filter((f) => !f.fake)]; let worst = 9, wq = null; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const d = go ? this.gap(A[i].pos, A[j].pos) : 9; if (A[i].me && d < worst) { worst = d; wq = A[j]; } if (d <= 0) { const key = A[i].me ? 'me' : A[i].id, k = key + A[j].id; this.touch ??= {}; this.touch[k] = (this.touch[k] || 0) + dt; if (this.touch[k] > 0.16) return this.hit(A[i], A[j]); } else if (this.touch) this.touch[(A[i].me ? 'me' : A[i].id) + A[j].id] = 0; }
    const W = this.u.uWarn.value, hot = wq && worst < 0.85 ? 1 - Math.max(0, worst) / 0.85 : 0; if (wq) W.set((P.pos.x + wq.pos.x) / 2, (P.pos.z + wq.pos.z) / 2, 0.7, lerp(W.w, hot, damp(10, dt))); else W.w *= 1 - damp(10, dt); if (hot > 0.35 && !(this.beep > 0)) { this.beep = 0.55; g.sound('warn'); } this.beep = Math.max(0, (this.beep || 0) - dt); g.audio.tense = clamp((this.lap + (this.done || 0)) / 3);
    const U = this.u.uSlot.value; if (this.mine) { const [x, z] = this.spot(this.slot || 0); U.set(x, z, lerp(U.z, 1, damp(4, dt))); } this.cast();
    const N1 = this.near(); if (N1 && this.chance && g.input.pressed('shove')) { if (this.sureF === N1 && this.sureT > this.t) this.point(N1); else { this.sureF = N1; this.sureT = this.t + 3; g.ui.toast($t`Bấm Q lần nữa để chỉ ${N1.name} là kẻ không có bóng.`, 2.6); g.sound('warn'); } }
    const tot = (this.lap + (this.done || 0)) / 3; g.ui.trial({ info: this.info, round: this.lap + 1, rounds: 3, time: 1 - tot, sec: 99, life: 1, max: 1, left: this.live().length + 1, note: !go ? $t('Đèn sắp chạy…') : hot > 0.35 ? $t`Bóng bạn sắp chạm bóng ${wq.name}!` : this.mine ? $t('Đứng vào vòng sáng xanh, xoay cùng hàng.') : $t('Né sang bên khi có người thẳng hàng với đèn.') });
  }
  hit(a, b) {
    const g = this.g; g.sound('gone', b.pos, 1); if (a.me) { this.lost = true; g.vit.flash = 1; g.ui.toast($t`Bóng bạn chạm bóng ${b.name}.`, 3); this.remove(b); return this.end(false); } this.remove(a); this.remove(b); g.ui.toast($t`Bóng ${a.name} chạm bóng ${b.name}.`, 3); this.shade.forEach((s) => { if (s.b === a.body || s.b === b.body) s.off = true; }); if (this.mine) this.slots();
  }
  /** Bot: 'win' gọi xếp hàng rồi giữ chỗ, 'lose' đứng yên chờ bóng tới. */
  bot(kind) {
    const P = this.g.player; if (kind === 'lose') { const f = this.live().find((q) => !q.fake); P.auto = f ? { x: f.pos.x + Math.sin(this.ang + Math.PI) * 1.2, z: f.pos.z + Math.cos(this.ang + Math.PI) * 1.2, r: 0.1, sp: 1 } : null; return; }
    if (kind === 'le') { const L = this.u.uL.value; let s = 0; const a = Math.atan2(P.pos.x - L.x, P.pos.z - L.z), r = Math.hypot(P.pos.x - L.x, P.pos.z - L.z); for (const q of this.live()) if (!q.fake) { const g = this.gap(P.pos, q.pos); if (g < 1.6) s += (wrap(a - Math.atan2(q.pos.x - L.x, q.pos.z - L.z)) >= 0 ? 1 : -1) * (1.6 - g); } const m = clamp(s, -1.6, 1.6); P.auto = Math.abs(m) > 0.15 ? { x: P.pos.x + (P.pos.z - L.z) / r * m, z: P.pos.z - (P.pos.x - L.x) / r * m, r: 0.1, sp: 0.9 } : null; return; }
    if (this.lt > -2 && this.aim() && this.callT <= 0) this.call(); if (this.chance && this.mine && this.lap >= 1 && !this.fake.out) this.point(this.fake); if (this.mine) { const [x, z] = this.spot(this.slot || 0); P.auto = { x, z, r: 0.14, sp: Math.hypot(x - P.pos.x, z - P.pos.z) > 1.2 ? 1 : 0.7 }; } else P.auto = null;
  }
  clear() { const g = this.g; g.player.auto = null; for (const q of G.uBulb.value) q.set(0, 0, 0, 0); this.solid(g.sky.night); for (const s of this.shade) s.mesh.removeFromParent(); this.shade = []; this.cast(); for (const f of this.folk) { f.body.lookAt = null; f.face = null; f.body.sad = 0; f.line = false; if (f.fake && !f.guest) { f.out = false; f.dying = 0; f.alive = true; f.body.gone = 0; f.body.u.uGone.value = 0; f.body.root.visible = true; } f.fake = false; } this.san.geometry.dispose(); g.audio.tense = 0; }
}
const lerp = (a, b, t) => a + (b - a) * t, _I = new THREE.Matrix4(), _v = new THREE.Vector3(), _l = new THREE.Vector3(), _c = new THREE.Color();
