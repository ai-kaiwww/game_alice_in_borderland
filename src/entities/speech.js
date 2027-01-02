// Nhép miệng theo chữ: mỗi tiếng thành một hình miệng (há, chúm, bè) có lúc khép môi ở m, b, p. Dùng chung cho game và phim.
const VOW = { a: [0.92, 0, 0.12], 'ă': [0.78, 0, 0.10], 'â': [0.52, 0, 0], e: [0.60, 0, 0.38], 'ê': [0.42, 0, 0.45], i: [0.24, 0, 0.55], y: [0.24, 0, 0.55], o: [0.70, 0.55, 0], 'ô': [0.48, 0.85, 0], 'ơ': [0.48, 0.12, 0], u: [0.22, 1, 0], 'ư': [0.24, 0, 0.28] };
const bare = (s) => s.normalize('NFD').replace(/[\u0300\u0301\u0303\u0309\u0323]/g, '').normalize('NFC').toLowerCase();
/** Một tiếng → { o: há, r: chúm, w: bè, c0: khép môi lúc đầu, c1: khép môi lúc cuối }. */
export function shapeOf(word) { const w = bare(word), v = [...w].filter((c) => VOW[c]); if (!v.length) return null; let b = VOW[v[0]]; for (const c of v) if (VOW[c][0] > b[0]) b = VOW[c]; const first = VOW[v[0]], c0 = /^(m|b|p(?!h))/.test(w) ? 1 : /^(ph|v|f)/.test(w) ? 0.75 : 0.35; return { o: b[0], r: Math.max(b[1], first[1] * 0.4), w: b[2], c0, c1: /[mp]$/.test(w) ? 1 : /[aeiouyăâêôơư]$/.test(w) ? 0.25 : 0.45 }; }
/** Câu nói → chuỗi hình miệng kèm giờ. dur: ép cả câu vừa đúng bấy nhiêu giây (phim); không có thì nói với nhịp tự nhiên. */
export function script(text, dur) {
  const L = []; let t = 0, start = true; for (const tok of text.replace(/<[^>]+>/g, '').split(/\s+/)) { const q = shapeOf(tok); if (q) { const d = 0.17 + 0.05 * q.o + (/[.!?…,:;]/.test(tok) ? 0.07 : 0); L.push({ ...q, t, d, start }); t += d; start = false; } if (/[.!?…]/.test(tok)) { t += 0.30; start = true; } else if (/[,:;]/.test(tok)) { t += 0.15; start = true; } }
  if (dur && t > 0) { const k = dur / t; for (const q of L) { q.t *= k; q.d *= k; } t = dur; } L.dur = t; return L;
}
/** Hình miệng ở giây t, ghi vào out = [há, chúm, bè]. */
export function sample(L, t, out) {
  out[0] = out[1] = out[2] = 0; for (const q of L) { const u = (t - q.t) / q.d; if (u < -0.35 || u > 1.25) continue; const a = u < 0 ? 0 : u < 0.30 ? u / 0.30 : u < 0.62 ? 1 : Math.max(0, 1 - (u - 0.62) / 0.50), k = a * a * (3 - 2 * a), lo = u < 0.3 ? 1 - q.c0 : 1 - q.c1, o = q.o * (lo * 0.30 + (1 - lo * 0.30) * k), s = Math.max(0, 1 - Math.abs(u - 0.42) / 0.78); if (o * (u < 0 ? 0.2 : 1) > out[0]) out[0] = o * (u < 0 ? 0.2 : 1); out[1] = Math.max(out[1], q.r * s); out[2] = Math.max(out[2], q.w * s); } return out;
}
