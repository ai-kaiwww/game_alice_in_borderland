import { $t } from '../../core/lang.js';
import * as THREE from 'three';
import { Trial } from '../trial.js';
import { G, keepAlpha } from '../../gfx/globals.js';
import { clamp, damp } from '../../core/util.js';
const CX = -404, CZ = 178, ARM = 4.2, N = 8, RAD = 7.4, STEP = 0.275, REST = 0.17, LIFT = 0.92, TIP = 0.80, ROD = 4.52, LIMIT = 170, REACH = 2.3;
export const PAN = [CX - ARM, CX + ARM], SLOT = [[-1.0, 0.22], [1.0, 0.22], [0, -0.30], [0, 0.98]];
const SIDE = [$t('đĩa trái'), $t('đĩa phải')];
/**
 * ♦A «Cân Nỗi Sợ» (trò tự nghĩ). Tám người, một là bản sao do Vành dựng lên. Cái cân giữa sân trường không đo cân nặng mà đo nỗi sợ:
 * ai là người cũng nặng như nhau, bản sao không biết sợ nên nhẹ hơn. Chỉ được cân hai lần rồi phải chỉ ra bản sao.
 * Cách chắc ăn là chia ba nhóm. Ai tinh mắt còn thấy: lúc đĩa nhấc lên, người thật cúi mặt, bản sao thì vẫn nhìn thẳng.
 */
export class CanNoiSo extends Trial {
  static info = { id: 'DA', suit: 'diamond', rank: 1, name: $t('Cân Nỗi Sợ'), place: $t('Trường Sương Mai'), at: [CX, CZ - 0.5], R: 11.6, desk: [CX + 6.4, CZ + 13.2, 3.4], players: 9, time: $t('khoảng 3 phút'), rules: [$t('Trong tám người có một bản sao. Bản sao không biết sợ.'), $t('Cái cân này đo nỗi sợ: người thật nặng bằng nhau, bản sao nhẹ hơn.'), $t('Chỉ được cân hai lần. Chỉ đúng bản sao là thắng, chỉ sai là thua.')], hint: $t('<kbd>E</kbd> xếp người lên đĩa, kéo cần. <kbd>Q</kbd> chỉ ra bản sao.') };
  static home(i) { const a = (i - (N - 1) / 2) * STEP; return { x: CX + Math.sin(a) * RAD, z: CZ + 0.6 - Math.cos(a) * RAD }; }
  /** Đêm xuống, cái cân trống đứng chờ giữa sân trường. */
  static stage(host) { const S = Object.create(CanNoiSo.prototype); Object.assign(S, { host, g: host.g, meshes: [], up: 0, tip: 0 }); S.rig(); S.pose(); S.glow(0); return S; }
  glow(k) { const on = k > 0.02; for (const m of this.meshes) m.visible = on; this.u.uK.value = k * 0.6; for (const v of this.u.uP.value) v.z = 0.5; if (this.host.can) for (const b of this.host.can) b.off = !on && !this.host.cur; }
  /** Trụ, đòn, hai đĩa, vạch sáng dưới sân và hộp va chạm của đĩa (cao thấp theo đĩa). */
  rig() {
    const col = this.g.col, gy = (this.gy = col.ground(CX, CZ, 2, 0.1)); this.mast = this.prop('a_can_tru', CX, CZ, 0, gy); this.beam = this.prop('a_can_don', CX, CZ, 0, gy); this.pan = PAN.map((x) => this.prop('a_can_dia', x, CZ, 0, gy)); for (const m of [this.beam, ...this.pan]) m.frustumCulled = false;
    this.box = this.host.can ??= [...PAN.map((x) => col.box(x, CZ, 2.9, 2.9, gy, gy + REST)), col.cyl(CX, CZ, 0.62, gy, gy + 2.6), col.box(CX, CZ + 1.12, 0.36, 0.3, gy, gy + 1.0)]; for (const b of this.box) b.off = false;
    this.u = { uP: { value: Array.from({ length: N }, (_, i) => { const h = CanNoiSo.home(i); return new THREE.Vector4(h.x, h.z, 1, 0); }) }, uK: { value: 0 }, uS: { value: new THREE.Vector2() }, uTime: G.uTime }; const R = CanNoiSo.info.R, [ax, az] = CanNoiSo.info.at;
    const d = new THREE.Mesh(new THREE.CircleGeometry(R + 0.4, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: this.u, vertexShader: 'varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec2 vP; uniform vec4 uP[${N}]; uniform float uK,uTime; uniform vec2 uS; void main(){ vec3 c=vec3(0.); vec2 o=vec2(${CX.toFixed(1)},${CZ.toFixed(1)}); for(int i=0;i<${N};i++){ float d=length(vP-uP[i].xy), k=uP[i].z; c+=vec3(1.,.88,.64)*k*(exp(-d*d*1.6)*.07+smoothstep(.04,.0,abs(d-.62))*(.55+.45*uP[i].w)); }
      for(int s=0;s<2;s++){ float a=s==0?uS.x:uS.y, d=length(vP-o-vec2(s==0?-${ARM.toFixed(1)}:${ARM.toFixed(1)},0.)); c+=vec3(.75,.88,1.)*smoothstep(.05,.0,abs(d-1.98))*(.45+.55*a); float t=atan(vP.y-o.y,vP.x-o.x-(s==0?-${ARM.toFixed(1)}:${ARM.toFixed(1)})); c+=vec3(.75,.88,1.)*smoothstep(.10,.06,abs(d-2.18))*step(.5,fract(t*7.639))*.35; } float m=length(vP-o); c+=vec3(.75,.88,1.)*smoothstep(.04,.0,abs(m-1.5))*.5; c+=vec3(.8,.9,1.)*smoothstep(.09,.0,abs(length(vP-vec2(${ax.toFixed(1)},${az.toFixed(1)}))-${R.toFixed(1)}))*(.30+.18*sin(uTime*2.)); gl_FragColor=vec4(c*uK,1.); }` })); keepAlpha(d.material, true); d.position.set(ax, gy + 0.014, az); d.renderOrder = 3; this.g.scene.add(d); this.meshes.push(d);
  }
  /** Đặt đòn cân và hai đĩa theo độ nhấc `up` (0..1) và độ nghiêng `tip` (-1: đĩa trái chìm, 1: đĩa phải chìm). */
  pose() { const y = REST + this.up * LIFT, d = this.tip * TIP * this.up, Y = [y + d, y - d]; this.py = Y; this.beam.position.y = this.gy + y + ROD; this.beam.rotation.z = -Math.asin(clamp(d / ARM, -0.5, 0.5)); this.pan.forEach((m, i) => { m.position.y = this.gy + Y[i]; this.box[i].y1 = this.gy + Y[i]; this.box[i].y0 = this.gy + Y[i] - 0.3; }); }
  bulbs(w = 0.62) { const B = G.uBulb.value; [[PAN[0], CZ], [PAN[1], CZ], [CX, CZ + 1.8]].forEach(([x, z], i) => B[i].set(x, z, 1, w * (i < 2 ? 1 : 0.6))); for (let i = 0; i < 4; i++) { const a = CanNoiSo.home(i * 2 + 0.5); B[3 + i].set(a.x, a.z, 1, w * 0.8); } const e = this.extra; B[7].set(e?.[0] ?? 0, e?.[1] ?? 0, e ? 1 : 0, e?.[2] ?? 0); }
  setup() {
    this.up = this.tip = this.tv = 0; this.want = 0; this.rig(); this.pose(); this.u.uK.value = 1; const g = this.g, F = this.recruit(N); this.recruited = F; const O = F.slice().sort(() => this.r() - 0.5); this.folk = O; this.sao = O[Math.floor(this.r() * N)]; this.num = [];
    O.forEach((f, i) => { const h = CanNoiSo.home(i); f.no = i; f.pan = null; f.crowd = [...O, { pos: g.player.pos }]; f.goal = null; f.kick.set(0, 0, 0); f.pos.set(h.x, g.col.ground(h.x, h.z, 2, 0.2), h.z); f.vel.set(0, 0, 0); f.yaw = Math.atan2(CX - h.x, CZ + 5 - h.z); f.spin.v = 0; f.body.lookAt = null; const m = this.prop('a_so' + (i + 1), h.x, h.z, 0); m.castShadow = false; m.scale.setScalar(0.86); this.num.push(m); f.update(1e-3, false); });
    g.player.put(CX, CZ + 5.2, undefined, Math.PI); this.used = 0; this.left = LIMIT; this.log = []; this.light = 0.42; this.bulbs(); this.digits(0);
  }
  begin() { this.phase = 'rest'; this.pt = 3; this.g.ui.toast($t('Một trong tám người này không biết sợ.'), 3); this.say(this.folk[3], $t('Không phải tôi! Bạn cân đi thì biết.')); }
  say(f, t) { this.g.ui.say({ name: $t`Số ${f.no + 1}`, body: f.body }, t); this.g.sound('voice', f.pos); }
  /** Số sáng lơ lửng trên đầu từng người, luôn quay về phía máy quay. */
  digits(dt) { const c = this.g.camera.position; this.folk.forEach((f, i) => { const m = this.num[i]; m.visible = !f.out && !this.hide; m.position.set(f.pos.x, f.pos.y + f.body.tall + 0.30 - 3.32 * 0.86, f.pos.z); m.rotation.y = Math.atan2(c.x - f.pos.x, c.z - f.pos.z); this.u.uP.value[i].z = f.out ? 0 : 1; }); }
  on(i) { return this.folk.filter((f) => f.pan === i && !f.out); }
  meOn() { const p = this.g.player.pos; if (Math.abs(p.z - CZ) > 1.5) return -1; return PAN.findIndex((x) => Math.abs(p.x - x) < 1.5); }
  count(i) { return this.on(i).length + (this.meOn() === i ? 1 : 0); }
  weight(i) { return this.on(i).reduce((s, f) => s + (f === this.sao ? 0.6 : 1), 0) + (this.meOn() === i ? 1 : 0); }
  /** Xếp chỗ: đang đứng ngoài → đĩa trái → đĩa phải → về chỗ. Đĩa đầy bốn người thì bỏ qua. */
  next(f) { for (const s of f.pan === null ? [0, 1] : f.pan === 0 ? [1, null] : [null]) if (s === null || this.on(s).length < SLOT.length) return s; return null; }
  send(f, s) { f.pan = s; if (s === null) { const h = CanNoiSo.home(f.no); f.go(h.x, h.z, 2.8, 0.18); f.slot = null; } else { const used = this.on(s).filter((e) => e !== f).map((e) => e.slot), k = [0, 1, 2, 3].find((i) => !used.includes(i)); f.slot = k; f.go(PAN[s] + SLOT[k][0], CZ + SLOT[k][1], 2.8, 0.14); } f.body.lookAt = null; this.g.sound('mark', f.pos, 0.6); }
  near() { const p = this.g.player.pos; let b = null, d = REACH; for (const f of this.folk) if (!f.out) { const q = Math.hypot(f.pos.x - p.x, f.pos.z - p.z); if (q < d) { d = q; b = f; } } return b; }
  lever() { const p = this.g.player.pos; return Math.hypot(p.x - CX, p.z - CZ - 1.5) < 1.7; }
  ready() { const a = this.count(0), b = this.count(1); return a && a === b ? (this.folk.some((f) => f.goal) ? $t('Chờ mọi người đứng yên đã.') : '') : $t('Hai đĩa phải có số người bằng nhau.'); }
  pull() { if (this.phase !== 'plan') return; const g = this.g, no = this.used >= 2 ? $t('Hết lượt cân rồi. Bấm Q để chỉ ra bản sao.') : this.ready(); if (no) { g.ui.toast(no, 2.2); g.sound('warn'); return; } this.used++; this.phase = 'lift'; this.pt = 0; const d = this.weight(1) - this.weight(0); this.want = Math.abs(d) < 0.05 ? 0 : Math.sign(d); this.log.push({ L: [this.on(0), this.on(1)], want: this.want }); g.sound('gong'); }
  aim() { if (this.phase !== 'plan') return null; const f = this.near(), me = this.meOn(), n = 2 - this.used; if (me >= 0 && !this.ready() && n > 0) return { label: $t('Ra hiệu cân'), go: () => this.pull() }; if (this.lever() && !(f && Math.hypot(f.pos.x - this.g.player.pos.x, f.pos.z - this.g.player.pos.z) < 1.1)) return { label: n > 0 ? $t`Kéo cần (còn ${n} lần cân)` : $t('Hết lượt cân'), go: () => this.pull() }; if (!f) return null; const s = this.next(f); return { label: s === null ? $t`Số ${f.no + 1}: về chỗ` : $t`Số ${f.no + 1}: lên ${SIDE[s]}`, go: () => this.send(f, s) }; }
  tick(dt) {
    const g = this.g, L = (i) => this.on(i).map((f) => f.no + 1).join(' ') + (this.meOn() === i ? $t(' + bạn') : ''); this.pt -= this.phase === 'lift' ? -dt : dt; if (this.phase === 'plan') this.left -= dt; const N1 = g.state === 'play' && this.phase === 'plan' ? this.near() : null, sec = Math.ceil(this.left); if (sec !== this.sec && sec <= 10 && sec >= 0 && this.phase === 'plan') g.sound('tick'); this.sec = sec; g.audio.tense = this.phase === 'lift' ? clamp(this.pt / 3) : clamp(1 - this.left / 40);
    for (const f of this.folk) { if (f.out) continue; const still = !f.goal; f.face = still ? (f.pan === null ? _c : _s.set(f.pos.x * 0.4 + CX * 0.6, 0, CZ + 9)) : null; if (this.phase !== 'lift') f.body.sad = Math.max(0, (f.body.sad || 0) - dt * 1.5); if (N1 === f) f.body.lookAt = _h.set(g.player.pos.x, g.player.pos.y + 1.5, g.player.pos.z).clone(); else if (this.phase !== 'lift') f.body.lookAt = null; this.u.uP.value[f.no].w += ((N1 === f ? 1 : 0) - this.u.uP.value[f.no].w) * damp(9, dt); }
    if (this.phase === 'rest' && this.pt <= 0) { this.phase = 'plan'; g.ui.toast($t('Xếp người lên hai đĩa rồi kéo cần.'), 3); g.sound('mark'); }
    if (this.phase === 'lift') this.lift(dt); this.uS(dt); this.digits(dt);
    if (this.phase === 'plan') { if (N1 && g.input.pressed('shove')) { if (this.sure?.f === N1 && this.sure.t > this.t) this.accuse(N1); else { this.sure = { f: N1, t: this.t + 3 }; g.ui.toast($t`Bấm Q lần nữa để chỉ số ${N1.no + 1} là bản sao.`, 2.4); g.sound('warn'); } } if (this.phase === 'plan' && this.left <= 0) { g.ui.toast($t('Hết giờ.'), 2.4); this.lost = true; this.phase = 'judge'; this.pt = 1.6; } }
    else if (this.phase === 'judge' && this.pt <= 0) return this.end(!this.lost);
    const a = L(0), b = L(1); g.ui.trial({ info: this.info, round: this.used, rounds: 2, time: this.phase === 'plan' ? this.left / LIMIT : null, sec: this.left, life: 1, max: 1, left: this.folk.filter((f) => !f.out).length, note: this.phase === 'lift' ? $t('Cái cân đang đo nỗi sợ…') : this.note0 && !a && !b ? this.note0 : a || b ? $t`Trái: ${a || '–'} · Phải: ${b || '–'}` : $t('Tám người, hai lần cân. Chia sao cho đủ?') });
  }
  uS(dt) { const v = this.u.uS.value; v.x += ((this.count(0) ? 1 : 0) - v.x) * damp(6, dt); v.y += ((this.count(1) ? 1 : 0) - v.y) * damp(6, dt); }
  /** Cân: đĩa nhấc lên, chao một lúc, nghiêng hẳn về bên nặng, dừng lại cho kịp nhìn rồi hạ xuống. */
  lift(dt) {
    const g = this.g, t = this.pt, U = t < 1.5 ? ease(t / 1.5) : t < 6.4 ? 1 : 1 - ease((t - 6.4) / 1.3), k = t < 2.3 ? Math.sin(t * 5.2) * 0.10 * clamp((t - 0.5) / 0.6) : t < 6.4 ? this.want + (this.want ? 0 : Math.sin(t * 3) * 0.05) : 0, stiff = t < 2.3 ? 60 : 15; this.up = U; this.tv += ((k - this.tip) * stiff - this.tv * (t < 2.3 ? 9 : 3.6)) * dt; this.tip = clamp(this.tip + this.tv * dt, -1.12, 1.12); this.pose();
    for (const i of [0, 1]) for (const f of this.on(i)) { const s = f === this.sao, q = clamp((t - 0.6) / 0.7) * clamp((6.6 - t) / 0.7); f.goal = null; f.body.sad = s ? 0 : q * 0.85; f.body.lookAt = s ? _h.set(g.camera.position.x, f.pos.y + 1.55, g.camera.position.z).clone() : _h.set(f.pos.x, f.pos.y + 0.1, f.pos.z + 1.1).clone(); }
    if (t > 2.4 && !this.told) { this.told = true; const o = this.want; g.sound(o ? 'warn' : 'mark'); g.ui.toast(o ? $t`${o < 0 ? $t('Đĩa phải') : $t('Đĩa trái')} nhẹ hơn. Bản sao ở bên đó.` : $t('Hai bên bằng nhau. Bản sao không có trên cân.'), 3.6); this.note0 = o ? $t`Lần ${this.used}: ${o < 0 ? $t('đĩa phải') : $t('đĩa trái')} nhẹ hơn` : $t`Lần ${this.used}: hai bên bằng nhau`; }
    if (t >= 7.8) { this.up = this.tip = this.tv = 0; this.pose(); this.told = false; this.phase = 'plan'; for (const i of [0, 1]) for (const f of this.on(i)) this.send(f, null); if (this.used >= 2) g.ui.toast($t('Hết lượt cân. Lại gần một người, bấm Q hai lần.'), 3.4); }
  }
  accuse(f) {
    if (f.out || this.phase !== 'plan') return; const g = this.g; this.sure = null; this.phase = 'judge'; g.audio.tense = 0; for (const e of this.folk) e.goal = null;
    if (f === this.sao) { f.out = true; f.dying = 0.001; f.body.lookAt = null; g.sound('gone', f.pos, 0.9); this.pt = 3.2; g.ui.toast($t`Số ${f.no + 1} là bản sao. Nó chưa từng biết sợ.`, 3.4); for (const e of this.folk) if (!e.out) e.body.gesture('agree'); }
    else { this.lost = true; this.pt = 3; g.vit.flash = 1; g.sound('warn'); f.body.gesture('headshake'); g.ui.toast($t`Số ${f.no + 1} là người thật. Bản sao là số ${this.sao.no + 1}.`, 3.6); }
  }
  /** Bot: 'win' chia ba nhóm rồi chỉ đúng, 'lose' chỉ nhầm người thật. */
  bot(kind) {
    const P = this.g.player; if (this.phase !== 'plan') return; const to = (x, z, r = 0.35) => { P.auto = { x, z, r }; return Math.hypot(P.pos.x - x, P.pos.z - z) < r + 0.25; };
    let C = this.folk.slice(); for (const { L, want } of this.log) C = want === 0 ? C.filter((f) => !L[0].includes(f) && !L[1].includes(f)) : L[want > 0 ? 0 : 1].filter((f) => C.includes(f)); if (kind === 'lose') C = [this.folk.find((f) => f !== this.sao)];
    if (C.length === 1 && (kind !== 'lose' || this.used >= 1)) { const f = C[0]; if (to(f.pos.x + Math.sign(CX - f.pos.x) * 0.5, f.pos.z + 1.1, 0.4)) this.accuse(f); return; }
    const D = kind === 'lose' ? this.folk : C, n = D.length > 3 ? 3 : 1, plan = [D.slice(0, n), D.slice(n, n * 2)]; for (const s of [0, 1]) for (const f of plan[s]) if (f.pan !== s) { if (to(f.pos.x, f.pos.z + 1.15, 0.5) || Math.hypot(P.pos.x - f.pos.x, P.pos.z - f.pos.z) < 1.9) this.send(f, s); return; } if (this.lever() || to(CX, CZ + 2.1, 0.4)) { if (!this.ready()) this.pull(); }
  }
  clear() { const g = this.g; g.player.auto = null; for (const q of G.uBulb.value) q.set(0, 0, 0, 0); for (const b of this.box) b.off = !g.sky.night; this.box[0].y1 = this.box[1].y1 = this.gy + REST; for (const f of this.folk) { f.body.sad = 0; f.body.lookAt = null; f.face = null; f.pan = null; } g.audio.tense = 0; }
}
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, _h = new THREE.Vector3(), _s = new THREE.Vector3(), _c = new THREE.Vector3(CX, 0, CZ + 6);
