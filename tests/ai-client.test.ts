/**
 * AI 客户端单测 —— 校验 OpenAI 兼容请求的组装、错误分类与测试连接。
 *
 * node 环境，fetch 经 vi.stubGlobal 注入；不依赖 DOM/localStorage。
 */

import { afterEach, describe, expect, it, vi } from 'vitest';
import { chatComplete, chatCompleteStream, ChatError, testConnection } from '@/core/ai/client';

const CFG = { baseUrl: 'https://api.example.com/v1/', apiKey: 'sk-test', model: 'gpt-test' };

function stubFetch(impl: (url: string, init: RequestInit) => Promise<unknown>): ReturnType<typeof vi.fn> {
  const fn = vi.fn(impl as never);
  vi.stubGlobal('fetch', fn);
  return fn;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('chatComplete', () => {
  it('returns assistant content and sends proper request', async () => {
    const fetchMock = stubFetch(async (url, init) => {
      const body = JSON.parse(String(init.body));
      expect(url).toBe('https://api.example.com/v1/chat/completions');
      expect(init.headers).toMatchObject({ Authorization: 'Bearer sk-test' });
      expect(body.model).toBe('gpt-test');
      expect(body.messages).toHaveLength(1);
      expect(body.temperature).toBe(0.6);
      expect(body.max_tokens).toBe(5000);
      expect(body.stream).toBe(false);
      return { ok: true, json: async () => ({ choices: [{ message: { content: '你好' } }] }) };
    });

    const result = await chatComplete(CFG, { messages: [{ role: 'user', content: 'hello' }] });
    expect(result.content).toBe('你好');
    expect(fetchMock).toHaveBeenCalledOnce();
  });

  it('supports choices[].text dialect', async () => {
    stubFetch(async () => ({ ok: true, json: async () => ({ choices: [{ text: 'hi' }] }) }));
    await expect(chatComplete(CFG, { messages: [] })).resolves.toEqual({ content: 'hi' });
  });

  it('throws ChatError kind=http on non-2xx', async () => {
    stubFetch(async () => ({ ok: false, status: 401 }));
    await expect(chatComplete(CFG, { messages: [] })).rejects.toSatisfy(
      (e: unknown) => e instanceof ChatError && e.kind === 'http' && e.status === 401,
    );
  });

  it('throws ChatError kind=json on invalid JSON body', async () => {
    stubFetch(async () => ({ ok: true, json: async () => { throw new Error('bad json'); } }));
    await expect(chatComplete(CFG, { messages: [] })).rejects.toMatchObject({ kind: 'json' });
  });

  it('throws ChatError kind=empty on empty choices', async () => {
    stubFetch(async () => ({ ok: true, json: async () => ({ choices: [] }) }));
    await expect(chatComplete(CFG, { messages: [] })).rejects.toMatchObject({ kind: 'empty' });
  });

  it('throws ChatError kind=empty on blank content', async () => {
    stubFetch(async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: '   ' } }] }) }));
    await expect(chatComplete(CFG, { messages: [] })).rejects.toMatchObject({ kind: 'empty' });
  });

  it('throws ChatError kind=network when fetch rejects', async () => {
    stubFetch(async () => { throw new TypeError('Failed to fetch'); });
    await expect(chatComplete(CFG, { messages: [] })).rejects.toMatchObject({ kind: 'network' });
  });

  it('throws ChatError kind=timeout when request exceeds timeout', async () => {
    vi.useFakeTimers();
    stubFetch((_url, init) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    }));
    const pending = chatComplete({ ...CFG, timeoutMs: 100 }, { messages: [] });
    const assertion = expect(pending).rejects.toMatchObject({ kind: 'timeout' });
    await vi.advanceTimersByTimeAsync(200);
    await assertion;
  });
});

describe('testConnection', () => {
  it('returns ok=true on success', async () => {
    stubFetch(async () => ({ ok: true, json: async () => ({ choices: [{ message: { content: 'ok' } }] }) }));
    await expect(testConnection(CFG)).resolves.toEqual({ ok: true });
  });

  it('returns ok=false with status on http error', async () => {
    stubFetch(async () => ({ ok: false, status: 500 }));
    const r = await testConnection(CFG);
    expect(r.ok).toBe(false);
    expect(r.status).toBe(500);
  });

  it('returns ok=false with message on network error', async () => {
    stubFetch(async () => { throw new TypeError('boom'); });
    const r = await testConnection(CFG);
    expect(r.ok).toBe(false);
    expect(r.message).toBeTruthy();
  });
});

describe('chatCompleteStream', () => {
  /** 构造一个 SSE body 可读流（按行分块，模拟真实网络分片） */
  function sseBody(lines: string[]): ReadableStream<Uint8Array> {
    const encoder = new TextEncoder();
    const chunks: Uint8Array[] = lines.map((l) => encoder.encode(l + '\n'));
    if (chunks.length === 0) chunks.push(encoder.encode(''));
    return new ReadableStream({
      start(controller) {
        for (const c of chunks) controller.enqueue(c);
        controller.close();
      },
    });
  }

  it('streams deltas and returns full content', async () => {
    stubFetch(async () => ({
      ok: true,
      headers: new Headers({ 'content-type': 'text/event-stream' }),
      body: sseBody([
        'data: {"choices":[{"delta":{"content":"你"}}]}',
        'data: {"choices":[{"delta":{"content":"好"}}]}',
        'data: [DONE]',
      ]),
    }));
    const deltas: string[] = [];
    const result = await chatCompleteStream(CFG, { messages: [] }, (d) => deltas.push(d));
    expect(result.content).toBe('你好');
    expect(deltas).toEqual(['你', '好']);
  });

  it('sends stream:true in request body', async () => {
    const fetchMock = stubFetch(async () => ({
      ok: true,
      headers: new Headers({ 'content-type': 'text/event-stream' }),
      body: sseBody(['data: {"choices":[{"delta":{"content":"ok"}}]}', 'data: [DONE]']),
    }));
    await chatCompleteStream(CFG, { messages: [] }, () => {});
    const body = JSON.parse(String((fetchMock.mock.calls[0]![1] as RequestInit).body));
    expect(body.stream).toBe(true);
  });

  it('supports choices[].text streaming dialect', async () => {
    stubFetch(async () => ({
      ok: true,
      headers: new Headers({ 'content-type': 'text/event-stream' }),
      body: sseBody(['data: {"choices":[{"text":"Hi"}]}', 'data: [DONE]']),
    }));
    const deltas: string[] = [];
    const result = await chatCompleteStream(CFG, { messages: [] }, (d) => deltas.push(d));
    expect(result.content).toBe('Hi');
    expect(deltas).toEqual(['Hi']);
  });

  it('throws empty when no content deltas arrive', async () => {
    stubFetch(async () => ({
      ok: true,
      headers: new Headers({ 'content-type': 'text/event-stream' }),
      body: sseBody(['data: [DONE]']),
    }));
    await expect(chatCompleteStream(CFG, { messages: [] }, () => {})).rejects.toMatchObject({ kind: 'empty' });
  });

  it('throws http on non-2xx', async () => {
    stubFetch(async () => ({ ok: false, status: 401, json: async () => ({}) }));
    await expect(chatCompleteStream(CFG, { messages: [] }, () => {})).rejects.toMatchObject({ kind: 'http', status: 401 });
  });
});