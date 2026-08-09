/**
 * 设置场景 —— 独立设置界面，纸片风格 DOM overlay。
 *
 * 由标题页右上角齿轮按钮进入。提供音频音量/静音、屏幕方向、触屏控制、
 * 难度档位与定义方式、清除存档。设置项遵循 YAGNI：只纳入真正有意义的配置。
 * 音乐在本页持续播放（MusicDirector 全局单例），拖动滑块可实时听到变化。
 *
 * 设计：用同一张“设置纸”承载分组内容，标题、当前状态、主要操作按固定顺序
 * 展开；平面分区替代旋转卡片堆叠。控件保持纸片质感但不依赖颜色传达状态，
 * 入场与状态变化尊重 prefers-reduced-motion。
 *
 * 样式经 `#settings-style` 注入（伪元素 / 状态类 / keyframes 无法用 cssText
 * 表达），DOM 用 className 复用，布局特例用行内 cssText。仅作用于本场景，
 * shutdown 时移除。
 */

import Phaser from 'phaser';
import { UI_FONT } from '@/ui/paperStyle';
import {
  ICON_ARROW_LEFT,
  ICON_VOLUME,
  ICON_VOLUME_OFF,
  ICON_TRASH,
  ICON_SMARTPHONE,
  ICON_GAMEPAD,
  ICON_SPARKLES,
  ICON_LANGUAGES,
  ICON_RESET,
} from '@/ui/icons';
import { music } from '@/audio/MusicDirector';
import { sfx } from '@/audio/SoundEffects';
import {
  loadSettings,
  saveSettings,
  type OrientationPref,
  type TouchControlsPref,
  type SettingsData,
  type Lang,
} from '@/core/data/settings/SettingsStore';
import { confirmDialog } from '@/ui/ConfirmDialog';
import { SaveStore } from '@/core/data/save/SaveStore';
import { t, setLang } from '@/core/i18n/I18n';
import type { DifficultyTier, DifficultyStandard } from '@/core/types/question';
import { CEFR_WORD_COUNTS, FREQ_WORD_COUNTS } from '@/core/data/questions/word-metadata';
import { CEFR_QUESTION_COUNTS, FREQ_QUESTION_COUNTS } from '@/core/data/questions/bank';
import { generateSeed } from '@/util/rng';
import { testConnection } from '@/core/ai/client';

export class SettingsScene extends Phaser.Scene {
  private overlay!: HTMLDivElement;
  /** 静音开关时的滑块禁用态管理 */
  private sliders: HTMLInputElement[] = [];

  constructor() {
    super({ key: 'SettingsScene' });
  }

  create(): void {
    this.cameras.main.setBackgroundColor('#f7f1e3');
    // Phaser 4 不自动调用 scene.shutdown()，须显式绑到 SHUTDOWN 事件，
    // 否则切场景时 DOM 浮层与注入样式表残留不清理（对齐 Phaser 生命周期标准用法）
    this.events.once('shutdown', this.shutdown, this);
    this._injectStyles();
    this._buildOverlay();
  }

  /** 注入本场景专用 stylesheet（伪元素 / 状态类 / keyframes），shutdown 时移除 */
  private _injectStyles(): void {
    if (document.getElementById('settings-style')) return;
    const style = document.createElement('style');
    style.id = 'settings-style';
    style.textContent = `
      .settings-overlay{color:#2b2b2b;font-family:${UI_FONT};}
      .set-shell{width:min(980px,100%);pointer-events:auto;}
      .set-card{
        position:relative;background:#f7f1e3;color:#2b2b2b;font-family:${UI_FONT};
        box-shadow:0 6px 14px rgba(60,40,20,0.18);border:1px solid rgba(43,43,43,0.16);
        border-radius:12px;padding:22px 24px 20px;width:100%;box-sizing:border-box;
        pointer-events:auto;animation:setCardIn .2s ease-out both;
      }
      .set-card-wide{grid-column:1 / -1}
      /* —— 区段头 —— */
      .set-head{display:flex;align-items:center;gap:12px;margin-bottom:18px;padding-bottom:14px;border-bottom:1px solid rgba(43,43,43,0.18)}
      .set-badge{width:42px;height:42px;border-radius:10px;display:grid;place-items:center;flex:none;color:#3d2200;background:#efe6cf;border:1px solid rgba(43,43,43,0.2)}
      .set-head-text{display:flex;flex-direction:column;gap:3px;min-width:0}
      .set-title{font-size:20px;font-weight:900;color:#2b2b2b;letter-spacing:0.03em}
      .set-desc{font-size:13px;color:#514b42;line-height:1.4}
      /* —— 通用行 —— */
      .set-row{display:flex;align-items:center;gap:14px;min-height:44px;margin-bottom:12px;pointer-events:auto}
      .set-row:last-child{margin-bottom:0}
      .set-label{font-size:15px;font-weight:800;color:#2b2b2b;min-width:88px}
      .set-value{font-size:14px;font-weight:900;color:#2b2b2b;min-width:42px;text-align:right;font-variant-numeric:tabular-nums}
      .set-sub{font-size:13px;font-weight:900;color:#514b42;margin:18px 0 8px}
      .set-sub:first-of-type{margin-top:0}
      .set-hint{font-size:12px;color:#514b42;line-height:1.45;margin-top:10px}
      /* —— 滑块：填充进度 + 自定义 thumb —— */
      .set-slider{
        -webkit-appearance:none;appearance:none;flex:1;height:44px;outline:none;cursor:pointer;
        background:linear-gradient(to right,#b56a0b 0%,#b56a0b var(--pct,10%),#d7ccb1 var(--pct,10%),#d7ccb1 100%);
        background-size:100% 10px;background-position:center;background-repeat:no-repeat;
        border:0;border-radius:999px;
      }
      .set-slider::-webkit-slider-thumb{
        -webkit-appearance:none;appearance:none;width:22px;height:22px;border-radius:50%;
        background:#2b2b2b;border:3px solid #f7f1e3;box-shadow:0 2px 5px rgba(0,0,0,0.25);
        cursor:pointer;margin-top:-7px;transition:transform .12s ease;
      }
      .set-slider::-webkit-slider-thumb:hover{transform:scale(1.12)}
      .set-slider::-moz-range-thumb{
        width:22px;height:22px;border-radius:50%;background:#2b2b2b;border:3px solid #f7f1e3;
        box-shadow:0 2px 5px rgba(0,0,0,0.25);cursor:pointer;
      }
      .set-slider:disabled{opacity:0.4;cursor:not-allowed}
      /* —— toggle：拨片位移 + 背景变化（状态不仅靠颜色） —— */
      .set-toggle{
        position:relative;width:58px;height:34px;border-radius:999px;flex:none;padding:0;
        border:2px solid rgba(43,43,43,0.4);background:#efe6cf;cursor:pointer;
        transition:background .2s ease,border-color .2s ease;
      }
      .set-toggle[aria-checked="true"]{background:#d77a10;border-color:#5a1a04}
      .set-toggle-thumb{
        position:absolute;top:50%;left:4px;width:24px;height:24px;border-radius:50%;
        transform:translateY(-50%);background:#f7f1e3;
        box-shadow:0 2px 4px rgba(0,0,0,0.3);
        transition:transform .22s cubic-bezier(.22,1,.36,1);
      }
      .set-toggle[aria-checked="true"] .set-toggle-thumb{transform:translateY(-50%) translateX(24px)}
      /* —— 分段按钮组（统一词汇：二态/三态通用） —— */
      .set-seg{display:flex;gap:6px;flex-wrap:wrap}
      .set-seg-btn{
        font-family:${UI_FONT};font-size:14px;font-weight:900;color:#2b2b2b;
        min-height:44px;background:#efe6cf;border:1px solid rgba(43,43,43,0.3);border-radius:8px;
        padding:8px 14px;cursor:pointer;
        transition:transform .12s ease,filter .12s ease,background .15s ease,color .15s ease,border-color .15s ease;
      }
      .set-seg-btn:hover{filter:brightness(1.05);transform:translateY(-1px)}
      .set-seg-btn[aria-pressed="true"]{
        color:#fff8dd;background:#3d2200;border-color:#3d2200;
      }
      /* —— 难度档位卡片 —— */
      .set-tier{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
      .set-tier-btn{
        min-height:64px;padding:11px 6px;border-radius:10px;cursor:pointer;text-align:center;
        font-family:${UI_FONT};color:#2b2b2b;background:#efe6cf;
        border:2px solid rgba(43,43,43,0.3);
        transition:transform .14s ease,box-shadow .14s ease,background .15s ease,border-color .15s ease,color .15s ease;
      }
      .set-tier-btn:hover{transform:translateY(-2px)}
      .set-tier-btn[aria-pressed="true"]{
        background:#f0bd3c;border-color:#8a5a0a;color:#3d2200;
        box-shadow:0 3px 0 #a8771a;transform:translateY(-1px);
      }
      .set-tier-name{font-size:15px;font-weight:900}
      .set-tier-desc{font-size:11px;opacity:0.75;margin-top:2px}
      /* —— 词库分布表 —— */
      .set-worddist{margin-top:14px;padding:12px 14px;background:#efe6cf;border:1px solid rgba(43,43,43,0.18);border-radius:10px}
      .set-worddist-title{font-size:13px;font-weight:900;color:#514b42;letter-spacing:0.04em;margin-bottom:8px}
      .set-worddist-grid{display:grid;grid-template-columns:auto repeat(3,1fr);gap:6px 10px;align-items:center}
      .set-wd-h{font-size:12px;font-weight:900;color:#5a554c;text-align:center}
      .set-wd-rl{font-size:13px;font-weight:900;color:#2b2b2b}
      .set-wd-c{font-size:18px;font-weight:900;color:#2b2b2b;text-align:center;font-variant-numeric:tabular-nums}
      .set-qdist{margin-top:10px}
      /* —— 危险行 —— */
      .set-danger-row{display:flex;align-items:center;gap:14px;pointer-events:auto;padding:12px;background:#f5e8df;border:1px solid #c88768;border-radius:10px}
      .set-danger-mid{flex:1;display:flex;flex-direction:column;gap:3px}
      .set-danger-label{font-size:17px;font-weight:700;color:#5a1a04;display:flex;align-items:center;gap:8px}
      .set-danger-desc{font-size:12px;color:#5a554c;line-height:1.4}
      /* —— 按钮 —— */
      .set-btn-ghost{
        display:flex;align-items:center;gap:8px;min-height:44px;font-family:${UI_FONT};font-size:16px;font-weight:900;
        color:#2b2b2b;background:#f7f1e3;border:1px solid rgba(43,43,43,0.4);border-radius:999px;
        padding:8px 18px;cursor:pointer;
        transition:transform .16s ease;
      }
      .set-btn-ghost:hover{transform:translateX(-2px)}
      .set-btn-danger{
        min-height:44px;font-family:${UI_FONT};font-size:15px;font-weight:900;color:#fff8dd;
        background:#a53918;border:1px solid #5a1a04;border-radius:8px;
        padding:9px 20px;cursor:pointer;flex:none;
        transition:transform .12s ease,filter .12s ease;
      }
      .set-btn-danger:hover{transform:translateY(-1px);filter:brightness(1.06)}
      .set-btn-try{
        min-height:44px;font-family:${UI_FONT};font-size:14px;font-weight:900;color:#2b2b2b;
        background:#efe6cf;border:2px solid rgba(43,43,43,0.4);border-radius:999px;
        padding:5px 14px;cursor:pointer;flex:none;
        transition:transform .12s ease,filter .12s ease;
      }
      .set-btn-try:hover{transform:translateY(-1px);filter:brightness(1.06)}
      /* —— 标题区 —— */
      .set-header{display:flex;flex-direction:column;align-items:flex-start;gap:4px;margin:8px 0 18px}
      .set-h1{font-family:${UI_FONT};font-size:34px;font-weight:900;color:#2b2b2b;letter-spacing:0.02em}
      .set-subtitle{font-family:${UI_FONT};font-size:14px;color:#514b42}
      /* —— 焦点可见（a11y） —— */
      .settings-overlay :focus-visible{outline:3px solid #b56a0b;outline-offset:3px}
      /* —— 题目种子输入框 —— */
      .set-seed-input{
        font-family:${UI_FONT};font-size:14px;font-weight:900;color:#2b2b2b;
        background:#efe6cf;border:1px solid rgba(43,43,43,0.3);border-radius:8px;
        min-height:44px;padding:7px 12px;min-width:120px;max-width:180px;flex:none;
        transition:border-color .15s ease,box-shadow .15s ease;
      }
      .set-seed-input:focus{border-color:#b56a0b;box-shadow:0 0 0 3px rgba(181,106,11,0.2);outline:none}
      /* —— 入场动画 —— */
      @keyframes setCardIn{from{opacity:0;transform:translateY(8px) scale(0.99)}to{opacity:1;transform:translateY(0) scale(1)}}
      .set-cards > .set-card:nth-child(1){animation-delay:0ms}
      .set-cards > .set-card:nth-child(2){animation-delay:30ms}
      .set-cards > .set-card:nth-child(3){animation-delay:60ms}
      .set-cards > .set-card:nth-child(4){animation-delay:90ms}
      .set-status{min-height:18px;margin-top:8px;color:#3f7b3a;font-size:12px;line-height:1.4}
      .set-status[data-state="error"]{color:#8b2f18}
      @media (max-width:720px){
        .set-cards{grid-template-columns:1fr !important}
        .set-card-wide{grid-column:auto}
        .set-row{align-items:flex-start;flex-wrap:wrap}
        .set-label{flex:1;min-width:120px}
        .set-seg{width:100%}
        .set-seg-btn{flex:1}
        .set-tier{grid-template-columns:1fr}
        .set-seed-input{max-width:none;flex:1}
        .set-danger-row{align-items:flex-start;flex-wrap:wrap}
        .set-danger-mid{min-width:calc(100% - 58px)}
        .set-btn-danger{margin-left:58px}
      }
      /* —— reduced motion —— */
      @media (prefers-reduced-motion:reduce){
        .set-card{animation:none !important}
        .set-toggle-thumb,.set-slider,.set-seg-btn,.set-tier-btn,.set-btn-ghost,.set-btn-danger,.set-btn-try{transition:none !important}
      }
    `;
    document.head.appendChild(style);
  }

  private _buildOverlay(): void {
    const settings = loadSettings();

    this.overlay = document.createElement('div');
    this.overlay.className = 'settings-overlay';
    this.overlay.style.cssText = [
      'position:fixed',
      'inset:0',
      'pointer-events:none',
      'z-index:100',
      'display:flex',
      'flex-direction:column',
      'align-items:center',
      'padding:max(78px,env(safe-area-inset-top) + 54px) max(16px,env(safe-area-inset-right)) max(28px,env(safe-area-inset-bottom)) max(16px,env(safe-area-inset-left))',
      'box-sizing:border-box',
      'overflow-y:auto',
    ].join(';');

    // 返回按钮（左上角，fixed）
    this.overlay.appendChild(this._backButton());

    const shell = document.createElement('div');
    shell.className = 'set-shell';

    // 标题区
    const header = document.createElement('div');
    header.className = 'set-header';
    const h1 = document.createElement('div');
    h1.className = 'set-h1';
    h1.textContent = t('settings.title');
    const sub = document.createElement('div');
    sub.className = 'set-subtitle';
    sub.textContent = t('settings.subtitle');
    header.appendChild(h1);
    header.appendChild(sub);
    shell.appendChild(header);

    // 分组容器：桌面双列，窄屏由样式降为单列
    const cards = document.createElement('div');
    cards.className = 'set-cards';
    cards.style.cssText = ['display:grid', 'grid-template-columns:repeat(2,minmax(0,1fr))', 'gap:16px', 'width:100%'].join(';');

    cards.appendChild(this._languageCard(settings));
    cards.appendChild(this._audioCard(settings));
    cards.appendChild(this._controlCard(settings));
    cards.appendChild(this._difficultyCard());
    cards.appendChild(this._aiCard(settings));
    cards.appendChild(this._dataCard());

    shell.appendChild(cards);
    this.overlay.appendChild(shell);
    document.body.appendChild(this.overlay);

    // 初始化滑块禁用态与填充
    this._applySlidersDisabled(settings.muted);
  }

  /** 分组工厂：统一纸片表面与标题层级，避免每个区段各自发明样式。 */
  private _card(_rotate: number, ...children: HTMLElement[]): HTMLDivElement {
    const card = document.createElement('div');
    card.className = 'set-card';
    children.forEach((c) => card.appendChild(c));
    return card;
  }

  /** 区段头：圆形图标徽章 + 标题 + 说明 */
  private _head(icon: string, title: string, desc: string): HTMLDivElement {
    const head = document.createElement('div');
    head.className = 'set-head';
    const badge = document.createElement('div');
    badge.className = 'set-badge';
    badge.innerHTML = icon;
    const text = document.createElement('div');
    text.className = 'set-head-text';
    const t = document.createElement('div');
    t.className = 'set-title';
    t.textContent = title;
    const d = document.createElement('div');
    d.className = 'set-desc';
    d.textContent = desc;
    text.appendChild(t);
    text.appendChild(d);
    head.appendChild(badge);
    head.appendChild(text);
    return head;
  }

  private _backButton(): HTMLButtonElement {
    const back = document.createElement('button');
    back.type = 'button';
    back.className = 'set-btn-ghost';
    back.style.cssText = ['position:fixed', 'top:22px', 'left:24px', 'z-index:101', 'pointer-events:auto'].join(';');
    back.innerHTML = `${ICON_ARROW_LEFT}<span>${t('common.back')}</span>`;
    back.addEventListener('click', (ev) => {
      ev.stopPropagation();
      this._backToTitle();
    });
    return back;
  }

  // ——— 语言卡 ———

  private _languageCard(s: SettingsData): HTMLDivElement {
    const langSeg = this._segmented<Lang>({
      options: [
        { value: 'zh', text: t('settings.langZh') },
        { value: 'en', text: t('settings.langEn') },
      ],
      value: s.language,
      onSelect: (v) => {
        setLang(v);
        sfx.play('ui');
        // 切换语言后整页重渲染，即时反映新语言
        this._rerender();
      },
    });
    const langLabel = document.createElement('div');
    langLabel.className = 'set-label';
    langLabel.style.flex = '1';
    langLabel.textContent = t('settings.language');
    const langIcon = document.createElement('span');
    langIcon.innerHTML = ICON_LANGUAGES;
    langIcon.style.color = 'rgba(43,43,43,0.7)';
    const langRow = document.createElement('div');
    langRow.className = 'set-row';
    langRow.appendChild(langIcon);
    langRow.appendChild(langLabel);
    langRow.appendChild(langSeg);

    return this._card(0.5, this._head(ICON_LANGUAGES, t('settings.language'), t('settings.langZh') + ' / ' + t('settings.langEn')), langRow);
  }

  // ——— 音频卡 ———

  private _audioCard(s: SettingsData): HTMLDivElement {
    const musicRow = this._sliderRow({
      label: t('settings.musicVolume'),
      value: s.musicVolume,
      onInput: (v) => {
        music.setMusicVolume(v);
        this._persist({ musicVolume: v });
      },
    });
    this.sliders.push(musicRow.slider);
    const sfxRow = this._sliderRow({
      label: t('settings.sfxVolume'),
      value: s.sfxVolume,
      onInput: (v) => {
        sfx.setSfxVolume(v);
        this._persist({ sfxVolume: v });
      },
      onTry: () => sfx.play('interact'),
    });
    this.sliders.push(sfxRow.slider);

    // 静音 toggle
    const muteToggle = this._toggle(s.muted, (next) => {
      music.setMuted(next);
      sfx.setMuted(next);
      this._persist({ muted: next });
      this._applySlidersDisabled(next);
      if (!next) sfx.play('ui');
    });
    muteToggle.ariaLabel = t('settings.muted');
    const muteIcon = document.createElement('span');
    muteIcon.innerHTML = s.muted ? ICON_VOLUME_OFF : ICON_VOLUME;
    muteIcon.style.color = 'rgba(43,43,43,0.7)';
    muteToggle.addEventListener('click', () => {
      muteIcon.innerHTML = muteToggle.getAttribute('aria-checked') === 'true' ? ICON_VOLUME_OFF : ICON_VOLUME;
    });
    const muteLabel = document.createElement('div');
    muteLabel.className = 'set-label';
    muteLabel.style.flex = '1';
    muteLabel.textContent = t('settings.muted');
    const muteRow = document.createElement('div');
    muteRow.className = 'set-row';
    muteRow.style.marginTop = '4px';
    muteRow.appendChild(muteIcon);
    muteRow.appendChild(muteLabel);
    muteRow.appendChild(muteToggle);

    return this._card(-0.5, this._head(ICON_VOLUME, t('settings.audio'), t('settings.audioDesc')), musicRow.row, sfxRow.row, muteRow);
  }

  /**
   * 滑块行：标签 + 填充滑块 + 百分比 +（可选）试听按钮。
   * 返回行容器与 slider 引用，便于静音时统一置灰。
   */
  private _sliderRow(opts: {
    label: string;
    value: number;
    onInput: (v: number) => void;
    onTry?: () => void;
  }): { row: HTMLDivElement; slider: HTMLInputElement } {
    const row = document.createElement('div');
    row.className = 'set-row';

    const label = document.createElement('div');
    label.className = 'set-label';
    label.textContent = opts.label;
    row.appendChild(label);

    const slider = document.createElement('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '1';
    slider.step = '0.01';
    slider.value = String(opts.value);
    slider.className = 'set-slider';
    slider.setAttribute('aria-label', opts.label);
    this._applySliderFill(slider);
    slider.addEventListener('input', () => {
      const v = parseFloat(slider.value);
      this._applySliderFill(slider);
      opts.onInput(v);
    });
    row.appendChild(slider);

    const pct = document.createElement('div');
    pct.className = 'set-value';
    pct.textContent = `${Math.round(opts.value * 100)}%`;
    slider.addEventListener('input', () => {
      pct.textContent = `${Math.round(parseFloat(slider.value) * 100)}%`;
    });
    row.appendChild(pct);

    if (opts.onTry) {
      const tryBtn = document.createElement('button');
      tryBtn.type = 'button';
      tryBtn.className = 'set-btn-try';
      tryBtn.textContent = t('settings.try');
      tryBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        opts.onTry!();
      });
      row.appendChild(tryBtn);
    }

    return { row, slider };
  }

  /** 更新滑块填充进度（CSS 变量 --pct） */
  private _applySliderFill(slider: HTMLInputElement): void {
    const v = parseFloat(slider.value);
    slider.style.setProperty('--pct', `${Math.round(v * 100)}%`);
  }

  /** toggle 组件：拨片位移 + 背景变化，状态不仅靠颜色 */
  private _toggle(checked: boolean, onToggle: (next: boolean) => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'set-toggle';
    btn.role = 'switch';
    btn.setAttribute('aria-checked', String(checked));
    const thumb = document.createElement('span');
    thumb.className = 'set-toggle-thumb';
    btn.appendChild(thumb);
    btn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const next = btn.getAttribute('aria-checked') !== 'true';
      btn.setAttribute('aria-checked', String(next));
      onToggle(next);
    });
    return btn;
  }

  /** 分段按钮组（统一词汇：二态/三态通用，选中态 aria-pressed） */
  private _segmented<T extends string>(opts: {
    options: { value: T; text: string }[];
    value: T;
    onSelect: (v: T) => void;
  }): HTMLDivElement {
    const group = document.createElement('div');
    group.className = 'set-seg';
    group.setAttribute('role', 'group');
    const btns: Record<string, HTMLButtonElement> = {};
    const apply = (v: T) => {
      for (const [k, b] of Object.entries(btns)) {
        b.setAttribute('aria-pressed', String(k === String(v)));
      }
    };
    opts.options.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'set-seg-btn';
      btn.textContent = opt.text;
      btn.setAttribute('aria-pressed', String(opt.value === opts.value));
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        apply(opt.value);
        opts.onSelect(opt.value);
      });
      btns[String(opt.value)] = btn;
      group.appendChild(btn);
    });
    return group;
  }

  // ——— 控制卡 ———

  private _controlCard(s: SettingsData): HTMLDivElement {
    // 屏幕方向：二态 toggle + 右侧状态文字
    const orientToggle = this._toggle(s.orientation === 'landscape', (next) => {
      const pref: OrientationPref = next ? 'landscape' : 'auto';
      orientStatus.textContent = next ? t('settings.landscape') : t('settings.auto');
      orientStatus.style.color = next ? '#9a5a00' : '#5a554c';
      this._persist({ orientation: pref });
      this._applyOrientation(pref);
      sfx.play('ui');
    });
    const orientIcon = document.createElement('span');
    orientIcon.innerHTML = ICON_SMARTPHONE;
    orientIcon.style.color = 'rgba(43,43,43,0.7)';
    const orientLabel = document.createElement('div');
    orientLabel.className = 'set-label';
    orientLabel.style.flex = '1';
    orientLabel.textContent = t('settings.orientation');
    const orientStatus = document.createElement('span');
    orientStatus.style.cssText = ['font-size:14px', 'font-weight:900', `color:${s.orientation === 'landscape' ? '#9a5a00' : '#5a554c'}`].join(';');
    orientStatus.textContent = s.orientation === 'landscape' ? t('settings.landscape') : t('settings.auto');
    const orientRow = document.createElement('div');
    orientRow.className = 'set-row';
    orientRow.appendChild(orientIcon);
    orientRow.appendChild(orientLabel);
    orientRow.appendChild(orientStatus);
    orientRow.appendChild(orientToggle);

    // 触屏控制：三态分段组
    const touchIcon = document.createElement('span');
    touchIcon.innerHTML = ICON_GAMEPAD;
    touchIcon.style.color = 'rgba(43,43,43,0.7)';
    const touchLabel = document.createElement('div');
    touchLabel.className = 'set-label';
    touchLabel.style.flex = '1';
    touchLabel.textContent = t('settings.touch');
    const touchSeg = this._segmented<TouchControlsPref>({
      options: [
        { value: 'auto', text: t('settings.touchAuto') },
        { value: 'on', text: t('settings.touchOn') },
        { value: 'off', text: t('settings.touchOff') },
      ],
      value: s.touchControls,
      onSelect: (v) => {
        this._persist({ touchControls: v });
        sfx.play('ui');
      },
    });
    const touchRow = document.createElement('div');
    touchRow.className = 'set-row';
    touchRow.appendChild(touchIcon);
    touchRow.appendChild(touchLabel);
    touchRow.appendChild(touchSeg);

    return this._card(0.4, this._head(ICON_GAMEPAD, t('settings.control'), t('settings.controlDesc')), orientRow, touchRow);
  }

  /** 持久化方向偏好并尝试锁定/解锁屏幕（best-effort，失败静默） */
  private _applyOrientation(pref: OrientationPref): void {
    // 部分浏览器/TS lib 未声明 lock，按 any 调用；iOS 非 PWA 不可用，失败静默
    const orient = screen.orientation as unknown as { lock?: (o: string) => Promise<void>; unlock?: () => void } | undefined;
    if (!orient) return;
    if (pref === 'landscape' && orient.lock) {
      orient.lock('landscape').catch(() => {
        // iOS Safari 非 PWA 不支持，静默失败，由 WorldScene 提供旋转提示兜底
      });
    } else if (orient.unlock) {
      orient.unlock();
    }
  }

  // ——— 难度卡 ———

  /**
   * 难度卡：先渲染完整结构（按钮未选中），异步读存档后选中当前项，
   * 避免旧实现 placeholder 空白闪现。
   */
  private _difficultyCard(): HTMLDivElement {
    const wrap = document.createElement('div');

    const stdSub = document.createElement('div');
    stdSub.className = 'set-sub';
    stdSub.textContent = t('settings.stdMethod');
    wrap.appendChild(stdSub);

    // 难度定义方式：先按默认 cefr 渲染，加载后修正
    const stdSeg = this._segmented<DifficultyStandard>({
      options: [
        { value: 'cefr', text: t('levelSelect.stdCefr') },
        { value: 'frequency', text: t('levelSelect.stdFrequency') },
      ],
      value: 'cefr',
      onSelect: (v) => {
        this._diff.standard = v;
        void this._saveDiff();
        sfx.play('ui');
      },
    });
    wrap.appendChild(stdSeg);

    const tierSub = document.createElement('div');
    tierSub.className = 'set-sub';
    tierSub.textContent = t('settings.tier');
    wrap.appendChild(tierSub);

    const tierGroup = document.createElement('div');
    tierGroup.className = 'set-tier';
    tierGroup.setAttribute('role', 'group');
    tierGroup.setAttribute('aria-label', t('settings.tier'));
    const tierOpts: { value: DifficultyTier; text: string; desc: string }[] = [
      { value: 1, text: t('levelSelect.tier1'), desc: t('levelSelect.tier1Desc') },
      { value: 2, text: t('levelSelect.tier2'), desc: t('levelSelect.tier2Desc') },
      { value: 3, text: t('levelSelect.tier3'), desc: t('levelSelect.tier3Desc') },
    ];
    const tierBtns: Record<number, HTMLButtonElement> = {};
    const applyTier = (v: DifficultyTier) => {
      for (const [k, b] of Object.entries(tierBtns)) {
        b.setAttribute('aria-pressed', String(Number(k) === v));
      }
    };
    tierOpts.forEach((opt) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'set-tier-btn';
      btn.innerHTML = `<div class="set-tier-name">${opt.text}</div><div class="set-tier-desc">${opt.desc}</div>`;
      btn.setAttribute('aria-pressed', 'false');
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        applyTier(opt.value);
        this._diff.tier = opt.value;
        void this._saveDiff();
        sfx.play('ui');
      });
      tierBtns[opt.value] = btn;
      tierGroup.appendChild(btn);
    });
    wrap.appendChild(tierGroup);

    // 过滤 A1 基础题开关
    wrap.appendChild(this._filterBasicRow(loadSettings()));

    // 词库分布：等级档 / 词频两种标准下各档位的单词数
    wrap.appendChild(this._wordDistribution());
    // 题目分布：等级档 / 词频两种标准下各档位的题目数
    wrap.appendChild(this._questionDistribution());

    const hint = document.createElement('div');
    hint.className = 'set-hint';
    hint.textContent = t('levelSelect.difficultyHint');
    wrap.appendChild(hint);

    // 题目种子行：显示当前种子 + 可输入新种子 + 一键刷新
    const seedSub = document.createElement('div');
    seedSub.className = 'set-sub';
    seedSub.textContent = t('settings.questionSeed');
    wrap.appendChild(seedSub);

    const seedRow = document.createElement('div');
    seedRow.className = 'set-row';

    const seedIcon = document.createElement('span');
    seedIcon.innerHTML = ICON_SPARKLES;
    seedIcon.style.color = 'rgba(43,43,43,0.7)';
    seedRow.appendChild(seedIcon);

    const seedLabel = document.createElement('div');
    seedLabel.className = 'set-label';
    seedLabel.style.flex = '1';
    seedLabel.textContent = t('settings.questionSeed');
    seedRow.appendChild(seedLabel);

    const seedInput = document.createElement('input');
    seedInput.type = 'text';
    seedInput.className = 'set-seed-input';
    seedInput.value = this._diff.questionSeed;
    seedInput.placeholder = t('settings.seedPh');
    seedInput.setAttribute('aria-label', t('settings.questionSeed'));
    seedInput.maxLength = 32;
    seedRow.appendChild(seedInput);

    const refreshBtn = document.createElement('button');
    refreshBtn.type = 'button';
    refreshBtn.className = 'set-btn-try';
    refreshBtn.innerHTML = `${ICON_RESET}<span style="margin-left:6px">${t('settings.refreshSeed')}</span>`;
    refreshBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      const next = generateSeed();
      seedInput.value = next;
      void this._applySeed(next);
    });
    seedRow.appendChild(refreshBtn);

    // 输入框失焦/回车提交：非空且与当前不同才换种子（空串视为不变，避免误清进度）
    const submit = () => {
      const v = seedInput.value.trim();
      if (v && v !== this._diff.questionSeed) {
        seedInput.value = v;
        void this._applySeed(v);
      } else {
        seedInput.value = this._diff.questionSeed;
      }
    };
    seedInput.addEventListener('change', (ev) => { ev.stopPropagation(); submit(); });
    seedInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') { ev.preventDefault(); seedInput.blur(); }
    });
    wrap.appendChild(seedRow);

    const seedHint = document.createElement('div');
    seedHint.className = 'set-hint';
    seedHint.textContent = t('settings.questionSeedHint');
    wrap.appendChild(seedHint);

    // 异步读存档，修正选中态
    void this._loadDifficulty().then(({ tier, standard, questionSeed }) => {
      applyTier(tier);
      // 修正分段组选中态（先渲染用了默认 cefr）
      const stdText = standard === 'cefr' ? t('levelSelect.stdCefr') : t('levelSelect.stdFrequency');
      stdSeg.querySelectorAll('button').forEach((b) => {
        b.setAttribute('aria-pressed', String(b.textContent === stdText));
      });
      // 修正种子输入框（先渲染用了默认种子）
      seedInput.value = questionSeed;
    });

    const card = this._card(-0.4, this._head(ICON_SPARKLES, t('settings.difficulty'), t('settings.difficultyDesc')), wrap);
    card.classList.add('set-card-wide');
    return card;
  }

  /** 词库分布表：等级档 / 词频两种标准下各档位（基础/进阶/大师）的单词数 */
  private _wordDistribution(): HTMLDivElement {
    const wrap = document.createElement('div');
    wrap.className = 'set-worddist';
    const title = document.createElement('div');
    title.className = 'set-worddist-title';
    title.textContent = t('settings.wordDist');
    wrap.appendChild(title);

    const grid = document.createElement('div');
    grid.className = 'set-worddist-grid';
    // 表头行：左上角占位 + 三档标签
    grid.appendChild(document.createElement('div'));
    for (const label of [t('levelSelect.tier1'), t('levelSelect.tier2'), t('levelSelect.tier3')]) {
      const h = document.createElement('div');
      h.className = 'set-wd-h';
      h.textContent = label;
      grid.appendChild(h);
    }
    // 等级档行
    const cefrLabel = document.createElement('div');
    cefrLabel.className = 'set-wd-rl';
    cefrLabel.textContent = t('settings.stdCefrShort');
    grid.appendChild(cefrLabel);
    for (const n of CEFR_WORD_COUNTS) {
      const c = document.createElement('div');
      c.className = 'set-wd-c';
      c.textContent = String(n);
      grid.appendChild(c);
    }
    // 词频行
    const freqLabel = document.createElement('div');
    freqLabel.className = 'set-wd-rl';
    freqLabel.textContent = t('settings.stdFreqShort');
    grid.appendChild(freqLabel);
    for (const n of FREQ_WORD_COUNTS) {
      const c = document.createElement('div');
      c.className = 'set-wd-c';
      c.textContent = String(n);
      grid.appendChild(c);
    }
    wrap.appendChild(grid);
    return wrap;
  }

  /** 题目分布表：等级档 / 词频两种标准下各档位（基础/进阶/大师）的题目数 */
  private _questionDistribution(): HTMLDivElement {
    const wrap = document.createElement('div');
    wrap.className = 'set-worddist set-qdist';
    const title = document.createElement('div');
    title.className = 'set-worddist-title';
    title.textContent = t('settings.questionDist');
    wrap.appendChild(title);

    const grid = document.createElement('div');
    grid.className = 'set-worddist-grid';
    // 表头行：左上角占位 + 三档标签
    grid.appendChild(document.createElement('div'));
    for (const label of [t('levelSelect.tier1'), t('levelSelect.tier2'), t('levelSelect.tier3')]) {
      const h = document.createElement('div');
      h.className = 'set-wd-h';
      h.textContent = label;
      grid.appendChild(h);
    }
    // 等级档行
    const cefrLabel = document.createElement('div');
    cefrLabel.className = 'set-wd-rl';
    cefrLabel.textContent = t('settings.stdCefrShort');
    grid.appendChild(cefrLabel);
    for (const n of CEFR_QUESTION_COUNTS) {
      const c = document.createElement('div');
      c.className = 'set-wd-c';
      c.textContent = String(n);
      grid.appendChild(c);
    }
    // 词频行
    const freqLabel = document.createElement('div');
    freqLabel.className = 'set-wd-rl';
    freqLabel.textContent = t('settings.stdFreqShort');
    grid.appendChild(freqLabel);
    for (const n of FREQ_QUESTION_COUNTS) {
      const c = document.createElement('div');
      c.className = 'set-wd-c';
      c.textContent = String(n);
      grid.appendChild(c);
    }
    wrap.appendChild(grid);
    return wrap;
  }

  /** 难度区运行时态：加载完成前用默认值占位，加载后同步 */
  private _diff: { tier: DifficultyTier; standard: DifficultyStandard; questionSeed: string } = {
    tier: 1,
    standard: 'cefr',
    questionSeed: '',
  };

  private async _loadDifficulty(): Promise<{ tier: DifficultyTier; standard: DifficultyStandard; questionSeed: string }> {
    const data = await new SaveStore().load();
    this._diff.tier = data.difficultySetting.tier;
    this._diff.standard = data.difficultySetting.standard;
    this._diff.questionSeed = data.questionSeed;
    return this._diff;
  }

  private async _saveDiff(): Promise<void> {
    await new SaveStore().updateDifficultySetting(this._diff.tier, this._diff.standard);
  }

  /**
   * 应用新题目种子：持久化种子 + 清题目进度（换种子=换一轮题目，
   * 旧 completedSlots 对应的具体题目已不存在）。保留解锁与自制物体。
   */
  private async _applySeed(seed: string): Promise<void> {
    this._diff.questionSeed = seed;
    const store = new SaveStore();
    await store.updateQuestionSeed(seed);
    await store.clearChallengeProgress();
    sfx.play('ui');
  }

  /** 过滤 A1 基础题 toggle 行：开启后排除答案全为 CEFR A1 级词汇的题目 */
  private _filterBasicRow(s: SettingsData): HTMLDivElement {
    const row = document.createElement('div');
    row.className = 'set-row';
    row.style.marginTop = '14px';

    const toggle = this._toggle(s.filterBasicQuestions, (next) => {
      this._persist({ filterBasicQuestions: next });
      sfx.play('ui');
    });
    toggle.ariaLabel = t('settings.filterBasic');

    const label = document.createElement('div');
    label.className = 'set-label';
    label.style.flex = '1';
    label.textContent = t('settings.filterBasic');

    const hint = document.createElement('span');
    hint.style.cssText = ['font-size:12px', 'color:#5a554c', 'line-height:1.4', 'flex:none', 'max-width:200px'].join(';');
    hint.textContent = t('settings.filterBasicHint');

    row.appendChild(toggle);
    row.appendChild(label);
    row.appendChild(hint);
    return row;
  }

  // ——— AI 支持卡 ———

  /**
   * AI 卡：开关 + Base URL / API Key / Model 输入框 + 测试连接。
   * 输入框 input 事件即时持久化（与滑块同风格）；测试连接实时读取三个输入框
   * 当前值构建 ChatConfig，不依赖已保存的 settings，保证"填完立刻测试"可用。
   */
  private _aiCard(s: SettingsData): HTMLDivElement {
    const wrap = document.createElement('div');

    // 开关行
    const toggle = this._toggle(s.aiEnabled, (next) => {
      this._persist({ aiEnabled: next });
      sfx.play('ui');
    });
    toggle.ariaLabel = t('settings.aiEnabled');
    const toggleLabel = document.createElement('div');
    toggleLabel.className = 'set-label';
    toggleLabel.style.flex = '1';
    toggleLabel.textContent = t('settings.aiEnabled');
    const toggleRow = document.createElement('div');
    toggleRow.className = 'set-row';
    toggleRow.appendChild(toggle);
    toggleRow.appendChild(toggleLabel);
    wrap.appendChild(toggleRow);

    // 使用 AI 生成物品开关（与 AI 对话引导独立）
    const aiGenToggle = this._toggle(s.aiGenerate, (next) => {
      this._persist({ aiGenerate: next });
      sfx.play('ui');
    });
    aiGenToggle.ariaLabel = t('settings.aiGenerate');
    const aiGenLabel = document.createElement('div');
    aiGenLabel.className = 'set-label';
    aiGenLabel.style.flex = '1';
    aiGenLabel.textContent = t('settings.aiGenerate');
    const aiGenRow = document.createElement('div');
    aiGenRow.className = 'set-row';
    aiGenRow.appendChild(aiGenToggle);
    aiGenRow.appendChild(aiGenLabel);
    wrap.appendChild(aiGenRow);

    // 开关行说明（AI 支持卡头部已给总说明，此处补充生成物品子能力的行为）
    const aiGenHint = document.createElement('div');
    aiGenHint.className = 'set-hint';
    aiGenHint.textContent = t('settings.aiGenerateDesc');
    wrap.appendChild(aiGenHint);

    // 三个输入框：Base URL / API Key / Model
    const baseUrlInput = this._aiInput('aiBaseUrl', 'text', s.aiBaseUrl, t('settings.aiBaseUrlPh'));
    baseUrlInput.setAttribute('aria-label', t('settings.aiBaseUrl'));
    wrap.appendChild(this._aiInputRow(t('settings.aiBaseUrl'), baseUrlInput));

    const apiKeyInput = this._aiInput('aiApiKey', 'password', s.aiApiKey, '');
    apiKeyInput.setAttribute('aria-label', t('settings.aiApiKey'));
    apiKeyInput.setAttribute('autocomplete', 'off');
    wrap.appendChild(this._aiInputRow(t('settings.aiApiKey'), apiKeyInput));

    const modelInput = this._aiInput('aiModel', 'text', s.aiModel, t('settings.aiModelPh'));
    modelInput.setAttribute('aria-label', t('settings.aiModel'));
    wrap.appendChild(this._aiInputRow(t('settings.aiModel'), modelInput));

    // 思考开关 + 思考等级滑条（默认关闭思考，等级默认中等=1）
    const thinkToggle = this._toggle(s.aiThinking, (next) => {
      this._persist({ aiThinking: next });
      sfx.play('ui');
    });
    thinkToggle.ariaLabel = t('settings.aiThinking');
    const thinkLabel = document.createElement('div');
    thinkLabel.className = 'set-label';
    thinkLabel.style.flex = '1';
    thinkLabel.textContent = t('settings.aiThinking');
    const thinkRow = document.createElement('div');
    thinkRow.className = 'set-row';
    thinkRow.appendChild(thinkToggle);
    thinkRow.appendChild(thinkLabel);
    wrap.appendChild(thinkRow);

    // 思考等级滑条：0/1/2 三档（低/中/高），跟随思考开关禁用
    const levelSlider = document.createElement('input');
    levelSlider.type = 'range';
    levelSlider.min = '0';
    levelSlider.max = '2';
    levelSlider.step = '1';
    levelSlider.value = String(s.aiThinkingLevel);
    levelSlider.className = 'set-slider';
    levelSlider.setAttribute('aria-label', t('settings.aiThinkingLevel'));
    this._applySliderFill(levelSlider);
    levelSlider.disabled = !s.aiThinking;
    const levelValue = document.createElement('div');
    levelValue.className = 'set-value';
    levelValue.textContent = t('settings.aiLevel' + s.aiThinkingLevel as 'settings.aiLevel0');
    levelSlider.addEventListener('input', () => {
      const v = parseInt(levelSlider.value, 10) as 0 | 1 | 2;
      this._applySliderFill(levelSlider);
      levelValue.textContent = t(`settings.aiLevel${v}`);
      this._persist({ aiThinkingLevel: v });
    });
    thinkToggle.addEventListener('click', () => {
      levelSlider.disabled = thinkToggle.getAttribute('aria-checked') !== 'true';
    });
    const levelLabel = document.createElement('div');
    levelLabel.className = 'set-label';
    levelLabel.style.flex = '1';
    levelLabel.textContent = t('settings.aiThinkingLevel');
    const levelRow = document.createElement('div');
    levelRow.className = 'set-row';
    levelRow.appendChild(levelLabel);
    levelRow.appendChild(levelSlider);
    levelRow.appendChild(levelValue);
    wrap.appendChild(levelRow);

    // 测试连接按钮 + 状态行
    const status = document.createElement('div');
    status.className = 'set-status';
    status.setAttribute('aria-live', 'polite');
    const testBtn = document.createElement('button');
    testBtn.type = 'button';
    testBtn.className = 'set-btn-try';
    testBtn.textContent = t('settings.aiTest');
    testBtn.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      testBtn.disabled = true;
      status.textContent = t('settings.aiTestLoading');
      status.dataset.state = '';
      const result = await testConnection({
        baseUrl: baseUrlInput.value.trim(),
        apiKey: apiKeyInput.value.trim(),
        model: modelInput.value.trim(),
      });
      testBtn.disabled = false;
      if (result.ok) {
        status.dataset.state = '';
        status.textContent = t('settings.aiTestOk');
      } else {
        status.dataset.state = 'error';
        status.textContent = t('settings.aiTestFail', { msg: result.message ?? String(result.status ?? '') });
      }
    });
    const testRow = document.createElement('div');
    testRow.className = 'set-row';
    testRow.appendChild(testBtn);
    wrap.appendChild(testRow);
    wrap.appendChild(status);

    const hint = document.createElement('div');
    hint.className = 'set-hint';
    hint.textContent = t('settings.aiConfigHint');
    wrap.appendChild(hint);

    return this._card(0.3, this._head(ICON_SPARKLES, t('settings.ai'), t('settings.aiDesc')), wrap);
  }

  /** AI 输入框：非受控，input 事件即时持久化到指定字段（与滑块 onInput 同风格） */
  private _aiInput(
    field: 'aiBaseUrl' | 'aiApiKey' | 'aiModel',
    type: 'text' | 'password',
    value: string,
    placeholder: string,
  ): HTMLInputElement {
    const input = document.createElement('input');
    input.type = type;
    input.className = 'set-seed-input';
    input.value = value;
    input.placeholder = placeholder;
    input.spellcheck = false;
    input.addEventListener('input', () => {
      this._persist({ [field]: input.value.trim() });
    });
    return input;
  }

  /** AI 输入行：标签 + 输入框 */
  private _aiInputRow(label: string, input: HTMLInputElement): HTMLDivElement {
    const row = document.createElement('div');
    row.className = 'set-row';
    const l = document.createElement('div');
    l.className = 'set-label';
    l.textContent = label;
    row.appendChild(l);
    row.appendChild(input);
    return row;
  }

  // ——— 数据卡 ———

  private _dataCard(): HTMLDivElement {
    const iconBadge = document.createElement('div');
    iconBadge.className = 'set-badge';
    iconBadge.innerHTML = ICON_TRASH;

    const mid = document.createElement('div');
    mid.className = 'set-danger-mid';
    const label = document.createElement('div');
    label.className = 'set-danger-label';
    label.innerHTML = `${ICON_TRASH}<span>${t('settings.clearSave')}</span>`;
    const desc = document.createElement('div');
    desc.className = 'set-danger-desc';
    desc.textContent = t('settings.clearConfirmMsg');
    mid.appendChild(label);
    mid.appendChild(desc);

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'set-btn-danger';
    btn.textContent = t('settings.clear');
    const status = document.createElement('div');
    status.className = 'set-status';
    status.setAttribute('aria-live', 'polite');
    btn.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      status.textContent = '';
      status.dataset.state = '';
      const ok = await confirmDialog({
        title: t('settings.clearConfirmTitle'),
        message: t('settings.clearConfirmMsg'),
        confirmText: t('settings.clear'),
      });
      if (!ok) return;
      try {
        await new SaveStore().clear();
        sfx.play('ui');
        status.textContent = loadSettings().language === 'zh' ? '存档已清除' : 'Save cleared';
      } catch {
        status.dataset.state = 'error';
        status.textContent = loadSettings().language === 'zh' ? '清除存档失败，请重试' : 'Could not clear save. Try again.';
      }
    });

    const row = document.createElement('div');
    row.className = 'set-danger-row';
    row.appendChild(iconBadge);
    row.appendChild(mid);
    row.appendChild(btn);

    const card = this._card(0.5, this._head(ICON_TRASH, t('settings.data'), t('settings.dataDesc')), row);
    card.appendChild(status);
    card.classList.add('set-card-wide');
    return card;
  }

  // ——— 通用辅助 ———

  /** 持久化单字段设置（合并当前设置后写回） */
  private _persist(patch: Partial<SettingsData>): void {
    saveSettings({ ...loadSettings(), ...patch });
  }

  /** 静音时置灰滑块，非静音时恢复 */
  private _applySlidersDisabled(muted: boolean): void {
    this.sliders.forEach((s) => {
      s.disabled = muted;
    });
  }

  /** 切换语言后整页重渲染：清空 overlay 重建，保留样式表 */
  private _rerender(): void {
    this.sliders = [];
    this.overlay?.remove();
    this._buildOverlay();
  }

  private _backToTitle(): void {
    this.overlay?.remove();
    this.scene.start('TitleScene');
  }

  shutdown(): void {
    this.overlay?.remove();
    document.getElementById('settings-style')?.remove();
  }
}
