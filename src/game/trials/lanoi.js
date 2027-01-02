import { $t } from '../../core/lang.js';
import * as THREE from 'three';
import { Trial } from '../trial.js';
import { G, keepAlpha } from '../../gfx/globals.js';
import { clamp, damp, smooth } from '../../core/util.js';
import { POND, WATER_Y } from '../../world/layout.js';
const CX = POND.x, CZ = POND.z, ROWS = 11, STEP = 2.08, GAP = 2.1, RAD = 1.02, TOP = WATER_Y + 0.10, SOUTH = CZ + 11.3, NORTH = CZ - 11.5, REACH = 1.25, TURN = 1.9, TIME = 78, N = 5;
/** Lá xếp so le: hàng chẵn sáu lá, hàng lẻ năm lá. */
export const LEAVES = Array.from({ length: ROWS }, (_, r) => { const n = r % 2 ? 5 : 6; return Array.from({ length: n }, (_, c) => ({ r, c, x: CX + (c - (n - 1) / 2) * GAP, z: CZ + (ROWS - 1) / 2 * STEP - r * STEP })); }).flat();
/**
 * ♣2 «Lá Nổi» (trò tự nghĩ). Sáu người qua ao trên những chiếc lá phát sáng, đi theo thứ tự bốc thăm. Lá đã có người đứng, hễ trống lại là chìm.
 * Hàng lẻ chỉ có năm lá nên ai cũng tưởng người đi cuối hết đường. Luật không cấm hai người đứng chung một lá: phải rủ nhau, và phải có người chịu chờ.
 */
export class LaNoi extends Trial {
  static info = { id: 'C2', suit: 'club', rank: 2, name: $t('Lá Nổi'), place: $t('Ao Vườn Gió'), at: [CX, CZ], R: 17, desk: [CX + 7.6, CZ + 17.2, 0.3], players: 6, time: $t('khoảng 1 phút'), rules: [$t('Sang được bờ bên kia trước khi hết giờ là sống.'), $t('Lá đã có người đứng, hễ trống lại là chìm.'), $t('Rơi xuống nước là tan biến.')], hint: $t('Đi theo thứ tự bốc thăm. <kbd>E</kbd> rủ người bên cạnh đi chung.') };
  static stage(host) { const S = Object.create(LaNoi.prototype); Object.assign(S, { host, g: host.g, meshes: [] }); S.rig(); S.glow(0); return S; }
  glow(k) { const on = k > 0.02; for (const m of this.meshes) m.visible = on; this.u.uK.value = k * 0.6; if (on) this.pose(0.016); if (this.host.la) for (const b of this.host.la) b.off = !on && !this.host.cur; }
  /** Lá, bốn cột đèn hai bên bờ. */
  rig() {
    const col = this.g.col; this.lamp = [[-9.6, 13.2], [9.6, 13.2], [-9.6, -13.2], [9.6, -13.2]].map(([x, z], i) => { this.prop('a_lamp', CX + x, CZ + z, i * 0.9); return [CX + x, CZ + z]; }); this.box = this.host.la ??= [...LEAVES.map((q) => col.cyl(q.x, q.z, RAD, WATER_Y - 0.4, TOP)), ...this.lamp.map(([x, z]) => { const y = col.ground(x, z, 9, 0.1); return col.cyl(x, z, 0.5, y, y + 4); })]; for (const b of this.box) b.off = false;
    this.la = LEAVES.map((q, i) => ({ ...q, i, box: this.box[i], n: 0, used: false, dead: 0, k: 0, dip: 0, sp: 0, w: (i * 2.399) % 6.28, tilt: [0, 0] }));
    // hình lá: đĩa khuyết một nét như lá súng, mép cong lên, gân toả từ cuống
    const P = [], U = [], I = [], S = 44, K = 7; for (let j = 0; j <= K; j++) for (let i = 0; i <= S; i++) { const t = j / K, a = 0.13 + (i / S) * (6.2832 - 0.26), wob = 1 + 0.018 * Math.sin(a * 7) + 0.012 * Math.sin(a * 13 + 1), r = t * RAD * 1.01 * wob; P.push(Math.sin(a) * r, 0.075 * smooth(0.86, 1, t) + 0.012 * Math.cos(a * 9) * smooth(0.5, 1, t), Math.cos(a) * r); U.push(a, t); if (i < S && j < K) { const q = j * (S + 1) + i; I.push(q, q + S + 1, q + 1, q + 1, q + S + 1, q + S + 2); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); this.aG = new THREE.InstancedBufferAttribute(new Float32Array(LEAVES.length * 2), 2); g.setAttribute('aG', this.aG);
    this.u = { uK: { value: 0 }, uTime: G.uTime, uNight: G.uNight, uNoise: G.uNoise }; const m = (this.mesh = new THREE.InstancedMesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: this.u, vertexShader: 'attribute vec2 aG; varying vec2 vU,vG; varying vec3 vW; void main(){ vU=uv; vG=aG; vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec2 vU,vG; varying vec3 vW; uniform float uK,uTime,uNight; uniform sampler2D uNoise;
      void main(){ float a=vU.x,t=vU.y; float n=texture2D(uNoise,vW.xz*.31).r, n2=texture2D(uNoise,vW.xz*1.7+.3).r; float s=a/6.2832*15., f=abs(fract(s)-.5)*2.; float w=mix(.05,.16,1.-t); float v1=smoothstep(1.-w*1.6,1.-w*.4,f)*smoothstep(1.02,.55,t); float b=abs(fract(t*7.+f*1.6)-.5)*2., v2=smoothstep(.90,.985,b)*smoothstep(.10,.35,t)*.42; float vein=max(v1,v2);
      vec3 leaf=mix(vec3(.020,.075,.052),vec3(.050,.155,.088),n*.7+n2*.45)*(.75+.35*t); float rim=smoothstep(.86,.97,t), beat=.88+.12*sin(uTime*1.6+a*0.+vW.x*.5+vW.z*.3); vec3 gold=vec3(1.,.80,.42), jade=vec3(.40,1.,.74); vec3 hue=mix(jade,gold,vG.x);
      vec3 c=leaf*(.42+.50*(1.-uNight))+hue*(vein*(.30+1.15*vG.x)+rim*(.34+1.05*vG.x)+(1.-t)*(1.-t)*.10*(1.+3.*vG.x))*beat*uK*vG.y; c*=mix(.30,1.,vG.y); gl_FragColor=vec4(c,1.); }` }), LEAVES.length)); keepAlpha(m.material); m.frustumCulled = false; m.layers.enable(1); this.g.scene.add(m); this.meshes.push(m); this.pose(1);
  }
  /** Lá bập bềnh, trĩu xuống khi có người, nghiêng rồi chìm khi bị bỏ lại. */
  pose(dt) {
    const T = G.uTime.value, A = this.aG.array; this.la.forEach((q, i) => { const want = q.n ? 0.018 + q.n * 0.012 : 0; q.sp += ((want - q.dip) * 90 - q.sp * 9) * dt; q.dip += q.sp * dt; q.k += ((q.n ? 1 : 0) - q.k) * damp(6, dt); if (q.dead) q.dead += dt; const d = q.dead ? smooth(0, 1.9, q.dead) : 0, bob = Math.sin(T * 1.1 + q.w) * 0.010; _e.set(Math.sin(T * 0.8 + q.w) * 0.012 + q.tilt[0] + d * 0.55 * Math.sin(q.w), q.w * 1.7 + d * 0.7, Math.cos(T * 0.7 + q.w) * 0.012 + q.tilt[1] + d * 0.55 * Math.cos(q.w)); _q.setFromEuler(_e); _p.set(q.x, TOP - 0.022 + bob * 0.6 - q.dip - d * 1.15, q.z); _m.compose(_p, _q, _s); this.mesh.setMatrixAt(i, _m); A[i * 2] = q.k; A[i * 2 + 1] = 1 - smooth(0.2, 1.5, q.dead); q.box.y1 = TOP - 0.008 - q.dip; if (q.dead > 0.42) q.box.off = true; });
    this.mesh.instanceMatrix.needsUpdate = true; this.aG.needsUpdate = true;
  }
  bulbs(k) { const B = G.uBulb.value; this.lamp.forEach(([x, z], i) => B[i].set(x, z, 1, 0.55 * k)); for (let i = 4; i < 8; i++) B[i].set(CX + (i % 2 ? 3.2 : -3.2), CZ + (i < 6 ? 5 : -5), 1, 0.20 * k); }
  setup() {
    this.rig(); this.u.uK.value = 1; const g = this.g, F = this.recruit(N), P = g.player; this.turn = 4 + Math.floor(this.r() * 3); const S = [1, 2, 3, 4, 5, 6].filter((k) => k !== this.turn), O = [...F].sort((a, b) => b.mind.trait.brave - a.mind.trait.brave); O.forEach((f, i) => { f.turn = S[i]; }); const at = (k) => [CX + (k - 3.5) * 1.35, SOUTH + 0.9 + (k % 2) * 0.55];
    for (const f of F) { const [x, z] = at(f.turn); Object.assign(f, { goal: null, to: null, done: false, wet: 0, row: -1, leaf: null, safe: false, pal: false, asked: 0, th: 0, stuckT: 0 }); f.kick.set(0, 0, 0); f.vel.set(0, 0, 0); f.pos.set(x, g.col.ground(x, z, 3, 0.2), z); f.yaw = Math.PI; f.spin.v = 0; } const [x, z] = at(this.turn); P.put(x, z, undefined, Math.PI); this.me = { row: -1, leaf: null, safe: false }; this.light = 0.2; this.bulbs(1);
  }
  begin() { this.go = -2.4; this.left = TIME; this.g.ui.toast($t`Bạn bốc được số ${this.turn}. Đợi tới lượt mình.`, 3.4); this.g.sound('gong'); }
  live() { return this.folk.filter((f) => !f.out); }
  my() { return this.go > this.turn * TURN; }
  fence(p, v) { const w = 6.9, x = clamp(p.x, CX - w, CX + w), z = clamp(p.z, CZ - 16.4, CZ + 16.6); if (x !== p.x) { p.x = x; v.x = 0; } if (z !== p.z) { p.z = z; v.z = 0; } if (!this.my() && p.z < SOUTH + 0.25) { p.z = SOUTH + 0.25; if (v.z < 0) v.z = 0; } if (this.me.safe && p.z > NORTH - 0.2) { p.z = NORTH - 0.2; if (v.z > 0) v.z = 0; } }
  leafAt(p) { let b = null, d = RAD + 0.12; for (const q of this.la) { if (q.dead) continue; const e = Math.hypot(q.x - p.x, q.z - p.z); if (e < d) { d = e; b = q; } } return b; }
  /** Những lá bước tới được ở hàng kế tiếp. */
  ahead(row, x) { return this.la.filter((q) => q.r === row + 1 && !q.dead && (row < 0 ? Math.abs(q.x - x) < 5 : Math.abs(q.x - x) < REACH)); }
  held(q, me) { return this.live().filter((f) => f !== me && f.to === q && f.leaf !== q).length + q.n - (me?.leaf === q ? 1 : 0); }
  near() { const P = this.g.player.pos; let b = null, d = 3.3; for (const f of this.live()) { if (f.safe || f.pal) continue; const e = Math.hypot(f.pos.x - P.x, f.pos.z - P.z); if (e < d) { d = e; b = f; } } return b; }
  /** Rủ đi chung một lá. Lần đầu tin hay không tuỳ chuyện cũ, năn nỉ lần hai thì gật. */
  ask(f) { const g = this.g; g.sound('voice', g.player.pos); if (f.asked++ || f.mind.trust('an') > 0.20 + this.r() * 0.32) { f.pal = true; f.palT = 0; f.mind.see({ who: 'an', act: 'share', t: g.clock, to: f.id }); g.ui.say(f, $t('Chung một lá? Ừ… luật đâu có cấm!')); f.body.gesture('agree'); for (const e of this.folk) if (e !== f) e.pal = false; } else { g.ui.say(f, $t('Hai người thì chìm mất!')); f.body.gesture('headshake'); } }
  aim() { if (this.state !== 'play' || this.me.safe) return null; const f = this.near(); return f ? { label: $t`Rủ ${f.name} đi chung một lá`, go: () => this.ask(f) } : null; }
  npc(f, dt) {
    const g = this.g, P = g.player, m = this.me; f.face = f.goal ? null : _n.set(f.pos.x, 0, f.pos.z - 5).clone(); f.body.lookAt = f.pal && !f.goal ? P.body.root.position.clone().setY(P.pos.y + 1.5) : null; if (f.goal && f.to?.dead && f.leaf && f.leaf !== f.to && !f.leaf.dead) { f.row = f.leaf.r; f.to = f.leaf; f.go(f.leaf.x, f.leaf.z, 2.2, 0.2); f.th = 0.5; return; } if (f.goal || f.safe) return; f.th -= dt; if (f.th > 0) return; if (this.go < f.turn * TURN) return;
    if (f.row >= ROWS - 1) { f.go(CX + (f.turn - 3.5) * 1.1, NORTH - 2.4 - (f.turn % 2) * 0.8, 1.9, 0.4); f.to = null; f.done = true; return; } if (f.done) return;
    // đi chung: chờ người chơi bước lên lá của mình, rồi bám theo từng lá
    if (f.pal) { f.palT += dt; const L = m.leaf; if (m.safe || (L && L.r > f.row && Math.abs(L.x - f.pos.x) < (f.row < 0 ? 5 : REACH + 0.4) && this.held(L, f) < 2)) { if (L && !m.safe) { this.step(f, L); return; } f.pal = false; } else if (L && L === f.leaf) { f.palT = 0; return; } else if (f.palT < 11) return; else f.pal = false; }
    const C = this.ahead(f.row, f.pos.x), T = f.mind.trait, free = C.filter((q) => !this.held(q, f)), two = C.filter((q) => this.held(q, f) === 1), S = free.length ? free : T.sharp > 0.66 || f.stuckT > 9 ? two : []; if (!S.length) { if (!f.stuckT) g.ui.say(f, $t('Hết lá rồi…')); f.stuckT += dt; f.th = 0.25; f.body.sad = 0.5; return; }
    const X = CX + (f.turn - 3.5) * GAP + 0.12; S.sort((a, b) => Math.abs(a.x - X) - Math.abs(b.x - X)); this.step(f, S[0]); f.stuckT = 0; f.body.sad = 0;
  }
  step(f, q) { const o = this.held(q, f) ? (f.pos.x > q.x ? 0.38 : -0.38) : 0; f.to = q; f.row = q.r; f.go(q.x + o, q.z, 2.5, 0.16); f.th = 0.30 + this.r() * 0.75 * (1.3 - f.mind.trait.brave); }
  tick(dt) {
    const g = this.g, P = g.player, m = this.me; this.go += dt; this.left -= dt; const mine = this.my(); if (mine && !this.told) { this.told = true; g.ui.toast($t('Tới lượt bạn.'), 2); g.sound('mark'); }
    for (const q of this.la) { q.was = q.n; q.n = 0; q.tilt[0] *= 1 - damp(6, dt); q.tilt[1] *= 1 - damp(6, dt); } const on = (p, pos) => { const q = pos.y < TOP + 0.45 ? this.leafAt(pos) : null; p.leaf = q; if (q) { q.n++; q.used = true; q.tilt[0] += (pos.z - q.z) * 0.028 * damp(6, dt); q.tilt[1] -= (pos.x - q.x) * 0.028 * damp(6, dt); if (p === m) m.row = q.r; } }; for (const f of this.live()) on(f, f.pos); on(m, P.pos);
    for (const q of this.la) { if (q.n > q.was) { g.sound('step', q, 0.5); g.ripple?.drop?.(q.x, q.z, 0.5, 0.4); } if (q.used && !q.n && !q.dead) { q.dead = 0.001; g.sound('paddle', q, 1.1); g.ripple?.drop?.(q.x, q.z, 0.7, 0.8); } }
    this.pose(dt); for (const f of this.folk) if (!f.out) { f.wet = !f.leaf && f.row >= 0 && f.pos.z < SOUTH - 1.2 && f.pos.z > NORTH + 1.2 ? (f.wet || 0) + dt : 0; if (f.wet > 0.7) { g.sound('paddle', f.pos, 1.4); g.ripple?.drop?.(f.pos.x, f.pos.z, 0.9, 1); this.remove(f); continue; } this.npc(f, dt); if (!f.safe && f.pos.z < NORTH) { f.safe = true; f.body.smile = 0.6; } }
    if (!m.safe && P.pos.z < NORTH) { m.safe = true; g.sound('mark'); g.ui.toast($t('Bạn sang tới bờ rồi.'), 2.4); this.left = Math.min(this.left, 13); }
    const rest = this.live().filter((f) => !f.safe); g.audio.tense = this.left < 15 ? 1 - this.left / 15 : 0; this.bulbs(this.left < 6 ? 0.8 + 0.2 * Math.sin(this.left * 17) : 1);
    if (!m.safe && P.swim) { g.vit.flash = 1; g.sound('warn'); g.ui.toast($t('Rơi xuống nước là tan biến.'), 3); return this.end(false); }
    if (this.left <= 0 || (m.safe && !rest.length)) { for (const q of this.la) if (!q.dead) q.dead = 0.001; if (!m.safe) { g.ui.toast($t('Hết giờ. Lá chìm hết rồi.'), 3); return this.end(false); } for (const f of rest) this.remove(f); this.bonus = this.live().length === N ? 1 : 0; return this.end(true); }
    g.ui.trial({ info: this.info, round: Math.max(1, m.row + 1), rounds: ROWS, time: this.left / TIME, sec: this.left, life: 1, max: 1, left: this.live().length + 1, note: m.safe ? $t('Chờ những người còn lại.') : !mine ? $t`Bạn đi thứ ${this.turn}. Hàng sáu lá, rồi hàng năm lá.` : this.live().some((f) => f.pal) ? $t('Bước lên lá của người đi chung, rồi đi từng lá một.') : $t('Lá hễ trống lại là chìm. Luật không cấm đứng chung.') });
  }
  /** Bot: 'win' rủ người đi chung rồi qua ao, 'lose' bước hụt xuống nước. */
  bot(kind) {
    const P = this.g.player, m = this.me; if (m.safe) { P.auto = null; return; } if (kind === 'lose') { if (this.my()) P.auto = { x: CX + 6.8, z: CZ + 2, r: 0.2 }; return; }
    this.bt = (this.bt || 0) - 1; const pal = this.live().find((f) => f.pal), mate = this.live().find((f) => f.turn === (this.turn === 6 ? 5 : this.turn + 1)); if (!pal && mate && !mate.safe && mate.row <= m.row && this.bt <= 0 && this.go > -1) { this.ask(mate); this.bt = 45; } if (!this.my()) { P.auto = null; return; }
    if (m.row >= ROWS - 1 && m.leaf && !(pal && (pal.row < m.row || (pal.to === m.leaf && pal.leaf !== m.leaf)))) { P.auto = { x: m.leaf.x, z: NORTH - 1.6, r: 0.3 }; return; } if (P.auto && this.aimQ && !this.aimQ.dead && Math.hypot(P.pos.x - P.auto.x, P.pos.z - P.auto.z) > 0.3) return; if (m.leaf && pal && !pal.safe && pal.leaf !== m.leaf) { P.auto = null; return; }
    const X = CX + (this.turn - 3.5) * GAP + 0.12, C = this.ahead(m.row, P.pos.x), D = (q) => Math.abs(q.x - X) + this.held(q) * 3, q = C.sort((a, b) => D(a) - D(b))[0]; if (!q) { P.auto = null; return; } this.aimQ = q; P.auto = { x: q.x + (this.held(q) ? (P.pos.x > q.x ? 0.36 : -0.36) : 0), z: q.z, r: 0.14, sp: 0.62 };
  }
  clear() { const g = this.g, P = g.player; P.auto = null; for (const q of G.uBulb.value) q.set(0, 0, 0, 0); for (const b of this.box) b.off = !g.sky.night; LEAVES.forEach((q, i) => { this.box[i].y1 = TOP; }); for (const f of this.folk) { f.body.lookAt = null; f.face = null; f.body.sad = f.body.smile = 0; f.to = f.leaf = null; f.done = false; } this.mesh.geometry.dispose(); g.audio.tense = 0; }
}
const _e = new THREE.Euler(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _m = new THREE.Matrix4(), _n = new THREE.Vector3();
