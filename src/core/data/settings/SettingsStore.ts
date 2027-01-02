/**
 * 设置持久化 —— localStorage 封装。
 *
 * 集中管理音频音量与静音偏好，作为 SettingsScene 的单一写入源（DRY），
 * 消除 MusicDirector 旧实现自管 `scribblenauts.music.muted` 的散落逻辑。
 * 缺失或解析失败回退默认值，隐私模式等 localStorage 不可用时静默不报错。
 */

/** 界面语言：中文 / 英文（数据层词典/题库本就双语，运行期按此切换展示） */
export type Lang = 'zh' | 'en';

/** 屏幕方向偏好：auto=跟随设备，landscape=锁定横屏 */
export type OrientationPref = 'auto' | 'landscape';
/** 触屏控制：auto=触屏设备自动显示，on=强制显示，off=强制隐藏 */
export type TouchControlsPref = 'auto' | 'on' | 'off';

/** 设置数据 */
export interface SettingsData {
  /** 界面语言（UI 文案 + 词典/题库展示语言） */
  language: Lang;
  /** 音乐音量 0..1 */
  musicVolume: number;
  /** 音效音量 0..1 */
  sfxVolume: number;
  /** 主静音（同时控制音乐与音效） */
  muted: boolean;
  /** 屏幕方向偏好 */
  orientation: OrientationPref;
  /** 触屏虚拟控制显隐 */
  touchControls: TouchControlsPref;
  /** 过滤 A1 基础题：开启后排除答案全为 CEFR A1 级词汇的题目（默认开启） */
  filterBasicQuestions: boolean;
  /** 简易问答模式历史最高分（累计答对题数） */
  quizHighScore: number;
  /** AI 对话引导开关（简易问答模式，默认关闭） */
  aiEnabled: boolean;
  /** 使用 AI 生成物品开关：开启后简易问答题目由 AI 动态生成、判定开放、非内置物品由 AI 生成（默认关闭） */
  aiGenerate: boolean;
  /** OpenAI 兼容 API Base URL */
  aiBaseUrl: string;
  /** API Key（仅保存在本机浏览器） */
  aiApiKey: string;
  /** 模型名 */
  aiModel: string;
  /** AI 思考开关：是否启用模型推理（默认关闭） */
  aiThinking: boolean;
  /** AI 思考等级（0~2，对应 low/medium/high，默认中等=1） */
  aiThinkingLevel: number;
}

const KEY = 'scribblenauts.settings';

const DEFAULTS: SettingsData = {
  language: 'zh',
  musicVolume: 0.35,
  sfxVolume: 0.3,
  muted: false,
  orientation: 'auto',
  touchControls: 'auto',
  filterBasicQuestions: true,
  quizHighScore: 0,
  aiEnabled: false,
  aiGenerate: false,
  aiBaseUrl: '',
  aiApiKey: '',
  aiModel: '',
  aiThinking: false,
  aiThinkingLevel: 1,
};

/** 读取设置，缺失/解析失败/环境不可用回退 DEFAULTS */
export function loadSettings(): SettingsData {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<SettingsData>;
    return {
      language: normalizeLanguage(parsed.language),
      musicVolume: clamp(parsed.musicVolume ?? DEFAULTS.musicVolume),
      sfxVolume: clamp(parsed.sfxVolume ?? DEFAULTS.sfxVolume),
      muted: Boolean(parsed.muted ?? DEFAULTS.muted),
      orientation: normalizeOrientation(parsed.orientation),
      touchControls: normalizeTouchControls(parsed.touchControls),
      filterBasicQuestions: normalizeBoolean(parsed.filterBasicQuestions, DEFAULTS.filterBasicQuestions),
      quizHighScore: normalizeHighScore(parsed.quizHighScore),
      aiEnabled: normalizeBoolean(parsed.aiEnabled, DEFAULTS.aiEnabled),
      aiGenerate: normalizeBoolean(parsed.aiGenerate, DEFAULTS.aiGenerate),
      aiBaseUrl: normalizeString(parsed.aiBaseUrl, DEFAULTS.aiBaseUrl),
      aiApiKey: normalizeString(parsed.aiApiKey, DEFAULTS.aiApiKey),
      aiModel: normalizeString(parsed.aiModel, DEFAULTS.aiModel),
      aiThinking: normalizeBoolean(parsed.aiThinking, DEFAULTS.aiThinking),
      aiThinkingLevel: normalizeTierNumber(parsed.aiThinkingLevel, DEFAULTS.aiThinkingLevel),
    };
  } catch {
    // localStorage 不可用（隐私模式等）或 JSON 解析失败
    return { ...DEFAULTS };
  }
}

/** 持久化设置，环境不可用时静默忽略 */
export function saveSettings(data: SettingsData): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // 忽略写入失败
  }
}

/** 钳制音量到 0..1 */
function clamp(v: number): number {
  if (typeof v !== 'number' || Number.isNaN(v)) return DEFAULTS.musicVolume;
  return Math.max(0, Math.min(1, v));
}

/** 规范化语言偏好，非法值回退默认中文 */
function normalizeLanguage(v: unknown): Lang {
  return v === 'en' ? 'en' : 'zh';
}

/** 规范化方向偏好，非法值回退默认 */
function normalizeOrientation(v: unknown): OrientationPref {
  return v === 'landscape' ? 'landscape' : 'auto';
}

/** 规范化触屏控制偏好，非法值回退默认 */
function normalizeTouchControls(v: unknown): TouchControlsPref {
  return v === 'on' || v === 'off' ? v : 'auto';
}

/** 规范化布尔偏好，非布尔值回退默认 */
function normalizeBoolean(v: unknown, def: boolean): boolean {
  return typeof v === 'boolean' ? v : def;
}

/** 规范化字符串偏好，非字符串回退默认 */
function normalizeString(v: unknown, def: string): string {
  return typeof v === 'string' ? v : def;
}

/** 规范化三档整数（0/1/2），非法值回退默认 */
function normalizeTierNumber(v: unknown, def: number): number {
  return v === 0 || v === 1 || v === 2 ? v : def;
}

/** 规范化最高分，非负整数，非法值回退 0 */
function normalizeHighScore(v: unknown): number {
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? Math.floor(v) : 0;
}
