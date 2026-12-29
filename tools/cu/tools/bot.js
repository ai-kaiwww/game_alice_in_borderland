window.sim = async (id, opt={}) => {
  const g = app.game, P = g.player, I = app.input, M = g.missions; const log = []; app.held = true; g.god = opt.god ?? true; g.state = 'play'; I.locked = true; I.enabled = true;
  const H = g.hud, T0 = performance.now(); let t = 0, last = '', lastBig = ''; const L = (s) => log.push(t.toFixed(0) + 's ' + s);
  const flush = async () => { for (let i = 0; i < 12; i++) await null; };
  const obj0 = H.objective.bind(H), big0 = H.big.bind(H); H.objective = (h, s) => { const q = (h || '').replace(/<[^>]+>/g, '').replace(/\d+%/, '%'); if (q !== last) { last = q; if (q) L('OBJ ' + q); } obj0(h, s); }; H.big = (a, b, c, d) => { if (a && !/^[123]$/.test(a)) L('BIG ' + a + ' | ' + b); big0(a, b, c, d); };
  const step = async (n = 1) => { for (let i = 0; i < n; i++) { if (Math.random() < 0.3) I.press('use', true); g.update(1 / 30, I); if (i % 5 === 0) H.frame(1 / 30); I.end(); t += 1 / 30; await flush(); } };
  const ent = () => { const v = P.vehicle; return v; }; const to = (p) => { const v = ent(); if (v) { v.pos.set(p.x, Math.max(p.y, 0) + 0.6, p.z); v.vel.set(0, 0, 0); } else { P.pos.set(p.x, p.y + 0.3, p.z); P.vel.set(0, 0, 0); } };
  P.hp = 100; P.dead = false; if (P.vehicle) P.exit(true); if (id === 'taxi') { const V = g.vehicles[0].constructor; const v = new V(g, 'taxi', 0xffb020, 0, 0.6, 840, 0); P.enter(v); } M.start(id); await step(5); let fares = 0, stuck = 0;
  try { while (M.cur && t < (opt.max || 400)) {
    await step(6); const wp = g.markers.wp;
    if (id === 'm1' && !P.vehicle && /Hồng Hạc/.test(last)) P.enter(g.myCar);
    else if ((id === 'm2' || id === 'race2') && !P.vehicle) P.enter(g.myCar);
    else if (id === 'm3' && /Hạ lính/.test(last)) { const j = g.vehicles.find((v) => v.type === 'jet'); if (!P.vehicle) { await step(90); if (opt.fight) for (const n of g.guards) n.active && n.damage(999, P); P.enter(j); } }
    else if (id === 'm3' && /Cắt đuôi/.test(last)) { const v = P.vehicle; v.pos.set(rnd(-1800, 1800), 420, rnd(-1800, 1800)); await step(200); }
    else if (id === 'm4' && g.targets) { const q = g.targets.find((x) => !x.dead); if (q) { P.pos.set(q.pos.x, q.pos.y + 6, q.pos.z); await step(30); q.damage(500, P); } }
    else if (id === 'm6' && g.targets) { const b = g.targets[0]; if (!b.dead) { await step(20); b.damage(120, P); } }
    else if (id === 'taxi' && wp) { if (/Đưa/.test(last)) fares++; to(wp.pos); await step(10); if (fares >= 2 && /Đón/.test(last)) P.exit(true); }
    else if (wp && !g.cut) { if (id === 'm5' && /Giữ vị trí/.test(last)) { to(wp.pos); } else to(wp.pos); if (id === 'm2' || id === 'race2') await step(20); }
  } } catch (e) { L('EXC ' + e.stack); }
  await step(3); H.objective = obj0; H.big = big0; g.god = false; app.held = false; const F = M.failed; return [`${id}: cur=${M.cur} failed=${F} done=${!!g.stats.done[id]} cash=${g.cash} sim=${t.toFixed(0)}s real=${((performance.now() - T0) / 1000).toFixed(1)}s perStep=${((performance.now() - T0) / (t * 30)).toFixed(2)}ms guards=${g.guards.filter(n => n.active).length} veh=${g.vehicles.length}`, ...log].join('\n');
}; window.rnd = (a, b) => a + Math.random() * (b - a); 0;
