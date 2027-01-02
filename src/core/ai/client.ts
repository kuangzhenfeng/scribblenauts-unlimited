/**
 * AI 客户端 —— OpenAI 兼容 chat completions 请求封装。
 *
 * 简易问答 AI 对话引导的底层网络层：原生 fetch + AbortController 超时，
 * 统一错误为 ChatError（network/http/json/timeout/empty），UI 层按 kind 给提示。
 * 零 Phaser 依赖、可在 node 单测（fetch 由调用方/测试注入）。
 *
 * 设计原则：
 * - 原生 fetch，不引入 HTTP 库（项目零 axios，KISS）；
 * - baseUrl 兼容带/不带尾部斜杠；
 * - 测试连接用最小 chat 请求（GET /models 在各兼容网关结构不一，chat 最通用）。
 */

import { log } from '@/util/log';

/** chat 消息（与 OpenAI messages 结构同构） */
export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** 请求配置 */
export interface ChatConfig {
  /** OpenAI 兼容 Base URL，如 https://api.openai.com/v1 */
  baseUrl: string;
  /** API Key */
  apiKey: string;
  /** 模型名 */
  model: string;
  /** 请求超时毫秒，默认 30000 */
  timeoutMs?: number;
}

/** chat 补全选项 */
export interface ChatCompleteOptions {
  signal?: AbortSignal;
  messages: ChatMessage[];
  /** 采样温度，默认 0.6 */
  temperature?: number;
  /**
   * 最大输出 token，默认 5000。
   * 推理模型（如 deepseek 系列）会先消耗大量 reasoning token 再产出 content，
   * 过小会被推理耗尽导致空 content；5000 为长对话留足余量。
   */
  maxTokens?: number;
  /** 是否启用模型思考（推理）。默认 false（关闭）；false 时请求体带 enable_thinking:false */
  thinking?: boolean;
  /** 思考等级：0=低 / 1=中 / 2=高。仅 thinking=true 时有效，映射 reasoning_effort */
  thinkingLevel?: 0 | 1 | 2;
}

/** 思考等级 → reasoning_effort 参数值 */
const THINKING_LEVEL_EFFORT: readonly ['low', 'medium', 'high'] = ['low', 'medium', 'high'];

/** 成功响应（非流式） */
export interface ChatCompleteResult {
  content: string;
}

/** 流式增量回调：delta 为本次追加的文本片段 */
export type StreamDelta = (delta: string) => void;

/** 统一错误：kind 供 UI 层区分提示文案 */
export class ChatError extends Error {
  constructor(
    public readonly kind: 'network' | 'http' | 'json' | 'timeout' | 'empty',
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = 'ChatError';
  }
}

/** 统一请求结果：ok 且 content 非空，或带 error */
interface RequestResult {
  ok: boolean;
  content?: string;
  error?: ChatError;
}

/** 去掉 baseUrl 尾部斜杠，避免双斜杠 */
function trimSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

/** baseUrl 是否已含 API 路径段（/v1 或 /api），决定是否可尝试补 /v1 兜底 */
function hasApiPathSegment(url: string): boolean {
  return /\/v\d+(\/|$)/i.test(url) || /\/api(\/|$)/i.test(url);
}

/**
 * 智能拼接 chat 端点：
 * - baseUrl 已含 /v1 或 /api 路径段 → 直接拼 /chat/completions；
 * - 否则优先拼 /v1/chat/completions（OpenAI 兼容标准路径），
 *   失败时由调用方回退到 /chat/completions（根路径直挂 API 的部署）。
 * 参考：New API 网关根路径暴露管理后台 HTML，只有 /v1 才路由到 OpenAI 兼容接口。
 */
function chatEndpoint(cfg: ChatConfig): string {
  const base = trimSlash(cfg.baseUrl);
  return hasApiPathSegment(base) ? `${base}/chat/completions` : `${base}/v1/chat/completions`;
}

/** 从 OpenAI 兼容响应中提取 assistant 文本（兼容 choices[].message.content 与 choices[].text 方言） */
function extractContent(data: unknown): string {
  if (typeof data !== 'object' || data === null) return '';
  const choices = (data as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return '';
  const first = choices.find((c) => typeof c === 'object' && c !== null);
  if (!first) return '';
  const msg = (first as { message?: { content?: unknown } }).message;
  if (msg && typeof msg.content === 'string') return msg.content;
  const text = (first as { text?: unknown }).text;
  return typeof text === 'string' ? text : '';
}

/** 从一条 SSE 数据行解析出 delta 文本（流式 delta 在 choices[].delta.content，兼容 choices[].text） */
function extractDelta(line: string): string {
  const sep = line.search(/:\s*/);
  if (sep < 0) return '';
  const field = line.slice(0, sep).trim();
  if (field !== 'data') return '';
  const payload = line.slice(sep + 1).trim();
  if (!payload || payload === '[DONE]') return '';
  let data: unknown;
  try {
    data = JSON.parse(payload);
  } catch {
    return '';
  }
  if (typeof data !== 'object' || data === null) return '';
  const choices = (data as { choices?: unknown }).choices;
  if (!Array.isArray(choices) || choices.length === 0) return '';
  const first = choices.find((c) => typeof c === 'object' && c !== null);
  if (!first) return '';
  const delta = (first as { delta?: { content?: unknown } }).delta;
  if (delta && typeof delta.content === 'string') return delta.content;
  const text = (first as { text?: unknown }).text;
  return typeof text === 'string' ? text : '';
}

/** 发送一轮流式 chat 补全：增量回调逐步上屏，返回完整文本 */
export async function chatCompleteStream(
  cfg: ChatConfig,
  opts: ChatCompleteOptions,
  onDelta: StreamDelta,
): Promise<ChatCompleteResult> {
  const temperature = opts.temperature ?? 0.6;
  const maxTokens = opts.maxTokens ?? 5000;
  const timeout = cfg.timeoutMs ?? 30000;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  const body: Record<string, unknown> = {
    model: cfg.model,
    messages: opts.messages,
    temperature,
    max_tokens: maxTokens,
    stream: true,
  };
  if (opts.thinking === false) {
    body.enable_thinking = false;
  } else if (opts.thinking === true) {
    body.enable_thinking = true;
    body.reasoning_effort = THINKING_LEVEL_EFFORT[opts.thinkingLevel ?? 1];
  }
  const attemptFx = (endpoint: string): Promise<Response> =>
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  try {
    let res = await attemptFx(chatEndpoint(cfg));
    if (!hasApiPathSegment(cfg.baseUrl) && !res.ok) {
      const fb = await attemptFx(`${trimSlash(cfg.baseUrl)}/chat/completions`);
      if ((fb.headers.get('content-type') ?? '').includes('json')) {
        res = fb;
      }
    }
    if (!res.ok) {
      throw new ChatError('http', `HTTP ${res.status}`, res.status);
    }
    if (!res.body) {
      throw new ChatError('empty', 'no response body');
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let full = '';
    let line = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      line += decoder.decode(value, { stream: true });
      let newline = line.indexOf('\n');
      while (newline >= 0) {
        const raw = line.slice(0, newline).replace(/\r$/, '');
        line = line.slice(newline + 1);
        if (raw.trim()) {
          const delta = extractDelta(raw);
          if (delta) {
            full += delta;
            onDelta(delta);
          }
        }
        newline = line.indexOf('\n');
      }
    }
    if (!full.trim()) {
      throw new ChatError('empty', 'empty assistant reply');
    }
    log.info('ai chat complete', { model: cfg.model, len: full.length });
    return { content: full };
  } catch (err) {
    if (err instanceof ChatError) throw err;
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ChatError('timeout', 'request timed out');
    }
    throw new ChatError('network', err instanceof Error ? err.message : 'network error');
  } finally {
    clearTimeout(timer);
  }
}

/** 内部：发起一次非流式 chat 请求。baseUrl 无 API 路径段时会自动回退 /chat/completions（一次） */
async function rawRequest(
  cfg: ChatConfig,
  messages: ChatMessage[],
  temperature: number,
  maxTokens: number,
  thinking?: boolean,
  thinkingLevel?: 0 | 1 | 2,
  signal?: AbortSignal,
): Promise<RequestResult> {
  const controller = new AbortController();
  const timeout = cfg.timeoutMs ?? 30000;
  const timer = setTimeout(() => controller.abort(), timeout);
  // 思考参数：thinking=false 时显式 enable_thinking:false 关闭推理（各兼容网关通用）；
  // thinking=true 时按等级映射 reasoning_effort，并保持 enable_thinking:true 防网关忽略。
  const body: Record<string, unknown> = {
    model: cfg.model,
    messages,
    temperature,
    max_tokens: maxTokens,
    stream: false,
  };
  if (thinking === false) {
    body.enable_thinking = false;
  } else if (thinking === true) {
    body.enable_thinking = true;
    body.reasoning_effort = THINKING_LEVEL_EFFORT[thinkingLevel ?? 1];
  }
  const attempt = async (endpoint: string): Promise<Response> =>
    fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${cfg.apiKey}`,
      },
      body: JSON.stringify(body),
      signal: signal ? AbortSignal.any([signal, controller.signal]) : controller.signal,
    });
  try {
    // 首次尝试 chatEndpoint；根路径/无路径段 baseUrl 若返回非 JSON（如网关管理后台 HTML），
    // 回退到 ${base}/chat/completions 再试一次（New API 根路径直挂 OpenAI 兼容接口的部署）。
    let res = await attempt(chatEndpoint(cfg));
    if (!hasApiPathSegment(cfg.baseUrl) && !res.ok) {
      const fallback = await attempt(`${trimSlash(cfg.baseUrl)}/chat/completions`);
      if ((fallback.headers.get('content-type') ?? '').includes('json')) {
        res = fallback;
      }
    }
    if (!res.ok) {
      return { ok: false, error: new ChatError('http', `HTTP ${res.status}`, res.status) };
    }
    let data: unknown;
    try {
      data = await res.json();
    } catch {
      return { ok: false, error: new ChatError('json', 'invalid JSON response') };
    }
    const content = extractContent(data);
    if (!content.trim()) {
      return { ok: false, error: new ChatError('empty', 'empty assistant reply') };
    }
    return { ok: true, content };
  } catch (err) {
    if (err instanceof ChatError) return { ok: false, error: err };
    if (err instanceof DOMException && err.name === 'AbortError') {
      return { ok: false, error: new ChatError('timeout', 'request timed out') };
    }
    return {
      ok: false,
      error: new ChatError('network', err instanceof Error ? err.message : 'network error'),
    };
  } finally {
    clearTimeout(timer);
  }
}

/** 发送一轮非流式 chat 补全，返回完整 assistant 文本（保留给测试连接/降级路径） */
export async function chatComplete(
  cfg: ChatConfig,
  opts: ChatCompleteOptions,
): Promise<ChatCompleteResult> {
  const temperature = opts.temperature ?? 0.6;
  const maxTokens = opts.maxTokens ?? 5000;
  const r = await rawRequest(cfg, opts.messages, temperature, maxTokens, opts.thinking, opts.thinkingLevel, opts.signal);
  if (!r.ok || r.content === undefined) {
    const err = r.error ?? new ChatError('network', 'request failed');
    log.warn('ai chat complete failed', { kind: err.kind, status: err.status });
    throw err;
  }
  log.info('ai chat complete', { model: cfg.model, len: r.content.length });
  return { content: r.content };
}

/** 测试连接：最小 chat 请求，不抛错，返回结果供 UI 展示 */
export async function testConnection(cfg: ChatConfig): Promise<{ ok: boolean; status?: number; message?: string }> {
  // 提示词明确要求直接作答：推理模型（如 deepseek 系列）会先输出 reasoning_content，
  // 若 max_tokens 过小，content 为空、reasoning 被截断，会误报"空回复"。
  // 用"只回复 OK"的指令 + 足够 max_tokens（5000），让 content 稳定产出。
  const r = await rawRequest(
    cfg,
    [{ role: 'user', content: 'Reply with exactly: OK' }],
    0,
    5000,
    false, // 测试连接不思考：最快、最省 token，且避免推理模型空 content 误判
  );
  if (r.ok) {
    log.info('ai test connection ok', { model: cfg.model });
    return { ok: true };
  }
  const err = r.error ?? new ChatError('network', 'connection failed');
  log.warn('ai test connection failed', { kind: err.kind, status: err.status });
  return { ok: false, status: err.status, message: err.message };
}
