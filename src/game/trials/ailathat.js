import { $t } from '../../core/lang.js';
import * as THREE from 'three';
import { Trial } from '../trial.js';
import { Folk } from '../../entities/folk.js';
import { G, keepAlpha } from '../../gfx/globals.js';
import { actText } from '../../ai/mind.js';
import { placeAt } from '../../world/layout.js';
import { clamp, damp } from '../../core/util.js';
const CX = 95, CZ = 100, N = 5, RAD = 6.4, STEP = 0.42, TIME = [46, 40, 34, 28], REACH = 2.7;
/** Dấu hiệu lạ của bản sao và câu giải thích khi đèn của nó tắt. */
export const TELL = { mat: $t('Người này không hề chớp mắt.'), tho: $t('Trời lạnh mà người này không có hơi thở.'), han: $t('Vòng tay người này đếm lên.'), guong: $t('Người này là ảnh trong gương: vòng tay đeo ngược bên.'), nho: $t('Người này nhớ quá rõ, rõ tới từng phút.') };
/**
 * ♥A «Ai Là Thật» (trò tự nghĩ). Bạn đồng hành đứng lẫn trong bốn bản sao do Vành dựng lên, mỗi người một khung cửa sáng.
 * Bốn hồi chuông, mỗi hồi phải tắt đèn một người. Ba bản sao có dấu hiệu lạ trên người, bản thứ tư chỉ lộ ra khi hỏi chuyện:
 * Vành không quên điều gì, còn người thật thì nhớ lẫn. Tắt nhầm người thật là thua.
 */
export class AiLaThat extends Trial {
  static info = { id: 'HA', suit: 'heart', rank: 1, name: $t('Ai Là Thật'), place: $t('Quảng trường Tháp Mặt Trời'), at: [CX, CZ - 1.5], R: 12, desk: [101.5, 112.5, 2.9], players: 2, time: $t('khoảng 2 phút'), rules: [$t('Năm người giống hệt nhau đứng trong năm khung cửa. Chỉ một người là thật.'), $t('Mỗi hồi chuông: soi thật kỹ, hỏi chuyện, rồi tắt đèn một người.'), $t('Tắt nhầm người thật là thua. Tắt đủ bốn bản sao là thắng.')], hint: $t('<kbd>E</kbd> lại gần hỏi chuyện, <kbd>Q</kbd> tắt đèn.') };
  static spot(i) { const a = Math.PI + (2 - i) * STEP; return { x: CX + Math.sin(a) * RAD, z: CZ + Math.cos(a) * RAD, a: a - Math.PI }; }
  /** Đêm xuống, năm khung cửa trống đứng chờ dưới tháp. */
  static stage(host) { const S = Object.create(AiLaThat.prototype); Object.assign(S, { host, g: host.g, meshes: [] }); S.gates(); S.glow(0); return S; }
  glow(k) { const on = k > 0.02; for (const m of this.meshes) m.visible = on; this.u.uK.value = k * 0.6; for (const v of this.u.uL.value) v.z = 0.55; }
  gates() {
    this.gate = [...Array(N)].map((_, i) => { const s = AiLaThat.spot(i), fx = Math.sin(s.a), fz = Math.cos(s.a); return { i, ...s, fx, fz, on: 1, want: 1, m: this.prop('a_door', s.x, s.z, s.a), n: this.prop('a_so' + (i + 1), s.x, s.z, s.a), bx: s.x + fx * 0.5, bz: s.z + fz * 0.5, px: s.x + fx * 0.30, pz: s.z + fz * 0.30 }; });
    this.u = { uL: { value: this.gate.map((q) => new THREE.Vector4(q.px, q.pz, 1, 0)) }, uK: { value: 0 }, uTime: G.uTime }; const R = AiLaThat.info.R, [ax, az] = AiLaThat.info.at;
    const d = new THREE.Mesh(new THREE.CircleGeometry(R + 0.4, 96).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, uniforms: this.u, vertexShader: 'varying vec2 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xz; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec2 vP; uniform vec4 uL[${N}]; uniform float uK,uTime; void main(){ vec3 c=vec3(0.); vec2 o=vec2(${CX.toFixed(1)},${CZ.toFixed(1)}); for(int i=0;i<${N};i++){ vec2 q=vP-uL[i].xy; float d=length(q), k=uL[i].z; c+=vec3(1.,.88,.64)*k*(exp(-d*d*.55)*.10+smoothstep(.05,.0,abs(d-1.28))*.9); vec2 b=uL[i].xy-o; float L=length(b); b/=L; float t=dot(vP-o,b), w=abs(dot(vP-o,vec2(-b.y,b.x))); c+=vec3(.75,.88,1.)*k*smoothstep(.022,.0,w)*step(1.1,t)*step(t,L-1.28)*(.30+.45*uL[i].w); } float m=length(vP-o); c+=vec3(.75,.88,1.)*smoothstep(.04,.0,abs(m-1.1))*.55; c+=vec3(.8,.9,1.)*smoothstep(.09,.0,abs(length(vP-vec2(${ax.toFixed(1)},${az.toFixed(1)}))-${R.toFixed(1)}))*(.30+.18*sin(uTime*2.)); gl_FragColor=vec4(c*uK,1.); }` })); keepAlpha(d.material, true); d.position.set(ax, this.g.col.ground(CX, CZ, 2, 0.1) + 0.014, az); d.renderOrder = 3; this.g.scene.add(d); this.meshes.push(d);
  }
  bulbs() { this.gate.forEach((q, i) => { G.uBulb.value[i].set(q.bx, q.bz, 1, Math.max(0.03, q.on * 0.8)); this.u.uL.value[i].z = q.on; }); for (let i = N; i < 8; i++) G.uBulb.value[i].set(0, 0, 0, 0); }
  setup() {
    this.gates(); this.u.uK.value = 1; const g = this.g, w = (f) => (f.id === g.mate ? 9 : 0) + (f.follow ? 4 : 0) + (f.met ? 2 : 0) + (f.hero ? 0.5 : 0) + f.mind.trust('an'), real = (this.real = g.town.list.filter((f) => f.alive).sort((x, y) => w(y) - w(x))[0] || this.recruit(1)[0]); // người được chọn: đang đi cùng, đã quen, tin mình nhất
    real.back = [real.pos.x, real.pos.z]; real.inTrial = true; real.talking = false; real.out = false; this.folk = [real]; const kinds = ['mat', 'tho', 'han', 'guong'].sort(() => this.r() - 0.5).slice(0, 3).concat('nho');
    for (const k of kinds) { const f = new Folk(g, 'sao_' + k, real.name, real.body.look, { ...real.mind.trait }, CX, CZ); f.guest = true; f.inTrial = true; f.tell = k; f.met = true; f.job = real.job; f.mind.rel = { ...real.mind.rel }; f.mind.mem = real.mind.mem.map((m) => ({ ...m })); this.folk.push(f); } real.tell = null; real.met = true;
    const O = this.folk.slice().sort(() => this.r() - 0.5); this.gate.forEach((q, i) => (q.f = O[i])); for (const f of this.folk) { f.crowd = null; f.goal = null; f.kick.set(0, 0, 0); f.breath = this.r() * 3; f.body.blink = 0.4 + this.r() * 2; if (f.tell === 'guong') f.body.inner.scale.x *= -1; } this.stand(); g.player.put(CX, CZ + 1.2, undefined, Math.PI); this.round = 0; this.clock = 60; this.up = 60; this.light = 0.6; this.blackout = 0; this.bulbs(); for (const f of this.folk) f.update(1e-3, false);
  }
  /** Ai đứng cửa nấy, mặt hướng vào giữa. */
  stand() { for (const q of this.gate) { const f = q.f; if (!f || f.out) continue; f.pos.set(q.px, this.g.col.ground(q.px, q.pz, 1.2, 0.1) + 0.07, q.pz); f.vel.set(0, 0, 0); f.yaw = q.a; f.spin.v = 0; f.gate = q; } }
  begin() { this.phase = 'rest'; this.pt = 3.4; const f = this.gate[2].f; this.g.ui.toast($t`Năm ${this.real.name}. Chỉ một người là thật.`, 3.2); this.say(f, $t('Là tôi đây! Đừng nghe họ!')); }
  say(f, t) { this.g.ui.say({ name: $t`Số ${f.gate.i + 1}`, body: f.body }, t); this.g.sound('voice', f.pos); }
  bell() { this.round++; this.phase = 'run'; this.pt = this.len = TIME[this.round - 1]; this.g.sound('gong'); this.asked = 0; for (const f of this.folk) { f.askd = false; f.showT = f.out ? 0 : 4.2; } this.g.ui.toast(this.round === 1 ? $t('Soi thật kỹ, rồi tắt đèn một người.') : $t('Hồi chuông mới. Tắt đèn thêm một người.'), 2.8); }
  near() { const p = this.g.player.pos; let b = null, d = REACH; for (const f of this.folk) if (!f.out) { const q = Math.hypot(f.pos.x - p.x, f.pos.z - p.z); if (q < d) { d = q; b = f; } } return b; }
  tick(dt) {
    const g = this.g, P = g.player; this.clock -= dt; if (this.clock < 10) this.clock += 60; this.up += dt; if (this.up > 99) this.up -= 60; this.alone(dt); this.pt -= this.g.state === 'talk' ? dt * 0.6 : dt; const N1 = g.state === 'play' ? this.near() : null; this.hot = N1;
    if (this.blackout > 0) { this.blackout -= dt; if (this.blackout < 0.75 && !this.swapped) { this.swapped = true; this.shuffle(); } }
    for (const q of this.gate) { const dark = this.blackout > 0.12; q.want = q.f && !q.f.out && !dark ? 1 : 0; q.on += (q.want - q.on) * Math.min(1, dt * (q.want ? 8 : 16)); this.u.uL.value[q.i].w += ((q.f === N1 && N1 ? 1 : 0) - this.u.uL.value[q.i].w) * damp(9, dt); } this.bulbs();
    if (this.phase === 'rest') { this.light = 0.6; if (this.pt <= 0) this.bell(); }
    else if (this.phase === 'run') {
      this.light = 0.32; g.audio.tense = clamp(1 - this.pt / this.len); const sec = Math.ceil(this.pt); if (sec !== this.sec && sec <= 5 && sec >= 0) g.sound('tick'); this.sec = sec;
      if (N1 && g.input.pressed('shove')) { if (this.sure?.f === N1 && this.sure.t > this.t) this.off(N1); else { this.sure = { f: N1, t: this.t + 3 }; g.ui.toast($t`Bấm Q lần nữa để tắt đèn số ${N1.gate.i + 1}.`, 2.4); g.sound('warn'); } }
      if (this.phase === 'run' && this.pt <= 0) { const L = this.folk.filter((f) => !f.out); if (g.state === 'talk') g.resume(); g.ui.toast($t('Hết giờ. Vành tự chọn một người.'), 2.6); this.off(L[Math.floor(this.r() * L.length)]); }
    } else if (this.phase === 'judge' && this.pt <= 0) {
      if (this.lost) return this.end(false); if (this.round >= TIME.length) { this.real.mind.see({ who: 'an', act: 'save', to: this.real.id, t: g.clock }); return this.end(true); } this.phase = 'rest'; this.pt = 3; if (this.r() < 0.6) { this.blackout = 1.5; this.swapped = false; g.sound('lampoff'); g.ui.toast($t('Đèn vụt tắt. Họ đang đổi chỗ!'), 2.6); }
    }
    g.ui.trial({ info: this.info, round: this.round, rounds: TIME.length, time: this.phase === 'run' ? this.pt / this.len : null, sec: this.phase === 'run' ? Math.max(0, this.pt) : null, life: 1, max: 1, left: this.folk.filter((f) => !f.out).length, note: this.phase === 'run' ? (N1 ? $t`Số ${N1.gate.i + 1} đang nhìn bạn.` : $t('Lại gần từng khung cửa để soi.')) : this.phase === 'rest' ? $t('Chuông sắp vang…') : '' });
  }
  /** Người đang đứng trước mặt: E để hỏi chuyện. */
  aim() { const f = this.phase === 'run' && this.near(); return f ? { label: $t`Hỏi chuyện số ${f.gate.i + 1} (Q: tắt đèn)`, go: () => this.talk(f) } : null; }
  /** Dấu hiệu sống của từng người: chớp mắt, hơi thở, số trên vòng tay, ánh nhìn. */
  alone(dt) {
    const g = this.g, P = g.player; for (const f of this.folk) { if (f.out) continue; const b = f.body; b.u.uHan.value = f.tell === 'han' ? this.up : this.clock; if (f.tell === 'mat') b.blink = 3; else if (b.blink > 3.4) b.blink = 3.4; f.showT = Math.max(0, (f.showT || 0) - dt); b.show = f.showT > 0; b.lookAt = _h.set(P.pos.x, P.pos.y + 1.55, P.pos.z).clone(); f.breath -= dt; if (f.breath < 0) { f.breath = 2.9 + Math.random() * 0.8; if (f.tell !== 'tho') f.puffT = 0.55; } if (f.puffT > 0) { f.puffT -= dt; this.vapor(f, dt); } }
  }
  /** Hơi thở thành sương trước miệng. */
  vapor(f, dt) { f.vq = (f.vq || 0) + dt * 38; const b = f.body; if (b.near > 16) return; b.b.Head.updateWorldMatrix(true, false); _v.set(b.lip[0], b.lip[1], b.lip[2] + 0.045).applyMatrix4(b.b.Head.matrixWorld); const s = Math.sin(f.yaw + b.headY), c = Math.cos(f.yaw + b.headY); while (f.vq > 1) { f.vq -= 1; const k = 0.24 + Math.random() * 0.22, j = () => (Math.random() - 0.5) * 0.10; g_spawn(this.g.fx, _v.x + j() * 0.2, _v.y + j() * 0.2, _v.z + j() * 0.2, s * k + j(), 0.05 + Math.random() * 0.07, c * k + j()); } }
  shuffle() { const L = this.gate.filter((q) => q.f && !q.f.out), F = L.map((q) => q.f); let O; do O = F.slice().sort(() => this.r() - 0.5); while (F.length > 1 && O.every((f, i) => f === F[i])); L.forEach((q, i) => (q.f = O[i])); this.stand(); }
  // ---------------------------------------------------------------- hỏi chuyện
  talk(f) { const g = this.g; g.with = f; f.talking = true; g.state = 'talk'; g.input.enabled = false; g.input.unlock(); g.sound('voice', f.pos); this.chat(f, f.askd ? $t('Bạn hỏi tôi rồi mà. Nhìn tôi đi, là tôi đây.') : $t('Là tôi đây. Bạn hỏi gì cũng được.')); }
  chat(f, s) {
    const g = this.g, O = []; f.body.say = Math.min(4, 0.6 + s.length * 0.045); if (!f.askd && this.phase === 'run') for (const [q, k] of this.asks()) O.push([q, () => { f.askd = true; this.asked++; this.pt -= 3; this.chat(f, this.reply(f, k)); }]); O.push([$t('Cho tôi xem vòng tay'), () => { f.showT = 5; this.chat(f, $t('Đây. Nhìn cho kỹ.')); }]); if (this.phase === 'run') O.push([$t`Tắt đèn số ${f.gate.i + 1}`, () => { g.resume(); this.off(f); }]); O.push([$t('Để tôi xem người khác'), () => g.resume(), 'main']); g.ui.talk({ ...f, name: $t`${f.name} · số ${f.gate.i + 1}`, mind: f.mind }, s, O);
  }
  asks() { this.pool ??= [[$t('Chúng ta sống sót được mấy đêm rồi?'), 'dem'], [$t('Tôi từng làm gì cho bạn?'), 'viec'], [$t('Trước khi vào đây bạn đứng ở đâu?'), 'cho'], [$t('Bạn có sợ không?'), 'so']].sort(() => this.r() - 0.5); return [this.pool[this.round % 4], this.pool[(this.round + 1) % 4]]; }
  /** Vành nhớ chính xác từng con số. Người thật chỉ nhớ đại khái. */
  reply(f, k) {
    const g = this.g, sharp = f.tell === 'nho', H = Math.floor(g.sky.hour), M = String(Math.floor((g.sky.hour % 1) * 60)).padStart(2, '0'), n = Math.max(1, g.night), m = this.real.mind.recall('an'), b = this.real.back || [0, 0], v = f.vary ?? (f.vary = Math.floor(this.r() * 3));
    if (k === 'dem') return sharp ? $t`${n} đêm. Bây giờ là ${H} giờ ${M} phút.` : [$t('Ừm… hình như hai ba đêm? Tôi đếm lẫn rồi.'), $t`Chắc ${n} đêm, hay ${n + 1} nhỉ? Đêm nào cũng dài như nhau.`, $t('Tôi không nhớ nữa. Tôi mệt quá.')][v];
    if (k === 'viec') { const w = m ? actText(m.act) : null; return w ? (sharp ? $t`Bạn từng ${w}, ${m.n || 1} lần, lần cuối cách đây ${Math.max(1, Math.round(g.clock - (m.t || 0)))} giây.` : [$t`Bạn từng ${w} mà… phải không?`, $t`Có lần bạn ${w}. Lúc nào thì tôi quên rồi.`, $t`Tôi nhớ bạn ${w}. Hình như vậy.`][v]) : sharp ? $t('Chưa làm gì cả. Không lần nào.') : [$t('Mình mới quen mà, tôi chưa biết trả lời sao.'), $t('Ừm… tôi nghĩ mãi không ra.'), $t('Bạn hỏi khó quá. Tôi đang run đây này.')][v]; }
    if (k === 'cho') { const p = placeAt(b[0], b[1]) || $t('ngoài đường'), d = Math.round(Math.hypot(b[0] - CX, b[1] - CZ)); return sharp ? $t`${p}. Cách đây ${d} mét, ${(d * 1.37).toFixed(0)} bước.` : [$t`Gần ${p} thì phải. Tôi nhớ có cái cây to.`, $t`Đâu đó quanh ${p}. Trời tối quá.`, $t`${p}… hay bên cạnh nó. Tôi không rành đường.`][v]; }
    return sharp ? $t('Nhịp tim tôi là 72. Không có gì đáng sợ.') : [$t('Sợ chứ. Tay tôi run từ nãy tới giờ.'), $t('Có. Nhìn bốn người kia tôi nổi da gà.'), $t('Sợ. Nhưng có bạn ở đây thì đỡ hơn.')][v];
  }
  // ---------------------------------------------------------------- tắt đèn
  off(f) {
    if (f.out || this.phase !== 'run') return; const g = this.g, q = f.gate; this.sure = null; this.phase = 'judge'; g.audio.tense = 0; g.sound('lampoff', f.pos); f.body.show = false;
    if (f === this.real) { this.lost = true; this.pt = 2.6; this.remove(f); g.ui.toast($t('Đó là người thật.'), 3); g.vit.flash = 1; } else { f.out = true; f.dying = 0.001; f.body.lookAt = null; g.sound('gone', f.pos, 0.8); this.pt = 3.4; g.ui.toast($t`Số ${q.i + 1} là bản sao. ${TELL[f.tell]}`, 3.4); for (const o of this.folk) if (!o.out) o.body.gesture(o === this.real ? 'agree' : 'headshake'); }
  }
  /** Bot tự chơi: 'win' soi rồi tắt đúng bản sao, 'lose' tắt người thật. */
  bot(kind) {
    const P = this.g.player; if (this.phase !== 'run') { P.auto = { x: CX, z: CZ + 0.6, r: 0.6 }; this.pick = null; return; } const f = (this.pick ??= kind === 'lose' ? this.real : this.folk.find((e) => e.tell && !e.out)), q = f.gate; P.auto = { x: q.px + q.fx * 1.35, z: q.pz + q.fz * 1.35, r: 0.3 }; if (this.g.state === 'talk') { this.wait = (this.wait || 0) + 1 / 60; if (this.wait > 1) { this.wait = 0; f.askd = true; this.chat(f, this.reply(f, this.asks()[0][1])); this.g.resume(); } return; } if (this.near() === f && !f.askd && this.pt < this.len - 4) this.talk(f); else if (f.askd && this.near() === f) this.off(f);
  }
  clear() { const g = this.g; g.player.auto = null; if (g.state === 'talk') g.resume(); for (const q of G.uBulb.value) q.set(0, 0, 0, 0); g.ui.offer(null); for (const f of this.folk) { f.body.show = false; f.body.lookAt = null; f.talking = false; if (f.tell === 'guong') f.body.inner.scale.x = Math.abs(f.body.inner.scale.x); } }
}
const g_spawn = (fx, x, y, z, a, b, c) => fx.spawn(x, y, z, a, b, c, 0.034, 0.039, 0.044, 0.020, 0.05 + Math.random() * 0.09, 0.6 + Math.random() * 0.8, -0.02);
const _h = new THREE.Vector3(), _v = new THREE.Vector3();
