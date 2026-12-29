// Bảng thời lượng trailer. Mỗi cảnh dài đúng số ô nhịp của nhạc; số khung làm tròn theo tổng cộng dồn nên không trôi nhịp.
// node tools/trailer/plan.mjs <thư mục làm việc>  → len.json (số khung từng cảnh) và cut.json (đoạn nhạc lấy ra)
import fs from 'node:fs';
export const BEAT = 0.5599, BAR = BEAT * 4, HIT = 4.515, OPEN = 3; // cú đánh đầu tiên của nhạc rơi đúng giây thứ 3
const at = (bar) => HIT + bar * BAR; // mốc thật trong file nhạc
// các đoạn nhạc ghép lại, luôn nối ở đầu câu 4 ô nhịp: [từ giây, tới giây]
export const CUT = [[HIT - OPEN, at(16)], [at(24), at(32)], [at(32), at(40)], [at(48), 131.05]];
export const SHOTS = [
  // mở đầu: phố trống, rồi Vành chiếu xuống
  ['a1', 1, OPEN], ['a2', 1], ['a3', 1], ['a4', 1],
  // sống sót ban ngày
  ['b1', 1], ['b2', 1], ['b3', 0.5], ['b4', 1], ['b5', 0.5],
  // drop 1: thành phố
  ['c1', 1], ['c2', 1], ['c3', 0.5], ['c4', 0.5], ['c5', 1], ['c6', 0.5], ['c7', 0.5], ['c8', 1], ['c9', 2],
  // lặng: người
  ['d1', 1], ['d2', 1], ['d3', 0.5], ['d4', 0.5], ['d5', 1],
  // dồn: vào đấu trường
  ['e1', 1], ['e2', 1], ['e3', 1], ['e4', 0.5], ['e5', 0.5],
  // drop 2: trò Dưới Đèn
  ['f1', 1], ['f2', 1], ['f3', 0.5], ['f4', 0.5], ['f5', 1], ['f6', 1], ['f7', 1], ['f8', 1], ['f9', 1],
  // lặng rồi tên game
  ['g1', 1], ['g2', 1], ['g3', 2], ['z1', 0, 9.0],
];
if (import.meta.url === `file://${process.argv[1]}`) {
  const out = process.argv[2]; fs.mkdirSync(out, { recursive: true }); const L = {}; let t = 0, f0 = 0; for (const [id, bars, more = 0] of SHOTS) { t += bars * BAR + more; const f = Math.round(t * 60); L[id] = f - f0; f0 = f; }
  fs.writeFileSync(`${out}/len.json`, JSON.stringify(L)); fs.writeFileSync(`${out}/cut.json`, JSON.stringify(CUT)); console.log('tổng', (f0 / 60).toFixed(2) + 's', f0 + ' khung', 'nhạc', CUT.reduce((s, [a, b]) => s + b - a, 0).toFixed(2) + 's'); let q = 0; console.log(Object.entries(L).map(([k, n]) => { const s = `${k} ${(q / 60).toFixed(2)}`; q += n; return s; }).join(' | '));
}
