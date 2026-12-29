// Bảng thời lượng video dọc phần 1. node tools/trailer/plan_tt1.mjs <thư mục làm việc>  → len.json, cut.json, loud.json, bo.json
import fs from 'node:fs'; import { BAR, HIT, OPEN } from './plan.mjs';
const at = (bar) => HIT + bar * BAR, out = process.argv[2]; fs.mkdirSync(out, { recursive: true });
const CUT = [[HIT - OPEN, at(16)], [at(24), at(28)], [at(32), at(40)], [at(48), at(55)]];
// [cảnh, số ô nhịp, giây cộng thêm, độ to tiếng game dB]
const SHOTS = [
  ['k01', 0, OPEN, -21], // mở màn, hết đúng ở cú đánh đầu tiên
  ['k02', 1, 0, -20], ['k03', 1, 0, -28], ['k04', 1, 0, -26], ['k05', 1, 0, -19], ['k06', 1, 0, -26], ['k07', 1, 0, -28], ['k08', 2, 0, -22],
  ['k09', 1, 0, -20], ['k10', 2.5, 0, -21], ['k12', 1, 0, -20], ['k13', 1.5, 0, -24], ['k14', 1, 0, -20], ['k15', 1, 0, -20],
  ['k16', 1, 0, -29], ['k17', 1, 0, -29], ['k18', 1, 0, -29], ['k19', 1, 0, -20],
  ['k20', 1, 0, -23], ['k21', 1.5, 0, -22], ['k22', 0.5, 0, -21], ['k23', 1, 0, -22], ['k24', 1, 0, -21], ['k25', 1, 0, -28], ['k26', 1, 0, -23], ['k27', 1, 0, -20],
  ['k28', 1, 0, -22], ['k29', 1, 0, -22], ['k30', 2, 0, -27], ['k31', 1, 0, -29], ['k32', 2, 0, -31],
];
const L = {}, loud = {}; let t = 0, f0 = 0; for (const [id, bars, more, dB] of SHOTS) { t += bars * BAR + more; const f = Math.round(t * 60); L[id] = f - f0; f0 = f; loud[id] = dB; }
for (const [n, o] of [['len', L], ['cut', CUT], ['loud', loud], ['bo', { src: ['tt1.js'], w: 540, h: 960, k: 2 }]]) fs.writeFileSync(`${out}/${n}.json`, JSON.stringify(o));
console.log('tổng', (f0 / 60).toFixed(2) + 's', f0 + ' khung,', 'nhạc', CUT.reduce((s, [a, b]) => s + b - a, 0).toFixed(2) + 's');
