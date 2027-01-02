import { Boxes, Coins, Droplets, Expand, Feather, Flame, Rabbit, Trees, WandSparkles, Zap, createElement, type IconNode } from 'lucide';
import { capacity, cards, names, paths, range, slots, talents, upgradeCost, type Card, type Path, type Text, type World } from '@/core/garden/world';
import { forecast, type Contact } from '@/core/garden/production';
import { button, display, element, incomeChange, label, name } from './ui';

const recipes: Record<Path, [IconNode, string, string, Text]> = {
  grow: [Trees, 'tree', 'sheep', ['果子被吃掉才有收益。灌溉可增产，溪边果园让总产量翻倍。', 'Fruit earns when eaten. Water boosts production and the orchard doubles it.']],
  feed: [Rabbit, 'apple', 'sheep', ['苹果吃完就消失，树能持续供果。吃到东西的动物每 6 分钟繁殖一次。', 'Apples are consumed. Trees keep producing. Fed animals breed every 6 minutes.']],
  rain: [Droplets, 'water', 'tree', ['每份水优先灌溉近处一份作物，多结一批果子。雪泉灌溉的果实还能送到牧场。', 'One water unit irrigates one nearby crop. The snowmill ships that fruit to the pasture.']],
  power: [Zap, 'lightning', 'generator', ['每份电优先供给近处一份负载。每轮最多充 2 格，满 8 格全场五倍，每份电催熟一份作物。', 'Each power serves one nearby load. Gain up to 2 charges per cycle. At 8, earn 5× and ripen one crop per power.']],
  burn: [Flame, 'fire', 'water', ['基础火焰可同时加热两份材料，热水灌溉收益翻四倍。在赤岩熔炉烧水每轮多蓄一格。', 'A fire heats two units. Hot irrigation earns 4×. Boiling at the forge adds a burst charge.']],
  copy: [WandSparkles, 'wand', 'tree', ['基础魔杖每 6 分钟复制两件不同原件，星晶花园与通电各减半。魔法源需通电，每小时复制一次，星晶花园内半小时一次。', 'Copy up to two originals every 6 minutes. The grove and power each halve the interval. Magic sources require power and copy hourly, or half-hourly in the grove.']],
};

export function buildCodex(panel: HTMLElement, w: World, illustration: (key: string) => HTMLCanvasElement, create: (type: string) => void) {
  const pages = element('div', 'g-notebook');
  const tabs = element('div', 'g-tabs');
  const entries = element('div', 'g-entries');
  const illustrated = (type: string) => {
    const item = button(name(type), () => create(type));
    item.prepend(illustration(type));
    return item;
  };
  const show = (path: Path) => {
    for (const tab of tabs.querySelectorAll('button')) tab.setAttribute('aria-pressed', String(tab.dataset.path === path));
    const [, from, to, hint] = recipes[path];
    const example = element('div', 'g-recipe');
    example.append(illustrated(from), '+', illustrated(to), element('p', '', label(...hint)));
    entries.replaceChildren(example);
    const list = w.catalog.filter(d => d.path === path);
    entries.append(element('h3', '', label('已发现 ', 'Discovered ') + list.length));
    if (!list.length) entries.append(element('p', '', label('点上面的物体创造，让两者接触，首次发现可获奖励。', 'Create the example objects and bring them into contact for a discovery bonus.')));
    for (const d of list) {
      const tier = [label('组合', 'Pair'), label('规律', 'Rule'), label('连锁', 'Chain')][d.tier - 1];
      const text = d.tier === 3 ? paths.filter(k => d.to.split('+').includes(k)).map(k => label(...names[k])).join(' + ')
        : name(d.from) + ' → ' + name(d.to);
      const row = element('div', 'g-discovery');
      const seen = w.repeat.includes(d.key);
      row.append(element('small', '', tier), element('span', '', text), element('small', seen ? 'seen' : '',
        seen ? label('本局已触发', 'Found this run') : label('复现 +', 'Repeat +') + (d.tier === 3 ? 15 : 5)));
      entries.append(row);
    }
    for (const rule of w.rules.filter(rule => rule.path === path)) {
      entries.append(element('p', '', name(rule.from) + ' + ' + name(rule.to) + ' → ' + (rule.name || label(...names[path]))));
    }
  };
  for (const path of paths) {
    const tab = button(label(...names[path]), () => show(path), recipes[path][0]);
    tab.dataset.path = path;
    tabs.append(tab);
  }
  pages.append(tabs, entries);
  if (w.created.length) {
    const list = element('div', 'g-list');
    for (const type of w.created) list.append(illustrated(type));
    pages.append(element('h3', '', label('再次创造', 'Create again')), list);
  }
  show(w.catalog.at(-1)?.path ?? 'grow');
  panel.append(pages);
}

const scopes: [IconNode, Text, (w: World) => number][] = [
  [Boxes, ['创造容量', 'Capacity'], capacity],
  [Feather, ['形容词槽位', 'Word slots'], slots],
  [Expand, ['自动范围', 'Reach'], range],
];

export function buildUpgrades(panel: HTMLElement, w: World, contact: Contact, changed: () => void) {
  const page = element('div', 'g-shop');
  const toolbar = element('div', 'g-budget');
  const funds = element('strong');
  const income = element('small');
  const settings = element('div', 'g-purchase');
  let count = 1;
  for (const size of [1, 5]) {
    const option = button(label('升 ', '+') + size + label(' 级', ' levels'), () => { count = size; update(); });
    option.dataset.count = String(size);
    settings.append(option);
  }
  toolbar.append(funds, income, settings);
  const global = element('div', 'g-invest');
  const systems = element('div', 'g-invest');
  const reach = element('small', 'g-range-note');
  const rows: ((before: bigint, active: Set<Path>) => void)[] = [];
  function add(title: string, icon: IconNode, key: Path | number) {
    const level = () => typeof key === 'number' ? w.global[key] : w.levels[key] ?? 0;
    const increase = (target: World) => {
      if (typeof key === 'number') target.global[key] += count;
      else target.levels[key] = level() + count;
    };
    const option = button(title, () => {
      const price = upgradeCost(key, level(), count);
      if (w.balance < price) return;
      w.balance -= price;
      increase(w);
      changed();
      update();
    });
    const rank = element('small');
    const effect = element('span');
    const price = element('b');
    option.replaceChildren(createElement(icon), element('strong', '', title), rank, effect, price);
    (typeof key === 'number' ? global : systems).append(option);
    rows.push((before, active) => {
      const total = upgradeCost(key, level(), count);
      price.replaceChildren(createElement(Coins), display(total));
      option.disabled = total > w.balance;
      rank.textContent = 'Lv.' + level() + ' → ' + (level() + count);
      if (typeof key === 'number') {
        const value = scopes[key][2];
        const copy = { ...w, global: [...w.global] };
        increase(copy);
        const now = value(w), after = value(copy);
        effect.textContent = Number(now.toFixed(2)) + ' → ' + Number(after.toFixed(2));
        if (key === 2) {
          effect.textContent += label(' · 面积 +', ' · Area +') + (100 * ((after / now) ** 2 - 1)).toFixed(1) + '%';
          const delta = forecast(w, contact, increase).income - before;
          const impact = element('strong', delta < 0n ? 'loss' : '', label('扩大范围后，', 'With more reach · ') + incomeChange(delta));
          reach.replaceChildren(impact, label('。仅影响已发现的组合，供需仍受产能限制。局内和永久等级合计，半径增幅逐级递减。', '. Only discovered pairs within capacity can run. Run and permanent levels share diminishing returns.'));
        }
      } else if (active.has(key)) {
        const next = forecast(w, contact, increase);
        effect.textContent = incomeChange(next.income - before);
      } else effect.textContent = label('下轮未生产', 'Idle next cycle');
    });
  }
  scopes.forEach(([icon, title], i) => add(label(...title), icon, i));
  for (const path of paths) add(label(...names[path]), recipes[path][0], path);
  page.append(toolbar, global, reach,
    element('h3', '', label('交互收益', 'Interaction yields')), systems);
  if (w.talent || Object.keys(w.buffs).length) {
    const perks = element('details');
    perks.append(element('summary', '', label('本局天赋与强化', 'Talent and perks')));
    if (w.talent) perks.append(element('p', '', label(...talents[w.talent])));
    for (const key of Object.keys(w.buffs) as Card[]) perks.append(element('p', '', label(...cards[key]) + ' ×' + w.buffs[key]));
    page.append(perks);
  }
  panel.append(page);
  function update() {
    const base = forecast(w, contact);
    const before = base.income;
    const active = new Set(base.chains.flatMap(c => c.paths));
    funds.replaceChildren(createElement(Coins), display(w.balance));
    income.textContent = label('下轮预计 +', 'Forecast +') + display(before);
    for (const option of settings.querySelectorAll('button')) option.setAttribute('aria-pressed', String(Number(option.dataset.count) === count));
    for (const row of rows) row(before, active);
  }
  return update;
}
