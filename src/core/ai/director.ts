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

import type { Question } from '@/core/types/question';
import type { DictEntry } from '@/core/types/dictionary';
import type { Lang } from '@/core/data/settings/SettingsStore';
import { loadSettings } from '@/core/data/settings/SettingsStore';
import { entryName, L, getLang } from '@/core/i18n/I18n';
import { chatCompleteStream, type ChatMessage, type StreamDelta } from './client';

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

  /** 内部：组装 messages 后调用流式 client（配置从设置读取，AI 开启时必已配置） */
  private async _complete(messages: ChatMessage[], onDelta?: StreamDelta): Promise<string> {
    const s = loadSettings();
    const r = await chatCompleteStream(
      { baseUrl: s.aiBaseUrl, apiKey: s.aiApiKey, model: s.aiModel },
      {
        messages,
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
      '1. 用第一人称、有角色个性的口吻说话，整体语气贴合难度档',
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

  /** 难度档措辞（本地化） */
  private _tierDesc(lang: Lang): string {
    if (this.tierWord === 'basic') {
      return lang === 'zh' ? '简单短句，用词基础' : 'simple short sentences';
    }
    if (this.tierWord === 'hard') {
      return lang === 'zh' ? '描述丰富、有画面感' : 'rich, vivid descriptions';
    }
    return lang === 'zh' ? '日常自然、亲切' : 'natural and friendly';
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