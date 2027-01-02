import { Apple, Factory, Flame, Sailboat, Sprout, Trees, WandSparkles, Waves, Wheat, Wind, createElement, type IconNode } from 'lucide';
import { festivalStart, festivalEnd, harvestFactor, forecast, type Contact } from '@/core/garden/production';
import { districtLevel, districtOf, districtYield, milestones, regionAt } from '@/core/garden/valley';
import { deliveryCycles, deliveryFactors, names, orders, type Order, type Piece, type Text, type World } from '@/core/garden/world';
import { button, display, element, label, name } from './ui';

export const places: [Text, Text, IconNode][] = [
  [['溪边果园', 'Riverside'], ['把树移到桥边，让动物吃到果子。产量翻倍，产果收益', 'Feed animals from a riverside tree. Double fruit, harvest'], Trees],
  [['花田牧场', 'Pasture'], ['在花田放羊，再在羊旁种树。场内动物优先进食，收益', 'Place a sheep here, then a tree. Pasture animals eat first. Feeding'], Wheat],
  [['风车工坊', 'Windmill'], ['在风车前给发电机供电。机械收益', 'Power a generator by the mill. Power'], Wind],
  [['雪泉水车', 'Snowmill'], ['水灌溉树，果子远送牧场里已认识的动物。灌溉收益', 'Water a tree to ship fruit to known pasture animals. Irrigation'], Sprout],
  [['赤岩熔炉', 'Ember forge'], ['用火烧水，每轮多蓄 1 格能量。热量收益', 'Heat water with fire to gain an extra charge per cycle. Heat'], Flame],
  [['星晶花园', 'Crystal grove'], ['让魔杖接触树，复制时间减半，通电再减半。复制收益', 'Touch a wand to a tree to copy twice as fast. Power doubles speed again. Magic'], WandSparkles],
];

export const cargo: Record<Order, [Text, Text, IconNode]> = {
  market: [['鲜果集市', 'Fruit market'], ['同一棵树喂到两种动物。试试用水灌溉果园里的树，旁边放羊和马。', 'Feed two species from one tree. Try watering an orchard tree beside a sheep and a horse.'], Apple],
  canal: [['雪泉渡船', 'Snowmill ferry'], ['雪泉的水灌溉树，果子送到花田牧场。先让树和动物接触，牧场要留有食量。', 'Water a tree at the snowmill. Ship fruit to a hungry pasture animal that has eaten from a tree before.'], Waves],
  works: [['星火工坊', 'Starfire works'], ['把燃烧、灌溉、发电和复制连在同一条线上。试试用魔杖同时连接水和发电机。', 'Connect heat, irrigation, power and copying in one chain. Touch a wand to both the water and generator.'], Factory],
};

export const harborName: Text = ['湖湾码头', 'Harbor'];

export function buildHarbor(panel: HTMLElement, w: World, contact: Contact, accepted: (message: string) => void) {
  panel.append(element('p', '', label('选一张订单自动装货。每达标 3 轮，收益最高的达标生产线获得一次加成。换单保留进度。', 'Choose an order. Every third qualifying cycle boosts the most profitable matching chain. Switching keeps your progress.')));
  const states = orders.map(order => {
    const [title, hint, icon] = cargo[order];
    const status = element('small');
    const option = button(label(...title), () => {
      w.shipping = { order, loads: w.shipping?.loads ?? {} };
      panel.hidden = true;
      accepted(label(...title) + label(' · 达标后每 3 轮自动交付', ' · Ships every 3 qualifying cycles'));
    });
    option.className = 'g-card';
    option.classList.toggle('active', w.shipping?.order === order);
    option.replaceChildren(createElement(icon), element('strong', '', label(...title) + ' ×' + deliveryFactors[order]), element('span', '', label(...hint)), status);
    panel.append(option);
    return status;
  });
  return () => {
    const { chains } = forecast(w, contact);
    orders.forEach((order, index) => {
      const loads = w.shipping?.loads[order] ?? 0;
      const ready = chains.some(c => c.orders.includes(order));
      const selected = w.shipping?.order === order;
      const action = selected ? label('已接单', 'Active') : label('接单', 'Accept');
      const state = ready ? label('可装货', 'Ready') : label('待接通', 'Needs connections');
      states[index].textContent = [action, state, label('装货 ', 'Loads ') + loads % deliveryCycles + '/' + deliveryCycles,
        label('已交付 ', 'Shipped ') + Math.floor(loads / deliveryCycles)].join(' · ');
    });
  };
}

export function buildLedger(panel: HTMLElement, w: World, contact: Contact, locate: (piece: Piece) => void, harborMenu: () => void) {
  const total = element('strong', 'g-harvest');
  const charge = element('small', 'g-charge');
  const lines = element('div', 'g-lines');
  panel.append(total, charge, element('p', '', label('点生产线查看位置。共用物体可连锁，从第三种交互开始，每多一种收益翻倍。', 'Select a chain to locate it. Connect systems through shared objects. Each system from the third doubles income.')), lines,
    button(label(...harborName), harborMenu, Sailboat));
  return () => {
    const next = forecast(w, contact);
    total.textContent = label('下轮预计 +', 'Next cycle +') + display(next.income) + label(' · 每 5 秒', ' · every 5s');
    charge.textContent = label('发电机充能 ', 'Generator charge ') + w.charge + label('/8 · 每轮最多充 2 格，满格触发全场 ×5', '/8 · Up to 2 per cycle, then 5× income');
    lines.replaceChildren();
    if (!next.chains.length) lines.append(element('p', '', label('还没有运转的生产线。把树拖到小羊上试试。', 'No active chains. Drag a tree onto the sheep.')));
    const objects = new Map(w.pieces.map(p => [p.id, p]));
    for (const chain of next.chains) {
      const members = chain.ids.map(id => objects.get(id)!);
      const types = [...new Set(members.map(p => name(p.type)))];
      const title = types.slice(0, 5).join(' + ') + (types.length > 5 ? ' …' : '');
      const item = button(title, () => locate(members[0]));
      const sites = [...new Set(members.map(districtOf).filter(i => i >= 0))];
      const location = sites.length ? sites.map(i => label(...places[i][0])).join(' → ') : label('自由区域', 'Open ground');
      const shipping = chain.delivery ? label(' · 交付 ', ' · Shipping ') + label(...cargo[chain.delivery][0]) : '';
      item.replaceChildren(element('strong', '', title), element('b', '', '+' + display(chain.income)),
        element('small', '', location + shipping), element('small', '', chain.paths.map(k => label(...names[k])).join(' · ') + ' ×' + chain.factor));
      lines.append(item);
    }
  };
}

export function harvestText(w: World) {
  return label('丰收 ×', 'Harvest ×') + harvestFactor(w.streak, w.activeSites.length);
}

export function yieldText(w: World, i: number) {
  const resident = regionAt(w.pieces[0]);
  return ' ×' + districtYield(w, i, resident) + (i === resident ? label('（旅人驻留）', ' (resident)') : '');
}

export function buildDistricts(panel: HTMLElement, w: World, showSite: (index: number) => void) {
  const status = element('strong', 'g-harvest');
  const grid = element('div', 'g-districts');
  panel.append(status, element('p', '', label('果园、牧场、工坊连续运转 3 轮，开启 6 轮丰收 ×5。丰收时六地齐开升至 ×15。旅人驻留让当地专长收益翻倍。', 'Run the orchard, pasture and windmill for 3 cycles for up to 6 cycles of 5× income. All six raise it to 15×. The traveler doubles a local specialty.')), grid);
  const tiers: Text[] = [['地台', 'Platform'], ['小屋', 'House'], ['商铺', 'Shop']];
  const rows = places.map(([title, hint, icon], i) => {
    const item = button(label(...title), () => showSite(i));
    item.className = 'g-perk g-district';
    const heading = element('strong');
    const state = element('small');
    heading.append(createElement(icon), label(...title), state);
    const description = element('span');
    const progress = element('progress');
    const stage = element('small');
    item.replaceChildren(heading, description, progress, stage);
    grid.append(item);
    return () => {
      const rounds = w.districts[i];
      const level = districtLevel(rounds);
      const target = milestones[level];
      const active = w.activeSites.includes(i);
      item.classList.toggle('running', active);
      state.textContent = active ? label('运转中', 'Active') : rounds ? label('已停产', 'Idle') : label('待开工', 'New');
      description.textContent = label(...hint) + yieldText(w, i);
      progress.max = target ?? milestones.at(-1)!;
      progress.value = rounds;
      stage.textContent = target ? label(...tiers[level]) + ' · ' + rounds + '/' + target + label(' 轮', ' cycles') : label('商铺已建成', 'Shop complete');
    };
  });
  const summary = element('small');
  panel.append(summary);
  return () => {
    status.textContent = w.streak >= festivalStart
      ? harvestText(w) + label(' · 后续最多 ', ' · Up to ') + (festivalEnd - w.streak) + label(' 轮', ' more cycles')
      : label('核心三地连续运转 ', 'Core streak ') + w.streak + '/' + festivalStart + label(' 轮', ' cycles');
    for (const update of rows) update();
    summary.textContent = label('点选地点查看范围 · 本局丰收 ', 'Select to locate · Harvests ') + w.festivals;
  };
}
