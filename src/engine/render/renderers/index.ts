import type Phaser from 'phaser';
import { SPRITE_ATLASES } from '../SpriteSheet';
import { registerSpriteRenderers } from '../spriteRenderers';

let registered = false;

export function registerAllRenderers(): void {
  if (registered) return;
  registerSpriteRenderers();
  registered = true;
}

/** 立体舞台只补齐缺少模型的精灵，探索还需要独立的星星拾取动画。 */
export async function loadSceneArt(scene: Phaser.Scene, models?: ReadonlyMap<string, unknown>): Promise<void> {
  registerAllRenderers();
  const { load, textures } = scene;
  const world = scene.scene.key === 'WorldScene';
  if (!world && !models && !textures.exists('quiz-upper-bg')) {
    load.image('quiz-upper-bg', 'assets/quiz/quiz-upper-bg.png');
  }
  for (const { atlasKey, textureUrl, atlasUrl } of SPRITE_ATLASES) {
    if (textures.exists(atlasKey)) continue;
    if (models?.has(atlasKey === 'maxwell' ? 'hero' : atlasKey) && !(world && atlasKey === 'starite')) continue;
    load.atlas(atlasKey, textureUrl, atlasUrl);
  }
  if (!load.list.size) return;
  // Phaser 4 的组合图集需要将贴图和帧表一起入队。
  load.maxParallelDownloads = Math.max(load.maxParallelDownloads, load.list.size);
  await new Promise<void>(resolve => {
    const finish = () => {
      load.off('complete', finish);
      scene.events.off('shutdown', finish);
      resolve();
    };
    scene.events.once('shutdown', finish);
    load.once('complete', finish);
    load.start();
  });
}
