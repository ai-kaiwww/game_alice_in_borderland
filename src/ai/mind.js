import { $t } from '../core/lang.js';
import { clamp } from '../core/util.js';
/**
 * Bộ não chung của mọi người sống sót: tính cách, độ tin từng người, trí nhớ có trọng số,
 * tin nghe được kèm nguồn và độ chắc, biết nói dối khi có lợi và biết nhận ra bị lừa.
 */
export const ACT = { // sức nặng đạo đức của từng việc: [đổi độ tin, độ nhớ]
  give: [0.22, 0.7], save: [0.42, 1], share: [0.12, 0.4], keep: [0.16, 0.6], yield: [0.18, 0.65], shove: [-0.26, 0.85], crowd: [-0.15, 0.55], break: [-0.34, 0.95], lie: [-0.38, 1], leave: [-0.12, 0.4], greet: [0.03, 0.1], win: [0.05, 0.3], accuse: [-0.20, 0.7],
};
const SAY = { give: $t('cho đồ ăn'), save: $t('cứu người'), share: $t('chỉ đường thật'), keep: $t('giữ lời hứa'), yield: $t('nhường chỗ'), shove: $t('xô người khác'), crowd: $t('chen vào làm tắt đèn'), break: $t('thất hứa'), lie: $t('nói dối'), leave: $t('bỏ đi giữa chừng'), win: $t('qua được một trò'), accuse: $t('chỉ nhầm người'), greet: $t('chào hỏi') };
export class Mind {
  /** trait: warm, honest, sharp, brave, greed trong khoảng 0..1 */
  constructor(id, name, trait) { this.id = id; this.name = name; this.trait = trait; this.rel = {}; this.mem = []; this.claims = []; this.told = {}; this.promise = null; }
  trust(id) { return this.rel[id] ?? (this.rel[id] = clamp(0.28 + this.trait.warm * 0.34 - this.trait.sharp * 0.08)); }
  bump(id, d) { const t = this.trust(id), k = d < 0 ? 0.7 + this.trait.sharp * 0.6 : 0.6 + this.trait.warm * 0.6; this.rel[id] = clamp(t + d * k * (d > 0 ? 1.15 - t : 0.35 + t)); return this.rel[id]; }
  /** Tận mắt thấy ai làm gì với ai. */
  see(ev) { if (ev.who === this.id) return; const [d, w] = ACT[ev.act]; const mine = ev.to === this.id ? 1.6 : 1; this.bump(ev.who, d * mine * (ev.to === this.id ? 1 : 0.55)); this.keep({ ...ev, src: this.id, conf: 1, w: w * mine }); if (ev.about !== undefined) this.check(ev); }
  keep(m) { const o = this.mem.find((q) => q.who === m.who && q.act === m.act && q.to === m.to); if (o) { o.n = (o.n || 1) + 1; o.t = m.t; o.w = Math.min(2.4, o.w + m.w * 0.4); o.conf = Math.max(o.conf, m.conf); if (m.conf === 1) o.src = m.src; } else this.mem.push(m); if (this.mem.length > 40) { this.mem.sort((a, b) => b.w * b.conf - a.w * a.conf); this.mem.length = 32; } }
  /** Nghe kể lại: tin bao nhiêu tuỳ vào độ tin người kể và sự tỉnh táo của mình. */
  hear(ev, from) { if (ev.who === this.id) { if (ACT[ev.act][0] < 0) this.bump(from, -0.05); return 0; } const c = clamp(this.trust(from) * (1.15 - this.trait.sharp * 0.35)) * (ev.conf ?? 1); if (c < 0.12) return c; this.bump(ev.who, ACT[ev.act][0] * c * 0.45); this.keep({ ...ev, src: from, conf: c, w: ACT[ev.act][1] * c }); return c; }
  /** Nhận một lời khẳng định (chỗ có đồ, đèn nào sáng, ai là phe nào…). */
  believe(topic, value, from, t = 0) { const c = clamp(this.trust(from) * 1.1 - this.trait.sharp * 0.12); this.claims = this.claims.filter((q) => !(q.topic === topic && q.from === from)); this.claims.push({ topic, value, from, conf: c, t }); return c; }
  /** Điều đang tin nhất về một chuyện: cộng độ chắc theo từng giá trị. */
  opinion(topic) { const s = {}; for (const c of this.claims) if (c.topic === topic) s[c.value] = 1 - (1 - (s[c.value] || 0)) * (1 - c.conf); const k = Object.keys(s).sort((a, b) => s[b] - s[a]); return k.length ? { value: k[0], conf: s[k[0]] - (s[k[1]] || 0) * 0.6 } : null; }
  /** Sự thật lộ ra: ai từng nói sai thì mất lòng tin, ai nói đúng thì được cộng. */
  learn(topic, truth, t = 0) { const out = []; for (const c of this.claims.filter((q) => q.topic === topic)) { if (String(c.value) === String(truth)) this.bump(c.from, 0.10); else { this.bump(c.from, -0.32); this.keep({ who: c.from, act: 'lie', to: this.id, t, src: this.id, conf: 1, w: 1.3 }); out.push(c.from); } } this.claims = this.claims.filter((q) => q.topic !== topic); return out; }
  check() {}
  /** Có nói dối người này không? stake: mình được lợi bao nhiêu nếu họ tin lời dối. */
  willLie(to, stake, r = Math.random) { const T = this.trait, p = clamp((1 - T.honest) * 0.75 + stake * T.greed * 0.6 - this.trust(to) * 0.75 - 0.08); return r() < p; }
  /** Chuyện đáng kể nhất về một người. */
  recall(who) { return this.mem.filter((m) => m.who === who).sort((a, b) => b.w * b.conf - a.w * a.conf)[0] || null; }
  /** Hai người đứng gần thì kể cho nhau nghe chuyện nặng ký nhất. */
  gossip(o, r = Math.random) { const c = this.mem.filter((m) => m.who !== o.id && m.who !== this.id && !(this.told[o.id + m.who + m.act] >= (m.n || 1))); if (!c.length) return null; c.sort((a, b) => b.w * b.conf - a.w * a.conf); let m = c[0]; this.told[o.id + m.who + m.act] = m.n || 1; if (this.trait.honest < 0.3 && r() < 0.3) m = { ...m, act: ACT[m.act][0] > 0 ? 'lie' : 'give' }; o.hear({ who: m.who, act: m.act, to: m.to, t: m.t, conf: m.conf * 0.85 }, this.id); return m; }
  tag() { const T = this.trait; return T.honest < 0.35 ? $t('khó đoán') : T.warm > 0.68 ? $t('ấm áp') : T.sharp > 0.68 ? $t('tỉnh táo') : T.brave > 0.7 ? $t('gan dạ') : T.greed > 0.6 ? $t('tính toán') : $t('dè dặt'); }
  save() { return { rel: this.rel, mem: this.mem, claims: this.claims, told: this.told }; } load(d) { if (d) Object.assign(this, d); return this; }
}
export const actText = (a) => SAY[a] || a;
export const traitOf = (r) => ({ warm: r.range(0.15, 0.95), honest: r.range(0.12, 0.98), sharp: r.range(0.15, 0.95), brave: r.range(0.15, 0.95), greed: r.range(0.1, 0.9) });
