/**
 * AI 生成物品矢量绘制器 —— 把归一化部件指令绘制成 Phaser Graphics。
 *
 * 数据流：specOf 返回的 AiItemSpec.parts（0~1 归一化坐标）→ normalizeParts
 * 容错校验（core/ai/aiSpec.ts）→ 本模块按部件类型逐条绘制。坐标映射：
 *   px = (part.x - 0.5) * canvasSize，py = (part.y - 0.5) * canvasSize
 * 即画布中心 = 实体本地原点（Physics 刚体中心），数值为物理像素。
 *
 * 风格对齐 Scribblenauts 涂鸦：3px 粗黑描边（默认 #1b2233）、平涂卡通色、
 * 手绘抖动 polygon（wobblePolygon，种子取实体 id 稳定不闪）、软影与高光。
 *
 * 设计原则：
 * - 纯函数 + Phaser Graphics，只做绘制，不做状态；
 * - 每帧由 EntityGraphics._drawAiGenerated 全量重绘（AI 物品数量少，成本可忽略）；
 * - feature（眼睛/轮子/嘴/高光/天线）用固定几何绘制，AI 只给位置/尺寸/颜色，
 *   避免手绘多边形画眼睛画歪——这是"有细节"的稳定锚点。
 */

import type Phaser from 'phaser';
import { hexToNum, wobblePolygon } from './VectorDraw';
import type { AiNormalPart, AiShape } from '@/core/ai/aiSpec';

/** 默认描边色（粗黑，paper 风格） */
const STROKE = 0x1b2233;

/** 归一化坐标 → 本地物理像素（画布中心 = 实体原点） */
function px(n: number, canvasSize: number): number {
  return (n - 0.5) * canvasSize;
}

/** 手绘抖动种子：由部件顶点派生（同顶点 → 同种子 → 每帧稳定不闪），增加 x/y 分量区分 */
export function wobbleSeedFor(part: AiNormalPart): number {
  const pts = part.points ?? [];
  let seed = 2166136261;
  for (const [x, y] of pts) {
    seed ^= Math.round(x * 100);
    seed = Math.imul(seed, 16777619);
    seed ^= Math.round(y * 100);
    seed = Math.imul(seed, 16777619);
  }
  return seed >>> 0;
}

/**
 * 绘制 AI 生成物品的全部部件（每帧全量重绘）。
 * 外层（EntityGraphics）已处理 setPosition/setScale/setDepth/setVisible，
 * 本函数只负责在当前本地坐标系下逐部件绘制。
 *
 * @param fillOverride 形容词 colorOverride：替换所有部件填充色（对齐 sprite setTint 语义），
 *                     描边 #1b2233 与 feature 黑瞳/白高光不受影响。
 */
export function drawAiParts(
  g: Phaser.GameObjects.Graphics,
  parts: readonly AiNormalPart[],
  canvasSize: number,
  fillOverride?: string,
): void {
  for (const part of parts) {
    const fill = hexToNum(fillOverride ?? part.fill);
    const stroke = hexToNum(part.stroke);
    g.fillStyle(fill, 1);
    g.lineStyle(part.strokeWidth, stroke, 1);
    switch (part.type) {
      case 'polygon': {
        const pts = (part.points ?? []).map(([x, y]) => [px(x, canvasSize), px(y, canvasSize)] as const);
        // 抖动种子由部件顶点派生：每帧同顶点 → 同种子 → 稳定不闪
        wobblePolygon(g, pts, part.jitter, wobbleSeedFor(part));
        g.fillPath();
        g.strokePath();
        break;
      }
      case 'ellipse': {
        const x = px(part.x ?? 0.5, canvasSize);
        const y = px(part.y ?? 0.5, canvasSize);
        const rw = (part.rx ?? 0.15) * canvasSize * 2;
        const rh = (part.ry ?? 0.15) * canvasSize * 2;
        g.fillEllipse(x, y, rw, rh);
        g.strokeEllipse(x, y, rw, rh);
        break;
      }
      case 'circle': {
        const x = px(part.x ?? 0.5, canvasSize);
        const y = px(part.y ?? 0.5, canvasSize);
        const r = (part.r ?? 0.15) * canvasSize;
        g.fillCircle(x, y, r);
        g.strokeCircle(x, y, r);
        break;
      }
      case 'line': {
        g.beginPath();
        g.moveTo(px(part.x1 ?? 0.5, canvasSize), px(part.y1 ?? 0.5, canvasSize));
        g.lineTo(px(part.x2 ?? 0.5, canvasSize), px(part.y2 ?? 0.5, canvasSize));
        g.strokePath();
        break;
      }
      case 'feature': {
        drawFeature(g, part, canvasSize, fill);
        break;
      }
    }
  }
}

/**
 * 语义特征绘制（本地坐标）。fill 已处理 override，描边/瞳色/高光为固定风格色。
 * 各特征几何：
 * - eye：白/主色底圆 + 偏移黑瞳 + 1px 白高光点
 * - wheel：主色实心圆 + 3px 黑描边 + 2 根辐条 + 中心轴点
 * - mouth：黑色上弦半圆（arc 0~π）
 * - highlight：白色 alpha 0.22 圆角条
 * - antenna：2px 竖线 + 端点圆点
 */
function drawFeature(
  g: Phaser.GameObjects.Graphics,
  part: AiNormalPart,
  canvasSize: number,
  fill: number,
): void {
  const x = px(part.x ?? 0.5, canvasSize);
  const y = px(part.y ?? 0.5, canvasSize);
  const size = (part.size ?? 0.1) * canvasSize;
  switch (part.kind) {
    case 'eye': {
      // 眼白：主色底圆（override 时即为染色圆）
      g.fillStyle(fill, 1);
      g.lineStyle(2, STROKE, 1);
      g.fillCircle(x, y, size);
      g.strokeCircle(x, y, size);
      // 黑瞳 + 白高光点
      g.fillStyle(0x1b2233, 1);
      g.fillCircle(x + size * 0.3, y - size * 0.1, size * 0.5);
      g.fillStyle(0xffffff, 0.9);
      g.fillCircle(x + size * 0.42, y - size * 0.22, size * 0.14);
      break;
    }
    case 'wheel': {
      g.fillStyle(fill, 1);
      g.lineStyle(3, STROKE, 1);
      g.fillCircle(x, y, size);
      g.strokeCircle(x, y, size);
      // 辐条与中心轴
      g.lineStyle(2, STROKE, 1);
      g.beginPath();
      g.moveTo(x - size * 0.7, y);
      g.lineTo(x + size * 0.7, y);
      g.moveTo(x, y - size * 0.7);
      g.lineTo(x, y + size * 0.7);
      g.strokePath();
      g.fillStyle(0x1b2233, 1);
      g.fillCircle(x, y, size * 0.14);
      break;
    }
    case 'mouth': {
      // 上弦半圆微笑嘴：arc 0~π 绘上半圆，线宽 3
      g.lineStyle(3, STROKE, 1);
      g.beginPath();
      g.arc(x, y, size * 0.8, Math.PI, 0);
      g.strokePath();
      break;
    }
    case 'highlight': {
      // 白色折角高光带（纸张质感）
      g.fillStyle(0xffffff, 0.22);
      g.fillRoundedRect(x - size, y - size * 0.5, size * 2, size * 0.5, size * 0.25);
      break;
    }
    case 'antenna': {
      g.lineStyle(2, STROKE, 1);
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x, y - size * 1.6);
      g.strokePath();
      g.fillStyle(fill, 1);
      g.fillCircle(x, y - size * 1.6, size * 0.45);
      break;
    }
  }
}

/**
 * 兜底绘制：parts 全非法/空时按 shape 字面量画主色实心形状 + 粗黑描边。
 * 保证 AI 彻底失败也有可辨认物体（而非空白）。shape 取 AiShape 精简四类。
 */
export function drawAiFallback(
  g: Phaser.GameObjects.Graphics,
  w: number,
  h: number,
  fillColor: number,
  shape: AiShape,
): void {
  const hw = w / 2;
  const hh = h / 2;
  g.fillStyle(fillColor, 1);
  g.lineStyle(3, STROKE, 1);
  switch (shape) {
    case 'circle': {
      const r = Math.min(w, h) / 2;
      g.fillCircle(0, 0, r);
      g.strokeCircle(0, 0, r);
      break;
    }
    case 'triangle': {
      g.beginPath();
      g.moveTo(0, -hh);
      g.lineTo(hw, hh);
      g.lineTo(-hw, hh);
      g.closePath();
      g.fillPath();
      g.strokePath();
      break;
    }
    case 'diamond': {
      g.beginPath();
      g.moveTo(0, -hh);
      g.lineTo(hw, 0);
      g.lineTo(0, hh);
      g.lineTo(-hw, 0);
      g.closePath();
      g.fillPath();
      g.strokePath();
      break;
    }
    default: {
      // box：圆角矩形（角半径取短边 1/5，避免呆板直角）
      const radius = Math.min(w, h) * 0.2;
      g.fillRoundedRect(-hw, -hh, w, h, radius);
      g.strokeRoundedRect(-hw, -hh, w, h, radius);
      break;
    }
  }
}

/** 纸面软影：AI 物品脚下扁椭圆暗影，给纸片落地重量（复用 VectorDraw.paperShadow 语义） */
export function drawAiShadow(g: Phaser.GameObjects.Graphics, w: number, h: number): void {
  const halfW = Math.max(w, h) * 1.3 / 2;
  g.fillStyle(0x000000, 0.18);
  g.fillEllipse(0, h / 2 + 2, halfW * 2, halfW * 0.7);
}

/** 供测试：归一化坐标 → 本地物理像素的纯函数（与 drawAiParts 映射一致） */
export function mapNormalToLocal(n: number, canvasSize: number): number {
  return px(n, canvasSize);
}