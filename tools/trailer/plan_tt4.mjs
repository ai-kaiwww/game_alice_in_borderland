// Bảng phân cảnh video dọc phần 4 (có lồng tiếng, nhạc tự soạn 100 nhịp/phút).  node tools/trailer/plan_tt4.mjs <thư mục làm việc>
// Đọc giong/dai.json (độ dài từng câu, do loi.py đo) → len.json, loi.json (câu nào vào giây nào), phu.json (phụ đề theo cảnh), nhac.json, loud.json, bo.json
import fs from 'node:fs'; const W = process.argv[2], B = 0.6, EN = !!process.env.EN, VI = !!process.env.VI, V = JSON.parse(fs.readFileSync(`${W}/giong/dai.json`, 'utf8')); // EN=1: bản tiếng Anh, nhạc cũ mở nhỏ
// [cảnh, số nhịp, độ to tiếng game dB, [[câu, giây vào cảnh], ...]]
const SHOTS = [
  ['q01', 4, -29, [['n01', 0.25]]], ['q02', 3, -31, [['n02', 0.10]]], ['q03', 5, -29, [['n21', 0.25]]],
  ['q04', 4, -27, [['n03', 0.05]]], ['q05', 4, -28, []], ['q34', 3, -28, [['n22', 0.03]]], ['q35', 4, -28, []], ['q06', 5, -30, [['n04', 0.04]]], ['q07', 4, -28, [['n05', 0.24]]], ['q08', 4, -31, [['n06', 0.18]]], ['q09', 4, -30, [['k01', 0.12]]],
  ['q10', 5, -24, [['n07', 0.30]]], ['q11', 5, -29, [['n08', 0.18]]], ['q12', 5, -29, [['n09', 0.08]]], ['q13', 5, -31, [['n10', 0.20]]],
  ['q14', 8, -25, [['n11', 0.25]]],
  ['q15', 3, -30, [['a01', 0.12]]], ['q16', 5, -28, [['n12', 0.15]]], ['q17', 3, -24, []], ['q18', 4, -26, [['n13', 0.85]]], ['q19', 6, -30, [['n14', 0.35]]], ['q20', 4, -31, [['k02', 0.12]]], ['q21', 3, -31, [['m01', 0.12]]],
  ['q22', 4, -30, [['n15', 0.20]]], ['q23', 6, -26, [['n16', 0.45]]], ['q24', 4, -24, []], ['q25', 2, -28, []],
  ['q26', 4, -29, []], ['q27', 4, -36, [['n17', 0.25]]],
  ['q28', 4, -34, [['n18', 0.20]]], ['q29', 3, -31, [['a02', 0.18]]], ['q30', 7, -31, [['k03', 0.15]]], ['q31', 6, -28, [['k04', 0.12]]], ['q32', 4, -25, [['n19', 0.25]]],
  ['q33', 8, -30, [['n20', 0.40]]],
];
if (VI) { const doi = (id, C) => { SHOTS.find((q) => q[0] === id)[3] = C; }; doi('q24', [['n23', 0.10]]); doi('q26', [['n24', 0.35]]); } // VI=1: bản chỉ có giọng đọc, không nhạc, người thua tan thành đốm sáng (tan.js)
const PARTS = [['mo', 3], ['ke', 8], ['luat', 5], ['nghi', 2], ['soi', 7], ['nghi', 4], ['nghi', 2], ['ket', 6], ['den', 2]];
const GI = {};
const L = {}, loud = {}, loi = [], phu = {}; let t = 0; const at = {}; for (const [id, n, dB, C] of SHOTS) { at[id] = t; L[id] = Math.round((t + n * B) * 60) - Math.round(t * 60); loud[id] = dB; phu[id] = []; for (const [c, d] of C) loi.push({ id: c, t: +(t + d).toFixed(3), d: V[c].d, ...GI[c] }); t += n * B; }
for (let i = 1; i < loi.length; i++) { const a = loi[i - 1], b = loi[i]; if (a.t + a.d > b.t + 0.02) console.log('!! chồng lời', a.id, (a.t + a.d).toFixed(2), '>', b.id, b.t); }
// phụ đề đi theo lời, qua cảnh khác vẫn chạy tiếp
for (const q of loi) for (const [a, b, h] of V[q.id].phu) { const x = q.t + a, y = q.t + b; for (const [id, n] of SHOTS) { const s = at[id], e = s + n * B; if (x < e - 0.04 && y > s + 0.04) phu[id].push([x < s ? -9 : +(x - s).toFixed(3), y > e ? 99 : +(y - s).toFixed(3), h]); } }
const NHAC = 4.515 * 107.162 / 100; // music100.wav: bài nhạc cũ kéo về 100 nhịp/phút, bắt đầu ở cú đánh đầu tiên
// bản tiếng Anh: miệng mở theo câu tiếng Anh (tt3.js, tt4.js đọc phu._mieng)
if (EN) { phu._mieng = {}; for (const q of loi) if (!/^n/.test(q.id)) { const id = SHOTS.map((s) => s[0]).filter((s) => at[s] <= q.t).pop(), P = V[q.id].phu; (phu._mieng[id] ??= []).push(P.map(([a, b], i) => [+(q.t - at[id] + a + 0.02).toFixed(3), +(q.t - at[id] + b - (i === P.length - 1 ? 0.24 : 0.10)).toFixed(3)])); } }
const nb = PARTS.reduce((s, p) => s + p[1] * 4, 0), ns = SHOTS.reduce((s, p) => s + p[1], 0); if (nb !== ns) console.log('!! nhạc', nb, 'nhịp, hình', ns, 'nhịp');
for (const [n, o] of [['len', L], ['loi', loi], ['phu', phu], ['loud', loud], ['nhac', { bpm: 100, seed: 41, em: true, parts: PARTS }], ['bo', { src: [...(VI ? ['tan.js'] : []), 'tt1.js', 'tt2.js', 'tt3.js', 'tt4.js', ...(EN ? ['en.js'] : [])], w: 540, h: 960, k: 2, ...(EN ? { lang: 'en' } : {}) }], ...(EN ? [['cut', [[NHAC, NHAC + t]]]] : [])]) fs.writeFileSync(`${W}/${n}.json`, JSON.stringify(o));
console.log(SHOTS.length, 'cảnh,', t.toFixed(1) + 's,', Object.values(L).reduce((a, b) => a + b), 'khung; lời', loi.reduce((s, q) => s + q.d, 0).toFixed(1) + 's');
