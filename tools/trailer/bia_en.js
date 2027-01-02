// Ảnh bìa riêng cho loạt tiếng Anh: ban ngày, xanh ngọc, số tập to; loạt tiếng Việt là ban đêm, nền vàng. Nạp sau cùng.
(() => {
  const { g, P, v, pin, at, head } = D, S = D.shots, TOP = -0.34;
  const css = document.createElement('style'); css.textContent = `
    #be{position:absolute;inset:0;z-index:101;display:none;pointer-events:none;color:#fff;font-family:'Saira Condensed';font-weight:700}
    #be .k{position:absolute;inset:0;border:16px solid #12b5a6} #be .d{position:absolute;left:0;right:0;bottom:0;height:398px;background:#12b5a6}
    #be .e{position:absolute;left:40px;top:142px;padding:5px 18px 8px;background:#fff;color:#0b5f58;font-size:46px;line-height:1.1;letter-spacing:.05em}
    #be .n{position:absolute;left:36px;bottom:292px;display:flex;align-items:flex-end;gap:20px;line-height:.74;text-shadow:0 5px 0 #0b5f58} #be .n b{font-size:250px;letter-spacing:-.02em} #be .n span{font-size:124px;letter-spacing:.02em}
    #be .h{position:absolute;left:42px;right:30px;top:682px;font-size:68px;line-height:.98;letter-spacing:.01em;color:#fff} #be .h b{color:#083f3a}
    #be .v{position:absolute;right:40px;top:142px;font-size:58px;line-height:1.02;letter-spacing:.05em;text-shadow:0 2px 14px #0a3b4a99}`; document.head.append(css);
  const o = document.createElement('div'); o.id = 'be'; o.innerHTML = '<div class="d"></div><div class="k"></div><div class="v">VẮNG</div><div class="e">ENGLISH</div><div class="n"><span>PART</span><b></b></div><div class="h"></div>'; document.body.append(o);
  D.biaEN = (n, h) => { o.style.display = 'block'; o.querySelector('.n b').textContent = n; o.querySelector('.h').innerHTML = h; };
  const dat = (f, x, z, yaw, y = 0) => { f.pos.set(x, y, z); f.vel?.set(0, 0, 0); f.yaw = yaw; f.goal = null; f.face = null; f.think = 1e9; };
  /** Sân đấu chỉ mở ban đêm: vào sân lúc 21 giờ, xếp người xong mới đổi trời sang buổi sáng. */
  const sang = (h) => { D.h = h; g.sky.hour = h; g.night = 0; g.sky.apply(true); };
  // phần 1: ba người trong sân đèn lúc trời nắng, An đứng gần máy
  S.ce1 = { hour: 21, pre: 1.5, setup: async () => { await D.san({ round: 1, lit: [] }); D.X.forEach((f) => { f.alive = false; f.body.root.visible = false; }); D.expo = 1.0; g.ui.$('#trial').style.display = 'none'; D.an(20.25, 4.6, 0.1); dat(D.K, 19.40, 3.7, 0.25); dat(D.M, 21.12, 3.6, -0.2); sang(10.8); }, tick: () => { pin(); P.body.lookAt = v(21.6, 1.5, 11); at(D.K, head(P)); D.K.body.smile = 0.8; at(D.M, head(P)); D.biaEN('1', '<b>2</b> ARE SAFE.<br><b>3</b> OF US.'); D.on(v(20.25, 1.30, 8.35), v(20.25, 0.72, 4), 50); } };
  // phần 2: An và Khải bị buộc chung dây trên phao, kênh ban ngày
  const L1 = 189 - 0.5 * 5.1, Z = (r) => 56 - r * 2;
  S.ce2 = { hour: 21, pre: 1.5, setup: async () => { await D.kenh({ row: [3, 3], still: true, near: true, expo: 1.0 }); g.ui.$('#trial').style.display = 'none'; D.T.tint.visible = false; for (const e of D.T.pairs.slice(1)) for (const f of e.L) { f.alive = false; f.body.root.visible = false; } for (const r of D.T.ropes.slice(1)) r.hide(); P.put(L1 + 0.42, Z(3) + 0.1, TOP, 0.35); D.K.pos.set(L1 - 0.5, TOP, Z(3) + 0.05); sang(9.6); }, tick: () => { const K = D.K; pin(); K.goal = null; K.face = v(K.pos.x + 1.4, 0, K.pos.z + 4); K.body.smile = 1; at(K, head(P)); P.body.lookAt = v(P.pos.x + 1.6, 1.0, P.pos.z + 3); D.biaEN('2', 'TIED TO<br><b>A LIAR</b>'); D.on(v(L1 + 0.5, 1.15, Z(3) + 3.55), v(L1 - 0.02, 0.62, Z(3)), 52); } };
  // phần 3: năm người giống hệt nhau, đứng chữ V giữa quảng trường buổi sáng
  S.ce3 = { hour: 21, pre: 1.8, setup: async () => { await D.cong({ expo: 1.0 }); D.noAn = true; D.chuV(); g.ui.$('#trial').style.display = 'none'; sang(10.2); }, tick: () => { const c = v(95.02, 1.62, 101.6); pin(); D.nhin = () => c; for (const q of D.T.gate) q.f.body.blink = 2; D.biaEN('3', 'FIVE FACES.<br><b>ONE IS REAL.</b>'); D.on(c, v(95, 0.98, 97.4), 52); } };
  // phần 4: chiếc cân đo nỗi sợ lúc trời nắng, An chìm xuống ở gần, Khải bay lên phía sau
  S.ce4 = { hour: 21, pre: 1.8, setup: async () => { await D.can({ L: [], R: ['khai'], an: 'L', up: 1, tip: -1, expo: 1.0 }); for (const f of D.T.folk) if (f !== D.K) { f.alive = false; f.body.root.visible = false; } g.ui.$('#trial').style.display = 'none'; sang(10.2); }, tick: () => { const X = -404, Z = 178; pin(); P.yaw = -0.9; D.T.tip = -0.75; const c = v(X - 10.7, 1.35, Z + 4.5); P.body.lookAt = v(X - 9, 1.5, Z + 5.5); D.nhin = () => c; D.K.body.smile = 0.9; D.biaEN('4', 'FEAR MAKES<br><b>YOU HUMAN.</b>'); D.on(c, v(X, 0.35, Z - 0.45), 46); } };
})(); 0;
