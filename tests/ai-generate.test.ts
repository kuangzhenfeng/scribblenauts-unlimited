/**
 * AI 生成物品开放问答单测 —— 校验 specOf/judge 的结构化 JSON 请求与解析。
 *
 * jsdom 环境 + localStorage mock（复用 ai-director.test.ts 模式），
 * fetch 经 vi.stubGlobal 注入返回固定 JSON 文本。
 */

/** @vitest-environment jsdom */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AiDirector } from '@/core/ai/director';
import { normalizeParts } from '@/core/ai/aiSpec';
import type { DictEntry } from '@/core/types/dictionary';

/** 捕获发送给 chatComplete 的 messages，供断言 prompt 结构 */
const sentMessages: { role: string; content: string }[][] = [];

function makeCreature(): DictEntry {
  return {
    id: 'frog',
    zh: { name: '青蛙' },
    en: { name: 'Frog' },
    category: 'creature',
    size: { width: 40, height: 40 },
    appearance: { renderer: 'frog' },
    physics: { shape: 'box', density: 1, friction: 0, restitution: 0 },
    tags: { material: new Set(), temperature: 'ambient', state: new Set(), behavior: new Set(), flags: new Set() },
    behaviors: [],
  };
}

/** 注入 fetch：返回固定 JSON 文本（非流式 chatComplete 走 json 响应） */
function stubFetchJson(jsonText: string): void {
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as { messages: { role: string; content: string }[]; stream?: boolean };
    sentMessages.push(body.messages);
    return {
      ok: true,
      headers: new Headers({ 'content-type': 'application/json' }),
      json: async () => JSON.parse(jsonText),
    };
  }));
}

beforeEach(() => {
  sentMessages.length = 0;
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => values.get(key) ?? null,
      setItem: (key: string, value: string) => values.set(key, value),
      removeItem: (key: string) => values.delete(key),
      clear: () => values.clear(),
    },
  });
  values.set('scribblenauts.settings', JSON.stringify({
    language: 'zh',
    aiBaseUrl: 'https://api.example.com/v1',
    aiApiKey: 'sk-test',
    aiModel: 'gpt-test',
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('AiDirector.specOf', () => {
  it('sends a prompt containing part types and renders normalized parts', async () => {
    stubFetchJson(JSON.stringify({
      choices: [{
        message: {
          content: JSON.stringify({
            zh: '发光云朵',
            en: 'Glowing Cloud',
            color: '#6BB8FF',
            w: 56,
            h: 40,
            parts: [
              { type: 'ellipse', x: 0.5, y: 0.55, rx: 0.4, ry: 0.3, fill: '#6BB8FF' },
              { type: 'feature', kind: 'eye', x: 0.4, y: 0.45, size: 0.12, fill: '#ffffff' },
            ],
          }),
        },
      }],
    }));
    const d = new AiDirector();
    const spec = await d.specOf('会发光的蓝色云朵');
    const system = sentMessages[0]![0]!.content;
    expect(system).toContain('polygon');
    expect(system).toContain('ellipse');
    expect(system).toContain('feature');
    expect(system).toContain('#RRGGBB');
    expect(spec.zh).toBe('发光云朵');
    expect(spec.color).toBe('#6BB8FF');
    expect(spec.w).toBe(56);
    expect(spec.h).toBe(40);
    expect(spec.parts).toHaveLength(2);
    expect(spec.parts[0]).toMatchObject({ type: 'ellipse', x: 0.5, y: 0.55, rx: 0.4, ry: 0.3 });
    expect(spec.parts[1]).toMatchObject({ type: 'feature', kind: 'eye', size: 0.12 });
  });

  it('normalizes out-of-range dims and drops invalid parts', async () => {
    stubFetchJson(JSON.stringify({
      choices: [{
        message: {
          content: JSON.stringify({
            zh: 'x',
            en: 'y',
            color: 'red',
            w: 999,
            h: 3,
            parts: [
              // 坐标越界 → 钳制；非法 type → 丢弃；点数不足 → 丢弃
              { type: 'circle', x: 5, y: -1, r: 0.2, fill: '#ff0000' },
              { type: 'octagon', points: [[0, 0], [1, 0], [0, 1]] },
              { type: 'line', points: [[0, 0], [1, 1]] },
            ],
          }),
        },
      }],
    }));
    const d = new AiDirector();
    const spec = await d.specOf('x');
    expect(spec.color).toBe('#8b94a8');
    expect(spec.w).toBe(80);
    expect(spec.h).toBe(24);
    // 非法 type 与点数不足的部件被丢弃，仅 circle 存活且坐标被钳到 [0,1]
    expect(spec.parts).toHaveLength(1);
    expect(spec.parts[0]!.type).toBe('circle');
    expect(spec.parts[0]!.x).toBe(1);
    expect(spec.parts[0]!.y).toBe(0);
  });

  it('parses JSON inside code fences', async () => {
    stubFetchJson(JSON.stringify({
      choices: [{
        message: {
          content: '```json\n{"zh":"金星","en":"Star","color":"#FFD700","w":40,"h":40,"parts":[{"type":"circle","x":0.5,"y":0.5,"r":0.4,"fill":"#FFD700"}]}\n```',
        },
      }],
    }));
    const d = new AiDirector();
    const spec = await d.specOf('金星');
    expect(spec.zh).toBe('金星');
    expect(spec.parts[0]!.type).toBe('circle');
  });

  it('falls back to box shape when parts are all invalid', async () => {
    stubFetchJson(JSON.stringify({
      choices: [{
        message: { content: '{"zh":"x","en":"y","color":"#FFD700","w":40,"h":40,"parts":[{"type":"bogus"}]}' },
      }],
    }));
    const d = new AiDirector();
    const spec = await d.specOf('x');
    expect(spec.parts).toHaveLength(0);
    expect(spec.shape).toBe('box');
  });

  it('throws when response is not valid JSON', async () => {
    stubFetchJson(JSON.stringify({ choices: [{ message: { content: '抱歉我不能生成' } }] }));
    const d = new AiDirector();
    await expect(d.specOf('x')).rejects.toThrow();
  });
});

describe('AiDirector.judge', () => {
  it('parses correct verdict and reply', async () => {
    stubFetchJson(JSON.stringify({
      choices: [{
        message: { content: '{"verdict":"correct","reply":"太棒了，这正好！下一题马上开始。"}' },
      }],
    }));
    const d = new AiDirector();
    const result = await d.judge({
      creature: makeCreature(),
      need: '好热，帮我凉快下',
      itemName: '冰柜',
      itemDesc: '冰柜',
    });
    expect(result.verdict).toBe('correct');
    expect(result.reply).toContain('太棒了');
    // 请求应包含需求与物品描述
    const user = sentMessages[0]![1]!.content;
    expect(user).toContain('好热，帮我凉快下');
    expect(user).toContain('冰柜');
  });

  it('parses wrong verdict and treats unknown verdict as wrong', async () => {
    stubFetchJson(JSON.stringify({
      choices: [{ message: { content: '{"verdict":"wrong","reply":"再想想别的吧"}' } }],
    }));
    const d = new AiDirector();
    const result = await d.judge({
      creature: makeCreature(),
      need: '好热',
      itemName: '石头',
      itemDesc: '石头',
    });
    expect(result.verdict).toBe('wrong');
    expect(result.reply).toContain('再想想');
  });
});

describe('AiDirector.openQuestion', () => {
  it('streams need text back', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { messages: unknown[]; stream?: boolean };
      sentMessages.push(body.messages as { role: string; content: string }[]);
      const chunk = JSON.stringify({ choices: [{ delta: { content: '好热，帮我凉快下' } }] });
      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode(`data: ${chunk}\n\n`));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        },
      });
      return {
        ok: true,
        headers: new Headers({ 'content-type': 'text/event-stream' }),
        body: stream,
        json: async () => ({ choices: [{ message: { content: '好热，帮我凉快下' } }] }),
      };
    }));
    const d = new AiDirector();
    const deltas: string[] = [];
    const text = await d.openQuestion({ creature: makeCreature() }, (delta) => deltas.push(delta));
    expect(text).toBe('好热，帮我凉快下');
    expect(deltas).toEqual(['好热，帮我凉快下']);
    // system prompt 应明确不点名答案
    const system = sentMessages[0]![0]!.content;
    expect(system).toContain('青蛙');
    expect(system).toContain('不点名');
  });

  it('feeds previous needs into the system prompt to avoid repetition', async () => {
    vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
      const body = JSON.parse(String(init.body)) as { messages: unknown[]; stream?: boolean };
      sentMessages.push(body.messages as { role: string; content: string }[]);
      const chunk = JSON.stringify({ choices: [{ delta: { content: '好饿，想吃点东西' } }] });
      const encoder = new TextEncoder();
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          controller.enqueue(encoder.encode(`data: ${chunk}\n\n`));
          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        },
      });
      return {
        ok: true,
        headers: new Headers({ 'content-type': 'text/event-stream' }),
        body: stream,
        json: async () => ({ choices: [{ message: { content: '' } }] }),
      };
    }));
    const d = new AiDirector();
    await d.openQuestion({ creature: makeCreature(), previousNeeds: ['好热，帮我凉快下', '好黑，帮我照亮'] });
    const system = sentMessages[0]![0]!.content;
    expect(system).toContain('已出过的需求');
    expect(system).toContain('好热，帮我凉快下');
    expect(system).toContain('好黑，帮我照亮');
  });
});

describe('normalizeParts', () => {
  it('returns empty array for non-array input', () => {
    expect(normalizeParts(undefined)).toEqual([]);
    expect(normalizeParts('nope')).toEqual([]);
    expect(normalizeParts({})).toEqual([]);
  });

  it('clamps out-of-range coordinates to [0,1]', () => {
    const parts = normalizeParts([
      { type: 'circle', x: 5, y: -1, r: 0.2 },
      { type: 'line', x1: 99, y1: 0, x2: 0, y2: -99 },
    ]);
    expect(parts[0]).toMatchObject({ x: 1, y: 0, r: 0.2 });
    expect(parts[1]).toMatchObject({ x1: 1, y1: 0, x2: 0, y2: 0 });
  });

  it('drops parts with unknown type, unknown feature kind, or insufficient points', () => {
    const parts = normalizeParts([
      { type: 'octagon', points: [[0, 0], [1, 0], [0, 1]] },
      { type: 'feature', kind: 'googly', x: 0.5, y: 0.5, size: 0.1 },
      { type: 'polygon', points: [[0, 0], [1, 1]] },
      { type: 'polygon', points: [[0, 0], [1, 0], [0, 1]] },
      { type: 'ellipse' },
      { type: 42 },
    ]);
    expect(parts).toHaveLength(1);
    expect(parts[0]!.type).toBe('polygon');
    expect(parts[0]!.points).toHaveLength(3);
  });

  it('fills defaults for layer, strokeWidth, jitter, and colors', () => {
    const parts = normalizeParts([
      { type: 'polygon', points: [[0, 0], [1, 0], [0, 1]], layer: 9, strokeWidth: -2, jitter: 'x', fill: 'red', stroke: null },
    ]);
    expect(parts[0]!.layer).toBe(1);
    expect(parts[0]!.strokeWidth).toBe(3);
    expect(parts[0]!.jitter).toBe(0.6);
    expect(parts[0]!.fill).toBe('#8b94a8');
    expect(parts[0]!.stroke).toBe('#1b2233');
  });

  it('keeps valid colors and feature size', () => {
    const parts = normalizeParts([
      { type: 'feature', kind: 'wheel', x: 0.3, y: 0.7, size: 0.2, fill: '#6BB8FF', stroke: '#1b2233' },
    ]);
    expect(parts[0]).toMatchObject({ kind: 'wheel', x: 0.3, y: 0.7, size: 0.2, fill: '#6BB8FF' });
  });
});