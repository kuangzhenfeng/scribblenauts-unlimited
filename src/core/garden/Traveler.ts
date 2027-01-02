import { getEntry } from '@/core/data/dictionary/Dictionary';
import { has, move, type World } from './world';

// 跳跃速度只属于当前操作过程。切回创造者视角后，旅人仍会落地并带着装备驻留。
export class Traveler {
  private jump = 0;

  lift(w: World) {
    const hero = w.pieces[0];
    const gear = w.pieces.find(p => p.id === w.gear);
    const ride = w.pieces.find(p => p.id === w.ride);
    if (has(w, hero, 'flying') || gear && getEntry(gear.type)?.wearable?.effects?.includes('fly') || ride && has(w, ride, 'flying')) {
      hero.y = hero.y ? 0 : 2;
    } else {
      if (hero.y || this.jump) return false;
      this.jump = 6;
    }
    return true;
  }

  step(w: World, delta: number, dx: number, dz: number) {
    const hero = w.pieces[0];
    const dt = Math.min(delta / 1000, 0.08);
    if (dx || dz) {
      const speed = dt * (w.ride ? 7 : 4);
      const step = speed / Math.hypot(dx, dz);
      move(hero, hero.x + dx * step, hero.z + dz * step);
    }
    if (this.jump) {
      this.jump -= 14 * dt;
      hero.y = Math.max(0, hero.y + this.jump * dt);
      if (hero.y <= 0) this.jump = 0;
    }
    for (const p of w.pieces) {
      if (p.id === w.hand || p.id === w.ride || p.id === w.gear) {
        p.x = hero.x + (p.id === w.hand ? 0.65 : 0);
        p.z = hero.z;
        p.y = hero.y + (p.id === w.gear ? 1.36 : p.id === w.hand ? 0.63 : 0);
      }
    }
  }
}
