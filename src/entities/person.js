import * as THREE from 'three';
import { MOVERS } from '../gfx/globals.js';
import { damp, clamp, lerp, smooth } from '../core/util.js';
import { BONES } from './bones.js';
import { fleshMat, fleshDepth } from './flesh.js';
import { Motion, initMotion, MB, LEFT, RIGHT, BOTH, IDX as I, bell, ease, CLIP } from './motion.js';

let PACK;
/** Người đã nung (tools/bake/human) và bộ cử động ghi từ người thật (tools/bake/motion). */
export function initPeople(pack, moves) { PACK = pack; initMotion(moves); for (const k in PACK) addModel(k, PACK[k]); }
export function addModel(k, m) { PACK[k] = m; for (const g of m.lods) g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.95, 0), 1.3); }
/** Đốt cha của từng xương. */
const dad = (n) => { const s = n.startsWith('Left') ? 'Left' : n.startsWith('Right') ? 'Right' : '', k = n.slice(s.length), f = k.match(/^Hand(\D+)(\d)$/); return f ? s + (f[2] === '1' ? 'Hand' : `Hand${f[1]}${f[2] - 1}`) : s + k === 'Hips' ? null : { Spine: 'Hips', Spine1: 'Spine', Spine2: 'Spine1', Neck: 'Spine2', Head: 'Neck', Shoulder: 'Spine2', Arm: s + 'Shoulder', ForeArm: s + 'Arm', Hand: s + 'ForeArm', UpLeg: 'Hips', Leg: s + 'UpLeg', Foot: s + 'Leg', ToeBase: s + 'Foot' }[k]; };
/** Khung xương theo đúng dáng từng người: chiều dài xương lấy từ thân thật, tư thế gắn da là tay buông chữ A. */
function rig(m) {
  const b = {}, at = Object.fromEntries(BONES.map((n, i) => [n, i])), P = m.J.map((v) => new THREE.Vector3(...v)), Q = m.Q.map((q) => new THREE.Quaternion(...q)), one = new THREE.Vector3(1, 1, 1), inv = []; for (const n of BONES) { b[n] = new THREE.Bone(); b[n].name = n; }
  BONES.forEach((n, i) => { const d = dad(n), p = at[d]; if (d) { b[d].add(b[n]); b[n].position.copy(P[i]).sub(P[p]).applyQuaternion(Q[p].clone().invert()); } else b[n].position.copy(P[i]); inv.push(new THREE.Matrix4().compose(P[i], Q[i], one).invert()); }); return { b, sk: b.Hips, bones: BONES.map((n) => b[n]), inv };
}
/** Các thế bàn tay: [trỏ, giữa, nhẫn, út] × [gốc, giữa, đầu ngón], rồi ngón cái. */
const PAWS = { tha: [[0.20, 0.34, 0.20], [0.28, 0.42, 0.24], [0.34, 0.48, 0.28], [0.38, 0.50, 0.30], [0.16, 0.14, 0.12]], nam: [[1.15, 1.45, 0.9], [1.2, 1.5, 0.95], [1.2, 1.5, 0.95], [1.15, 1.45, 0.9], [0.55, 0.45, 0.5]], cam: [[0.62, 0.88, 0.5], [0.68, 0.92, 0.55], [0.74, 0.94, 0.58], [0.80, 0.94, 0.6], [0.34, 0.30, 0.30]], xoe: [[0.02, 0.10, 0.06], [0.03, 0.10, 0.06], [0.05, 0.12, 0.07], [0.08, 0.14, 0.08], [0.02, 0.04, 0.04]] };
const THUMB = [0.582, 0.779, -0.231], FING = ['Index', 'Middle', 'Ring', 'Pinky', 'Thumb'];

const SKINS = { yam: 0, yaf: 1, mam: 2, maf: 3, oam: 4, oaf: 5 };
/** Người thật sự có tên. Màu áo tránh đỏ: đỏ chỉ dành cho lá bài và Vành. Màu da là hệ số nhân lên ảnh da. */
export const CAST = {
  an: { m: 'an', sk: 'yam', skin: [0.86, 0.93, 1.00], hair: 0x14100e, top: 0x9f9482, accent: 0x353f33, stitch: 0xb9823a, bottom: 0x35414e, shoes: 0x6b4326, inner: 0xb4c8da, leather: 0x7a4e2c, iris: 0x3a2110, lid: 0.10 },
  moc: { m: 'moc', sk: 'mam', skin: [0.74, 0.72, 0.70], hair: 0x17120f, top: 0x5a6b4a, accent: 0xd8cfb8, bottom: 0x4b5560, shoes: 0x2e2a26, inner: 0xb9b39c, leather: 0x5a4a38, iris: 0x2e1c10 },
  sau: { m: 'sau', sk: 'oaf', skin: [0.88, 0.89, 0.90], hair: 0x6b655e, top: 0x6d6278, accent: 0xd9b66a, bottom: 0x3f4640, shoes: 0x3a2f28, inner: 0xe9e2d0, leather: 0x6a4d36, iris: 0x3c2414 },
  tue: { m: 'tue', sk: 'yaf', skin: [0.90, 0.93, 0.97], hair: 0x120f12, top: 0x55777a, accent: 0xe0b45a, bottom: 0x2c3340, shoes: 0xb8b2a4, inner: 0xd8d6cc, leather: 0x4a3628, iris: 0x3a2413 },
  khai: { m: 'khai', sk: 'yam', skin: [0.80, 0.80, 0.82], hair: 0x0d0b0b, top: 0xd6d8da, accent: 0x2f4a5a, bottom: 0x23282f, shoes: 0x1a1512, inner: 0xe8e4da, leather: 0x3a2a20, iris: 0x2a1a10 },
};
const MODEL = [['a1', 'mam', 0], ['a2', 'oam', 1], ['a3', 'yaf', 0], ['a4', 'yam', 0], ['a5', 'maf', 0], ['a6', 'yam', 0], ['a7', 'maf', 0]];
let turn = 0;
/** Người sống sót ngẫu nhiên nhưng cố định theo hạt giống; xoay vòng bảy dáng để không ai trùng ai khi đứng cạnh nhau. */
export function stranger(r) {
  const [m, sk, old] = MODEL[(turn++ + Math.floor(r() * 2)) % MODEL.length], k = r.range(0.70, 0.92); return { m, sk, age: old, skin: [k * r.range(0.99, 1.03), k * r.range(0.98, 1.05), k * r.range(0.97, 1.09)], hair: old ? r.pick([0x8d877d, 0xa8a298, 0x6a655f]) : r.pick([0x17120f, 0x120f10, 0x241812, 0x33221a, 0x3d2a1c]), top: r.pick([0x66757d, 0x84866f, 0xa39679, 0x3d4a58, 0xc4bdae, 0x68616f, 0x586a62, 0x8f8073, 0x2f3638, 0x8a989c]), accent: r.pick([0xa58d5e, 0x5d8582, 0xd6cebc, 0x2f3a44, 0x7d8a68]), bottom: r.pick([0x3c4650, 0x4c4a40, 0x2b3036, 0x5a5446, 0x44505c, 0x33383f]), shoes: r.pick([0x5a4231, 0x2f2c2a, 0xb8b2a4, 0x5a5a54]), inner: r.pick([0xe6dfcd, 0x8fa39a, 0x3a4248, 0xcdb88a]), leather: r.pick([0x7a5534, 0x4a3a2c, 0x5f6a58]), iris: r.pick([0x4a2c16, 0x2e1c10, 0x3f3018]), h: r.range(0.98, 1.03) };
}
const lin = (h) => new THREE.Color(h ?? 0x888888);
/** Lấy đồ: đoạn cử động, tốc độ phát, lúc tay tới món đồ, tổng thời gian, lúc bắt đầu cất vào túi. */
const DEED = { khay: { clip: 'cui', rate: 1.42, end: 1.95, stow: 0.62 }, dat: { clip: 'nhat', rate: 1.30, end: 1.56, stow: 0.42 }, ke: { clip: null, mark: 0.46, end: 0.95, stow: 0.24 }, uong: { sip: 1, mark: 0.30, up: 0.82, down: 1.72, end: 2.45 }, an: { sip: 0.7, mark: 0.30, up: 0.80, down: 1.55, end: 2.25 }, thuoc: { sip: 0, mark: 0.30, up: 0.75, down: 1.50, end: 2.20 } };

/** Một người: xương, cử động trộn mượt, ánh mắt, chớp mắt, nói, tay với tới, tan thành đốm sáng. */
export class Person {
  constructor(look, seed = Math.random()) {
    const L = (this.look = look), M = (this.model = PACK[L.m]); this.root = new THREE.Group(); this.inner = new THREE.Group(); this.root.add(this.inner); const R = rig(M); this.b = R.b; this.inner.add(R.sk); this.skel = new THREE.Skeleton(R.bones, R.inv); this.h = (L.h || 1) * M.eye[1]; this.tall = (L.h || 1) * M.top;
    const C = [new THREE.Color().setRGB(...(L.skin || [1, 1, 1])), lin(L.top), lin(L.bottom), lin(L.shoes), lin(L.hair), lin(L.accent), lin(L.inner), lin(0x1b1d1c), lin(0xffffff), lin(0x8fe8d0), lin(0xb9bfbe), lin(L.leather)];
    this.u = { uCol: { value: C }, uEyeL: { value: new THREE.Vector3(...M.eye) }, uEyeR: { value: new THREE.Vector3(...M.eyeR) }, uEyeS: { value: M.eye[3] }, uIris: { value: lin(L.iris) }, uGaze: { value: new THREE.Vector2() }, uGone: { value: 0 }, uAge: { value: L.age || (L.sk[0] === 'o' ? 1 : 0) }, uBlush: { value: 0.12 }, uSkin: { value: SKINS[L.sk] }, uMor: { value: new THREE.Vector4(0, 0, 0, M.ms) }, uHan: { value: 3 + ((seed * 37) % 9) }, uFlip: { value: 1 }, uStitch: { value: L.stitch ? lin(L.stitch) : lin(L.top).multiplyScalar(0.55) }, uSelf: { value: null }, uSelfK: { value: 0 }, uSelfR: { value: 0.0085 }, uBw: { value: M.bw || [0.014, 0, 0.03, 0.004, 0.046, 0] .slice() }, uBk: { value: new THREE.Vector4(...(M.bk || [4.2, 0.9, 0, 0])) }, uLip: { value: L.lip ?? (L.sk[2] === 'm' ? 0.7 : 0.15) }, uSelfM: { value: new THREE.Matrix4() }, uSoak: { value: new THREE.Vector3(0, 2, 0) }, uSubK: { value: 0 }, uId: { value: (this.id = MOVERS.add(this.root, this.b)) } }; this.mat = fleshMat(this.u);
    this.geo = M.lods; this.mesh = new THREE.SkinnedMesh(this.geo[0], this.mat); this.mesh.customDepthMaterial = this.dep = fleshDepth(this.u); this.mesh.bind(this.skel, new THREE.Matrix4()); this.mesh.castShadow = true; this.mesh.receiveShadow = true; this.mesh.frustumCulled = false; this.mesh.layers.enable(1); this.inner.add(this.mesh); this.lod = 0; this.inner.scale.setScalar(L.h || 1);
    this.move = new Motion(M, BONES, L.m, seed); this.limb = MB.map((n) => this.b[n]); this.S = { h: L.h || 1, look: [0, 0], over: (m, dt) => this.over(m, dt), arms: (m, dt) => this.arms(m, dt), onStep: null }; this.paw = [0, 1].map(() => ({ a: PAWS.tha.map((f) => f.slice()), k: '' })); this.nod = null; this.t = seed * 50; this.hold = 0; this.hs = [0, 0]; this.talk = 0; this.sad = 0; this.crouch = 0; this.puff = 0; this.landV = 0; this.lookAt = null; this.gone = 0; this.headY = this.headP = 0; this.near = 99; Person.all.add(this); this.blink = 1 + seed * 3; this.say = 0; this.smile = 0; this.mouth = 0; this.deed = null; { const k = BONES.indexOf('Head'), j = M.J[k]; this.lip = [0, M.eye[1] - 0.070 - j[1], M.eye[2] + 0.020 - j[2]]; } this.fingers(1); this.update(1e-3, 0);
  }
  get air() { return this.move.w.air; } get swim() { return this.move.w.swim; } get climb() { return this.move.w.climb; }
  gesture(n) { this.nod = { n, t: 0 }; }
  setLod(d) { this.near = d; const l = d < 6 ? 0 : d < 17 ? 1 : 2; if (l !== this.lod) { this.lod = l; this.mesh.geometry = this.geo[l]; } this.mesh.castShadow = d < 45; if (d < 30) this.mesh.layers.enable(1); else this.mesh.layers.disable(1); }
  /** o: air, vy, climb {k, edge, far}, swim, deep, lamp, back, floor(x, z), want (hướng muốn đi) */
  update(dt, speed = 0, o = {}) {
    this.t += dt; const S = this.S, p = this.root.position, e = (cur, tgt, r) => lerp(cur, tgt, damp(r, dt)); this.speed = speed; this.o = o; S.speed = speed; S.back = o.back; S.air = o.air; S.vy = o.vy; S.land = this.landV; this.landV = 0; S.crouch = this.crouch; S.sad = this.sad; S.swim = o.swim; S.deep = o.deep ?? 1.28; S.wave = o.wave; S.climb = o.climb || null; S.x = p.x; S.y = p.y; S.z = p.z; S.yaw = this.root.rotation.y; S.want = o.want; S.floor = this.near < 14 ? o.floor : null; S.puff = this.puff; S.onStep = this.onStep;
    this.hold = clamp(ease(this.hs, o.lamp && !o.climb && !o.swim ? 1 : 0, 9, dt)); this.act(dt, speed);
    // ánh mắt và cổ quay theo điều đang chú ý
    const at = this.eyeOn || this.lookAt, sw = o.swim ? 1 : 0; let ty = 0, tp = 0; if (at) { const X = this.move.X, k = I.Head * 3, c = Math.cos(S.yaw), s = Math.sin(S.yaw), hx = p.x + (X[k] * c + X[k + 2] * s) * S.h, hz = p.z + (-X[k] * s + X[k + 2] * c) * S.h, dx = at.x - hx, dz = at.z - hz; ty = Math.atan2(dx, dz) - S.yaw; ty = Math.atan2(Math.sin(ty), Math.cos(ty)); if (Math.abs(ty) > 1.9) ty = 0; tp = -Math.atan2(at.y - (p.y + X[k + 1] * S.h + 0.08), Math.hypot(dx, dz)); } const quick = this.eyeOn ? 9 : 5; this.headY = e(this.headY, clamp(ty, -1.12, 1.12), quick); this.headP = e(this.headP, clamp(tp, -0.6, this.eyeOn ? 0.75 : 0.5), quick); const idle = 1 - clamp(speed / 0.9); S.look[0] = this.headY + (Math.sin(this.t * 0.43) * 0.05 + Math.sin(this.t * 0.171 + 2) * 0.06) * idle * (at || sw ? 0.2 : 1); S.look[1] = this.headP + Math.sin(this.t * 0.29 + 1) * 0.02 * idle;
    this.u.uGaze.value.set(clamp((ty - this.headY) * 0.6 + this.headY * 0.18 + Math.sin(this.t * 0.71) * 0.05, -0.32, 0.32), clamp(-tp * 0.4, -0.2, 0.2));
    const m = this.move; m.update(dt, S); for (let i = 0; i < MB.length; i++) this.limb[i].quaternion.fromArray(m.q, i * 4); this.b.Hips.position.set(m.hip[0], m.hip[1], m.hip[2]); this.fingers(dt); if (this.deed?.prop) this.carry();
    // chớp mắt, mấp máy môi khi nói, nét cười
    this.blink -= dt; if (this.blink < -0.17) this.blink = 1.6 + Math.random() * 4.2 * (Math.random() < 0.15 ? 0.05 : 1); const q = this.u.uMor.value, bl = this.blink < 0 ? Math.sin(clamp(-this.blink / 0.17) * Math.PI) : 0; q.x = Math.max(bl, this.sad * 0.35, this.gone > 0 ? 1 : 0, this.look.lid ?? 0.06); this.say = Math.max(0, this.say - dt); this.mouth = e(this.mouth, this.say > 0 ? 0.18 + 0.55 * (this.vol ?? 1) * Math.abs(Math.sin(this.t * 9.3) * Math.sin(this.t * 5.1 + 1)) : this.puff > 0.5 ? 0.10 : 0, 18); q.y = this.mouth; q.z = e(q.z, Math.max(this.smile, this.look.calm ?? 0.08), 4);
    if (this.gone > 0) this.u.uGone.value = this.gone;
  }
  // ---------------------------------------------------------------- lớp phủ trước khi dựng xương
  over(m, dt) {
    // gật, lắc đầu
    const N = this.nod; if (N) { N.t += dt; const u = N.t / (N.n === 'agree' ? 1.05 : 1.35), k = Math.sin(Math.PI * clamp(u)) ** 0.6; if (u >= 1) this.nod = null; else if (N.n === 'agree') { const a = Math.sin(N.t * 11.5 - 0.4) * 0.13 * k + 0.05 * k; m.rot(I.Head, 0, a); m.rot(I.Neck, 0, a * 0.55); } else { const a = Math.sin(N.t * 10.5) * 0.24 * k; m.rot(I.Head, 1, a); m.rot(I.Neck, 1, a * 0.45); } }
    // nói chuyện: đầu nhấn nhá, tay phải đưa lên ngang bụng theo lời
    this.talk = lerp(this.talk, this.say > 0.25 && this.speed < 0.4 && !this.deed ? 1 : 0, damp(3.4, dt)); const k = this.talk * (1 - m.w.swim); if (k > 0.01) { const t = this.t, a = Math.sin(t * 2.3) * 0.5 + Math.sin(t * 3.7 + 1) * 0.5, c = Math.sin(t * 1.9 + 2) * 0.5 + 0.5; m.rot(I.Head, 0, k * 0.035 * Math.sin(t * 4.1)); m.rot(I.Head, 2, k * 0.05 * Math.sin(t * 1.3)); m.pre(RIGHT.arm, 0, -k * (0.26 + 0.07 * a)); m.pre(RIGHT.arm, 2, -k * 0.10); m.rot(RIGHT.fore, 1, k * (0.98 + 0.22 * a)); m.rot(RIGHT.hand, 0, -k * (0.75 + 0.25 * c)); if (this.hold < 0.1) { m.pre(LEFT.arm, 0, -k * 0.10 * c); m.rot(LEFT.fore, 1, -k * (0.34 + 0.30 * c)); m.rot(LEFT.hand, 0, -k * 0.35 * c); } }
    // xô, bị xô: thân chồm tới hoặc ngửa ra
    const P = (this.shove = Math.max(0, (this.shove || 0) - dt)), Q = (this.stag = Math.max(0, (this.stag || 0) - dt)), p = 1 - P / 0.62, q = 1 - Q / 0.95; this.on = P > 0 ? smooth(0, 0.14, p) * (1 - smooth(0.70, 1, p)) : 0; this.out = P > 0 ? smooth(0.16, 0.34, p) * (1 - smooth(0.66, 1, p)) : 0; const s0 = (this.reel = Q > 0 ? smooth(0, 0.12, q) * (1 - smooth(0.40, 1, q)) : 0); if (this.on > 0 || s0 > 0) { m.rot(I.Spine, 0, 0.10 * this.on + 0.20 * this.out - 0.24 * s0); m.rot(I.Spine2, 0, 0.10 * this.out - 0.16 * s0); m.rot(I.Neck, 0, 0.26 * s0 - 0.10 * this.out); }
    const d = this.deed; if (d?.sip) { const a = d.sip * bell(d.up - 0.12, d.up + 0.22, d.down - 0.10, d.down + 0.22, d.t); m.rot(I.Head, 0, -0.30 * a); m.rot(I.Neck, 0, -0.10 * a); } else if (d && !d.clip && d.sip === undefined) { const r = bell(0.05, d.mark, d.mark + 0.05, d.end, d.t), low = clamp((1.15 - (d.at.y - this.root.position.y)) / 0.5); m.rot(I.Spine, 0, r * (0.10 + 0.22 * low)); m.rot(I.Spine1, 0, r * (0.06 + 0.12 * low)); m.rot(I.Spine2, 1, r * 0.16); }
  }
  // ---------------------------------------------------------------- tay, sau khi đã dựng xương
  arms(m, dt) {
    const X = m.X, h = this.S.h, c = Math.cos(this.S.yaw), s = Math.sin(this.S.yaw), p = this.root.position, loc = (v) => { const x = (v.x - p.x) / h, z = (v.z - p.z) / h; _l[0] = x * c - z * s; _l[1] = (v.y - p.y) / h; _l[2] = x * s + z * c; return _l; }; let L = 'tha', R = 'tha'; const run = m.wr * (1 - m.wi);
    if (this.hold > 0.02) { const k = I.Spine2 * 3; m.reach(LEFT, X[k] * 0.6 + 0.27, lerp(1.10, X[k + 1] - 0.16, 0.5) + Math.sin(this.t * 1.7) * 0.004, X[k + 2] * 0.5 + 0.34, 0.55, -0.9, -0.25, this.hold); this.grip(m, LEFT, 0, -0.25, 1, -1, -0.15, 0, this.hold); L = 'nam'; }
    this.wr = lerp(this.wr || 0, this.show ? 1 : 0, damp(7, dt)); this.u.uFlip.value = this.wr > 0.35 ? -1 : 1; if (this.wr > 0.01) { const k = I.Spine2 * 3, w = this.wr, e = Math.sin(this.t * 1.3) * 0.004; m.reach(LEFT, X[k] + 0.03, X[k + 1] - 0.02 + e, X[k + 2] + 0.30, 0.95, -0.55, -0.10, w); this.grip(m, LEFT, -0.95, 0.10, 0.05, 0, -0.18, -1, w); if (w > 0.3) L = 'nam'; } // giơ mặt đồng hồ ra trước ngực, số tự xoay về phía người xem
    if (this.on > 0.01 || this.reel > 0.01) { const psh = this.on > this.reel, a = Math.max(this.on, this.reel), o = this.out; for (const q of BOTH) { const i = q.arm * 3, g = q.s; m.reach(q, X[i] + g * (psh ? lerp(0.03, -0.04, o) : 0.26), X[i + 1] + (psh ? lerp(-0.20, -0.07, o) : 0.04 + 0.12 * g * this.reel), X[i + 2] + (psh ? lerp(0.20, 0.55, o) : 0.30 - 0.10 * g * this.reel), g * 0.8, -0.6, -0.2, a); if (psh) this.grip(m, q, g * -0.12, 0.95, lerp(0.5, 0.15, o), 0, -0.1, 1, a); } L = R = 'xoe'; }
    if (m.w.climb > 0.02 && this.S.climb) { const k = this.S.climb.k, a = m.w.climb * bell(0.02, 0.11, 0.74, 0.90, k); for (const q of BOTH) this.grip(m, q, -q.s * 0.12, -0.16, 1, 0, -1, -0.16, a); if (a > 0.4) L = R = 'xoe'; } if (m.w.swim > 0.3) L = R = 'xoe'; else if (run > 0.5) { if (L === 'tha') L = 'chay'; if (R === 'tha') R = 'chay'; }
    const d = this.deed; if (d) R = this.pick(m, d, loc) || R; this.pose = [L, R]; void dt;
  }
  /** Hướng bàn tay: ngón chỉ theo (fx,fy,fz), lòng bàn tay quay về (px,py,pz). Nửa phần vặn chia cho cẳng tay. */
  grip(m, B, fx, fy, fz, px, py, pz, k = 1) {
    if (k <= 0.003) return; const s = B.s, x = _g1.set(fx, fy, fz).normalize().multiplyScalar(s), y = _g2.set(-px, -py, -pz); y.addScaledVector(x, -y.dot(x)).normalize(); const z = _g3.crossVectors(x, y); _q1.setFromRotationMatrix(_m1.makeBasis(x, y, z)); _q2.fromArray(m.W, B.fore * 4).invert().multiply(_q1); _q3.fromArray(m.q, B.hand * 4).slerp(_q2, k); const t = Math.atan2(_q3.x, _q3.w) * 2, a = Math.atan2(Math.sin(t), Math.cos(t)) * 0.5; m.rot(B.fore, 0, a * k); _q3.premultiply(_q2.set(Math.sin(-a * k / 2), 0, 0, Math.cos(a * k / 2))); _q3.normalize().toArray(m.q, B.hand * 4);
  }
  // ---------------------------------------------------------------- lấy đồ
  /** Lấy một món: o = { at, kind: 'khay' | 'dat' | 'ke', prop, from, mid, size, grab() }; hoặc dùng đồ: kind 'uong' | 'an' | 'thuoc'.
   *  Món đồ đi từ chỗ đang nằm (from) vào lòng bàn tay, rồi vào túi hông. */
  take(o) { this.drop(); const K = DEED[o.kind] || DEED.ke, mark = K.clip ? CLIP[K.clip].mark[0] / K.rate : K.mark; this.deed = { ...K, ...o, mark, t: 0, w: 0, u: 0, cut: 0, held: false, stow: K.sip === undefined ? mark + K.stow : 99 }; if (o.prop) { o.prop.visible = false; this.inner.add(o.prop); } }
  drop() { this.deed?.prop?.removeFromParent(); this.deed = null; this.eyeOn = null; }
  /** Còn đang cúi xuống, chưa nắm được đồ thì đứng yên. */
  get busy() { const d = this.deed; return !!d && d.sip === undefined && d.t < d.mark + (d.clip ? 0.10 : 0.04); }
  act(dt, speed) {
    const d = this.deed; this.S.deed = null; if (!d) return; d.t += dt; if (d.t >= d.mark && !d.held) { d.held = true; if (d.prop) d.prop.visible = true; d.grab?.(); } if (d.held && speed > 0.5) d.cut = Math.min(1, d.cut + dt / 0.28); if (d.clip) { const C = CLIP[d.clip]; d.w = bell(0, 0.24, d.end - 0.36, d.end, d.t) * (1 - smooth(0, 1, d.cut)); d.u = Math.min(1, d.t * d.rate / C.T); d.dip = d.kind === 'dat' ? 0.17 * bell(0.10, d.mark - 0.06, d.mark + 0.12, d.end - 0.10, d.t) * (1 - smooth(0, 1, d.cut)) : 0; this.S.deed = d; } this.eyeOn = d.sip !== undefined ? null : d.t < d.mark + 0.12 ? d.at : d.t < d.stow + 0.30 && d.prop ? _eye.setFromMatrixPosition(this.b.RightHand.matrixWorld) : null; if (d.sip !== undefined) { this.eyeOn = null; if (d.t > d.end) this.drop(); } else if (d.t > Math.max(d.end, d.stow + 1.0)) this.drop();
  }
  /** Lấy đồ trong túi hông, đưa lên miệng, rồi cất lại. */
  sipArm(m, d) {
    const X = m.X, t = d.t, R0 = I.RightUpLeg * 3, H = I.Hips * 3, a = bell(0, 0.26, d.end - 0.28, d.end, t), u = smooth(d.mark + 0.03, d.up, t) * (1 - smooth(d.down, d.end - 0.30, t)), x0 = X[R0] - 0.115, y0 = X[H + 1] + 0.02, z0 = X[H + 2] - 0.005; let x1, y1, z1; if (d.kind === 'thuoc') { const k = I.Spine2 * 3; x1 = X[k] - 0.05; y1 = X[k + 1] - 0.02; z1 = X[k + 2] + 0.33; } else { _g1.set(...this.lip).applyQuaternion(_q1.fromArray(m.W, I.Head * 4)); const k = I.Head * 3, q = d.rim ?? (d.mid || 0.1) + 0.012; x1 = X[k] + _g1.x - 0.062 - 0.023; y1 = X[k + 1] + _g1.y - 0.062 + 0.023 + q * 0.25; z1 = X[k + 2] + _g1.z - 0.006 + q * 0.97; }
    const b = Math.sin(Math.PI * u); m.reach(RIGHT, lerp(x0, x1, u) - 0.05 * b, lerp(y0, y1, u), lerp(z0, z1, u) + 0.10 * b, lerp(-0.6, -0.75, u), lerp(-0.25, -0.55, u), lerp(-0.75, 0.10, u), a); if (d.kind === 'thuoc') this.grip(m, RIGHT, lerp(0.12, 0.75, u), lerp(-0.95, 0.25, u), lerp(0.25, 0.60, u), lerp(0.9, 0.45, u), 0.05, lerp(0.15, -0.85, u), a); else this.grip(m, RIGHT, lerp(0.12, 0.70, u), lerp(-0.95, 0.70, u), lerp(0.25, 0, u), lerp(0.9, 0.68, u), lerp(0.05, -0.68, u), 0.17, a); return t > d.mark - 0.05 && t < d.end - 0.28 ? 'cam' : 'tha';
  }
  pick(m, d, loc) {
    if (d.sip !== undefined) return this.sipArm(m, d);
    const X = m.X, t = d.t, go = bell(d.mark - (d.clip ? 0.52 : 0.40), d.mark - 0.03, d.mark + 0.05, d.mark + (d.clip ? 0.50 : 0.34), t), A = RIGHT.arm * 3; if (go > 0.003) { const v = loc(d.at), n = 1 - smooth(d.mark - 0.24, d.mark - 0.02, t), low = d.kind !== 'ke', bx = v[0], by = v[1] + (low ? 0.055 + 0.10 * n : 0.03 + 0.02 * n), bz = v[2] - (low ? 0.03 + 0.05 * n : 0.05 + 0.10 * n); m.reach(RIGHT, bx, by, bz, -0.75, low ? -0.05 : -0.75, -0.55, go); if (low) this.grip(m, RIGHT, 0, d.kind === 'dat' ? -0.75 : -0.42, 0.8, 0.25, -0.8, -0.35, go); else this.grip(m, RIGHT, 0.05, -0.05, 1, 1, -0.10, 0, go); }
    // nhặt dưới đất: tay trái chống lên đùi cho vững
    if (d.kind === 'dat') { const a = bell(0.12, d.mark - 0.10, d.mark + 0.16, d.end - 0.14, t) * (1 - smooth(0, 1, d.cut)); if (a > 0.003) { const U = LEFT.up * 3, K = LEFT.leg * 3, ux = X[K] - X[U], uy = X[K + 1] - X[U + 1], uz = X[K + 2] - X[U + 2], l = Math.hypot(ux, uy, uz) || 1, fy = uy / l, fz = uz / l, ny = fz, nz = -fy; m.reach(LEFT, X[U] + ux * 0.62 + 0.02, X[U + 1] + uy * 0.62 + ny * 0.105, X[U + 2] + uz * 0.62 + nz * 0.105, 0.85, 0.10, -0.45, a); this.grip(m, LEFT, -0.12, fy, fz, 0, -ny, -nz, a); } }
    // nhìn món đồ trước bụng rồi cho vào túi bên hông phải
    const s = t - d.stow; if (s > 0) { const a = bell(0, 0.26, 0.80, 1.0, s), w = smooth(0.26, 0.60, s), dip = smooth(0.56, 0.72, s), H = I.Hips * 3, R0 = I.RightUpLeg * 3; const x0 = X[A] + 0.05, y0 = X[A + 1] - 0.30, z0 = X[A + 2] + 0.27, x1 = X[R0] - 0.115, y1 = X[H + 1] + 0.10 - 0.09 * dip, z1 = X[H + 2] - 0.005; m.reach(RIGHT, lerp(x0, x1, w) - 0.07 * Math.sin(Math.PI * w), lerp(y0, y1, w) + 0.06 * Math.sin(Math.PI * w), lerp(z0, z1, w) + 0.04 * Math.sin(Math.PI * w), -0.6, -0.25, -0.75, a); this.grip(m, RIGHT, lerp(0.25, 0.12, w), lerp(0.15, -0.95, w), lerp(0.95, 0.25, w), lerp(0.95, 0.9, w), lerp(-0.2, 0.05, w), lerp(0.1, 0.15, w), a); } return d.held && s < 0.74 ? 'cam' : t < d.mark && t > d.mark - 0.36 ? 'xoe' : 'tha';
  }
  /** Đặt món đồ vào lòng bàn tay phải: từ chỗ nó nằm chuyển dần vào tay, không hiện ra đột ngột. */
  carry() {
    const d = this.deed, o = d.prop, sip = d.sip !== undefined, s = d.t - d.stow, H = this.b.RightHand, bag = sip ? Math.max(1 - smooth(0, 0.24, d.t - d.mark), smooth(d.end - 0.52, d.end - 0.32, d.t)) : smooth(0.60, 0.74, s); if (!d.held || (sip ? d.t > d.end - 0.30 : s > 0.74)) { o.visible = false; return; } H.updateWorldMatrix(true, false); _m1.copy(this.inner.matrixWorld).invert(); const e = d.from ? smooth(0, 0.20, d.t - d.mark) : 1; if (e < 1) { _m2.multiplyMatrices(_m1, d.from).decompose(_g1, _q1, _g2); } _m1.multiply(H.matrixWorld).multiply(_m2.makeRotationX(Math.PI / 2).setPosition(-0.088, -0.034, -(d.mid ?? 0.10) + 0.012)).decompose(o.position, o.quaternion, o.scale); if (e < 1) { o.position.lerp(_g1, 1 - e); o.quaternion.slerp(_q1, 1 - e); } o.scale.setScalar((d.size ?? 1) * (1 - 0.35 * bag) / this.S.h);
  }
  // ---------------------------------------------------------------- ngón tay
  fingers(dt) {
    for (let s = 0; s < 2; s++) { const P = this.paw[s], n = this.pose?.[s] || 'tha', T = PAWS[n] || PAWS.tha, k = dt >= 1 ? 1 : damp(13, dt); if (P.k === n && P.done) continue; if (P.k !== n) { P.k = n; P.done = false; P.t = 0; } P.t += dt; const S = s ? 'Right' : 'Left', g = s ? 1 : -1; for (let f = 0; f < 5; f++) for (let j = 0; j < 3; j++) { let v = T[f][j]; if (n === 'chay') v = lerp(PAWS.tha[f][j], PAWS.nam[f][j], 0.52); const a = (P.a[f][j] = lerp(P.a[f][j], v, k)), b = this.b[S + 'Hand' + FING[f] + (j + 1)], q = Math.sin(a / 2); if (f < 4) b.quaternion.set(0, 0, g * q, Math.cos(a / 2)); else b.quaternion.set(THUMB[0] * q, -g * THUMB[1] * q, -g * THUMB[2] * q, Math.cos(a / 2)); } if (P.t > 0.8) P.done = true; }
  }
  dispose() { this.drop(); Person.all.delete(this); MOVERS.free(this.id); this.root.removeFromParent(); this.mat.dispose(); this.dep.dispose(); this.skel.dispose(); }
}
const _l = [0, 0, 0], _g1 = new THREE.Vector3(), _g2 = new THREE.Vector3(), _g3 = new THREE.Vector3(), _eye = new THREE.Vector3(), _q1 = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _q3 = new THREE.Quaternion(), _m1 = new THREE.Matrix4(), _m2 = new THREE.Matrix4();
/** Mọi người đang có mặt, để bước vẽ bóng nét chọn ai đứng gần. */
Person.all = new Set();
