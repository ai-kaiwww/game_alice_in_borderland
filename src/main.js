import * as speech from './entities/speech.js';
import { $t, LANG, isEN } from './core/lang.js';
document.documentElement.lang = LANG; if (isEN) document.title = 'VẮNG: City of Forty Cards';
import './style.css';
import * as THREE from 'three';
import { G, makeNoiseTexture } from './gfx/globals.js';
import { Pipeline, QUALITY } from './gfx/pipe.js';
import { Sky } from './gfx/sky.js';
import { CityLight } from './gfx/citylight.js';
import { FX } from './gfx/fx.js';
import { Skins } from './gfx/surface.js';
import { Input } from './core/input.js';
import { Sound } from './core/audio.js';
import { loadProps, loadPeople, loadMotion, loadOne } from './core/assets.js';
import { mulberry, clamp } from './core/util.js';
import { Colliders } from './world/solid.js';
import { City } from './world/city.js';
import { initPeople, addModel, Person, CAST, stranger } from './entities/person.js';
import { SelfShadow } from './gfx/selfshadow.js';
import { Ripple } from './gfx/ripple.js';
import { Loot } from './game/loot.js';
import { Game } from './game/game.js';
import { UI } from './ui/ui.js';

const cv = document.getElementById('c'), r = new THREE.WebGLRenderer({ canvas: cv, antialias: false, powerPreference: 'high-performance', stencil: false }); r.info.autoReset = false; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.outputColorSpace = THREE.LinearSRGBColorSpace; r.toneMapping = THREE.NoToneMapping;
const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.12, 14000), input = new Input(cv), ui = new UI(document.getElementById('ui')), audio = new Sound();
const app = (window.app = { r, scene, camera, input, ui, audio, last: 0, dead: false, held: false, tier: 'high', Person, CAST, stranger, addModel, loadOne, mulberry, speech }), tick = () => new Promise((f) => setTimeout(f));
const TIERS = ['low', 'medium', 'high', 'ultra'];
async function boot() {
  const T0 = performance.now(), lap = (app.lap = []), mark = (n) => lap.push(n + ' ' + Math.round(performance.now() - T0)); ui.load(0.03, $t('Đang đánh thức Kasumi…')); G.uNoise.value = makeNoiseTexture(); const skins = (app.skins = new Skins(r)), [pack, folk, moves] = await Promise.all([loadProps(), loadPeople(), loadMotion(), skins.small(), document.fonts.ready]); initPeople(folk, moves); mark('tệp');
  const sky = (app.sky = new Sky(scene, r)), pipe = (app.pipe = new Pipeline(r, scene, camera)), col = new Colliders(), city = (app.city = new City(scene, col, pack)); let loot; const gm = { col, city }; city.beforeBuild = () => { loot = new Loot(gm); loot.place(city); }; for (const k of city.build()) { ui.load(0.1 + k * 0.45, $t('Dựng thành phố…')); await tick(); } city.imp.r = r; city.imp.bake(); mark('thành phố'); sky.light = new CityLight(r, { list: city.masses });
  const self = (app.self = new SelfShadow(r)), fx = new FX(scene), rip = (app.rip = new Ripple(r, scene, camera)), game = (app.game = new Game({ r, scene, camera, input, ui, audio, sky, pipe, col, city, fx, loot })); loot.g = game; rip.patch = city.waterN; fx.rip = rip; pipe.under = (w, h) => rip.under(game.player, w, h); mark('người');
  app.setTier = (t) => { app.tier = t; const q = QUALITY[t]; pipe.setQuality(q); sky.sun.shadow.mapSize.set(q.shadow, q.shadow); sky.sun.shadow.map?.dispose(); sky.sun.shadow.map = null; sky.shadowExtent = 0; city.quality(q); if (sky.clouds.size(...q.cloud)) sky.apply(true); self.want(q.self ?? 1024); if (app.last) skins.want(q.tex); };
  app.step = (dt, draw = true) => { G.uTime.value += dt; if (skins.q.length) skins.step(app.dead ? 9 : 1); input.poll(dt); game.update(dt, input); game.view(dt); sky.update(dt * 0, game.state === 'menu' ? camera.position : game.player.pos, camera); pipe.fx.exposure = sky.exposure; G.uQ.value = 1 / Math.max(0.5, sky.exposure * 1.15); fx.update(dt, pipe.h); input.end(); if (draw) { city.update(camera, pipe.h); r.info.reset(); self.update([...Person.all], camera, G.uSunDir.value); rip.update(dt, game.player); pipe.render(); } };
  app.shot = (cam, look, fov = 55, hour, n = 2) => { game.state = 'menu'; game.cine = [new THREE.Vector3(...cam), new THREE.Vector3(...look)]; camera.fov = fov; camera.updateProjectionMatrix(); if (hour !== undefined) { sky.hour = hour; sky.apply(true); } pipe.cut(); for (let i = 0; i < n; i++) app.step(0.016); };
  ui.load(0.6, $t('Pha màu ánh sáng…')); await tick(); app.setTier('high'); await launch(game, fx, pipe); mark('giao shader'); await warm(game, sky, fx, pipe, city); mark('shader'); game.noSave = false; await calibrate(); mark('đo máy'); game.menu(); app.step(0.016); ui.load(1, ''); mark('xong'); skins.want(QUALITY[app.tier].tex);
  game.onTier = (t) => { if (t === 'auto') calibrate(); else { pipe.scale = 1; app.setTier(t); } }; addEventListener('resize', () => pipe.resize()); if (matchMedia('(pointer:coarse)').matches) { input.enableTouch(ui.root); }
  let prev = performance.now(), acc = 0, n = 0, slow = 0, idle = 0; const loop = (t) => { requestAnimationFrame(loop); if (app.dead || app.held) { prev = t; return; } const raw = t - prev; prev = t; app.step(clamp(raw / 1000, 0.001, 0.05)); app.last = t; if (document.hidden || raw > 200) return;
    // máy có thể đang bận lúc tải nên bị xếp mức thấp: đứng yên ở menu vài giây thì đo lại đúng một lần
    if (idle >= 0 && game.state === 'menu' && !game.cine && (idle += raw) > 4000) { idle = -1; if (game.opt.tier === 'auto' && TIERS.indexOf(app.tier) < 2) { calibrate(); app.step(0.001); prev = performance.now(); return; } }
    acc += raw; n++; if (raw > 20) slow++; if (n >= 50) { const avg = acc / n; adapt(avg, slow / n); acc = n = slow = 0; } }; requestAnimationFrame(loop);
}
/** Giao toàn bộ shader cho card dựng song song rồi mới vẽ thử: lần tải đầu tiên nhanh hơn nhiều, và thanh tải vẫn chạy trong lúc chờ. */
async function launch(game, fx, pipe) {
  const old = r.getRenderTarget(), fog = scene.fog, T = game.trials; for (const q of T.desks) q.stage ??= q.C.stage?.(T); fx.motes({ x: 20, y: 0, z: 20 }, 4); game.lampL.intensity = 20; r.setRenderTarget(pipe.rtScene); r.compile(scene, camera);
  // bản đổ bóng của từng vật
  const SIDE = { 0: 1, 1: 0, 2: 2 }, dep = new Map(), back = []; scene.fog = null; scene.traverse((o) => { if (!o.isMesh || !o.castShadow || Array.isArray(o.material)) return; const m = o.material; let d = o.customDepthMaterial; if (!d) { const k = m.uuid; d = dep.get(k); if (!d) { d = new THREE.MeshDepthMaterial(); d.side = m.shadowSide ?? SIDE[m.side]; if (m.alphaTest > 0) { d.map = m.map; d.alphaMap = m.alphaMap; d.alphaTest = m.alphaTest; } dep.set(k, d); } } back.push([o, m]); o.material = d; }); r.compile(scene, camera); for (const [o, m] of back) o.material = m; scene.fog = fog;
  // các lớp hậu kỳ
  const q = pipe.quad._mesh, qm = q.material; for (const k in pipe) if (pipe[k]?.isShaderMaterial) { q.material = pipe[k]; r.compile(q, camera); } q.material = qm; r.setRenderTarget(old);
  for (const P = r.info.programs, n = P.length; ;) { let left = 0; for (const p of P) if (!p.isReady()) left++; ui.load(0.6 + 0.3 * (1 - left / n), $t('Pha màu ánh sáng…')); if (!left) break; await new Promise((f) => setTimeout(f, 25)); }
  app.pre = r.info.programs.length;
}
/** Vẽ thử mọi thứ một lần (kể cả hiệu ứng hiếm) để shader sẵn sàng trước khi chơi. */
async function warm(game, sky, fx, pipe, city) {
  const P = [[[20, 1.7, 52], [20, 7, -30], 10], [[189, 2, 60], [189, 1, -60], 10], [[-262, 4, 58], [-268, 4, 38], 22]]; for (const [c, l, h] of P) { fx.strike(20, 0, 20); fx.motes({ x: 20, y: 0, z: 20 }, 4); game.lampL.intensity = 20; app.shot(c, l, 58, h); ui.load(0.9 + 0.03 * (P.findIndex((q) => q[0] === c) + 1), $t('Pha màu ánh sáng…')); await tick(); }
  // người đứng sát máy quay và bộ đồ nghề đấu trường cũng phải lên hình một lần, nếu không lần đầu gặp sẽ khựng
  const T = game.trials, d = T.desks[0], b = game.player.body, f = game.town.list[2]; for (const q of T.desks) q.stage ??= q.C.stage?.(T); T.cur = new d.C(T); T.cur.setup(); game.player.pos.set(20, 0, 3); f.pos.set(20.9, 0, 3); for (const q of [b, f.body]) { q.root.visible = true; q.near = 1; } b.root.position.set(20, 0, 3); f.body.root.position.set(20.9, 0, 3); const gone = b.u.uGone.value; b.u.uGone.value = 0.4; app.shot([20.4, 1.6, 5.4], [20.4, 1.2, 3], 50, 20); app.shot([20.4, 1.6, 5.4], [20.4, 1.2, 3], 50, 10); b.u.uGone.value = gone; T.abort(); await tick();
  for (const b of fx.rays) b.bt = Math.min(b.bt, 0.001); fx.lit = true; game.cine = null; void city; void pipe;
}
/** Đo máy bằng vài khung hình thật rồi chọn mức đồ họa. */
async function calibrate() {
  const g = app.game; if (g.opt.tier !== 'auto') return app.setTier(g.opt.tier); const gl = r.getContext(), px = new Uint8Array(4), test = () => { app.pipe.scale = 1; app.pipe.resize(); let b = 1e9; for (let i = 0; i < 7; i++) { const t = performance.now(); app.step(0.001); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); if (i > 2) b = Math.min(b, performance.now() - t); } return b; }; const st = g.state, cn = g.cine; g.state = 'menu'; g.cine = [new THREE.Vector3(20, 1.7, 52), new THREE.Vector3(20, 7, -30)]; app.setTier('high'); const h = test(); app.bench = { high: +h.toFixed(1) }; if (h < 6.2) { app.setTier('ultra'); const u = test(); app.bench.ultra = +u.toFixed(1); if (u > 11.5) app.setTier('high'); } else if (h > 16.4) { app.setTier('medium'); const m = test(); app.bench.medium = +m.toFixed(1); if (m > 15.5) app.setTier('low'); } g.state = st; g.cine = cn;
}
let hold = 0;
/** Độ phân giải tự co giãn: tụt khung hình thì giảm nhẹ, dư sức thì tăng lại dần. */
function adapt(avg, slow) { const p = app.pipe; if (hold > 0) { hold--; return; } if ((avg > 19.5 || slow > 0.12) && p.scale > 0.62) { p.scale = Math.max(0.6, p.scale - 0.1); p.resize(); hold = 3; } else if (avg < 17.2 && slow < 0.01 && p.scale < 1) { p.scale = Math.min(1, p.scale + 0.05); p.resize(); hold = 8; } else if (p.scale <= 0.66 && avg > 22 && app.game.opt.tier === 'auto') { const i = TIERS.indexOf(app.tier); if (i > 0) { p.scale = 1; app.setTier(TIERS[i - 1]); hold = 6; } } }
boot().catch((e) => { console.error(e); app.dead = String(e.stack || e); });
