// Phần 1, 2 tiếng Việt có lồng tiếng, không nhạc nền.  node tools/trailer/plan_vi.mjs <1|2> <thư mục làm việc>   (cần giong/dai.json của loi.py)
import fs from 'node:fs'; import { execFileSync } from 'node:child_process'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const P = process.argv[2], W = process.argv[3], H = path.dirname(fileURLToPath(import.meta.url)), J = (f) => JSON.parse(fs.readFileSync(f, 'utf8')); execFileSync('node', [`${H}/plan_tt${P}.mjs`, W]);
const L = J(`${W}/len.json`), loud = J(`${W}/loud.json`), bo = J(`${W}/bo.json`), V = J(`${W}/giong/dai.json`), Q = J(`${H}/loi_vi${P}.json`), PAN = P === '1' ? { k: 0.2, m: -0.2, x: 0.35 } : { k: 0.2, a: 0.2, b: -0.1, m: -0.2 }, at = {};
// không có nhạc nên không phải theo ô nhịp: cảnh nào lời dài hơn hình thì giữ hình thêm cho trọn câu
for (const q of Q) if (!q.qua) { const need = Math.ceil((q.luc + V[q.id].d + 0.22) * 60); if (need > L[q.canh]) { console.log('dài thêm', q.canh, ((need - L[q.canh]) / 60).toFixed(2) + 's'); L[q.canh] = need; } }
let f = 0; for (const k in L) { at[k] = f / 60; f += L[k]; }
const loi = Q.map((q) => ({ id: q.id, t: +(at[q.canh] + q.luc).toFixed(3), d: V[q.id].d, pan: PAN[q.id[0]] || 0 })).sort((a, b) => a.t - b.t), phu = {};
for (let i = 1; i < loi.length; i++) { const a = loi[i - 1], b = loi[i]; if (a.t + a.d > b.t - 0.08) console.log('!! sát', a.id, (a.t + a.d).toFixed(2), '>', b.id, b.t.toFixed(2)); }
for (const k in L) { phu[k] = []; const s = at[k], e = s + L[k] / 60; for (const q of loi) for (const [a, b, h] of V[q.id].phu) if (h) { const x = q.t + a, y = q.t + b; if (x < e - 0.04 && y > s + (x < s ? 0.30 : 0.04)) phu[k].push([x < s ? -9 : +(x - s).toFixed(3), y > e ? 99 : +(y - s).toFixed(3), h]); } }
for (const q of Q) loud[q.canh] = Math.min(loud[q.canh], -26);
for (const [n, o] of [['len', L], ['loi', loi], ['phu', phu], ['loud', loud], ['bo', { ...bo, src: [...bo.src, 'vi.js'] }]]) fs.writeFileSync(`${W}/${n}.json`, JSON.stringify(o)); console.log(Object.keys(L).length, 'cảnh,', (f / 60).toFixed(1) + 's,', f, 'khung; lời', loi.reduce((s, q) => s + q.d, 0).toFixed(1) + 's');
