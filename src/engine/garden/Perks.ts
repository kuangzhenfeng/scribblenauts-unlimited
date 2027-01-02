import { Activity, Apple, CloudLightning, Copy, Expand, Flame, Rabbit, Repeat, RotateCcw, Sparkles, Sprout, Utensils, WandSparkles, Wheat, Zap, createElement, type IconNode } from 'lucide';
import { forecast, type Contact } from '@/core/garden/production';
import { cards, free, names, pick, redraw, type World } from '@/core/garden/world';
import { button, display, element, label } from './ui';

const cardIcons: Record<keyof typeof cards, IconNode> = {
  steady: Wheat, overdrive: Zap, spread: Expand, harvest: Apple, spark: WandSparkles, feast: Utensils,
  bloom: Sprout, echo: Repeat, storm: CloudLightning, fertile: Rabbit, inherit: Copy, pulse: Activity, wildfire: Flame,
};

export function buildPerks(panel: HTMLElement, w: World, contact: Contact, first: boolean,
  picked: (message: string) => void, reroll: () => void, toast: (message: string) => void,
) {
  panel.append(element('p', '', first ? label('三选一，持续至转生。', 'Choose one for this run.') :
    label('待选 ', 'Available ') + w.pending + label(' · 下次强化需要累计 ', ' · Next at ') + display(w.threshold)));
  const estimates = w.choices.map((card, i) => {
    const text = card.bonus ? card.label + ' · ' + label(...names[card.bonus]) + ' +2' : label(...cards[card.key]);
    const option = button(text, () => {
      pick(w, i);
      panel.hidden = true;
      picked(label('已生效 · ', 'Active · ') + text);
    });
    const [title, ...description] = text.split(' · ');
    option.className = 'g-card';
    option.dataset.perk = card.key;
    const icon = createElement(card.bonus ? Sparkles : cardIcons[card.key]);
    const estimate = element('small');
    option.replaceChildren(icon, element('strong', '', title), element('span', '', description.join(' · ')), estimate);
    panel.append(option);
    return estimate;
  });
  if (!first && w.redraws && !w.redrawUsed) {
    panel.append(button(label('换一组 · 本次限换一次', 'Redraw once') + ' (' + w.redraws + ')', () => {
      redraw(w);
      if (!w.redrawUsed) return toast(label('已展示全部可选强化', 'All available perks shown'));
      reroll();
    }, RotateCcw));
  }
  return () => {
    const base = forecast(w, contact);
    const before = base.income;
    estimates.forEach((estimate, i) => {
      const result = forecast(w, contact, draft => pick(draft, i));
      const after = result.income;
      const card = w.choices[i];
      const delayed: Partial<Record<keyof typeof cards, string>> = {
        overdrive: label('每轮蓄力 ', 'Charge per cycle ') + (base.activeSites.includes(4) ? 2 : 1) + label(' 格', ''),
        spread: label('剩余容量 ', 'Free slots ') + free(w) + ' → ' + (free(w) + 4),
        fertile: label('每 3 分钟繁殖一次', 'Breed every 3 minutes'),
        echo: label('距下次回响 ', 'Echo in ') + (8 - w.tick % 8) + label(' 轮', ' cycles'),
        feast: label('需要两种以上动物吃到食物', 'Feed two or more species'),
        pulse: label('需要一条四体系连锁', 'Connect at least four systems'),
        spark: label('让进食的动物触碰发电机', 'Touch a feeding animal to a generator'),
        storm: label('发电机充满 8 格时生效', 'Activates at 8 generator charges'),
        inherit: label('下一批新生个体生效', 'Applies to the next generation'),
        harvest: label('增加进食者消化多余果实', 'Feed more animals to use extra fruit'),
        bloom: label('让动物吃到树上结的果实', 'Feed animals directly from a tree'),
        wildfire: label('让火接触有食客的果树', 'Heat a tree that feeds an animal'),
      };
      const hint = !card.bonus && delayed[card.key];
      if (after === before && hint) estimate.textContent = hint;
      else estimate.textContent = label('下轮自动产出 ', 'Next cycle ') + display(before) + ' → ' + display(after);
      estimate.classList.toggle('loss', after < before);
    });
  };
}
