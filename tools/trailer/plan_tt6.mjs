// Bảng phân cảnh video dọc phần 6 (lồng tiếng, không nhạc nền: cảnh dài ngắn theo lời đọc).  node tools/trailer/plan_tt6.mjs <thư mục làm việc>
// Đọc giong/dai.json (loi.py đo) → len.json, loi.json, phu.json, loud.json, bo.json, nhac.json (im lặng do nhac_lang.py)
import fs from 'node:fs'; const W = process.argv[2], EN = !!process.env.EN, V = JSON.parse(fs.readFileSync(`${W}/giong/dai.json`, 'utf8'));
// [cảnh, ngắn nhất (giây), độ to tiếng game dB, [[câu, giây vào cảnh]], giây chừa sau lời]
const SHOTS = [
  ['u01', 2.6, -26, [['n01', 0.12]], 0.18], ['u02', 2.4, -27, [['n02', 0.06]], 0.20], ['u03', 3.4, -28, [['n03', 0.12]], 0.14],
  ['u04', 2.8, -30, [['n04', 0.10]], 0.18], ['u05', 2.1, -29, [['n05', 0.06]], 0.20],
  ['u06', 3.8, -27, [['n06', 0.08]], 0.22], ['u07', 2.8, -25, [['n07', 0.06]], 0.42], ['u08', 2.3, -25, [['n08', 0.06]], 0.42],
  ['u09', 2.9, -27, [['n09', 0.08]], 0.22], ['u10', 2.9, -27, [['n10', 0.10]], 0.16], ['u11', 2.1, -29, [['n11', 0.08]], 0.28], ['u12', 2.0, -31, [['k01', 0.14]], 0.34],
  ['u13', 4.6, -25, [['n12', 0.08]], 0.24], ['u14', 3.3, -28, [['n13', 0.08]], 0.22], ['u15', 2.8, -30, [['n14', 0.08]], 0.40],
  ['u16', 2.1, -28, [['n15', 0.08]], 0.24], ['u17', 3.8, -28, [['n16', 0.06]], 0.26],
  ['u18', 1.4, -30, [['a01', 0.20]], 0.22], ['u19', 1.4, -31, [['k02', 0.10]], 0.18], ['u20', 1.4, -32, [['a02', 0.20]], 0.30],
  ['u21', 4.2, -24, [['n17', 0.10]], 0.45], ['u22', 2.6, -25, [['n18', 0.08]], 0.24], ['u23', 3.8, -27, [['n19', 0.10]], 0.20],
  ['u24', 3.0, -30, [['n20', 0.08]], 0.24], ['u25', 2.1, -33, [['k03', 0.18]], 0.30], ['u26', 1.3, -33, [['a03', 0.14]], 0.24], ['u27', 2.5, -30, [['n21', 0.08]], 0.24],
  ['u28', 2.1, -30, [['n22', 0.10]], 0.50], ['u29', 4.6, -30, [['n23', 0.14]], 2.30],
];
const PAN = { k: 0.15, a: -0.15 }, L = {}, loud = {}, loi = [], phu = { _len: {} }, at = {}; let t = 0, F = 0;
for (const [id, min, dB, C, pad] of SHOTS) { const last = C[C.length - 1], need = Math.max(min, last[1] + V[last[0]].d + pad); at[id] = t; t += need; const f = Math.round(t * 60); L[id] = f - F; F = f; loud[id] = dB; phu[id] = []; phu._len[id] = +need.toFixed(3); for (const [c, d] of C) { loi.push({ id: c, t: +(at[id] + d).toFixed(3), d: V[c].d, pan: PAN[c[0]] || 0 }); for (const [a, b, h] of V[c].phu) phu[id].push([+(d + a).toFixed(3), +(d + b).toFixed(3), h]); } }
for (let i = 1; i < loi.length; i++) { const a = loi[i - 1], b = loi[i]; if (a.t + a.d > b.t - 0.05) console.log('!! sát', a.id, (a.t + a.d).toFixed(2), '>', b.id, b.t); }
for (const [n, o] of [['len', L], ['loi', loi], ['phu', phu], ['loud', loud], ['bo', { src: ['tt1.js', 'tt2.js', 'tt3.js', 'tt4.js', 'tt5.js', 'tan.js', 'tt6.js', ...(EN ? ['en.js'] : [])], w: 540, h: 960, k: 2, ...(EN ? { lang: 'en' } : {}) }]]) fs.writeFileSync(`${W}/${n}.json`, JSON.stringify(o));
console.log(SHOTS.length, 'cảnh,', t.toFixed(1) + 's,', F, 'khung; lời', loi.reduce((s, q) => s + q.d, 0).toFixed(1) + 's =', Math.round(loi.reduce((s, q) => s + q.d, 0) / t * 100) + '%');
