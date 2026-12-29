// Bộ tạc hình bằng hàm khoảng cách (SDF). Mỗi khối: f(x,y,z) → khoảng cách, bb = hộp bao.
const { hypot, abs, max, min, sqrt, sin, cos, PI } = Math;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export class S {
  constructor(f, bb) { this.f = f; this.bb = bb; }
  at(x, y = 0, z = 0) { const f = this.f, b = this.bb; return new S((a, c, d) => f(a - x, c - y, d - z), [b[0] + x, b[1] + y, b[2] + z, b[3] + x, b[4] + y, b[5] + z]); }
  rot(ax, ang) {
    const f = this.f, c = cos(ang), s = sin(ang), b = this.bb;
    const inv = ax === 'x' ? (x, y, z) => [x, c * y + s * z, -s * y + c * z] : ax === 'y' ? (x, y, z) => [c * x - s * z, y, s * x + c * z] : (x, y, z) => [c * x + s * y, -s * x + c * y, z];
    const fwd = ax === 'x' ? (x, y, z) => [x, c * y - s * z, s * y + c * z] : ax === 'y' ? (x, y, z) => [c * x + s * z, y, -s * x + c * z] : (x, y, z) => [c * x - s * y, s * x + c * y, z];
    const o = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const x of [b[0], b[3]]) for (const y of [b[1], b[4]]) for (const z of [b[2], b[5]]) { const p = fwd(x, y, z); for (let i = 0; i < 3; i++) { o[i] = min(o[i], p[i]); o[i + 3] = max(o[i + 3], p[i]); } }
    if (ax === 'x') return new S((x, y, z) => f(x, c * y + s * z, -s * y + c * z), o);
    if (ax === 'y') return new S((x, y, z) => f(c * x - s * z, y, s * x + c * z), o);
    return new S((x, y, z) => f(c * x + s * y, -s * x + c * y, z), o);
  }
  rx(a) { return this.rot('x', a); } ry(a) { return this.rot('y', a); } rz(a) { return this.rot('z', a); }
  scale(k) { const f = this.f; return new S((x, y, z) => f(x / k, y / k, z / k) * k, this.bb.map((v) => v * k)); }
  /** Co giãn không đều (khoảng cách gần đúng, đủ dùng khi tỉ lệ không quá lệch). */
  squash(a, b, c) { const f = this.f, m = min(a, b, c), q = this.bb; return new S((x, y, z) => f(x / a, y / b, z / c) * m, [q[0] * a, q[1] * b, q[2] * c, q[3] * a, q[4] * b, q[5] * c]); }
  /** Đối xứng qua mặt x = 0. */
  mx() { const f = this.f, b = this.bb, m = max(abs(b[0]), abs(b[3])); return new S((x, y, z) => min(f(x, y, z), f(-x, y, z)), [-m, b[1], b[2], m, b[4], b[5]]); }
  mz() { const f = this.f, b = this.bb, m = max(abs(b[2]), abs(b[5])); return new S((x, y, z) => min(f(x, y, z), f(x, y, -z)), [b[0], b[1], -m, b[3], b[4], m]); }
  grow(r) { const f = this.f, b = this.bb; return new S((x, y, z) => f(x, y, z) - r, [b[0] - r, b[1] - r, b[2] - r, b[3] + r, b[4] + r, b[5] + r]); }
  shell(t) { const f = this.f, b = this.bb; return new S((x, y, z) => abs(f(x, y, z)) - t, [b[0] - t, b[1] - t, b[2] - t, b[3] + t, b[4] + t, b[5] + t]); }
  add(...o) { return o.reduce((a, b) => { const f = a.f, g = b.f; return new S((x, y, z) => min(f(x, y, z), g(x, y, z)), uni(a.bb, b.bb)); }, this); }
  /** Gộp mềm: chỗ nối bo tròn bán kính k. */
  sadd(k, ...o) { return o.reduce((a, b) => { const f = a.f, g = b.f; return new S((x, y, z) => { const p = f(x, y, z), q = g(x, y, z), h = max(k - abs(p - q), 0) / k; return min(p, q) - h * h * k * 0.25; }, uni(a.bb, b.bb)); }, this); }
  sub(...o) { return o.reduce((a, b) => { const f = a.f, g = b.f; return new S((x, y, z) => max(f(x, y, z), -g(x, y, z)), a.bb); }, this); }
  ssub(k, ...o) { return o.reduce((a, b) => { const f = a.f, g = b.f; return new S((x, y, z) => { const p = f(x, y, z), q = -g(x, y, z), h = max(k - abs(p - q), 0) / k; return max(p, q) + h * h * k * 0.25; }, a.bb); }, this); }
  and(...o) { return o.reduce((a, b) => { const f = a.f, g = b.f; return new S((x, y, z) => max(f(x, y, z), g(x, y, z)), int(a.bb, b.bb)); }, this); }
  sand(k, ...o) { return o.reduce((a, b) => { const f = a.f, g = b.f; return new S((x, y, z) => { const p = f(x, y, z), q = g(x, y, z), h = max(k - abs(p - q), 0) / k; return max(p, q) + h * h * k * 0.25; }, int(a.bb, b.bb)); }, this); }
  warp(fn, pad = 0) { const f = this.f, b = this.bb; return new S((x, y, z) => { const p = fn(x, y, z); return f(p[0], p[1], p[2]); }, [b[0] - pad, b[1] - pad, b[2] - pad, b[3] + pad, b[4] + pad, b[5] + pad]); }
  disp(fn) { const f = this.f; return new S((x, y, z) => f(x, y, z) + fn(x, y, z), this.bb); }
}
const uni = (a, b) => [min(a[0], b[0]), min(a[1], b[1]), min(a[2], b[2]), max(a[3], b[3]), max(a[4], b[4]), max(a[5], b[5])];
const int = (a, b) => [max(a[0], b[0]), max(a[1], b[1]), max(a[2], b[2]), min(a[3], b[3]), min(a[4], b[4]), min(a[5], b[5])];
/** Hộp bo cạnh, kích thước ngoài w×h×d, tâm ở gốc. */
export const box = (w, h, d, r = 0.01) => { const a = w / 2 - r, b = h / 2 - r, c = d / 2 - r; return new S((x, y, z) => { const p = abs(x) - a, q = abs(y) - b, s = abs(z) - c; const P = max(p, 0), Q = max(q, 0), R = max(s, 0); return sqrt(P * P + Q * Q + R * R) + min(max(p, q, s), 0) - r; }, [-w / 2, -h / 2, -d / 2, w / 2, h / 2, d / 2]); };
export const sph = (r) => new S((x, y, z) => sqrt(x * x + y * y + z * z) - r, [-r, -r, -r, r, r, r]);
export const ell = (a, b, c) => new S((x, y, z) => { const k0 = sqrt((x / a) ** 2 + (y / b) ** 2 + (z / c) ** 2), k1 = sqrt((x / a / a) ** 2 + (y / b / b) ** 2 + (z / c / c) ** 2); return k1 < 1e-9 ? -min(a, b, c) : k0 * (k0 - 1) / k1; }, [-a, -b, -c, a, b, c]);
/** Trụ dọc trục y, bo cạnh rr. */
export const cyl = (r, h, rr = 0.005) => new S((x, y, z) => { const p = sqrt(x * x + z * z) - r + rr, q = abs(y) - h / 2 + rr; const P = max(p, 0), Q = max(q, 0); return sqrt(P * P + Q * Q) + min(max(p, q), 0) - rr; }, [-r, -h / 2, -r, r, h / 2, r]);
/** Ống nối hai điểm, hai đầu bán kính khác nhau. */
export const cap = (a, b, r1, r2 = r1) => { const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], L = dx * dx + dy * dy + dz * dz || 1e-9, R = max(r1, r2); return new S((x, y, z) => { const px = x - a[0], py = y - a[1], pz = z - a[2], t = clamp((px * dx + py * dy + pz * dz) / L, 0, 1); const ex = px - dx * t, ey = py - dy * t, ez = pz - dz * t; return sqrt(ex * ex + ey * ey + ez * ez) - (r1 + (r2 - r1) * t); }, [min(a[0], b[0]) - R, min(a[1], b[1]) - R, min(a[2], b[2]) - R, max(a[0], b[0]) + R, max(a[1], b[1]) + R, max(a[2], b[2]) + R]); };
export const pipe = (pts, r) => pts.slice(1).map((p, i) => cap(pts[i], p, r)).reduce((a, b) => a.add(b));
/** Vòng xuyến nằm trong mặt xz. */
export const tor = (R, r) => new S((x, y, z) => { const q = sqrt(x * x + z * z) - R; return sqrt(q * q + y * y) - r; }, [-R - r, -r, -R - r, R + r, r, R + r]);
const poly2 = (P) => { const n = P.length; return (x, y) => { let d = 1e18, s = 1; for (let i = 0, j = n - 1; i < n; j = i++) { const ax = P[i][0], ay = P[i][1], ex = P[j][0] - ax, ey = P[j][1] - ay, wx = x - ax, wy = y - ay, t = clamp((wx * ex + wy * ey) / (ex * ex + ey * ey || 1e-9), 0, 1), bx = wx - ex * t, by = wy - ey * t; d = min(d, bx * bx + by * by); const c1 = y >= ay, c2 = y < P[j][1], c3 = ex * wy > ey * wx; if ((c1 && c2 && c3) || (!c1 && !c2 && !c3)) s = -s; } return s * sqrt(d); }; };
/** Đùn đa giác: axis = trục đùn; điểm [u,v] là (z,y) với trục x, (x,z) với trục y, (x,y) với trục z. */
export function ext(P, w, axis = 'x', r = 0) {
  const g = poly2(P), h = w / 2; const u = P.map((p) => p[0]), v = P.map((p) => p[1]), u0 = min(...u) - r, u1 = max(...u) + r, v0 = min(...v) - r, v1 = max(...v) + r;
  const m = (d, t) => { const p = d - r, q = abs(t) - h; const A = max(p, 0), B = max(q, 0); return sqrt(A * A + B * B) + min(max(p, q), 0); };
  if (axis === 'x') return new S((x, y, z) => m(g(z, y), x), [-h, v0, u0, h, v1, u1]);
  if (axis === 'y') return new S((x, y, z) => m(g(x, z), y), [u0, -h, v0, u1, h, v1]);
  return new S((x, y, z) => m(g(x, y), z), [u0, v0, -h, u1, v1, h]);
}
/** Khối tròn xoay quanh trục y, hồ sơ là đa giác [r, y] khép kín. */
export function rev(P) { const g = poly2(P), R = max(...P.map((p) => p[0])), v = P.map((p) => p[1]); return new S((x, y, z) => g(sqrt(x * x + z * z), y), [-R, min(...v), -R, R, max(...v), R]); }
export const all = (...a) => a.flat().reduce((p, q) => p.add(q));
export const hash = (n) => { const s = sin(n * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
export const noise3 = (() => { const h = (i, j, k) => hash(i * 1.0 + j * 57.0 + k * 113.0), s = (t) => t * t * (3 - 2 * t); return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = s(x - i), b = s(y - j), c = s(z - k); const L = (p, q, t) => p + (q - p) * t; return L(L(L(h(i, j, k), h(i + 1, j, k), a), L(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), L(L(h(i, j, k + 1), h(i + 1, j, k + 1), a), L(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c) * 2 - 1; }; })();
export { PI };
