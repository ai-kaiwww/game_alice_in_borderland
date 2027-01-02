// Bảng phân cảnh video dọc phần 7 (lồng tiếng, không nhạc nền: cảnh dài ngắn theo lời đọc).  node tools/trailer/plan_tt7.mjs <thư mục làm việc>
// Đọc giong/dai.json (loi.py đo) → len.json, loi.json, phu.json, loud.json, bo.json, nhac.json (im lặng do nhac_lang.py)
import fs from 'node:fs'; const W = process.argv[2], EN = !!process.env.EN, V = JSON.parse(fs.readFileSync(`${W}/giong/dai.json`, 'utf8'));
// [cảnh, ngắn nhất (giây), độ to tiếng game dB, [[câu, giây vào cảnh]], giây chừa sau lời]
const SHOTS = [
  ['x01', 2.8, -26, [['n01', 0.12]], 0.18],
  ['x02', 2.8, -29, [['n02', 0.06]], 0.22],
  ['x03', 3.4, -28, [['n03', 0.12]], 0.14],
  ['x04', 3.8, -28, [['n04', 0.08]], 0.22],
  ['x05', 4.2, -25, [['n05', 0.08]], 1.0],
  ['x06', 3.8, -27, [['n06', 0.08]], 0.2],
  ['x07', 2.2, -29, [['n07', 0.06]], 0.3],
  ['x08', 4.2, -26, [['n08', 0.08]], 0.3],
  ['x09', 2.8, -24, [['n09', 0.08]], 0.75],
  ['x10', 1.8, -29, [['y01', 0.14]], 0.24],
  ['x11', 3.6, -27, [['n10', 0.08]], 0.22],
  ['x12', 3.2, -26, [['n11', 0.08]], 0.24],
  ['x13', 2.4, -24, [['n12', 0.06]], 0.7],
  ['x14', 2.4, -30, [['n13', 0.08]], 0.14],
  ['x15', 2.6, -28, [['n131', 0.06]], 0.45],
  ['x16', 2.8, -29, [['n14', 0.08]], 0.3],
  ['x17', 2.2, -29, [['n15', 0.1]], 0.65],
  ['x18', 2.0, -32, [['k01', 0.14]], 0.24],
  ['x19', 3.6, -30, [['n16', 0.08]], 0.35],
  ['x20', 2.8, -32, [['m01', 0.2]], 0.4],
  ['x21', 3.6, -26, [['n17', 0.1]], 0.45],
  ['x22', 3.0, -28, [['n18', 0.06]], 0.3],
  ['x23', 4.2, -32, [['y02', 0.14]], 0.24],
  ['x24', 4.2, -28, [['n19', 0.08]], 0.24],
  ['x25', 1.3, -33, [['a01', 0.14]], 0.22],
  ['x26', 3.0, -31, [['y03', 0.2]], 0.4],
  ['x27', 2.8, -28, [['n20', 0.08]], 0.35],
  ['x28', 4.4, -30, [['n21', 0.14]], 2.3],
];
const PAN = { k: 0.15, a: -0.15, y: 0.10, m: -0.05 }, L = {}, loud = {}, loi = [], phu = { _len: {}, _env: {} }, at = {}; let t = 0, F = 0;
for (const [id, min, dB, C, pad] of SHOTS) { const last = C[C.length - 1], need = Math.max(min, last[1] + V[last[0]].d + pad); at[id] = t; t += need; const f = Math.round(t * 60); L[id] = f - F; F = f; loud[id] = dB; phu[id] = []; phu._env[id] = C.map(([c, d]) => [d, V[c].env]); phu._len[id] = +need.toFixed(3); for (const [c, d] of C) { loi.push({ id: c, t: +(at[id] + d).toFixed(3), d: V[c].d, pan: PAN[c[0]] || 0 }); for (const [a, b, h] of V[c].phu) phu[id].push([+(d + a).toFixed(3), +(d + b).toFixed(3), h]); } }
for (let i = 1; i < loi.length; i++) { const a = loi[i - 1], b = loi[i]; if (a.t + a.d > b.t - 0.05) console.log('!! sát', a.id, (a.t + a.d).toFixed(2), '>', b.id, b.t); }
for (const [n, o] of [['len', L], ['loi', loi], ['phu', phu], ['loud', loud], ['bo', { src: ['tt1.js', 'tt2.js', 'tt3.js', 'tt4.js', 'tt5.js', 'tan.js', 'tt6.js', 'tt7.js', ...(EN ? ['en.js'] : [])], w: 540, h: 960, k: 2, ...(EN ? { lang: 'en' } : {}) }]]) fs.writeFileSync(`${W}/${n}.json`, JSON.stringify(o));
console.log(SHOTS.length, 'cảnh,', t.toFixed(1) + 's,', F, 'khung; lời', loi.reduce((s, q) => s + q.d, 0).toFixed(1) + 's =', Math.round(loi.reduce((s, q) => s + q.d, 0) / t * 100) + '%');
