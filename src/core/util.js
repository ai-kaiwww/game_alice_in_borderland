// Tiện ích toán học + RNG có hạt giống để thành phố luôn sinh ra giống nhau.
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
/** Hệ số nội suy độc lập với FPS. */
export const damp = (rate, dt) => 1 - Math.exp(-rate * dt);
export const TAU = Math.PI * 2;
export const wrapAngle = (a) => { a = (a + Math.PI) % TAU; return (a < 0 ? a + TAU : a) - Math.PI; };
export const lerpAngle = (a, b, t) => a + wrapAngle(b - a) * t;
/** Xoay người về hướng `to` bằng lò xo tắt dần: tốc độ xoay không gãy. s = { a, v }; to = null thì để đà tắt dần. */
export const turnTo = (s, from, to, r, dt) => { if (s.a !== from) { s.a = from; s.v = 0; } if (to === null) { s.v *= Math.exp(-14 * dt); return (s.a += s.v * dt); } const d = from + wrapAngle(to - from), n = Math.max(1, Math.ceil(dt * 90)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (r * r * (d - s.a) - 2 * r * s.v) * h; s.a += s.v * h; } return s.a; };
/** Đổi vận tốc với gia tốc có hạn, tới gần đích thì dịu lại. */
export const push2 = (v, tx, tz, A, dt) => { const x = tx - v.x, z = tz - v.z, d = Math.hypot(x, z); if (d < 1e-5) return; const m = Math.min(A * dt, d * damp(15, dt)) / d; v.x += x * m; v.z += z * m; };

export function mulberry(seed) {
  let s = seed >>> 0;
  const r = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  r.range = (a, b) => a + (b - a) * r();
  r.int = (a, b) => Math.floor(r.range(a, b + 1));
  r.pick = (arr) => arr[Math.floor(r() * arr.length)];
  r.chance = (p) => r() < p;
  return r;
}
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const rand = (a, b) => a + Math.random() * (b - a);
export const money = (n) => '₵' + Math.floor(n).toLocaleString('vi-VN');
