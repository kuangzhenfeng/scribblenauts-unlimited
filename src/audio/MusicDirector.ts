import { mixer } from './Mixer';
import { getMoodData, TOTAL_STEPS, VOICE_VOLUMES, type MusicMood } from './scores';
import type { InstrumentName } from './instruments';

export type { MusicMood } from './scores';
export { levelMood } from './scores';

type Mix = NonNullable<ReturnType<typeof mixer>>;

export class MusicDirector {
  private mood: MusicMood = 'title';
  private paused = false;
  private channel?: GainNode;
  private loop?: AudioBufferSourceNode;
  private timer?: number;
  private step = 0;
  private offset = 0;
  private startedAt = 0;

  start(mood: MusicMood = this.mood) {
    this.paused = false;
    this.setMood(mood);
  }

  setMood(mood: MusicMood) {
    if (mood !== this.mood) {
      this.fadeOut();
      this.mood = mood;
      this.step = 0;
      this.offset = 0;
    }
    if (this.channel || this.paused) return;
    const mix = mixer();
    if (!mix) return;
    const channel = mix.context.createGain();
    this.channel = channel;
    channel.gain.value = 0;
    channel.connect(mix.music);
    void this.play(mix, channel, mood);
  }

  private async play(mix: Mix, channel: GainNode, mood: MusicMood) {
    const { context } = mix;
    if (mood === 'title' || mood === 'garden' || mood === 'quiz') {
      const buffer = await mix.load(mood + '.mp3').catch(() => undefined);
      // 快速切换时，已经退出的场景不能在下载完成后抢回播放权。
      if (this.channel !== channel) return;
      if (buffer) {
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.connect(channel);
        this.loop = source;
        this.startedAt = context.currentTime;
        source.start(this.startedAt, this.offset % buffer.duration);
        channel.gain.setTargetAtTime(1, context.currentTime, 0.15);
        return;
      }
    }
    this.schedule(mix, channel, mood);
    channel.gain.setTargetAtTime(1, context.currentTime, 0.12);
  }

  private fadeOut() {
    const channel = this.channel;
    if (!channel) return;
    const now = channel.context.currentTime;
    if (this.loop) {
      this.offset += now - this.startedAt;
      this.loop.stop(now + 0.45);
      this.loop = undefined;
    }
    window.clearTimeout(this.timer);
    channel.gain.setTargetAtTime(0, now, 0.065);
    window.setTimeout(() => channel.disconnect(), 500);
    this.channel = undefined;
  }

  pause() {
    this.paused = true;
    this.fadeOut();
  }

  resume() {
    this.start();
  }

  setMusicVolume(volume: number) {
    mixer()?.volume('music', volume);
  }

  setMuted(muted: boolean) {
    mixer()?.volume('master', muted ? 0 : 1);
  }

  private schedule({ context, bank }: Mix, channel: GainNode, mood: MusicMood) {
    const data = getMoodData(mood);
    const { score, melodyInstrument, harmonyInstrument, percussionType } = data;
    const interval = 60 / data.tempo / 4;
    const play = (instrument: InstrumentName, pitch: number, at: number, volume: number) => {
      if (!pitch) return;
      switch (instrument) {
        case 'glock': bank.playGlock(pitch, at, volume, channel); break;
        case 'marimba': bank.playMarimba(pitch, at, volume, channel); break;
        case 'pizz': bank.playPizz(pitch, at, volume, channel); break;
        case 'woodwind': bank.playWoodwind(pitch, at, interval * 2.4, volume, channel); break;
        case 'cbass': bank.playBass(pitch, at, volume, channel); break;
      }
    };
    let next = context.currentTime + 0.035;
    const tick = () => {
      // 渲染阻塞时跳过已经错过的拍子，避免积压音符同时发声。
      const now = context.currentTime;
      if (next < now) {
        const missed = Math.ceil((now - next) / interval);
        next += missed * interval;
        this.step = (this.step + missed) % TOTAL_STEPS;
      }
      while (next < now + 0.32) {
        const i = this.step;
        const accent = i % 16 === 0 ? 1 : i % 4 === 0 ? 0.9 : 0.76;
        const at = next + (i % 4 === 2 ? interval * 0.09 : 0);
        play(melodyInstrument, score.melody[i], at, VOICE_VOLUMES.melody * accent);
        play(harmonyInstrument, score.harmony[i], at + 0.012, VOICE_VOLUMES.harmony);
        play('cbass', score.bass[i], at, VOICE_VOLUMES.bass);
        play('glock', score.arpeggio[i], at + 0.018, VOICE_VOLUMES.arpeggio);
        if (score.percussion[i]) bank.playPerc(percussionType, at, VOICE_VOLUMES.percussion * score.percussion[i] / 2, channel);
        this.step = (i + 1) % TOTAL_STEPS;
        next += interval;
      }
      this.timer = window.setTimeout(tick, 90);
    };
    tick();
  }
}

export const music = new MusicDirector();
