/**
 * AI 对话管理器单测 —— 校验 system prompt 结构、历史维护与裁剪、语言跟随。
 *
 * jsdom 环境 + localStorage mock（复用 quiz-language.test.ts 模式），
 * fetch 经 vi.stubGlobal 注入返回固定文本。
 */

/** @vitest-environment jsdom */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AiDirector } from '@/core/ai/director';
import type { Question } from '@/core/types/question';
import type { DictEntry } from '@/core/types/dictionary';
import { setLang } from '@/core/i18n/I18n';

/** 捕获发送给 chatComplete 的 messages，供断言 system/history 结构 */
const sentMessages: { role: string; content: string }[][] = [];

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
  // 默认写入可用的 AI 配置
  values.set('scribblenauts.settings', JSON.stringify({
    language: 'zh',
    aiBaseUrl: 'https://api.example.com/v1',
    aiApiKey: 'sk-test',
    aiModel: 'gpt-test',
  }));
  vi.stubGlobal('fetch', vi.fn(async (_url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body)) as { messages: { role: string; content: string }[]; stream?: boolean };
    sentMessages.push(body.messages);
    // 流式响应：director 走 chatCompleteStream，需返回 SSE 可读流
    const chunk = JSON.stringify({ choices: [{ delta: { content: '好的' } }] });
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
      json: async () => ({ choices: [{ message: { content: '好的' } }] }),
    };
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** 构造一个测试题目（apple 单答案） */
function makeQuestion(): Question {
  return {
    id: 'q-apple',
    typeId: 'apple',
    cefr: 1,
    freq: 1,
    prompt: { zh: '肚子饿了，能给我弄点吃的吗？', en: 'I am hungry, can you get me something to eat?' },
    hint: { zh: '（想想什么能填饱肚子）', en: '(think of something filling)' },
  };
}

/** 构造一个测试生物词条 */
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

describe('AiDirector opening', () => {
  it('returns assistant text and seeds history', async () => {
    const d = new AiDirector();
    const text = await d.opening({ kind: 'opening', q: makeQuestion(), creature: makeCreature() });
    expect(text).toBe('好的');
    // opening 请求 = system + user，共 2 条
    expect(sentMessages[0]!.length).toBe(2);
  });

  it('system prompt contains creature name and hint but not the answer typeId as a plain hint', async () => {
    const d = new AiDirector();
    await d.opening({ kind: 'opening', q: makeQuestion(), creature: makeCreature() });
    const system = sentMessages[0]![0]!.content;
    expect(system).toContain('青蛙');
    expect(system).toContain('能给我弄点吃的吗');
    expect(system).toContain('answer: apple');
  });
});

describe('AiDirector respond', () => {
  it('appends player input and verdict on correct', async () => {
    const d = new AiDirector();
    await d.opening({ kind: 'opening', q: makeQuestion(), creature: makeCreature() });
    const text = await d.respond({ kind: 'correct', q: makeQuestion(), creature: makeCreature(), playerText: 'apple' });
    expect(text).toBe('好的');
    // respond 请求 = system + 历史(2) + 玩家消息(1) = 4 条
    const msgs = sentMessages[1]!;
    expect(msgs.length).toBe(4);
    expect(msgs[3]!.content).toContain('apple');
    expect(msgs[3]!.content).toContain('正确');
  });

  it('uses guidance wording on wrong', async () => {
    const d = new AiDirector();
    await d.opening({ kind: 'opening', q: makeQuestion(), creature: makeCreature() });
    await d.respond({ kind: 'wrong', q: makeQuestion(), creature: makeCreature(), playerText: 'rock' });
    const msgs = sentMessages[1]!;
    expect(msgs[3]!.content).toContain('不正确');
    expect(msgs[3]!.content).toContain('rock');
  });

  it('trims history beyond historyTurns', async () => {
    const d = new AiDirector({ historyTurns: 2 });
    await d.opening({ kind: 'opening', q: makeQuestion(), creature: makeCreature() });
    // 每 respond 追加 2 条；historyTurns=2 → 最多保留 4 条
    for (let i = 0; i < 5; i++) {
      await d.respond({ kind: 'wrong', q: makeQuestion(), creature: makeCreature(), playerText: `word-${i}` });
    }
    // 最后一次请求：system + 历史(≤4) + 1 = ≤6 条
    const last = sentMessages[sentMessages.length - 1]!;
    expect(last.length).toBeLessThanOrEqual(6);
    expect(last.length).toBeGreaterThanOrEqual(5);
  });
});

describe('AiDirector reset & language', () => {
  it('reset clears history', async () => {
    const d = new AiDirector();
    await d.opening({ kind: 'opening', q: makeQuestion(), creature: makeCreature() });
    await d.respond({ kind: 'wrong', q: makeQuestion(), creature: makeCreature(), playerText: 'x' });
    d.reset();
    // 重置后再次 opening 只发 system + 1 条 user（历史已清空）
    await d.opening({ kind: 'opening', q: makeQuestion(), creature: makeCreature() });
    expect(sentMessages[sentMessages.length - 1]!.length).toBe(2);
  });

  it('follows UI language for system prompt', async () => {
    setLang('en');
    const d = new AiDirector();
    await d.opening({ kind: 'opening', q: makeQuestion(), creature: makeCreature() });
    const system = sentMessages[0]![0]!.content;
    expect(system).toContain('English');
    expect(system).toContain('Frog');
  });
});