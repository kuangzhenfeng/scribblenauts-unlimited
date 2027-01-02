import Phaser from 'phaser';
import type { Garden } from '@/engine/garden/Garden';
import { music } from '@/audio/MusicDirector';
import { getLang } from '@/core/i18n/I18n';

export class GardenScene extends Phaser.Scene {
  private garden?: Garden;
  constructor() { super({ key: 'GardenScene' }); }

  async create() {
    music.start('garden');
    const root = document.createElement('div');
    root.id = 'garden';
    root.style.cssText = 'position:fixed;inset:0;z-index:200;background:#254c50;color:#fff;padding:16px';
    root.textContent = getLang() === 'zh' ? '正在展开书页…' : 'Opening the book…';
    document.body.append(root);
    const leave = () => this.scene.start('TitleScene');
    this.events.once('shutdown', () => {
      this.garden?.dispose();
      this.garden = undefined;
      root.remove();
    });
    try {
      const { Garden } = await import('@/engine/garden/Garden');
      if (!root.isConnected) return;
      this.garden = new Garden(root, leave);
      await this.garden.start();
    } catch (error) {
      this.garden?.dispose();
      this.garden = undefined;
      root.replaceChildren();
      const back = document.createElement('button');
      back.textContent = getLang() === 'zh' ? '打开失败，返回标题页' : 'Could not open · Back';
      back.title = String(error);
      back.onclick = leave;
      root.append(back);
    }
  }

  update(_time: number, delta: number) { this.garden?.update(delta); }
}
