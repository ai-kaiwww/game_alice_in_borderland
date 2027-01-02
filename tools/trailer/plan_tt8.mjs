// Bảng phân cảnh video dọc phần 8 (lồng tiếng, không nhạc nền: cảnh dài ngắn theo lời đọc).  node tools/trailer/plan_tt8.mjs <thư mục làm việc>
// Đọc giong/dai.json (loi.py đo) → len.json, loi.json, phu.json, loud.json, bo.json, nhac.json (im lặng do nhac_lang.py)
import fs from 'node:fs'; const W = process.argv[2], EN = !!process.env.EN, V = JSON.parse(fs.readFileSync(`${W}/giong/dai.json`, 'utf8'));
// [cảnh, ngắn nhất (giây), độ to tiếng game dB, [[câu, giây vào cảnh]], giây chừa sau lời]
const SHOTS = [
  ['w01', 2.6, -29, [['n01', 0.12]], 0.2],
  ['w02', 2.6, -24, [['n02', 0.06]], 0.75],
  ['w03', 3.4, -28, [['n03', 0.12]], 0.2],
  ['w04', 3.4, -28, [['n04', 0.08]], 0.3],
  ['w05', 4.0, -27, [['n05', 0.08]], 0.35],
  ['w06', 2.6, -28, [['n06', 0.08]], 0.55],
  ['w07', 3.8, -28, [['n07', 0.06]], 0.3],
  ['w08', 2.6, -24, [['n08', 0.08]], 1.7],
  ['w09', 2.6, -26, [['n09', 0.1]], 0.45],
  ['w10', 2.8, -29, [['n10', 0.1]], 0.35],
  ['w11', 3.2, -29, [['n11', 0.08]], 0.3],
  ['w12', 1.4, -31, [['y01', 0.14]], 0.22],
  ['w13', 1.5, -31, [['k01', 0.12]], 0.22],
  ['w14', 2.8, -31, [['y02', 0.16]], 0.3],
  ['w15', 3.6, -27, [['n12', 0.08]], 0.25],
  ['w16', 1.8, -25, [['n13', 0.08]], 0.75],
  ['w17', 1.6, -32, [['m01', 0.35]], 0.45],
  ['w18', 2.8, -31, [['n14', 0.1]], 0.35],
  ['w19', 2.8, -28, [['n15', 0.08]], 0.6],
  ['w20', 2.8, -27, [['n16', 0.08]], 0.5],
  ['w21', 2.6, -30, [['n17', 0.12]], 0.35],
  ['w22', 3.6, -30, [['n18', 0.08]], 0.3],
  ['w23', 1.2, -32, [['a01', 0.16]], 0.3],
  ['w24', 2.8, -32, [['y03', 0.2]], 0.45],
  ['w25', 4.6, -30, [['n19', 0.12]], 2.3],
];
const PAN = { k: 0.15, a: -0.15, y: 0.10, m: -0.05 }, L = {}, loud = {}, loi = [], phu = { _len: {}, _env: {} }, at = {}; let t = 0, F = 0;
for (const [id, min, dB, C, pad] of SHOTS) { const last = C[C.length - 1], need = Math.max(min, last[1] + V[last[0]].d + pad); at[id] = t; t += need; const f = Math.round(t * 60); L[id] = f - F; F = f; loud[id] = dB; phu[id] = []; phu._env[id] = C.map(([c, d]) => [d, V[c].env]); phu._len[id] = +need.toFixed(3); for (const [c, d] of C) { loi.push({ id: c, t: +(at[id] + d).toFixed(3), d: V[c].d, pan: PAN[c[0]] || 0 }); for (const [a, b, h] of V[c].phu) phu[id].push([+(d + a).toFixed(3), +(d + b).toFixed(3), h]); } }
for (let i = 1; i < loi.length; i++) { const a = loi[i - 1], b = loi[i]; if (a.t + a.d > b.t - 0.05) console.log('!! sát', a.id, (a.t + a.d).toFixed(2), '>', b.id, b.t); }
for (const [n, o] of [['len', L], ['loi', loi], ['phu', phu], ['loud', loud], ['bo', { src: ['tt1.js', 'tt2.js', 'tt3.js', 'tt4.js', 'tt5.js', 'tan.js', 'tt6.js', 'tt7.js', 'tt8.js', ...(EN ? ['en.js'] : [])], w: 540, h: 960, k: 2, ...(EN ? { lang: 'en' } : {}) }]]) fs.writeFileSync(`${W}/${n}.json`, JSON.stringify(o));
console.log(SHOTS.length, 'cảnh,', t.toFixed(1) + 's,', F, 'khung; lời', loi.reduce((s, q) => s + q.d, 0).toFixed(1) + 's =', Math.round(loi.reduce((s, q) => s + q.d, 0) / t * 100) + '%');
