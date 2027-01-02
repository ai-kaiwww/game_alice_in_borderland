import { $t, ten } from '../core/lang.js';
import * as THREE from 'three';
import { G } from '../gfx/globals.js';
import { propMat } from '../gfx/matter.js';
import { Folk } from '../entities/folk.js';
import { stranger } from '../entities/person.js';
import { traitOf } from '../ai/mind.js';
import { mulberry } from '../core/util.js';
export const SUIT = { spade: ['♠', $t('Thể lực')], club: ['♣', $t('Đồng đội')], diamond: ['♦', $t('Trí tuệ')], heart: ['♥', $t('Tâm lý')] };
export const RANK = (n) => ({ 1: 'A', 11: 'J', 12: 'Q', 13: 'K' })[n] || String(n);
/**
 * Khuôn chung cho mọi trò: vào → phổ biến luật → chơi → thắng/thua → dọn dẹp.
 * Lớp con khai báo `static info` và viết setup(), begin(), tick(dt), clear(), bot(kiểu).
 */
export class Trial {
  constructor(host) { this.host = host; this.g = host.g; this.info = this.constructor.info; this.state = 'enter'; this.t = 0; this.folk = []; this.meshes = []; this.r = mulberry((Date.now() ^ (Math.random() * 1e9)) >>> 0); }
  /** Dựng một món đồ đấu trường (dùng chung lưới đã nung). */
  prop(name, x, z, ry = 0, y) { const m = new THREE.Mesh(this.g.city.pack[name].lods[0], propMat()); m.position.set(x, y ?? this.g.col.ground(x, z, 2, 0.1), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; m.layers.enable(1); this.g.scene.add(m); this.meshes.push(m); return m; }
  /** Rủ người sống sót gần đó vào chơi, thiếu thì có người lạ tới. */
  recruit(n) { const [x, z] = this.info.at, T = this.g.town.list.filter((f) => f.alive && (f.follow || Math.hypot(f.pos.x - x, f.pos.z - z) < 260)).sort((a, b) => b.follow - a.follow || Math.hypot(a.pos.x - x, a.pos.z - z) - Math.hypot(b.pos.x - x, b.pos.z - z)).slice(0, n); let k = 0; while (T.length < n) { const f = new Folk(this.g, 'x' + this.host.count + '_' + k, [ten('Bình'), ten('Tâm'), 'Khoa', 'Linh', ten('Tú'), ten('An Nhiên'), ten('Hải'), ten('Diệp')][k % 8], stranger(this.r), traitOf(this.r), x + 6, z + 6); f.guest = true; T.push(f); k++; } for (const f of T) { f.back = [f.pos.x, f.pos.z]; f.inTrial = true; f.talking = false; f.out = false; } this.folk = T; const all = [...T, { pos: this.g.player.pos }]; for (const f of T) f.crowd = all; return T; }
  /** Loại một người: Vành chiếu sáng, người ấy tan thành đốm sáng. */
  remove(f) { if (f.out) return; f.out = true; f.dying = 0.001; this.g.fx.strike(f.pos.x, f.pos.y, f.pos.z); this.g.sound('beam', f.pos); this.g.sound('gone', f.pos, 0.8); this.g.ui.toast($t`${f.name} đã tan đi.`, 3); this.g.ui.shade(0.35); }
  bodies(dt) { for (const f of this.folk) { if (f.dying) { f.dying += dt; f.body.gone = Math.min(1.1, Math.max(0, f.dying - 0.35) / 2.1); f.body.sad = 1; f.body.update(dt, 0); if (f.dying > 0.35 && f.dying < 2.5) this.g.fx.motes(f.pos, 3); if (f.dying > 2.8) { f.dying = 0; f.alive = false; f.body.root.visible = false; } } else if (f.alive) f.update(dt); } }
  end(win) { if (this.state !== 'play') return; this.state = win ? 'win' : 'lose'; this.t = 0; this.host.result(win); }
  dispose() { this.clear?.(); for (const m of this.meshes) m.removeFromParent(); for (const f of this.folk) { f.inTrial = false; f.crowd = null; f.goal = null; f.face = null; if (f.guest) f.dispose(); else if (f.alive) { f.wait = 2; if (!f.follow && f.back) { const [x, z] = f.back; f.home = [x, z]; if (Math.hypot(x - f.pos.x, z - f.pos.z) < 60) f.go(x, z, 1.5, 1.5); else f.away = [x, z]; } } } }
}
/** Quản lý đấu trường: đêm xuống thì sáng đèn, bàn đăng ký, hàng rào không cho ra, trao bài và cộng Hạn. */
export class Trials {
  constructor(g, list) { this.g = g; this.list = list; this.cur = null; this.count = 0; this.done = {}; this.desks = list.map((C) => { const i = C.info, grp = new THREE.Group(); const put = (n, x, z, ry) => { const m = new THREE.Mesh(g.city.pack[n].lods[0], propMat()); m.position.set(x, g.col.ground(x, z, 2, 0.1), z); m.rotation.y = ry; m.castShadow = m.receiveShadow = true; m.layers.enable(1); grp.add(m); return m; }; put('a_desk', i.desk[0], i.desk[1], i.desk[2]); g.col.box(i.desk[0], i.desk[1], 0.9, 0.9, 0, 1.1); const card = put({ club: 'card_c', heart: 'card_h', diamond: 'card_d' }[i.suit] || 'card', i.desk[0], i.desk[1], 0); card.position.y += 1.75; card.scale.setScalar(1.7); g.scene.add(grp); return { C, i, grp, card, x: i.desk[0], z: i.desk[1] }; }); }
  get busy() { return !!this.cur; }
  /** Hẹn làm một việc sau s giây (tính theo đồng hồ của game). */
  later(s, fn) { (this.wait ??= []).push({ t: s, fn }); }
  /** Bàn đăng ký gần người chơi, chỉ mở khi trời tối. */
  near(p) { if (this.cur) return null; for (const d of this.desks) if (Math.hypot(d.x - p.x, d.z - p.z) < 2.3) return d; return null; }
  open(d) { return this.g.sky.night && this.done[d.i.id] !== this.g.night; }
  enter(d) { if (this.cur || !this.open(d)) return; const g = this.g; g.save('trước trò'); this.count++; const T = (this.cur = new d.C(this)); this.desk = d; g.stats.trials = (g.stats.trials || 0) + 1; T.setup(); T.state = 'brief'; T.t = 0; g.sound('gong'); g.audio.mood = 'trial'; g.ui.brief(T.info, () => this.start()); g.input.unlock(); }
  start() { const T = this.cur; if (!T || T.state !== 'brief') return; T.state = 'play'; T.t = 0; this.g.ui.closeBrief(); T.begin(); }
  /** Đã vào thì không ra: vòng ngoài đẩy ngược lại. */
  fence(p, v) { const T = this.cur; if (!T || T.state !== 'play') return; if (T.fence) return T.fence(p, v); const [x, z] = T.info.at, R = T.info.R, dx = p.x - x, dz = p.z - z, d = Math.hypot(dx, dz); if (d > R) { p.x = x + dx / d * R; p.z = z + dz / d * R; const q = (v.x * dx + v.z * dz) / d; if (q > 0) { v.x -= dx / d * q; v.z -= dz / d * q; } if (!(this.warnT > 0)) { this.warnT = 4; this.g.ui.toast($t('Đã vào đấu trường thì không ra được nữa.'), 3); this.g.sound('warn'); } } }
  result(win) { const g = this.g, T = this.cur, i = T.info; g.audio.mood = g.sky.night ? 'night' : 'day'; this.done[i.id] = g.night; g.audio.tense = 0; for (const f of T.folk) if (!f.out) f.mind.see({ who: 'an', act: 'win', t: g.clock, to: null }); const n = i.rank + (T.bonus || 0); if (win) { g.vit.han += n; g.vit.cards.push(i.id); g.stats.wins = (g.stats.wins || 0) + 1; g.sound('win'); g.ui.card(i, $t`+${n} ngày Hạn`, () => this.close()); g.input.unlock(); } else { g.sound('lose'); this.close(); g.vanish('thua trò ' + i.name); } }
  close() { const T = this.cur; if (!T) return; T.dispose(); this.cur = null; this.g.ui.trial(null); if (T.state === 'win') this.g.save('sau trò'); }
  abort() { if (this.cur) { this.cur.dispose(); this.cur = null; this.g.ui.trial(null); } }
  update(dt) {
    const g = this.g, P = g.player.pos; this.warnT = Math.max(0, (this.warnT || 0) - dt); if (this.wait?.length) this.wait = this.wait.filter((q) => (q.t -= dt) > 0 || (q.fn(), false)); const T = this.cur; if (T) { T.t += dt; T.bodies(dt); if (T.state === 'play') T.tick(dt); }
    const A = G.uArena.value; this.desks.forEach((d, k) => { const on = this.open(d) || (T && this.desk === d) ? 1 : 0; d.k = (d.k || 0) + (on - (d.k || 0)) * Math.min(1, dt * 1.5); d.card.rotation.y += dt * 0.9; d.card.visible = d.k > 0.05 && !T; if (d.C.stage) { d.stage ??= d.C.stage(this); if (!T) { d.hid = false; d.stage.glow(d.k); } else if (!d.hid) { d.hid = true; for (const m of d.stage.meshes) m.visible = false; } } if (k < 4) A[k].set(d.i.at[0], d.i.at[1], 60, T ? 0 : d.k * 1.5); }); if (T) A[0].set(T.info.at[0], T.info.at[1], 60, T.light ?? 1);
  }
}
