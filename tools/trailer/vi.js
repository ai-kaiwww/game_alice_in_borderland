// Bản tiếng Việt có lồng tiếng của phần 1, 2 (nạp sau cùng): bỏ phụ đề gõ sẵn (trừ ba tiếng hô ở m24), chỉ hiện phụ đề chạy theo lời đọc ở phu.json.
(() => {
  const S = D.shots, css = document.createElement('style'); css.textContent = '#tt .c{font-size:43px;line-height:1.16}'; document.head.append(css);
  const real = D.sub; let inside = false; D.sub = (t, L) => { if (!inside) real(t, L); };
  for (const id in S) if (/^[km]\d\d$/.test(id) && id !== 'm24') { const f = S[id].tick; S[id].tick = (t, dt, d) => { inside = true; try { f(t, dt, d); } finally { inside = false; } const c = document.querySelector('#tt .c'), p = D.UI.$('#panel'), tren = id === 'k29' || id === 'm29'; c.style.bottom = tren ? 'auto' : ''; c.style.top = tren ? '7%' : ''; if (p) p.style.translate = tren ? '0 52px' : ''; real(t, D.phu?.[id] || []); }; } // cảnh lá bài: phụ đề lên trên để không đè tên lá
  { const f = D.rule, M = { 'đỡ tôi': [0.10, 'đỡ bạn'], 'Tôi không thấy': [2.36, 'Bạn không thấy'], 'nói dối': [3.38, 'nói dối'] }; D.rule = (t, L) => f(t, L.map(([a, h]) => { for (const k in M) if (h.includes(k)) return [M[k][0], h.replace(k, M[k][1])]; return [a, h]; })); } // luật ở m07: gọi người xem là «bạn», hiện theo lời đọc
  { const s0 = D.g.sound; D.g.sound = (n, ...a) => { if (n !== 'voice') s0.call(D.g, n, ...a); }; const a0 = D.g.audio.play; D.g.audio.play = (n, ...a) => { if (n !== 'voice') a0.call(D.g.audio, n, ...a); }; }
})(); 0;
