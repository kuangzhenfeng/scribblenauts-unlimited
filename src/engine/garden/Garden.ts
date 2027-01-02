import { ArrowLeft, BookOpen, RotateCcw, Feather, Sparkles, X, User, Bot, Plus, Minus, ArrowUpFromLine, ArrowDown, createElement,
  Zap, Coins, Boxes, MapPinned, MapPin, Activity, Map as MapIcon, Sailboat, Move, Focus, Layers } from 'lucide';
import { entryName } from '@/core/i18n/I18n';
import { getEntry } from '@/core/data/dictionary/Dictionary';
import { getAdjective } from '@/core/data/dictionary/adjectives';
import { loadSettings } from '@/core/data/settings/SettingsStore';
import { sfx } from '@/audio/SoundEffects';
import { approximate } from '@/core/ai/garden';
import { advance, forecast, produce, cycleMs, fullEnergy, burstFactor, festivalStart } from '@/core/garden/production';
import { families, familyOf, fulfill, requestGroup, requestPieces, requests, wishMet } from '@/core/garden/requests';
import { buildLetters, product, showLetter } from './Letters';
import { districts, districtOf, harbor, milestones, regionAt } from '@/core/garden/valley';
import { deliveryCycles, permanentCost, quantity, range } from '@/core/garden/world';
import { place, previewPlacement, type Placement } from '@/core/garden/placement';
import { adjectives, capacity, cost, draw, free, has, move, names, noun, paths, remove, reward, slots, split, stages, strategies, talents, type Piece, type World, type Text } from '@/core/garden/world';
import { Book, initPhysics } from './Book';
import { button, display, element, growth, incomeChange, label, name } from './ui';
import { quickTypes } from './Figures';
import { buildCodex, buildUpgrades } from './Notebook';
import { Traveler } from '@/core/garden/Traveler';
import { GardenFeedback } from './GardenFeedback';
import { GardenSession } from './GardenSession';
import { GardenAi } from './GardenAi';
import { bindGardenInput } from './GardenInput';
import { buildDistricts, buildHarbor, buildLedger, cargo, harborName, harvestText, places, yieldText } from './ProductionPanels';
import { buildPerks } from './Perks';
import './garden.css';

export class Garden {
  private readonly session = new GardenSession(conflict => {
    if (!conflict) return this.feedback.toast(label('保存失败，稍后重试', 'Save failed · retrying'));
    this.active = false;
    this.ai.reset();
    this.open(label('其他窗口更新了存档', 'Save changed elsewhere'));
    this.panel.append(button(label('重新加载', 'Reload'), this.leave));
  });
  private get world() { return this.session.world; }
  private book!: Book;
  private active = false;
  private lastPaint = 0;
  private selected?: number;
  private input = element('input');
  private status = element('div', 'g-status');
  private choices = element('div');
  private mission = element('div', 'g-mission');
  private highlighted = -1;
  private anchor?: { x: number; z: number };
  private anchorPin = element('div', 'g-anchor');
  private moving?: number;
  private mapTitle = element('strong');
  private mapSummary = element('span');
  private sitePins = places.map(([title], i) => button(label(...title), () => this.showSite(i)));
  private pier = button(label(...harborName), () => {
    if (this.moving) this.relocate(harbor);
    else { this.locate(harbor); this.harborMenu(); }
  }, Sailboat);
  private mapButton = button(label('建设', 'Build'), () => this.siteMenu(), MapPinned);
  private quick = element('div', 'g-quick');
  private power = element('div');
  private clock = element('progress');
  private income = button(label('查看生产', 'Production'), () => this.ledger(), Activity);
  private orderButton = button(label(...harborName), () => this.harborMenu(), Sailboat);
  private activity = element('div', 'g-activity');
  private lastIncome?: bigint;
  private readonly feedback = new GardenFeedback();
  private previewLabel = element('div', 'g-preview');
  private pendingPlacement?: Placement;
  private ghost?: Piece;
  private inspector = element('div', 'g-selection');
  private panel = element('section', 'g-panel');
  private updatePanel?: () => void;
  private controller = new AbortController();
  private gestures!: ReturnType<typeof bindGardenInput>;
  private following = false;
  private traveler = new Traveler();
  private mode = element('div');
  private focusButton = button('', () => this.toggleFocus());
  private focusEnabled?: boolean;
  private aiButton!: HTMLButtonElement;
  private contact = (a: Piece, b: Piece) => this.book.contact(a, b);
  private readonly ai = new GardenAi(this.contact, burst => {
    if (burst) this.feedback.burst(burst, this.world, this.book, this.panel.hidden);
    this.refresh();
    void this.session.save();
  }, (piece, trait) => {
    this.feedback.toast(name(piece.type) + ' → ' + this.kindName(piece) + ' · ' + (trait ?? ''));
  }, () => this.feedback.toast(label('继续使用本地能力', 'Using local abilities')));

  constructor(private root: HTMLElement, private leave: () => void) {}

  async start() {
    const [, book] = await Promise.all([this.session.load(), Book.assets(), initPhysics]);
    if (this.controller.signal.aborted) { book.dispose(); return; }
    this.book = book;
    this.build();
    await this.resume();
  }

  private async resume() {
    const previous = this.world;
    this.root.inert = true;
    try {
      const resumed = await this.session.resume(percent => {
        this.panel.hidden = true;
        this.feedback.progress(percent);
      });
      if (!resumed || this.controller.signal.aborted) return;
    } finally {
      this.root.inert = false;
    }
    if (this.world !== previous) {
      this.updatePanel = undefined;
      this.feedback.toast(label('离线收益 +', 'Offline +') + display(this.world.total - previous.total)
        + label(' · 待选 +', ' · Picks +') + (this.world.pending - previous.pending));
    }
    this.active = true;
    this.refresh();
    if (await this.session.save() && this.active) this.talent();
  }

  private get target() { return this.world.pieces.find(p => p.id === this.selected); }

  private build() {
    const root = this.root;
    root.removeAttribute('style');
    root.replaceChildren(this.book.canvas);
    const bar = element('header');
    this.aiButton = button('AI', () => {
      const s = loadSettings();
      if (!this.world.ai && (!s.aiModel || !s.aiBaseUrl)) return this.feedback.toast(label('请在设置中配置 AI 模型和地址', 'Set a model and URL in Settings'));
      this.world.ai = !this.world.ai;
      this.ai.reset();
      this.refresh(); void this.session.save();
    }, Bot);
    bar.append(button(label('返回', 'Back'), async () => {
      if (await this.session.save()) this.leave();
    }, ArrowLeft, true), this.status, this.aiButton,
      button(label('图鉴', 'Codex'), () => this.codex(), BookOpen),
      button(label('升级', 'Upgrade'), () => this.upgrades(), Plus),
      button(label('转生', 'Rebirth'), () => this.prestige(), RotateCcw));
    const tools = element('aside');
    tools.append(
      button(label('放大', 'Zoom in'), () => this.zoom(1.2), Plus, true),
      button(label('缩小', 'Zoom out'), () => this.zoom(1 / 1.2), Minus, true),
      this.focusButton,
      button(label('查看全景', 'Overview'), () => this.setMap(true), MapIcon),
    );
    const dock = element('footer');
    const form = element('form');
    this.input.placeholder = label('写下物体，或为选中物体添加形容词', 'Write a noun or edit with an adjective');
    this.input.maxLength = 90;
    this.input.setAttribute('aria-label', this.input.placeholder);
    const write = button(label('创造', 'Create'), () => {}, Feather);
    write.type = 'submit';
    form.append(this.input, write);
    form.onsubmit = event => { event.preventDefault(); this.write(this.input.value.trim()); };
    for (const type of quickTypes) {
      const item = button(name(type), () => this.create(type, []));
      item.title = name(type) + label(' · 点击创造，拖到书页试摆', ' · Click to create or drag to preview');
      item.prepend(this.book.figures.illustration(this.world, type));
      item.dataset.type = type;
      this.quick.append(item);
    }
    dock.append(this.inspector, this.quick, form);
    const left = element('div', 'g-left');
    left.append(this.mode, this.mapButton, this.choices, this.power);
    const mapHead = element('div', 'g-map-head');
    const mapActions = element('nav', 'g-map-actions');
    const mapPlaces = element('div', 'g-map-places');
    mapHead.append(this.mapTitle, this.mapSummary);
    mapActions.append(button(label('返回原处', 'Return'), () => this.setMap(false), ArrowLeft),
      button(label('找到旅人', 'Traveler'), () => this.locate(this.world.pieces[0]), User),
      button(label('建设', 'Build'), () => this.siteMenu(), MapPinned));
    for (const [i, pin] of this.sitePins.entries()) {
      pin.className = 'g-site';
      pin.hidden = true;
      pin.replaceChildren(createElement(places[i][2]), element('span', '', label(...places[i][0])));
      mapPlaces.append(button(label(...places[i][0]), () => this.showSite(i), places[i][2]));
      root.append(pin);
    }
    this.anchorPin.append(createElement(MapPin));
    this.anchorPin.hidden = true;
    this.pier.className = 'g-site g-pier';
    this.pier.hidden = true;
    root.append(mapHead, mapActions, mapPlaces, this.anchorPin, this.pier);
    this.activity.append(this.income, this.orderButton);
    this.clock.max = cycleMs;
    this.clock.setAttribute('aria-label', label('下一轮自动生产', 'Next production cycle'));
    root.append(this.feedback.earnings, bar, this.mission, tools, left, this.feedback.notice, dock, this.previewLabel, this.panel);
    this.controls();
    this.bind();
  }

  private toggleFocus() {
    this.focusEnabled = !this.book.focused;
    this.highlighted = -1;
    this.anchor = undefined;
    this.selected = undefined;
    this.following = false;
    this.controls();
    this.refresh();
  }

  private updateFocus(center: boolean) {
    const w = this.world;
    const available = w.pieces.length > 3;
    const enabled = this.focusEnabled ?? w.pieces.length >= 12;
    const active = available && enabled && !this.following && !this.book.overview && this.highlighted < 0;
    const previous = this.book.focused;
    this.book.focused = active ? requestPieces(w) : undefined;
    if (this.book.focused && this.selected) this.book.focused.add(this.selected);
    this.focusButton.hidden = !available || this.following;
    const title = active ? label('全部造物', 'All objects') : label('聚焦委托', 'Focus request');
    this.focusButton.replaceChildren(createElement(active ? Layers : Focus), title);
    this.focusButton.title = title;
    this.focusButton.setAttribute('aria-label', title);
    if (!center || !this.book.focused || previous || this.selected || this.anchor || this.pendingPlacement) return;
    const order = requests(w)[w.village.selected];
    const need = order.needs.find(n => w.village.stock[n.family][n.item] < n.amount) ?? order.needs[0];
    const { animal, crop } = requestGroup(w, need);
    this.book.focusAt(animal ?? crop ?? w.pieces[0]);
  }

  private setMap(open: boolean, moving?: number) {
    this.gestures.clear();
    this.input.blur();
    this.moving = moving;
    this.root.classList.toggle('moving', !!moving);
    this.book.overview = open;
    this.root.classList.toggle('mapping', open);
    this.book.resize();
    this.book.frame(this.world.pieces[0], this.following);
    this.positionPins();
    this.lastPaint = 0;
    this.guide(false);
  }

  private locate(point: { x: number; z: number }, site = -1) {
    if (this.book.overview) this.setMap(false);
    if (this.book.focused) this.focusEnabled = false;
    this.panel.hidden = true;
    this.following = false;
    this.controls();
    this.anchor = undefined;
    this.highlighted = site;
    this.book.focusAt(point);
    this.book.frame(this.world.pieces[0], this.following);
    this.selected = point === this.world.pieces[0] ? 1 : undefined;
    if (site >= 0) this.selected = this.world.pieces.find(p => districtOf(p) === site)?.id;
    this.refresh();
  }

  private showSite(i: number) {
    if (this.moving) this.relocate(districts[i]);
    else this.locate(districts[i], i);
  }

  private relocate(point: { x: number; z: number }) {
    const w = this.world;
    const piece = place(w, { id: this.moving!, x: point.x, z: point.z }, this.contact);
    if (!piece) {
      this.setMap(false);
      return this.feedback.toast(label('物体已被消耗', 'Object consumed'));
    }
    const site = regionAt(piece);
    this.locate(piece, site);
    this.selected = piece.id;
    this.step(0);
    this.activate(piece);
  }

  private harborMenu() {
    this.open(label(...harborName));
    this.updatePanel = buildHarbor(this.panel, this.world, this.contact, message => {
      this.refresh();
      this.feedback.toast(message);
      void this.session.save();
    });
    this.updatePanel();
  }

  private ledger() {
    this.open(label('自动生产', 'Production'));
    this.updatePanel = buildLedger(this.panel, this.world, this.contact, piece => {
      this.locate(piece, regionAt(piece));
      this.selected = piece.id;
      this.inspect();
    }, () => this.harborMenu());
    this.updatePanel();
  }

  private siteMenu() {
    this.open(label('书页建设', 'Build the valley'));
    this.updatePanel = buildDistricts(this.panel, this.world, index => this.showSite(index));
    this.updatePanel();
  }

  private portrait = (type: string) => this.book.figures.illustration(this.world, type);

  private changeRequest() {
    this.highlighted = -1;
    this.selected = undefined;
    this.anchor = undefined;
    this.book.focused = undefined;
    this.refresh();
    void this.session.save();
    this.letters();
  }

  private letters() {
    const w = this.world;
    this.open(label('山谷来信', 'Valley mail'));
    this.updatePanel = buildLetters(this.panel, w, this.portrait, index => {
      w.village.selected = index;
      this.changeRequest();
    }, this.send, (type, need) => {
      const family = families[need.family];
      const { animal, crop } = requestGroup(w, need);
      const target = family.producers.includes(type) ? crop : animal;
      if (target) {
        this.following = false;
        this.controls();
        this.book.focusAt(target);
        this.selected = target.id;
      }
      this.panel.hidden = true;
      this.highlighted = -1;
      this.create(type, []);
    }, i => this.showSite(i));
    this.updatePanel();
  }

  private send = (page: number, index: number) => {
    const w = this.world;
    const v = w.village;
    const previous = v.residents.length, gifts = v.souvenirs.length;
    const order = fulfill(w, page, index);
    if (!order) return;
    sfx.play(order.feast ? 'burst' : 'questComplete');
    const f = families[order.needs[0].family];
    this.changeRequest();
    const message = [name(f.guest) + label('收到啦！', ' says thanks!') + ' +' + display(order.coins)];
    if (v.residents.length > previous) message.push(label('入住', 'Moved to ') + label(...places[f.home][0]));
    if (v.souvenirs.length > gifts) message.push(label(...f.material) + label('永久翻倍', ' doubled forever'));
    if (order.feast) message.push(label('聚会强化 +1', 'Party perk +1'));
    if (wishMet(w, order)) message.push(label('永久点数 +1', 'Permanent point +1'));
    this.panel.querySelector('h2')!.after(element('div', 'g-thanks', message.join(' · ')));
  };

  private guide(center = true) {
    const w = this.world;
    this.updateFocus(center);
    const next = showLetter(this.mission, w, this.contact, this.portrait, () => this.letters(), this.send);
    for (const item of this.quick.querySelectorAll('button')) {
      const highlight = this.highlighted < 0 && item.dataset.type === next && free(w) > 0;
      if (highlight && !item.classList.contains('suggested')) this.quick.scrollLeft = item.offsetLeft - this.quick.clientWidth / 2;
      item.classList.toggle('suggested', highlight);
    }
    if (this.highlighted >= 0) {
      const [place, hint, icon] = places[this.highlighted];
      const title = element('strong');
      title.append(createElement(icon), label(...place), button(label('返回委托', 'Requests'), () => { this.highlighted = -1; this.guide(); }, X));
      this.mission.classList.remove('packed');
      this.mission.replaceChildren(title, element('span', '', label(...hint) + yieldText(w, this.highlighted)));
    }
    this.root.classList.toggle('festival', w.streak >= festivalStart);
    this.sitePins.forEach((pin, i) => {
      pin.classList.toggle('running', w.activeSites.includes(i));
      pin.title = label(...places[i][0]) + (w.activeSites.includes(i) ? label(' · 上轮运转', ' · Active') : label(' · 上轮停产', ' · Idle'));
    });
    if (this.moving && this.target) {
      this.mapTitle.textContent = this.moving === 1 ? label('旅人驻留', 'Station traveler') : label('搬运 · ', 'Move · ') + name(this.target.type);
      this.mapSummary.textContent = this.moving === 1 ? label('选一处地标，当地专长收益翻倍', 'Choose a site to double its specialty') : label('点地标或空地放下，返回可取消搬运', 'Choose a spot or return to cancel');
    } else {
      this.mapTitle.textContent = label('书页地图', 'Valley map') + '  ·  ' + w.activeSites.length + '/' + districts.length + label(' 处运转', ' active');
      const resident = regionAt(w.pieces[0]);
      this.mapSummary.textContent = resident >= 0 ? label('旅人驻留 · ', 'Traveler at ') + label(...places[resident][0]) : label('点地标前往，或点书页上的任意位置', 'Choose a landmark or tap anywhere on the page');
    }
    this.mapButton.replaceChildren(createElement(MapPinned), w.streak >= festivalStart ? harvestText(w) : label('建设', 'Build'));
    if (w.total || w.shipping) {
      this.income.replaceChildren(createElement(Activity), this.lastIncome === undefined ? label('查看生产', 'Production') :
        label('上轮 +', 'Last +') + display(this.lastIncome) + ' / 5s');
      const order = w.shipping?.order;
      const loads = order ? w.shipping!.loads[order] ?? 0 : 0;
      this.orderButton.replaceChildren(createElement(Sailboat), order ? label(...cargo[order][0]) + ' ' + loads % deliveryCycles + '/' + deliveryCycles : label(...harborName));
      this.mission.append(this.activity, this.clock);
    }
    const ready = w.energy >= fullEnergy(w);
    const fire = button(ready ? label('引爆 ×', 'Burst ×') + burstFactor(w) : label('蓄力 ', 'Charge ') + w.energy + '/' + fullEnergy(w), () => {
      const result = produce(w, this.contact, undefined, true);
      if (!result.earned) return this.feedback.toast(label('先让一组物体恢复生产', 'Reconnect a production pair first'));
      this.feedback.burst(result, this.world, this.book, this.panel.hidden); this.refresh(); void this.session.save();
    }, Zap);
    fire.disabled = !ready;
    this.power.classList.toggle('ready', ready);
    this.power.hidden = !w.total && !ready;
    this.power.replaceChildren(fire);
  }

  private zoom(scale: number) {
    const book = this.book;
    if (book.overview) {
      if (scale <= 1) return;
      this.locate({ x: 0, z: 0 });
      book.zoom = book.mapZoom;
    }
    book.zoom = Math.max(book.mapZoom, Math.min(3, book.zoom * scale));
  }

  private preview(at?: Placement) {
    const w = this.world;
    this.pendingPlacement = at;
    const draft = at && previewPlacement(w, at, this.contact);
    this.ghost = draft?.ghost;
    this.book.preview(w, this.ghost, draft?.links);
    this.root.classList.toggle('placing', !!draft);
    this.previewLabel.replaceChildren();
    if (!draft) return;
    const { ghost, chain, links, immediate, next } = draft;
    const others = new Set(links.map(l => name(l.from.id === ghost.id ? l.to.type : l.from.type)));
    const heading = [name(ghost.type), ...others].slice(0, 4).join(' + ');
    const result = chain ? label('这条线 +', 'Chain +') + display(chain.income) + label(' / 轮', ' / cycle') :
      immediate.earned ? label('即时 +', 'Now +') + display(immediate.earned) : label('移近物体试试', 'Try a closer spot');
    this.previewLabel.append(element('strong', '', heading), element('span', '', result),
      element('span', '', label('下轮合计 +', 'Next cycle +') + display(next.income)));
    const goods = [...immediate.goods, ...next.goods].find(g => g.source.id === ghost.id || g.helper?.id === ghost.id ||
      links.some(link => link.to.id === g.source.id && link.from.id === ghost.id));
    if (goods) this.previewLabel.append(element('strong', '', product(goods) + ' +' + goods.amount));
  }

  private bind() {
    const { signal } = this.controller;
    this.gestures = bindGardenInput(this.root, this.book, this.quick, this.input, this.panel, signal, {
      active: () => this.active,
      following: () => this.following,
      select: id => {
        this.anchor = undefined;
        this.selected = id;
        this.highlighted = -1;
        this.guide();
        this.inspect();
      },
      anchor: point => {
        this.anchor = { x: point.x, z: point.z };
        this.highlighted = regionAt(point);
        this.guide();
      },
      navigate: point => {
        if (this.moving) this.relocate(point);
        else this.locate(point, regionAt(point));
      },
      exitMap: () => this.setMap(false),
      zoom: scale => this.zoom(scale),
      preview: at => this.preview(at),
      place: at => {
        const piece = place(this.world, at, this.contact);
        if (!piece) return this.feedback.toast(label('创造容量已满', 'Capacity full'));
        this.anchor = undefined;
        this.highlighted = this.highlighted === regionAt(piece) ? this.highlighted : districtOf(piece);
        this.selected = piece.id;
        sfx.play('type' in at ? 'spawn' : 'land');
        this.activate(piece, 'type' in at && this.world.energy >= fullEnergy(this.world));
      },
      lift: () => this.lift(),
    });
    document.addEventListener('visibilitychange', async () => {
      if (this.session.blocked || this.root.inert) return;
      this.gestures.clear();
      if (document.hidden) {
        this.ai.reset();
        this.active = false;
        await this.session.save();
      } else {
        try {
          await this.resume();
        } catch {
          this.open(label('离线结算失败', 'Offline production failed'));
          this.panel.append(button(label('返回标题页重试', 'Back to title'), this.leave));
        }
      }
    }, { signal });
    window.addEventListener('pagehide', () => { if (this.active) void this.session.save(); }, { signal });
    this.panel.hidden = true;
  }

  private write(raw: string) {
    if (!raw) return;
    const w = this.world;
    const known = w.memory.find(d => d.name === raw);
    if (known) return this.create(raw, []);
    const words = adjectives(raw);
    const p = this.target;
    const candidate = noun(raw);
    if (candidate) return this.create(candidate.type, candidate.words);
    if (words.length && p) {
      const next = [...new Set([...p.words, ...words])];
      if (next.length > slots(w)) return this.feedback.toast(label('槽位已满，点选已有形容词移除', 'Slots full · tap a word to remove'));
      if (next.length === p.words.length) return;
      const item = split(w, p);
      this.selected = item.id;
      item.words = next;
      if (words.includes('flying')) item.y = 2;
      this.input.value = '';
      this.activate(item);
      return;
    }
    if (!w.ai || words.length) return this.feedback.toast(label('请先选中目标或使用图鉴中的词条', 'Select a target or use a known word'));
    if (!free(w)) return this.feedback.toast(label('创造容量已满', 'Capacity full'));
    w.memory.push(approximate(raw));
    const item = this.create(raw, []);
    if (item) {
      this.feedback.toast(label('已按相近能力创造 · ', 'Approximation · ') + this.kindName(item));
      void this.ai.request(w, item);
    }
  }

  private create(type: string, words: string[]) {
    const w = this.world;
    const center = this.following ? w.pieces[0] : this.book.center;
    const starter = type === 'tree' && this.highlighted < 0 && !w.goals.includes('orchard')
      ? w.pieces.find(item => item.type === 'sheep' && Math.hypot(item.x - center.x, item.z - center.z) < 2) : undefined;
    const base = this.target ?? this.anchor ?? starter ?? center;
    const p = place(w, { type, words, x: base.x, z: base.z }, this.contact);
    if (!p) { this.feedback.toast(label('容量或形容词槽位不足', 'Capacity or slots full')); return; }
    this.anchor = undefined;
    this.selected = p.id;
    this.input.value = '';
    sfx.play('spawn');
    this.activate(p, w.energy >= fullEnergy(w));
    return p;
  }

  private kindName(p: Piece) {
    return paths.find(k => k === p.kind) ? label(...names[p.kind as keyof typeof names]) : name(p.type);
  }

  private activate(p: Piece, detonate = false) {
    const w = this.world;
    const result = produce(w, this.contact, p.id, detonate);
    if (result.earned) this.feedback.burst(result, this.world, this.book, this.panel.hidden);
    else if (p.id === 1 && regionAt(p) >= 0) this.feedback.toast(label(...places[regionAt(p)][0]) + label(' · 旅人驻留，专长收益翻倍', ' · Traveler doubles local specialty'));
    else {
      const next = forecast(w, this.contact);
      const line = next.chains.find(c => c.ids.includes(p.id));
      const gift = next.goods.find(g => g.helper?.id === p.id);
      this.feedback.toast(name(p.type) + (gift ? ' → ' + product(gift) : line ? label(' · 已接通，下轮这条线 +', ' · Connected, next cycle +') + display(line.income)
        : label(' · 拖到能互动的物体旁，首次需要接触', ' · Drag into contact to discover an interaction')));
    }
    this.ai.discover(w, p);
    this.refresh(); void this.session.save();
  }

  private controls() {
    this.mode.replaceChildren(button(this.following ? label('全局', 'World') : label('接管', 'Pilot'), () => {
      this.following = !this.following;
      this.anchor = undefined;
      this.book.focusAt(this.world.pieces[0]);
      this.highlighted = -1;
      this.selected = 1;
      this.gestures.clear(); this.controls(); this.refresh();
    }, User));
    if (!this.following) return;
    const arrows = element('div', 'g-arrows');
    for (const [code, text] of [['KeyW', 'W'], ['KeyA', 'A'], ['KeyS', 'S'], ['KeyD', 'D']]) {
      const b = button(text, () => {});
      b.onpointerdown = e => { b.setPointerCapture(e.pointerId); this.gestures.keys.add(code); };
      b.onlostpointercapture = () => this.gestures.keys.delete(code);
      arrows.append(b);
    }
    this.mode.append(arrows, button(label('跳跃', 'Jump'), () => this.lift(), ArrowUpFromLine));
  }

  private lift() {
    if (this.traveler.lift(this.world)) sfx.play('jump');
  }

  private step(delta: number) {
    const w = this.world;
    const hero = w.pieces[0];
    const site = regionAt(hero);
    const piloting = this.following && this.panel.hidden && !this.book.overview;
    const { dx, dz } = this.gestures;
    this.traveler.step(w, delta, piloting ? dx : 0, piloting ? dz : 0);
    if (!piloting || (!dx && !dz)) return;
    const target = this.target;
    if (target && Math.hypot(hero.x - target.x, hero.z - target.z) > 3) {
      this.selected = hero.id;
      this.inspect();
    }
    if (regionAt(hero) !== site) { this.guide(); this.inspect(); }
  }

  private inspect() {
    const panel = this.inspector;
    panel.replaceChildren();
    const w = this.world, p = this.target;
    if (!p) return;
    const stack = p.count > 1n ? ' ×' + display(p.count) : '';
    panel.append(element('strong', '', name(p.type) + stack + ' · Lv.' + p.level + label(' · 词槽 ', ' · Words ') + p.words.length + '/' + slots(w)));
    const rates: Partial<Record<Piece['kind'], Text>> = {
      rain: ['供水', 'Water'], power: ['供电', 'Power'], motor: ['用电', 'Load'], copy: ['复制', 'Copy'],
      burn: ['加热', 'Heat'], grow: ['基础产量', 'Base yield'], feed: ['食量', 'Appetite'],
    };
    const rate = rates[p.kind];
    const family = familyOf(p);
    if (family !== undefined) panel.append(element('span', '', label('进食产出 · ', 'Feed for ') + label(...families[family].material)));
    if (rate) {
      const units = p.kind === 'feed' ? (has(w, p, 'hungry') ? 4n : 2n) : p.kind === 'burn' || p.kind === 'copy' ? 2n : 1n;
      panel.append(element('span', 'g-rate', label(...rate) + ' ' + display(quantity(w, p) * units)));
    }
    const site = p.id === 1 ? regionAt(p) : districtOf(p);
    if (site >= 0) panel.append(element('span', '', label(...places[site][0]) + yieldText(w, site)));
    if (![w.hand, w.ride, w.gear].includes(p.id)) {
      panel.append(button(p.id === 1 ? label('驻留', 'Station') : label('搬运', 'Move'), () => this.setMap(true, p.id), Move));
    }
    for (const word of p.words) panel.append(button(entryName(getAdjective(word)) + ' ×', () => {
      const single = split(w, p);
      this.selected = single.id;
      single.words = single.words.filter(id => id !== word);
      if (word === 'flying') single.y = 0;
      this.refresh(); void this.session.save();
    }));
    if (p.id !== 1) {
      const upgrade = button(label('升级 ', 'Level ') + display(cost(p.level)), () => {
        if (w.balance < cost(p.level)) return this.feedback.toast(label('余额不足', 'Insufficient balance'));
        w.balance -= cost(p.level);
        const single = split(w, p);
        sfx.play('upgrade');
        this.selected = single.id; single.level++; this.refresh(); void this.session.save();
      });
      upgrade.disabled = w.balance < cost(p.level);
      const before = forecast(w, this.contact).income;
      const after = forecast(w, this.contact, draft => {
        const target = draft.pieces.find(item => item.id === p.id)!;
        split(draft, target).level++;
      }).income;
      const impact = element('small', after < before ? 'loss' : '', incomeChange(after - before));
      upgrade.className = 'g-level';
      upgrade.append(impact);
      upgrade.title += ' · ' + impact.textContent;
      upgrade.setAttribute('aria-description', impact.textContent!);
      panel.append(upgrade);
      if (has(w, p, 'flying')) panel.append(button(label('升降', 'Fly'), () => { p.y = p.y ? 0 : 2; this.activate(p); }, ArrowDown));
      if (this.following) {
        const entry = getEntry(p.type);
        const actions: [keyof Pick<World, 'hand' | 'ride' | 'gear'>, string][] = [['hand', label('拾取', 'Pick up')]];
        if (entry?.wearable) actions.push(['gear', label('穿戴', 'Wear')]);
        if (p.kind === 'feed' || entry?.category === 'vehicle') actions.push(['ride', entry?.category === 'vehicle' ? label('驾驶', 'Drive') : label('骑乘', 'Ride')]);
        for (const [slot, text] of actions) {
          if (w[slot] === p.id) panel.append(button(label('放下', 'Release'), () => {
            w[slot] = undefined; p.y = 0; move(p, p.x + 0.5, p.z); this.activate(p);
          }));
          else if (!w[slot] && ![w.hand, w.ride, w.gear].includes(p.id)) panel.append(button(text, () => {
            if (!this.contact(w.pieces[0], p)) return this.feedback.toast(label('请先靠近目标', 'Move closer first'));
            const single = split(w, p);
            w[slot] = single.id; this.selected = single.id; this.step(0); this.refresh(); void this.session.save();
          }));
        }
      }
      panel.append(button(label('回收', 'Remove'), () => { remove(w, p); this.refresh(); void this.session.save(); }));
    }
  }

  private open(title: string) {
    if (this.active && this.panel.hidden) sfx.play('page');
    this.gestures.clear();
    this.updatePanel = undefined;
    this.feedback.clear();
    this.panel.scrollTop = 0;
    this.panel.hidden = false;
    this.panel.replaceChildren(element('h2', '', title));
    if (this.active) this.panel.prepend(button(label('关闭', 'Close'), () => { this.panel.hidden = true; }, X, true));
  }

  private codex() {
    this.open(label('创造图鉴', 'Codex'));
    buildCodex(this.panel, this.world, type => this.book.figures.illustration(this.world, type), type => {
      this.panel.hidden = true;
      this.create(type, []);
    });
  }

  private upgrades() {
    this.open(label('经营升级', 'Upgrades'));
    this.updatePanel = buildUpgrades(this.panel, this.world, this.contact, () => {
      sfx.play('upgrade');
      this.refresh();
      void this.session.save();
    });
    this.updatePanel();
  }

  private choose() {
    const w = this.world;
    if (!w.pending) return this.feedback.toast(label('再赚 ', 'Earn ') + display(w.threshold - w.total) + label(' 可选一次强化', ' more for a perk'));
    draw(w); void this.session.save();
    const first = w.choices.some(card => strategies.includes(card.key));
    this.open(first ? label('选择本局经营方向', 'Choose your strategy') : label('选择本局强化', 'Choose a perk'));
    this.updatePanel = buildPerks(this.panel, w, this.contact, first, message => {
      sfx.play('upgrade');
      this.refresh();
      this.feedback.toast(message);
      void this.session.save();
    }, () => this.choose(), message => this.feedback.toast(message));
    this.updatePanel();
  }

  private prestige() {
    const w = this.world;
    this.open(label('转生 · 永久成长', 'Rebirth · Permanent growth'));
    this.panel.append(element('p', '', label('永久点数 ', 'Points ') + w.points));
    growth.forEach((entry, i) => {
      const price = permanentCost(i, w.permanent[i]);
      const next = { ...w, permanent: [...w.permanent] };
      next.permanent[i]++;
      const effect = i === 2 ? ' ' + range(w).toFixed(2) + ' → ' + range(next).toFixed(2) : '';
      this.panel.append(button(label(...entry) + effect + ' · ' + price + label(' 点', ' pts'), () => {
        if (w.points < price) return this.feedback.toast(label('点数不足', 'Not enough points'));
        w.points -= price; w.permanent[i]++; this.prestige(); this.refresh(); void this.session.save();
      }));
    });
    this.panel.append(element('small', '', label('从累计 100 开始获得 1 点，之后每满 10 倍多 1 点。首次突破另有奖励。', 'Earn 1 point at 100, then 1 more for each tenfold increase, plus first-time stage rewards.')));
    this.panel.append(element('p', '', label('累计收益奖励 ', 'Income ') + (reward(w) - w.firsts) + label(' · 首次突破 ', ' · Records ') + w.firsts));
    this.panel.append(button(label('转生并领取 ', 'Rebirth +') + reward(w), () => {
      this.open(label('结束本局并重建世界？', 'End run and rebuild?'));
      this.panel.append(element('p', '', label('清空本局物体、强化和余额。保留居民、来信、仓库、图鉴和永久成长。', 'Reset objects, perks and balance. Keep neighbors, requests, stock, discoveries and permanent progress.')));
      this.panel.append(button(label('确认转生', 'Confirm rebirth'), async () => {
        this.root.inert = true; this.active = false;
        this.ai.reset();
        const restarted = await this.session.restart();
        this.root.inert = false;
        this.active = !this.session.blocked;
        if (!restarted || !this.active) return;
        sfx.play('rebirth');
        this.following = false; this.traveler = new Traveler(); this.selected = undefined; this.lastIncome = undefined;
        this.highlighted = -1;
        this.focusEnabled = undefined;
        this.anchor = undefined;
        this.book.focusAt({ x: 0, z: 0 }); this.controls(); this.refresh(); this.panel.hidden = true;
        this.talent();
      }));
    }));
  }

  private talent() {
    const w = this.world;
    if (w.talent || !w.catalog.length || w.total || w.pieces.some(p => p.cost)) return;
    this.open(label('初始天赋', 'Starting talent'));
    for (const path of paths.filter(k => w.catalog.some(d => d.path === k))) {
      this.panel.append(button(label(...talents[path]), () => { w.talent = path; this.panel.hidden = true; void this.session.save(); }));
    }
  }

  private refresh() {
    const w = this.world;
    this.aiButton.classList.toggle('on', w.ai);
    const target = stages[w.stage];
    const balance = element('strong');
    balance.append(createElement(Coins), display(w.balance));
    balance.title = label('余额', 'Funds');
    const space = element('span');
    space.append(createElement(Boxes), (capacity(w) - free(w)) + '/' + capacity(w));
    space.title = label('创造容量', 'Creation capacity');
    const stage = element('span', 'g-stage', target ? label('阶段 ', 'Stage ') + (w.stage + 1) + '   ' + display(w.total) + '/' + display(target) : label('无限 ', 'Endless ') + display(w.total));
    if (target) stage.style.setProperty('--progress', Number(w.total * 100n / target) + '%');
    this.status.replaceChildren(balance, space, stage);
    this.guide();
    this.choices.replaceChildren(button(w.pending ? label('强化 ', 'Perks ') + w.pending : label('强化进度', 'Perks'), () => this.choose(), Sparkles));
    this.choices.classList.toggle('ready', w.pending > 0);
    this.inspect();
  }

  update(delta: number) {
    if (!this.active || document.hidden) return;
    const t = Date.now();
    const w = this.world;
    this.step(delta);
    const tick = w.tick;
    let income = 0n;
    advance(w, t, this.contact, b => { income = b.income; this.feedback.burst(b, this.world, this.book, this.panel.hidden); });
    if (w.tick !== tick) {
      this.lastIncome = w.total ? income : undefined;
      this.refresh();
      if (this.pendingPlacement) this.preview(this.pendingPlacement);
      if (!this.panel.hidden) this.updatePanel?.();
    }
    const selected = this.ghost ?? this.target;
    const site = !this.ghost && this.highlighted >= 0 ? this.highlighted : districts.findIndex(d => d.kind === selected?.kind);
    this.book.render(w, selected, this.following, site);
    if (t - this.lastPaint > 90) {
      this.lastPaint = t;
      this.clock.value = w.remainder;
      this.anchorPin.hidden = !this.anchor;
      if (this.anchor) {
        const point = this.book.project(this.anchor);
        this.anchorPin.style.left = point.x + 'px';
        this.anchorPin.style.top = point.y + 'px';
      }
      if (this.book.overview) this.positionPins();
    }
    this.session.autosave(t);
  }

  private positionPins() {
    const w = this.world;
    const pins = [...this.sitePins, this.pier];
    for (const [i, pin] of pins.entries()) {
      pin.hidden = !this.book.overview;
      if (pin.hidden) continue;
      const point = this.book.project(districts[i] ?? harbor);
      if (innerWidth < 680 && i === 1) point.y += 14;
      const margin = pin.offsetWidth / 2 + 6;
      const x = Math.max(margin, Math.min(innerWidth - margin, point.x));
      pin.style.left = x + 'px';
      pin.style.top = point.y + 'px';
      pin.classList.toggle('built', w.districts[i] >= milestones[0]);
    }
  }

  dispose() {
    this.active = false;
    this.controller.abort();
    this.ai.reset();
    this.feedback.clear();
    this.book?.dispose();
    void this.session.dispose();
  }
}
