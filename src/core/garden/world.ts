import { getEntry } from '@/core/data/dictionary/Dictionary';
import { getAdjective } from '@/core/data/dictionary/adjectives';
import { parseInput, parseAdjectivesOnly } from '@/core/lex/InputParser';
import { hashString, mulberry32, shuffle } from '@/util/rng';
import { limits, restoreDistricts } from './valley';
import { newVillage, type Village } from './requests';

export const paths = ['grow', 'feed', 'rain', 'power', 'burn', 'copy'] as const;
export type Path = typeof paths[number];
export type Kind = Path | 'food' | 'fuel' | 'motor' | 'cold' | 'other';
export type Text = [string, string];
export const orders = ['market', 'canal', 'works'] as const;
export type Order = typeof orders[number];
export const deliveryCycles = 3;
export const deliveryFactors = { market: 3n, canal: 4n, works: 6n };
export const names: Record<Path, Text> = {
  grow: ['植物与农业', 'Orchard'], feed: ['生命与繁殖', 'Wildlife'], rain: ['水与温度', 'Water'],
  power: ['电力与机械', 'Power'], burn: ['火焰与爆炸', 'Fire'], copy: ['魔法与复制', 'Magic'],
};
export const talents: Record<Path, Text> = {
  grow: ['丰收 · 产果翻倍', 'Harvest · double fruit'], feed: ['牧人 · 进食翻倍', 'Herder · double feeding'],
  rain: ['雨师 · 灌溉翻倍', 'Rainmaker · double irrigation'], power: ['雷鸣 · 发电翻倍', 'Thunder · double power'],
  burn: ['炉心 · 热量翻倍', 'Furnace · double heat'], copy: ['幻镜 · 复制翻倍', 'Mirror · double copies'],
};
export const stages = [100n, 2_000n, 500_000n, 50_000_000n, 3_000_000_000n, 200_000_000_000n];
export const cards = {
  steady: ['精耕 · 自动生产翻倍，引爆降至 4 倍', 'Steady · double automatic income, 4× bursts'],
  overdrive: ['蓄势 · 引爆升至 16 倍，蓄力需要 6 格', 'Overdrive · 16× bursts, requires 6 charges'],
  spread: ['扩张 · 容量 +4，自动范围缩小 0.6', 'Expansion · +4 slots, −0.6 range'],
  harvest: ['硕果累累 · 每级多结一批果实', 'Harvest · extra fruit per level'],
  spark: ['进食放电 · 每份食物供 1 份电，上限为动物产能', 'Spark · one power per serving, up to animal capacity'],
  feast: ['盛宴 · 整轮收益乘以进食的动物种数', 'Feast · multiply income by the number of species fed'],
  bloom: ['回春 · 果树投喂时，产果收益变为 3 倍', 'Bloom · triple fruit income when feeding'],
  echo: ['回响 · 每八轮触发，每级多得一份当轮收益', 'Echo · one extra payout per level every eighth cycle'],
  storm: ['雷暴 · 爆发时每份电可跨区催熟一份作物', 'Storm · ripen one crop per power across regions on surges'],
  fertile: ['繁衍 · 繁殖间隔减半', 'Growth · halve breeding interval'],
  inherit: ['完美复制 · 后代和复制品继承等级', 'Legacy · inherit levels'],
  pulse: ['共振 · 每级让四体系及以上的连锁多赚 50%', 'Resonance · +50% per level on chains of 4+ systems'],
  wildfire: ['燎原 · 燃烧引爆附近果树落果', 'Wildfire · heat shakes fruit loose'],
} satisfies Record<string, Text>;
export type Card = keyof typeof cards;
export const strategies: Card[] = ['steady', 'overdrive', 'spread'];
export interface Definition { name: string; model: string; kind: Kind; trait?: string }
export interface Discovery { key: string; from: string; to: string; path: Path; tier: number }
export interface Interaction { from: string; to: string; path: Path; name: string }
export interface Piece {
  id: number; type: string; kind: Kind; x: number; z: number; y: number;
  count: bigint; cost: number; level: number; words: string[]; origin?: number;
}
export interface Choice { key: Card; label?: string; bonus?: Path }
export interface World {
  village: Village;
  revision: number; stamp: number; run: number; seed: number; serial: number;
  pieces: Piece[]; catalog: Discovery[]; created: string[]; memory: Definition[]; rules: Interaction[];
  balance: bigint; total: bigint; high: number; stage: number; firsts: number;
  pending: number; threshold: bigint; choices: Choice[]; picks: number;
  redraws: number; redrawUsed: boolean;
  buffs: Partial<Record<Card, number>>; repeat: string[]; levels: Partial<Record<Path, number>>;
  points: number; permanent: number[]; global: number[]; talent?: Path;
  tick: number; remainder: number; hand?: number; gear?: number; ride?: number;
  ai: boolean; generated?: Choice; charge: number;
  goals: string[]; energy: number;
  districts: number[]; activeSites: number[]; streak: number; festivals: number;
  shipping?: { order: Order; loads: Partial<Record<Order, number>> };
}
export { limits };
export const specials: Record<string, [string, string, Kind]> = {
  generator: ['发电机', 'generator', 'motor'], duplicator: ['复制装置', 'duplicator', 'copy'],
  boiler: ['锅炉', 'boiler', 'rain'], hero: ['旅人', 'Traveler', 'other'],
};
const aliases: Record<string, string> = { 苹果树: 'tree', 果树: 'tree', 'apple tree': 'tree', 枯枝: 'wood',
  复制机: 'duplicator', 发电机: 'generator', 复制装置: 'duplicator', 锅炉: 'boiler', generator: 'generator', duplicator: 'duplicator', boiler: 'boiler' };
export function classify(type: string): Kind {
  if (Object.hasOwn(specials, type)) return specials[type][2];
  if (['water', 'steam', 'cloud', 'cloud-element'].includes(type)) return 'rain';
  if (['ice', 'snow'].includes(type)) return 'cold';
  if (['lightning', 'electricity'].includes(type)) return 'power';
  if (['robot', 'lamp', 'wheel'].includes(type)) return 'motor';
  if (['fire', 'bomb', 'lava'].includes(type)) return 'burn';
  if (['wood', 'log'].includes(type)) return 'fuel';
  if (['wand', 'crystal-ball', 'gem'].includes(type)) return 'copy';
  if (['tree', 'flower', 'grass', 'seed', 'bush'].includes(type)) return 'grow';
  const entry = getEntry(type);
  if (entry?.category === 'creature') return 'feed';
  if (entry?.category === 'plant') return 'grow';
  if (entry?.tags.flags.has('edible') || entry?.category === 'food') return 'food';
  if (entry?.tags.flags.has('flammable')) return 'fuel';
  if (entry?.tags.flags.has('conductive')) return 'motor';
  return 'other';
}
export function noun(raw: string) {
  const key = raw.trim().toLowerCase();
  if (Object.hasOwn(aliases, key)) return { type: aliases[key], words: [] as string[] };
  const candidate = parseInput(key.replace(/苹果树|果树/g, '树').replace(/apple tree/g, 'tree'))[0];
  if (candidate) return { type: candidate.noun.entryId, words: candidate.adjectives.map(a => a.adjId) };
}
export function adjectives(raw: string) {
  if (/^(带电的?|电气化的?|electric|electrified)$/i.test(raw)) return ['electrified'];
  return parseAdjectivesOnly(raw).map(a => a.adjId);
}
export function has(w: World, p: Piece, word: string) {
  return p.words.includes(word) || w.memory.some(d => d.name === p.type && d.trait === word);
}
export function quantity(w: World, p: Piece) {
  return p.count * BigInt(p.level + 1) * (has(w, p, 'fast') ? 2n : 1n);
}
export function radius(p: Piece) {
  let size = p.kind === 'grow' ? 0.94 : p.kind === 'food' ? 0.34 : 0.65;
  for (const id of p.words) {
    const e = getAdjective(id)?.effect;
    if (e?.kind === 'scale') size *= e.factor;
  }
  return Math.max(0.24, Math.min(1.6, size));
}
export function createWorld(now: number, seed: number): World {
  return { revision: 0, stamp: now, run: 1, seed, serial: 1, village: newVillage(),
    pieces: [{ id: 1, type: 'hero', kind: 'other', x: -1.45, z: 1.2, y: 0, count: 1n, cost: 0, level: 0, words: [] }],
    catalog: [], created: [], memory: [], rules: [], balance: 0n, total: 0n, high: 0, stage: 0, firsts: 0,
    pending: 0, threshold: stages[0], choices: [], picks: 0, redraws: 0, redrawUsed: false,
    buffs: {}, repeat: [], levels: {},
    points: 0, permanent: [0, 0, 0], global: [0, 0, 0], tick: 0, remainder: 0, ai: false, charge: 0,
    goals: [], energy: 0, districts: restoreDistricts(), activeSites: [], streak: 0, festivals: 0 };
}

export function startRun(now: number, seed: number): World {
  const world = createWorld(now, seed);
  const sheep = spawn(world, 'sheep', 0.65, 0, ['hungry'])!;
  sheep.cost = 0;
  world.created = [];
  return world;
}
export const capacity = (w: World) => 10 + 2 * (w.global[0] + w.permanent[0]) + (w.buffs.spread ? 4 : 0);
export const free = (w: World) => capacity(w) - w.pieces.reduce((n, p) => n + p.cost, 0);
export const slots = (w: World) => 2 + w.global[1] + w.permanent[1];
// 自动化影响整个圆内的组合。局内和永久等级共享递减曲线，额外半径趋近 2。
export function range(w: World) {
  const level = w.global[2] + w.permanent[2];
  return (w.buffs.spread ? 2.4 : 3) + 2 * level / (level + 9);
}
export const distance = (a: Piece, b: Piece) => Math.hypot(a.x - b.x, a.z - b.z);
export const cost = (level: number) => 45n * 3n ** BigInt(level);

// 全局升级按容量、词槽、范围的顺序存储。购买多级时与逐级购买完全等价。
const globalPrices = [[180n, 4n], [360n, 4n], [900n, 5n]] as const;
export function upgradeCost(target: number | Path, level: number, count = 1) {
  const [base, growth] = typeof target === 'number' ? globalPrices[target] : [120n, 4n];
  return base * growth ** BigInt(level) * (growth ** BigInt(count) - 1n) / (growth - 1n);
}

export function permanentCost(target: number, level: number) {
  return target === 2 ? (level + 2) * (level + 3) : (target + 2) * (level + 1);
}
export function move(p: Piece, x: number, z: number) {
  p.x = Math.max(-limits[0], Math.min(limits[0], x));
  p.z = Math.max(-limits[1], Math.min(limits[1], z));
}
export function spawn(w: World, type: string, x: number, z: number, words: string[] = []) {
  if (free(w) < 1 || words.length > slots(w)) return;
  const kind = w.memory.find(d => d.name === type)?.kind ?? classify(type);
  const p: Piece = { id: ++w.serial, type, kind, x, z, y: words.includes('flying') ? 2 : 0, level: 0, words, cost: 1, count: 1n };
  move(p, x, z);
  w.pieces.push(p);
  if (!w.created.includes(type)) w.created.push(type);
  return p;
}
export function remove(w: World, p: Piece, n = 1n) {
  if (p.id === 1 || !w.pieces.includes(p)) return;
  p.count -= n;
  if (p.count > 0n) return;
  w.pieces.splice(w.pieces.indexOf(p), 1);
  for (const key of ['hand', 'gear', 'ride'] as const) if (w[key] === p.id) w[key] = undefined;
}
export function split(w: World, p: Piece) {
  if (p.count === 1n) return p;
  p.count--;
  const single = { ...p, words: [...p.words], count: 1n, id: ++w.serial };
  w.pieces.push(single);
  return single;
}
// 通关前每个阶段一次，无限模式每跨两个数量级一次。
function perksAtStage(stage: number) {
  return Math.min(stage, stages.length) + Math.floor(Math.max(0, stage - stages.length) / 2);
}
function perkTarget(index: number) {
  return stages[index] ?? stages.at(-1)! * 100n ** BigInt(index - stages.length + 1);
}

export function migratePerks(w: World) {
  const earned = perksAtStage(w.stage);
  w.threshold = perkTarget(earned);
  if (w.redraws !== undefined) return;
  const keep = Math.max(w.choices.length ? 1 : 0, earned - w.picks);
  w.redraws = Math.max(0, w.pending - keep);
  w.redrawUsed = false;
  w.pending -= w.redraws;
}

export function credit(w: World, n: bigint) {
  w.balance += n;
  w.total += n;
  const previous = w.stage;
  while (w.total >= (stages[w.stage] ?? stages.at(-1)! * 10n ** BigInt(w.stage - stages.length + 1))) {
    w.stage++;
    if (w.stage > w.high) {
      w.high = w.stage;
      w.firsts += 2 * w.stage;
    }
  }
  if (previous !== w.stage) {
    w.pending += perksAtStage(w.stage) - perksAtStage(previous);
    w.threshold = perkTarget(perksAtStage(w.stage));
  }
}
export function draw(w: World, exclude: Card[] = []) {
  if (!w.pending || w.choices.length) return;
  if (!w.picks && !exclude.length) {
    w.choices = strategies.map(key => ({ key }));
    return;
  }
  const pool: Card[] = ['spark', 'harvest', 'feast', 'echo', 'pulse'];
  if (w.high >= 1) pool.push('bloom', 'wildfire');
  if (w.high >= 2) pool.push('fertile', 'storm');
  if (w.high >= 3) pool.push('inherit');
  const stack = ['pulse', 'harvest', 'echo'];
  const rng = mulberry32(hashString([w.seed, w.run, w.picks, w.redrawUsed].join(':')));
  const available = shuffle(pool.filter(k => stack.includes(k) || !w.buffs[k]), rng);
  available.sort((a, b) => Number(exclude.includes(a)) - Number(exclude.includes(b)));
  w.choices = available.slice(0, 3).map(key => ({ key }));
  if (w.generated) {
    w.choices[2] = w.generated;
    w.generated = undefined;
  }
}
export function redraw(w: World) {
  if (!w.redraws || !w.choices.length || w.redrawUsed || w.choices.some(c => strategies.includes(c.key))) return;
  const previous = w.choices;
  w.choices = [];
  w.redrawUsed = true;
  draw(w, previous.map(c => c.key));
  if (w.choices.every(c => previous.some(old => old.key === c.key && old.bonus === c.bonus))) {
    w.choices = previous;
    w.redrawUsed = false;
    return;
  }
  w.redraws--;
}
export function pick(w: World, index: number) {
  const card = w.choices[index];
  if (!w.pending || !card) return;
  if (card.bonus) w.levels[card.bonus] = (w.levels[card.bonus] ?? 0) + 2;
  else w.buffs[card.key] = (w.buffs[card.key] ?? 0) + 1;
  w.choices = [];
  w.pending--;
  w.redrawUsed = false;
  w.picks++;
}
// 从首个累计收益里程碑开始计点，首次突破另行累计。
export const reward = (w: World) => Math.max(0, w.total.toString().length - stages[0].toString().length + 1) + w.firsts;
export function rebirth(w: World) {
  return { ...startRun(w.stamp, w.seed), revision: w.revision, run: w.run + 1, high: w.high,
    points: w.points + reward(w), permanent: w.permanent, catalog: w.catalog, created: w.created,
    memory: w.memory, rules: w.rules, ai: w.ai, village: structuredClone(w.village) };
}
