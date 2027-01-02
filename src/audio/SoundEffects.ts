import { mixer } from './Mixer';

type Sample = 'paper' | 'wood' | 'magic' | 'harvest';
type SfxName = 'ui' | 'page' | 'spawn' | 'shoot' | 'jump' | 'land' | 'interact' | 'error'
  | 'questComplete' | 'starite' | 'produce' | 'discovery' | 'burst' | 'upgrade' | 'rebirth';

// 同一材质在不同动作里使用不同的速度、起音和衰减。频繁触发的反馈更短、更轻。
export class SoundEffects {
  private readonly samples = new Map<Sample, AudioBuffer>();
  private readonly last = new Map<SfxName, number>();
  private variation = 0;

  prepare() {
    const mix = mixer();
    if (!mix) return;
    for (const key of ['wood', 'paper', 'magic', 'harvest'] as const) {
      void mix.load(key + '.wav').then(buffer => this.samples.set(key, buffer)).catch(() => {
        // 剪辑加载失败时仍可使用同一事件的合成音层。
      });
    }
  }

  setSfxVolume(volume: number) {
    mixer()?.volume('effects', volume);
  }

  play(name: SfxName) {
    if (typeof document === 'undefined' || document.hidden) return;
    const mix = mixer();
    if (!mix) return;
    const { context, effects, bank } = mix;
    const at = context.currentTime;
    const cooldown = name === 'produce' ? 1.5 : name === 'burst' ? 0.6 : name === 'ui' ? 0.04 : 0.09;
    if (at - (this.last.get(name) ?? -Infinity) < cooldown) return;
    this.last.set(name, at);
    const rate = [1, 1.045, 0.965, 1.018][this.variation++ % 4];
    const sample = (key: Sample, level: number, speed = 1, offset = 0, duration?: number) => {
      const buffer = this.samples.get(key);
      if (!buffer) return;
      const source = context.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = speed * rate;
      const gain = context.createGain();
      gain.gain.value = level;
      source.connect(gain).connect(effects);
      if (duration) {
        gain.gain.setTargetAtTime(0, at + duration * 0.65, duration * 0.07);
      }
      source.start(at, offset);
      if (duration) source.stop(at + duration);
    };
    const shimmer = (notes: number[], spacing: number, volume: number) => {
      notes.forEach((note, i) => bank.playGlock(note, at + spacing * i, volume, effects));
    };
    switch (name) {
      case 'ui':
        sample('wood', 0.28, 1.7);
        bank.playMarimba(76, at, 0.17, effects);
        break;
      case 'page':
        sample('paper', 0.67, 1.12);
        bank.playPizz(61, at, 0.27, effects);
        break;
      case 'spawn':
        sample('paper', 0.4, 1.5);
        sample('magic', 0.55, 1.25, 0.07, 0.75);
        bank.playMarimba(68, at, 0.62, effects);
        shimmer([75, 82], 0.084, 0.38);
        break;
      case 'shoot':
        sample('wood', 0.67, 0.8);
        sample('paper', 0.5, 2, 0.21, 0.12);
        this.glide(context, effects, 650, 95, 0.14);
        break;
      case 'jump':
        sample('wood', 0.3, 1.3);
        this.glide(context, effects, 235, 560, 0.17);
        break;
      case 'land':
        sample('paper', 0.45, 1.32, 0.21, 0.16);
        bank.playBass(45, at, 0.42, effects);
        break;
      case 'interact':
        sample('wood', 0.42);
        bank.playPizz(70, at + 0.028, 0.54, effects);
        break;
      case 'error':
        bank.playMarimba(55, at, 0.65, effects);
        bank.playPizz(49, at + 0.11, 0.53, effects);
        break;
      case 'questComplete':
        sample('magic', 0.55);
        bank.playBass(39, at, 0.65, effects);
        shimmer([67, 70, 77, 82], 0.096, 0.51);
        break;
      case 'starite':
        sample('magic', 0.38, 1.5, 0.23, 0.47);
        shimmer([82, 89], 0.063, 0.5);
        break;
      case 'produce':
        sample('harvest', 0.19, 1.14, 0.34, 0.21);
        bank.playMarimba(69, at, 0.21, effects);
        break;
      case 'discovery':
        sample('magic', 0.57, 1.12);
        shimmer([74, 81, 85], 0.085, 0.44);
        break;
      case 'burst':
        sample('harvest', 0.79, 1.04);
        sample('magic', 0.52, 0.84);
        bank.playBass(36, at, 0.84, effects);
        shimmer([60, 67, 76, 79, 86], 0.071, 0.45);
        break;
      case 'upgrade':
        sample('wood', 0.45, 1.35);
        bank.playMarimba(64, at, 0.55, effects);
        shimmer([71, 80], 0.105, 0.44);
        break;
      case 'rebirth':
        sample('paper', 0.67, 0.78);
        sample('magic', 0.72, 0.7);
        shimmer([57, 64, 71, 76, 80, 88], 0.14, 0.45);
        break;
    }
  }

  private glide(context: AudioContext, output: AudioNode, from: number, to: number, duration: number) {
    const at = context.currentTime;
    const tone = context.createOscillator();
    const gain = context.createGain();
    tone.frequency.setValueAtTime(from, at);
    tone.frequency.exponentialRampToValueAtTime(to, at + duration);
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.105, at + 0.009);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
    tone.connect(gain).connect(output);
    tone.start(at);
    tone.stop(at + duration);
  }
}

export const sfx = new SoundEffects();
