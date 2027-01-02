import { $t } from '../core/lang.js';
import { clamp } from '../core/util.js';
export const DAY = 900; // một ngày trong game = 900 giây thật
export const ITEMS = { can: { name: $t('Đồ hộp'), icon: 'can', food: 38, model: 'i_can' }, water: { name: $t('Chai nước'), icon: 'water', water: 42, model: 'i_water' }, med: { name: $t('Hộp thuốc'), icon: 'med', hp: 45, model: 'i_med' }, fuel: { name: $t('Dầu đèn'), icon: 'fuel', model: 'i_fuel' } };
/** Sức sống và Hạn. Hạn tính bằng số ngày còn lại, giảm liên tục theo giờ trong game. */
export class Vitals {
  constructor(g) { this.g = g; this.reset(); }
  reset() { this.hp = 100; this.food = 72; this.water = 66; this.han = 3; this.bag = { can: 1, water: 1, med: 0, fuel: 1 }; this.oil = 0.6; this.lamp = false; this.cards = []; this.warned = 0; this.flash = 0; }
  get power() { return clamp(Math.min(this.food, this.water) / 45, 0.25, 1); } get weak() { return this.food <= 0 || this.water <= 0 || this.hp < 22; }
  hurt(n, why) { if (this.g.god || this.g.player.dead || this.g.player.gone) return; this.hp -= n; this.flash = 1; this.why = why; if (this.hp <= 0) { this.hp = 0; this.g.fall(why); } }
  update(dt, sprint) {
    const d = dt / DAY; if (this.g.trials.busy) { this.flash = Math.max(0, this.flash - dt); return; } this.food = Math.max(0, this.food - d * 62 * (sprint ? 1.7 : 1)); this.water = Math.max(0, this.water - d * 88 * (sprint ? 1.9 : 1)); const z = (this.food <= 0) + (this.water <= 0); if (z) this.hurt(dt * 0.35 * z, this.water <= 0 ? $t('khát') : $t('đói')); else if (this.food > 45 && this.water > 45 && this.hp < 100) this.hp = Math.min(100, this.hp + dt * 0.22); this.flash = Math.max(0, this.flash - dt * 1.6);
    if (!this.g.god) this.han = Math.max(0, this.han - d); const w = this.han < 0.1 ? 3 : this.han < 0.4 ? 2 : this.han < 1 ? 1 : 0; if (w > this.warned) { this.warned = w; this.g.ui.toast(['', $t('Hạn còn dưới một ngày. Tối nay phải thắng một trò.'), $t('Vành đang rực lên. Tìm đấu trường ngay!'), $t('Hạn sắp hết!')][w], 5); this.g.sound('warn'); } if (w < this.warned) this.warned = w;
    if (this.lamp) { this.oil = Math.max(0, this.oil - dt / 420); if (this.oil <= 0) { if (this.bag.fuel > 0) { this.bag.fuel--; this.oil = 1; } else { this.lamp = false; this.g.ui.toast($t('Đèn cạn dầu.')); } } } if (this.han <= 0) this.g.expire();
  }
  use(k) { const I = ITEMS[k]; if (!(this.bag[k] > 0)) { this.g.ui.toast($t('Không còn ') + I.name.toLowerCase() + '.'); return false; } if (k === 'fuel') { if (this.oil > 0.9) return false; this.oil = 1; } if (I.hp && this.hp >= 99) { this.g.ui.toast($t('Bạn đang khoẻ.')); return false; } this.bag[k]--; if (I.food) this.food = Math.min(100, this.food + I.food); if (I.water) this.water = Math.min(100, this.water + I.water); if (I.hp) this.hp = Math.min(100, this.hp + I.hp); this.g.sound(k === 'water' ? 'drink' : k === 'can' ? 'eat' : 'pick'); this.g.ui.toast($t`Dùng ${I.name.toLowerCase()}`); return true; }
  save() { const { hp, food, water, han, bag, oil, cards } = this; return { hp, food, water, han, bag, oil, cards }; } load(d) { Object.assign(this, d); this.bag = { can: 0, water: 0, med: 0, fuel: 0, ...d.bag }; }
}
