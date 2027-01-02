import { hashString, mulberry32, shuffle } from '@/util/rng';
import { credit, distance, has, range, type Piece, type Text, type World } from './world';

// 每位居民有一种原料和一种礼物。场景、委托提示和生产共用这组配方。
interface Family {
  guest: string; home: number; keepsake: string; producers: string[];
  material: Text; gift: Text; helpers: string[]; traits: string[];
  wish: Text; story: Text;
}
export const families: Family[] = [
  { guest: 'rabbit', home: 1, keepsake: 'teddy', producers: ['sheep', 'llama', 'lamb'],
    material: ['羊毛', 'Wool'], gift: ['魔法玩偶', 'Magic doll'], helpers: ['wand', 'fairy', 'unicorn', 'crystal-ball', 'gem'], traits: [],
    wish: ['给新窝织条毯子', 'A cozy blanket'], story: ['想要一只会讲故事的玩偶', 'A doll that tells stories'] },
  { guest: 'penguin', home: 3, keepsake: 'fridge', producers: ['cow', 'goat', 'yak', 'bison'],
    material: ['鲜奶', 'Milk'], gift: ['冰淇淋', 'Ice cream'], helpers: ['fridge', 'snow', 'ice', 'penguin', 'yeti'], traits: ['cold', 'freezing', 'frozen'],
    wish: ['雪山上的热牛奶', 'Milk in the snow'], story: ['一口就能尝到冬天', 'A taste of winter'] },
  { guest: 'fox', home: 4, keepsake: 'cake', producers: ['chicken', 'duck', 'goose', 'quail', 'ostrich', 'turkey', 'pheasant'],
    material: ['鲜蛋', 'Eggs'], gift: ['蛋糕', 'Cake'], helpers: ['oven', 'dragon', 'phoenix', 'wyvern', 'fire', 'lava', 'toaster'], traits: ['hot', 'burning'],
    wish: ['林间早餐会', 'Forest breakfast'], story: ['今晚有人过生日', 'A birthday tonight'] },
  { guest: 'bear', home: 0, keepsake: 'bottle', producers: ['bee', 'wasp', 'hornet'],
    material: ['蜂蜜', 'Honey'], gift: ['蜂蜜水', 'Honey tea'], helpers: ['water', 'cloud', 'steam', 'well', 'fountain', 'boiler'], traits: ['wet'],
    wish: ['冬眠前的甜点', 'A treat before winter'], story: ['给采蜜队解解渴', 'Drinks for the hive'] },
  { guest: 'otter', home: 5, keepsake: 'lamp', producers: ['oyster', 'clam', 'mermaid'],
    material: ['珍珠', 'Pearls'], gift: ['夜明珠', 'Glow pearl'], helpers: ['lightning', 'electricity', 'eel', 'lamp', 'jellyfish'], traits: ['electrified'],
    wish: ['给河岸串一条项链', 'A river necklace'], story: ['为夜航的小船点灯', 'Lights for night boats'] },
  { guest: 'mouse', home: 2, keepsake: 'kite', producers: ['bird', 'peacock', 'swan', 'parrot', 'owl', 'eagle', 'sparrow', 'pigeon', 'phoenix', 'robin', 'flamingo', 'stork', 'macaw', 'crow', 'canary'],
    material: ['羽毛', 'Feathers'], gift: ['风筝', 'Kite'], helpers: ['fan', 'butterfly', 'pegasus', 'griffin'], traits: ['flying'],
    wish: ['轻飘飘的被子', 'A feather bed'], story: ['我也想飞上天', 'I want to fly too'] },
];
export type Item = 'material' | 'gift';
export interface Need { family: number; item: Item; amount: number }
export interface Request { needs: Need[]; coins: bigint; feast: boolean; theme?: string }
export interface Village {
  stock: Record<Item, number>[];
  residents: string[];
  souvenirs: string[];
  delivered: number;
  selected: number;
}
export const storageLimit = 24;
export function newVillage(): Village {
  return { stock: families.map(() => ({ material: 0, gift: 0 })), residents: [], souvenirs: [], delivered: 0, selected: 0 };
}
const producers = new Map(families.flatMap((f, i) => f.producers.map(type => [type, i] as const)));
export function familyOf(p: Piece) { return producers.get(p.type); }

// 每四次交付办一次聚会。换信不重抽，进度由实际库存决定。
export function requests(w: World): Request[] {
  const { delivered, residents, souvenirs } = w.village;
  if (!delivered) return [{ needs: [{ family: 0, item: 'material', amount: 2 }], coins: 180n, feast: false }];
  const round = Math.floor(delivered / 4);
  const feast = delivered % 4 === 3;
  const rng = mulberry32(hashString([w.seed, delivered].join(':')));
  const pool = shuffle(families.map((_, i) => i), rng);
  if (delivered === 1) pool.splice(0, pool.length, 1, 0, 2);
  else {
    const visitor = pool.findIndex(i => !residents.includes(families[i].guest));
    if (visitor > 0) pool.unshift(...pool.splice(visitor, 1));
    const artisan = pool.findIndex((i, k) => k > 0 && residents.includes(families[i].guest) && !souvenirs.includes(families[i].guest));
    if (artisan > 1) pool.splice(1, 0, ...pool.splice(artisan, 1));
  }
  const size = Math.min(6, 2 + round);
  return pool.slice(0, 3).map((family, index) => {
    const craft = feast || index === 1 || (index === 2 && delivered > 1);
    const needs: Need[] = [{ family, item: craft ? 'gift' : 'material', amount: craft ? size : size * 2 }];
    if (feast) needs.push({ family: pool[index + 3], item: 'material', amount: size + 1 });
    const coins = BigInt((delivered + 1) * (feast ? 600 : craft ? 300 : 180));
    const themes = ['red', 'blue', 'pink', 'gold', 'green', 'purple', 'big', 'small', 'fast', 'electrified'];
    const theme = delivered >= 4 ? themes[Math.floor(rng() * themes.length)] : undefined;
    return { needs, coins, feast, theme };
  });
}
export function ready(v: Village, request: Request) {
  return request.needs.every(n => v.stock[n.family][n.item] >= n.amount);
}
// 交付时检查额外心愿，玩家可以直接交货，也可以再改造动物赚永久点。
export function wishMet(w: World, request: Request) {
  const theme = request.theme;
  return !!theme && w.pieces.some(p => p.id !== w.hand && p.id !== w.gear && !has(w, p, 'dead') &&
    familyOf(p) === request.needs[0].family && has(w, p, theme));
}
export function fulfill(w: World, page: number, index: number) {
  const v = w.village;
  const request = requests(w)[index];
  if (v.delivered !== page || !request || !ready(v, request)) return;
  for (const n of request.needs) v.stock[n.family][n.item] -= n.amount;
  const primary = request.needs[0];
  const { guest } = families[primary.family];
  if (!v.residents.includes(guest)) v.residents.push(guest);
  if (primary.item === 'gift' && !v.souvenirs.includes(guest)) v.souvenirs.push(guest);
  v.selected = 0;
  v.delivered++;
  credit(w, request.coins);
  if (request.feast) w.pending++;
  if (wishMet(w, request)) w.points++;
  return request;
}

export interface Harvest { source: Piece; family: number; item: Item; amount: number; helper?: Piece }
export function canCraft(w: World, p: Piece, family: number) {
  const f = families[family];
  return f.helpers.includes(p.type) || f.traits.some(t => has(w, p, t));
}

// 每项需求展示一组造物。优先保留已经接通的组合，轮换进食时镜头中的动物也保持稳定。
export function requestGroup(w: World, need: Need) {
  const live = w.pieces.filter(p => p.id !== w.hand && p.id !== w.gear && !has(w, p, 'dead'));
  const crops = live.filter(p => p.kind === 'grow');
  const reach = range(w);
  const helpers = need.item === 'gift' ? live.filter(p => canCraft(w, p, need.family)) : [];
  const animals = live.filter(p => familyOf(p) === need.family);
  const nearest = (source: Piece, options: Piece[]) => options.filter(p => distance(source, p) <= reach)
    .sort((a, b) => distance(source, a) - distance(source, b))[0];
  const options = animals.map(animal => {
    const connected = crops.filter(crop => w.catalog.some(d => d.path === 'feed' && d.from === crop.type && d.to === animal.type));
    const food = nearest(animal, connected);
    const helper = nearest(animal, helpers);
    const score = (food ? 4 : 0) + (helper ? 2 : 0) + animal.cost;
    return { animal, crop: food ?? nearest(animal, crops), helper, score };
  });
  if (options.length) return options.sort((a, b) => b.score - a.score)[0];

  // 新来的动物优先去空闲的树旁，避免所有委托都挤在最早种下的一棵树下。
  const load = (crop: Piece) => live.filter(p => p.kind === 'feed' && distance(p, crop) <= reach).length;
  const crop = crops.sort((a, b) => load(a) - load(b))[0];
  return { animal: undefined, crop, helper: undefined };
}

export function requestPieces(w: World) {
  const visible = new Set([w.pieces[0].id]);
  for (const need of requests(w)[w.village.selected].needs) {
    const { animal, crop, helper } = requestGroup(w, need);
    for (const p of [animal, crop, helper]) if (p) visible.add(p.id);
  }
  return visible;
}

// 只加工正在准备的礼物，到达目标就留存原料。每两份原料加工一份，可以用往轮库存。
export function collect(w: World, meals: Map<Piece, bigint>, live: Piece[], reach: number): Harvest[] {
  const v = w.village;
  const output: Harvest[] = [];
  if (!meals.size) return output;
  const order = requests(w)[v.selected].needs[0];
  for (const [source, food] of meals) {
    const family = familyOf(source)!;
    const bin = v.stock[family];
    const units = Math.min(storageLimit, Number(food) * (v.souvenirs.includes(families[family].guest) ? 2 : 1));
    const before = bin.material;
    const available = before + units;
    let used = 0;
    if (order.item === 'gift' && order.family === family && bin.gift < order.amount && available >= 2) {
      const helper = canCraft(w, source, family) ? source : live.find(p => p.count && distance(source, p) <= reach && canCraft(w, p, family));
      if (helper) {
        const amount = Math.min(order.amount - bin.gift, Math.floor(available / 2), units);
        bin.gift += amount;
        used = amount * 2;
        output.push({ source, family, item: 'gift', amount, helper });
      }
    }
    bin.material = Math.min(storageLimit, available - used);
    const amount = bin.material - before;
    if (amount > 0) output.push({ source, family, item: 'material', amount });
  }
  return output;
}
