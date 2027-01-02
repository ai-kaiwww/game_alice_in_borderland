// Nạp ngay sau shots2.js: người thua tan thành đốm sáng ấm bay lên trời, thay cho cột sáng đỏ. Các cảnh cũ gọi D.beam, D.vanish như trước vẫn chạy.
(() => {
  const { g } = D, fx = g.fx, so = g.sound.bind(g), pl = g.audio.play.bind(g.audio);
  D.beams = []; D.beam = (x, z, w, at) => { const b = { x, z, w, at, y: g.col.ground(x, z, 2, 0.1), m: { visible: false } }; D.beams.push(b); return b; };
  D.beamTick = (t) => { for (const b of D.beams) { const a = t - b.at; if (b.w < 1 && a > 0 && a < 1.6) for (let i = 0; i < 3; i++) fx.motes(b, 3); } };
  D.vanish = (f) => { f.dying = 0.3; f.out = true; so('gone', f.pos, 2.0); }; fx.strike = () => {}; g.town.hide = 0.25;
  Object.defineProperty(D, 'ring', { get: () => 0, set() {} });
  g.sound = (n, p, v) => (n === 'beam' ? (p ? so('gone', p, (v ?? 1) * 1.2) : so('gong', null, (v ?? 1) * 1.4)) : so(n, p, v)); g.audio.play = (n, ...a) => pl(n === 'beam' ? 'gong' : n, ...a);
})(); 0;
