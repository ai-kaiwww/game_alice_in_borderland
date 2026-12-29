// Bảng phân cảnh video dọc phần 3 (có lồng tiếng, nhạc tự soạn 100 nhịp/phút).  node tools/trailer/plan_tt3.mjs <thư mục làm việc>
// Đọc giong/dai.json (độ dài từng câu, do loi.py đo) → len.json, loi.json (câu nào vào giây nào), phu.json (phụ đề theo cảnh), nhac.json, loud.json, bo.json
import fs from 'node:fs'; const W = process.argv[2], B = 0.6, V = JSON.parse(fs.readFileSync(`${W}/giong/dai.json`, 'utf8'));
// [cảnh, số nhịp, độ to tiếng game dB, [[câu, giây vào cảnh], ...]]
const SHOTS = [
  ['s01', 4, -30, [['n01', 0.30]]], ['s02', 2, -34, [['n02', 0.0]]], ['s03', 3, -17, []], ['s04', 3, -26, []],
  ['s05', 4, -27, [['n03', 0.05]]], ['s06', 3, -27, [['n04', 0.05]]], ['s07', 3, -20, []], ['s08', 4, -28, [['n05', 0.0]]], ['s09', 4, -23, [['n06', 0.18]]], ['s10', 5, -29, [['n07', 0.05]]], ['s11', 3, -30, [['n08', 0.05]]], ['s12', 3, -28, []], ['s13', 3, -28, [['n09', 0.18]]],
  ['s14', 3, -30, [['n10', 0.08]]], ['s15', 5, -28, [['x01', 0.30], ['x02', 1.28], ['x03', 2.27]]],
  ['s16', 4, -22, [['n11', 0.15]]], ['s17', 4, -27, []],
  ['s18', 3, -28, [['n12', 0.15]]], ['s19', 4, -31, []], ['s20', 3, -20, []], ['s21', 4, -30, [['n13', 0.18]]], ['s22', 3, -21, []], ['s23', 5, -25, [['n14', 0.35]]], ['s24', 2, -20, []],
  ['s25', 4, -30, [['n15', 0.12]]], ['s26', 4, -31, [['a01', 0.15]]], ['s27', 8, -32, [['m01', 0.25]]], ['s28', 5, -31, [['m02', 0.20]]], ['s29', 5, -31, [['n16', 0.12]]], ['s30', 2, -26, []], ['s31', 2, -26, []], ['s32', 2, -26, []],
  ['s33', 4, -22, []],
  ['s34', 4, -27, [['n17', 0.25]]], ['s35', 4, -29, []],
  ['s36', 5, -31, [['m03', 0.20], ['a02', 1.65]]], ['s37', 3, -24, []], ['s38', 5, -31, [['n18', 0.12]]], ['s39', 7, -25, [['m04', 1.05]]],
  ['s40', 8, -30, [['n19', 0.75]]],
];
const PARTS = [['mo', 3], ['ke', 8], ['lang', 0.75], ['no', 1.25], ['luat', 2], ['soi', 6], ['nghi', 8], ['lang', 1], ['no', 2], ['ket', 5], ['den', 2]];
const GI = { m01: { la: 1, pan: -0.18 }, m02: { pan: 0.18 }, x01: { pan: -0.6 }, x02: { pan: 0.6 }, x03: { pan: -0.25 } }; // la: giọng bản sao; pan: trái, phải
const L = {}, loud = {}, loi = [], phu = {}; let t = 0; const at = {}; for (const [id, n, dB, C] of SHOTS) { at[id] = t; L[id] = Math.round((t + n * B) * 60) - Math.round(t * 60); loud[id] = dB; phu[id] = []; for (const [c, d] of C) loi.push({ id: c, t: +(t + d).toFixed(3), d: V[c].d, ...GI[c] }); t += n * B; }
for (let i = 1; i < loi.length; i++) { const a = loi[i - 1], b = loi[i]; if (a.t + a.d > b.t + 0.02) console.log('!! chồng lời', a.id, (a.t + a.d).toFixed(2), '>', b.id, b.t); }
// phụ đề đi theo lời, qua cảnh khác vẫn chạy tiếp
for (const q of loi) for (const [a, b, h] of V[q.id].phu) { const x = q.t + a, y = q.t + b; for (const [id, n] of SHOTS) { const s = at[id], e = s + n * B; if (x < e - 0.04 && y > s + 0.04) phu[id].push([x < s ? -9 : +(x - s).toFixed(3), y > e ? 99 : +(y - s).toFixed(3), h]); } }
const nb = PARTS.reduce((s, p) => s + p[1] * 4, 0), ns = SHOTS.reduce((s, p) => s + p[1], 0); if (nb !== ns) console.log('!! nhạc', nb, 'nhịp, hình', ns, 'nhịp');
for (const [n, o] of [['len', L], ['loi', loi], ['phu', phu], ['loud', loud], ['nhac', { bpm: 100, seed: 23, parts: PARTS }], ['bo', { src: ['tt1.js', 'tt2.js', 'tt3.js'], w: 540, h: 960, k: 2 }]]) fs.writeFileSync(`${W}/${n}.json`, JSON.stringify(o));
console.log(SHOTS.length, 'cảnh,', t.toFixed(1) + 's,', Object.values(L).reduce((a, b) => a + b), 'khung; lời', loi.reduce((s, q) => s + q.d, 0).toFixed(1) + 's');
