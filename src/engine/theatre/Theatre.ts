import * as T from 'three';
import { createPortraitRenderer, lighting, loadModels, type Model } from '../render/Models';
import type Phaser from 'phaser';
import type { LevelData } from '@/core/types/level';
import { getCustomDef } from '@/core/data/dictionary/Dictionary';
import { log } from '@/util/log';

export class Theatre {
  readonly scene = new T.Scene();
  readonly camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 12000);
  readonly renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  readonly reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  readonly sun = lighting(this.scene);
  readonly props = new T.Group();
  private width = 0;
  private height = 0;
  private readonly drawPortrait = createPortraitRenderer(this.renderer, () => {
    if (this.width) this.renderer.render(this.scene, this.camera);
  });

  static async open(host: Phaser.Scene, figures: boolean) {
    if (!window.WebGL2RenderingContext) return;
    let closed = false;
    let theatre: Theatre | undefined;
    host.events.once('shutdown', () => {
      closed = true;
      theatre?.dispose();
    });
    try {
      const [props, actors] = await Promise.all([
        loadModels('theatre/theatre.glb'),
        figures ? loadModels('garden/figures.glb') : undefined,
      ]);
      if (closed) return;
      theatre = new Theatre(host, actors ? new Map([...props, ...actors]) : props);
      return theatre;
    } catch (error) {
      log.warn('Theatre unavailable', { error: String(error) });
    }
  }

  private constructor(readonly host: Phaser.Scene, readonly models: ReadonlyMap<string, Model>) {
    const canvas = this.renderer.domElement;
    canvas.dataset.theatre = host.scene.key;
    canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none';
    const game = host.game.canvas;
    game.before(canvas);
    const previous = game.style.position;
    game.style.position = 'relative';
    host.events.once('shutdown', () => { game.style.position = previous; });
    host.cameras.main.setBackgroundColor('rgba(0,0,0,0)');
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    this.scene.add(this.props);
    this.camera.position.z = 6000;
  }

  add(key: string, x: number, y: number, z: number, scale: number, parent: T.Object3D = this.props) {
    const mesh = this.models.get(key)!.clone();
    mesh.position.set(x,y,z);
    mesh.scale.setScalar(scale);
    parent.add(mesh);
    return mesh;
  }

  landmark({ id, theme }: LevelData) {
    if (id === 'stage-storybook') return 'Keep';
    return this.models.has(id) ? id : theme + '-landmark';
  }

  frame(width: number, height: number) {
    const screen = this.host.scale;
    if (screen.width !== this.width || screen.height !== this.height) {
      this.width = screen.width;
      this.height = screen.height;
      this.renderer.setSize(this.width, this.height, false);
    }
    this.camera.left = -width / 2;
    this.camera.right = width / 2;
    this.camera.top = height / 2;
    this.camera.bottom = -height / 2;
    this.camera.updateProjectionMatrix();
    this.renderer.render(this.scene, this.camera);
  }

  // 从正在使用的 WebGL 上下文取景，预览不会占用新的上下文或修改实际场景相机。
  portrait = (key: string, yaw = 0.36, tint?: string): HTMLCanvasElement | undefined => {
    const model = this.models.get(getCustomDef(key)?.baseTypeId ?? key);
    return model && this.drawPortrait(model, yaw, tint);
  };

  private dispose() {
    this.renderer.domElement.remove();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.sun.shadow.dispose();
  }
}
