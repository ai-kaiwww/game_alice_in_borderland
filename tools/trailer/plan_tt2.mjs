// Bảng thời lượng video dọc phần 2. node tools/trailer/plan_tt2.mjs <thư mục làm việc>  → len.json, cut.json, loud.json, bo.json
import fs from 'node:fs'; import { BAR, HIT, OPEN } from './plan.mjs';
const at = (bar) => HIT + bar * BAR, out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const CUT = [[HIT - OPEN, at(16)], [at(24), at(28)], [at(32), at(40)], [at(48), at(55)]];
// [cảnh, số ô nhịp, giây cộng thêm, độ to tiếng game dB]
const SHOTS = [
  ['m01', 0, 1.45, -26], ['m02', 0, OPEN - 1.45, -28],
  ['m03', 1, 0, -20], ['m04', 1, 0, -20], ['m05', 1, 0, -28], ['m06', 1, 0, -28], ['m07', 2, 0, -23], ['m08', 1, 0, -26], ['m09', 1, 0, -24],
  ['m10', 2, 0, -22], ['m11', 1, 0, -25], ['m12', 1, 0, -18], ['m13', 1.5, 0, -21], ['m14', 0.5, 0, -19], ['m15', 1, 0, -24], ['m16', 1, 0, -23],
  ['m17', 1, 0, -29], ['m18', 1, 0, -29], ['m19', 1, 0, -29], ['m20', 1, 0, -26],
  ['m21', 1.5, 0, -20], ['m22', 1, 0, -19], ['m23', 1, 0, -23], ['m24', 1.5, 0, -21], ['m25', 1, 0, -25], ['m26', 1, 0, -20],
  ['m27', 1, 0, -22], ['m28', 1, 0, -25], ['m29', 1, 0, -22], ['m30', 1, 0, -29], ['m31', 1, 0, -28], ['m32', 2, 0, -30],
];
const L = {}, loud = {}; let t = 0, f0 = 0; for (const [id, bars, more, dB] of SHOTS) { t += bars * BAR + more; const f = Math.round(t * 60); L[id] = f - f0; f0 = f; loud[id] = dB; }
for (const [n, o] of [['len', L], ['cut', CUT], ['loud', loud], ['bo', { src: ['tt1.js', 'tt2.js'], w: 540, h: 960, k: 2 }]]) fs.writeFileSync(`${out}/${n}.json`, JSON.stringify(o));
console.log('tổng', (f0 / 60).toFixed(2) + 's', f0 + ' khung,', 'nhạc', CUT.reduce((s, [a, b]) => s + b - a, 0).toFixed(2) + 's');
