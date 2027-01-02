import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { getAdjective } from '@/core/data/dictionary/adjectives';
import { getCustomDef } from '@/core/data/dictionary/Dictionary';
import { classify, radius, type Kind, type Piece, type World } from '@/core/garden/world';
import { createPortraitRenderer, type Model } from '../render/Models';
import { hashString } from '@/util/rng';

export const quickTypes = ['tree', 'sheep', 'water', 'cow', 'chicken', 'bee', 'wand', 'lightning', 'generator', 'fire'];
interface Batch {
  mesh: T.InstancedMesh;
  pieces: Piece[];
}

const accents: Record<Kind, string> = {
  grow: 'grow', feed: 'wing', power: 'power', rain: 'rain', burn: 'burn', copy: 'copy',
  food: 'grow', fuel: 'burn', motor: 'power', cold: 'ice', other: 'moon',
};

// 复合词保留中心名词的轮廓，修饰语决定徽饰。能力变化时也能保留名称中的视觉特征。
const motifs: [RegExp, string][] = [
  [/冰|霜|雪|\bice\b|frost|snow/i, 'ice'], [/雷|电|lightning|volt|thunder/i, 'power'],
  [/火|焰|熔|fire|flame|lava/i, 'burn'], [/月|星|夜|moon|star|night/i, 'moon'],
  [/水|雨|海|water|rain|ocean/i, 'rain'], [/花|叶|森林|flower|leaf|forest/i, 'grow'],
  [/翼|飞|风|wing|flying|wind/i, 'wing'], [/复制|幻|魔|magic|copy/i, 'copy'],
];

const pigments: Record<string, number> = {
  ice: 0x80dafa, power: 0xffc32c, burn: 0xf95a33, moon: 0xa49dfa,
  rain: 0x438fde, grow: 0x79ce53, wing: 0xf2a780, copy: 0xcd7af1,
};

function assemble(base: Model, crest: Model, name: string, motif: string) {
  const ornament = crest.geometry.clone();
  const bounds = base.geometry.boundingBox!;
  const span = Math.max(bounds.max.y, bounds.max.x * 2, bounds.max.z * 2);
  // 名称固定装饰的位置与朝向，读档、关闭 AI 和转生后可在本地复原。
  const angle = (hashString(name) / 0xffffffff - 0.5) * 0.9;
  const size = span * (motif === 'wing' ? 0.63 : 0.374);
  ornament.scale(size, size, size);
  ornament.rotateZ(angle);
  ornament.translate(-angle * span * 0.53, bounds.max.y + 0.046, 0);
  // 组合造物只需要外形和顶点色，人物的换装通道不参与徽饰合并。
  const body = base.geometry.hasAttribute('_wardrobe') ? base.geometry.clone() : base.geometry;
  if (body !== base.geometry) body.deleteAttribute('_wardrobe');
  const geometry = mergeGeometries([body, ornament]);
  // 仅在合并后的主体上叠加渐变，保留眼睛、描线和高光的明暗。
  const paint = new T.Color(pigments[motif]);
  const color = new T.Color();
  const target = new T.Color();
  const { position, color: colors } = geometry.attributes;
  for (let i = 0; i < base.geometry.attributes.position.count; i++) {
    color.fromBufferAttribute(colors, i);
    const light = Math.max(color.r, color.g, color.b);
    const blend = (0.35 + 0.42 * position.getY(i) / bounds.max.y) * (1 - light * 0.45);
    color.lerp(target.copy(paint).multiplyScalar(light), blend);
    colors.setXYZ(i, color.r, color.g, color.b);
  }
  return new T.Mesh(geometry, base.material);
}

// Blender 已经把每个造型的部件合成一个带顶点色的网格。同种造物共用一次绘制。
export class Figures {
  private variants = new Map<string, { base: Model; kind: Kind; model: Model }>();
  private batches = new Map<Model, Batch>();
  private readonly drawPortrait: ReturnType<typeof createPortraitRenderer>;
  private transform = new T.Object3D();
  private color = new T.Color();
  private previous = new T.Vector2();
  private direction = 0.14;
  private ghost: Model;
  readonly fleck: T.BufferGeometry;
  readonly group = new T.Group();

  constructor(private readonly models: ReadonlyMap<string, Model>, renderer: T.WebGLRenderer) {
    this.drawPortrait = createPortraitRenderer(renderer);
    this.fleck = models.get('fleck')!.geometry.clone().center();
    this.ghost = this.models.get('tree')!.clone();
    this.ghost.material = this.ghost.material.clone();
    Object.assign(this.ghost.material, { transparent: true, depthTest: false, depthWrite: false, opacity: 0.69 });
    this.ghost.visible = false;
    this.ghost.renderOrder = 3;
    this.group.add(this.ghost);
  }

  illustration(w: World, type: string) {
    const kind = w.memory.find(entry => entry.name === type)?.kind ?? classify(type);
    return this.drawPortrait(this.model(w, { type, kind }));
  }

  private model(w: World, piece: Pick<Piece, 'type' | 'kind'>) {
    const direct = this.models.get(piece.type);
    if (direct && direct.userData.category !== 'ornaments') return direct;
    const custom = getCustomDef(piece.type);
    const memory = w.memory.find(entry => entry.name === piece.type);
    const base = this.models.get(memory?.model ?? custom?.baseTypeId ?? 'gem') ?? this.models.get('gem')!;
    const previous = this.variants.get(piece.type);
    if (previous?.base === base && previous.kind === piece.kind) return previous.model;
    const name = custom?.zh.name ?? piece.type;
    const motif = motifs.find(([pattern]) => pattern.test(name))?.[1] ?? accents[piece.kind];
    const model = assemble(base, this.models.get('crest-' + motif)!, name, motif);
    if (previous) {
      const batch = this.batches.get(previous.model);
      if (batch) {
        this.group.remove(batch.mesh);
        batch.mesh.dispose();
        this.batches.delete(previous.model);
      }
      previous.model.geometry.dispose();
    }
    this.variants.set(piece.type, { base, kind: piece.kind, model });
    return model;
  }

  private tint(piece: Piece) {
    const tint = piece.words.map(id => getAdjective(id)?.effect).find(e => e?.kind === 'color');
    return this.color.set(tint?.color ?? (piece.words.includes('electrified') ? '#ffed86' : '#ffffff'));
  }

  preview(w: World, p?: Piece, floor = 0) {
    const ghost = this.ghost;
    ghost.visible = !!p;
    if (!p) return;
    ghost.geometry = this.model(w, p).geometry;
    ghost.material.color.copy(this.tint(p));
    ghost.position.set(p.x, floor + p.y, p.z);
    ghost.scale.setScalar(radius(p) / 0.65);
    ghost.rotation.y = 0.14;
  }

  fruit() {
    const apple = this.models.get('apple')!.clone();
    apple.scale.setScalar(0.29);
    return apple;
  }

  hit(ray: T.Raycaster, except?: number) {
    let nearest: Piece | undefined;
    let distance = Infinity;
    for (const { mesh, pieces } of this.batches.values()) {
      if (!mesh.count) continue;
      for (const hit of ray.intersectObject(mesh, false)) {
        const piece = pieces[hit.instanceId!];
        if (piece.id === except) continue;
        if (hit.distance < distance) {
          nearest = piece;
          distance = hit.distance;
        }
        break;
      }
    }
    return nearest;
  }

  private instances(model: Model, count: number) {
    const mesh = new T.InstancedMesh(model.geometry, model.material, count);
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.group.add(mesh);
    return mesh;
  }

  render(w: World, selected: Piece | undefined, floor: (p: Piece) => number,
         now: number, moving: boolean, pulsing: Set<number>, bounce: number, visible?: Set<number>) {
    for (const batch of this.batches.values()) batch.pieces.length = 0;
    for (const piece of w.pieces) {
      if (visible && !visible.has(piece.id)) continue;
      const model = this.model(w, piece);
      let batch = this.batches.get(model);
      if (!batch) {
        batch = { mesh: this.instances(model, 4), pieces: [] };
        this.batches.set(model, batch);
      }
      batch.pieces.push(piece);
    }
    const hero = w.pieces[0];
    const dx = hero.x - this.previous.x, dz = hero.z - this.previous.y;
    const walking = moving && Math.abs(dx) + Math.abs(dz) > 0.001;
    if (walking) this.direction = Math.atan2(dx, dz);
    this.previous.set(hero.x, hero.z);
    const pose = this.transform;
    for (const [model, batch] of this.batches) {
      const list = batch.pieces;
      if (list.length > batch.mesh.instanceMatrix.count) {
        this.group.remove(batch.mesh);
        batch.mesh.dispose();
        batch.mesh = this.instances(model, 2 ** Math.ceil(Math.log2(list.length)));
      }
      const mesh = batch.mesh;
      mesh.count = list.length;
      mesh.visible = !!mesh.count;
      if (!mesh.visible) continue;
      list.forEach((p, index) => {
        const held = p.id === w.hand || p.id === w.gear;
        const pulse = pulsing.has(p.id) ? bounce : 0;
        const selectedScale = p.id === selected?.id ? 1.055 : 1;
        const size = radius(p) / 0.65 * (held ? 0.47 : 1) * selectedScale * (1 + pulse);
        const phase = now * 0.003 + p.id;
        const alive = p.kind === 'feed' || p.id === 1;
        const floating = p.kind === 'power' || p.kind === 'copy' || p.y > 0;
        const hop = p.id === 1 && walking ? Math.abs(Math.sin(now * 0.014)) : 0;
        const bob = floating && now ? 0.078 * (1 + Math.sin(phase)) : 0;
        pose.position.set(p.x, floor(p) + p.y + hop * 0.149 + bob + (p.id === 1 && w.ride ? 0.92 : 0), p.z);
        const yaw = p.id === 1 ? this.direction : 0.14;
        const sway = alive && now ? Math.sin(phase) * 0.034 : 0;
        pose.rotation.set(0, yaw + sway, hop * 0.07 + sway * 0.53);
        const stretch = p.kind === 'burn' && now ? 0.079 * Math.sin(phase * 4) : sway * 0.6;
        pose.scale.set(size, size * (1 + stretch), size);
        pose.updateMatrix();
        mesh.setMatrixAt(index, pose.matrix);
        mesh.setColorAt(index, this.tint(p));
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.instanceColor!.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }

  dispose() {
    for (const { mesh } of this.batches.values()) mesh.dispose();
    this.ghost.material.dispose();
    for (const { model } of this.variants.values()) model.geometry.dispose();
    this.ghost.removeFromParent();
    this.group.removeFromParent();
  }
}
