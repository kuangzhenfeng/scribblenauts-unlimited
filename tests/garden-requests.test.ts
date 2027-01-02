import { describe, expect, it } from 'vitest';
import { advance, cycleMs, forecast, produce } from '@/core/garden/production';
import { families, fulfill, ready, requestGroup, requestPieces, requests, storageLimit, wishMet } from '@/core/garden/requests';
import { createWorld, distance, move, rebirth, spawn, startRun, type Piece } from '@/core/garden/world';
import { previewPlacement } from '@/core/garden/placement';

const touch = (a: Piece, b: Piece) => distance(a, b) < 1.3;

describe('山谷来信', () => {
  it('切换聚焦只改变展示，保留接通的组合，新动物优先去空闲的树旁', () => {
    const w = startRun(0, 38);
    const tree = spawn(w, 'tree', 1.8, 0)!;
    const spare = spawn(w, 'tree', 10, 0)!;
    const wand = spawn(w, 'wand', 0, 1)!;
    produce(w, touch, tree.id);
    w.village.delivered = 1;
    const milk = requests(w)[0].needs[0];
    expect(requestGroup(w, milk).crop).toBe(spare);
    const cow = spawn(w, 'cow', 11, 0)!;
    produce(w, touch, cow.id);
    expect(requestPieces(w)).toEqual(new Set([1, spare.id, cow.id]));
    w.village.selected = 1;
    expect(requestPieces(w)).toEqual(new Set([1, 2, tree.id, wand.id]));
    advance(w, 2 * cycleMs, touch);
    expect(w.village.stock[0].gift).toBe(1);
    expect(w.village.stock[1].material).toBe(2);
  });

  it('试摆、发现和重复拖动不入仓，首封只扣一次货，转生保留进度', () => {
    const w = startRun(0, 71);
    const at = { type: 'tree', x: 1.8, z: 0 };
    const preview = previewPlacement(w, at, touch)!;
    expect(preview.next.goods[0].amount).toBe(1);
    const tree = spawn(w, at.type, at.x, at.z)!;
    produce(w, touch, tree.id);
    produce(w, touch, tree.id);
    expect(w.village.stock[0].material).toBe(0);
    expect(fulfill(w, 0, 0)).toBeUndefined();
    advance(w, 3 * cycleMs, touch);
    expect(fulfill(w, 0, 0)?.coins).toBe(180n);
    expect(fulfill(w, 0, 0)).toBeUndefined();
    expect(w.village.stock[0].material).toBe(1);
    expect(w.village.residents).toEqual(['rabbit']);
    w.village.selected = 1;
    expect(rebirth(w).village).toEqual(w.village);
    expect(requests(rebirth(w))).toEqual(requests(w));
  });

  it('每类礼物都能靠实际进食和附近帮手完成，切换时保留库存，达标停工', () => {
    for (const [family, f] of families.entries()) {
      const w = createWorld(0, 11);
      const v = w.village;
      for (v.delivered = 2; v.delivered < 100; v.delivered++) {
        const index = requests(w).findIndex(r => !r.feast && r.needs[0].family === family && r.needs[0].item === 'gift');
        if (index > 0) { v.selected = index; break; }
      }
      expect(v.delivered).toBeLessThan(100);
      const order = requests(w)[v.selected];
      const crop = spawn(w, 'tree', 0, 0)!;
      const animal = spawn(w, f.producers[0], 1, 0)!;
      produce(w, touch, animal.id);
      const helper = spawn(w, f.helpers[0], 2, 0)!;
      const selected = v.selected;
      v.selected = 0;
      advance(w, 2 * cycleMs, touch);
      expect(v.stock[family]).toEqual({ material: 2, gift: 0 });
      v.selected = selected;
      expect(forecast(w, touch).goods[0].helper?.id).toBe(helper.id);
      expect(v.stock[family].gift).toBe(0);
      advance(w, 20 * cycleMs, touch);
      expect(ready(v, order)).toBe(true);
      expect(v.stock[family].gift).toBe(order.needs[0].amount);
      expect(v.stock[family].material).toBe(20 - order.needs[0].amount * 2);
      fulfill(w, v.delivered, selected);
      expect(v.souvenirs).toContain(f.guest);
      move(crop, 10, 10);
      expect(produce(w, touch).goods).toEqual([]);
    }
  });

  it('满仓且两头牛轮流进食时，离线不能跳过寒冷的牛', () => {
    const w = createWorld(0, 17);
    w.village.residents.push('penguin');
    w.village.delivered = 2;
    w.village.selected = 1;
    expect(requests(w)[1].needs[0]).toMatchObject({ family: 1, item: 'gift' });
    spawn(w, 'tree', 0, 0);
    const cold = spawn(w, 'cow', 1, 0, ['cold'])!;
    const plain = spawn(w, 'cow', -1, 0)!;
    produce(w, touch, cold.id);
    move(cold, 0, -2);
    move(plain, 0, 2);
    w.village.stock[1].material = storageLimit;
    const online = structuredClone(w);
    advance(w, 4 * cycleMs);
    advance(online, 4 * cycleMs, touch);
    expect(w.village.stock[1].gift).toBe(2);
    expect(w.village).toEqual(online.village);
  });

  it('聚会要求两种货物，额外心愿可以放弃或赚永久点', () => {
    const w = createWorld(0, 52);
    const v = w.village;
    v.delivered = 3;
    w.total = 5000n;
    w.stage = 2;
    const [gift, side] = requests(w)[0].needs;
    v.stock[gift.family].gift = gift.amount;
    expect(fulfill(w, 3, 0)).toBeUndefined();
    v.stock[side.family].material = side.amount;
    fulfill(w, 3, 0);
    expect(w.pending).toBe(1);
    const order = requests(w)[0];
    const n = order.needs[0];
    v.stock[n.family].material = n.amount;
    expect(ready(v, order)).toBe(true);
    expect(wishMet(w, order)).toBe(false);
    spawn(w, families[n.family].producers[0], 1, 0, [order.theme!]);
    fulfill(w, 4, 0);
    expect(w.points).toBe(1);
  });
});
