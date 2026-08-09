/**
 * AI 对话管理器 —— 构建引导语、维护多轮对话上下文。
 *
 * 简易问答 AI 模式的对话核心：AI 扮演当前提问生物，用前后关联的对话引导玩家
 * 召唤物体（词汇仍是现有词典/题库）。本类只负责"生成说什么"，不参与判定
 * （判定仍由 QuizJudge 纯函数完成，判定结果经此处反馈给 AI）。
 *
 * 上下文结构：
 *  - system：角色（生物名）+ 语言 + 难度措辞 + 不剧透答案规则 + 当前题内部信息
 *  - opening：新题开场引导（清空历史后首条 user 消息）
 *  - respond：追加"玩家输入 + 判定结论"的结构化 user 消息，模型据此用
 *    correct（祝贺+引出下一题）/ wrong（结合 hint 二次引导）口吻回应
 *
 * 设计原则：纯逻辑、零 Phaser 依赖、可在 node 单测；历史有界（超
 * historyTurns 从头部裁断），答案不进入对话历史（只在 system 供模型避开）。
 */

import type { Question, DifficultyTier } from '@/core/types/question';
import type { DictEntry } from '@/core/types/dictionary';
import type { Lang } from '@/core/data/settings/SettingsStore';
import { loadSettings } from '@/core/data/settings/SettingsStore';
import { entryName, L, getLang } from '@/core/i18n/I18n';
import { chatComplete, chatCompleteStream, type ChatMessage, type StreamDelta } from './client';
import { normalizeParts, type AiItemSpec, type AiNormalPart, type AiShape } from './aiSpec';

export type { AiItemSpec, AiPart, AiShape } from './aiSpec';

/** 一轮 AI 对话的触发类型 */
export interface AiTurn {
  /** opening=新题开场；correct=答对祝贺+引出下一题；wrong=答错二次引导 */
  kind: 'opening' | 'correct' | 'wrong';
  /** 当前题目 */
  q: Question;
  /** 当前提问生物词条（AI 扮演的角色） */
  creature: DictEntry;
  /** 玩家本轮输入（opening 时为空） */
  playerText?: string;
}

/** AI 开放判定结果 */
export interface AiJudgeResult {
  /** correct=玩家物品满足需求；wrong=不满足 */
  verdict: 'correct' | 'wrong';
  /** 1~2 句回应（正确夸奖/错误二次引导） */
  reply: string;
}

/** AI 开放判定输入：当前需求 + 玩家召唤的物品 */
export interface AiJudgeTurn {
  /** 当前提问生物词条（AI 扮演的角色） */
  creature: DictEntry;
  /** 当前开放需求（AI 现场生成的题面） */
  need: string;
  /** 玩家物品名（当前语言） */
  itemName: string;
  /** 玩家物品描述（形容词 + 名词，供 AI 判断） */
  itemDesc: string;
}

export interface DirectorOptions {
  /** 历史保留轮数（每轮含 player+assistant 两条消息，实际保留 2N 条），默认 6 */
  historyTurns?: number;
  /** system prompt 中告知的难度档措辞 */
  tierWord?: 'basic' | 'medium' | 'hard';
}

/** 对话历史中的一条（不含 system） */
interface HistoryMessage {
  role: 'user' | 'assistant';
  content: string;
}

const DEFAULT_HISTORY_TURNS = 6;

/** 钳制思考等级到 0/1/2（应付旧存档脏数据） */
function clampThinkingLevel(v: number): 0 | 1 | 2 {
  return v === 0 || v === 1 || v === 2 ? v : 1;
}

export class AiDirector {
  private history: HistoryMessage[] = [];
  private readonly historyTurns: number;
  private readonly tierWord: 'basic' | 'medium' | 'hard';

  constructor(opts?: DirectorOptions) {
    this.historyTurns = opts?.historyTurns ?? DEFAULT_HISTORY_TURNS;
    this.tierWord = opts?.tierWord ?? 'basic';
  }

  /** 新题开场引导：清空历史，返回开场语并压入历史（流式，onDelta 上屏增量） */
  async opening(turn: AiTurn, onDelta?: StreamDelta): Promise<string> {
    this.history = [];
    const openingPrompt = this._openingPrompt();
    const text = await this._complete(
      [...this._system(turn), { role: 'user', content: openingPrompt }],
      onDelta,
    );
    this.history.push({ role: 'user', content: openingPrompt }, { role: 'assistant', content: text });
    return text;
  }

  /** 玩家提交后的回应：追加玩家输入与判定结论，返回回应并压入历史（流式，onDelta 上屏增量） */
  async respond(turn: AiTurn, onDelta?: StreamDelta): Promise<string> {
    const userMsg = this._respondPrompt(turn);
    const text = await this._complete(
      [...this._system(turn), ...this.history, { role: 'user', content: userMsg }],
      onDelta,
    );
    this.history.push({ role: 'user', content: userMsg }, { role: 'assistant', content: text });
    this._trim();
    return text;
  }

  /** 场景切题/重洗/退场时调用，清空历史 */
  reset(): void {
    this.history = [];
  }

  // ——— AI 生成物品开放问答 ———
  //
  // 与「AI 对话引导」完全独立：题目由 AI 现场生成（不点名答案），玩家可用任意
  // 物品（内置或非内置）回答，判定由 AI 开放判断。非内置输入先经 specOf 拿到
  // 视觉规格，再经渲染器程序化绘制。三者均不进入对话历史（开放模式无多轮上下文）。

  /** 生成开放需求：AI 扮演生物描述一个需求，不点名答案、不给清单（流式上屏） */
  async openQuestion(
    turn: { creature: DictEntry; previousNeeds?: string[]; tier?: DifficultyTier },
    onDelta?: StreamDelta,
  ): Promise<string> {
    const lang = getLang();
    const creatureName = entryName(turn.creature);
    const prev = turn.previousNeeds ?? [];
    const tier = turn.tier ?? 2;
    const sys = [
      `你是「${creatureName}」，一个 Scribblenauts 世界里的角色。`,
      '你正陪同玩家玩「简易问答」游戏：玩家会召唤物体来满足你的愿望。',
      `用${lang === 'zh' ? '中文' : 'English'}与玩家对话。`,
      '规则：',
      '1. 用第一人称、有角色个性的口吻说话。',
      `2. 描述一个具体的、玩家能用一件常见物品满足的需求。${this._needTierInstr(lang, tier)}`,
      '3. 绝不点名任何答案物品，也不列出候选清单——只描述需求本身和你的状态。',
      '4. 只输出这句需求台词本身，限 1~2 句（约 60 字以内），不要解释、不要加旁白。',
      '5. 每轮必须换一个不同的需求主题，不要与最近出过的需求重复。',
      ...(prev.length > 0
        ? [`最近已出过的需求（本次必须避开这些主题）：\n${prev.map((n) => `- ${n}`).join('\n')}`]
        : []),
    ].join('\n');
    // 需求生成需要多样性：用较高 temperature 避免每轮输出同一「典型」需求
    const text = await this._complete(
      [{ role: 'system', content: sys }, { role: 'user', content: '(请描述你的需求。)' }],
      onDelta,
      OPEN_QUESTION_TEMPERATURE,
    );
    return text;
  }

  /**
 * 开放需求措辞词汇等级约束（仅英文模式生效，中文不约束；各档均用自然友好的语气）。
 * 与 _tierDesc 同源：openQuestion 与对话引导对 AI 输出施加同一套词汇等级约束，
 * 两处措辞保持一致，避免同一档位在两条路径下要求不一致。
 */
  private _needTierInstr(lang: Lang, tier: DifficultyTier): string {
    if (lang !== 'en') return '';
    if (tier === 1) {
      return '描述时只使用不超过 CEFR A2 的简单英语词汇（如 cold、hot、hungry、thirsty、dark、rain、tired），句子要短，语气自然友好。';
    }
    if (tier === 3) {
      return '描述时可以使用不超过 CEFR C2 的丰富、准确的高级英语词汇，语气自然友好。';
    }
    return '描述时使用不超过 CEFR B2 的日常自然英语词汇，避免生僻词，语气自然友好。';
  }

  /** 非内置输入 → 视觉规格（非流式 JSON，temperature 低、关闭思考，保证稳定） */
  async specOf(text: string): Promise<AiItemSpec> {
    const sys = [
      '你是 Scribblenauts 的物品定义器。玩家输入一个不在内置词库中的物体名，',
      '你把它转成一份可渲染的视觉规格，只输出 JSON，不要任何其他文字。',
      '输出格式：',
      '{"zh":"中文名","en":"英文名","color":"#RRGGBB","w":24~80整数,"h":24~80整数,"parts":[矢量部件数组]}',
      '部件类型（数组顺序即绘制顺序）：',
      '- polygon：闭合多边形，points 为 [[x,y],...] 顶点数组，坐标 0~1 相对画布，中心≈(0.5,0.5)',
      '- ellipse：椭圆，字段 x,y,rx,ry（0~1 相对画布）',
      '- circle：圆，字段 x,y,r（0~1 相对画布）',
      '- line：线段，字段 x1,y1,x2,y2',
      '- feature：语义特征，字段 kind 与 x,y,size；kind ∈ {eye, wheel, mouth, highlight, antenna}',
      '全部坐标范围 0~1（可轻微超出 0~1 表达伸出的部件），四舍五入到 0.01。',
      '每个部件可带：',
      '- fill："#RRGGBB" 填充色（默认灰）',
      '- stroke："#RRGGBB" 描边色（默认 #1b2233）',
      '- strokeWidth：描边宽度（默认 3）',
      '- layer：0=背景 1=主体 2=前景（默认 1）',
      '- jitter：手绘抖动幅度（默认 0.6，仅 polygon 应用）',
      '构图要求：',
      '用 4~10 个部件组成有细节的涂鸦物体：主体 1~3 个 polygon 或 ellipse，',
      '加 2~4 个 feature（眼睛、轮子、嘴、高光等）提升可读性。',
      '眼睛/轮子/嘴一律用 feature 表示，不要尝试用手绘多边形画眼睛。',
      '颜色贴合物体：车配轮圈、机器人配天线与高光、生物配眼睛与嘴，深浅色对比明确。',
      'w/h 按物体长宽比例取 24~80 整数。',
      '若玩家输入明显不是物体（如纯动作、无意义词），也用各字段默认值返回，不要拒绝。',
    ].join('\n');
    const r = await this._completeJson(
      [{ role: 'system', content: sys }, { role: 'user', content: text }],
      { temperature: 0.2, maxTokens: 700, thinking: false },
    );
    return normalizeSpec(r);
  }

  /** 开放判定：AI 判断玩家物品是否满足需求（非流式 JSON） */
  async judge(turn: AiJudgeTurn): Promise<AiJudgeResult> {
    const lang = getLang();
    const creatureName = entryName(turn.creature);
    const sys = [
      `你是「${creatureName}」，一个 Scribblenauts 世界里的角色。`,
      `用${lang === 'zh' ? '中文' : 'English'}回应，只输出 JSON，不要任何其他文字。`,
      '玩家刚刚召唤了一件物品来回应你的需求。判断它是否合理满足需求。',
      `输出格式：{"verdict":"correct"或"wrong","reply":"1~2句回应"}`,
      'correct：物品显著满足需求——以角色口吻简短夸奖，并自然地说「下一题马上开始」。',
      'wrong：物品不满足需求——用一句不剧透答案的二次引导（提示方向、鼓励换一个），玩家可再试。',
      '合理放宽：只要物品能在情理上帮到你（哪怕不是最标准），都应判 correct。',
    ].join('\n');
    const user = [
      `我的需求：${turn.need}`,
      `玩家召唤了：${turn.itemName}`,
      `物品描述：${turn.itemDesc}`,
    ].join('\n');
    const r = await this._completeJson(
      [{ role: 'system', content: sys }, { role: 'user', content: user }],
      { temperature: 0.2, maxTokens: 300, thinking: false },
    );
    const verdict = r.verdict === 'correct' ? 'correct' : 'wrong';
    return { verdict, reply: typeof r.reply === 'string' ? r.reply : '' };
  }

  /** 内部：非流式 JSON 请求（关闭思考，temperature 低），解析失败抛 ChatError('json') */
  private async _completeJson(
    messages: ChatMessage[],
    opts: { temperature?: number; maxTokens?: number; thinking?: boolean },
  ): Promise<Record<string, unknown>> {
    const s = loadSettings();
    const r = await chatComplete(
      { baseUrl: s.aiBaseUrl, apiKey: s.aiApiKey, model: s.aiModel },
      {
        messages,
        temperature: opts.temperature ?? 0.2,
        maxTokens: opts.maxTokens ?? 300,
        thinking: opts.thinking ?? false,
      },
    );
    const parsed = parseJsonLoose(r.content);
    if (!parsed || typeof parsed !== 'object') {
      throw new Error('AI JSON 解析失败');
    }
    return parsed as Record<string, unknown>;
  }

  /** 内部：组装 messages 后调用流式 client（配置从设置读取，AI 开启时必已配置） */
  private async _complete(
    messages: ChatMessage[],
    onDelta?: StreamDelta,
    temperature?: number,
  ): Promise<string> {
    const s = loadSettings();
    const r = await chatCompleteStream(
      { baseUrl: s.aiBaseUrl, apiKey: s.aiApiKey, model: s.aiModel },
      {
        messages,
        temperature,
        thinking: s.aiThinking,
        thinkingLevel: clampThinkingLevel(s.aiThinkingLevel),
      },
      onDelta ?? (() => {}),
    );
    return r.content;
  }

  /** system prompt：角色、语言、难度措辞、不剧透与内部答案信息 */
  private _system(turn: AiTurn): ChatMessage[] {
    const lang = getLang();
    const creatureName = entryName(turn.creature);
    const q = turn.q;
    const answer = q.answers && q.answers.length > 0
      ? 'any-of'
      : `${q.typeId ?? ''}${q.adjectives && q.adjectives.length > 0 ? ' + ' + q.adjectives.join(',') : ''}`;
    const sys = [
      `你是「${creatureName}」，一个 Scribblenauts 世界里的角色。`,
      '你正陪同玩家玩「简易问答」游戏：玩家会召唤物体来满足你表达的愿望。',
      '规则：',
      '1. 用第一人称、有角色个性的口吻说话',
      `（${this._tierDesc(lang)}）。`,
      `2. 用${lang === 'zh' ? '中文' : 'English'}与玩家对话。`,
      '3. 绝不直接说出答案词条或答案的形容词组合，只描述其功能/外观/用途来引导。',
      '4. 每次回复限 1~2 句（约 60 字以内）。',
      '5. 你的目标是引导玩家在现有词汇表内召唤出正确物体。',
      '当前题目（内部信息，不要逐字复述题面）：',
      `prompt: ${L(q.prompt)}`,
      `hint: ${q.hint ? L(q.hint) : ''}`,
      `answer: ${answer}`,
      '别把上方「answer」字段透露给玩家。',
    ].join('\n');
    return [{ role: 'system', content: sys }];
  }

  /**
   * 词汇等级约束（仅英文模式生效，中文不约束）：要求 AI 回复只用不超过当前档位
   * 对应 CEFR 等级的词汇——基础档限于 A1~A2，进阶档限于 B1~B2，大师档限于 C1~C2。
   * 语气不随难度变化（无论哪档都用自然、友好的口语）。
   *
   * 与 _needTierInstr 同源：openQuestion 与对话引导对 AI 输出施加同一套词汇等级约束，
   * 两处措辞保持一致，避免同一档位在两条路径下要求不一致。
   */
  private _tierDesc(lang: Lang): string {
    if (lang === 'zh') return '自然、友好的口语';
    if (this.tierWord === 'basic') {
      return 'use only easy English words up to CEFR A2 (basic everyday words like happy, hungry, big, small, blue, apple; short simple sentences), with a natural and friendly tone';
    }
    if (this.tierWord === 'hard') {
      return 'use only English words up to CEFR C2 (you may use rich, precise and advanced vocabulary), with a natural and friendly tone';
    }
    return 'use only everyday English words up to CEFR B2 (natural common words, avoid obscure or technical terms), with a natural and friendly tone';
  }

  /** 开场 user 消息 */
  private _openingPrompt(): string {
    return getLang() === 'zh'
      ? '（新的一题，请用你的口吻开场，唤起玩家注意并温和地提出你的愿望/需求，不要逐字复述上方 prompt，也不要说出答案。）'
      : '(A new question. Open in your own voice — get the player\'s attention and gently state your wish or need. Do not repeat the prompt above verbatim, and never reveal the answer.)';
  }

  /** respond 的 user 消息：玩家输入 + 判定结论 */
  private _respondPrompt(turn: AiTurn): string {
    const player = turn.playerText ?? '';
    const zh = turn.kind === 'correct';
    if (zh) {
      return `玩家召唤了「${player}」。判定：玩家召唤正确。简短地夸奖 TA，并自然地引出「下一题即将开始」的期待感（不要复述题面，下一题开场由下一个指令负责）。`;
    }
    return `玩家召唤了「${player}」。判定：玩家召唤不正确。结合上方 hint 描述的功能/用途，用一句不剧透答案的二次引导（提示某个特征、缩小范围，或鼓励换个词试试）。`;
  }

  /** 历史超限时从头部裁掉一轮（2 条），保证上下文有界 */
  private _trim(): void {
    const max = this.historyTurns * 2;
    while (this.history.length > max) {
      this.history.splice(0, 2);
    }
  }
}

/** 开放需求生成温度：高于对话默认温度，为需求主题多样性留出采样空间 */
const OPEN_QUESTION_TEMPERATURE = 1.0;

/**
 * 从模型输出中尽量宽松地解析 JSON：剥离代码围栏、截取首个平衡的 {…}。
 * 模型偶尔会输出 ```json 围栏或前后说明文字，直接 JSON.parse 会失败。
 */
export function parseJsonLoose(text: string): unknown {
  const cleaned = text.replace(/```(?:json)?/gi, '').trim();
  const start = cleaned.indexOf('{');
  if (start < 0) return undefined;
  let depth = 0;
  let inString = false;
  let escape = false;
  for (let i = start; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (inString) {
      if (escape) escape = false;
      else if (ch === '\\') escape = true;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === '{') depth++;
    else if (ch === '}') {
      depth--;
      if (depth === 0) {
        try {
          return JSON.parse(cleaned.slice(start, i + 1));
        } catch {
          return undefined;
        }
      }
    }
  }
  return undefined;
}

/** 规范化 AI 返回的规格：字段类型/范围校正，非法值回退安全默认 */
function normalizeSpec(raw: Record<string, unknown>): AiItemSpec {
  const lang = getLang();
  const color = typeof raw.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#8b94a8';
  const parts = normalizeParts(raw.parts);
  // parts 为空时兜底绘制类型：按 body 主色画实心形状；否则取最高频部件类型便于调试
  const shape = parts.length === 0 ? 'box' : dominantShape(parts);
  const w = clampDim(raw.w, 64);
  const h = clampDim(raw.h, 64);
  return {
    zh: typeof raw.zh === 'string' && raw.zh ? raw.zh : (lang === 'zh' ? '神秘物品' : 'Mystery item'),
    en: typeof raw.en === 'string' && raw.en ? raw.en : (lang === 'zh' ? 'Mystery item' : 'Mystery item'),
    color,
    shape,
    w,
    h,
    parts,
  };
}

/** parts 中最高频部件类型（作为兜底绘制形状的提示，非渲染分派依据） */
function dominantShape(parts: AiNormalPart[]): AiShape {
  const counts: Record<string, number> = {};
  for (const p of parts) counts[p.type] = (counts[p.type] ?? 0) + 1;
  const top = (Object.entries(counts) as [string, number][]).sort((a, b) => b[1] - a[1])[0]?.[0];
  switch (top) {
    case 'circle': return 'circle';
    case 'ellipse': return 'circle';
    case 'feature': {
      const kind = parts.find((p) => p.kind)?.kind;
      return kind === 'wheel' ? 'circle' : 'box';
    }
    default: return 'box';
  }
}

/** 钳制尺寸到 24~80，非法值回退默认 */
function clampDim(v: unknown, def: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return def;
  return Math.max(24, Math.min(80, Math.round(v)));
}