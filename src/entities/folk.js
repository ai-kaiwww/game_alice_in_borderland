import { $t, ten } from '../core/lang.js';
import * as THREE from 'three';
import { Person, CAST, stranger } from './person.js';
import { Mind, traitOf } from '../ai/mind.js';
import { VX, HZ, isRoad, isCanal, HALF, terrainY } from '../world/layout.js';
import { Stunt } from './stunt.js';
import { clamp, damp, mulberry, turnTo, push2 } from '../core/util.js';
export const HERO = {
  moc: { name: ten('Mộc'), at: [-262, 52], trait: { warm: 0.85, honest: 0.9, sharp: 0.35, brave: 0.8, greed: 0.15 }, job: $t('thợ làm vườn') }, sau: { name: ten('Dì Sáu'), at: [-150, -262], trait: { warm: 0.78, honest: 0.62, sharp: 0.85, brave: 0.4, greed: 0.3 }, job: $t('bán quán ăn ga') },
  tue: { name: ten('Tuệ'), at: [58, 34], trait: { warm: 0.45, honest: 0.75, sharp: 0.95, brave: 0.5, greed: 0.35 }, job: $t('sinh viên bản đồ học') }, khai: { name: ten('Khải'), at: [80, 300], trait: { warm: 0.3, honest: 0.22, sharp: 0.7, brave: 0.65, greed: 0.8 }, job: $t('môi giới nhà đất') },
  nguyet: { name: ten('Nguyệt'), at: [262, -338], trait: { warm: 0.42, honest: 0.8, sharp: 0.92, brave: 0.9, greed: 0.2 }, job: $t('người đã quay về') },
};
const NAMES = ['Lam', ten('Phúc'), 'Nhi', ten('Bách'), ten('Yên'), ten('Sơn'), ten('Quỳnh'), ten('Đăng'), 'Vy', ten('Thắng'), ten('Hạ'), ten('Kiên'), ten('Mây'), ten('Trí'), ten('Ngân'), ten('Dũng'), 'Thu', 'Long', 'Chi', ten('Hậu')];
/** Một người sống sót ngoài phố hoặc trong trò: thân thể + bộ não + đi đứng. */
export class Folk {
  constructor(g, id, name, look, trait, x, z) { this.g = g; this.id = id; this.name = name; this.mind = new Mind(id, name, trait); this.body = new Person(look, (name.length * 0.37 + x * 0.013) % 1 + 0.01); g.scene.add(this.body.root); this.pos = new THREE.Vector3(x, g.col.ground(x, z, 30, 0.2), z); this.vel = new THREE.Vector3(); this.yaw = 0; this.r = 0.32; this.goal = null; this.wait = 1; this.sp = 1.4; this.speed = 0; this.home = [x, z]; this.alive = true; this.stuck = 0; this.follow = false; this.kick = new THREE.Vector3(); this.spin = { a: 0, v: 0 }; this.floor = (a, b) => g.col.ground(a, b, this.pos.y + 0.5, 0.03); this.body.onStep = () => { if (this.near < 16) g.sound('step', this.pos, clamp(0.14 + this.speed * 0.08, 0, 0.6)); }; }
  go(x, z, sp = 1.4, r = 0.4) { this.goal = { x, z, sp, r }; }
  /** Làm một chuỗi động tác hành động (xem stunt.js). */
  stunt(steps, o) { this.goal = null; this.vel.set(0, 0, 0); this.kick.set(0, 0, 0); return (this.act = new Stunt(this, steps, { speed: Math.max(this.speed, 3), ...o })); }
  update(dt, act = true) {
    if (!this.alive) return; if (this.act) { const A = this.act; if (!A.done) { A.update(dt); if (A.done) { const q = A.o.out ?? A.sp; this.vel.set(Math.sin(this.yaw) * q, 0, Math.cos(this.yaw) * q); } return; } A.out(dt); if (A.over) this.act = null; } const p = this.pos, g = this.g, G = this.goal, col = g.col; let wx = 0, wz = 0, sp = 0; if (G && act) { const dx = G.x - p.x, dz = G.z - p.z, d = Math.hypot(dx, dz); if (d < G.r) this.goal = null; else { wx = dx / d; wz = dz / d; sp = Math.min(G.sp, 0.6 + d * 1.6); if (this.dodge > 0) { this.dodge -= dt; const s = this.side; [wx, wz] = [wx * 0.35 + wz * s, wz * 0.35 - wx * s]; } } }
    if (this.crowd) for (const o of this.crowd) if (o !== this && o.alive !== false) { const dx = p.x - o.pos.x, dz = p.z - o.pos.z, d = dx * dx + dz * dz; if (d < 0.55 && d > 1e-5) { const q = Math.sqrt(d), k = (0.74 - q) * 0.5; p.x += dx / q * k; p.z += dz / q * k; } }
    const v = this.vel; push2(v, wx * sp, wz * sp, sp < this.speed - 0.3 ? 9 : 6.5, dt); const ox = p.x, oz = p.z; p.x += (v.x + this.kick.x) * dt; p.z += (v.z + this.kick.z) * dt; this.kick.multiplyScalar(1 - damp(5, dt)); const hit = col.push(p, this.r, p.y + 0.5, p.y + 1.7), y = col.ground(p.x, p.z, p.y + 0.55, 0.18, true); if (col.onWater) { p.x = ox; p.z = oz; this.goal = null; } else p.y += (y - p.y) * damp(p.y > y ? 9 : 20, dt); if (hit && G && !(this.dodge > 0)) { this.stuck += dt; if (this.stuck > 0.25) { this.stuck = 0; this.dodge = 0.9; this.side = Math.random() < 0.5 ? 1 : -1; this.tries = (this.tries || 0) + 1; if (this.tries > 5) { this.goal = null; this.tries = 0; } } }
    this.speed = Math.hypot(p.x - ox, p.z - oz) / Math.max(dt, 1e-3); const hit2 = this.kick.lengthSq() > 1.2; this.yaw = turnTo(this.spin, this.yaw, hit2 ? Math.atan2(-this.kick.x, -this.kick.z) : this.speed > 0.35 ? Math.atan2(p.x - ox, p.z - oz) : this.face ? Math.atan2(this.face.x - p.x, this.face.z - p.z) : null, hit2 ? 14 : this.speed > 0.35 ? 9 : 6, dt); const b = this.body; b.root.position.copy(p); b.root.rotation.y = this.yaw; const d = g.camera.position.distanceTo(p); if (d > 150) return; this.acc = (this.acc || 0) + dt; if (d > 40 && (this.skip = !this.skip)) return; b.update(this.acc, Math.min(this.speed, hit2 ? 2.6 : 7), { back: hit2, floor: this.floor, want: G && act ? Math.atan2(G.x - p.x, G.z - p.z) : undefined }); this.acc = 0;
  }
  dispose() { this.body.dispose(); }
}
/** Dân cư còn lại của Kasumi: đi lại, gặp nhau, kể chuyện nhau nghe. */
export class Town {
  constructor(g) { this.g = g; this.list = []; const r = mulberry(4041); for (const id in HERO) { const H = HERO[id]; const f = new Folk(g, id, H.name, CAST[id], H.trait, ...H.at); f.hero = true; f.job = H.job; this.list.push(f); } for (let k = 0; k < 14; k++) { let x, z, n = 0; do { x = r.range(-360, 440); z = r.range(-330, 340); } while (n++ < 60 && (isCanal(x, z) || isRoad(x, z) || !g.city.free(x, z, 0.8) || terrainY(x, z) < 0)); this.list.push(new Folk(g, 'n' + k, NAMES[k], stranger(r), traitOf(r), x, z)); } }
  get(id) { return this.list.find((f) => f.id === id); }
  /** Việc làm giữa phố: ai trong tầm nhìn đều thấy và nhớ. */
  witness(ev, x, z, R = 24) { for (const f of this.list) if (f.alive && Math.hypot(f.pos.x - x, f.pos.z - z) < R) f.mind.see(ev); }
  update(dt) {
    const g = this.g, P = g.player.pos; this.t = (this.t || 0) + dt; for (const f of this.list) { if (!f.alive || f.inTrial) continue; const d = Math.hypot(f.pos.x - P.x, f.pos.z - P.z); f.body.lookAt = d < 7 ? _h.set(P.x, P.y + 1.55, P.z) : null; f.near = d;
      if (f.talking) { f.face = P; f.goal = null; f.update(dt, false); continue; } f.face = null; if (f.follow) { if (d > 60) { const s = Math.sin(g.player.cy), c = Math.cos(g.player.cy); f.pos.set(P.x - s * 9, g.col.ground(P.x - s * 9, P.z - c * 9, P.y + 2, 0.2), P.z - c * 9); } if (d > 3.2) f.go(P.x - Math.sin(g.player.yaw + 0.6) * 1.7, P.z - Math.cos(g.player.yaw + 0.6) * 1.7, d > 7 ? 6.6 : 3.7, 0.5); else f.goal = null; f.update(dt); continue; }
      if (f.away && d > 45) { f.pos.set(f.away[0], g.col.ground(f.away[0], f.away[1], 30, 0.2), f.away[1]); f.away = null; f.goal = null; continue; } if (f.away && !f.goal) f.go(f.pos.x + Math.sign(f.away[0] - f.pos.x) * 30, f.pos.z + Math.sign(f.away[1] - f.pos.z) * 30, 1.6, 2);
      if (d > 190) continue; if (!f.goal) { f.wait -= dt; if (f.wait < 0) { f.wait = 3 + Math.random() * 14; for (let k = 0; k < 8; k++) { const a = Math.random() * 6.28, q = 4 + Math.random() * 16, x = clamp(f.home[0] + Math.sin(a) * q, -HALF + 8, HALF - 8), z = f.home[1] + Math.cos(a) * q; if (!isCanal(x, z) && g.city.free(x, z, 0.6)) { f.go(x, z, 1.25); break; } } } } f.update(dt); }
    if (this.t > 5) { this.t = 0; const L = this.list; for (const a of L) for (const b of L) if (a !== b && a.alive && b.alive && Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) < 7) a.mind.gossip(b.mind); }
  }
  /** Chỉ vẽ người trong khung hình; ai đứng sát máy quay thì ẩn để không che màn hình. */
  cull(cam, extra = []) { _m.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); _fr.setFromProjectionMatrix(_m); for (const L of [this.list, extra]) for (const f of L) { const d = _h.copy(f.pos).setY(f.pos.y + 1).distanceTo(cam.position); _sp.center.copy(_h); const on = f.alive && d < 150 && d > (f.talking ? 0.5 : this.hide ?? 1.05) && (d < 14 || _fr.intersectsSphere(_sp)); f.body.root.visible = on; if (on) f.body.setLod(d); } }
  save() { return this.list.map((f) => ({ id: f.id, a: f.alive, f: f.follow, x: +f.pos.x.toFixed(1), z: +f.pos.z.toFixed(1), m: f.mind.save() })); }
  load(L) { for (const d of L || []) { const f = this.get(d.id); if (!f) continue; f.alive = d.a; f.body.root.visible = d.a; f.follow = d.f; f.pos.set(d.x, this.g.col.ground(d.x, d.z, 30, 0.2), d.z); f.mind.load(d.m); } }
}
const _h = new THREE.Vector3(), _m = new THREE.Matrix4(), _fr = new THREE.Frustum(), _sp = new THREE.Sphere(new THREE.Vector3(), 1.4); export { VX, HZ };
