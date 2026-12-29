// Đồng hồ ảo: khi V.on bật, thời gian chỉ trôi theo từng khung hình được dựng. Nạp trước mọi script của trang.
(() => {
  let sd = 7; window.__seed = (n) => (sd = n >>> 0); Math.random = () => { sd = (sd + 0x6d2b79f5) >>> 0; let t = sd; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const V = (window.V = { on: false, t: 0, q: new Map(), id: 1e6 }), pn = performance.now.bind(performance), dn = Date.now.bind(Date), st = window.setTimeout.bind(window), si = window.setInterval.bind(window), ct = window.clearTimeout.bind(window);
  performance.now = () => (V.on ? V.t : pn()); Date.now = () => (V.on ? 1.7e12 + Math.round(V.t) : dn());
  window.setTimeout = (f, ms = 0, ...a) => { if (!V.on) return st(f, ms, ...a); V.q.set(++V.id, { f: () => f(...a), at: V.t + ms }); return V.id; }; window.setInterval = (f, ms = 0, ...a) => { if (!V.on) return si(f, ms, ...a); V.q.set(++V.id, { f: () => f(...a), at: V.t + ms, ev: Math.max(1, ms) }); return V.id; };
  window.clearTimeout = window.clearInterval = (i) => { if (!V.q.delete(i)) ct(i); };
  V.step = (ms) => {
    V.t += ms; for (const [i, o] of [...V.q]) { if (!V.q.has(i)) continue; if (o.ev) { while (o.at <= V.t && V.q.has(i)) { o.at += o.ev; o.f(); } } else if (o.at <= V.t) { V.q.delete(i); o.f(); } }
    for (const a of document.getAnimations()) { if (a.__v === undefined) { a.pause(); a.__v = a.currentTime || 0; } a.__v += ms; const e = a.effect?.getComputedTiming().endTime ?? 1e9; if (a.__v >= e) { try { a.finish(); } catch { a.cancel(); } } else a.currentTime = a.__v; }
  };
})();
