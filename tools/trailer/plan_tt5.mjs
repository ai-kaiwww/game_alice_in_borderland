// Bảng phân cảnh video dọc phần 5 (lồng tiếng, không nhạc nền: cảnh dài ngắn theo lời đọc).  node tools/trailer/plan_tt5.mjs <thư mục làm việc>
// Đọc giong/dai.json (loi.py đo) → len.json, loi.json, phu.json, loud.json, bo.json, nhac.json (im lặng do nhac_lang.py)
import fs from 'node:fs'; const W = process.argv[2], EN = !!process.env.EN, V = JSON.parse(fs.readFileSync(`${W}/giong/dai.json`, 'utf8'));
// [cảnh, ngắn nhất (giây), độ to tiếng game dB, [[câu, giây vào cảnh]], giây chừa sau lời]
const SHOTS = [
  ['r01', 2.3, -28, [['n01', 0.12]], 0.16], ['r02', 2.8, -25, [['n02', 0.08]], 0.18], ['r03', 2.8, -29, [['n03', 0.05]], 0.20], ['r04', 3.2, -28, [['n21', 0.12]], 0.14],
  ['r05', 3.0, -31, [['n04', 0.08]], 0.14], ['r06', 3.4, -27, [['n05', 0.08]], 0.55], ['r07', 2.8, -26, [['n06', 0.06]], 0.18], ['r08', 2.3, -27, [['n07', 0.06]], 0.20],
  ['r09', 2.8, -27, [['n08', 0.08]], 0.25], ['r10', 2.3, -25, [['n09', 0.06]], 0.14], ['r11', 2.9, -26, [['n10', 0.06]], 0.18], ['r12', 3.5, -28, [['n11', 0.06]], 0.18], ['r13', 1.8, -31, [['k01', 0.12]], 0.20],
  ['r14', 2.3, -30, [['n12', 0.08]], 0.14], ['r15', 3.2, -30, [['n13', 0.06]], 0.62], ['r16', 2.4, -27, [['n14', 0.42]], 0.22],
  ['r17', 3.4, -27, [['n15', 0.08]], 0.20], ['r18', 3.2, -30, [['n16', 0.06]], 0.18], ['r19', 3.8, -30, [['n17', 0.06]], 0.30],
  ['r20', 3.6, -30, [['n18', 0.06]], 0.24], ['r21', 2.4, -26, [['n19', 0.10]], 0.55], ['r22', 1.5, -30, [['k02', 0.06]], 0.16], ['r23', 3.6, -26, [['n20', 0.22]], 0.95],
  ['r24', 2.6, -27, [['n22', 0.10]], 0.20], ['r25', 1.4, -33, [['a01', 0.18]], 0.30], ['r26', 2.1, -33, [['k03', 0.24]], 0.32],
  ['r27', 2.5, -27, [['n23', 0.08]], 0.20], ['r28', 2.8, -29, [['n24', 0.10]], 0.16], ['r29', 2.8, -29, [['n25', 0.08]], 0.40], ['r30', 4.6, -31, [['n26', 0.12]], 2.30],
];
const PAN = { k: 0.15, a: -0.15 }, L = {}, loud = {}, loi = [], phu = { _len: {} }, at = {}; let t = 0, F = 0;
for (const [id, min, dB, C, pad] of SHOTS) { const last = C[C.length - 1], need = Math.max(min, last[1] + V[last[0]].d + pad); at[id] = t; t += need; const f = Math.round(t * 60); L[id] = f - F; F = f; loud[id] = dB; phu[id] = []; phu._len[id] = +need.toFixed(3); for (const [c, d] of C) { loi.push({ id: c, t: +(at[id] + d).toFixed(3), d: V[c].d, pan: PAN[c[0]] || 0 }); for (const [a, b, h] of V[c].phu) phu[id].push([+(d + a).toFixed(3), +(d + b).toFixed(3), h]); } }
for (let i = 1; i < loi.length; i++) { const a = loi[i - 1], b = loi[i]; if (a.t + a.d > b.t - 0.05) console.log('!! sát', a.id, (a.t + a.d).toFixed(2), '>', b.id, b.t); }
for (const [n, o] of [['len', L], ['loi', loi], ['phu', phu], ['loud', loud], ['bo', { src: ['tt1.js', 'tt2.js', 'tt3.js', 'tt4.js', 'tt5.js', ...(EN ? ['en.js'] : [])], w: 540, h: 960, k: 2, ...(EN ? { lang: 'en' } : {}) }]]) fs.writeFileSync(`${W}/${n}.json`, JSON.stringify(o));
console.log(SHOTS.length, 'cảnh,', t.toFixed(1) + 's,', F, 'khung; lời', loi.reduce((s, q) => s + q.d, 0).toFixed(1) + 's =', Math.round(loi.reduce((s, q) => s + q.d, 0) / t * 100) + '%');
