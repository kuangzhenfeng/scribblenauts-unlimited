import { Check, MailOpen, PackageOpen, PartyPopper, Send, createElement } from 'lucide';
import { entryName } from '@/core/i18n/I18n';
import { getAdjective } from '@/core/data/dictionary/adjectives';
import { canCraft, families, familyOf, ready, requests, storageLimit, wishMet, type Harvest, type Need, type Request } from '@/core/garden/requests';
import { distance, free, has, range, type World } from '@/core/garden/world';
import { forecast, type Contact } from '@/core/garden/production';
import { button, display, element, label, name } from './ui';

type Portrait = (type: string) => HTMLCanvasElement;
export function product(n: Need | Harvest) { return label(...families[n.family][n.item]); }
function progress(w: World, request: Request) {
  return request.needs.map(n => product(n) + ' ' + Math.min(n.amount, w.village.stock[n.family][n.item]) + '/' + n.amount).join(' · ');
}
function subject(request: Request) {
  const n = request.needs[0], f = families[n.family];
  return name(f.guest) + ' · ' + label(...(n.item === 'gift' ? f.story : f.wish));
}
function reward(w: World, request: Request) {
  const n = request.needs[0], f = families[n.family];
  const gifts = ['+' + display(request.coins)];
  if (!w.village.residents.includes(f.guest)) gifts.push(label('入住', 'Moves in'));
  if (n.item === 'gift' && !w.village.souvenirs.includes(f.guest)) gifts.push(label(...f.material) + ' ×2');
  if (request.feast) gifts.push(label('强化 +1', 'Perk +1'));
  if (wishMet(w, request)) gifts.push(label('永久点 +1', 'Point +1'));
  return gifts.join(' · ');
}

function wish(w: World, request: Request) {
  if (!request.theme || wishMet(w, request)) return;
  const adj = getAdjective(request.theme)!;
  const word = entryName(adj) + (adj.category === 'color' ? label('色', '') : '');
  const animal = name(families[request.needs[0].family].producers[0]);
  return label('可选 · 给' + animal + '加「' + word + '」得 1 永久点', 'Optional · Keep a ' + word + ' ' + animal + ' for 1 permanent point');
}

// 只提示当前缺的一步，详细解法留在信里。
function nextStep(w: World, need: Need, contact: Contact) {
  const f = families[need.family];
  const live = w.pieces.filter(p => p.id !== w.hand && p.id !== w.gear && !has(w, p, 'dead'));
  const sources = live.filter(p => familyOf(p) === need.family);
  const producer = f.producers[0];
  if (!sources.length) return { suggest: producer, hint: label('试试让' + name(producer) + '吃到果子', 'Feed a ' + name(producer) + ' some fruit') };
  const next = forecast(w, contact);
  const source = sources.find(p => next.fed.has(p.id));
  if (!source) {
    if (live.some(c => c.kind === 'grow' && sources.some(s => distance(c, s) <= range(w) && w.catalog.some(d => d.from === c.type && d.to === s.type && d.path === 'feed')))) {
      return { suggest: 'tree', hint: label('下轮分不到果子，给' + name(sources[0].type) + '单独种棵树', 'No fruit next cycle. Give the ' + name(sources[0].type) + ' its own tree.') };
    }
    const hint = !w.village.delivered ? label('点「树」喂羊，也可以写下苹果树', 'Tap Tree or type apple tree to feed the sheep') :
      label('把树拖到' + name(sources[0].type) + '身上，碰一下就能自动投喂', 'Touch a tree to the ' + name(sources[0].type) + ' to start feeding');
    return { suggest: 'tree', hint };
  }
  const output = next.goods.find(g => g.family === need.family && g.item === need.item);
  if (need.item === 'gift' && !output && !live.some(p => distance(source, p) <= range(w) && canCraft(w, p, need.family))) {
    const trait = f.traits[0];
    const word = trait && entryName(getAdjective(trait));
    const hint = trait ? label('让' + name(source.type) + '带上「' + word + '」，或试试附近的帮手', 'Try a ' + word + ' ' + name(source.type) + ' or a helper') :
      label('给' + name(source.type) + '找个会魔法的邻居', 'Find a magical neighbor for the ' + name(source.type));
    return { suggest: f.helpers[0], hint };
  }
  if (!output) return { hint: label('两份原料做一份礼物，给树浇水能增产', 'Two materials per gift. Water a tree to grow more.') };
  return { hint: label('下轮', 'Next ') + product(output) + ' +' + output.amount + label('，给树浇水能增产', ' · Water a tree for more') };
}

export function showLetter(root: HTMLElement, w: World, contact: Contact, portrait: Portrait, open: () => void, send: (page: number, index: number) => void) {
  const { selected, delivered } = w.village;
  const request = requests(w)[selected];
  const guest = families[request.needs[0].family].guest;
  const missing = request.needs.find(n => w.village.stock[n.family][n.item] < n.amount);
  const step = missing && nextStep(w, missing, contact);
  const card = button(subject(request), open);
  card.className = 'g-letter';
  const title = element('b', '', subject(request));
  if (request.feast) title.prepend(createElement(PartyPopper));
  card.replaceChildren(portrait(guest), title, element('span', '', progress(w, request)), createElement(MailOpen));
  const hint = !free(w) && step?.suggest ? label('容量已满，回收闲置造物或升级容量', 'Recycle an object or upgrade capacity') : step?.hint;
  const action = missing ? button(label('查看委托', 'Requests'), open, PackageOpen) : button(label('交付', 'Deliver'), () => send(delivered, selected), Send);
  action.className = 'g-send';
  const row = element('div', 'g-request');
  row.append(element('div', '', hint ?? wish(w, request) ?? reward(w, request)), action);
  root.classList.toggle('packed', !missing);
  root.replaceChildren(card, row);
  return step?.suggest;
}

export function buildLetters(panel: HTMLElement, w: World, portrait: Portrait, select: (i: number) => void,
                             send: (page: number, index: number) => void, create: (type: string, need: Need) => void, visit: (home: number) => void) {
  const v = w.village;
  const page = v.delivered;
  const offers = requests(w);
  const board = element('div', 'g-mail');
  const summary = element('div', 'g-friends');
  summary.append(element('b', '', label('已交付 ', 'Delivered ') + page), createElement(PartyPopper),
    offers[0].feast ? label('聚会订单 · 额外强化', 'Party · bonus perk') : label('再交付 ', 'Party in ') + (4 - page % 4) + label(' 单办聚会', ' deliveries'));
  board.append(summary);
  const updates = offers.map((offer, i) => {
    const active = i === v.selected;
    const guest = families[offer.needs[0].family].guest;
    const row = button(subject(offer), () => select(i));
    row.setAttribute('aria-pressed', String(active));
    row.className = 'g-envelope';
    const amounts = element('span');
    const state = element('b');
    row.replaceChildren(portrait(guest), element('strong', '', subject(offer)), amounts, element('small', '', reward(w, offer)), state);
    board.append(row);
    return () => {
      amounts.textContent = progress(w, offer);
      state.textContent = ready(v, offer) ? label('可交付', 'Ready') : active ? label('准备中', 'Active') : label('换这封', 'Select');
    };
  });
  const order = offers[v.selected];
  const extra = wish(w, order);
  if (extra) board.append(element('strong', '', extra));
  const deliver = button(label('交付', 'Deliver') + '  +' + display(order.coins), () => send(page, v.selected), Send);
  deliver.className = 'g-deliver';
  board.append(deliver);
  for (const n of order.needs) {
    const f = families[n.family];
    const recipe = element('div', 'g-formula');
    recipe.append(element('b', '', product(n) + '  ·  ' + label('点下方造物或自己写', 'Tap to create or write your own')));
    const pairs = ['tree', ...f.producers.slice(0, 2)];
    recipe.append(element('span', '', label('用树、花或草投喂' + f.producers.slice(0, 3).map(name).join('、') + '，可得' + label(...f.material) + '。',
      'Feed ' + f.producers.slice(0, 3).map(name).join(' / ') + ' from a tree, flowers or grass for ' + label(...f.material) + '.')));
    if (n.item === 'gift') {
      pairs.push(...f.helpers.slice(0, 2));
      const helpers = f.helpers.slice(0, 3).map(name).join(' / ');
      const trait = f.traits[0] && entryName(getAdjective(f.traits[0]));
      const alt = trait ? label('，也可以给动物加「' + trait + '」', ' or make the animal ' + trait) : '';
      recipe.append(element('span', '', label('把 ' + helpers + ' 放在动物旁' + alt + '。进食时每两份原料做一份礼物。',
        'Put ' + helpers + ' nearby' + alt + '. Each meal crafts with 2 materials.')));
    }
    const line = element('div');
    for (const type of pairs) {
      const item = button(name(type), () => create(type, n));
      item.prepend(portrait(type));
      line.append(item);
    }
    recipe.append(line);
    board.append(recipe);
  }
  board.append(element('h3', '', label('居民 ', 'Neighbors ') + v.residents.length + '/' + families.length + label(' · 仓库每种上限 ', ' · Storage per item ') + storageLimit));
  const shelf = element('div', 'g-shelf');
  for (const [i, f] of families.entries()) {
    const movedIn = v.residents.includes(f.guest);
    const item = button(name(f.guest), () => visit(f.home));
    const stock = element('small');
    item.disabled = !movedIn;
    item.replaceChildren(portrait(f.guest), name(f.guest), stock);
    if (v.souvenirs.includes(f.guest)) item.append(createElement(Check));
    updates.push(() => { stock.textContent = label(...f.material) + ' ' + v.stock[i].material + ' · ' + label(...f.gift) + ' ' + v.stock[i].gift; });
    shelf.append(item);
  }
  board.append(shelf, element('p', '', label('交付后居民入住，点头像拜访。首次送礼永久双倍采收该原料。仅加工当前委托，换单保留库存。',
    'Deliver to welcome a neighbor, then tap to visit. First gift doubles their harvest forever. Only the selected request crafts. Stock carries over.')));
  panel.append(board);
  return () => {
    for (const update of updates) update();
    deliver.disabled = !ready(v, order);
  };
}
