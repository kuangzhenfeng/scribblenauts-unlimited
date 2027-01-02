import { sfx } from '@/audio/SoundEffects';
import { festivalStart, type Burst } from '@/core/garden/production';
import type { World } from '@/core/garden/world';
import type { Book } from './Book';
import { cargo, harvestText } from './ProductionPanels';
import { display, element, label, name } from './ui';
import { product } from './Letters';

export class GardenFeedback {
  readonly notice = element('div', 'g-toast');
  readonly earnings = element('div', 'g-earnings');
  private timer?: number;
  private emphasis?: number;

  clear() {
    clearTimeout(this.timer);
    clearTimeout(this.emphasis);
    this.notice.classList.remove('g-big');
    this.notice.textContent = '';
    this.earnings.replaceChildren();
  }

  progress(percent: number) {
    this.clear();
    this.notice.textContent = label('离线生产 ', 'Catching up ') + percent + '%';
  }

  toast(text: string) {
    clearTimeout(this.emphasis);
    this.notice.classList.remove('g-big');
    this.notice.textContent = text;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => { this.notice.textContent = ''; }, 3800);
  }

  burst(b: Burst, world: World, book: Book, visible: boolean) {
    if (!b.earned) return;
    book.flash(b);
    this.earnings.replaceChildren();
    if (visible && !book.overview) this.showEarnings(b, world, book);
    if (visible && (b.delivery || b.discoveries || b.completed.length || b.manual || b.bonus || (b.festival && world.streak === festivalStart))) {
      this.summary(b, world);
    }
    if (!visible) return;
    if (b.manual || b.festival && world.streak === festivalStart) sfx.play('burst');
    else if (b.delivery || b.completed.length) sfx.play('questComplete');
    else if (b.discoveries || b.bonus) sfx.play('discovery');
    else if (b.route.length) sfx.play('produce');
  }

  private showEarnings(b: Burst, world: World, book: Book) {
    const points: { x: number; y: number }[] = [];
    const objects = new Map(world.pieces.map(p => [p.id, p]));
    for (const good of b.goods) {
      if (book.focused && !book.focused.has(good.source.id)) continue;
      const point = book.project(good.source);
      if (point.x < 48 || point.x > innerWidth - 48 || point.y < 96 || point.y > innerHeight - 148) continue;
      if (points.some(prev => Math.abs(point.x - prev.x) < 100 && Math.abs(point.y - prev.y) < 46)) continue;
      points.push(point);
      const tag = element('span', 'g-goods', product(good) + ' +' + good.amount);
      tag.style.left = point.x + 'px';
      tag.style.top = point.y + 'px';
      this.earnings.append(tag);
      if (points.length === 2) break;
    }
    if (book.focused || points.length) return;
    for (const chain of b.chains) {
      for (const id of chain.ids) {
        const p = objects.get(id);
        if (!p) continue;
        const point = book.project(p);
        if (point.x < 48 || point.x > innerWidth - 48 || point.y < 96 || point.y > innerHeight - 148) continue;
        if (points.some(prev => Math.abs(point.x - prev.x) < 108 && Math.abs(point.y - prev.y) < 52)) continue;
        points.push(point);
        const tag = element('span', chain.delivery || b.manual ? 'special' : '', '+' + display(chain.income));
        tag.style.left = point.x + 'px';
        tag.style.top = point.y + 'px';
        this.earnings.append(tag);
        break;
      }
      if (points.length === 2) break;
    }
  }

  private summary(b: Burst, world: World) {
    const link = b.links[0];
    const line = link ? name(link.from.type) + ' → ' + name(link.to.type) : '';
    const reward = b.festival ? harvestText(world) + ' · ' : '';
    const bonus = b.bonus ? label('  含发现奖励 +', '  incl. discovery +') + display(b.bonus) : '';
    const boost = b.multiplier > 1n ? (b.manual ? label('引爆 ×', 'Burst ×') : label('最高 ×', 'Peak ×')) + display(b.multiplier) + ' ' : '';
    const delivery = b.delivery ? label(...cargo[b.delivery][0]) + label('已交付 · ', ' shipped · ') : '';
    this.toast(delivery + reward + (b.delivery ? '' : line) + '  ' + boost + '+' + display(b.earned) + bonus);
    if (b.manual) {
      this.notice.classList.add('g-big');
      this.emphasis = window.setTimeout(() => this.notice.classList.remove('g-big'), 1600);
    }
  }

}
