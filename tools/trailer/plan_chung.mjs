// Phần chung của các bảng phân cảnh từ phần 9 trở đi: đổi bảng SHOTS thành các file dựng phim.
import fs from 'node:fs';
/** SHOTS: [cảnh, ngắn nhất, dB, [[câu, giây hoặc 'sau x' (x giây sau câu trước)]], giây chừa sau lời]. PAN: lệch trái phải theo chữ đầu của câu. */
export const ghi = (SHOTS, PAN, so) => {
  const W = process.argv[2], V = JSON.parse(fs.readFileSync(`${W}/giong/dai.json`, 'utf8')), L = {}, loud = {}, loi = [], phu = { _len: {}, _env: {} }; let t = 0, F = 0;
  for (const [id, min, dB, C0, pad] of SHOTS) {
    let e = 0; const C = C0.map(([c, d]) => { const s = typeof d === 'string' ? e + +d.slice(4) : d; e = s + V[c].d; return [c, +s.toFixed(3)]; }), need = Math.max(min, e + pad), at = t; t += need; const f = Math.round(t * 60); L[id] = f - F; F = f; loud[id] = dB; phu[id] = []; phu._env[id] = C.map(([c, d]) => [d, V[c].env]); phu._len[id] = +need.toFixed(3);
    for (const [c, d] of C) { loi.push({ id: c, t: +(at + d).toFixed(3), d: V[c].d, pan: PAN[c[0]] || 0 }); for (const [a, b, h] of V[c].phu) phu[id].push([+(d + a).toFixed(3), +(d + b).toFixed(3), h]); }
  }
  for (let i = 1; i < loi.length; i++) { const a = loi[i - 1], b = loi[i]; if (a.t + a.d > b.t - 0.05) console.log('!! sát', a.id, (a.t + a.d).toFixed(2), '>', b.id, b.t); }
  const src = ['tt1.js', 'tt2.js', 'tt3.js', 'tt4.js', 'tt5.js', 'tan.js', 'tt6.js', 'tt7.js', 'tt8.js', ...Array.from({ length: so - 8 }, (_, i) => `tt${9 + i}.js`)];
  for (const [n, o] of [['len', L], ['loi', loi], ['phu', phu], ['loud', loud], ['bo', { src, w: 540, h: 960, k: 2 }]]) fs.writeFileSync(`${W}/${n}.json`, JSON.stringify(o));
  const s = loi.reduce((s, q) => s + q.d, 0); console.log(SHOTS.length, 'cảnh,', t.toFixed(1) + 's,', F, 'khung; lời', s.toFixed(1) + 's =', Math.round(s / t * 100) + '%');
};
