import { createElement, type IconNode } from 'lucide';
import { getLang, entryName } from '@/core/i18n/I18n';
import { getEntry } from '@/core/data/dictionary/Dictionary';
import { specials, type Text } from '@/core/garden/world';

export const label = (zh: string, en: string) => getLang() === 'zh' ? zh : en;
export const display = (value: bigint) => {
  const digits = value.toString();
  return digits.length < 7 ? value.toLocaleString() : digits[0] + '.' + digits.slice(1, 3) + 'e' + (digits.length - 1);
};
export function incomeChange(delta: bigint) {
  if (!delta) return label('下轮持平', 'No change next cycle');
  return label('下轮 ', 'Next ') + (delta > 0n ? '+' + display(delta) : '−' + display(-delta));
}
export function element<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', content = '') {
  const node = document.createElement(tag);
  node.className = cls;
  node.textContent = content;
  return node;
}
export function button(title: string, action: () => void, icon?: IconNode, compact = false) {
  const b = element('button', '', compact ? '' : title);
  b.type = 'button';
  b.title = title;
  b.setAttribute('aria-label', title);
  if (icon) b.prepend(createElement(icon));
  b.onclick = action;
  return b;
}
export function name(type: string) {
  if (Object.hasOwn(specials, type)) return specials[type][getLang() === 'zh' ? 0 : 1];
  const def = getEntry(type);
  return def ? entryName(def) : type;
}
export const growth: Text[] = [['创造容量 +2', 'Capacity +2'], ['形容词槽位 +1', 'Word slots +1'], ['自动范围', 'Reach']];
