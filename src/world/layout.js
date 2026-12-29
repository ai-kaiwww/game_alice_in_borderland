import { $t } from '../core/lang.js';
import { mulberry, smooth, clamp } from '../core/util.js';
/**
 * Quy hoạch Kasumi. x: tây → đông, z: bắc → nam (biển ở phía nam).
 * Đường có ba cỡ nên phố không đều tăm tắp như bàn cờ.
 */
export const HALF = 520, SIDE_Y = 0.14, WATER_Y = -1.35, SPAN = 1400;
export const VX = [[-440, 12], [-330, 16], [-210, 12], [-100, 16], [20, 30], [140, 12], [250, 16], [360, 12], [450, 16]];
export const HZ = [[-440, 16], [-330, 12], [-220, 16], [-110, 12], [0, 30], [120, 12], [230, 16], [331, 14]];
const cut = (R) => { const o = []; let a = -HALF; for (const [c, w] of R) { o.push([a, c - w / 2]); a = c + w / 2; } o.push([a, HALF]); return o; };
export const COLS = cut(VX), ROWS = cut(HZ).slice(0, 8);
/** Kênh nước bắc – nam cắt qua cột 6. */
export const CANAL = [178, 200], SHORE = 354;
export const railZ = (x) => -164 + 9 * Math.sin(x / 140);
/** Ô đặc biệt "cột,hàng" → công năng. */
export const SPECIAL = { '3,2': 'hill', '2,5': 'park', '1,2': 'danchi', '7,6': 'factory', '7,1': 'stadium', '4,7': 'hotel', '5,5': 'tower', '5,2': 'park', '1,6': 'school', '8,4': 'lot' };
export const blockKind = (i, j) => { const k = SPECIAL[i + ',' + j]; if (k) return k; if (i === 0 || i === 9 || j === 0) return 'edge'; const d = Math.hypot(((COLS[i][0] + COLS[i][1]) / 2 - 20) / 1.1, (ROWS[j][0] + ROWS[j][1]) / 2); return d < 135 ? 'core' : d < 270 ? 'mid' : 'old'; };
export const DISTRICT = { hill: $t('Đồi Mây'), park: $t('Vườn Gió'), danchi: $t('Chung cư Mộc Lan'), factory: $t('Xưởng đèn Hải Đăng'), stadium: $t('Sân vận động Bắc'), hotel: $t('Khách sạn Vịnh'), tower: $t('Tháp Mặt Trời'), school: $t('Trường Sương Mai'), lot: $t('Bãi xe Đông'), edge: $t('Rìa sương'), core: $t('Trung tâm Kasumi'), mid: $t('Phố Chuông Gió'), old: $t('Xóm Hẻm'), canal: $t('Kênh Lục Bình'), sea: $t('Vịnh Kasumi'), shore: $t('Đường Bờ Vịnh'), road: '' };
const find = (R, v) => R.findIndex(([a, b]) => v >= a && v <= b);
export function placeAt(x, z) { if (z > SHORE) return DISTRICT.sea; if (z > ROWS[7][1]) return DISTRICT.shore; if (x > CANAL[0] - 6 && x < CANAL[1] + 6) return DISTRICT.canal; if (Math.hypot(x - 20, z) < 46) return $t('Ngã tư Sương Mai'); const i = find(COLS, x), j = find(ROWS, z); if (i < 0 || j < 0) { const vi = VX.findIndex(([c, w]) => Math.abs(x - c) <= w / 2), hi = HZ.findIndex(([c, w]) => Math.abs(z - c) <= w / 2); return vi === 4 ? $t('Đại lộ Sương Mai') : hi === 4 ? $t('Đại lộ Bình Minh') : hi >= 0 ? $t`Phố ngang ${hi + 1}` : $t`Phố dọc ${vi + 1}`; } return DISTRICT[blockKind(i, j)]; }

// Bảng tra đường theo nửa mét để hỏi thật nhanh
const RN = HALF * 4 + 4, road = (R) => { const a = new Uint8Array(RN); for (const [c, w] of R) for (let k = Math.max(0, Math.round((c - w / 2 + HALF) * 2)); k < Math.min(RN, (c + w / 2 + HALF) * 2); k++) a[k] = 1; return a; };
const RX = road(VX), RZ = road(HZ);
export const isRoad = (x, z) => Math.abs(x) <= HALF && Math.abs(z) <= HALF && (RX[((x + HALF) * 2) | 0] === 1 || RZ[((z + HALF) * 2) | 0] === 1);
export const isCanal = (x, z) => x > CANAL[0] && x < CANAL[1] && !(z > -HALF && HZ.some(([c, w]) => Math.abs(z - c) < w / 2 + 0.6)) && z < SHORE;
/** Đồi có đền: đỉnh phẳng, sườn nam thoải để làm bậc thang. */
export const HILL = { x: -156, z: -278, h: 15 };
export function hillY(x, z) { const [a, b] = COLS[3], [c, d] = ROWS[2], e = Math.min(x - a, b - x, z - c, d - z); if (e < 0) return 0; const r = Math.hypot((x - HILL.x) / 1.02, (z - HILL.z + 3) / 1.0); const n = Math.sin(x * 0.17) * Math.cos(z * 0.13) * 0.5; return smooth(47, 13, r) * HILL.h * smooth(0.5, 9, e) + n * smooth(2, 10, e) * smooth(12, 24, r); }
/** Gò cỏ và ao trong công viên. */
export const POND = { x: -262, z: 78, a: 19, b: 12 };
export function parkY(x, z) { const [a, b] = COLS[2], [c, d] = ROWS[5], e = Math.min(x - a, b - x, z - c, d - z); if (e < 0) return 0; const q = Math.hypot((x - POND.x) / POND.a, (z - POND.z) / POND.b); const m = (Math.sin(x * 0.11 + 1) * Math.cos(z * 0.09) * 0.5 + 0.5) * 1.5 * smooth(4, 16, e) * smooth(1.05, 1.7, q); return q < 1.25 ? m + (SIDE_Y - 3.2) * smooth(1.18, 0.7, q) : m; }
/** Độ cao mặt đất tự nhiên (chưa tính công trình). */
export function terrainY(x, z) {
  if (z > SHORE) return -6; if (Math.abs(x) > HALF || z < -HALF) return SIDE_Y; if (isCanal(x, z)) return -3.4; if (isRoad(x, z)) return 0;
  if (x > COLS[3][0] && x < COLS[3][1] && z > ROWS[2][0] && z < ROWS[2][1]) return SIDE_Y + hillY(x, z); if (x > COLS[2][0] && x < COLS[2][1] && z > ROWS[5][0] && z < ROWS[5][1]) return SIDE_Y + parkY(x, z); return SIDE_Y;
}
export const rngAt = (x, z) => mulberry(((x * 73856093) ^ (z * 19349663)) >>> 0);
export { clamp };
