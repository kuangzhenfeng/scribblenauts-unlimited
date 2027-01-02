/**
 * 简易问答场景 —— 面向手机优先、兼顾桌面端的纸片自然情境与笔记本输入玩法。
 *
 * 四层布局（透明顶栏 / 文字任务条 / 自然情境 / 笔记本输入台）：
 *  - QuizTopBar：返回 + 回合/得分/连胜状态 + 设置与换题
 *  - QuizQuestionCard：纯文字题面与提示，使用简易模式专属横幅
 *  - 画布：响应式纸片背景 + 提问生物 + 生成物品视觉交互（趣味内核）
 *  - QuizKeyboard：候选补全与定制键盘
 *
 * 与 WorldScene 的差异：无玩家/NPC 对话/规则引擎/行为系统/MousePicker/
 * TouchControls，只保留物理/生成/渲染/环境/动效的最小子集 + 问答循环。
 * 答案判定用 QuizJudge（闭集匹配纯函数），回合管理用 QuizRoundPicker。
 * 难度切换：在任务卡内切换等级档/词频标准与基础/进阶/大师档位，即时重建题池。
 * 暂停：ESC 返回标题页（简易模式无复杂暂停态，直接退出）。
 */

import Phaser from 'phaser';
import { Theatre } from '@/engine/theatre/Theatre';
import { loadSceneArt } from '@/engine/render/renderers';
import { Stage } from '@/engine/theatre/Stage';
import { EntityManager } from '@/game/EntityManager';
import { TagIndex } from '@/core/rules/TagIndex';
import { Spawner } from '@/game/Spawner';
import type { Physics } from '@/engine/physics/Physics';
import { Camera } from '@/engine/render/Camera';
import { createEntityGraphics, syncGraphics } from '@/engine/render/EntityGraphics';
import { hexToNum } from '@/engine/render/VectorDraw';
import { QuizKeyboard } from '@/ui/QuizKeyboard';
import { QuizHud } from '@/ui/QuizHud';
import { QuizTopBar } from '@/ui/QuizTopBar';
import { QuizQuestionCard } from '@/ui/QuizQuestionCard';
import { QUIZ_BG_TOP, QUIZ_BG_BOTTOM } from '@/ui/quizStyle';
import { QuizRoundPicker } from '@/game/QuizRoundPicker';
import { checkAnswer } from '@/game/QuizJudge';
import { SaveStore } from '@/core/data/save/SaveStore';
import { loadSettings, saveSettings } from '@/core/data/settings/SettingsStore';
import { getEntry } from '@/core/data/dictionary/Dictionary';
import { FxParticles } from '@/fx/Particles';
import { FxFilters } from '@/fx/Filters';
import { SpawnFx } from '@/fx/SpawnFx';
import { ensureParticleTextures } from '@/fx/particleTexture';
import { music } from '@/audio/MusicDirector';
import { sfx } from '@/audio/SoundEffects';
import { L, t, entryName, getLang, type Lang } from '@/core/i18n/I18n';
import type { GameEntity } from '@/game/Entity';
import type { ParseCandidate } from '@/core/lex/InputParser';
import { parse } from '@/core/lex/InputParser';
import type { Question, DifficultyTier, DifficultyStandard } from '@/core/types/question';
import { log } from '@/util/log';
import { generateSeed, hashString, mulberry32 } from '@/util/rng';
import { AiDirector, type AiItemSpec } from '@/core/ai/director';
import type { DictEntry } from '@/core/types/dictionary';
import { getAdjective } from '@/core/data/dictionary/adjectives';

/** 为每次进入简易模式创建独立会话种子，避免复用存档中的上一轮题序。 */
export function createQuizSessionSeed(previousSeed: string): string {
  const seed = generateSeed();
  return seed === previousSeed ? `${seed}-quiz` : seed;
}

/** 提问生物站立位置（世界坐标，上屏中央偏上） */
const CREATURE_X = 0;
const CREATURE_Y = 320;

/** 物品生成垂直偏移（生物前方下方） */
const SPAWN_OFFSET_Y = -40;
/** 物品生成水平随机范围（以生物为中心 ±N，中央附近散落，避免堆叠同一点） */
const SPAWN_RANDOM_RANGE = 120;

/** 答对后切题延迟（ms），给动效与提示留时间 */
const NEXT_DELAY = 1200;

/** AI 模式答对后等待 AI 祝贺的最大时长（ms），超时强制切题，避免卡死 */
const AI_WAIT_MS = 3500;

/** 最近开放需求去重窗口长度（超出则从头部弹出） */
const MAX_RECENT_OPEN_NEEDS = 6;

/** 难度档 → AI 措辞档（system prompt 提示用词） */
function tierToAiWord(tier: DifficultyTier): 'basic' | 'medium' | 'hard' {
  if (tier === 1) return 'basic';
  if (tier === 3) return 'hard';
  return 'medium';
}

/** AI 物品规格名：按当前语言取中文/英文名（renderer 渲染用名，判定用双语描述） */
function specZh(spec: AiItemSpec): string {
  return getLang() === 'zh' ? spec.zh : spec.en;
}

/**
 * 无物理占位 body 工厂 —— 简易模式不实例化 Matter Physics，生物与物品为纯视觉 sprite。
 *
 * Spawner 与主游戏共享、硬依赖 Physics 接口（createBody/attachBody/bindEntity）。
 * 此处注入一个满足该接口子集的轻量对象：createBody 返回纯数据占位 body（形如
 * `{position:{x,y},angle:0,id}`），attachBody/bindEntity 为 no-op。
 * GameEntity 的 bodyPositionX/Y/bodyAngle getter 读占位 body 的 position 正常工作，
 * EntityGraphics/SpawnFx 只经 getter 取位，不直接碰 Physics API，渲染与动效完全正常。
 * 不污染主游戏 Physics 类（仅简易模式用，剃刀原则：最小薄封装，不新增适配器类）。
 */
function createNoPhysicsStub(): Physics {
  let bodyId = 100000;
  const stub = {
    createBody: (_spec: unknown, _size: unknown, x: number, y: number) =>
      ({ position: { x, y }, angle: 0, id: ++bodyId }),
    attachBody: () => {},
    bindEntity: () => {},
    removeBody: () => {},
    createStaticRect: () => ({}),
  };
  return stub as unknown as Physics;
}

export class QuizScene extends Phaser.Scene {
  private entities!: EntityManager;
  private stage?: Stage;
  private tagIndex!: TagIndex;
  private spawner!: Spawner;
  private camera!: Camera;
  private topBar!: QuizTopBar;
  private questionCard!: QuizQuestionCard;
  private hud!: QuizHud;
  private keyboard!: QuizKeyboard;
  private fxFx!: FxFilters;
  private fxParticles!: FxParticles;
  private spawnFx!: SpawnFx;
  private roundPicker!: QuizRoundPicker;
  /** 固定屏响应式自然情境背景；纹理缺失时保留天空到草地的渐变回退。 */
  private backgroundImage: Phaser.GameObjects.Image | undefined;
  /** 生成位置随机数（种子 RNG，与题序 RNG 解耦：仅用于物品落点扰动） */
  private spawnRng!: () => number;
  /** 生物 idle 呼吸 tween 引用（切题时销毁重建） */
  private creatureIdleTween: Phaser.Tweens.Tween | undefined;
  private ready = false;
  private paused = false;
  /** 当前提问生物实体 */
  private creatureEntity: GameEntity | undefined;
  /** 当前题 */
  private currentQuestion: Question | undefined;
  /** 当前难度档位（随任务卡切换变化） */
  private tier!: DifficultyTier;
  /** 当前难度标准（随任务卡切换变化） */
  private standard!: DifficultyStandard;
  /** 本次简易模式会话种子（难度切换时重建题池用） */
  private questionSeed!: string;
  /** 显式重置种子后重启场景时复用，避免一次进入生成两次种子 */
  private pendingQuestionSeed: string | undefined;
  /** resize 节流 */
  private resizeTimer: number | undefined;
  /** 问答场景覆盖画布底色，退出时恢复其他场景的默认底色。 */
  private previousCanvasBackground = '';
  /** AI 对话引导是否开启（跟随设置） */
  private aiEnabled = false;
  /** 使用 AI 生成物品是否开启（跟随设置，独立于 aiEnabled） */
  private aiGenerateEnabled = false;
  /** AI 对话管理器（未开启为 undefined） */
  private aiDirector: AiDirector | undefined;
  /** AI 请求竞态令牌：切题/重洗/退场递增，过期响应据此丢弃 */
  private aiTurnSeq = 0;
  /** 在途 AI 请求的 abort 控制器（切题/退场时中止网络） */
  private aiAbort: AbortController | undefined;
  /** 当前提问生物词条（AI 扮演的角色） */
  private currentCreature: DictEntry | undefined;
  /** 答对后 AI 祝贺的兜底切题 timer（AI 提前返回则清除） */
  private aiCorrectTimer: number | undefined;
  /** 当前开放需求文本（AI 生成物品模式，判断题面） */
  private currentOpenNeed: string | undefined;
  /** 最近开放需求（去重避免 AI 每轮出同一需求，最多保留 6 条） */
  private recentOpenNeeds: string[] = [];

  constructor() {
    super({ key: 'QuizScene' });
  }

  async create(): Promise<void> {
    // Phaser 复用场景实例，构造函数字段初始化不会再次执行；
    // 重新进入时必须重置运行期状态（否则上次残留的 paused=true 会使返回按钮失效）
    this.ready = false;
    this.paused = false;
    this.aiEnabled = loadSettings().aiEnabled;
    this.aiGenerateEnabled = loadSettings().aiGenerate;
    this.aiDirector = undefined;
    this.aiTurnSeq = 0;
    this.aiCorrectTimer = undefined;
    this.currentOpenNeed = undefined;
    this.recentOpenNeeds = [];
    // Phaser 4 不自动调用 scene.shutdown()，须显式绑到 SHUTDOWN 事件，
    // 否则切场景时 DOM 浮层（顶栏/任务卡/键盘/HUD）残留不清理（对齐 Phaser 生命周期标准用法）
    this.events.once('shutdown', this.shutdown, this);
    QuizHud.injectStyle();
    this.entities = new EntityManager();
    const entities = this.entities;
    const theatre = await Theatre.open(this, true);
    if (!this.sys.isActive() || entities !== this.entities) return;
    await loadSceneArt(this, theatre?.models);
    if (!this.sys.isActive() || entities !== this.entities) return;
    this.stage = theatre && new Stage(theatre, entities);
    this.tagIndex = new TagIndex();
    this.camera = new Camera(this.cameras.main);

    // 无物理模式：注入占位 stub 替代真实 Physics，生物/物品为纯视觉 sprite（无 Matter body）
    this.spawner = new Spawner(
      this,
      this.entities,
      createNoPhysicsStub(),
      this.tagIndex,
      (_scene, e) => this.stage?.anchor(e) ?? createEntityGraphics(this, e),
      () => this.time.now,
    );

    // 从存档读取难度；简易模式每次进入使用新的会话种子，不改全局存档种子。
    const save = new SaveStore();
    const saveData = await save.load();
    this.tier = saveData.difficultySetting.tier;
    this.standard = saveData.difficultySetting.standard;
    this.questionSeed = this.pendingQuestionSeed ?? createQuizSessionSeed(saveData.questionSeed);
    this.pendingQuestionSeed = undefined;
    this.roundPicker = new QuizRoundPicker(this.tier, this.standard, this.questionSeed, loadSettings().filterBasicQuestions);
    // AI 开启时创建对话管理器（难度档措辞随当前档位；开放问答复用同一管理器）
    if (this.aiEnabled || this.aiGenerateEnabled) {
      this.aiDirector = new AiDirector({ tierWord: tierToAiWord(this.tier) });
    }
    // 物品落点 RNG：以 questionSeed 派生独立子流，与题序 RNG 解耦（同 seed 同落点序列）
    this.spawnRng = mulberry32(hashString(`quiz-spawn:${this.questionSeed}`));

    this.previousCanvasBackground = this.game.canvas.style.backgroundColor;
    if (!this.stage) {
      this.cameras.main.setBackgroundColor(QUIZ_BG_TOP);
      this.game.canvas.style.backgroundColor = QUIZ_BG_TOP;
      this._buildCanvasBackground();
    }
    // 固定背景覆盖全屏，键盘只遮挡低信息草地，不改变题面和实体的语义位置。
    this.camera.clampTo = undefined;
    music.start('quiz');

    // 视觉增强：保留粒子与生成动效（趣味性来源），跳过纸感氛围滤镜（学习软件要真实色彩）
    ensureParticleTextures(this);
    this.fxParticles = new FxParticles(this);
    this.fxFx = new FxFilters(this, this.cameras.main);
    this.spawnFx = new SpawnFx(this, this.fxParticles, this.camera);

    // UI 浮层：顶栏 / 任务卡 / toast
    this.topBar = new QuizTopBar(this.tier, this.standard, {
      onBack: () => this._backToTitle(),
      onReshuffle: () => this._reshuffle(),
      onDifficulty: (tier, standard) => this._onDifficulty(tier, standard),
      onLanguage: (lang) => this._onLanguage(lang),
      onSeedReset: () => this._resetQuestionSeed(),
      onFilterBasicChange: (next) => this._onFilterBasicChange(next),
      onAiToggle: (next) => this._onAiToggle(next),
      onAiGenerateToggle: (next) => this._onAiGenerateToggle(next),
    });
    this.topBar.render(0, 0, 0);
    this.questionCard = new QuizQuestionCard();
    this.hud = new QuizHud();

    // 定制键盘
    this.keyboard = new QuizKeyboard({
      onPick: (fullText) => this._onPick(fullText),
    });

    // 订阅 resize：重算相机视口（视口 = 窗口高 - 顶栏 - 任务卡 - 键盘）
    this.scale.on('resize', this.onStageResize, this);

    this.ready = true;
    // 顶栏/任务卡/键盘已挂载，立即钉位任务卡并应用视口（顶栏高度可同步测得）
    this._applyViewport();
    // 出第一题
    this._nextQuestion();
    log.info('QuizScene.create done', { tier: this.tier, standard: this.standard, poolSize: this.roundPicker.hasQuestion });
  }

  private onStageResize() {
    if (this.resizeTimer !== undefined) window.clearTimeout(this.resizeTimer);
    this.resizeTimer = window.setTimeout(() => {
      this._applyViewport();
      this.fxFx.resize();
    }, 80);
  }

  update(_time: number, deltaMs: number): void {
    if (!this.ready || this.paused) return;
    const dt = Math.min(deltaMs, 50);
    void dt;
    // 无物理：不步进 Matter（未实例化）；仅渲染同步与 FX
    this.fxFx.update(deltaMs);
    // 渲染同步
    for (const e of this.entities.all()) {
      const ge = e as GameEntity;
      ge.state.animTime += deltaMs;
      if (!(ge.gameObject instanceof Phaser.GameObjects.Zone)) syncGraphics(ge);
    }
  }

  /**
   * 应用画布视口：情境从透明顶栏下方开始，文字任务条固定在情境上沿；
   * 输入台像主世界 Notebook 一样覆盖在情境下方，背景继续延伸到屏幕底部。
   */
  private _applyViewport(): void {
    const cam = this.cameras.main;
    const totalH = this.scale.height;
    const topH = this.topBar?.getHeight() ?? 0;
    // 任务卡为 position:fixed 但不自带 top，须按顶栏实测高度钉位，否则落入文档流末尾
    this.questionCard?.setTop(topH);
    const cardH = this.questionCard?.getHeight() ?? 0;
    // 竖屏时题面悬浮在情境上方；横屏优先让输入台贴底，只有空间不足时才改为从题面下方滚动。
    const sceneTop = topH;
    const keyboardTop = topH + cardH;
    const landscape = this.scale.width > totalH;
    this.keyboard?.setLandscapeTop(undefined);
    const naturalKeyboardHeight = this.keyboard?.getHeight() ?? 0;
    const naturalKeyboardTop = totalH - naturalKeyboardHeight;
    const stageWidth = this.keyboard.stageWidth;
    const split = stageWidth < this.scale.width;
    if (split) {
      this.keyboard.setLandscapeTop(topH + 10);
    } else if (landscape && naturalKeyboardTop < keyboardTop + 6) {
      this.keyboard?.setLandscapeTop(keyboardTop + 6);
    }
    const kbH = split ? 0 : this.keyboard.getHeight();
    const sceneBottom = Math.max(sceneTop, totalH - kbH);
    const feedbackHeight = 48;
    const feedbackMaxTop = sceneBottom - feedbackHeight - 8;
    const feedbackTop = Math.max(sceneTop + 8, Math.min(keyboardTop + 12, feedbackMaxTop));
    this.hud?.setTop(feedbackTop);
    // 主相机必须覆盖整个画布；如果从顶栏下方开始，视口外会显示全局深色清屏色，
    // 透明顶栏就会落在黑边上而不是自然背景上。题面、顶栏和输入台均为 DOM 浮层，
    // 世界内容可以自然地绘制到它们下方。
    const viewH = totalH;
    cam.setViewport(0, 0, this.scale.width, viewH);
    // 背景独立覆盖整个浏览器画布，透明顶栏上方也必须显示同一张插画。
    if (!this.stage) this._coverBackground(cam.x, cam.y);
    // 把提问生物放在上半屏安全区：题面结束后留出少量呼吸空间，同时避开任意高度的输入台。
    // 背景下半屏没有关键装饰，因此窄屏裁切时只会牺牲草地纹理，不会截断情境信息。
    const focusMin = Math.max(sceneTop + 148, keyboardTop + 28);
    const focusMax = sceneBottom - 88;
    const idealFocusY = sceneTop + viewH * 0.4;
    // 极端窄屏下题卡与键盘可能压缩到没有完整安全区，此时优先保持生物可见，交给键盘内部滚动避让题面。
    const focusScreenY = focusMax >= focusMin
      ? Math.min(focusMax, Math.max(focusMin, idealFocusY))
      : Math.max(sceneTop + 148, Math.min(sceneBottom - 48, idealFocusY));
    const available = sceneBottom - keyboardTop;
    const center = this.stage ? keyboardTop + Math.max(18, available * 0.51) : focusScreenY;
    this.stage?.arrangeQuiz(CREATURE_X, CREATURE_Y, available, stageWidth);
    const focusWorldY = CREATURE_Y + (viewH / 2 - center);
    this.camera.snapTo(CREATURE_X + (this.scale.width - stageWidth) / 2, focusWorldY);
  }

  /**
   * 自然情境背景：固定屏纸片插画作为独立模式的识别锚点，纹理缺失时退回天空到草地渐变。
   * 背景不参与世界坐标滚动，避免题面与输入台重排时边缘装饰发生位移。
   */
  private _buildCanvasBackground(): void {
    const g = this.add.graphics();
    g.fillGradientStyle(
      hexToNum(QUIZ_BG_TOP),
      hexToNum(QUIZ_BG_TOP),
      hexToNum(QUIZ_BG_BOTTOM),
      hexToNum(QUIZ_BG_BOTTOM),
      1,
    );
    g.fillRect(0, 0, this.scale.width, this.scale.height);
    g.setScrollFactor(0, 0);
    g.setDepth(-50);

    if (!this.textures.exists('quiz-upper-bg')) return;
    this.backgroundImage = this.add.image(0, 0, 'quiz-upper-bg');
    this.backgroundImage.setOrigin(0.5, 0.5);
    this.backgroundImage.setScrollFactor(0, 0);
    this.backgroundImage.setDepth(-49);
  }

  /** 按整个浏览器画布 cover 背景插画；相机视口只负责约束交互实体。 */
  private _coverBackground(viewportX: number, viewportY: number): void {
    if (!this.backgroundImage) return;
    const source = this.backgroundImage.texture.getSourceImage() as { width: number; height: number };
    const zoom = this.cameras.main.zoom || 1;
    const canvasWidth = this.scale.width;
    const canvasHeight = this.scale.height;
    const scale = Math.max(canvasWidth / source.width, canvasHeight / source.height) / zoom;
    this.backgroundImage.setPosition(
      (canvasWidth / 2 - viewportX) / zoom,
      (canvasHeight / 2 - viewportY) / zoom,
    );
    this.backgroundImage.setScale(scale);
  }

  private answerPosition() {
    if (this.stage) return this.stage.answerSlot();
    return {
      spawnX: CREATURE_X + (this.spawnRng() * 2 - 1) * SPAWN_RANDOM_RANGE,
      spawnY: CREATURE_Y + SPAWN_OFFSET_Y,
    };
  }

  private _onPick(fullText: string): void {
    // AI 生成物品模式优先：开放问答（题目由 AI 生成，判定开放，非内置物品走 AI spec）
    if (this._openMode()) {
      this._onOpenPick(fullText);
      return;
    }
    if (!this.currentQuestion || !this.creatureEntity) return;
    // 复用 InputParser.parse 统一解析：与主游戏 Notebook 同构（DRY，不独立分词）
    const candidates = parse(fullText, 'spawn') as ParseCandidate[];
    if (candidates.length === 0) {
      log.warn('quiz parse empty', { text: fullText });
      this.roundPicker.recordWrong();
      this.questionCard.setState('wrong');
      this.hud.render(t('quiz.wrong'));
      this.topBar.render(this.roundPicker.currentRound, this.roundPicker.currentScore, this.roundPicker.currentStreak);
      sfx.play('error');
      return;
    }
    // 取首个候选（score 最高）
    const candidate = candidates[0]!;
    // 判定
    const correct = checkAnswer(this.currentQuestion, candidate);
    // 生成物品到生物前方中央附近随机位置（避免多次答题堆叠同一点）
    const { spawnX, spawnY } = this.answerPosition();
    const r = this.spawner.spawnCandidate(candidate, spawnX, spawnY);
    if (r.reason) {
      log.warn('quiz spawn rejected', { reason: r.reason });
      this.roundPicker.recordWrong();
      this.questionCard.setState('wrong');
      this.hud.render(t('quiz.wrong'));
      this.topBar.render(this.roundPicker.currentRound, this.roundPicker.currentScore, this.roundPicker.currentStreak);
      return;
    }
    // 无物理：不挂 body（占位 body 已由 stub 提供），GameObject 由 createEntityGraphics 创建即就位
    // 生成动效
    const spawnScreen = this.camera.worldToScreen(spawnX, spawnY);
    const fxSx = spawnScreen.x;
    const fxSy = spawnScreen.y;
    if (r.entity) this.spawnFx.playSpawn(r.entity, fxSx, fxSy);

    if (correct) {
      // 答对：积分+1，登记 ttl，切下一题，生物开心弹跳
      this.roundPicker.recordCorrect();
      if (r.entity) this.roundPicker.trackItem(r.entity.id);
      const score = this.roundPicker.currentScore;
      this._updateHighScore(score);
      this.hud.render(t('quiz.correct'));
      this.questionCard.setState('correct');
      this.topBar.render(this.roundPicker.currentRound, score, this.roundPicker.currentStreak);
      sfx.play('questComplete');
      this._playCreatureHappy();
      if (this._aiActive()) {
        // AI 模式：先设兜底切题 timer，再请求 AI 祝贺；AI 提前返回则清除并显示祝贺语
        this.aiCorrectTimer = window.setTimeout(() => {
          this.aiCorrectTimer = undefined;
          this._nextQuestion();
        }, AI_WAIT_MS);
        this._requestAi('correct', this.currentQuestion, this.currentCreature, candidate.raw);
      } else {
        // 延迟切题，给动效留时间
        this.time.delayedCall(NEXT_DELAY, () => this._nextQuestion());
      }
    } else {
      // 答错：物品仍登记 ttl（3 回合后消失），不切题，可重试
      this.roundPicker.recordWrong();
      if (r.entity) this.roundPicker.trackItem(r.entity.id);
      this.hud.render(t('quiz.wrong'));
      this.questionCard.setState('wrong');
      this.topBar.render(this.roundPicker.currentRound, this.roundPicker.currentScore, this.roundPicker.currentStreak);
      sfx.play('error');
      // AI 模式：请求二次引导（题不变，可再试）
      if (this._aiActive()) {
        this._requestAi('wrong', this.currentQuestion, this.currentCreature, candidate.raw);
      }
    }
  }

  /** 切下一题：推进回合（物品 ttl 递减 + 过期销毁）→ 换生物 → 出新题面 */
  private _nextQuestion(): void {
    // 使上一题在途 AI 响应失效（含 AI 祝贺兜底切题）
    this._invalidateAi();
    // 推进一回合：物品 ttl-1，过期销毁
    this.roundPicker.tickItems((entityId) => this._expireItem(entityId));

    // AI 生成物品模式：不消费题池，题目由 AI 现场生成；否则取题库下一题
    const open = this._openMode();
    const openState = open ? this.roundPicker.nextOpen() : undefined;
    const quizState = open ? undefined : this.roundPicker.next();
    if (!open && !quizState) {
      log.warn('quiz pool empty');
      return;
    }
    if (open && openState) {
      this.currentQuestion = undefined;
      this.currentOpenNeed = undefined;
    } else if (quizState) {
      this.currentQuestion = quizState.question;
    }
    const creature = openState?.creature ?? quizState?.creature;
    if (!creature) return;
    this.currentCreature = creature;

    // 换提问生物：销毁旧的，生成新的
    if (this.creatureEntity) {
      this._destroyEntity(this.creatureEntity);
      this.creatureEntity = undefined;
    }
    const entry = getEntry(creature.id);
    if (entry) {
      const r = this.spawner.spawnEntry(entry, undefined, CREATURE_X, CREATURE_Y, undefined, 'levelSpawn');
      if (r.entity) {
        r.entity.critical = true;
        this.creatureEntity = r.entity;
        // 无物理：不挂 body，sprite 由 createEntityGraphics 就位于占位 body 的 position
        this._playCreatureIdle();
      }
    }

    // 展示题面（写入任务卡，含难度档与提示）
    const round = openState?.round ?? quizState?.round ?? 0;
    if (this._openMode()) {
      // AI 生成物品模式：流式显示 AI 现场生成的需求
      this.questionCard.setThinking(true);
      this._applyViewport();
      this._requestOpenQuestion(creature);
    } else if (quizState) {
      const q = quizState.question;
      const hint = q.hint ? L(q.hint) : t('quiz.hint');
      if (this._aiActive()) {
        // 对话引导模式：先放"思考中"占位，异步向 AI 要开场引导（流式上屏）
        this.questionCard.setThinking(true);
        this._applyViewport();
        this._requestAi('opening', q, creature);
      } else {
        this._renderQuestionCard(L(q.prompt), hint);
      }
    }
    this.topBar.render(round, this.roundPicker.currentScore, this.roundPicker.currentStreak);
    log.info('quiz next question', { round, creature: creature.id, open: this._openMode() });
  }

  /** 将题面写入任务条并重算视口（题面长度会改变任务条高度，AI 与普通模式共用） */
  private _renderQuestionCard(prompt: string, hint: string): void {
    this.questionCard.setQuestion(prompt, hint);
    this._applyViewport();
  }

  /** AI 是否处于激活且可用的状态（开关开 + 三者配置齐全 + 管理器存在） */
  private _aiActive(): boolean {
    if (!this.aiEnabled || !this.aiDirector) return false;
    const s = loadSettings();
    return Boolean(s.aiBaseUrl && s.aiApiKey && s.aiModel);
  }

  /** AI 生成物品模式是否激活（开关开 + 三者配置齐全 + 管理器存在，独立于 _aiActive） */
  private _openMode(): boolean {
    if (!this.aiGenerateEnabled || !this.aiDirector) return false;
    const s = loadSettings();
    return Boolean(s.aiBaseUrl && s.aiApiKey && s.aiModel);
  }

  /** 使所有在途 AI 请求失效：递增令牌 + abort 网络 + 清兜底 timer */
  private _invalidateAi(): void {
    this.aiTurnSeq++;
    this.aiAbort?.abort();
    this.aiAbort = undefined;
    if (this.aiCorrectTimer !== undefined) {
      window.clearTimeout(this.aiCorrectTimer);
      this.aiCorrectTimer = undefined;
    }
    // 注意：不重置 aiDirector 历史（切题由 opening 自清），由调用方按需 reset
  }

  /**
   * 发起一轮 AI 对话请求（流式）。
   * 竞态：发起时取 seq=++aiTurnSeq，响应回来校验 seq 仍为最新才生效，否则丢弃；
   * 切题/重洗/退场都会递增 aiTurnSeq，旧响应永远不会覆盖新题面。
   * 降级：任何失败 → 静态题面 + aiError toast（correct 分支由兜底 timer 保证切题）。
   * 流式：onDelta 把增量文本实时追加到任务条，收到首段前先清占位。
   */
  private _requestAi(
    kind: 'opening' | 'correct' | 'wrong',
    q: Question,
    creature: DictEntry | undefined,
    playerText?: string,
  ): void {
    if (!creature) return;
    const seq = ++this.aiTurnSeq;
    this.aiAbort?.abort();
    const controller = new AbortController();
    this.aiAbort = controller;
    const director = this.aiDirector;
    if (!director) return;
    const turn = { kind, q, creature, playerText };
    let started = false;

    const onDelta = (delta: string): void => {
      if (seq !== this.aiTurnSeq) return;
      if (!started) {
        started = true;
        // 首段到达：清掉"思考中"占位，转为空白题面承接流式文本
        this.questionCard.setThinking(false);
        this._renderQuestionCard('', q.hint ? L(q.hint) : t('quiz.hint'));
      }
      this.questionCard.appendText(delta);
      this._applyViewport();
    };

    void (async () => {
      try {
        const text = kind === 'opening'
          ? await director.opening(turn, onDelta)
          : await director.respond(turn, onDelta);
        if (seq !== this.aiTurnSeq) return; // 过期响应丢弃
        if (this.aiAbort === controller) this.aiAbort = undefined;
        if (!this.aiEnabled) return;
        if (kind === 'opening') {
          this._renderQuestionCard(text, q.hint ? L(q.hint) : t('quiz.hint'));
        } else if (kind === 'correct') {
          this._proceedAfterCorrect(text);
        } else {
          this._renderQuestionCard(text, q.hint ? L(q.hint) : t('quiz.hint'));
        }
      } catch (err) {
        if (seq !== this.aiTurnSeq) return;
        if (this.aiAbort === controller) this.aiAbort = undefined;
        log.warn('quiz ai fallback', { kind, err: err instanceof Error ? err.message : String(err) });
        this._aiFallback(kind, q);
      }
    })();
  }

  /** AI 答对祝贺：清除兜底 timer，祝贺语上屏，延时切题 */
  private _proceedAfterCorrect(text: string): void {
    if (this.aiCorrectTimer !== undefined) {
      window.clearTimeout(this.aiCorrectTimer);
      this.aiCorrectTimer = undefined;
    }
    this._renderQuestionCard(text, t('quiz.hint'));
    this.time.delayedCall(NEXT_DELAY, () => this._nextQuestion());
  }

  // ——— AI 生成物品开放问答子流程 ———
  //
  // 与 _requestAi 共用 aiTurnSeq/aiAbort/aiCorrectTimer 竞态机制：任何新请求/切题/
  // 重洗/退场都会递增令牌并 abort 上一请求，过期响应一律丢弃，不会覆盖新题面。

  /**
   * 开放模式玩家输入：内置词直接生成 + AI 判定；非内置词先向 AI 要视觉规格再生成 + 判定。
   */
  private _onOpenPick(fullText: string): void {
    if (!this.creatureEntity) return;
    const candidates = parse(fullText, 'spawn') as ParseCandidate[];
    if (candidates.length > 0) {
      this._openSpawnAndJudge(candidates[0]!);
      return;
    }
    // 非内置词：走 AI spec → 生成 → 判定
    log.warn('quiz open parse empty, requesting AI spec', { text: fullText });
    this._requestOpenSpec(fullText, this.currentCreature);
  }

  /** 内置词生成 + AI 开放判定（复用现有 spawnCandidate，判定改由 AI 完成） */
  private _openSpawnAndJudge(candidate: ParseCandidate): void {
    if (!this.creatureEntity) return;
    const { spawnX, spawnY } = this.answerPosition();
    const r = this.spawner.spawnCandidate(candidate, spawnX, spawnY);
    if (r.reason) {
      log.warn('quiz open spawn rejected', { reason: r.reason });
      this.roundPicker.recordWrong();
      this.questionCard.setState('wrong');
      this.hud.render(t('quiz.wrong'));
      this.topBar.render(this.roundPicker.currentRound, this.roundPicker.currentScore, this.roundPicker.currentStreak);
      return;
    }
    if (r.entity) this.roundPicker.trackItem(r.entity.id);
    const spawnScreen = this.camera.worldToScreen(spawnX, spawnY);
    if (r.entity) this.spawnFx.playSpawn(r.entity, spawnScreen.x, spawnScreen.y);
    // 物品名：当前语言词条名；描述：形容词本地化名 + 名词名（供 AI 判断）
    const nounName = entryName(getEntry(candidate.noun.entryId)) || candidate.noun.text;
    const adjNames = candidate.adjectives
      .map((a) => entryName(getAdjective(a.adjId)) || a.text)
      .filter(Boolean);
    const desc = adjNames.length > 0 ? `${adjNames.join(' ')} ${nounName}` : nounName;
    this._requestOpenJudge(nounName, desc, this.currentCreature);
  }

  /**
   * 非内置输入 → AI 视觉规格 → 合成临时词条 → 生成 → 判定。
   * spec 失败：toast 提示换说法，不生成不判分（题可重试）。
   */
  private _requestOpenSpec(text: string, creature: DictEntry | undefined): void {
    if (!creature) return;
    const seq = ++this.aiTurnSeq;
    this.aiAbort?.abort();
    const controller = new AbortController();
    this.aiAbort = controller;
    const director = this.aiDirector;
    if (!director) return;
    void (async () => {
      // 非流式 spec 通常 1~3 秒：先显示"思考中"占位，完成后关闭（首段到达即清）
      this.questionCard.setThinking(true);
      try {
        const spec = await director.specOf(text);
        if (seq !== this.aiTurnSeq) return; // 过期响应丢弃
        if (this.aiAbort === controller) this.aiAbort = undefined;
        if (!this._openMode()) return;
        if (!this.creatureEntity) return;
        this.questionCard.setThinking(false);
        const entity = this._spawnAiItem(spec);
        if (!entity) {
          this.hud.render(t('quiz.aiSpecError'));
          return;
        }
        this.roundPicker.trackItem(entity.id);
        this._requestOpenJudge(specZh(spec), `${specZh(spec)}（${spec.en}）`, creature);
      } catch (err) {
        if (seq !== this.aiTurnSeq) return;
        if (this.aiAbort === controller) this.aiAbort = undefined;
        this.questionCard.setThinking(false);
        log.warn('quiz open spec fallback', { err: err instanceof Error ? err.message : String(err) });
        this.hud.render(t('quiz.aiSpecError'));
      }
    })();
  }

  /** 合成 AI 物品为临时词条并生成（renderer=ai-gen，矢量部件指令绘制） */
  private _spawnAiItem(spec: AiItemSpec): GameEntity | undefined {
    if (!this.creatureEntity) return undefined;
    const entry: DictEntry = {
      id: `ai:${hashString(spec.zh + spec.en + spec.color)}`,
      zh: { name: spec.zh },
      en: { name: spec.en },
      category: 'object',
      size: { width: spec.w, height: spec.h },
      appearance: {
        renderer: 'ai-gen',
        params: { color: spec.color, shape: spec.shape, w: spec.w, h: spec.h, parts: spec.parts },
      },
      physics: { shape: 'box', density: 0.001, friction: 0.4, restitution: 0.1 },
      tags: { material: new Set(), temperature: 'normal', state: new Set(), behavior: new Set(), flags: new Set() },
      behaviors: [],
    };
    const { spawnX, spawnY } = this.answerPosition();
    const r = this.spawner.spawnEntry(entry, undefined, spawnX, spawnY);
    if (!r.entity) return undefined;
    const spawnScreen = this.camera.worldToScreen(spawnX, spawnY);
    this.spawnFx.playSpawn(r.entity, spawnScreen.x, spawnScreen.y);
    return r.entity;
  }

  /**
   * AI 开放判定：对玩家召唤的物品给出 correct/wrong 结论与角色回应。
   * correct：答对 + 祝贺（复用 _proceedAfterCorrect 兜底切题）；wrong：答错 + 二次引导上屏，可重试。
   */
  private _requestOpenJudge(name: string, desc: string, creature: DictEntry | undefined): void {
    if (!creature) return;
    const seq = ++this.aiTurnSeq;
    this.aiAbort?.abort();
    const controller = new AbortController();
    this.aiAbort = controller;
    const director = this.aiDirector;
    if (!director) return;
    void (async () => {
      try {
        const result = await director.judge({
          creature,
          need: this.currentOpenNeed ?? '',
          itemName: name,
          itemDesc: desc,
        });
        if (seq !== this.aiTurnSeq) return; // 过期响应丢弃
        if (this.aiAbort === controller) this.aiAbort = undefined;
        if (!this._openMode()) return;
        if (result.verdict === 'correct') {
          this.roundPicker.recordCorrect();
          const score = this.roundPicker.currentScore;
          this._updateHighScore(score);
          this.hud.render(t('quiz.correct'));
          this.questionCard.setState('correct');
          this.topBar.render(this.roundPicker.currentRound, score, this.roundPicker.currentStreak);
          sfx.play('questComplete');
          this._playCreatureHappy();
          // 兜底切题 timer + AI 祝贺（与对话引导 correct 同语义）
          this.aiCorrectTimer = window.setTimeout(() => {
            this.aiCorrectTimer = undefined;
            this._nextQuestion();
          }, AI_WAIT_MS);
          this._proceedAfterCorrect(result.reply);
        } else {
          this.roundPicker.recordWrong();
          this.questionCard.setState('wrong');
          this.hud.render(t('quiz.wrong'));
          this.topBar.render(this.roundPicker.currentRound, this.roundPicker.currentScore, this.roundPicker.currentStreak);
          sfx.play('error');
          // 二次引导上屏（不剧透的需求方向提示），当前题保留可重试
          if (result.reply) {
            this._renderQuestionCard(result.reply, t('quiz.hint'));
          }
        }
      } catch (err) {
        if (seq !== this.aiTurnSeq) return;
        if (this.aiAbort === controller) this.aiAbort = undefined;
        log.warn('quiz open judge fallback', { err: err instanceof Error ? err.message : String(err) });
        this.hud.render(t('quiz.aiError'));
      }
    })();
  }

  /** 生成开放需求：AI 扮演生物描述需求（流式上屏），完成后记录 currentOpenNeed 供判定 */
  private _requestOpenQuestion(creature: DictEntry): void {
    const seq = ++this.aiTurnSeq;
    this.aiAbort?.abort();
    const controller = new AbortController();
    this.aiAbort = controller;
    const director = this.aiDirector;
    if (!director) return;
    let started = false;

    const onDelta = (delta: string): void => {
      if (seq !== this.aiTurnSeq) return;
      if (!started) {
        started = true;
        // 首段到达：清掉"思考中"占位，转为空白题面承接流式文本
        this.questionCard.setThinking(false);
        this._renderQuestionCard('', t('quiz.hint'));
      }
      this.questionCard.appendText(delta);
      this._applyViewport();
    };

    void (async () => {
      try {
        const text = await director.openQuestion(
          { creature, previousNeeds: this.recentOpenNeeds, tier: this.tier },
          onDelta,
        );
        if (seq !== this.aiTurnSeq) return; // 过期响应丢弃
        if (this.aiAbort === controller) this.aiAbort = undefined;
        if (!this._openMode()) return;
        this.currentOpenNeed = text;
        this.recentOpenNeeds.push(text);
        if (this.recentOpenNeeds.length > MAX_RECENT_OPEN_NEEDS) {
          this.recentOpenNeeds.shift();
        }
        this._renderQuestionCard(text, t('quiz.hint'));
      } catch (err) {
        if (seq !== this.aiTurnSeq) return;
        if (this.aiAbort === controller) this.aiAbort = undefined;
        log.warn('quiz open question fallback', { err: err instanceof Error ? err.message : String(err) });
        // 开放模式无题库题面可回退：保持"思考中"占位并提示换题，避免卡在白屏
        this.hud.render(t('quiz.aiError'));
      }
    })();
  }

  /** AI 失败降级：静态题面 + toast；correct 失败只补 toast（切题由兜底 timer 保证） */
  private _aiFallback(kind: 'opening' | 'correct' | 'wrong', q: Question): void {
    const hint = q.hint ? L(q.hint) : t('quiz.hint');
    if (kind === 'opening') {
      this._renderQuestionCard(L(q.prompt), hint);
    } else if (kind === 'wrong') {
      this._renderQuestionCard(L(q.prompt), hint);
    }
    // correct 失败：不替换题面（答对动效已播完），兜底 timer 照常切题
    this.hud.render(t('quiz.aiError'));
  }

  /** AI 开关切换：持久化设置；开→创建管理器，关→清理并回退当前题静态题面 */
  private _onAiToggle(next: boolean): void {
    saveSettings({ ...loadSettings(), aiEnabled: next });
    this.aiEnabled = next;
    if (next) {
      this.aiDirector = new AiDirector({ tierWord: tierToAiWord(this.tier) });
      return;
    }
    this.aiDirector = undefined;
    this._invalidateAi();
    // 回退当前题静态题面（若当前有题）
    const q = this.currentQuestion;
    if (q) {
      this._renderQuestionCard(L(q.prompt), q.hint ? L(q.hint) : t('quiz.hint'));
    }
  }

  /** AI 生成物品开关切换：持久化设置；关闭时回退当前题静态题面（与 _onAiToggle 关闭分支同语义） */
  private _onAiGenerateToggle(next: boolean): void {
    saveSettings({ ...loadSettings(), aiGenerate: next });
    this.aiGenerateEnabled = next;
    this._invalidateAi();
    if (next) {
      // 开放模式题目由 AI 现场生成，直接重出当前题
      this._nextQuestion();
      return;
    }
    // 回退当前题静态题面（若当前有题）
    const q = this.currentQuestion;
    if (q) {
      this._renderQuestionCard(L(q.prompt), q.hint ? L(q.hint) : t('quiz.hint'));
    }
  }

  /**
   * 难度切换：重建题池并重出第一题。
   * 持久化新难度到存档，清场上生成物品，重置分数（难度变化视为新一局，最高分保留）。
   */
  private async _onDifficulty(tier: DifficultyTier, standard: DifficultyStandard): Promise<void> {
    if (this.paused) return;
    this.tier = tier;
    this.standard = standard;
    // 持久化（与主游戏设置页一致：updateDifficultySetting）
    const save = new SaveStore();
    await save.updateDifficultySetting(tier, standard);
    // AI 措辞档随难度变化，重建管理器并清历史
    this._invalidateAi();
    if (this.aiEnabled) {
      this.aiDirector = new AiDirector({ tierWord: tierToAiWord(tier) });
    }
    // 清场上生成物品（creature 除外，由 _nextQuestion 重建）
    for (const e of this.entities.all()) {
      const ge = e as GameEntity;
      if (ge === this.creatureEntity) continue;
      this._destroyEntity(ge);
    }
    this.roundPicker = new QuizRoundPicker(tier, standard, this.questionSeed, loadSettings().filterBasicQuestions);
    this.keyboard.clear();
    this._applyViewport();
    this._nextQuestion();
    log.info('quiz difficulty changed', { tier, standard, poolSize: this.roundPicker.hasQuestion });
  }

  /**
   * 切换 A1 基础题过滤：持久化设置并重建题池（与切难度同流程）。
   * 答案全为 CEFR A1 级词汇的题目在开启时被排除。
   */
  private async _onFilterBasicChange(next: boolean): Promise<void> {
    if (this.paused) return;
    saveSettings({ ...loadSettings(), filterBasicQuestions: next });
    // 清场上生成物品（creature 除外，由 _nextQuestion 重建）
    this._invalidateAi();
    for (const e of this.entities.all()) {
      const ge = e as GameEntity;
      if (ge === this.creatureEntity) continue;
      this._destroyEntity(ge);
    }
    this.roundPicker = new QuizRoundPicker(this.tier, this.standard, this.questionSeed, next);
    this.keyboard.clear();
    this._applyViewport();
    this._nextQuestion();
    log.info('quiz filter basic changed', { filterBasic: next, poolSize: this.roundPicker.hasQuestion });
  }

  /** 语言属于全局设置，只刷新浮层文案，保留当前题目与回合状态。 */
  private _onLanguage(lang: Lang): void {
    const question = this.currentQuestion;
    // AI 模式下题面是 AI 文本而非静态题面，语言切换不覆盖（下一轮对话用新语言）；
    // 请求在途时同样跳过，避免覆盖"思考中"占位
    if (question && !this._aiActive()) {
      const prompt = L(question.prompt);
      const hint = question.hint ? L(question.hint) : t('quiz.hint');
      this.questionCard.refreshLocale(prompt, hint);
    }
    this.keyboard.refreshLocale();
    this.topBar.refreshLocale(
      this.roundPicker.currentRound,
      this.roundPicker.currentScore,
      this.roundPicker.currentStreak,
    );
    this._applyViewport();
    log.info('quiz language changed', { lang, round: this.roundPicker.currentRound });
  }

  /** 重置题目随机种子，清理旧题目进度后重新进入问答模式。 */
  private async _resetQuestionSeed(): Promise<void> {
    if (this.paused) return;
    const store = new SaveStore();
    const seed = generateSeed();
    await store.updateQuestionSeed(seed);
    await store.clearChallengeProgress();
    this.pendingQuestionSeed = seed;
    log.info('quiz question seed reset');
    this.scene.restart();
  }

  /** 物品过期销毁：GameObject + 实体索引（无物理：无 body 可移除） */
  private _expireItem(entityId: string): void {
    const e = this.entities.get(entityId) as GameEntity | undefined;
    if (!e) return;
    this._destroyEntity(e);
    log.info('quiz item expired', { id: entityId });
  }

  /** 销毁一个实体（GameObject + 索引；无物理：不操作 body） */
  private _destroyEntity(e: GameEntity): void {
    e.gameObject?.destroy();
    this.tagIndex.detach(e, e.tags);
    this.entities.remove(e.id);
  }

  /** 更新最高分（持久化） */
  private _updateHighScore(score: number): number {
    const settings = loadSettings();
    if (score > settings.quizHighScore) {
      saveSettings({ ...settings, quizHighScore: score });
      return score;
    }
    return settings.quizHighScore;
  }

  /**
   * 生物 idle 呼吸动效 —— 去物理后生物不再晃动，用轻微 y 轴呼吸维持"活着"的感觉。
   * syncGraphics 每帧用 entity.bodyPositionY 覆盖 sprite.y，故直接 tween 占位 body 的
   * position.y（getter 读此值），呼吸即经 syncGraphics 同步到 sprite。切题时由调用方先销毁旧 tween。
   */
  private _playCreatureIdle(): void {
    this.creatureIdleTween?.remove();
    const body = this.creatureEntity?.body as { position: { x: number; y: number } } | undefined;
    if (!body) return;
    const baseY = body.position.y;
    this.creatureIdleTween = this.tweens.add({
      targets: body.position,
      y: baseY - 3,
      duration: 1100,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.inOut',
    });
  }

  /** 答对时生物开心弹跳（一次性，作用于占位 body.position.y，经 syncGraphics 同步到 sprite） */
  private _playCreatureHappy(): void {
    const body = this.creatureEntity?.body as { position: { x: number; y: number } } | undefined;
    if (!body) return;
    const baseY = body.position.y;
    // 先停 idle，避免叠加
    this.creatureIdleTween?.remove();
    this.creatureIdleTween = undefined;
    this.tweens.add({
      targets: body.position,
      y: baseY - 18,
      duration: 200,
      yoyo: true,
      ease: 'Quad.out',
      onComplete: () => {
        body.position.y = baseY;
        this._playCreatureIdle();
      },
    });
  }

  /** 返回标题页 */
  private _backToTitle(): void {
    if (this.paused) return;
    this.paused = true;
    this.cameras.main.fadeOut(300, 0, 0, 0);
    this.time.delayedCall(320, () => {
      this.scene.start('TitleScene');
    });
  }

  /**
   * 会话内换题：清场上所有生成物品 → 重洗题序与提问生物序列 → 重出第一题。
   * 不碰存档种子，不影响主游戏题序；当前局分数清零，最高分保留。
   */
  private _reshuffle(): void {
    if (this.paused) return;
    // 清场上所有生成物品（creature 除外，creature 由 _nextQuestion 重建）
    this._invalidateAi();
    for (const e of this.entities.all()) {
      const ge = e as GameEntity;
      if (ge === this.creatureEntity) continue;
      this._destroyEntity(ge);
    }
    this.roundPicker.reshuffle();
    this.keyboard.clear();
    sfx.play('ui');
    this._nextQuestion();
    log.info('quiz reshuffle applied');
  }

  shutdown(): void {
    this.ready = false;
    this.stage = undefined;
    this.scale.off('resize', this.onStageResize, this);
    this._invalidateAi();
    this.keyboard?.destroy();
    this.hud?.destroy();
    this.topBar?.destroy();
    this.questionCard?.destroy();
    this.creatureIdleTween?.remove();
    if (this.resizeTimer !== undefined) window.clearTimeout(this.resizeTimer);
    this.roundPicker?.clearItems();
    this.backgroundImage = undefined;
    this.game.canvas.style.backgroundColor = this.previousCanvasBackground;
    log.info('QuizScene shutdown');
  }
}
