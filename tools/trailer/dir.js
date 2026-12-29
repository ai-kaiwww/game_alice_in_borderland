// Đạo diễn: chạy trong trang game, dựng từng khung bằng đồng hồ ảo (clock.js). Cảnh khai báo trong shots.js.
(() => {
  const A = app, g = A.game, P = g.player, I = A.input, sky = A.sky, cam = A.camera, UI = A.ui, V3 = P.pos.constructor, au = g.audio;
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, k) => a + (b - a) * k, sm = (x) => { x = cl(x); return x * x * (3 - 2 * x); }, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), v = (x, y, z) => new V3(x, y, z);
  const D = (window.D = { A, g, P, I, sky, cam, UI, cl, mix, sm, wrap, v, shots: {}, t: 0, actors: [], cine: null, fov: 50 });
  // ---------------------------------------------------------------- lớp chữ
  const css = document.createElement('style'); css.textContent = `#load{display:none!important} body.nohud #hud,body.nohud #toast,body.nohud #say,body.nohud #panel{display:none!important} body.noshade #shade{display:none!important}
    #ovl{position:absolute;inset:0;z-index:99;pointer-events:none;color:#f4f6ee} #ovl .bk{position:absolute;inset:0;background:#000;opacity:0} #ovl .fl{position:absolute;inset:0;background:#fff2ea;opacity:0}
    #ovl .cap{position:absolute;left:0;right:0;bottom:11.5%;text-align:center;font:500 2.55vw/1.2 'Saira Condensed';letter-spacing:.055em;text-shadow:0 .1vw 1.1vw rgba(0,0,0,.85),0 0 .25vw rgba(0,0,0,.6);opacity:0}
    #ovl .ti{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;opacity:0} #ovl .ti b{font:700 15.5vw/.92 'Saira Condensed';letter-spacing:.06em;margin-right:-.06em;text-shadow:0 .3vw 3vw rgba(0,0,0,.45)} #ovl .ti span{font:500 2.7vw/1.2 'Saira Condensed';letter-spacing:.30em;margin:1.3vw -.30em 0 0;text-shadow:0 .1vw 1.2vw rgba(0,0,0,.7)} #ovl .ti i{font:400 1.25vw/1.3 'Be Vietnam Pro';font-style:normal;opacity:0;margin-top:2.6vw;letter-spacing:.02em;text-shadow:0 .1vw 1vw rgba(0,0,0,.8)}
    #ovl .bar{position:absolute;left:0;right:0;height:0;background:#000} #ovl .bar.t{top:0} #ovl .bar.b{bottom:0}`; document.head.append(css);
  const o = document.createElement('div'); o.id = 'ovl'; o.innerHTML = '<div class="bk"></div><div class="cap"></div><div class="ti"><b></b><span></span><i></i></div><div class="fl"></div>'; document.body.append(o); const q = (s) => o.querySelector(s);
  D.black = (a) => (q('.bk').style.opacity = cl(a)); D.flash = (a) => (q('.fl').style.opacity = cl(a));
  D.cap = (a, t) => { const e = q('.cap'); if (t !== undefined && e.textContent !== t) e.textContent = t; e.style.opacity = cl(a); };
  /** Chữ hiện rồi tắt trong khoảng [từ, tới] giây của cảnh. */
  D.line = (t, a, b, s) => D.cap(Math.min(sm((t - a) / 0.35), sm((b - t) / 0.3)), s);
  D.title = (a, k, sub, web) => { const e = q('.ti'); e.children[0].textContent = 'VẮNG'; e.children[1].textContent = 'THÀNH PHỐ BỐN MƯƠI LÁ'; e.children[2].textContent = web || ''; e.style.opacity = cl(a); e.children[0].style.transform = `scale(${k})`; e.children[1].style.opacity = cl(sub); e.children[2].style.opacity = cl(web ? D.webk ?? 1 : 0); };
  // ---------------------------------------------------------------- máy quay
  /** Cảnh phong cảnh: không có An, bóng và cỏ bám theo máy quay. */
  D.view = (p, l, fov = 50) => { g.state = 'menu'; g.cine = [p, l]; D.cine = null; if (Math.abs(cam.fov - fov) > 1e-3) { cam.fov = fov; cam.updateProjectionMatrix(); } };
  /** Cảnh có người: An vẫn sống trong thế giới, chỉ máy quay là của đạo diễn. */
  D.on = (p, l, fov = 50) => { g.state = 'play'; g.cine = null; D.cine = [p, l]; D.fov = fov; };
  D.game = () => { g.state = 'play'; g.cine = null; D.cine = null; };
  const camera0 = P.camera.bind(P); P.camera = (dt, c) => {
    if (!D.cine) return camera0(dt, c); c.position.copy(D.cine[0]); if (D.upv) c.up.copy(D.upv); else c.up.set(0, 1, 0); c.lookAt(D.cine[1]); if (Math.abs(c.fov - D.fov) > 1e-3) { c.fov = D.fov; c.updateProjectionMatrix(); }
    P.look.set(Math.sin(P.yaw), -0.06, Math.cos(P.yaw)); if (!P.auto) P.cy = P.yaw; P.dist = c.position.distanceTo(P.pos); P.body.root.visible = !D.noAn; P.body.setLod(D.noAn ? 99 : P.dist); P.snap = true;
  };
  D.spl = (k, pts) => { const n = pts.length - 1, x = cl(k) * n, i = Math.min(n - 1, Math.floor(x)), f = x - i, G = (j) => pts[cl(j, 0, n)], a = G(i - 1), b = G(i), c = G(i + 1), d = G(i + 2), h = (s) => 0.5 * (2 * b[s] + (c[s] - a[s]) * f + (2 * a[s] - 5 * b[s] + 4 * c[s] - d[s]) * f * f + (3 * b[s] - a[s] - 3 * c[s] + d[s]) * f * f * f); return v(h(0), h(1), h(2)); };
  /** Điểm lệch (trái, lên, trước) so với một người đang quay mặt theo yaw. */
  D.rel = (p, yaw, side, up, fwd) => { const s = Math.sin(yaw), c = Math.cos(yaw); return v(p.x + c * side + s * fwd, p.y + up, p.z - s * side + c * fwd); };
  /** Máy quay cận mặt: cách dist mét, lệch góc a so với hướng mặt. */
  D.face = (f, dist, a, up = 0, fov = 26, drop = 0.03, off = 0) => { const b = f.body, p = f.pos, y = f.yaw, e = p.y + b.h, c = v(p.x + Math.sin(y + a) * dist, e + up, p.z + Math.cos(y + a) * dist), l = v(p.x + Math.sin(y) * 0.09, e - drop, p.z + Math.cos(y) * 0.09); const dx = l.x - c.x, dz = l.z - c.z, n = Math.hypot(dx, dz); l.x += -dz / n * off; l.z += dx / n * off; D.on(c, l, fov); };
  // ---------------------------------------------------------------- ống kính: lấy nét vào một điểm, hậu cảnh mờ dần; và độ phơi sáng riêng từng cảnh
  { const pipe = A.pipe, SM = pipe.mPre.constructor, RT = pipe.rtScene.constructor, m = new SM({ depthTest: false, depthWrite: false, uniforms: { tC: { value: null }, tD: { value: null }, px: { value: cam.position.clone() }, near: { value: 0.1 }, far: { value: 1 }, zf: { value: 1 }, k: { value: 0 }, mx: { value: 8 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 vU; uniform sampler2D tC,tD; uniform vec3 px; uniform float near,far,zf,k,mx; float lin(float d){ return near*far/(far-d*(far-near)); } float coc(float z){ return min(mx,k*abs(1./zf-1./z)); }
    void main(){ vec3 c=min(texture2D(tC,vU).rgb,vec3(9.)); float z=lin(texture2D(tD,vU).r),cs=coc(z),n=1.,r=1.; for(float a=0.;a<5000.;a+=2.39996323){ if(r>mx) break; vec2 t=vU+vec2(cos(a),sin(a))*px.xy*r; vec3 s=min(texture2D(tC,t).rgb,vec3(9.)); float sz=lin(texture2D(tD,t).r),ss=coc(sz); if(sz>z) ss=clamp(ss,0.,cs*2.); float m=smoothstep(r-.5,r+.5,ss); c+=mix(c/n,s,m); n+=1.; r+=1./r; } gl_FragColor=vec4(c/n,1.); }` });
    let rt = null; const pass0 = pipe.pass.bind(pipe); pipe.pass = (q, target) => { const d = D.dof; if (d && q === pipe.mPre) { if (!rt || rt.width !== pipe.ow || rt.height !== pipe.oh) { rt?.dispose(); const o = pipe.hist[0].texture; rt = new RT(pipe.ow, pipe.oh, { type: o.type, depthBuffer: false, magFilter: o.magFilter, minFilter: o.minFilter }); } const u = m.uniforms, z = -d.p.clone().applyMatrix4(cam.matrixWorldInverse).z; u.tC.value = pipe.hist[1].texture; u.tD.value = pipe.rtScene.depthTexture; u.px.value.set(1 / pipe.ow, 1 / pipe.oh, 0); u.near.value = cam.near; u.far.value = cam.far; u.zf.value = Math.max(0.2, z); u.k.value = d.k * pipe.oh; u.mx.value = (d.max ?? 0.0145) * pipe.oh; pass0(m, rt); q.uniforms.t.value = rt.texture; } if (d && q === pipe.mFinal) q.uniforms.t.value = rt.texture; pass0(q, target); }; }
  /** Mặt số trên vòng tay: tâm, hướng nhìn thẳng vào mặt số, chiều lên của chữ số. */
  D.watch = (f) => { const m = f.body.mesh, geo = f.body.geo[0], K = geo.attributes.aS, U = geo.attributes.uv; if (!D.wi) { D.wi = []; for (let i = 0; i < K.count; i++) if (Math.round(K.getX(i)) === 9) D.wi.push(i); } f.body.root.updateMatrixWorld(true); const c = v(0, 0, 0), hi = v(0, 0, 0), lo = v(0, 0, 0), rt = v(0, 0, 0), lf = v(0, 0, 0), q = v(0, 0, 0); let a = 0, b = 0, d = 0, e = 0; const g0 = m.geometry; m.geometry = geo; for (const i of D.wi) { q.fromBufferAttribute(geo.attributes.position, i); m.applyBoneTransform(i, q); q.applyMatrix4(m.matrixWorld); c.add(q); if (U.getY(i) > 0.5) { hi.add(q); a++; } else { lo.add(q); b++; } if (U.getX(i) > 0.5) { rt.add(q); d++; } else { lf.add(q); e++; } } m.geometry = g0; c.multiplyScalar(1 / D.wi.length); const up = hi.multiplyScalar(1 / a).sub(lo.multiplyScalar(1 / b)).normalize(), r = rt.multiplyScalar(1 / d).sub(lf.multiplyScalar(1 / e)).normalize(); return { c, up, r, n: r.clone().cross(up).normalize() }; };
  /** Quay cận mặt số: cách d mét, chếch xuống dưới và sang bên một chút. */
  D.wrist = (f, d, low = 0.25, side = 0.15, fov = 27, arm = 0.034) => { const w = D.watch(f), c = w.c.clone().addScaledVector(w.r, -arm), p = c.clone().addScaledVector(w.n, d).addScaledVector(w.up, -d * low).addScaledVector(w.r, d * side); D.upv = w.up; D.on(p, c, fov); D.focus(w.c, 0.010); };
  /** Lấy nét vào điểm p; k lớn thì nền mờ nhiều. */
  D.focus = (p, k = 0.03, max) => { D.dof = p ? { p, k, max } : null; };
  { const ap = sky.apply.bind(sky); sky.apply = (f) => { ap(f); sky.exposure *= D.expo ?? 1; }; }
  // ---------------------------------------------------------------- diễn viên
  D.clear = () => { D.actors = []; for (const f of g.town.list) { f.alive = false; f.inTrial = true; f.follow = false; f.goal = null; f.face = null; f.body.lookAt = null; f.body.root.visible = false; f.pos.set(-505, 0, -505 + g.town.list.indexOf(f)); } };
  D.act = (id, x, z, yaw, o = {}) => { const f = typeof id === 'string' ? g.town.get(id) : id; f.alive = true; f.out = false; f.dying = 0; f.body.gone = 0; f.body.u.uGone.value = 0; f.body.sad = 0; f.body.root.visible = true; f.pos.set(x, o.y ?? g.col.ground(x, z, o.from ?? 30, 0.2), z); f.vel.set(0, 0, 0); f.kick.set(0, 0, 0); f.yaw = yaw; f.goal = null; f.face = null; f.inTrial = true; D.actors.push(f); return f; };
  D.an = (x, z, yaw, y) => { P.put(x, z, y, yaw); P.auto = null; P.speed = 0; P.stam = 1; P.dead = false; P.gone = 0; };
  D.empty = (x, z, r) => { for (const f of g.town.list) if (!D.actors.includes(f) && Math.hypot(f.pos.x - x, f.pos.z - z) < r) { f.alive = false; f.body.root.visible = false; } };
  D.hour = (h, f = true) => { sky.hour = h; sky.apply(f); D.h = h; };
  D.press = (k) => I.press(k, true); D.hold = (k, on) => (on ? I.k.add(k) : I.k.delete(k));
  /** Quay máy quay của người chơi từ từ về một hướng, như đang rê chuột. */
  D.turn = (yaw, pitch, dt, k = 4) => { const a = 1 - Math.exp(-k * dt); P.cy += wrap(yaw - P.cy) * a; P.cp += (pitch - P.cp) * a; };
  // ---------------------------------------------------------------- trò Dưới Đèn
  /** Vào trò rồi tua nhanh (không vẽ) tới lúc cond đúng. */
  D.trial = async (cond, o = {}) => {
    g.night = o.night ?? 1; const T0 = g.trials; T0.done = {}; T0.cur && T0.abort(); T0.enter(T0.desks[0]); const T = T0.cur; D.T = T; if (o.brief) return T; UI.onKey?.(); UI.onKey = null; UI.close(); g.state = 'play'; for (let i = 0; i < (o.max ?? 14000) && !cond?.(T); i++) { if (T0.cur !== T) { D.err = 'trò kết thúc sớm'; break; } o.each?.(T, i); T.bot(o.kind ?? 'win'); if (i % 40 === 0) await null; await D.step(false); } return T;
  };
  // ---------------------------------------------------------------- vòng lặp
  const flush = async () => { for (let i = 0; i < 12; i++) await null; };
  D.step = async (draw = true) => { const dt = 1 / 60, S = D.S; V.step(1000 / 60); if (D.h !== null) sky.hour = D.h; if (D.live) S.tick?.(D.t, dt, D); for (const f of D.actors) if (!f.out && !(g.trials.cur && g.trials.cur.folk.includes(f))) { f.update(dt); } A.step(dt, draw); if (D.ring !== undefined) sky.ring = D.ring; D.after?.(D.t, dt); await flush(); if (D.live) D.t += dt; };
  D.begin = async (id, o) => {
    const S = (D.S = D.shots[id]); if (!S) return 'thiếu cảnh ' + id; A.dead = 'quay'; V.on = true; V.t = 1e5; D.live = false; D.ring = undefined; D.after = null; D.noAn = false; D.dof = null; D.upv = null; D.expo = 1; D.did = D.hit = D.up = 0; let h = 2166136261; for (const c of S.like || id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); __seed(h + (S.seed || 0));
    I.onUnlock = null; I.lock = () => {}; I.unlock = () => {}; g.noSave = true; g.god = true; g.opt.cam = 0; au.start = () => {}; clearInterval(au.timer); const setTier = A.setTier; setTier(o.tier); A.pipe.scale = o.scale ?? 1; A.pipe.resize();
    g.fresh(); V.q.clear(); UI.close(); UI.$('#panel').style.transform = ''; UI.$('#toast').replaceChildren(); UI.root.classList.remove('menu-on'); I.enabled = true; I.touch = false; I.k.clear(); g.goal = null; g.vit.han = S.han ?? 3; g.vit.food = 78; g.vit.water = 71; g.vit.hp = 100; g.vit.oil = 1; g.vit.lamp = !!S.lamp; g.lampP = D.bulb ??= g.lampP; g.lampP.color.set(0xffc887); g.lampP.distance = 7; g.lampP.decay = 1.6; Object.assign(g.vit.bag, { can: 2, water: 1, med: 1, fuel: 1, ...(S.bag || {}) }); D.clear(); D.hour(S.hour ?? 9.6);
    document.body.classList.toggle('nohud', !S.hud); document.body.classList.toggle('noshade', !S.shade); D.t = 0; await S.setup?.(D); if (S.lampNow) { g.lampL.intensity = 38; P.body.hold = 1; }
    A.pipe.cut(); D.live = true; const pre = Math.round((S.pre ?? 1) * 60), warm = Math.min(pre, S.warm ?? 44); D.t = -pre / 60; for (let i = 0; i < pre; i++) await D.step(i >= pre - warm); D.t = 0; await S.ready?.(D); return D.err || 'ok';
  };
  // ---------------------------------------------------------------- ghi âm đồng bộ: máy tính âm thanh dừng ở mỗi khung để game chạy đúng một bước
  D.audio0 = (frames) => {
    const C = (D.ctx = new OfflineAudioContext(2, Math.ceil((frames / 60 + 3) * 48000), 48000)); window.AudioContext = function () { return C; }; delete au.start; au.c = null; au.vol = 0.9; au.mus = 0; au.start(); clearInterval(au.timer); au.sfx.gain.value = D.S.sfx ?? 1; D.n = 0;
    // tiếng nền vào ngay ở đúng mức, không từ từ dâng lên ở đầu mỗi cảnh
    const a0 = Object.getPrototypeOf(au).ambience; let first = true; au.ambience = (...x) => { a0.apply(au, x); if (first) { first = false; const t = C.currentTime, gust = 0.85, [n, gr, sea, inn] = x, set = (N, w) => { N.gain.cancelScheduledValues(0); N.gain.setValueAtTime(w, t); }; set(au.wind.g, (0.05 + 0.03 * n) * gust * (inn ? 0.3 : 1)); set(au.leaf.g, 0.022 * gr * gust); set(au.bug.g, inn ? 0.004 : n > 0.6 ? 0.03 : 0.026 * gr * (1 - n)); set(au.sea.g, sea * 0.07); } }; g.at = 1;
    D.sus = C.suspend(0); C.startRendering().then((b) => (D.buf = b));
  };
  D.next = async (draw = true) => { await D.sus; await D.step(draw); D.n++; D.sus = D.ctx.suspend(D.n / 60); D.ctx.resume(); };
  D.wav = async () => { await D.sus; D.ctx.resume(); while (!D.buf) await new Promise((r) => requestAnimationFrame(r)); const L = D.buf.getChannelData(0), R = D.buf.getChannelData(1), w = new Int16Array(L.length * 2); for (let i = 0; i < L.length; i++) { w[i * 2] = cl(L[i], -1, 1) * 32767; w[i * 2 + 1] = cl(R[i], -1, 1) * 32767; } const u = new Uint8Array(w.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
})(); 0;
