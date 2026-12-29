// Lưới hoá SDF: dò khối thưa → surface nets → kéo đỉnh về đúng bề mặt → rút gọn → nướng bóng tiếp xúc.
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer';
await MeshoptSimplifier.ready; await MeshoptEncoder.ready;
const B = 8;
export function polygonize(s, h) {
  const f = s.f, p = h * 2.5, o = [s.bb[0] - p, s.bb[1] - p, s.bb[2] - p], n = [0, 1, 2].map((i) => Math.ceil((s.bb[i + 3] + p - o[i]) / h / B) * B + 1), [nx, ny, nz] = n, sy = nx, sz = nx * ny;
  const D = new Float32Array(nx * ny * nz).fill(1e3), R = h * B * 0.9;
  for (let k = 0; k < nz - 1; k += B) for (let j = 0; j < ny - 1; j += B) for (let i = 0; i < nx - 1; i += B) {
    const c = f(o[0] + (i + B / 2) * h, o[1] + (j + B / 2) * h, o[2] + (k + B / 2) * h); if (Math.abs(c) > R * 1.35) { if (c < 0) for (let z = k; z <= k + B; z++) for (let y = j; y <= j + B; y++) for (let x = i; x <= i + B; x++) { const q = x + y * sy + z * sz; if (D[q] === 1e3) D[q] = c; } continue; }
    for (let z = k; z <= k + B; z++) for (let y = j; y <= j + B; y++) for (let x = i; x <= i + B; x++) D[x + y * sy + z * sz] = f(o[0] + x * h, o[1] + y * h, o[2] + z * h);
  }
  const id = new Int32Array(D.length).fill(-1), P = [], I = [], C = [0, 1, sy, sy + 1, sz, sz + 1, sz + sy, sz + sy + 1], E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let z = 0; z < nz - 1; z++) for (let y = 0; y < ny - 1; y++) for (let x = 0; x < nx - 1; x++) {
    const q = x + y * sy + z * sz; let m = 0; for (let e = 0; e < 8; e++) if (D[q + C[e]] < 0) m |= 1 << e; if (m === 0 || m === 255) continue;
    let a = 0, b = 0, c = 0, w = 0; for (const [i, j] of E) { const u = D[q + C[i]], v = D[q + C[j]]; if (u < 0 === v < 0) continue; const t = u / (u - v); a += (i & 1) + ((j & 1) - (i & 1)) * t; b += ((i >> 1) & 1) + (((j >> 1) & 1) - ((i >> 1) & 1)) * t; c += (i >> 2) + ((j >> 2) - (i >> 2)) * t; w++; }
    id[q] = P.length / 3; P.push(o[0] + (x + a / w) * h, o[1] + (y + b / w) * h, o[2] + (z + c / w) * h);
  }
  const quad = (a, b, c, d, fl) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; fl ? I.push(a, c, b, a, d, c) : I.push(a, b, c, a, c, d); };
  for (let z = 1; z < nz - 1; z++) for (let y = 1; y < ny - 1; y++) for (let x = 1; x < nx - 1; x++) { const q = x + y * sy + z * sz, v = D[q] < 0; if (v !== D[q + 1] < 0) quad(id[q], id[q - sy], id[q - sy - sz], id[q - sz], !v); if (v !== D[q + sy] < 0) quad(id[q], id[q - sz], id[q - sz - 1], id[q - 1], !v); if (v !== D[q + sz] < 0) quad(id[q], id[q - 1], id[q - 1 - sy], id[q - sy], !v); }
  // kéo đỉnh về bề mặt thật để cạnh sắc nét hơn lưới
  const g = (x, y, z, e, r) => { r[0] = f(x + e, y, z) - f(x - e, y, z); r[1] = f(x, y + e, z) - f(x, y - e, z); r[2] = f(x, y, z + e) - f(x, y, z - e); const l = Math.hypot(...r) || 1; r[0] /= l; r[1] /= l; r[2] /= l; return r; }, r = [0, 0, 0];
  for (let k = 0; k < 3; k++) for (let i = 0; i < P.length; i += 3) { const d = f(P[i], P[i + 1], P[i + 2]); g(P[i], P[i + 1], P[i + 2], h * 0.3, r); const m = Math.max(-h * 0.5, Math.min(h * 0.5, d)); P[i] -= r[0] * m; P[i + 1] -= r[1] * m; P[i + 2] -= r[2] * m; }
  const N = new Float32Array(P.length); for (let i = 0; i < P.length; i += 3) { g(P[i], P[i + 1], P[i + 2], h * 0.45, r); N[i] = r[0]; N[i + 1] = r[1]; N[i + 2] = r[2]; }
  return { P: new Float32Array(P), N, I: new Uint32Array(I) };
}
/** Rút gọn còn khoảng `tris` tam giác, giữ pháp tuyến; trả lưới đã nén chỉ số. */
export function simplify(m, tris, err = 0.02) {
  let I = m.I; if (I.length / 3 > tris) [I] = MeshoptSimplifier.simplifyWithAttributes(I, m.P, 3, m.N, 3, [0.35, 0.35, 0.35], null, tris * 3, err, []);
  const map = new Int32Array(m.P.length / 3).fill(-1), P = [], N = [], out = new Uint32Array(I.length); I.forEach((v, i) => { if (map[v] < 0) { map[v] = P.length / 3; P.push(m.P[v * 3], m.P[v * 3 + 1], m.P[v * 3 + 2]); N.push(m.N[v * 3], m.N[v * 3 + 1], m.N[v * 3 + 2]); } out[i] = map[v]; });
  return { P: new Float32Array(P), N: new Float32Array(N), I: out };
}
/** Bóng tiếp xúc nướng sẵn: dò khoảng cách dọc pháp tuyến trên hình ghép đầy đủ. */
export function bakeAO(m, f, ground = true, k = 1) {
  const n = m.P.length / 3, A = new Float32Array(n), S = [0.02, 0.05, 0.1, 0.18, 0.3].map((v) => v * k);
  for (let i = 0; i < n; i++) { const x = m.P[i * 3], y = m.P[i * 3 + 1], z = m.P[i * 3 + 2], a = m.N[i * 3], b = m.N[i * 3 + 1], c = m.N[i * 3 + 2]; let o = 0, w = 1; for (const t of S) { let d = f(x + a * t, y + b * t, z + c * t); if (ground) d = Math.min(d, y + b * t + 0.01); o += w * Math.max(0, t - d) / t; w *= 0.8; } A[i] = Math.max(0.12, 1 - o / 3.36 * 1.05); }
  return A;
}
export const enc = MeshoptEncoder;
/** Gói danh sách mô hình: JSON đầu tệp + các khối đỉnh, chỉ số đã nén. */
export function pack(models, stride, fill) {
  const chunks = []; let off = 0; const put = (u8) => { const o = off; const pad = (4 - (u8.length % 4)) % 4; chunks.push(Buffer.from(u8), Buffer.alloc(pad)); off += u8.length + pad; return [o, u8.length]; };
  const head = models.map((M) => ({ ...M.meta, name: M.name, lods: M.lods.map((L) => { const n = L.P.length / 3, V = new Uint8Array(n * stride), dv = new DataView(V.buffer); const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; for (let i = 0; i < n * 3; i++) { lo[i % 3] = Math.min(lo[i % 3], L.P[i]); hi[i % 3] = Math.max(hi[i % 3], L.P[i]); } const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 65535; fill(dv, L, n, lo, s); let I = L.I; [I] = [Uint32Array.from(I)]; const v = put(enc.encodeVertexBuffer(V, n, stride)), x = put(enc.encodeIndexBuffer(new Uint8Array(I.buffer), I.length, 4)); return { n, i: I.length, lo, s, v, x }; }) }));
  const j = Buffer.from(JSON.stringify(head)); const pj = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]); const h = Buffer.alloc(4); h.writeUInt32LE(pj.length); return Buffer.concat([h, pj, ...chunks]);
}
export const i8 = (v) => Math.max(-127, Math.min(127, Math.round(v * 127)));
/** Ghép nhiều phần thành một lưới. */
export function join(L) { const o = {}; let n = 0, t = 0; for (const m of L) { n += m.P.length / 3; t += m.I.length; } o.P = new Float32Array(n * 3); o.N = new Float32Array(n * 3); o.I = new Uint32Array(t); o.C = new Uint8Array(n * 4); o.M = new Uint8Array(n * 4); let a = 0, b = 0; for (const m of L) { o.P.set(m.P, a * 3); o.N.set(m.N, a * 3); o.C.set(m.C, a * 4); o.M.set(m.M, a * 4); for (let i = 0; i < m.I.length; i++) o.I[b + i] = m.I[i] + a; a += m.P.length / 3; b += m.I.length; } return o; }
