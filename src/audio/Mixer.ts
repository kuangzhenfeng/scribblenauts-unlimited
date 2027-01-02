import { loadSettings } from '@/core/data/settings/SettingsStore';
import { log } from '@/util/log';
import { InstrumentBank } from './instruments';

// 背景音乐与短音效各自调音，合流后统一限制峰值。设置页负责持久化。
class Mixer {
  readonly context = new AudioContext();
  readonly music = this.context.createGain();
  readonly effects = this.context.createGain();
  readonly bank = new InstrumentBank(this.context);
  private readonly master = this.context.createGain();
  private readonly clips = new Map<string, Promise<AudioBuffer>>();

  constructor() {
    const settings = loadSettings();
    this.music.gain.value = settings.musicVolume;
    this.effects.gain.value = settings.sfxVolume;
    this.master.gain.value = settings.muted ? 0 : 1;
    const limiter = this.context.createDynamicsCompressor();
    limiter.threshold.value = -5;
    limiter.knee.value = 5;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.003;
    limiter.release.value = 0.16;
    this.music.connect(this.master);
    this.effects.connect(this.master);
    this.master.connect(limiter).connect(this.context.destination);
    void this.bank.prerender().catch(error => log.warn('Instrument rendering failed', { error }));
  }

  volume(channel: 'music' | 'effects' | 'master', value: number) {
    this[channel].gain.setTargetAtTime(Math.max(0, Math.min(1, value)), this.context.currentTime, 0.015);
  }

  load(file: string) {
    let clip = this.clips.get(file);
    if (!clip) {
      clip = fetch(import.meta.env.BASE_URL + 'assets/audio/' + file)
        .then(response => {
          if (!response.ok) throw new Error('Audio HTTP ' + response.status);
          return response.arrayBuffer();
        })
        .then(bytes => this.context.decodeAudioData(bytes))
        .catch(error => {
          this.clips.delete(file);
          log.warn('Audio clip unavailable', { file, error });
          throw error;
        });
      this.clips.set(file, clip);
    }
    return clip;
  }
}

let shared: Mixer | undefined;

export function mixer() {
  if (typeof window === 'undefined' || !window.AudioContext) return;
  return shared ??= new Mixer();
}

export function closeMixer() {
  void shared?.context.close();
  shared = undefined;
}
