import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { allEntries } from '@/core/data/dictionary/Dictionary';
import { approximate } from '@/core/ai/garden';
import { advance, cycleMs, forecast, produce, propagate } from '@/core/garden/production';
import { place, previewPlacement } from '@/core/garden/placement';
import { districts, milestones, regionAt, restoreDistricts } from '@/core/garden/valley';
import { cost, permanentCost, reward, specials, upgradeCost } from '@/core/garden/world';
import { adjectives, createWorld, credit, draw, free, migratePerks, move, noun, pick, range, rebirth, redraw, remove, spawn, split, startRun, type Piece } from '@/core/garden/world';

const touch = (a: Piece, b: Piece) => Math.abs(a.y - b.y) < 1 && Math.hypot(a.x - b.x, a.z - b.z) < 1.3;
const hour = 3600000;
function orchard() {
  const w = createWorld(0, 120);
  spawn(w, 'tree', 0, 0);
  spawn(w, 'sheep', 1, 0, ['hungry']);
  produce(w, touch);
  return w;
}

describe('立体绘本的 Blender 资产', () => {
  // 直接读取发布文件的 glTF 描述，防止脚本改完后漏导出网格或词条映射。
  function library(file: string) {
    const data = readFileSync('public/assets/garden/' + file + '.glb');
    expect(data.toString('ascii', 0, 4)).toBe('glTF');
    expect(data.readUInt32LE(8)).toBe(data.length);
    const end = 20 + data.readUInt32LE(12);
    const gltf = JSON.parse(data.toString('utf8', 20, end)) as {
      nodes: { name: string; mesh: number; extras: { words: string } }[];
      meshes: { primitives: { attributes: Record<string, number> }[] }[];
      accessors: { bufferView: number; byteOffset?: number; count: number; min: number[]; max: number[]; componentType: number }[];
      bufferViews: { byteOffset?: number; byteStride?: number }[];
    };
    return { ...gltf, binary: data.subarray(end + 8) };
  }

  it('所有内置造物都有独立着色网格，排除仅换色、平移、缩放或调整顶点顺序的重复模型', () => {
    const { nodes, meshes, accessors, bufferViews, binary } = library('figures');
    const lookup = new Map<string, number>();
    const shapes = new Map<string, string>();
    for (const node of nodes) {
      expect(node.extras.words).toBe(node.name);
      expect(lookup.has(node.name), node.name).toBe(false);
      lookup.set(node.name, node.mesh);
      const parts = meshes[node.mesh].primitives;
      expect(parts).toHaveLength(1);
      expect(parts[0].attributes).toHaveProperty('COLOR_0');
      const pos = accessors[parts[0].attributes.POSITION];
      expect(pos.componentType).toBe(5126);
      const view = bufferViews[pos.bufferView];
      const start = (view.byteOffset ?? 0) + (pos.byteOffset ?? 0);
      const extent = Math.max(...pos.max.map((high, axis) => high - pos.min[axis]));
      const points = new Set<string>();
      for (let i = 0; i < pos.count; i++) {
        const offset = start + i * (view.byteStride ?? 12);
        const point = pos.min.map((low, axis) => (binary.readFloatLE(offset + 4 * axis) - low) / extent);
        points.add(point.map(value => Math.round(value * 10000)).join(','));
      }
      const shape = [...points].sort().join(';');
      expect(shapes.get(shape), node.name).toBeUndefined();
      shapes.set(shape, node.name);
    }
    const required = [
      ...allEntries().map(entry => entry.id), ...Object.keys(specials), 'fleck', 'cloud',
      'crest-ice', 'crest-power', 'crest-burn', 'crest-moon', 'crest-rain', 'crest-grow', 'crest-wing', 'crest-copy',
    ];
    expect(required.filter(key => !lookup.has(key))).toEqual([]);
    expect(new Set(lookup.values()).size).toBe(nodes.length);
  });

  it('自由造物保留中英文中心名词的模型，能力由生产体系决定', () => {
    expect(approximate('闪电飞龙')).toMatchObject({ model: 'wyvern', kind: 'power' });
    expect(approximate('闪电巨龙')).toMatchObject({ model: 'dragon', kind: 'power' });
    expect(approximate('fire bicycle')).toMatchObject({ model: 'bicycle', kind: 'burn' });
  });

  it('桌面、地形、活动部件和各地的每个建设阶段均能单独控制', () => {
    const { nodes } = library('orchard');
    const layers = districts.flatMap((_, site) => milestones.map((_, i) => 'Site' + site + 'Tier' + (i + 1)));
    expect(nodes.map(node => node.name)).toEqual(expect.arrayContaining([
      'Desk', 'Ground', 'Orchard', 'Wheel', 'Rotor', 'Boat', ...layers,
    ]));
  });
});

describe('立体绘本的生产和成长', () => {
  it('全局、交互、个体分档定价，五级价格等于五次单买，永久范围共用递减曲线', () => {
    const w = createWorld(0, 51);
    expect([cost(0), upgradeCost('rain', 0), upgradeCost(0, 0), upgradeCost(1, 0), upgradeCost(2, 0)])
      .toEqual([45n, 120n, 180n, 360n, 900n]);
    for (const scope of [0, 1, 2, 'grow'] as const) {
      const sum = [3, 4, 5, 6, 7].reduce((total, level) => total + upgradeCost(scope, level), 0n);
      expect(upgradeCost(scope, 3, 5)).toBe(sum);
    }
    expect(upgradeCost(2, 0, 5)).toBe(702900n);
    expect(permanentCost(2, 0)).toBe(6);
    expect(range(w)).toBe(3);
    w.global[2] = 1;
    expect(range(w)).toBe(3.2);
    const first = range(w);
    w.permanent[2] = 1;
    expect(range(w) - first).toBeLessThan(first - 3);
    w.global[2] = 4;
    expect(range(w)).toBeCloseTo(3.714, 3);
    w.global[2] = 100;
    expect(range(w)).toBeLessThan(5);
    credit(w, 99n);
    expect(reward(w)).toBe(0);
    credit(w, 1n);
    expect(reward(w)).toBe(3);
  });
  it('电力同时受电源和机器约束，范围扩张不会重复计费，引爆不能额外充电', () => {
    const w = createWorld(0, 42);
    w.global[2] = 3;
    for (let i = 0; i < 5; i++) {
      spawn(w, 'generator', i * 0.1, 0);
      spawn(w, 'lightning', 0, 0);
    }
    const first = produce(w, touch);
    expect(first.links).toHaveLength(5);
    expect(first.earned - first.bonus).toBe(20n);
    expect(w.charge).toBe(2);
    w.energy = 4;
    expect(produce(w, touch, undefined, true).earned).toBe(160n);
    expect(w.charge).toBe(2);
    expect([produce(w).earned, produce(w).earned, produce(w).earned]).toEqual([20n, 20n, 100n]);
    expect(w.charge).toBe(0);
  });
  it('优先就近供水，提升供给后远处的树才得到灌溉，接收量也受限', () => {
    const w = createWorld(0, 3);
    const water = spawn(w, 'water', 0, 0)!;
    const far = spawn(w, 'tree', 1.2, 0)!;
    const near = spawn(w, 'tree', -0.3, 0)!;
    const first = produce(w, touch);
    expect(first.route).toEqual([water.id, near.id]);
    water.level = 8;
    const second = produce(w, touch);
    expect(second.route).toContain(far.id);
    expect(second.earned).toBe(2n);
    spawn(w, 'water', 0.1, 0);
    expect(produce(w, touch).earned).toBe(2n);
  });
  it('范围一级能重新接通 3.1 距离的已知组合，重复搬动不会再发钱', () => {
    const w = orchard();
    const sheep = w.pieces[2];
    move(sheep, 0, -3.1);
    expect(produce(w, touch).earned).toBe(0n);
    const trial = forecast(w, touch, copy => copy.global[2]++);
    expect(trial.income).toBe(3n);
    w.global[2]++;
    expect(produce(w, touch, sheep.id).earned).toBe(0n);
    expect(produce(w, touch).earned).toBe(trial.income);
    expect(produce(w, touch, sheep.id).earned).toBe(0n);
  });
  it('进食放电只使用吃到的份数，雷暴跨区按实际电量催熟', () => {
    const w = orchard();
    w.pieces[2].count = 500n;
    w.buffs.spark = 1;
    spawn(w, 'generator', 1, 0)!.level = 99;
    expect(produce(w, touch).income).toBe(14n);
    const surge = createWorld(0, 33);
    surge.buffs.storm = 1;
    surge.charge = 7;
    spawn(surge, 'lightning', 0, 0);
    spawn(surge, 'generator', 0, 0);
    spawn(surge, 'tree', 12, 2)!.level = 99;
    spawn(surge, 'tree', 14, 5);
    expect(produce(surge, touch).income).toBe((4n + 8n) * 5n);
  });
  it('原件的等级和魔杖的数量均不增加同一原件的复制次数', () => {
    const w = createWorld(0, 7);
    w.buffs.inherit = 1;
    w.tick = 71;
    spawn(w, 'tree', 0, 0)!.level = 20;
    spawn(w, 'wand', 1, 0)!.level = 20;
    spawn(w, 'wand', -1, 0)!.level = 20;
    expect(produce(w, touch).income).toBe(1n);
    expect(w.pieces.filter(p => p.type === 'tree' && !p.cost)).toMatchObject([{ count: 1n, level: 20 }]);
  });
  it('通电复制魔法源使用独立周期，普通造物仍享受通电加速', () => {
    const w = createWorld(0, 21);
    spawn(w, 'wand', 0, 0);
    spawn(w, 'wand', 0.1, 0);
    spawn(w, 'generator', 0.3, 0);
    spawn(w, 'lightning', 1, 0);
    w.tick = 35;
    produce(w, touch);
    expect(w.pieces.filter(p => p.kind === 'copy')).toHaveLength(2);
    expect(w.pieces.filter(p => p.kind === 'motor')).toHaveLength(2);
    w.tick = 719;
    produce(w, touch);
    expect(w.pieces.filter(p => p.kind === 'copy')).toHaveLength(3);
  });
  it('本地化动态交互按供需分配，不叠加重复的内置交互', () => {
    const w = createWorld(0, 42);
    spawn(w, 'lightning', 0, 0);
    for (let i = 0; i < 4; i++) spawn(w, 'generator', i * 0.1, 0);
    w.rules.push({ from: 'lightning', to: 'generator', path: 'power', name: '通电' });
    expect(produce(w, touch).income).toBe(4n);
    w.rules[0].path = 'rain';
    expect(produce(w, touch).income).toBe(7n);
    expect(produce(w).income).toBe(7n);
  });
  it('魔杖不能无电自复制，普通复制有吞吐上限，火焰不会重复加热同一份材料', () => {
    const w = createWorld(0, 10);
    spawn(w, 'wand', 0, 0);
    const second = spawn(w, 'wand', 0, 0)!;
    advance(w, 144 * cycleMs, touch);
    expect(w.pieces).toHaveLength(3);
    expect(w.total).toBe(0n);
    remove(w, second);
    for (let i = 0; i < 5; i++) spawn(w, 'tree', 0, 0);
    w.tick = 215;
    const magic = produce(w, touch);
    expect(magic.earned - magic.bonus).toBe(2n);
    expect(w.pieces.filter(p => p.kind === 'grow' && !p.cost)).toHaveLength(2);
    const heat = createWorld(0, 10);
    spawn(heat, 'fire', 0, 0);
    spawn(heat, 'fire', 0, 0);
    spawn(heat, 'water', 0, 0);
    produce(heat, touch);
    expect(produce(heat).earned).toBe(2n);
  });
  it('集市只接受同一棵树实际喂饱的不同物种，第三次装货只加成该条生产线', () => {
    const w = createWorld(0, 31);
    const tree = spawn(w, 'tree', 0, 0)!;
    spawn(w, 'sheep', 1, 0);
    spawn(w, 'dog', -1, 0);
    spawn(w, 'lightning', 7, 6);
    spawn(w, 'generator', 8, 6);
    w.shipping = { order: 'market', loads: {} };
    produce(w, touch);
    expect(w.shipping.loads.market).toBeUndefined();
    tree.level = 3;
    produce(w, touch);
    produce(w, touch);
    const snapshot = structuredClone(w);
    expect(forecast(w, touch).delivery).toBe('market');
    expect(w).toEqual(snapshot);
    produce(w, touch, tree.id);
    expect(w.shipping.loads.market).toBe(2);
    const b = produce(w, touch);
    expect(b.delivery).toBe('market');
    expect(b.chains.map(chain => chain.income)).toEqual([36n, 4n]);
    expect(b.earned).toBe(40n);
    expect(rebirth(w).shipping).toBeUndefined();
  });
  it('星火订单要求四种交互连成一条线，换单和离线保留各自进度', () => {
    const w = createWorld(0, 14);
    for (const type of ['fire', 'water', 'tree', 'wand']) spawn(w, type, 0, 0);
    const bolt = spawn(w, 'lightning', 8, 0)!;
    const motor = spawn(w, 'generator', 9, 0)!;
    w.shipping = { order: 'works', loads: { canal: 2 } };
    produce(w, touch);
    expect(w.shipping.loads.works).toBeUndefined();
    move(bolt, 1, 0);
    move(motor, 0.7, 0);
    // 先在线发现发电机催熟果树和五体系连锁，再比较离线的自动生产。
    w.charge = 7;
    produce(w, touch);
    expect(w.shipping.loads.works).toBe(1);
    w.shipping.order = 'canal';
    produce(w, touch);
    expect(w.shipping.loads).toEqual({ canal: 2, works: 1 });
    w.shipping.order = 'works';
    const offline = structuredClone(w);
    advance(offline, cycleMs * 71);
    advance(w, cycleMs * 71, touch);
    expect(offline).toEqual(w);
    expect(w.shipping.loads.works).toBe(72);
  });
  it('旧书页接入三个新地标，旅人和手写造物可以到达两侧边界', () => {
    expect(restoreDistricts([3, 9, 36])).toEqual([3, 9, 36, 0, 0, 0]);
    const w = startRun(0, 19);
    move(w.pieces[0], -32, 25);
    expect(w.pieces[0]).toMatchObject({ x: -24, z: 15 });
    const item = place(w, { type: 'tree', x: 31, z: -27, words: ['fast'] }, touch);
    expect(item).toMatchObject({ x: 24, z: -15, words: ['fast'] });
    expect(districts.map(regionAt)).toEqual([0, 1, 2, 3, 4, 5]);
  });
  it('雪泉只远送已发现的果实，撤掉灌溉就停止输送', () => {
    const w = createWorld(0, 77);
    const water = spawn(w, 'water', -16, -8)!;
    const tree = spawn(w, 'tree', -15, -8)!;
    const sheep = spawn(w, 'sheep', 2, 3)!;
    expect(produce(w, touch).activeSites).toEqual([3]);
    move(sheep, -14, -8);
    produce(w, touch);
    move(sheep, 2, 3);
    w.shipping = { order: 'canal', loads: {} };
    const shipment = produce(w, touch);
    expect(shipment.activeSites).toEqual([3, 1]);
    expect(shipment.chains[0].ids).toEqual([water.id, tree.id, sheep.id]);
    expect(shipment.earned).toEqual((2n + 2n + 8n) * 2n);
    remove(w, water);
    expect(produce(w, touch).earned).toBe(0n);
    expect(w.activeSites).toEqual([]);
    expect(w.shipping.loads.canal).toBe(1);
  });
  it('赤岩每轮蓄两格，驻留只翻倍所在地区的对应生产', () => {
    const w = createWorld(0, 33);
    spawn(w, 'fire', 16, -8);
    spawn(w, 'water', 17, -8);
    spawn(w, 'lightning', 5.6, -1);
    spawn(w, 'generator', 4.6, -1);
    const start = produce(w, touch);
    expect(start.earned - start.bonus).toBe(12n);
    expect(w.energy).toBe(2);
    move(w.pieces[0], 16, -7);
    expect(produce(w).earned).toBe(16n);
    expect(w.energy).toBe(4);
    move(w.pieces[0], 5, -2);
    expect(produce(w).earned).toBe(20n);
  });
  it('星晶花园的魔杖每 36 轮复制一次，通电缩短到 18 轮，复制品独立且不占容量', () => {
    for (const powered of [false, true]) {
      const w = createWorld(0, 88);
      spawn(w, 'wand', 11, 10);
      const tree = spawn(w, 'tree', 12, 10)!;
      if (powered) {
        spawn(w, 'generator', 9, 10);
        spawn(w, 'lightning', 8, 10);
      }
      const slots = free(w);
      produce(w, touch);
      w.tick = powered ? 16 : 34;
      produce(w);
      expect(w.pieces.filter(p => p.kind === 'grow')).toHaveLength(1);
      produce(w);
      expect(free(w)).toBe(slots);
      remove(w, tree);
      expect(w.pieces.find(p => p.kind === 'grow')).toMatchObject({ cost: 0, count: 1n });
    }
  });
  it('六地同轮生产使丰收升至十五倍，远区断开回到五倍，整段离线结算一致', () => {
    const w = createWorld(0, 121);
    w.global[0] = 1;
    const pairs = [['tree', 'sheep'], ['sheep', 'tree'], ['generator', 'lightning'],
      ['water', 'tree'], ['fire', 'water'], ['wand', 'tree']];
    for (const [i, site] of districts.entries()) {
      spawn(w, pairs[i][0], site.x, site.z);
      spawn(w, pairs[i][1], site.x + 1, site.z);
    }
    produce(w, touch);
    const base = produce(w, touch);
    const full = produce(w, touch);
    expect(full.earned).toBe(base.earned * 15n);
    expect(w.activeSites.sort()).toEqual([0, 1, 2, 3, 4, 5]);
    const offline = structuredClone(w);
    advance(w, cycleMs * 323, touch);
    advance(offline, cycleMs * 323);
    expect(offline).toEqual(w);
    remove(w, w.pieces.find(p => p.type === 'fire')!);
    const partial = produce(w, touch);
    expect(partial.festival).toBe(true);
    expect(w.activeSites).toHaveLength(5);
    expect(partial.multiplier).toBe(10n);
  });
  it('试摆不写入世界，预览与实际落点、即时发现和下一轮生产相符', () => {
    const w = startRun(0, 23);
    const before = structuredClone(w);
    const at = { type: 'tree', x: 0.65, z: 0 };
    const preview = previewPlacement(w, at, touch)!;
    expect(w).toEqual(before);
    const tree = place(w, at, touch)!;
    expect(tree).toEqual(preview.ghost);
    expect(produce(w, touch, tree.id).earned).toBe(preview.immediate.earned);
    expect(produce(w, touch).earned).toBe(preview.chain!.income);
    const snapshot = structuredClone(w);
    expect(previewPlacement(w, { id: tree.id, x: 7, z: -4 }, touch)!.next.earned).toBe(0n);
    expect(w).toEqual(snapshot);
  });
  it('预估强化按独立连锁计价，合计与实收吻合，预览不消耗待选', () => {
    const w = orchard();
    spawn(w, 'generator', 7, 0);
    spawn(w, 'lightning', 6, 0);
    credit(w, 100n);
    draw(w);
    const before = structuredClone(w);
    const preview = forecast(w, touch, draft => pick(draft, 0));
    expect(w).toEqual(before);
    expect(preview.chains.map(c => c.income)).toEqual([6n, 8n]);
    pick(w, 0);
    expect(preview.earned).toEqual(produce(w, touch).earned);
    expect(preview.chains.reduce((n, c) => n + c.income, preview.bonus)).toEqual(preview.earned);
  });
  it('三地连续运转触发丰收，建设按自动轮次增长，离线一致且转生重建', () => {
    // 初始小羊也够得到牧场旁的果树，不能抢走牧场唯一的果子。
    const w = startRun(0, 19);
    spawn(w, 'tree', -3.6, 0);
    spawn(w, 'sheep', -2.5, 0);
    spawn(w, 'tree', 1.6, 2.6);
    spawn(w, 'sheep', 2.3, 3.5);
    spawn(w, 'lightning', 4.6, -1.6);
    const motor = spawn(w, 'generator', 5.7, -1.6)!;
    produce(w, touch);
    const normal = produce(w, touch);
    expect(normal.festival).toBe(false);
    const festival = produce(w, touch);
    expect(festival.earned).toBe(normal.earned * 5n);
    expect(festival.activeSites.sort()).toEqual([0, 1, 2]);
    expect(w.districts).toEqual([3, 3, 3, 0, 0, 0]);
    const offline = structuredClone(w);
    advance(w, 33 * cycleMs, touch);
    advance(offline, 33 * cycleMs);
    expect(offline).toEqual(w);
    expect(w.districts).toEqual([36, 36, 36, 0, 0, 0]);
    expect(w.activeSites).toEqual([0, 1, 2]);
    expect(w.festivals).toBe(5);
    produce(w, touch, undefined, true);
    expect(w.streak).toBe(4);
    motor.x = 0;
    expect(produce(w, touch).festival).toBe(false);
    expect(w.activeSites).toEqual([0, 1]);
    expect(w.streak).toBe(0);
    expect(rebirth(w).districts).toEqual([0, 0, 0, 0, 0, 0]);
  });
  it('开局羊不占容量，挑战不额外发强化，蓄力可主动结算且不推进时间', () => {
    const w = startRun(0, 1);
    expect(free(w)).toBe(10);
    const tree = spawn(w, 'tree', 1.8, 0)!;
    const first = produce(w, touch, tree.id);
    expect(first.completed).toEqual(['orchard']);
    expect(w.pending).toBe(0);
    expect(first.earned - first.bonus).toBe(3n);
    const offline = structuredClone(w);
    advance(w, cycleMs * 4, touch);
    advance(offline, cycleMs * 4);
    expect(w).toEqual(offline);
    const burst = produce(w, touch, undefined, true);
    expect(burst.earned).toBe(24n);
    expect(burst.completed).toEqual(['burst']);
    expect(w.tick).toBe(4);
    expect(w.energy).toBe(0);
    expect(produce(w, touch, undefined, true).earned).toBe(0n);
    expect(rebirth(w).goals).toEqual([]);
  });
  it('相隔两地的电力和果园分开计价，接入灌溉后只有果园翻倍', () => {
    const w = orchard();
    spawn(w, 'lightning', 6, 0);
    spawn(w, 'generator', 7, 0);
    expect(produce(w, touch).multiplier).toBe(1n);
    expect(produce(w).earned).toBe(7n);
    spawn(w, 'water', -1, 0);
    expect(produce(w, touch).multiplier).toBe(2n);
    expect(produce(w).earned).toBe(18n);
    expect(w.goals).not.toContain('chain');
  });
  it('中英文词条和单独形容词', () => {
    expect(noun('苹果树')?.type).toBe('tree');
    expect(noun('hungry sheep')?.words).toContain('hungry');
    expect(adjectives('带电的')).toContain('electrified');
  });
  it('先发生真实接触，随后按水平距离供电，拖动不重复结算', () => {
    const w = createWorld(0, 1);
    const sheep = spawn(w, 'sheep', 0, 0, ['flying', 'electrified'])!;
    spawn(w, 'generator', 1, 0);
    expect(produce(w, touch).earned).toBe(0n);
    sheep.y = 0;
    expect(produce(w, touch, sheep.id).earned).toBeGreaterThan(0n);
    expect(produce(w, touch, sheep.id).earned).toBe(0n);
    sheep.y = 2;
    expect(produce(w).earned).toBe(4n);
    sheep.x = -5;
    expect(produce(w).earned).toBe(0n);
  });
  it('水结冰复制后回收只返还一次', () => {
    const w = createWorld(0, 12);
    const water = spawn(w, 'water', 0, 0)!;
    spawn(w, 'stone', 1, 0, ['cold']);
    produce(w, touch);
    expect(water.type).toBe('ice');
    propagate(w, water, 4n);
    const copy = split(w, w.pieces.at(-1)!);
    expect(free(w)).toBe(8);
    remove(w, water); remove(w, water); remove(w, copy);
    expect(free(w)).toBe(9);
    expect(w.pieces.at(-1)?.count).toBe(3n);
  });
  it('持有食物时退出自动分配，两只动物只消耗一个苹果', () => {
    const w = createWorld(0, 2);
    const apple = spawn(w, 'apple', 0, 0)!;
    spawn(w, 'dog', 1, 0); spawn(w, 'sheep', -1, 0);
    w.hand = apple.id;
    expect(produce(w, touch).earned).toBe(0n);
    w.hand = undefined;
    expect(produce(w, touch).earned).toBe(32n);
    expect(free(w)).toBe(8);
  });
  it('关闭 AI 时跨六体系生产和断开供电', () => {
    const w = createWorld(0, 1);
    w.buffs.spark = 1;
    for (const type of ['fire', 'water', 'tree', 'sheep', 'generator', 'duplicator']) spawn(w, type, 0, 0);
    const b = produce(w, touch);
    expect(b.multiplier).toBeGreaterThanOrEqual(16n);
    expect(new Set(w.catalog.map(d => d.path)).size).toBe(6);
    const motor = w.pieces.find(p => p.type === 'generator')!;
    motor.x = 7;
    expect(produce(w).route).not.toContain(motor.id);
  });
  it('同一原件的后代在附近成组，改造后独立计算', () => {
    const w = createWorld(0, 22);
    const sheep = spawn(w, 'sheep', 2, 3)!;
    propagate(w, sheep, 1n);
    const group = w.pieces.at(-1)!;
    propagate(w, sheep, 2n);
    propagate(w, group, 3n);
    expect(w.pieces).toHaveLength(3);
    expect(group.count).toBe(6n);
    group.words.push('blue');
    propagate(w, sheep, 1n);
    expect(w.pieces.at(-1)).toMatchObject({ count: 1n, words: [] });
    expect(group.count).toBe(6n);
  });
  it('8 小时与分段重载一致，后代独立复制', () => {
    const w = createWorld(0, 1);
    const tree = spawn(w, 'tree', 0, 0, ['replicating'])!;
    const divided = structuredClone(w);
    advance(w, 8 * hour, touch);
    advance(divided, 4 * hour + 183);
    advance(divided, 8 * hour);
    expect(divided).toEqual(w);
    expect(w.pieces.slice(1).reduce((n, p) => n + p.count, 0n)).toBe(256n);
    remove(w, tree);
    advance(w, 9 * hour);
    expect(w.pieces.slice(1).reduce((n, p) => n + p.count, 0n)).toBe(510n);
  });
  it('普通果园逐轮和加速推进的收益一致', () => {
    const online = orchard();
    const offline = structuredClone(online);
    const end = 8 * hour + cycleMs - 1;
    advance(online, end, touch);
    advance(offline, end);
    expect(offline.total).toEqual(online.total);
    expect(offline.pieces).toEqual(online.pieces);
    const snapshot = structuredClone(offline);
    advance(offline, end);
    expect(offline).toEqual(snapshot);
  });
  it('阶段、跨档和无限模式按累计收益发放，旧存档积压换牌只转换一次', () => {
    const w = createWorld(0, 20);
    credit(w, 516n);
    expect(w.pending).toBe(1);
    w.pending = 12;
    Reflect.deleteProperty(w, 'redraws');
    migratePerks(w);
    migratePerks(w);
    expect([w.pending, w.redraws, w.threshold]).toEqual([1, 11, 2000n]);
    draw(w); pick(w, 0);
    credit(w, 10n ** 13n - w.total);
    expect(w.pending).toBe(5);
    credit(w, 10n ** 14n - w.total);
    expect(w.pending).toBe(6);
    draw(w);
    const before = w.choices;
    redraw(w); redraw(w);
    expect(w.choices).not.toEqual(before);
    expect([w.redraws, w.pending]).toEqual([10, 6]);
  });
  it('三种经营方向分别影响自动产出、蓄力与布局，离线遵守相同节奏', () => {
    for (const [index, cycles, income, burst] of [[0, 4, 6, 12], [1, 6, 3, 48], [2, 4, 3, 24]]) {
      const w = orchard();
      credit(w, 100n);
      draw(w); pick(w, index);
      const offline = structuredClone(w);
      expect(free(w)).toBe(index === 2 ? 12 : 8);
      expect(range(w)).toBe(index === 2 ? 2.4 : 3);
      const total = w.total;
      advance(w, cycles * cycleMs, touch);
      advance(offline, cycles * cycleMs);
      expect(w).toEqual(offline);
      expect(w.total - total).toBe(BigInt(income * cycles));
      expect(produce(w, touch, undefined, true).earned).toBe(BigInt(burst));
    }
  });
  it('三选一跨档累积，存档后选择稳定，转生清掉本局效果', () => {
    const w = orchard();
    credit(w, 9000n);
    const pending = w.pending;
    draw(w);
    const saved = structuredClone(w.choices);
    draw(w);
    expect(w.choices).toEqual(saved);
    pick(w, 1);
    expect(w.pending).toBe(pending - 1);
    const next = rebirth(w);
    expect(next.catalog).toEqual(w.catalog);
    expect(next.buffs).toEqual({});
    expect(next.points).toBeGreaterThan(0);
    credit(next, 9000n);
    expect(next.firsts).toBe(0);
  });
});
