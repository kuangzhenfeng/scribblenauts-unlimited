import { chatComplete } from './client';
import { cnExactId, enExactId, getCustomDef } from '@/core/data/dictionary/Dictionary';
import { loadSettings } from '@/core/data/settings/SettingsStore';
import { paths, type Definition, type Path, type World } from '@/core/garden/world';

const examples: Record<Path, string> = { grow: 'tree', feed: 'sheep', rain: 'cloud', power: 'lightning', burn: 'fire', copy: 'wand' };

// 复合词优先保留中心名词的外形，例如冰霜巨龙仍是一条龙，能力可以另行演化。
function modelFor(name: string, kind: Path) {
  const chinese = /\p{Script=Han}/u.test(name);
  const parts = chinese ? [...name.trim()] : name.trim().split(/\s+/);
  for (let i = 0; i < parts.length; i++) {
    const suffix = parts.slice(i).join(chinese ? '' : ' ');
    const id = cnExactId(suffix) ?? enExactId(suffix);
    if (id) return getCustomDef(id)?.baseTypeId ?? id;
  }
  return examples[kind];
}

export function approximate(name: string): Definition {
  const rules: [RegExp, Path][] = [[/树|花|plant|tree/i, 'grow'], [/火|爆|fire|blast/i, 'burn'], [/电|雷|lightning|volt/i, 'power'], [/雨|水|water|rain/i, 'rain'], [/龙|猫|鸟|dragon|bird/i, 'feed']];
  const kind = rules.find(([pattern]) => pattern.test(name))?.[1] ?? 'copy';
  return { name, kind, model: modelFor(name, kind), trait: /复制|replicate/i.test(name) ? 'replicating' : undefined };
}

export async function infer(world: World, subject: string, other: string | undefined, signal: AbortSignal) {
  const settings = loadSettings();
  if (!settings.aiBaseUrl || !settings.aiModel) return;
  const context = { subject, other, objects: world.pieces.map(p => p.type).slice(0, 15), buffs: world.buffs };
  const { content } = await chatComplete({ baseUrl: settings.aiBaseUrl, apiKey: settings.aiApiKey, model: settings.aiModel, timeoutMs: 12000 }, {
    signal, thinking: false, maxTokens: 300, messages: [
      { role: 'system', content: 'Return JSON only. Choose a game production path for subject, an optional interaction with other and a synergy upgrade. Fields: kind, trait, interaction, title, bonus. kind, interaction, bonus each use grow/feed/rain/power/burn/copy. Use null interaction if unrelated. trait: flying/electrified/hungry/replicating/burning/fast. title: concise upgrade name in input language.' },
      { role: 'user', content: JSON.stringify(context) },
    ],
  });
  const result = JSON.parse(content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1));
  const kind: Path = paths.includes(result.kind) ? result.kind : approximate(subject).kind;
  const trait = ['flying', 'electrified', 'hungry', 'replicating', 'burning', 'fast'].includes(result.trait) ? String(result.trait) : undefined;
  const definition: Definition = { name: subject, kind, model: modelFor(subject, kind), trait };
  const interaction: Path | undefined = paths.includes(result.interaction) ? result.interaction : undefined;
  const title = typeof result.title === 'string' ? result.title.slice(0, 30) : '';
  const bonus: Path = paths.includes(result.bonus) ? result.bonus : kind;
  return { definition, interaction, title, bonus };
}
