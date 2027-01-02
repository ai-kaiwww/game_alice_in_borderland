import { $t } from '../../core/lang.js';
import * as THREE from 'three';
import { Trial } from '../trial.js';
import { G, keepAlpha } from '../../gfx/globals.js';
import { clamp, damp } from '../../core/util.js';
const CX = 412, CZ = -41, SZ = CZ - 9.6, N = 5, BACK = 0.40, REACH = 1.05, ACTS = 3, TIME = [18, 15, 13];
/** Câu lệnh trên màn ảnh. `ok` xét đúng từng chữ, `bay` là việc người ta hay làm theo thói quen, `dung` là việc nên làm. */
export const LENH = {
  dung: { t: [$t('ĐÈN TẮT'), $t('AI CÒN ĐỨNG'), $t('THÌ MẤT')], n: [4, 5], ok: (p) => p.pose !== 'dung', dung: 'dat', bay: 'ghe', nho: $t('Chỉ cấm đứng. Ngồi đâu cũng được.') },
  cham: { t: [$t('ĐÈN TẮT'), $t('AI KHÔNG CHẠM GHẾ'), $t('THÌ MẤT')], n: [1, 1], ok: (p) => p.pose === 'ghe' || p.near, dung: 'cham', bay: 'ghe', nho: $t('Chỉ cần chạm. Một ghế đủ cho mọi bàn tay.') },
  ngoi: { t: [$t('ĐÈN TẮT'), $t('AI CÒN NGỒI'), $t('THÌ MẤT')], n: [0, 3], ok: (p) => p.pose === 'dung', dung: 'dung', bay: 'dat', nho: $t('Lần này là cấm ngồi.') },
  ghe: { t: [$t('ĐÈN TẮT'), $t('AI NGỒI TRÊN GHẾ'), $t('THÌ MẤT')], n: [5, 6], ok: (p) => p.pose !== 'ghe', dung: 'dung', bay: 'ghe', nho: $t('Ghế đủ cho tất cả. Đó mới là cái bẫy.') },
};
/**
 * ♥3 «Ghế Trống» (trò tự nghĩ). Sáu người trong một rạp chiếu ngoài trời. Đèn tắt ba lần, mỗi lần màn ảnh hiện một câu lệnh.
 * Màn ảnh viết sao thì xét đúng y như vậy: thói quen giành ghế mới là thứ giết người. Mỗi lần chơi đổi câu, đổi thứ tự, đổi số ghế.
 */
export class GheTrong extends Trial {
  static info = { id: 'H3', suit: 'heart', rank: 3, name: $t('Ghế Trống'), place: $t('Rạp Bãi xe Đông'), at: [CX, CZ], R: 9.2, desk: [CX + 5.2, CZ + 11.6, 0.3], players: 6, time: $t('khoảng 2 phút'), rules: [$t('Đèn tắt ba lần. Trước mỗi lần, màn ảnh hiện một câu lệnh.'), $t('Đèn tắt mà làm trái câu lệnh là tan biến.'), $t('Màn ảnh viết sao thì hiểu đúng y như vậy.')], hint: $t('<kbd>E</kbd> ngồi ghế, đứng dậy, nhắc người bên cạnh. <kbd>Q</kbd> ngồi xuống đất. Đứng sát ghế là chạm ghế.') };
  /** Chỗ đặt ghế: n ghế xếp vòng cung mặt về màn ảnh. */
  static spot(i, n) { const a = (i - (n - 1) / 2) * (n > 4 ? 0.27 : 0.30), r = 7.0; return { x: CX + Math.sin(a) * r, z: SZ + 2.4 + Math.cos(a) * r + (n === 1 ? -1.2 : 0), yaw: Math.atan2(-Math.sin(a), -Math.cos(a)) }; }
  static stage(host) { const S = Object.create(GheTrong.prototype); Object.assign(S, { host, g: host.g, meshes: [], chairs: [] }); S.rig(); S.seats(5); S.draw(null); S.glow(0); return S; }
  glow(k) { const on = k > 0.02; for (const m of this.meshes) m.visible = on && (m.userData.i === undefined || m.userData.i < this.chairs.length); this.u.uK.value = k * 0.55; if (this.host.rap) for (const b of this.host.rap) b.off = !on && !this.host.cur; }
  /** Màn ảnh, máy chiếu, bốn cột đèn, sáu ghế. */
  rig() {
    const col = this.g.col, gy = (this.gy = col.ground(CX, CZ, 2, 0.1)); this.prop('a_man', CX, SZ, 0, gy); this.prop('a_chieu', CX + 0.2, CZ + 8.0, 0.0, gy); this.lamp = [[-6.6, -4.6], [6.6, -4.6], [-7.2, 3.6], [7.2, 3.6]].map(([x, z], i) => { this.prop('a_lamp', CX + x, CZ + z, i * 0.8, gy); return [CX + x, CZ + z]; }); this.gheM = Array.from({ length: 6 }, (_, i) => { const m = this.prop('a_ghe', CX, CZ, 0, gy); m.userData.i = i; return m; });
    this.box = this.host.rap ??= [...[-4.72, 4.72].map((x) => col.box(CX + x, SZ, 0.6, 0.6, gy, gy + 6.6)), ...this.lamp.map(([x, z]) => col.cyl(x, z, 0.5, gy, gy + 4)), col.cyl(CX + 0.2, CZ + 8.0, 0.42, gy, gy + 1.6)]; for (const b of this.box) b.off = false;
    const c = (this.cv = document.createElement('canvas')); c.width = 1376; c.height = 768; this.tex = new THREE.CanvasTexture(c); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 8; this.u = { t: { value: this.tex }, uK: { value: 0 }, uTime: G.uTime, uCol: { value: new THREE.Color(1.0, 0.93, 0.80) } };
    const m = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.8), new THREE.ShaderMaterial({ uniforms: this.u, side: THREE.DoubleSide, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec2 vU; uniform sampler2D t; uniform float uK,uTime; uniform vec3 uCol; float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ float f=floor(uTime*18.); vec2 j=vec2(h(vec2(f,1.))-.5,h(vec2(f,2.))-.5)*.0016; vec3 c=texture2D(t,vU+j).rgb; vec2 q=vU-.5; float v=1.-dot(q,q)*1.25, fl=.955+.045*h(vec2(f,3.)); float g=(h(floor(vU*vec2(430.,240.))+f)-.5)*.075; float sx=h(vec2(floor(uTime*3.),7.)); float s=smoothstep(.0016,.0,abs(vU.x-sx))*step(.62,h(vec2(floor(uTime*3.),9.)))*.16; gl_FragColor=vec4((c*(1.+g)+s)*v*fl*uCol*uK*1.55+vec3(.010,.011,.012),1.); }` })); keepAlpha(m.material); m.position.set(CX, gy + 3.95, SZ + 0.03); m.layers.enable(1); this.g.scene.add(m); this.meshes.push(m); this.man = m;
    const R = GheTrong.info.R, ring = new THREE.Mesh(new THREE.RingGeometry(R - 0.06, R + 0.06, 128).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: this.u, vertexShader: 'void main(){ gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform float uK,uTime; void main(){ gl_FragColor=vec4(vec3(.8,.9,1.)*(.32+.16*sin(uTime*2.))*uK,1.); }' })); keepAlpha(ring.material, true); ring.position.set(CX, gy + 0.016, CZ); ring.renderOrder = 3; this.g.scene.add(ring); this.meshes.push(ring);
  }
  /** Xếp lại n ghế. */
  seats(n) { this.chairs = Array.from({ length: n }, (_, i) => ({ i, ...GheTrong.spot(i, n), who: null })); this.gheM.forEach((m, i) => { const c = this.chairs[i]; m.visible = !!c; if (c) { m.position.set(c.x, this.gy, c.z); m.rotation.y = c.yaw; } }); }
  /** Vẽ màn ảnh: khung phim cũ, câu lệnh chữ lớn, dòng giữa là chữ quyết định. o = null thì để màn trống. */
  draw(L, k = 1, note) {
    const c = this.cv.getContext('2d'), W = 1376, H = 768; c.fillStyle = '#f3ead6'; c.fillRect(0, 0, W, H); c.strokeStyle = '#2b2a26'; c.lineWidth = 5; c.strokeRect(38, 38, W - 76, H - 76); c.lineWidth = 2; c.strokeRect(54, 54, W - 108, H - 108); for (const x of [84, W - 84]) for (const y of [84, H - 84]) { c.beginPath(); c.arc(x, y, 13, 0, 7); c.stroke(); } c.fillStyle = '#201f1c'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (L) { const fit = (s, px, w) => { c.font = `700 ${px}px 'Saira Condensed'`; const q = c.measureText(s).width; if (q > w) c.font = `700 ${px * w / q}px 'Saira Condensed'`; }; const T = L.t.map((s, i) => { const a = clamp(k * 3 - i); return s.slice(0, Math.ceil(s.length * a)); }); fit(L.t[0], 150, 1150); c.fillText(T[0], W / 2, 196); fit(L.t[1], 246, 1170); c.fillText(T[1], W / 2, 400); fit(L.t[2], 150, 1150); c.fillText(T[2], W / 2, 602); } else { c.beginPath(); c.arc(W / 2, H / 2, 210, 0, 7); c.stroke(); c.beginPath(); c.arc(W / 2, H / 2, 176, 0, 7); c.stroke(); c.beginPath(); c.moveTo(90, H / 2); c.lineTo(W - 90, H / 2); c.moveTo(W / 2, 70); c.lineTo(W / 2, H - 70); c.stroke(); if (note) { c.font = "700 300px 'Saira Condensed'"; c.fillText(note, W / 2, H / 2 + 12); } }
    this.tex.needsUpdate = true;
  }
  bulbs(k, s = 0.5) { const B = G.uBulb.value; this.lamp.forEach(([x, z], i) => B[i].set(x, z, 1, k)); B[4].set(CX - 2, SZ + 3.0, 1, s); B[5].set(CX + 2, SZ + 3.0, 1, s); for (let i = 6; i < 8; i++) B[i].set(CX + (i - 6.5) * 6, CZ + 1.5, 1, k * 0.55); }
  setup() {
    this.rig(); this.u.uK.value = 1; const g = this.g, F = this.recruit(N); F.forEach((f, i) => { const a = (i - 2) * 0.42, x = CX + Math.sin(a) * 5.6, z = CZ + 3.2 + Math.cos(a) * 1.2; f.no = i; f.goal = null; f.kick.set(0, 0, 0); f.vel.set(0, 0, 0); f.pos.set(x, g.col.ground(x, z, 2, 0.2), z); f.yaw = Math.PI; f.spin.v = 0; this.rise(f); }); g.player.put(CX, CZ + 5.4, undefined, Math.PI); this.me = { an: true, f: g.player, pose: 'dung', ghe: null }; this.acts = 0; this.lost = 0;
    const K = Object.keys(LENH).sort(() => this.r() - 0.5).slice(0, ACTS); if (!K.includes('ngoi') && !K.includes('dung')) K[0] = 'dung'; this.order = K; this.light = 0.34; this.k = 1; this.scr = 1; this.seats(LENH[K[0]].n[1]); this.draw(null); this.bulbs(0.9);
  }
  begin() { this.phase = 'cho'; this.pt = 2.6; this.g.ui.toast($t('Đọc cho kỹ. Màn ảnh không nói thừa chữ nào.'), 3.2); }
  who(f) { return f === this.g.player ? this.me : f; }
  /** Tư thế: 'dung', 'ghe' (kèm ghế), 'dat'. */
  rise(f) { const p = this.who(f) ?? f; if (p.ghe) p.ghe.who = null; p.ghe = null; p.pose = 'dung'; f.body.seat = null; f.body.touch = null; if (f === this.g.player) f.pin = null; }
  sit(f, c) { const p = this.who(f); if (c.who || p.pose === 'ghe') return false; this.rise(f); c.who = f; p.ghe = c; p.pose = 'ghe'; f.body.seat = { y: 0.555, back: BACK, low: 0 }; const x = c.x + Math.sin(c.yaw) * 0.37, z = c.z + Math.cos(c.yaw) * 0.37; if (f === this.g.player) f.pin = { x, z, yaw: c.yaw }; else { f.goal = null; f.hold = { x, z, yaw: c.yaw }; } this.g.sound('mark', f.pos, 0.5); return true; }
  floor(f) { const p = this.who(f); this.rise(f); for (const c of this.chairs) { const dx = f.pos.x - c.x, dz = f.pos.z - c.z, d = Math.hypot(dx, dz) || 1; if (d < 1.0) { f.pos.x = c.x + dx / d * 1.0; f.pos.z = c.z + dz / d * 1.0; } } p.pose = 'dat'; f.body.seat = { y: 0.135, back: 0.44, low: 1 }; const yaw = f === this.g.player ? f.yaw : Math.atan2(CX - f.pos.x, SZ - f.pos.z); if (f === this.g.player) f.pin = { x: f.pos.x, z: f.pos.z, yaw }; else { f.goal = null; f.hold = { x: f.pos.x, z: f.pos.z, yaw }; } this.g.sound('step', f.pos, 0.6); }
  free(p, max = 1.5) { let b = null, d = max; for (const c of this.chairs) if (!c.who) { const q = Math.hypot(c.x - p.x, c.z - p.z); if (q < d) { d = q; b = c; } } return b; }
  dist(p) { return this.chairs.reduce((d, c) => Math.min(d, Math.hypot(c.x - p.x, c.z - p.z)), 99); }
  live() { return this.folk.filter((f) => !f.out); }
  beside() { const p = this.g.player.pos; let b = null, d = 2.0; for (const f of this.live()) { const q = Math.hypot(f.pos.x - p.x, f.pos.z - p.z); if (q < d && !f.told) { d = q; b = f; } } return b; }
  /** Nhắc người bên cạnh: tin hay không tuỳ vào chuyện mình từng làm với họ. */
  tell(f) { const g = this.g; f.told = true; g.sound('voice', g.player.pos); if (f.mind.trust('an') > 0.22 + this.r() * 0.34) { f.plan = this.L.dung; f.think = 0.35; f.mind.see({ who: 'an', act: 'share', t: g.clock, to: f.id }); g.ui.say(f, $t('Ừ, đúng rồi! Cảm ơn bạn.')); f.body.gesture('agree'); } else { g.ui.say(f, $t('Bạn định lừa tôi à?')); f.body.gesture('headshake'); } }
  aim() {
    if (this.phase !== 'chay') return null; const P = this.g.player, m = this.me; if (m.pose !== 'dung') { const f = this.beside(); if (f && this.L) return { label: $t`Nhắc ${f.name}`, go: () => this.tell(f) }; return { label: $t('Đứng dậy'), go: () => this.rise(P) }; } const c = this.free(P.pos, 1.35), f = this.beside(); if (c) return { label: $t('Ngồi xuống ghế (Q: ngồi đất)'), go: () => this.sit(P, c) }; if (f) return { label: $t`Nhắc ${f.name} (Q: ngồi đất)`, go: () => this.tell(f) }; return { label: $t('Ngồi xuống đất'), go: () => this.floor(P) };
  }
  /** Mỗi người đọc câu lệnh theo cách của mình: tỉnh táo thì hiểu, vội thì làm theo thói quen, rồi nhìn nhau mà sửa. */
  think() { const L = this.L; for (const f of this.live()) { const T = f.mind.trait, wise = this.r() < 0.22 + T.sharp * 0.55 + (this.acts > 1 ? 0.08 : 0); f.told = false; f.plan = wise ? L.dung : L.bay; f.think = 0.5 + this.r() * 1.5 + (wise ? 0.8 : 0); f.slow = 1.6 + this.r() * 1.2; f.eye = 1; } }
  npc(f, dt) {
    const g = this.g, me = g.player.pos; f.body.lookAt = f.goal ? null : this.scr > 0.4 ? _a.set(CX, this.gy + 3.2, SZ).clone() : null; if (f.hold) { const h = f.hold, e = damp(8, dt); if (f.pose === 'dung') f.hold = null; else { f.pos.x += (h.x - f.pos.x) * e; f.pos.z += (h.z - f.pos.z) * e; f.vel.set(0, 0, 0); f.face = _b.set(h.x + Math.sin(h.yaw) * 4, 0, h.z + Math.cos(h.yaw) * 4).clone(); } } else f.face = f.goal ? null : _c;
    if (this.phase !== 'chay') return; f.think -= dt; if (f.think > 0) return; const w = f.plan;
    if (w === 'ghe') { if (f.pose === 'ghe') return this.copy(f, dt); if (f.pose === 'dat') this.rise(f); const c = f.want && !f.want.who ? f.want : (f.want = this.chairs.filter((q) => !q.who).sort((a, b) => Math.hypot(a.x - f.pos.x, a.z - f.pos.z) - Math.hypot(b.x - f.pos.x, b.z - f.pos.z))[0]); if (!c) { f.goal = null; f.plan = null; f.think = 0.8; return; } const x = c.x + Math.sin(c.yaw) * 0.42, z = c.z + Math.cos(c.yaw) * 0.42; if (Math.hypot(f.pos.x - x, f.pos.z - z) < 0.34) this.sit(f, c); else if (!f.goal || Math.hypot(f.goal.x - x, f.goal.z - z) > 0.05) f.go(x, z, 3.6, 0.16); }
    else if (w === 'dat') { if (f.pose === 'dat') return this.copy(f, dt); f.goal = null; if (f.speed < 0.5) this.floor(f); }
    else if (w === 'cham') { if (f.pose !== 'dung') this.rise(f); const c = this.chairs[0]; if (!c) return; f.ang ??= Math.atan2(f.pos.x - c.x, f.pos.z - c.z) + (f.no - 2) * 0.10; const x = c.x + Math.sin(f.ang) * 0.72, z = c.z + Math.cos(f.ang) * 0.72; if (Math.hypot(f.pos.x - x, f.pos.z - z) > 0.36) { if (!f.goal) f.go(x, z, 3.2, 0.22); } else this.copy(f, dt); }
    else if (w === 'dung') { if (f.pose !== 'dung') this.rise(f); if (f.pose === 'dung' && this.L.t === LENH.ghe.t) return; this.copy(f, dt); }
    else this.copy(f, dt); void me;
  }
  /** Còn ít giờ mà mình đang sai: nhìn người khác. Tin người chơi thì bắt chước người chơi, không thì đứng chôn chân. */
  copy(f, dt) { if (this.good(f)) return; if (this.left > 5.5 && f.plan) return; f.eye -= dt / f.slow; if (f.eye > 0) return; f.eye = 1; const ok = this.live().filter((e) => e !== f && this.good(e)).length + (this.good(this.g.player) ? 2.2 : 0), p = clamp(0.16 + ok * 0.13 + f.mind.trait.sharp * 0.25 + (this.good(this.g.player) ? f.mind.trust('an') * 0.4 : 0)); if (this.r() < p) { f.plan = this.L.dung; f.think = 0.1; f.want = null; if (this.good(this.g.player)) f.mind.see({ who: 'an', act: 'share', t: this.g.clock, to: null }); } }
  good(f) { const p = this.who(f); return this.L ? this.L.ok({ pose: p.pose, near: this.dist(f.pos) < REACH }) : true; }
  next() {
    const k = this.order[this.acts++], L = (this.L = LENH[k]); this.key = k; const [a, b] = L.n; for (const f of [...this.live(), this.g.player]) this.rise(f); for (const f of this.live()) { f.want = null; f.ang = undefined; f.hold = null; }
    this.seats(a + Math.floor(this.r() * (b - a + 1))); this.phase = 'doc'; this.pt = 0; this.tim = this.left = TIME[this.acts - 1]; this.typed = -1; this.g.sound('gong');
  }
  tick(dt) {
    const g = this.g, P = g.player, m = this.me; this.pt += dt; if (m.pose !== 'dung' && this.phase === 'chay' && g.state === 'play') { const [mx, my] = g.input.move(); if (Math.hypot(mx, my) > 0.5 && !P.auto) this.rise(P); }
    if (this.phase === 'cho') { if (this.pt > 2.6 + 2.4) this.next(); }
    else if (this.phase === 'doc') { const k = clamp((this.pt - 0.5) / 1.5), q = Math.ceil(k * 24); if (q !== this.typed) { this.typed = q; this.draw(this.L, k); if (k > 0 && k < 1) g.sound('tick', null, 0.6); } if (this.pt > 2.4) { this.phase = 'chay'; this.think(); g.sound('mark'); } }
    else if (this.phase === 'chay') { this.left -= dt; const s = Math.ceil(this.left); if (s !== this.sec && s <= 5 && s >= 0) g.sound('tick'); this.sec = s; if (this.left <= 0) { this.phase = 'toi'; this.pt = 0; g.sound('lampoff', null, 2); } }
    else if (this.phase === 'toi') { if (this.pt > 1.7) { this.phase = 'xet'; this.pt = 0; this.judge(); } }
    else if (this.phase === 'xet' && this.pt > (this.dead ? 3.2 : 2.8)) { if (this.dead) return this.end(false); if (this.acts >= ACTS) { this.bonus = this.lost ? 0 : 1; return this.end(true); } this.next(); }
    const on = this.phase === 'toi' ? 0 : 1; this.k += (on - this.k) * damp(on ? 14 : 9, dt); this.scr += ((this.phase === 'toi' ? 0 : 1) - this.scr) * damp(12, dt); this.u.uK.value = this.scr; this.light = 0.34 * this.k; const fl = this.phase === 'chay' && this.left < 5 ? 0.82 + 0.18 * Math.sin(this.left * 19) : 1; this.bulbs(0.9 * this.k * fl, 0.55 * this.scr); g.audio.tense = this.phase === 'chay' ? clamp(1 - this.left / 9) : this.phase === 'toi' ? 1 : 0;
    for (const f of this.folk) if (!f.out) { this.npc(f, dt); this.hands(f, f, dt); } this.hands(P, m, dt); if (m.pose === 'dung') for (const c of this.chairs) { const dx = P.pos.x - c.x, dz = P.pos.z - c.z, d = Math.hypot(dx, dz); if (d < 0.44 && d > 1e-4) { P.pos.x += dx / d * (0.44 - d); P.pos.z += dz / d * (0.44 - d); } }
    if (this.phase === 'chay' && m.pose !== 'dat' && g.input.pressed('shove')) this.floor(P); else if (this.phase === 'chay' && m.pose === 'dat' && g.input.pressed('shove')) this.rise(P);
    g.ui.trial({ info: this.info, round: this.acts, rounds: ACTS, time: this.phase === 'chay' ? this.left / this.tim : this.phase === 'doc' ? 1 : null, sec: this.left ?? 9, life: 1, max: 1, left: this.live().length + 1, note: !this.L ? $t('Màn ảnh sắp hiện câu lệnh…') : this.phase === 'xet' ? this.L.nho : `${this.L.t.join(' ').toLowerCase()}`.replace(/^./, (c) => c.toUpperCase()) + '.' });
  }
  /** Câu «chạm ghế»: ai đứng sát thì đặt tay lên lưng ghế. */
  hands(f, p) { if (this.key !== 'cham' || p.pose !== 'dung' || (f.speed || 0) > 0.6 || this.phase === 'cho') { f.body.touch = null; return; } let b = null, d = REACH; for (const c of this.chairs) { const q = Math.hypot(c.x - f.pos.x, c.z - f.pos.z); if (q < d) { d = q; b = c; } } if (!b) { f.body.touch = null; return; } const s = Math.sin(b.yaw), c = Math.cos(b.yaw), a = Math.atan2(f.pos.x - b.x, f.pos.z - b.z), u = clamp(((f.pos.x - b.x) * c - (f.pos.z - b.z) * s) / 0.72, -1, 1) * 0.17; void a; (f.body.touch ??= new THREE.Vector3()).set(b.x - s * 0.285 + c * u, this.gy + 0.955, b.z - c * 0.285 - s * u); }
  judge() {
    const g = this.g, bad = this.live().filter((f) => !this.good(f)); g.sound('lampon', null, 2); this.dead = !this.good(g.player); for (const f of bad) { this.lost++; this.rise(f); this.remove(f); } if (this.dead) { g.vit.flash = 1; g.sound('warn'); g.ui.toast($t`Bạn làm trái câu lệnh. ${this.L.nho}`, 3.4); } else g.ui.toast(bad.length ? $t`${this.L.nho} Còn ${this.live().length + 1} người.` : $t('Không ai mất cả.'), 2.8);
    for (const f of this.live()) if (!bad.length) f.body.gesture('agree');
  }
  /** Bot: 'win' làm đúng từng chữ, 'lose' làm theo thói quen. */
  bot(kind) {
    const P = this.g.player, m = this.me; if (this.phase !== 'chay' || this.left > this.tim - 1.2) return; const L = this.L; let w = kind === 'win' ? L.dung : L.ok({ pose: L.bay, near: L.bay === 'ghe' }) ? (L.dung === 'dung' ? 'dat' : 'dung') : L.bay; if (kind === 'lose' && this.key === 'cham') w = 'xa';
    if (w === 'dat') { P.auto = null; if (m.pose !== 'dat' && P.speed < 0.6) this.floor(P); } else if (w === 'dung') { P.auto = null; if (m.pose !== 'dung') this.rise(P); } else if (w === 'xa') { if (m.pose !== 'dung') this.rise(P); P.auto = { x: CX + 5, z: CZ + 5, r: 0.4 }; } else if (w === 'cham') { const c = this.chairs[0]; if (m.pose !== 'dung') this.rise(P); const a = Math.atan2(P.pos.x - c.x, P.pos.z - c.z); P.auto = { x: c.x + Math.sin(a) * 0.75, z: c.z + Math.cos(a) * 0.75, r: 0.15 }; } else if (m.pose !== 'ghe') { const c = this.free(P.pos, 99); if (!c) { P.auto = null; return; } if (Math.hypot(P.pos.x - c.x, P.pos.z - c.z) < 1.2) { P.auto = null; this.sit(P, c); } else P.auto = { x: c.x + Math.sin(c.yaw) * 0.6, z: c.z + Math.cos(c.yaw) * 0.6, r: 0.3 }; }
  }
  clear() { const g = this.g, P = g.player; P.auto = P.pin = null; P.body.seat = P.body.touch = null; for (const q of G.uBulb.value) q.set(0, 0, 0, 0); for (const b of this.box) b.off = !g.sky.night; for (const f of this.folk) { f.body.seat = f.body.touch = f.body.lookAt = null; f.face = f.hold = null; f.pose = 'dung'; } this.tex.dispose(); g.audio.tense = 0; }
}
const _a = new THREE.Vector3(), _b = new THREE.Vector3(), _c = new THREE.Vector3(CX, 0, SZ);
