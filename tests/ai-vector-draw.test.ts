/**
 * AiVectorDraw 绘制器单测 —— 校验部件坐标映射、fillOverride 主色替换、抖动种子稳定性。
 *
 * node 环境（无需 Phaser 场景）：mock 一个记录调用的 Phaser.GameObjects.Graphics，
 * 断言 drawAiParts/drawAiFallback 调用的填充色/坐标/路径方法。
 */

import { describe, expect, it } from 'vitest';
import { drawAiParts, drawAiFallback, mapNormalToLocal, wobbleSeedFor } from '@/engine/render/AiVectorDraw';
import { normalizeParts } from '@/core/ai/aiSpec';

/** 记录调用序列的 Graphics mock（只记录测试关心的调用） */
function makeGraphicsMock() {
  const calls: { method: string; args: number[] }[] = [];
  const record = (method: string) => (...args: number[]) => {
    calls.push({ method, args });
    return mock;
  };
  const mock = {
    fillStyle: record('fillStyle'),
    lineStyle: record('lineStyle'),
    fillCircle: record('fillCircle'),
    strokeCircle: record('strokeCircle'),
    fillEllipse: record('fillEllipse'),
    strokeEllipse: record('strokeEllipse'),
    fillRoundedRect: record('fillRoundedRect'),
    strokeRoundedRect: record('strokeRoundedRect'),
    beginPath: record('beginPath'),
    moveTo: record('moveTo'),
    lineTo: record('lineTo'),
    closePath: record('closePath'),
    fillPath: record('fillPath'),
    strokePath: record('strokePath'),
    arc: record('arc'),
  };
  return {
    g: mock,
    get fillStyles() {
      return calls.filter((c) => c.method === 'fillStyle').map((c) => c.args[0]);
    },
    get lineStyles() {
      return calls.filter((c) => c.method === 'lineStyle').map((c) => c.args);
    },
    get fillCircles() {
      return calls.filter((c) => c.method === 'fillCircle').map((c) => c.args);
    },
    get strokeCircles() {
      return calls.filter((c) => c.method === 'strokeCircle').map((c) => c.args);
    },
    get fillRoundedRects() {
      return calls.filter((c) => c.method === 'fillRoundedRect').map((c) => c.args);
    },
  };
}

describe('mapNormalToLocal', () => {
  it('maps normalized 0..1 to local pixels centered on origin', () => {
    const canvas = 64;
    expect(mapNormalToLocal(0, canvas)).toBe(-32);
    expect(mapNormalToLocal(0.5, canvas)).toBe(0);
    expect(mapNormalToLocal(1, canvas)).toBe(32);
  });
});

describe('drawAiParts', () => {
  it('draws circle with correct fill and coordinates', () => {
    const m = makeGraphicsMock();
    const parts = normalizeParts([
      { type: 'circle', x: 0.5, y: 0.5, r: 0.25, fill: '#6BB8FF' },
    ]);
    drawAiParts(m.g as never, parts, 64);
    // 主色填充 + 描边
    expect(m.fillStyles[0]).toBe(0x6bb8ff);
    expect(m.fillCircles[0]).toEqual([0, 0, 16]);
  });

  it('applies fillOverride to all part fills (adjective tint)', () => {
    const m = makeGraphicsMock();
    const parts = normalizeParts([
      { type: 'circle', x: 0.5, y: 0.5, r: 0.2, fill: '#6BB8FF' },
      { type: 'ellipse', x: 0.5, y: 0.5, rx: 0.3, ry: 0.2, fill: '#ff0000' },
    ]);
    drawAiParts(m.g as never, parts, 64, '#FFD700');
    // 所有部件 fill 改用 override 色（描边线样式用部件 stroke 默认色）
    expect(m.fillStyles[0]).toBe(0xffd700);
    expect(m.fillStyles[1]).toBe(0xffd700);
  });

  it('uses part stroke for lineStyle and keeps default stroke', () => {
    const m = makeGraphicsMock();
    const parts = normalizeParts([
      { type: 'circle', x: 0.5, y: 0.5, r: 0.2, fill: '#6BB8FF', strokeWidth: 5 },
    ]);
    drawAiParts(m.g as never, parts, 64);
    expect(m.lineStyles[0]).toEqual([5, 0x1b2233, 1]);
    // 圆先 fill 后 stroke
    expect(m.strokeCircles).toHaveLength(1);
  });
});

describe('drawAiFallback', () => {
  it('draws box fallback with fill color by default', () => {
    const m = makeGraphicsMock();
    drawAiFallback(m.g as never, 40, 40, 0x8b94a8, 'box');
    expect(m.fillStyles[0]).toBe(0x8b94a8);
    expect(m.fillRoundedRects).toHaveLength(1);
  });

  it('draws circle fallback', () => {
    const m = makeGraphicsMock();
    drawAiFallback(m.g as never, 40, 40, 0xff0000, 'circle');
    expect(m.fillCircles[0]).toEqual([0, 0, 20]);
  });
});

describe('wobbleSeedFor', () => {
  it('is deterministic for the same polygon part', () => {
    const part = normalizeParts([
      { type: 'polygon', points: [[0.2, 0.2], [0.8, 0.2], [0.5, 0.8]] },
    ])[0]!;
    expect(wobbleSeedFor(part)).toBe(wobbleSeedFor(part));
  });

  it('differs for different polygons', () => {
    const a = normalizeParts([{ type: 'polygon', points: [[0.2, 0.2], [0.8, 0.2], [0.5, 0.8]] }])[0]!;
    const b = normalizeParts([{ type: 'polygon', points: [[0.1, 0.1], [0.9, 0.1], [0.5, 0.9]] }])[0]!;
    expect(wobbleSeedFor(a)).not.toBe(wobbleSeedFor(b));
  });
});