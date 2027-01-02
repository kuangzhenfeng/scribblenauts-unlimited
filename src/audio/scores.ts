import { hashString, mulberry32 } from '@/util/rng';
import type { InstrumentName, PercussionType } from './instruments';

export type MusicMood = 'title' | 'quiz' | 'garden' | 'meadow' | 'cave' | 'snow' | 'jungle'
  | 'desert' | 'volcano' | 'storybook' | 'clockwork' | 'aurora' | `level:${string}`;

export function levelMood(id: string): MusicMood {
  return `level:${id}`;
}

export const PHRASE_LEN = 64;
export const ARRANGEMENT_LEN = 10;
export const TOTAL_STEPS = PHRASE_LEN * ARRANGEMENT_LEN;
export const VOICE_VOLUMES = { melody: 0.54, harmony: 0.29, bass: 0.45, arpeggio: 0.19, percussion: 0.18 };
export type FlattenedScore = Record<keyof typeof VOICE_VOLUMES, number[]>;

const major = [0, 2, 4, 5, 7, 9, 11];
const dorian = [0, 2, 3, 5, 7, 9, 10];
const minor = [0, 2, 3, 5, 7, 8, 10];
const lydian = [0, 2, 4, 6, 7, 9, 11];

interface Style {
  tempo: number;
  scale: number[];
  lead: InstrumentName;
  backing: InstrumentName;
  percussion: PercussionType;
}

// 同一地貌保留相近的音色，关卡种子决定调高、短句和配器变化。
function style(id: string): Style {
  if (/snow|frost|aurora|sky/.test(id)) return { tempo: 74, scale: lydian, lead: 'glock', backing: 'pizz', percussion: 'triangle' };
  if (/cave|cavern|crystal|palindromeda/.test(id)) return { tempo: 72, scale: dorian, lead: 'marimba', backing: 'glock', percussion: 'snap' };
  if (/desert|sand|dune/.test(id)) return { tempo: 91, scale: minor, lead: 'woodwind', backing: 'marimba', percussion: 'tambourine' };
  if (/volcano|lava|foundry|ember/.test(id)) return { tempo: 108, scale: minor, lead: 'pizz', backing: 'marimba', percussion: 'cowbell' };
  if (/clockwork|station|workshop/.test(id)) return { tempo: 110, scale: major, lead: 'marimba', backing: 'pizz', percussion: 'woodblock' };
  return { tempo: 88, scale: major, lead: 'woodwind', backing: 'pizz', percussion: 'woodblock' };
}

function compose(id: string) {
  const random = mulberry32(hashString(id));
  const pick = <T>(items: T[]) => items[Math.floor(random() * items.length)];
  const { tempo, scale, lead, backing, percussion } = style(id);
  const root = pick([36, 38, 40, 41, 43, 45]);
  const note = (degree: number) => root + scale[(degree + 7) % 7] + 12 * Math.floor(degree / 7);
  const voice = () => new Array<number>(TOTAL_STEPS).fill(0);
  const score: FlattenedScore = { melody: voice(), harmony: voice(), bass: voice(), arpeggio: voice(), percussion: voice() };
  const progressions = [[0, 4, 5, 3], [0, 2, 3, 4], [0, 5, 1, 4], [3, 2, 1, 4], [5, 3, 0, 4]];
  const rhythms = [[0, 4, 6, 10], [0, 3, 6, 8, 12], [2, 4, 8, 14], [0, 6, 10], [0, 4, 7, 8, 12]];
  const motifs = [[0, 2, 4, 3, 2], [4, 2, 1, 0, 2], [2, 4, 5, 4, 2], [0, 4, 2, 1, 0], [2, 1, 0, 2, 4]];
  const phrases = Array.from({ length: 3 }, () => ({
    chords: pick(progressions), rhythm: pick(rhythms), motif: pick(motifs), answer: pick(motifs),
  }));
  // 四小节一句，交替问答。间奏抽去主奏，尾句留出弱起进入下一轮。
  const form = [0, 0, 1, 0, 2, 1, 2, 0, 1, 0];
  form.forEach((section, index) => {
    const phrase = phrases[section];
    phrase.chords.forEach((chord, bar) => {
      const start = index * PHRASE_LEN + bar * 16;
      const last = index === form.length - 1 && bar === 3;
      const degree = last ? 4 : chord;
      const motif = bar % 2 ? phrase.answer : phrase.motif;
      if (index !== 4) phrase.rhythm.forEach((step, i) => {
        if (bar === 3 && step >= 8) return;
        const pitch = note(degree + motif[i]) + 24;
        score.melody[start + step] = pitch > 81 ? pitch - 12 : pitch;
      });
      score.bass[start] = note(degree);
      if (!last && index > 0) score.bass[start + 8] = note(degree + 4);
      score.harmony[start + 4] = note(degree + 2) + 12;
      score.harmony[start + 12] = note(degree + 4) + 12;
      if (index !== 0 && !last) {
        score.arpeggio[start + 2] = note(degree) + 24;
        score.arpeggio[start + 10] = note(degree + 4) + 12;
        if (index === 4 || bar === 3) score.arpeggio[start + 14] = note(degree + 2) + 24;
      }
      if (index !== 4 && !last) {
        score.percussion[start] = 2;
        if (index > 0) score.percussion[start + 8] = 1;
        if (section === 2) score.percussion[start + 14] = 1;
      }
    });
  });
  return { tempo: tempo + pick([-4, -2, 0, 2, 4]), melodyInstrument: lead, harmonyInstrument: backing,
    percussionType: percussion, score };
}

const scores = new Map<MusicMood, ReturnType<typeof compose>>();
export function getMoodData(mood: MusicMood) {
  let data = scores.get(mood);
  if (!data) {
    data = compose(mood);
    scores.set(mood, data);
  }
  return data;
}

export function flatten(mood: MusicMood): FlattenedScore {
  return getMoodData(mood).score;
}
