import { $t } from '../core/lang.js';
import * as THREE from 'three';
import { mulberry } from '../core/util.js';
import { ITEMS, DAY } from './vitals.js';
import { HALF } from '../world/layout.js';
/** Cỡ món đồ và nửa chiều cao (mét): lúc nằm ngoài phố và lúc cầm trong tay là một. */
const SIZE = { can: [1, 0.055], water: [1, 0.10], med: [0.70, 0.072], fuel: [0.60, 0.13] };
/** Đồ nhặt được: trên quầy và sàn tiệm bỏ hoang, trong khay máy bán nước, sau đuôi xe. Vài ngày sau có thể có thêm. */
export class Loot {
  constructor(g) { this.g = g; this.list = []; }
  /** Gọi trước khi lưới đồ vật được đóng gói. */
  place(city) {
    const r = mulberry(909), inst = city.inst, put = (k, x, y, z, src, o) => { const S = ITEMS[k].model, [s, m] = SIZE[k], ry = r() * 6.28, it = o?.m ? inst.add(S, 0, 0, 0, 0, s, 0xffffff, o.m) : inst.add(S, x, y, z, ry, s); this.list.push({ k, x, y, z, it, src, back: 0, c: [x, y + (o?.m ? 0 : m), z], s, mid: m, ...o }); }; const pick = () => { const q = r(); return q < 0.38 ? 'can' : q < 0.72 ? 'water' : q < 0.86 ? 'med' : 'fuel'; };
    const shut = (s) => (Math.abs(s.x - 121) < 6 && Math.abs(s.z + 200) < 6) || Math.max(Math.abs(s.x), Math.abs(s.z)) > HALF - 16; // sân kín hoặc ngoài rìa: không ai tới được
    for (const s of city.spots) if (r() < 0.62 && !shut(s)) put(pick(), s.x, s.y, s.z, 'tiệm');
    // ai đó dỡ đồ từ cốp xe xuống rồi bỏ lại sau đuôi xe
    for (const c of city.cars) if (c.kind !== 'bus' && c.y < 1 && r() < 0.42) { const s = Math.sin(c.ry), q = Math.cos(c.ry), d = c.L / 2 + 0.55, k = r() < 0.55 ? 'fuel' : pick(), e = (r() - 0.5) * 0.7, x = c.x - s * d + q * e, z = c.z - q * d - s * e; put(k, x, this.g.col.ground(x, z, c.y + 0.4, 0.05), z, 'xe'); }
    // chai nằm ngang trong khay dưới của máy bán nước; đứng lệch sang trái khay cho tay phải với vừa tầm
    for (const v of inst.sets.get('vending').items) { const a = Math.atan2(v.m[8], v.m[10]), s = Math.sin(a), q = Math.cos(a), at = (x, z) => [v.x + q * x + s * z, v.z - s * x + q * z], [cx, cz] = at(-0.10, 0.345), [bx, bz] = at(-0.10 - 0.10, 0.345), [sx, sz] = at(-0.34, 1.02), y = v.y + 0.282; _e.set(0, a, -Math.PI / 2, 'YXZ'); put('water', cx, y, cz, 'máy', { m: new THREE.Matrix4().compose(_p.set(bx, y, bz), _q.setFromEuler(_e), _s.set(1, 1, 1)), kind: 'khay', spot: [sx, sz, a + Math.PI], fy: v.y }); }
  }
  /** Vật gần tay nhất để nhặt. */
  near(p) { let b = null, bd = 1.75; for (const q of this.list) { if (!q.it.on) continue; const dx = q.x - p.x, dz = q.z - p.z; if (Math.abs(dx) > 1.8 || Math.abs(dz) > 1.8 || q.y < p.y - 0.6 || q.y > p.y + 2.1) continue; const d = Math.hypot(dx, dz); if (d < bd) { bd = d; b = q; } } return b && { item: b, label: b.src === 'máy' ? $t('Lấy chai nước trong máy') : $t('Nhặt ') + ITEMS[b.k].name.toLowerCase() }; }
  /** Lúc tay vừa nắm được món đồ. */
  take(t) { const g = this.g, q = t.item, day = g.day + g.sky.hour / 24; if (!q.it.on) return; q.it.on = false; q.back = day + 2.5 + Math.random() * (q.src === 'máy' ? 3 : 2); g.vit.bag[q.k]++; g.sound('pick'); g.ui.toast(`+1 ${ITEMS[q.k].name.toLowerCase()}`); g.stats.loot = (g.stats.loot || 0) + 1; return q; }
  tick(day) { for (const q of this.list) if (!q.it.on && q.back && day > q.back) q.it.on = true; }
  /** Khu còn nhiều đồ nhất quanh một điểm, để người sống sót chỉ đường. */
  rich(x, z) { const S = {}; for (const q of this.list) if (q.it.on) { const k = Math.round(q.x / 14) + ',' + Math.round(q.z / 14); (S[k] ??= { n: 0, x: 0, z: 0, k: {} }).n++; S[k].x += q.x; S[k].z += q.z; S[k].k[q.k] = (S[k].k[q.k] || 0) + 1; } return Object.values(S).map((s) => ({ x: s.x / s.n, z: s.z / s.n, n: s.n, k: Object.entries(s.k).sort((a, b) => b[1] - a[1])[0][0] })).map((s) => ({ ...s, d: Math.hypot(s.x - x, s.z - z) })).sort((a, b) => a.d - b.d).slice(0, 5); }
  save() { return this.list.map((q) => (q.it.on ? 0 : +q.back.toFixed(2))); } load(d) { if (!d || d.length !== this.list.length) return; d.forEach((b, i) => { this.list[i].it.on = !b; this.list[i].back = b; }); }
}
const _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(); export { DAY };
