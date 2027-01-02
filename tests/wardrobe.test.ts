import { readFile } from 'node:fs/promises';
import { beforeAll, describe, expect, it } from 'vitest';
import { Color, Mesh, type BufferGeometry } from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { dressGeometry } from '@/engine/theatre/Wardrobe';

describe('探索模式人物换装', () => {
  let source: BufferGeometry;

  beforeAll(async () => {
    const bytes = await readFile('public/assets/garden/figures.glb');
    const { scene } = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.length), '');
    const human = scene.getObjectByName('human');
    if (!(human instanceof Mesh)) throw new Error('Missing human mesh');
    source = human.geometry;
  });

  it('原色重新着色与 Blender 烘焙结果一致', () => {
    const dressed = dressGeometry(source, '#328adc', '#204960', '#ffbb87');
    const original = source.getAttribute('color');
    const actual = dressed.getAttribute('color');
    let maxError = 0;
    for (let i = 0; i < original.count; i++) {
      const a = new Color().fromBufferAttribute(original, i).convertLinearToSRGB();
      const b = new Color().fromBufferAttribute(actual, i).convertLinearToSRGB();
      maxError = Math.max(maxError, Math.abs(a.r - b.r), Math.abs(a.g - b.g), Math.abs(a.b - b.b));
    }
    expect(maxError).toBeLessThan(1 / 255);
  });

  it.each([1, 2, 3])('分区 %i 独立着色并保留明暗，其他部件和共享网格保持原色', region => {
    const palette = [1, 2, 3].map(id => id === region ? '#b23e79' : undefined);
    const masks = source.getAttribute('_wardrobe');
    const original = source.getAttribute('color');
    const snapshot = original.array.slice();
    const dressed = dressGeometry(source, palette[0], palette[1], palette[2]);
    const colors = dressed.getAttribute('color');
    const shades = new Set<number>();
    let trim = 0;
    for (let i = 0; i < colors.count; i++) {
      const before = new Color().fromBufferAttribute(original, i);
      const after = new Color().fromBufferAttribute(colors, i);
      if (masks.getX(i) === region) {
        expect(after.equals(before)).toBe(false);
        shades.add(after.r);
      } else {
        expect(after.equals(before)).toBe(true);
        if (!masks.getX(i)) trim++;
      }
    }
    expect(trim).toBeGreaterThan(0);
    expect(shades.size).toBeGreaterThan(1);
    expect(original.array).toEqual(snapshot);
    expect(dressGeometry(source, undefined, undefined, undefined)).toBe(source);
  });
});
