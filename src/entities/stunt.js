// Pha hành động: trượt, nhảy qua vật cản, lộn nhào, leo thang, bật xa, giằng co. Mỗi pha là một chuỗi bước nối liền nhau;
// dáng lấy từ đoạn ghi người thật, còn người thì đi đúng theo quãng đường của đoạn ghi nên chân không trượt.
import { clamp, lerp, smooth, turnTo } from '../core/util.js';
import { CLIP } from './motion.js';
const tab = (T, u) => { const x = clamp(u) * (T.length - 1), i = Math.min(T.length - 2, Math.floor(x)); return T[i] + (T[i + 1] - T[i]) * (x - i); };
const EASE = { lin: (k) => k, in: (k) => k * k, out: (k) => 1 - (1 - k) * (1 - k), io: (k) => k * k * (3 - 2 * k), roi: (k) => k * k, buoc: (k) => { const x = clamp(k * 3.4); return x * x * (3 - 2 * x); }, bat: (k) => 1 - (1 - k) ** 2 };
/**
 * f: người (pos, yaw, spin, body). steps: [{ c: đoạn, u: [từ, tới], d: giây, to: [x, z], y: độ cao cuối, ey: kiểu lên xuống, e: kiểu đi, arc: nhấc thêm ở giữa, bl: giây trộn vào,
 *   climb: { edge, e } leo mép, hands: [trái, phải], on(k): gọi mỗi khung, at: { 0.5: fn } gọi một lần }].
 */
export class Stunt {
  constructor(f, steps, o = {}) { this.f = f; this.steps = steps; this.o = o; this.i = -1; this.t = 0; this.old = null; this.w = 0; this.sp = o.speed ?? f.speed ?? 0; this.done = false; this.next(); }
  next() { const f = this.f, q = this.steps[this.i]; if (q) this.old = q.c ? { clip: q.c, u: q.u?.[1] ?? 1, d: q.d } : null; if (q && !q.c && !q.climb) this.w = 0; else if (q?.climb) { this.w = 0; this.old = null; } const s = (this.s = this.steps[++this.i]); if (!s) { this.done = true; return; } this.t = 0; this.hit = {}; const p = f.pos; this.p0 = [p.x, p.y, p.z]; this.to = s.to ? [s.to[0], s.to[1]] : [p.x, p.z]; this.y1 = s.y ?? p.y; if (s.yaw !== undefined) this.yaw = s.yaw; else if (s.to && !s.back) this.yaw = Math.atan2(s.to[0] - p.x, s.to[1] - p.z); s.in?.(); }
  /** Tiến độ cả bước hiện tại, 0 → 1. */
  get k() { return this.s ? clamp(this.t / this.s.d) : 1; }
  update(dt) {
    const f = this.f, b = f.body, p = f.pos; if (this.done) return this.out(dt); let s = this.s; this.t += dt; if (this.t >= s.d) { const r = this.t - s.d; this.place(1); s.end?.(); this.next(); if (this.done) { this.o.end?.(); return this.out(dt); } this.t = r; s = this.s; } const k = this.k; this.place(k);
    for (const a in s.at) if (k >= +a && !this.hit[a]) { this.hit[a] = 1; s.at[a](); } s.on?.(k, dt); f.yaw = turnTo(f.spin, f.yaw, this.yaw ?? f.yaw, s.turn ?? 16, dt); const o = {}; this.w = Math.min(1, this.w + dt / (this.i ? 0.01 : s.bl ?? 0.12));
    if (s.climb) { const E = s.climb; b.stunt = this.old && this.t < 0.14 ? { L: [{ clip: this.old.clip, u: this.old.u, w: 1 }], w: 1 - this.t / 0.14 } : null; o.climb = { k, edge: E.edge, rise: E.edge - this.p0[1], far: E.e - Math.hypot(p.x - this.p0[0], p.z - this.p0[2]) }; }
    else if (!s.c) { const q = this.old?.clip && this.t < 0.16 ? 1 - this.t / 0.16 : 0; b.stunt = q > 0 ? { L: [{ clip: this.old.clip, u: this.old.u, w: 1 }], w: q } : null; this.w = 0; }
    else { const u = s.u ? lerp(s.u[0], s.u[1], k) : k, x = this.i && this.old ? smooth(0, s.bl ?? 0.13, this.t) : 1, L = [{ clip: s.c, u, w: x }]; if (x < 1) L.push({ clip: this.old.clip, u: Math.min(1, this.old.u + this.t * 0.4), w: 1 - x }); b.stunt = { L, w: smooth(0, 1, this.w), lift: s.lift ? s.lift * Math.sin(Math.PI * k) : 0, hands: s.hands }; }
    this.draw(dt, o);
  }
  place(k) { const s = this.s, C = CLIP[s.c], p = this.f.pos; let q; if (s.e || !C?.p || Math.abs(C.L) < 0.25) q = (EASE[s.e] || EASE.lin)(k); else { const a = tab(C.p, s.u?.[0] ?? 0), b = tab(C.p, s.u?.[1] ?? 1); q = (tab(C.p, s.u ? lerp(s.u[0], s.u[1], k) : k) - a) / (b - a || 1); } p.x = lerp(this.p0[0], this.to[0], q); p.z = lerp(this.p0[2], this.to[1], q); let y = (EASE[s.ey] || EASE.io)(s.climb ? 0 : k); if (s.climb) { const up = clamp((k - 0.06) / 0.60), fw = clamp((k - 0.44) / 0.50), r = fw * fw * (3 - 2 * fw); y = up * up * (3 - 2 * up); p.x = lerp(this.p0[0], this.to[0], r); p.z = lerp(this.p0[2], this.to[1], r); } else if (C?.y && s.c === 'leo') y = k; p.y = lerp(this.p0[1], this.y1, y) + (s.arc ? s.arc * 4 * k * (1 - k) : 0); }
  /** Xong pha: dáng chạy, đứng trộn trở lại. */
  out(dt) { const b = this.f.body; this.w = Math.max(0, this.w - dt / (this.o.fade ?? 0.20)); const c = this.old; b.stunt = this.w > 0 && c ? { L: [{ clip: c.clip, u: Math.min(1, c.u), w: 1 }], w: smooth(0, 1, this.w) } : null; if (this.w <= 0) this.over = true; }
  draw(dt, o) { const f = this.f, b = f.body; b.root.position.copy(f.pos); b.root.rotation.y = f.yaw; f.speed = this.sp; b.update(dt, this.sp, { floor: f.floor, want: f.yaw, ...o }); }
}
/** Trượt thấp: ngả người, hai chân lao tới trước, chống tay trái, rồi bật dậy chạy tiếp. */
export const truot = (to, d = 0.95, fx = {}) => { const H = [{ loc: [0.44, 0.07, -0.34], out: 1, down: 0.1, back: -0.5, paw: 'xoe', k: 1 }, { loc: [-0.30, 0.62, 0.34], out: 0.8, down: -0.6, k: 0.8, paw: 'tha' }], a = 0.24 / d, L = (k) => [to.from[0] + (to.x - to.from[0]) * k, to.from[1] + (to.z - to.from[1]) * k]; return [{ c: 'nga', u: [0.20, 0.50], d: 0.24, to: L(a), e: 'lin', bl: 0.12, ...fx.a }, { c: 'nga', u: [0.50, 0.545], d: d - 0.52, to: L(1 - 0.28 / d), e: 'lin', hands: H, ...fx.b }, { c: 'nga', u: [0.53, 0.16], d: 0.28, to: L(1), e: 'lin', bl: 0.08, ...fx.c }]; };
export { CLIP };
