import { credit, deliveryCycles, deliveryFactors, distance, has, move, quantity as throughput, range, remove, type Order, type Path, type Piece, type World } from './world';
import { districtYield, districts, districtOf, milestones, regionAt } from './valley';
import { collect, familyOf, requests, type Harvest } from './requests';

export const cycleMs = 5000;
export const fullEnergy = (w: World) => w.buffs.overdrive ? 6 : 4;
export const festivalStart = 3;
export const festivalEnd = 8;
export const harvestFactor = (streak: number, count: number) => streak < festivalStart ? 1n : count === districts.length ? 15n : 5n;
export const burstFactor = (w: World) => w.buffs.overdrive ? 16n : w.buffs.steady ? 4n : 8n;
export const goals = ['orchard', 'rain', 'power', 'burst', 'burn', 'copy', 'chain'] as const;
export type Goal = typeof goals[number];
export interface Link { from: Piece; to: Piece; path: Path }
export interface Chain {
  ids: number[]; paths: Path[]; factor: bigint; income: bigint; orders: Order[]; delivery?: Order;
}
export interface Burst {
  fed: Set<number>;
  goods: Harvest[];
  earned: bigint; income: bigint; multiplier: bigint; route: number[]; links: Link[]; discoveries: number;
  bonus: bigint; completed: Goal[]; manual: boolean;
  activeSites: number[]; festival: boolean; chains: Chain[]; delivery?: Order;
}
export type Contact = (a: Piece, b: Piece) => boolean;
const min = (a: bigint, b: bigint) => a < b ? a : b;

// 每轮只给最赚钱的一条达标生产线装货。换单保留各自的累计装货次数。
function ship(w: World, chains: Chain[]) {
  if (!w.shipping) return;
  const { order, loads } = w.shipping;
  let best: Chain | undefined;
  for (const chain of chains) {
    if (chain.orders.includes(order) && (!best || chain.income > best.income)) best = chain;
  }
  if (!best) return;
  loads[order] = (loads[order] ?? 0) + 1;
  if (loads[order] % deliveryCycles) return;
  best.factor *= deliveryFactors[order];
  best.income *= deliveryFactors[order];
  best.delivery = order;
  return order;
}

// 同一原件的后代在附近成组，后代自身繁殖时原地累加。装备和改造后的个体独立计算。
export function propagate(w: World, source: Piece, amount: bigint) {
  const level = w.buffs.inherit ? source.level : 0;
  const equipped = (p: Piece) => p.id === w.hand || p.id === w.ride || p.id === w.gear;
  const group = !source.cost && source.id !== 1 && source.level === level && !equipped(source) ? source :
    w.pieces.find(p => p.origin === source.id && p.type === source.type && p.kind === source.kind &&
      p.level === level && p.words.join() === source.words.join() && p.y === source.y && distance(p, source) <= 2 && !equipped(p));
  if (group) {
    group.count += amount;
    return;
  }
  const child = { ...source, origin: source.id, words: [...source.words], cost: 0, count: amount, level, id: ++w.serial };
  for (let j = 0; j < 6; j++) {
    const angle = (j + source.id) * Math.PI / 3;
    move(child, source.x + Math.cos(angle) * 1.95, source.z + Math.sin(angle) * 1.95);
    if (w.pieces.every(p => distance(p, child) > 1.6)) {
      w.pieces.push(child);
      return;
    }
  }
  w.pieces.push({ ...child, x: source.x, z: source.z });
}

// 所有输入在一轮开始时拍快照，出生和催熟不会递归触发同一轮生产。
export function produce(w: World, contact?: Contact, trigger?: number, detonate = false): Burst {
  const manual = detonate && w.energy >= fullEnergy(w) && !!contact;
  const regular = !trigger && !detonate;
  if (regular) w.tick++;
  const live = w.pieces.filter(p => p.id !== w.hand && p.id !== w.gear && !has(w, p, 'dead'));
  const amount = new Map(live.map(p => [p.id, throughput(w, p)]));
  const before = w.catalog.length;
  const route = new Set<number>();
  const links: Link[] = [];
  const species = new Set<string>();
  const firstCustomer = new Map<number, string>();
  const markets = new Set<number>();
  const shipments = new Set<number>();
  // 两条生产线只有共用物体才构成连锁，分别计算倍率。
  const groups = new Map<number, { ids: Set<number>; paths: Set<Path>; income: bigint }>();
  const sites = new Map(live.map(p => [p.id, districtOf(p)]));
  const resident = regionAt(w.pieces[0]);
  const active = new Set<number>();
  function localYield(p: Piece, site: number) {
    if (sites.get(p.id) !== site) return 1n;
    active.add(site);
    return BigInt(districtYield(w, site, resident));
  }
  const completed: Goal[] = [];
  function complete(goal: Goal) {
    if (!contact || w.goals.includes(goal)) return;
    w.goals.push(goal);
    completed.push(goal);
  }
  const charged = new Map<number, bigint>();
  const irrigated = new Map<number, bigint>();
  const exported = new Map<number, bigint>();
  const fuelled = new Map<number, bigint>();
  const powered = new Map<number, bigint>();
  const field = range(w);
  const known = new Set(w.catalog.map(d => d.key));
  let earnings = 0n;
  let bonus = 0n;
  const quantity = (p: Piece) => amount.get(p.id)!;
  // 每轮一份供给只能结算一次。多个来源共同供给时，也不能超过接收方的处理量。
  function deliver(received: Map<number, bigint>, target: Piece, supply: bigint, demand = quantity(target)) {
    const provided = received.get(target.id) ?? 0n;
    const sent = min(supply, demand - provided);
    if (sent) received.set(target.id, provided + sent);
    return sent;
  }
  const electric = (p: Piece) => p.kind === 'power' || has(w, p, 'electrified');
  const hot = (p: Piece) => p.kind === 'burn' || has(w, p, 'burning') || has(w, p, 'hot');
  const key = (a: Piece, b: Piece, path: Path) => JSON.stringify([path, a.type, b.type]);
  function eligible(a: Piece, b: Piece, path: Path) {
    if (a === b || !a.count || !b.count || (detonate && !manual)) return false;
    const viaWater = path === 'feed' && exported.has(a.id) && sites.get(b.id) === 1;
    const nearby = viaWater || distance(a, b) <= field;
    if (!contact && !nearby) return false;
    const id = key(a, b, path);
    // 首次创造或本局首次复现即时结算。随后靠自动生产和蓄力引爆，反复搬动不额外产出。
    if (trigger && !manual && w.repeat.includes(id)) return false;
    if (known.has(id)) return nearby;
    // 自动繁殖出的邻居只能沿用图鉴，玩家摆放、角色接触才开启新发现。
    return !!contact && (!!trigger || a.id === 1 || b.id === 1 || !!(a.cost && b.cost)) && contact(a, b);
  }
  const settled = w.rules.length ? new Set<string>() : undefined;
  function earn(a: Piece, b: Piece, path: Path, units: bigint) {
    if (units <= 0n) return;
    const id = contact || settled ? key(a, b, path) : '';
    settled?.add(id);
    if (contact && !w.repeat.includes(id)) {
      if (!known.has(id)) {
        const tier = w.catalog.some(d => d.path === path) ? 1 : 2;
        w.catalog.push({ key: id, path, from: a.type, to: b.type, tier });
        known.add(id);
        bonus += tier === 2 ? 30n : 10n;
      } else bonus += 5n;
      w.repeat.push(id);
    }
    route.add(a.id);
    route.add(b.id);
    if (contact && links.length < 32) links.push({ from: a, to: b, path });
    const other = groups.get(b.id);
    const group = groups.get(a.id) ?? other ?? { ids: new Set<number>(), paths: new Set<Path>(), income: 0n };
    if (other && other !== group) {
      for (const id of other.ids) { groups.set(id, group); group.ids.add(id); }
      for (const k of other.paths) group.paths.add(k);
      group.income += other.income;
    }
    group.ids.add(a.id); group.ids.add(b.id);
    groups.set(a.id, group); groups.set(b.id, group);
    group.paths.add(path);
    if (path === 'grow' && a.kind === 'grow') units *= localYield(a, 0);
    if (path === 'feed' && (a.kind === 'grow' || a.kind === 'food')) units *= localYield(b, 1);
    if (path === 'power' && b.kind === 'motor') units *= localYield(b, 2);
    if (path === 'rain' && b.kind === 'grow') units *= localYield(a, 3);
    if (path === 'burn' && b.kind === 'rain') units *= localYield(a, 4);
    if (path === 'copy') units *= localYield(a, 5);
    group.income += units * BigInt(1 + (w.levels[path] ?? 0)) * (w.talent === path ? 2n : 1n);
    if (path === 'feed' && a.kind === 'grow') complete('orchard');
    if (path === 'rain' && b.kind === 'grow') complete('rain');
    if (path === 'power' && b.kind === 'motor') complete('power');
    if (path === 'burn' && b.kind === 'rain') complete('burn');
    if (path === 'copy' && b.kind === 'grow') complete('copy');
  }
  const trees = live.filter(p => p.kind === 'grow');
  const animals = live.filter(p => p.kind === 'feed' || has(w, p, 'hungry'));
  const motors = live.filter(p => p.kind === 'motor');
  const flames = live.filter(hot);
  const water = live.filter(p => p.kind === 'rain');
  const magic = live.filter(p => p.kind === 'copy');
  const local = (p: Piece) => !trigger || p.id === trigger || route.has(p.id);
  // 先服务近处，距离相同则沿用放置顺序。范围扩大只会增加候选对象。
  function neighbors(source: Piece, candidates: Piece[], reach = contact ? Math.max(field, 3.2) : field) {
    const nearby = candidates.filter(p => p !== source && (local(source) || local(p)) &&
      Math.abs(p.x - source.x) <= reach && Math.abs(p.z - source.z) <= reach);
    return nearby.sort((a, b) => distance(source, a) - distance(source, b));
  }
  const heatTargets = live.filter(p => ['cold', 'fuel', 'rain', 'grow'].includes(p.kind) || p.type === 'bomb');
  for (const a of flames) {
    let supply = quantity(a) * 2n;
    for (const b of neighbors(a, heatTargets)) {
      if (!supply) break;
      if (b.kind === 'cold' && b.type === 'ice' && eligible(a, b, 'rain')) {
        const sent = min(supply, quantity(b));
        supply -= sent;
        earn(a, b, 'rain', sent);
        b.type = 'water';
        b.kind = 'rain';
      } else if ((b.kind === 'fuel' || b.kind === 'rain' || b.kind === 'grow' || b.type === 'bomb') && eligible(a, b, 'burn')) {
        const sent = deliver(fuelled, b, supply);
        if (!sent) continue;
        supply -= sent;
        earn(a, b, 'burn', sent * (a.type === 'bomb' ? 10n : 2n));
        if (b.kind === 'fuel' || b.type === 'bomb') remove(w, b);
        if (a.type === 'bomb') { remove(w, a); break; }
      }
    }
  }
  const waterTargets = live.filter(p => p.kind === 'grow' || has(w, p, 'cold') || has(w, p, 'freezing'));
  for (const a of water) {
    let supply = quantity(a);
    let heated = fuelled.get(a.id) ?? 0n;
    for (const b of neighbors(a, waterTargets)) {
      if (!supply) break;
      if ((has(w, b, 'cold') || has(w, b, 'freezing')) && a.type === 'water' && eligible(a, b, 'rain')) {
        earn(a, b, 'rain', supply);
        a.type = 'ice';
        a.kind = 'cold';
        break;
      }
      if (b.kind === 'grow' && eligible(a, b, 'rain')) {
        const sent = deliver(irrigated, b, supply);
        if (!sent) continue;
        supply -= sent;
        const warm = min(heated, sent);
        heated -= warm;
        if (sites.get(a.id) === 3) exported.set(b.id, (exported.get(b.id) ?? 0n) + sent);
        earn(a, b, 'rain', sent + warm * 3n);
      }
    }
  }
  // 牧场优先拿到范围内的食物。两组各自轮换，避免场外动物打断连续生产。
  const pasture = animals.filter(p => sites.get(p.id) === 1);
  const outside = animals.filter(p => sites.get(p.id) !== 1);
  const feedingOrder: Piece[] = [];
  for (const group of [pasture, outside]) {
    for (let i = 0; i < group.length; i++) feedingOrder.push(group[(i + w.tick) % group.length]);
  }
  const demand = new Map(animals.map(a => [a.id, quantity(a) * (has(w, a, 'hungry') ? 4n : 2n)]));
  const paired = new Map<number, bigint>();
  for (const a of animals) {
    if (a.kind !== 'feed') continue;
    let remaining = quantity(a) - (paired.get(a.id) ?? 0n);
    if (!remaining) continue;
    for (const b of neighbors(a, animals)) {
      if (b.id <= a.id || b.kind !== 'feed' || a.type !== b.type || !eligible(a, b, 'feed')) continue;
      const pairs = deliver(paired, b, remaining);
      remaining -= pairs;
      earn(a, b, 'feed', pairs);
      if (!remaining) break;
    }
  }
  const newborns: [Piece, bigint][] = [];
  const fed = new Set<number>();
  const meals = new Map<Piece, bigint>();
  for (const a of [...live.filter(p => p.kind === 'food'), ...trees]) {
    const harvest = BigInt(1 + (w.buffs.harvest ?? 0)) * (sites.get(a.id) === 0 ? 2n : 1n);
    const watered = irrigated.get(a.id) ?? 0n;
    const crops = quantity(a) + watered;
    const heated = fuelled.get(a.id) ?? 0n;
    const extra = w.buffs.wildfire ? (heated + min(watered, heated)) * 3n : 0n;
    let stock = a.kind === 'food' ? a.count : (crops + extra) * harvest;
    let shipping = (exported.get(a.id) ?? 0n) * 2n * harvest;
    for (const b of feedingOrder) {
      if (!stock) break;
      if (!local(a) && !local(b)) continue;
      if (!eligible(a, b, 'feed')) continue;
      const need = demand.get(b.id)!;
      const remote = exported.has(a.id) && sites.get(b.id) === 1 && distance(a, b) > field;
      const taken = min(remote ? min(stock, shipping) : stock, need);
      if (!taken) continue;
      stock -= taken;
      if (remote) shipping -= taken;
      demand.set(b.id, need - taken);
      if (a.kind === 'food') remove(w, a, taken);
      else {
        if (firstCustomer.has(a.id) && firstCustomer.get(a.id) !== b.type) markets.add(a.id);
        firstCustomer.set(a.id, b.type);
        if (remote) shipments.add(a.id);
        earn(a, b, 'grow', taken * (w.buffs.bloom ? 3n : 1n));
      }
      earn(a, b, 'feed', taken * 2n);
      // 拖动只发现组合。消耗了实物食物、自动生产和蓄满引爆才入仓。
      if ((regular || manual || a.kind === 'food') && familyOf(b) !== undefined) {
        meals.set(b, (meals.get(b) ?? 0n) + taken);
      }
      species.add(b.type);
      if (w.buffs.spark || electric(a)) deliver(charged, b, taken);
      if (regular && !fed.has(b.id) && b.kind === 'feed' && w.tick % (w.buffs.fertile ? 36 : 72) === 0) {
        newborns.push([b, min(taken, b.count)]);
      }
      fed.add(b.id);
    }
  }
  for (const a of live) {
    let supply = electric(a) ? quantity(a) : charged.get(a.id);
    if (!supply) continue;
    for (const b of neighbors(a, motors)) {
      if (!supply) break;
      if (!eligible(a, b, 'power')) continue;
      const sent = deliver(powered, b, supply);
      supply -= sent;
      earn(a, b, 'power', sent * 4n);
    }
  }
  const running = motors.filter(m => powered.has(m.id));
  // 供电爆发按自动生产轮次充能。同一棵树在爆发中只能被催熟一次。
  if (regular) w.charge += Math.min(2, running.length);
  const surge = regular && w.charge >= 8;
  if (surge) {
    w.charge -= 8;
    const ripened = new Map<number, bigint>();
    const reach = w.buffs.storm ? Infinity : field;
    for (const motor of running) {
      let supply = powered.get(motor.id)!;
      for (const tree of neighbors(motor, trees, reach)) {
        if (distance(motor, tree) > reach) continue;
        const sent = deliver(ripened, tree, supply);
        supply -= sent;
        earn(motor, tree, 'grow', sent * 8n);
        if (!supply) break;
      }
    }
  }
  const copyPower = new Map(powered);
  const copied = new Map<number, bigint>();
  for (const a of magic) {
    const motor = running.find(m => distance(m, a) <= field && copyPower.get(m.id));
    if (a.type === 'duplicator' && !motor) continue;
    const power = motor ? min(quantity(a), copyPower.get(motor.id)!) : 0n;
    const targets = neighbors(a, live);
    // 通电先连接供电机械，另一份能力留给附近造物。复制魔法源本身需要电力。
    if (motor) targets.sort((b, c) => Number(c === motor) - Number(b === motor));
    let supply = quantity(a) * 2n;
    let boosted = power * 2n;
    for (const b of targets) {
      if (!supply) break;
      const needsPower = a.type === 'duplicator' || b.kind === 'copy';
      if (b.id === 1 || needsPower && !boosted || !eligible(a, b, 'copy')) continue;
      // 等级提升的是处理速度，原件数量由实体决定。多根魔杖不会重复使用同一份原件。
      const units = deliver(copied, b, needsPower ? min(boosted, supply) : supply, b.count);
      if (!units) continue;
      const accelerated = min(units, boosted);
      boosted -= accelerated;
      supply -= units;
      earn(a, b, 'copy', units + accelerated * 3n);
      const interval = sites.get(a.id) === 5 ? 36 : 72;
      const times = w.talent === 'copy' ? 2n : 1n;
      if (b.kind === 'copy') {
        // 魔法源需通电，沿用自我复制的小时周期，星晶花园减半。
        if (regular && w.tick % (interval * 10) === 0) newborns.push([b, accelerated * times]);
      } else if (regular && w.tick % interval === 0) {
        newborns.push([b, units * times]);
      } else if (regular && accelerated && w.tick % (interval / 2) === 0) {
        newborns.push([b, accelerated * times]);
      }
    }
    if (motor) copyPower.set(motor.id, copyPower.get(motor.id)! - power + boosted / 2n);
  }
  // 动态规则共享一次额外的供需配额，已有交互同向同类时只结算一次。
  const received = new Map<number, bigint>();
  const rules = w.rules.filter(r => !settled!.has(JSON.stringify([r.path, r.from, r.to])));
  for (const a of live) {
    if (!a.count) continue;
    if (has(w, a, 'replicating') && regular && w.tick % 720 === 0) newborns.push([a, a.count]);
    if (!rules.some(r => r.from === a.type)) continue;
    let supply = quantity(a);
    for (const b of neighbors(a, live)) {
      const rule = rules.find(r => r.from === a.type && r.to === b.type);
      if (!rule || !eligible(a, b, rule.path)) continue;
      const sent = deliver(received, b, supply);
      supply -= sent;
      earn(a, b, rule.path, sent * 3n);
      if (!supply) break;
    }
  }
  const goods = collect(w, meals, live, field);
  for (const [parent, n] of newborns) if (parent.count) propagate(w, parent, n);
  let biggest = 1n;
  const chains: Chain[] = [];
  for (const group of new Set(groups.values())) {
    let factor = 2n ** BigInt(Math.max(0, group.paths.size - 2));
    if (group.paths.size >= 4) factor += factor * BigInt(w.buffs.pulse ?? 0) / 2n;
    const ids = [...group.ids];
    const orders: Order[] = [];
    if (ids.some(id => markets.has(id))) orders.push('market');
    if (ids.some(id => shipments.has(id))) orders.push('canal');
    if (group.paths.has('power') && group.paths.has('copy') && group.paths.has('burn') && group.paths.has('rain')) orders.push('works');
    chains.push({ ids, paths: [...group.paths], factor, income: group.income * factor, orders });
    if (!contact || group.paths.size < 3) continue;
    if (group.paths.size >= 4) complete('chain');
    const chain = [...group.paths].sort().join('+');
    if (!known.has(chain)) {
      w.catalog.push({ key: chain, path: [...group.paths][0], from: live.find(p => group.ids.has(p.id))!.type, to: chain, tier: 3 });
      known.add(chain);
      bonus += 150n;
      w.repeat.push(chain);
    } else if (!w.repeat.includes(chain)) {
      bonus += 15n;
      w.repeat.push(chain);
    }
  }
  const delivery = regular ? ship(w, chains) : undefined;
  for (const chain of chains) {
    earnings += chain.income;
    if (chain.factor > biggest) biggest = chain.factor;
  }
  let multiplier = regular && w.buffs.steady ? 2n : 1n;
  if (w.buffs.feast && species.size) multiplier *= BigInt(species.size);
  if (regular && w.buffs.echo && w.tick % 8 === 0) multiplier *= BigInt(1 + w.buffs.echo);
  if (surge) multiplier *= 5n;
  // 只有完整的自动生产轮次能建设地标。引爆可以利用丰收期，但不能刷进度。
  if (regular) {
    w.activeSites = [...active];
    for (const site of active) w.districts[site] = Math.min(milestones[2], w.districts[site] + 1);
    w.streak = active.has(0) && active.has(1) && active.has(2) ? w.streak % festivalEnd + 1 : 0;
    if (w.streak === festivalStart) w.festivals++;
  }
  const festival = w.streak >= festivalStart;
  multiplier *= harvestFactor(w.streak, w.activeSites.length);
  if (manual && earnings) {
    w.energy = 0;
    multiplier *= burstFactor(w);
    complete('burst');
  } else if (regular && earnings) w.energy = Math.min(fullEnergy(w), w.energy + (active.has(4) ? 2 : 1));
  const income = earnings * multiplier;
  const earned = income + bonus;
  for (const chain of chains) chain.income *= multiplier;
  credit(w, earned);
  return { earned, income, fed, goods, multiplier: multiplier * biggest, route: [...route], links, bonus, completed, manual, chains, delivery,
    activeSites: [...active], festival, discoveries: w.catalog.length - before };
}

// 试摆、比较强化和正式生产共用结算规则。复制整个世界，发现和繁殖都只发生在预览里。
export function forecast(w: World, contact: Contact, change?: (copy: World) => void) {
  const copy = structuredClone(w);
  change?.(copy);
  return produce(copy, contact);
}

export function advance(w: World, time: number, contact?: Contact, onBurst?: (burst: Burst) => void) {
  if (time <= w.stamp) return;
  const elapsed = time - w.stamp + w.remainder;
  const steps = Math.floor(elapsed / cycleMs);
  w.remainder = elapsed % cycleMs;
  w.stamp = time;
  if (!steps) return;
  if (w.pieces.length === 1) {
    w.tick += steps;
    w.streak = 0; w.activeSites = [];
    return;
  }
  // 对没有消耗、形态变化和空间扩张的区间，按下一次繁殖边界合并相同周期。
  // 满仓时普通动物这一轮没有入库，但轮到有加工能力的同类后仍可消耗库存。
  const order = requests(w)[w.village.selected].needs[0];
  const simple = !contact && !w.shipping && !w.rules.length && !w.buffs.echo && !w.buffs.feast &&
    w.pieces.every(p => ['grow', 'feed', 'other'].includes(p.kind) && !has(w, p, 'burning') && !has(w, p, 'hot')) &&
    new Set(w.pieces.filter(p => p.kind === 'feed' || has(w, p, 'hungry')).map(p => p.type)).size <= 1;
  const trees = simple && w.pieces.some(p => p.kind === 'grow');
  const period = !trees ? 720 : w.buffs.fertile ? 36 : 72;
  for (let i = 0; i < steps; i++) {
    const burst = produce(w, contact);
    if (burst.earned) onBurst?.(burst);
    // 羊群会轮流分到果实，牧场内外收益不同。繁殖后重新判断能否合并。
    const crafting = order.item === 'gift' && w.village.stock[order.family].gift < order.amount;
    if (simple && !crafting && !burst.goods.length && w.tick % period !== 0 && (!trees || !w.pieces.some(p => districtOf(p) >= 0))) {
      const extra = Math.min(steps - i - 1, period - (w.tick % period) - 1);
      credit(w, burst.earned * BigInt(extra));
      if (burst.earned) w.energy = Math.min(fullEnergy(w), w.energy + extra);
      w.tick += extra;
      i += extra;
    }
  }
}
