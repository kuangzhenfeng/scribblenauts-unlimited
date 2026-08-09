/**
 * AI 生成物品的视觉规格 —— 结构化矢量指令契约 + 容错归一化。
 *
 * 渲染器按 parts 指令实时绘制"涂鸦风格"矢量物体：AI 输出 JSON 图元
 * （多边形/椭圆/圆/线段/语义特征）描述物体的每个部件，渲染器用 Phaser
 * Graphics 逐部件绘制，形成有细节的卡通物体（眼睛/轮子/高光等）。
 *
 * 设计原则：
 * - 纯逻辑、零 Phaser 依赖、可在 node 单测（与 director 同层）；
 * - 坐标统一用 0~1 归一化（相对视觉画布，中心≈0.5），与物理 w/h 解耦，
 *   AI 无需按每种尺寸重新换算坐标，输出更稳定；
 * - normalizeParts 做容错：非法部件丢弃、坐标钳制、字段回退默认，
 *   保证 AI 输出不可靠时渲染器仍有安全兜底。
 */

/** 部件类型：polygon 手绘多边形 / ellipse 椭圆 / circle 圆 / line 线段 / feature 语义特征 */
export type AiPartType = 'polygon' | 'ellipse' | 'circle' | 'line' | 'feature';

/** 语义特征种类：渲染器用固定几何绘制，AI 只给位置/尺寸/颜色（画眼睛比手绘多边形稳定） */
export type AiFeatureKind = 'eye' | 'wheel' | 'mouth' | 'highlight' | 'antenna';

/** 部件公共字段 */
export interface AiPartBase {
  /** 填充色 #RRGGBB（默认 #8b94a8） */
  fill?: string;
  /** 描边色 #RRGGBB（默认 #1b2233 粗黑描边） */
  stroke?: string;
  /** 描边宽度（默认 3，paper 风格） */
  strokeWidth?: number;
  /** 绘制顺序：0=背景 1=主体 2=前景（默认 1） */
  layer?: 0 | 1 | 2;
  /** 手绘抖动幅度（默认 0.6，仅 polygon 应用） */
  jitter?: number;
}

/** 闭合多边形：points 为顶点数组（0~1 相对画布，中心≈(0.5,0.5)） */
export interface AiPolygonPart extends AiPartBase {
  type: 'polygon';
  points: [number, number][];
}

/** 椭圆：中心 (x,y)，半轴 rx/ry（0~1 相对画布） */
export interface AiEllipsePart extends AiPartBase {
  type: 'ellipse';
  x: number;
  y: number;
  rx: number;
  ry: number;
}

/** 圆：中心 (x,y)，半径 r */
export interface AiCirclePart extends AiPartBase {
  type: 'circle';
  x: number;
  y: number;
  r: number;
}

/** 线段：起点 (x1,y1) → 终点 (x2,y2) */
export interface AiLinePart extends AiPartBase {
  type: 'line';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

/** 语义特征：kind 由渲染器按固定几何绘制，size 为特征尺寸 */
export interface AiFeaturePart extends AiPartBase {
  type: 'feature';
  kind: AiFeatureKind;
  x: number;
  y: number;
  size: number;
}

/** 矢量部件联合 */
export type AiPart = AiPolygonPart | AiEllipsePart | AiCirclePart | AiLinePart | AiFeaturePart;

/** 兜底绘制类型：parts 全非法/空时按此画主色实心形状（精简自旧 8 形状枚举） */
export type AiShape = 'box' | 'circle' | 'triangle' | 'diamond';

/** AI 生成物品的视觉规格（渲染器按 parts 实时绘制矢量涂鸦） */
export interface AiItemSpec {
  /** 中文名 */
  zh: string;
  /** 英文名 */
  en: string;
  /** 主色（#RRGGBB，parts 为空时兜底填充色） */
  color: string;
  /** 兜底绘制类型（parts 空时用，非渲染器分派依据） */
  shape: AiShape;
  /** 物理宽度（刚体/拾取尺寸，24~80） */
  w: number;
  /** 物理高度（刚体/拾取尺寸，24~80） */
  h: number;
  /** 结构化矢量绘制指令（已归一化，坐标系 0~1，渲染就绪） */
  parts: AiNormalPart[];
}

/** 归一化后的部件（渲染器直接消费）：字段扁平化 + 默认值补齐 */
export interface AiNormalPart {
  type: AiPartType;
  /** 填充色（已校验 #RRGGBB，默认 #8b94a8） */
  fill: string;
  /** 描边色（已校验 #RRGGBB，默认 #1b2233） */
  stroke: string;
  /** 描边宽度（默认 3） */
  strokeWidth: number;
  /** 绘制顺序（0=背景 1=主体 2=前景，默认 1） */
  layer: 0 | 1 | 2;
  /** 手绘抖动幅度（默认 0.6） */
  jitter: number;
  /** polygon 顶点（钳制后的 [0,1] 坐标） */
  points?: [number, number][];
  /** ellipse/circle/feature 中心 x */
  x?: number;
  /** ellipse/circle/feature 中心 y */
  y?: number;
  /** ellipse 半宽 */
  rx?: number;
  /** ellipse 半高 */
  ry?: number;
  /** circle 半径 */
  r?: number;
  /** line 起点 x1 */
  x1?: number;
  /** line 起点 y1 */
  y1?: number;
  /** line 终点 x2 */
  x2?: number;
  /** line 终点 y2 */
  y2?: number;
  /** feature 种类 */
  kind?: AiFeatureKind;
  /** feature 尺寸 */
  size?: number;
}

const PART_TYPES: readonly AiPartType[] = ['polygon', 'ellipse', 'circle', 'line', 'feature'];
const FEATURE_KINDS: readonly AiFeatureKind[] = ['eye', 'wheel', 'mouth', 'highlight', 'antenna'];

/** 默认填充灰（与缺图兜底色一致） */
const DEFAULT_FILL = '#8b94a8';
/** 默认描边（粗黑，paper 风格） */
const DEFAULT_STROKE = '#1b2233';
/** 默认描边宽度 */
const DEFAULT_STROKE_WIDTH = 3;
/** 默认手绘抖动 */
const DEFAULT_JITTER = 0.6;

/** 校验颜色：仅接受 #RRGGBB 或 #RGB，其余回退默认 */
function normalizeColor(v: unknown, def: string): string {
  return typeof v === 'string' && /^#[0-9a-fA-F]{3,6}$/.test(v) ? v : def;
}

/** 钳制有限数到 [0,1]，非法回退 def */
function clamp01(v: unknown, def: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v)) return def;
  return Math.max(0, Math.min(1, v));
}

/** 钳制非负有限数，非法回退 def */
function clampNonNeg(v: unknown, def: number): number {
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0) return def;
  return v;
}

/** 规范化 layer：仅 0/1/2 合法，其余回退 1 */
function normalizeLayer(v: unknown): 0 | 1 | 2 {
  return v === 0 || v === 1 || v === 2 ? v : 1;
}

/** 校验 + 归一化单个部件；非法返回 undefined（调用方丢弃） */
function normalizePart(raw: unknown): AiNormalPart | undefined {
  if (typeof raw !== 'object' || raw === null) return undefined;
  const src = raw as Record<string, unknown>;
  const type = src.type;
  if (typeof type !== 'string' || !(PART_TYPES as readonly string[]).includes(type)) return undefined;
  const base: AiNormalPart = {
    type: type as AiPartType,
    fill: normalizeColor(src.fill, DEFAULT_FILL),
    stroke: normalizeColor(src.stroke, DEFAULT_STROKE),
    strokeWidth: clampNonNeg(src.strokeWidth, DEFAULT_STROKE_WIDTH),
    layer: normalizeLayer(src.layer),
    jitter: clampNonNeg(src.jitter, DEFAULT_JITTER),
  };
  switch (type) {
    case 'polygon': {
      if (!Array.isArray(src.points) || src.points.length < 3) return undefined;
      const points: [number, number][] = [];
      for (const p of src.points) {
        if (!Array.isArray(p) || p.length < 2) return undefined;
        const x = clamp01(p[0], 0.5);
        const y = clamp01(p[1], 0.5);
        points.push([x, y]);
      }
      base.points = points;
      return base;
    }
    case 'ellipse': {
      if (typeof src.x !== 'number' || typeof src.y !== 'number') return undefined;
      base.x = clamp01(src.x, 0.5);
      base.y = clamp01(src.y, 0.5);
      base.rx = clamp01(src.rx, 0.15);
      base.ry = clamp01(src.ry, 0.15);
      return base;
    }
    case 'circle': {
      if (typeof src.x !== 'number' || typeof src.y !== 'number') return undefined;
      base.x = clamp01(src.x, 0.5);
      base.y = clamp01(src.y, 0.5);
      base.r = clamp01(src.r, 0.15);
      return base;
    }
    case 'line': {
      if (typeof src.x1 !== 'number' || typeof src.y1 !== 'number' ||
          typeof src.x2 !== 'number' || typeof src.y2 !== 'number') return undefined;
      base.x1 = clamp01(src.x1, 0.5);
      base.y1 = clamp01(src.y1, 0.5);
      base.x2 = clamp01(src.x2, 0.5);
      base.y2 = clamp01(src.y2, 0.5);
      return base;
    }
    case 'feature': {
      const kind = src.kind;
      if (typeof kind !== 'string' || !(FEATURE_KINDS as readonly string[]).includes(kind)) return undefined;
      base.kind = kind as AiFeatureKind;
      base.x = clamp01(src.x, 0.5);
      base.y = clamp01(src.y, 0.5);
      base.size = clampNonNeg(src.size, 0.1);
      return base;
    }
  }
}

/**
 * 容错归一化 AI 返回的 parts 数组：
 * - 非数组 → []；
 * - 非法部件（type 未知/缺坐标/点数不足/feature kind 未知）→ 丢弃；
 * - 坐标越界 → 钳制到 [0,1]；颜色/描边/宽度/抖动非法 → 回退默认。
 */
export function normalizeParts(raw: unknown): AiNormalPart[] {
  if (!Array.isArray(raw)) return [];
  const out: AiNormalPart[] = [];
  for (const item of raw) {
    const part = normalizePart(item);
    if (part) out.push(part);
  }
  return out;
}