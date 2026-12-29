// Bảng ảnh da 1024²: phóng to phần mặt, thu nhỏ phần bị áo che. Dùng chung cho bộ dựng lưới và bộ dựng ảnh.
export const SRC = 2048, DST = 1024;
/** s = ô trong ảnh gốc 2048², d = góc đặt trong bảng, k = tỉ lệ. */
export const REG = {
  head: { s: [1300, 360, 2048, 1762], d: [0, 0], k: 0.7295 },
  hand: { s: [724, 1624, 1572, 2048], d: [552, 2], k: 0.552 },
  body: { s: [0, 0, 1350, 2048], d: [552, 240], k: 0.336 },
  mouth: { s: [1536, 1750, 1912, 2030], d: [552, 932], k: 0.32 },
  gum: { s: [500, 1270, 900, 1720], d: [680, 932], k: 0.2 },
};
/** Tay trái nằm lấn sang ô của đầu trong ảnh gốc: dùng ảnh tay phải lật gương (ảnh gốc vốn đối xứng qua x = 779,75). */
export const MIRROR = 1559.5;
/** Vùng ảnh của một mặt da. `part` là bộ phận theo xương, vì toạ độ ảnh của tay trái, ngón tay và bàn chân chồng lên ô của đầu, miệng, lợi. */
export const region = (x, y, part) => { if (part === 'hand') return 'hand'; if (part === 'arm') return y > 1660 ? 'hand' : x > 1290 ? 'arm' : 'body'; if (part === 'limb') return 'body'; const inn = (r) => x >= r.s[0] && y >= r.s[1] && x <= r.s[2] && y <= r.s[3]; if (inn(REG.mouth)) return 'mouth'; if (x > 1300 && inn(REG.head)) return 'head'; if (y > 1660 && inn(REG.hand)) return 'hand'; if (inn(REG.gum) && y > 1290 && x > 510 + (1720 - y) * 0.02) return 'gum'; return 'body'; };
export const toAtlas = (r, u, v) => { const R = REG[r === 'arm' ? 'body' : r], x = r === 'arm' ? MIRROR - u * SRC : u * SRC, y = (1 - v) * SRC; return [(R.d[0] + (x - R.s[0]) * R.k) / DST, (R.d[1] + (y - R.s[1]) * R.k) / DST]; };
