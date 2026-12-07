import { googleFontUrl } from './fonts';

/**
 * AlphaStudio - Luxury Streetwear & Brutalist Apparel Print-Prep Typography Engine
 * Supports:
 * - Horizontal & Vertical Spine Stack layouts
 * - Text Transforms (UPPERCASE, lowercase, Normal) & Wide Architectural Tracking (up to 40px)
 * - Technical Framing & Stamps (Solid Box, Bracket Frame, Corner Crosshairs, Spec Stamp Header/Footer)
 * - 3D Silicone / Emboss Raised Tonal Ink Bevel simulation
 * - Deterministic Distress / Concrete Grain Transparent Mask
 * - 4x Ultra Print PNG Canvas rendering & Scalable Vector SVG export
 */

export type TextOrientation = 'horizontal' | 'vertical-spine';
export type TextTransformMode = 'none' | 'uppercase' | 'lowercase';
export type TechnicalFrameStyle =
  | 'none'
  | 'solid-box'
  | 'bracket'
  | 'crosshairs'
  | 'spec-stamp';

export type Style3D = 'block' | 'shaded' | 'long' | 'echo' | 'outline-echo';

export interface TextOptions {
  text: string;
  fontFamily: string;
  fontSize: number; // in px at 1x
  fontWeight: string | number;
  fontStyle: 'normal' | 'italic';
  textAlign: 'left' | 'center' | 'right';
  orientation: TextOrientation;
  textTransform: TextTransformMode;
  letterSpacing: number; // -4 to 40 px
  lineHeight: number; // multiplier (e.g. 1.2)
  padding: number; // 20 to 120 px at 1x

  // Fill
  fillType: 'solid' | 'gradient-linear' | 'gradient-radial' | 'outline-only' | 'chrome' | 'gold';
  fillColor: string;
  gradientStart: string;
  gradientEnd: string;
  gradientAngle: number; // degrees 0 - 360

  // Stroke / Outline
  hasStroke: boolean;
  strokeColor: string;
  strokeWidth: number;

  // Second, outer outline (varsity / sticker look)
  hasOuterStroke: boolean;
  outerStrokeColor: string;
  outerStrokeWidth: number;

  // Shadow / Glow
  hasShadow: boolean;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;

  // 3D Depth
  has3D: boolean;
  /** block = solid extrusion, shaded = fades to color3DEnd, long = long flat shadow,
   *  echo = stacked copies alternating colours, outline-echo = stacked outlines */
  style3D: Style3D;
  depth3D: number; // extrusion depth, or gap between copies for echo styles
  angle3D: number; // direction in degrees, 45 = down-right
  layers3D: number; // copies for echo styles
  color3D: string;
  color3DEnd: string;

  // 3D Silicone / High-Density Tonal Emboss
  siliconeEmboss: boolean;

  // Puff print: soft, rounded, raised look
  puffPrint: boolean;
  puffSize: number; // 10-100 how rounded / thick
  puffShine: number; // 0-100 highlight strength
  puffShadow: boolean; // soft contact shadow under the print

  // Industrial Technical Frame / Stamp
  frameStyle: TechnicalFrameStyle;
  frameStrokeWidth: number; // 1 to 10 px
  framePadding: number; // 8 to 80 px
  specHeaderText: string;
  specFooterText: string;

  // Distress / Concrete Grain Mask (0 to 100)
  distressAmount: number;

  // Arc / Curved text
  curved: boolean;
  curveAngle: number; // -180 to 180 degrees

  // Export scale
  scale: number; // 1, 2, 4
}

export const DEFAULT_TEXT_OPTIONS: TextOptions = {
  text: 'ALPHA STUDIO',
  fontFamily: 'Archivo Black',
  fontSize: 72,
  fontWeight: '400',
  fontStyle: 'normal',
  textAlign: 'center',
  orientation: 'horizontal',
  textTransform: 'uppercase',
  letterSpacing: 6,
  lineHeight: 1.2,
  padding: 44,

  fillType: 'solid',
  fillColor: '#F2F2F7',
  gradientStart: '#F2F2F7',
  gradientEnd: '#8E8E93',
  gradientAngle: 45,

  hasStroke: false,
  strokeColor: '#0A0A0A',
  strokeWidth: 4,

  hasOuterStroke: false,
  outerStrokeColor: '#F2F2F7',
  outerStrokeWidth: 4,

  hasShadow: false,
  shadowColor: 'rgba(0, 0, 0, 0.55)',
  shadowBlur: 15,
  shadowOffsetX: 4,
  shadowOffsetY: 8,

  has3D: false,
  style3D: 'block',
  depth3D: 6,
  angle3D: 45,
  layers3D: 3,
  color3D: '#1C1C1E',
  color3DEnd: '#6B7280',

  siliconeEmboss: false,

  puffPrint: false,
  puffSize: 50,
  puffShine: 40,
  puffShadow: true,

  frameStyle: 'none',
  frameStrokeWidth: 3,
  framePadding: 28,
  specHeaderText: 'ARCHIVE // SPEC 01',
  specFooterText: 'HEAVYWEIGHT 400GSM · 300DPI',

  distressAmount: 0,

  curved: false,
  curveAngle: 0,

  scale: 4, // Default 4x Ultra Print for apparel print-prep
};

/**
 * Deterministic PRNG for consistent concrete grain / distress masks
 */
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function applyTextTransform(
  rawText: string,
  transform: TextTransformMode
): string {
  if (transform === 'uppercase') return rawText.toUpperCase();
  if (transform === 'lowercase') return rawText.toLowerCase();
  return rawText;
}

/**
 * Compute relative luminance of a hex color (0 = pitch black, 1 = pure white)
 */
function getHexLuminance(hex: string): number {
  if (!hex || !hex.startsWith('#')) return 0.5;
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  if (full.length !== 6) return 0.5;
  const r = parseInt(full.slice(0, 2), 16) / 255;
  const g = parseInt(full.slice(2, 4), 16) / 255;
  const b = parseInt(full.slice(4, 6), 16) / 255;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

interface CharGlyph {
  char: string;
  width: number;
  ascent: number;
  descent: number;
}

export interface HorizontalLineMetric {
  text: string;
  chars: CharGlyph[];
  totalAdvance: number;
  maxAscent: number;
  maxDescent: number;
  /** Draw the line in one call (keeps kerning and joined script letters) */
  whole?: boolean;
}

export interface VerticalSlot {
  char: string;
  isGap: boolean;
  width: number;
  centerY: number; // baseline Y relative to content top
  slotHeight: number;
}

export interface LayoutBox {
  width: number;
  height: number;
  contentX: number;
  contentY: number;
  contentW: number;
  contentH: number;
  frameX: number;
  frameY: number;
  frameW: number;
  frameH: number;
  specFontSize: number;
  specHeaderBand: number;
  specFooterBand: number;
  globalMaxAscent: number;
  globalMaxDescent: number;
  lines: HorizontalLineMetric[];
  verticalSlots: VerticalSlot[];
  actualFontSize: number;
  actualLetterSpacing: number;
  actualLineHeight: number;
  actualStrokeWidth: number;
  actualFrameStroke: number;
  actualFramePad: number;
  actual3DDepth: number;
  actualShadowBlur: number;
  actualShadowOffsetX: number;
  actualShadowOffsetY: number;
  transformedText: string;
}

function buildFontString(
  fontStyle: string,
  fontWeight: string | number,
  fontSizePx: number,
  fontFamily: string
): string {
  return `${fontStyle} ${fontWeight} ${fontSizePx}px "${fontFamily}", sans-serif`;
}

export function computeLayout(
  ctx: CanvasRenderingContext2D,
  options: TextOptions,
  renderScale: number
): LayoutBox {
  const transformedText = applyTextTransform(
    options.text.length > 0 ? options.text : ' ',
    options.textTransform
  );
  const actualFontSize = options.fontSize * renderScale;
  const actualLetterSpacing = options.letterSpacing * renderScale;
  const actualLineHeight = actualFontSize * options.lineHeight;
  const actualStrokeWidth = options.hasStroke
    ? options.strokeWidth * renderScale
    : 0;
  const actualPadding = Math.max(16 * renderScale, options.padding * renderScale);
  const actualShadowBlur = options.hasShadow
    ? options.shadowBlur * renderScale
    : 0;
  const actualShadowOffsetX = options.hasShadow
    ? options.shadowOffsetX * renderScale
    : 0;
  const actualShadowOffsetY = options.hasShadow
    ? options.shadowOffsetY * renderScale
    : 0;
  const actual3DDepth = options.has3D ? reach3D(options) * renderScale : 0;
  const a3d = (options.angle3D * Math.PI) / 180;
  const ext3DX = Math.cos(a3d) * actual3DDepth;
  const ext3DY = Math.sin(a3d) * actual3DDepth;
  const hasFrame = options.frameStyle !== 'none';
  const actualFrameStroke = hasFrame
    ? options.frameStrokeWidth * renderScale
    : 0;
  const actualFramePad = hasFrame ? options.framePadding * renderScale : 0;

  ctx.font = buildFontString(
    options.fontStyle,
    options.fontWeight,
    actualFontSize,
    options.fontFamily
  );

  let globalMaxAscent = actualFontSize * 0.88;
  let globalMaxDescent = actualFontSize * 0.28;
  let contentW = 0;
  let contentH = 0;
  const lines: HorizontalLineMetric[] = [];
  const verticalSlots: VerticalSlot[] = [];

  if (options.orientation === 'vertical-spine') {
    // Vertical Spine Stack: render each character centered in a single column
    const chars = Array.from(transformedText);
    let maxCharW = actualFontSize * 0.72;
    let cursorY = 0;

    // Pre-scan ascent/descent
    for (const ch of chars) {
      if (ch === '\n' || ch === ' ') continue;
      const m = ctx.measureText(ch);
      const asc = m.actualBoundingBoxAscent || actualFontSize * 0.82;
      const desc = m.actualBoundingBoxDescent || actualFontSize * 0.2;
      if (asc > globalMaxAscent) globalMaxAscent = asc;
      if (desc > globalMaxDescent) globalMaxDescent = desc;
      if (m.width > maxCharW) maxCharW = m.width;
    }

    const baseStep = Math.max(
      actualFontSize * 0.82,
      actualFontSize * options.lineHeight * 0.88
    );

    chars.forEach((ch, idx) => {
      if (ch === '\n') {
        const gap = actualFontSize * 0.75 + Math.max(0, actualLetterSpacing * 0.5);
        verticalSlots.push({
          char: ch,
          isGap: true,
          width: 0,
          centerY: cursorY,
          slotHeight: gap,
        });
        cursorY += gap;
      } else if (ch === ' ') {
        const gap = actualFontSize * 0.55 + Math.max(0, actualLetterSpacing * 0.65);
        verticalSlots.push({
          char: ch,
          isGap: true,
          width: 0,
          centerY: cursorY,
          slotHeight: gap,
        });
        cursorY += gap;
      } else {
        const m = ctx.measureText(ch);
        const glyphH =
          (m.actualBoundingBoxAscent || actualFontSize * 0.75) +
          (m.actualBoundingBoxDescent || actualFontSize * 0.12);
        const charAsc = m.actualBoundingBoxAscent || actualFontSize * 0.78;
        const step = Math.max(glyphH, baseStep);
        const baselineY = cursorY + charAsc + Math.max(0, (step - glyphH) / 2);

        verticalSlots.push({
          char: ch,
          isGap: false,
          width: m.width,
          centerY: baselineY,
          slotHeight: step,
        });

        cursorY += step;
        if (idx < chars.length - 1 && chars[idx + 1] !== ' ' && chars[idx + 1] !== '\n') {
          cursorY += actualLetterSpacing;
        }
      }
    });

    contentW = Math.max(maxCharW, actualFontSize * 0.8);
    contentH = Math.max(actualFontSize, cursorY);
  } else {
    // Horizontal Multiline layout
    const rawLines = transformedText.split('\n');
    let maxLineW = 0;

    for (const line of rawLines) {
      if (!line) {
        lines.push({
          text: '',
          chars: [],
          totalAdvance: 0,
          maxAscent: globalMaxAscent,
          maxDescent: globalMaxDescent,
        });
        continue;
      }

      let advance = 0;
      let lineAsc = actualFontSize * 0.88;
      let lineDesc = actualFontSize * 0.25;
      const chars: CharGlyph[] = [];
      const glyphArr = Array.from(line);

      for (let i = 0; i < glyphArr.length; i++) {
        const ch = glyphArr[i];
        const m = ctx.measureText(ch);
        const asc = m.actualBoundingBoxAscent || actualFontSize * 0.85;
        const desc = m.actualBoundingBoxDescent || actualFontSize * 0.22;
        if (asc > lineAsc) lineAsc = asc;
        if (desc > lineDesc) lineDesc = desc;
        if (asc > globalMaxAscent) globalMaxAscent = asc;
        if (desc > globalMaxDescent) globalMaxDescent = desc;

        chars.push({
          char: ch,
          width: m.width,
          ascent: asc,
          descent: desc,
        });

        advance += m.width;
        if (i < glyphArr.length - 1) {
          advance += actualLetterSpacing;
        }
      }

      const whole = options.letterSpacing === 0;
      if (whole) advance = ctx.measureText(line).width;
      if (advance > maxLineW) maxLineW = advance;
      lines.push({
        text: line,
        chars,
        totalAdvance: advance,
        maxAscent: lineAsc,
        maxDescent: lineDesc,
        whole,
      });
    }

    contentW = Math.max(actualFontSize * 0.5, maxLineW);
    contentH =
      globalMaxAscent +
      Math.max(0, rawLines.length - 1) * actualLineHeight +
      globalMaxDescent;
  }

  // Spec Stamp header/footer extra bands
  const isSpecStamp = options.frameStyle === 'spec-stamp';
  const specFontSize = Math.max(
    11 * renderScale,
    Math.min(22 * renderScale, Math.round(actualFontSize * 0.22))
  );
  const specHeaderBand = isSpecStamp ? specFontSize * 2.4 : 0;
  const specFooterBand = isSpecStamp ? specFontSize * 2.4 : 0;

  // Ensure spec stamp frame is wide enough for its header/footer labels
  if (isSpecStamp) {
    ctx.save();
    ctx.font = `600 ${specFontSize}px "JetBrains Mono", "Space Mono", monospace`;
    const headerW = ctx.measureText(options.specHeaderText || '').width;
    const footerW = ctx.measureText(options.specFooterText || '').width;
    const minSpecW = Math.max(headerW, footerW) + specFontSize * 3;
    if (minSpecW > contentW + actualFramePad * 2) {
      contentW = minSpecW - actualFramePad * 2;
    }
    ctx.restore();
    // Restore primary font
    ctx.font = buildFontString(
      options.fontStyle,
      options.fontWeight,
      actualFontSize,
      options.fontFamily
    );
  }

  // Italic slant compensation
  const italicMargin =
    options.fontStyle === 'italic' ? actualFontSize * 0.32 : 0;

  // Silicone emboss needs a small clean breathing room for raised bevel & shadow
  const embossPad = options.siliconeEmboss ? 10 * renderScale : 0;

  // Crosshair registration marks extend slightly outside frame corners
  const crosshairExtra =
    options.frameStyle === 'crosshairs' ? Math.max(14 * renderScale, actualFrameStroke * 3) : 0;

  const frameTotalW = contentW + actualFramePad * 2;
  const frameTotalH =
    contentH + actualFramePad * 2 + specHeaderBand + specFooterBand;

  const strokeBound =
    actualStrokeWidth +
    (options.hasOuterStroke ? options.outerStrokeWidth * renderScale * 2 : 0);

  const outerPadLeft = Math.ceil(
    actualPadding +
      strokeBound +
      actualFrameStroke +
      crosshairExtra +
      embossPad +
      (options.hasShadow
        ? actualShadowBlur + Math.max(0, -actualShadowOffsetX)
        : 0) +
      Math.max(0, -ext3DX) +
      actualFontSize * 0.1
  );

  const outerPadRight = Math.ceil(
    actualPadding +
      strokeBound +
      actualFrameStroke +
      crosshairExtra +
      embossPad +
      (options.hasShadow
        ? actualShadowBlur + Math.max(0, actualShadowOffsetX)
        : 0) +
      Math.max(0, ext3DX) +
      italicMargin +
      actualFontSize * 0.1
  );

  const outerPadTop = Math.ceil(
    actualPadding +
      strokeBound +
      actualFrameStroke +
      crosshairExtra +
      embossPad +
      (options.hasShadow
        ? actualShadowBlur + Math.max(0, -actualShadowOffsetY)
        : 0) +
      Math.max(0, -ext3DY) +
      actualFontSize * 0.1
  );

  const outerPadBottom = Math.ceil(
    actualPadding +
      strokeBound +
      actualFrameStroke +
      crosshairExtra +
      embossPad +
      (options.hasShadow
        ? actualShadowBlur + Math.max(0, actualShadowOffsetY)
        : 0) +
      Math.max(0, ext3DY) +
      actualFontSize * 0.12
  );

  const width = Math.max(80, Math.ceil(frameTotalW + outerPadLeft + outerPadRight));
  const height = Math.max(80, Math.ceil(frameTotalH + outerPadTop + outerPadBottom));

  const frameX = outerPadLeft;
  const frameY = outerPadTop;
  const contentX = frameX + actualFramePad;
  const contentY = frameY + actualFramePad + specHeaderBand;

  return {
    width,
    height,
    contentX,
    contentY,
    contentW,
    contentH,
    frameX,
    frameY,
    frameW: frameTotalW,
    frameH: frameTotalH,
    specFontSize,
    specHeaderBand,
    specFooterBand,
    globalMaxAscent,
    globalMaxDescent,
    lines,
    verticalSlots,
    actualFontSize,
    actualLetterSpacing,
    actualLineHeight,
    actualStrokeWidth,
    actualFrameStroke,
    actualFramePad,
    actual3DDepth,
    actualShadowBlur,
    actualShadowOffsetX,
    actualShadowOffsetY,
    transformedText,
  };
}

/**
 * Draw technical frame / stamp geometry onto a 2D canvas context
 */
function drawTechnicalFrame(
  ctx: CanvasRenderingContext2D,
  layout: LayoutBox,
  options: TextOptions,
  inkStyle: string | CanvasGradient,
  renderScale: number
) {
  if (options.frameStyle === 'none') return;

  const {
    frameX: x,
    frameY: y,
    frameW: w,
    frameH: h,
    actualFrameStroke: sw,
    specFontSize,
    specHeaderBand,
    specFooterBand,
  } = layout;

  ctx.save();
  ctx.strokeStyle = inkStyle;
  ctx.fillStyle = inkStyle;
  ctx.lineWidth = sw;
  ctx.lineCap = 'square';
  ctx.lineJoin = 'miter';

  if (options.frameStyle === 'solid-box') {
    ctx.strokeRect(x, y, w, h);
  } else if (options.frameStyle === 'bracket') {
    const tick = Math.max(
      14 * renderScale,
      Math.min(w * 0.16, h * 0.25, 42 * renderScale)
    );
    ctx.beginPath();
    // Left bracket [
    ctx.moveTo(x + tick, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + h);
    ctx.lineTo(x + tick, y + h);
    // Right bracket ]
    ctx.moveTo(x + w - tick, y);
    ctx.lineTo(x + w, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x + w - tick, y + h);
    ctx.stroke();
  } else if (options.frameStyle === 'crosshairs') {
    const arm = Math.max(12 * renderScale, Math.min(28 * renderScale, Math.min(w, h) * 0.14));
    const cross = Math.max(7 * renderScale, arm * 0.45);
    const corners = [
      { cx: x, cy: y, dx: 1, dy: 1 },
      { cx: x + w, cy: y, dx: -1, dy: 1 },
      { cx: x, cy: y + h, dx: 1, dy: -1 },
      { cx: x + w, cy: y + h, dx: -1, dy: -1 },
    ];

    ctx.beginPath();
    for (const c of corners) {
      // Corner registration crosshair (+)
      ctx.moveTo(c.cx - cross, c.cy);
      ctx.lineTo(c.cx + cross, c.cy);
      ctx.moveTo(c.cx, c.cy - cross);
      ctx.lineTo(c.cx, c.cy + cross);
      // Inner L-crop arms
      ctx.moveTo(c.cx + c.dx * (cross * 0.6), c.cy);
      ctx.lineTo(c.cx + c.dx * (cross + arm), c.cy);
      ctx.moveTo(c.cx, c.cy + c.dy * (cross * 0.6));
      ctx.lineTo(c.cx, c.cy + c.dy * (cross + arm));
    }
    // Midpoint ticks on top and bottom
    const midTick = Math.max(6 * renderScale, cross * 0.6);
    ctx.moveTo(x + w / 2, y - midTick);
    ctx.lineTo(x + w / 2, y + midTick);
    ctx.moveTo(x + w / 2, y + h - midTick);
    ctx.lineTo(x + w / 2, y + h + midTick);
    ctx.stroke();
  } else if (options.frameStyle === 'spec-stamp') {
    const headerLineY = y + specHeaderBand;
    const footerLineY = y + h - specFooterBand;

    // Outer box
    ctx.strokeRect(x, y, w, h);

    // Header & Footer separator lines
    ctx.beginPath();
    ctx.moveTo(x, headerLineY);
    ctx.lineTo(x + w, headerLineY);
    ctx.moveTo(x, footerLineY);
    ctx.lineTo(x + w, footerLineY);
    ctx.stroke();

    // Small registration ticks on top-right & bottom-left
    const insetX = Math.max(10 * renderScale, specFontSize * 0.85);
    ctx.font = `700 ${specFontSize}px "JetBrains Mono", "Space Mono", monospace`;
    ctx.textBaseline = 'middle';

    // Top Header Spec text
    const topLabel = applyTextTransform(
      options.specHeaderText || 'ARCHIVE // SPEC 01',
      'uppercase'
    );
    ctx.textAlign = 'left';
    ctx.fillText(topLabel, x + insetX, y + specHeaderBand / 2);

    ctx.textAlign = 'right';
    ctx.fillText(
      options.orientation === 'vertical-spine' ? 'SPINE-V' : 'STD-H',
      x + w - insetX,
      y + specHeaderBand / 2
    );

    // Bottom Footer Spec text
    const bottomLabel = applyTextTransform(
      options.specFooterText || 'HEAVYWEIGHT 400GSM · 300DPI',
      'uppercase'
    );
    ctx.textAlign = 'left';
    ctx.fillText(bottomLabel, x + insetX, footerLineY + specFooterBand / 2);

    // Tiny solid alignment square on bottom right
    const sq = Math.max(6 * renderScale, specFontSize * 0.55);
    ctx.fillRect(
      x + w - insetX - sq,
      footerLineY + (specFooterBand - sq) / 2,
      sq,
      sq
    );
  }

  ctx.restore();
}

/**
 * Draw crisp distress / concrete grain transparent mask over the canvas
 */
function applyConcreteDistressMask(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  amount: number, // 0 - 100
  renderScale: number,
  seedKey: string
) {
  if (amount <= 0) return;

  // Derive deterministic seed from text so mask is rock-solid while tweaking other controls
  let seed = 1337;
  for (let i = 0; i < seedKey.length; i++) {
    seed = ((seed << 5) - seed + seedKey.charCodeAt(i)) | 0;
  }
  const rand = mulberry32(seed);

  ctx.save();
  ctx.globalCompositeOperation = 'destination-out';

  const intensity = amount / 100; // 0 to 1
  const area = (width * height) / (renderScale * renderScale);

  // 1. Fine concrete micro-grain pores
  const grainCount = Math.min(18000, Math.floor(area * 0.018 * intensity));
  for (let i = 0; i < grainCount; i++) {
    const gx = rand() * width;
    const gy = rand() * height;
    const gw = (0.8 + rand() * 2.4) * renderScale;
    const gh = (0.8 + rand() * 2.2) * renderScale;
    const alpha = 0.25 + rand() * 0.7 * intensity;
    ctx.fillStyle = `rgba(0, 0, 0, ${alpha.toFixed(2)})`;
    ctx.fillRect(gx, gy, gw, gh);
  }

  // 2. Medium weathered stone speckles / plastisol flecks
  const fleckCount = Math.min(2400, Math.floor(area * 0.0022 * intensity));
  for (let i = 0; i < fleckCount; i++) {
    const fx = rand() * width;
    const fy = rand() * height;
    const r = (1.2 + rand() * 3.2 * intensity) * renderScale;
    const alpha = 0.4 + rand() * 0.6;
    ctx.fillStyle = `rgba(0, 0, 0, ${alpha.toFixed(2)})`;
    ctx.beginPath();
    ctx.ellipse(
      fx,
      fy,
      r,
      r * (0.4 + rand() * 0.8),
      rand() * Math.PI,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // 3. Subtle distressed hairline cracks (appears nicely at >25% distress)
  if (intensity > 0.2) {
    const scratchCount = Math.floor(14 + 45 * intensity);
    ctx.lineCap = 'round';
    for (let i = 0; i < scratchCount; i++) {
      const sx = rand() * width;
      const sy = rand() * height;
      const len = (14 + rand() * 65 * intensity) * renderScale;
      const angle = (rand() - 0.5) * 0.45 + (rand() > 0.5 ? 0 : Math.PI / 2);
      ctx.strokeStyle = `rgba(0, 0, 0, ${(0.35 + rand() * 0.55).toFixed(2)})`;
      ctx.lineWidth = (0.6 + rand() * 1.4) * renderScale;
      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(
        sx + Math.cos(angle) * len,
        sy + Math.sin(angle) * len
      );
      ctx.stroke();
    }
  }

  ctx.restore();
}

/**
 * Wrap clean flat artwork canvas with realistic 3D High-Density Silicone / Emboss raised tonal bevels
 */
function applySiliconeEmboss(
  artCanvas: HTMLCanvasElement,
  options: TextOptions,
  renderScale: number
): HTMLCanvasElement {
  const w = artCanvas.width;
  const h = artCanvas.height;
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const ctx = out.getContext('2d');
  if (!ctx) return artCanvas;

  const isDarkInk =
    options.fillType === 'solid' && getHexLuminance(options.fillColor) < 0.35;

  // 1. Soft grounded contact shadow under the raised silicone body
  ctx.save();
  ctx.shadowColor = isDarkInk ? 'rgba(0, 0, 0, 0.85)' : 'rgba(0, 0, 0, 0.55)';
  ctx.shadowBlur = 7 * renderScale;
  ctx.shadowOffsetX = 2.5 * renderScale;
  ctx.shadowOffsetY = 4 * renderScale;
  ctx.drawImage(artCanvas, 0, 0);
  ctx.restore();

  // 2. Subtle dark raised thickness wall (bottom-right extrusion of 1.5–2.5px)
  const wallCanvas = document.createElement('canvas');
  wallCanvas.width = w;
  wallCanvas.height = h;
  const wCtx = wallCanvas.getContext('2d')!;
  wCtx.drawImage(artCanvas, 0, 0);
  wCtx.globalCompositeOperation = 'source-in';
  wCtx.fillStyle = isDarkInk ? 'rgba(0, 0, 0, 0.92)' : 'rgba(12, 12, 14, 0.52)';
  wCtx.fillRect(0, 0, w, h);

  ctx.drawImage(wallCanvas, 1.2 * renderScale, 1.6 * renderScale);
  ctx.drawImage(wallCanvas, 2.2 * renderScale, 2.8 * renderScale);

  // 3. Draw main ink surface on top
  ctx.drawImage(artCanvas, 0, 0);

  // 4. Crisp Top-Left Specular Bevel Lip (catches light even on black-on-black tonal prints!)
  const highlightCanvas = document.createElement('canvas');
  highlightCanvas.width = w;
  highlightCanvas.height = h;
  const hCtx = highlightCanvas.getContext('2d')!;
  hCtx.drawImage(artCanvas, 0, 0);
  hCtx.globalCompositeOperation = 'source-in';
  hCtx.fillStyle = isDarkInk
    ? 'rgba(255, 255, 255, 0.32)'
    : 'rgba(255, 255, 255, 0.55)';
  hCtx.fillRect(0, 0, w, h);
  // Punch out interior shifted down-right to leave a sharp 1.3px top-left specular rim
  hCtx.globalCompositeOperation = 'destination-out';
  hCtx.drawImage(artCanvas, 1.35 * renderScale, 1.35 * renderScale);

  ctx.drawImage(highlightCanvas, 0, 0);

  // 5. Crisp Bottom-Right Inner Dark Rim (gives high-density rubber molded contour)
  const shadeCanvas = document.createElement('canvas');
  shadeCanvas.width = w;
  shadeCanvas.height = h;
  const sCtx = shadeCanvas.getContext('2d')!;
  sCtx.drawImage(artCanvas, 0, 0);
  sCtx.globalCompositeOperation = 'source-in';
  sCtx.fillStyle = isDarkInk
    ? 'rgba(0, 0, 0, 0.65)'
    : 'rgba(0, 0, 0, 0.35)';
  sCtx.fillRect(0, 0, w, h);
  sCtx.globalCompositeOperation = 'destination-out';
  sCtx.drawImage(artCanvas, -1.2 * renderScale, -1.2 * renderScale);

  ctx.drawImage(shadeCanvas, 0, 0);

  return out;
}

/**
 * Create fill style (solid or gradient) for canvas
 */
const METAL_STOPS: Record<'chrome' | 'gold', [number, string][]> = {
  chrome: [
    [0, '#FFFFFF'],
    [0.38, '#C9CDD2'],
    [0.5, '#4B5058'],
    [0.53, '#2A2D33'],
    [0.62, '#AEB3BA'],
    [0.85, '#F4F5F7'],
    [1, '#8C9198'],
  ],
  gold: [
    [0, '#FFF6C9'],
    [0.38, '#E8B84A'],
    [0.5, '#7A5200'],
    [0.53, '#5C3D00'],
    [0.62, '#D9A93A'],
    [0.85, '#FFE9A3'],
    [1, '#A67C00'],
  ],
};

function createFillStyle(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  options: TextOptions,
  box?: { y: number; h: number }
): string | CanvasGradient {
  if (options.fillType === 'chrome' || options.fillType === 'gold') {
    const y0 = box ? box.y : height * 0.2;
    const y1 = box ? box.y + box.h : height * 0.8;
    const grad = ctx.createLinearGradient(0, y0, 0, y1);
    for (const [o, c] of METAL_STOPS[options.fillType]) grad.addColorStop(o, c);
    return grad;
  }
  if (options.fillType === 'gradient-linear') {
    const angleRad = (options.gradientAngle * Math.PI) / 180;
    const cx = width / 2;
    const cy = height / 2;
    const diag = Math.sqrt(width * width + height * height) / 2;
    const grad = ctx.createLinearGradient(
      cx - Math.cos(angleRad) * diag,
      cy - Math.sin(angleRad) * diag,
      cx + Math.cos(angleRad) * diag,
      cy + Math.sin(angleRad) * diag
    );
    grad.addColorStop(0, options.gradientStart);
    grad.addColorStop(1, options.gradientEnd);
    return grad;
  }
  if (options.fillType === 'gradient-radial') {
    const cx = width / 2;
    const cy = height / 2;
    const r = Math.max(width, height) / 2;
    const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
    grad.addColorStop(0, options.gradientStart);
    grad.addColorStop(1, options.gradientEnd);
    return grad;
  }
  return options.fillColor;
}

/**
 * Draw all text glyphs (Horizontal or Vertical Spine Stack)
 */
function drawTypographyPass(
  ctx: CanvasRenderingContext2D,
  layout: LayoutBox,
  options: TextOptions,
  offsetX: number,
  offsetY: number,
  doFill: boolean,
  fillStyle: string | CanvasGradient,
  doStroke: boolean,
  strokeWidth: number,
  strokeColor: string
) {
  ctx.font = buildFontString(
    options.fontStyle,
    options.fontWeight,
    layout.actualFontSize,
    options.fontFamily
  );
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  if (options.orientation === 'vertical-spine') {
    const centerX = layout.contentX + layout.contentW / 2 + offsetX;
    for (const slot of layout.verticalSlots) {
      if (slot.isGap) continue;
      const drawX = centerX - slot.width / 2;
      const drawY = layout.contentY + slot.centerY + offsetY;

      if (doStroke && strokeWidth > 0) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.miterLimit = 2;
        ctx.strokeText(slot.char, drawX, drawY);
      }
      if (doFill) {
        ctx.fillStyle = fillStyle;
        ctx.fillText(slot.char, drawX, drawY);
      }
    }
    return;
  }

  // Horizontal Multiline
  const firstBaselineY = layout.contentY + layout.globalMaxAscent + offsetY;

  layout.lines.forEach((lm, lineIdx) => {
    let startX = layout.contentX + offsetX;
    if (options.textAlign === 'center') {
      startX = layout.contentX + (layout.contentW - lm.totalAdvance) / 2 + offsetX;
    } else if (options.textAlign === 'right') {
      startX = layout.contentX + (layout.contentW - lm.totalAdvance) + offsetX;
    }

    const baselineY = firstBaselineY + lineIdx * layout.actualLineHeight;
    let currentX = startX;

    if (lm.whole) {
      if (doStroke && strokeWidth > 0) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.miterLimit = 2;
        ctx.strokeText(lm.text, startX, baselineY);
      }
      if (doFill) {
        ctx.fillStyle = fillStyle;
        ctx.fillText(lm.text, startX, baselineY);
      }
      return;
    }

    for (let c = 0; c < lm.chars.length; c++) {
      const g = lm.chars[c];

      if (doStroke && strokeWidth > 0) {
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = strokeWidth;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.miterLimit = 2;
        ctx.strokeText(g.char, currentX, baselineY);
      }

      if (doFill) {
        ctx.fillStyle = fillStyle;
        ctx.fillText(g.char, currentX, baselineY);
      }

      currentX += g.width + layout.actualLetterSpacing;
    }
  });
}

/** Three-pass separable box blur ≈ gaussian, on a single float channel. */
function blurChannel(src: Float32Array, w: number, h: number, r: number): Float32Array {
  const a = Float32Array.from(src);
  if (r < 1) return a;
  const b = new Float32Array(w * h);
  const norm = 1 / (2 * r + 1);
  for (let pass = 0; pass < 3; pass++) {
    // horizontal: a -> b
    for (let y = 0; y < h; y++) {
      const row = y * w;
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += a[row + Math.min(w - 1, Math.max(0, k))];
      for (let x = 0; x < w; x++) {
        b[row + x] = sum * norm;
        sum += a[row + Math.min(w - 1, x + r + 1)] - a[row + Math.max(0, x - r)];
      }
    }
    // vertical: b -> a
    for (let x = 0; x < w; x++) {
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += b[Math.min(h - 1, Math.max(0, k)) * w + x];
      for (let y = 0; y < h; y++) {
        a[y * w + x] = sum * norm;
        sum += b[Math.min(h - 1, y + r + 1) * w + x] - b[Math.max(0, y - r) * w + x];
      }
    }
  }
  return a;
}

/**
 * Puff print: treats the artwork's coverage as a height map, blurs it into
 * soft domes, then lights it from the top-left so letters look inflated.
 */
function applyPuffPrint(source: HTMLCanvasElement, o: TextOptions, renderScale: number): HTMLCanvasElement {
  const w = source.width;
  const h = source.height;
  const sctx = source.getContext('2d', { willReadFrequently: true });
  if (!sctx || w === 0 || h === 0) return source;
  const img = sctx.getImageData(0, 0, w, h);
  const d = img.data;

  const alpha = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) alpha[i] = d[i * 4 + 3] / 255;

  const r = Math.max(1, Math.round(o.fontSize * renderScale * 0.07 * (o.puffSize / 50)));
  const height = blurChannel(alpha, w, h, Math.max(1, Math.round(r / 1.7)));

  // light from top-left, viewer straight on
  let lx = -0.45, ly = -0.6, lz = 0.66;
  const ll = Math.hypot(lx, ly, lz);
  lx /= ll; ly /= ll; lz /= ll;
  let hx = lx, hy = ly, hz = lz + 1;
  const hl = Math.hypot(hx, hy, hz);
  hx /= hl; hy /= hl; hz /= hl;
  const slope = r * 1.6; // how steep the dome edges are
  const shine = o.puffShine / 100;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const a = d[i * 4 + 3];
      if (a === 0) continue;
      const xl = height[y * w + Math.max(0, x - 1)];
      const xr = height[y * w + Math.min(w - 1, x + 1)];
      const yu = height[Math.max(0, y - 1) * w + x];
      const yd = height[Math.min(h - 1, y + 1) * w + x];
      let nx = -(xr - xl) * slope;
      let ny = -(yd - yu) * slope;
      let nz = 1;
      const nl = Math.hypot(nx, ny, nz);
      nx /= nl; ny /= nl; nz /= nl;
      const diffuse = Math.max(0, nx * lx + ny * ly + nz * lz);
      const spec = Math.pow(Math.max(0, nx * hx + ny * hy + nz * hz), 28) * shine;
      // flat areas ≈ 1.0, lit edges brighter, far edges darker
      const f = 0.42 + 0.72 * diffuse;
      const p = i * 4;
      d[p] = Math.min(255, d[p] * f + 255 * spec * 0.85);
      d[p + 1] = Math.min(255, d[p + 1] * f + 255 * spec * 0.85);
      d[p + 2] = Math.min(255, d[p + 2] * f + 255 * spec * 0.85);
    }
  }

  const shaded = document.createElement('canvas');
  shaded.width = w;
  shaded.height = h;
  shaded.getContext('2d')!.putImageData(img, 0, 0);
  if (!o.puffShadow) return shaded;

  // soft contact shadow so the print looks raised off the fabric
  const out = document.createElement('canvas');
  out.width = w;
  out.height = h;
  const octx = out.getContext('2d')!;
  octx.shadowColor = 'rgba(0,0,0,0.38)';
  octx.shadowBlur = r * 1.2;
  octx.shadowOffsetY = Math.max(1, r * 0.45);
  octx.drawImage(shaded, 0, 0);
  return out;
}

/** How far the 3D effect reaches, in 1x pixels. */
function reach3D(o: TextOptions): number {
  if (o.style3D === 'long') return o.depth3D * 4;
  if (o.style3D === 'echo' || o.style3D === 'outline-echo') return o.depth3D * o.layers3D;
  return o.depth3D;
}

function hexToRgb(hex: string): [number, number, number] {
  let h = hex.replace('#', '');
  if (h.length === 3) h = h.split('').map((c) => c + c).join('');
  const n = parseInt(h.slice(0, 6), 16);
  if (Number.isNaN(n)) return [0, 0, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixColor(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const m = (x: number, y: number) => Math.round(x + (y - x) * t);
  return `rgb(${m(r1, r2)},${m(g1, g2)},${m(b1, b2)})`;
}

/**
 * 3D effects drawn behind the main text. The extrusion includes the outline
 * thickness so it lines up with stroked text.
 */
function draw3D(ctx: CanvasRenderingContext2D, layout: LayoutBox, o: TextOptions, renderScale: number) {
  const a = (o.angle3D * Math.PI) / 180;
  const ux = Math.cos(a);
  const uy = Math.sin(a);
  const outline =
    (o.hasStroke ? o.strokeWidth * renderScale : 0) +
    (o.hasOuterStroke ? o.outerStrokeWidth * renderScale * 2 : 0);
  const pass = (dx: number, dy: number, color: string) =>
    drawTypographyPass(ctx, layout, o, dx, dy, true, color, outline > 0, outline, color);

  ctx.save();
  if (o.style3D === 'block' || o.style3D === 'shaded') {
    const steps = Math.max(1, Math.round(o.depth3D * renderScale));
    for (let d = steps; d >= 1; d--) {
      const color = o.style3D === 'shaded' ? mixColor(o.color3D, o.color3DEnd, d / steps) : o.color3D;
      pass(ux * d, uy * d, color);
    }
  } else if (o.style3D === 'long') {
    // Solid long shadow on its own layer, then faded out along its length
    const layer = document.createElement('canvas');
    layer.width = ctx.canvas.width;
    layer.height = ctx.canvas.height;
    const lctx = layer.getContext('2d');
    if (lctx) {
      const steps = Math.max(1, Math.round(o.depth3D * 4 * renderScale));
      const step = Math.max(1, Math.floor(renderScale / 2));
      for (let d = steps; d >= 1; d -= step) {
        drawTypographyPass(lctx, layout, o, ux * d, uy * d, true, o.color3D, outline > 0, outline, o.color3D);
      }
      const cx = layout.contentX + layout.contentW / 2;
      const cy = layout.contentY + layout.contentH / 2;
      const half = Math.max(layout.contentW, layout.contentH) / 2;
      const g = lctx.createLinearGradient(cx - ux * half, cy - uy * half, cx + ux * (half + steps), cy + uy * (half + steps));
      g.addColorStop(0, 'rgba(0,0,0,0.95)');
      g.addColorStop(0.4, 'rgba(0,0,0,0.75)');
      g.addColorStop(0.78, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,0)');
      lctx.globalCompositeOperation = 'destination-in';
      lctx.fillStyle = g;
      lctx.fillRect(0, 0, layer.width, layer.height);
      ctx.drawImage(layer, 0, 0);
    }
  } else {
    const gap = o.depth3D * renderScale;
    const lineW = Math.max(1.5 * renderScale, Math.min(4 * renderScale, gap * 0.35));
    for (let k = o.layers3D; k >= 1; k--) {
      const dx = ux * gap * k;
      const dy = uy * gap * k;
      if (o.style3D === 'echo') {
        pass(dx, dy, k % 2 === 1 ? o.color3D : o.color3DEnd);
      } else {
        // Knock out what's behind this copy, then draw its outline
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        drawTypographyPass(ctx, layout, o, dx, dy, true, '#000', outline > 0, outline, '#000');
        ctx.restore();
        drawTypographyPass(ctx, layout, o, dx, dy, false, '', true, outline + lineW, o.color3D);
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        drawTypographyPass(ctx, layout, o, dx, dy, true, '#000', outline > 0, Math.max(0, outline - lineW), '#000');
        ctx.restore();
      }
    }
    if (o.style3D === 'outline-echo') {
      // clear the area where the main text will sit so lines don't show through
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      drawTypographyPass(ctx, layout, o, 0, 0, true, '#000', outline > 0, outline, '#000');
      ctx.restore();
    }
  }
  ctx.restore();
}

/**
 * Measure and render transparent text & technical frames into an HTML5 Canvas
 */
export { reach3D, mixColor };

export function renderTextToCanvas(options: TextOptions): HTMLCanvasElement {
  const renderScale = options.scale;
  const measureCanvas = document.createElement('canvas');
  const measureCtx = measureCanvas.getContext('2d');
  if (!measureCtx) return measureCanvas;

  // Curved Arc Path mode (only when Horizontal + curved enabled + non-zero angle)
  if (
    options.orientation === 'horizontal' &&
    options.curved &&
    options.curveAngle !== 0
  ) {
    return renderCurvedTextCanvas(options, renderScale);
  }

  const layout = computeLayout(measureCtx, options, renderScale);

  const artCanvas = document.createElement('canvas');
  artCanvas.width = layout.width;
  artCanvas.height = layout.height;
  const ctx = artCanvas.getContext('2d');
  if (!ctx) return artCanvas;

  const styleFill = createFillStyle(ctx, layout.width, layout.height, options, {
    y: layout.contentY,
    h: layout.contentH,
  });
  const frameInkStyle =
    options.fillType === 'outline-only' ? options.strokeColor : styleFill;

  // 1. Draw 3D extrusion / echo layers (behind text) if enabled
  if (options.has3D && layout.actual3DDepth > 0) {
    draw3D(ctx, layout, options, renderScale);
  }

  // 2. Draw Drop Shadow / Glow if enabled
  if (options.hasShadow) {
    ctx.save();
    ctx.shadowColor = options.shadowColor;
    ctx.shadowBlur = layout.actualShadowBlur;
    ctx.shadowOffsetX = layout.actualShadowOffsetX;
    ctx.shadowOffsetY = layout.actualShadowOffsetY;
    drawTypographyPass(
      ctx,
      layout,
      options,
      0,
      0,
      options.fillType !== 'outline-only',
      styleFill,
      options.hasStroke,
      layout.actualStrokeWidth,
      options.strokeColor
    );
    drawTechnicalFrame(ctx, layout, options, frameInkStyle, renderScale);
    ctx.restore();
  }

  // 3. Outer outline (sits behind the main stroke and fill)
  if (options.hasOuterStroke && options.outerStrokeWidth > 0) {
    drawTypographyPass(
      ctx,
      layout,
      options,
      0,
      0,
      false,
      '',
      true,
      layout.actualStrokeWidth + options.outerStrokeWidth * renderScale * 2,
      options.outerStrokeColor
    );
  }

  // 3b. Draw Technical Frame / Stamp
  drawTechnicalFrame(ctx, layout, options, frameInkStyle, renderScale);

  // 4. Draw Primary Crisp Typography Pass
  drawTypographyPass(
    ctx,
    layout,
    options,
    0,
    0,
    options.fillType !== 'outline-only',
    styleFill,
    options.hasStroke,
    layout.actualStrokeWidth,
    options.strokeColor
  );

  // 5. Apply Distress / Concrete Grain transparent mask (before emboss or after)
  if (options.distressAmount > 0) {
    applyConcreteDistressMask(
      ctx,
      layout.width,
      layout.height,
      options.distressAmount,
      renderScale,
      `${layout.transformedText}|${options.fontFamily}|${options.frameStyle}`
    );
  }

  // 6. Apply 3D Silicone / High-Density Emboss raised bevels if enabled
  if (options.puffPrint) {
    return applyPuffPrint(artCanvas, options, renderScale);
  }
  if (options.siliconeEmboss) {
    return applySiliconeEmboss(artCanvas, options, renderScale);
  }

  return artCanvas;
}

/**
 * Curved Arc text canvas renderer (supports distress + silicone emboss)
 */
function renderCurvedTextCanvas(
  options: TextOptions,
  renderScale: number
): HTMLCanvasElement {
  const transformedText = applyTextTransform(
    options.text.length > 0 ? options.text : ' ',
    options.textTransform
  );
  const actualFontSize = options.fontSize * renderScale;
  const actualLetterSpacing = options.letterSpacing * renderScale;
  const actualLineHeight = actualFontSize * options.lineHeight;
  const actualStrokeWidth = options.hasStroke
    ? options.strokeWidth * renderScale
    : 0;
  const actualPadding = Math.max(20 * renderScale, options.padding * renderScale);

  const artCanvas = document.createElement('canvas');
  const ctx = artCanvas.getContext('2d');
  if (!ctx) return artCanvas;

  ctx.font = buildFontString(
    options.fontStyle,
    options.fontWeight,
    actualFontSize,
    options.fontFamily
  );

  const lines = transformedText.split('\n');
  let maxLineW = 0;
  const lineInfos = lines.map((line) => {
    const chars = Array.from(line).map((ch) => ({
      char: ch,
      width: ctx.measureText(ch).width,
    }));
    const totalW = chars.reduce(
      (acc, c, idx) => acc + c.width + (idx < chars.length - 1 ? actualLetterSpacing : 0),
      0
    );
    if (totalW > maxLineW) maxLineW = totalW;
    return { chars, totalW };
  });

  const radAngle = (options.curveAngle * Math.PI) / 180;
  const radius = Math.max(
    120 * renderScale,
    maxLineW / Math.abs(radAngle) || 220 * renderScale
  );

  let minProjX = Infinity;
  let maxProjX = -Infinity;
  let minProjY = Infinity;
  let maxProjY = -Infinity;
  const anglePerPixel = radAngle / (maxLineW || 1);
  const isUpArc = options.curveAngle > 0;

  lineInfos.forEach((li, lineIdx) => {
    const lineRadius = isUpArc
      ? radius - lineIdx * actualLineHeight
      : radius + lineIdx * actualLineHeight;
    let currentX = -li.totalW / 2;

    li.chars.forEach((c) => {
      const charMidX = currentX + c.width / 2;
      const theta =
        charMidX * anglePerPixel - (Math.PI / 2) * (isUpArc ? 1 : -1);
      const cx = lineRadius * Math.cos(theta);
      const cy = lineRadius * Math.sin(theta);
      const rBox = Math.max(c.width, actualFontSize) / 2 + actualStrokeWidth;
      if (cx - rBox < minProjX) minProjX = cx - rBox;
      if (cx + rBox > maxProjX) maxProjX = cx + rBox;
      if (cy - rBox < minProjY) minProjY = cy - rBox;
      if (cy + rBox > maxProjY) maxProjY = cy + rBox;
      currentX += c.width + actualLetterSpacing;
    });
  });

  const outerW = options.hasOuterStroke ? options.outerStrokeWidth * renderScale * 2 : 0;
  const extraPad =
    actualPadding +
    actualStrokeWidth +
    outerW +
    (options.has3D ? reach3D(options) * renderScale : 0) +
    (options.hasShadow ? options.shadowBlur * renderScale : 0) +
    (options.siliconeEmboss ? 10 * renderScale : 0);

  artCanvas.width = Math.max(
    100,
    Math.ceil(maxProjX - minProjX + extraPad * 2)
  );
  artCanvas.height = Math.max(
    100,
    Math.ceil(maxProjY - minProjY + extraPad * 2)
  );

  ctx.font = buildFontString(
    options.fontStyle,
    options.fontWeight,
    actualFontSize,
    options.fontFamily
  );
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const styleFill = createFillStyle(ctx, artCanvas.width, artCanvas.height, options, {
    y: extraPad,
    h: artCanvas.height - extraPad * 2,
  });
  const centerX = artCanvas.width / 2 - (minProjX + maxProjX) / 2;
  const centerY = artCanvas.height / 2 - (minProjY + maxProjY) / 2;

  /** Draw every glyph of the arc, shifted by (dx, dy). */
  const arcPass = (
    dx: number,
    dy: number,
    doFill: boolean,
    fill: string | CanvasGradient,
    doStroke: boolean,
    strokeW: number,
    strokeCol: string
  ) => {
    lineInfos.forEach((li, lineIdx) => {
      const lineRadius = isUpArc
        ? radius - lineIdx * actualLineHeight
        : radius + lineIdx * actualLineHeight;
      let currentX = -li.totalW / 2;
      for (const c of li.chars) {
        const charMidX = currentX + c.width / 2;
        const theta = charMidX * anglePerPixel - (Math.PI / 2) * (isUpArc ? 1 : -1);
        ctx.save();
        ctx.translate(centerX + dx + lineRadius * Math.cos(theta), centerY + dy + lineRadius * Math.sin(theta));
        ctx.rotate(theta + (Math.PI / 2) * (isUpArc ? 1 : -1));
        if (doStroke && strokeW > 0) {
          ctx.strokeStyle = strokeCol;
          ctx.lineWidth = strokeW;
          ctx.lineJoin = 'round';
          ctx.lineCap = 'round';
          ctx.strokeText(c.char, 0, 0);
        }
        if (doFill) {
          ctx.fillStyle = fill;
          ctx.fillText(c.char, 0, 0);
        }
        ctx.restore();
        currentX += c.width + actualLetterSpacing;
      }
    });
  };

  // 3D behind the arc
  if (options.has3D) {
    const a3 = (options.angle3D * Math.PI) / 180;
    const ux = Math.cos(a3);
    const uy = Math.sin(a3);
    const ol = actualStrokeWidth + outerW;
    if (options.style3D === 'echo' || options.style3D === 'outline-echo') {
      const gap = options.depth3D * renderScale;
      for (let k = options.layers3D; k >= 1; k--) {
        if (options.style3D === 'echo') {
          const col = k % 2 === 1 ? options.color3D : options.color3DEnd;
          arcPass(ux * gap * k, uy * gap * k, true, col, ol > 0, ol, col);
        } else {
          arcPass(ux * gap * k, uy * gap * k, false, '', true, ol + Math.max(1.5 * renderScale, gap * 0.3), options.color3D);
        }
      }
    } else {
      const steps = Math.max(1, Math.round(reach3D(options) * renderScale));
      for (let d = steps; d >= 1; d--) {
        const col =
          options.style3D === 'shaded' ? mixColor(options.color3D, options.color3DEnd, d / steps) : options.color3D;
        if (options.style3D === 'long') ctx.globalAlpha = 0.9 * (1 - d / (steps + 1));
        arcPass(ux * d, uy * d, true, col, ol > 0, ol, col);
      }
      ctx.globalAlpha = 1;
    }
  }

  // second outline
  if (outerW > 0) {
    arcPass(0, 0, false, '', true, actualStrokeWidth + outerW, options.outerStrokeColor);
  }

  if (options.hasShadow) {
    ctx.shadowColor = options.shadowColor;
    ctx.shadowBlur = options.shadowBlur * renderScale;
    ctx.shadowOffsetX = options.shadowOffsetX * renderScale;
    ctx.shadowOffsetY = options.shadowOffsetY * renderScale;
  }
  arcPass(
    0,
    0,
    options.fillType !== 'outline-only',
    styleFill,
    options.hasStroke && actualStrokeWidth > 0,
    actualStrokeWidth,
    options.strokeColor
  );
  ctx.shadowColor = 'transparent';

  if (options.distressAmount > 0) {
    applyConcreteDistressMask(
      ctx,
      artCanvas.width,
      artCanvas.height,
      options.distressAmount,
      renderScale,
      `${transformedText}|curved`
    );
  }

  if (options.puffPrint) {
    return applyPuffPrint(artCanvas, options, renderScale);
  }
  if (options.siliconeEmboss) {
    return applySiliconeEmboss(artCanvas, options, renderScale);
  }

  return artCanvas;
}

/**
 * Escape XML special characters for clean SVG serialization
 */
function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

/**
 * Export styled text, technical frames, gradients, and effects as a print-house ready Vector SVG
 */
export function exportTextToSVG(options: TextOptions): string {
  const measureCanvas = document.createElement('canvas');
  const ctx = measureCanvas.getContext('2d');
  if (!ctx) return '';

  // Use 1x coordinate space so SVG viewBox is clean, exact, and infinitely scalable
  const svgScale = 1;
  const layout = computeLayout(ctx, options, svgScale);
  const { width: w, height: h } = layout;

  const isSpecStamp = options.frameStyle === 'spec-stamp';

  // Build <defs>
  const defs: string[] = [];

  // Embedded Google Fonts @import for Illustrator / Figma / Browser vector fidelity
  defs.push(
    `<style type="text/css">@import url('${googleFontUrl(options.fontFamily).replace(/&/g, '&amp;')}');${
      isSpecStamp ? `@import url('${googleFontUrl('JetBrains Mono').replace(/&/g, '&amp;')}');` : ''
    }</style>`
  );

  // Fill reference
  let fillAttr = options.fillColor;
  if (options.fillType === 'outline-only') {
    fillAttr = 'none';
  } else if (options.fillType === 'gradient-linear') {
    const rad = (options.gradientAngle * Math.PI) / 180;
    const x1 = (50 - Math.cos(rad) * 50).toFixed(1);
    const y1 = (50 - Math.sin(rad) * 50).toFixed(1);
    const x2 = (50 + Math.cos(rad) * 50).toFixed(1);
    const y2 = (50 + Math.sin(rad) * 50).toFixed(1);
    defs.push(
      `<linearGradient id="alpha-grad" x1="${x1}%" y1="${y1}%" x2="${x2}%" y2="${y2}%">` +
        `<stop offset="0%" stop-color="${escapeXml(options.gradientStart)}" />` +
        `<stop offset="100%" stop-color="${escapeXml(options.gradientEnd)}" />` +
        `</linearGradient>`
    );
    fillAttr = 'url(#alpha-grad)';
  } else if (options.fillType === 'gradient-radial') {
    defs.push(
      `<radialGradient id="alpha-grad" cx="50%" cy="50%" r="50%">` +
        `<stop offset="0%" stop-color="${escapeXml(options.gradientStart)}" />` +
        `<stop offset="100%" stop-color="${escapeXml(options.gradientEnd)}" />` +
        `</radialGradient>`
    );
    fillAttr = 'url(#alpha-grad)';
  }

  const frameStrokeColor =
    options.fillType === 'outline-only' ? options.strokeColor : fillAttr;

  // Filters (Drop shadow / Silicone Emboss)
  let filterAttr = '';
  if (options.siliconeEmboss) {
    defs.push(
      `<filter id="silicone-emboss" x="-15%" y="-15%" width="130%" height="130%">` +
        `<feDropShadow dx="2" dy="3" stdDeviation="2.5" flood-color="#000000" flood-opacity="0.65" />` +
        `</filter>`
    );
    filterAttr = ' filter="url(#silicone-emboss)"';
  } else if (options.hasShadow) {
    defs.push(
      `<filter id="text-shadow" x="-25%" y="-25%" width="150%" height="150%">` +
        `<feDropShadow dx="${options.shadowOffsetX}" dy="${options.shadowOffsetY}" stdDeviation="${(
          options.shadowBlur / 2
        ).toFixed(1)}" flood-color="${escapeXml(options.shadowColor)}" />` +
        `</filter>`
    );
    filterAttr = ' filter="url(#text-shadow)"';
  }

  // Distress concrete grain vector mask
  let maskAttr = '';
  if (options.distressAmount > 0) {
    let seed = 1337;
    const key = `${layout.transformedText}|${options.fontFamily}|${options.frameStyle}`;
    for (let i = 0; i < key.length; i++) {
      seed = ((seed << 5) - seed + key.charCodeAt(i)) | 0;
    }
    const rand = mulberry32(seed);
    const intensity = options.distressAmount / 100;
    const speckCount = Math.min(900, Math.floor((w * h) * 0.004 * intensity));
    const maskParts: string[] = [
      `<rect x="0" y="0" width="${w}" height="${h}" fill="white" />`,
    ];
    for (let i = 0; i < speckCount; i++) {
      const gx = (rand() * w).toFixed(1);
      const gy = (rand() * h).toFixed(1);
      const gw = (1 + rand() * 3 * intensity).toFixed(1);
      const gh = (1 + rand() * 2.5 * intensity).toFixed(1);
      maskParts.push(`<rect x="${gx}" y="${gy}" width="${gw}" height="${gh}" fill="black" />`);
    }
    defs.push(`<mask id="concrete-distress">${maskParts.join('')}</mask>`);
    maskAttr = ' mask="url(#concrete-distress)"';
  }

  // Build Technical Frame vector paths
  const framePaths: string[] = [];
  if (options.frameStyle !== 'none') {
    const {
      frameX: fx,
      frameY: fy,
      frameW: fw,
      frameH: fh,
      actualFrameStroke: sw,
      specFontSize,
      specHeaderBand,
      specFooterBand,
    } = layout;

    if (options.frameStyle === 'solid-box') {
      framePaths.push(
        `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="none" stroke="${frameStrokeColor}" stroke-width="${sw}" />`
      );
    } else if (options.frameStyle === 'bracket') {
      const tick = Math.max(14, Math.min(fw * 0.16, fh * 0.25, 42));
      const d = [
        `M ${fx + tick} ${fy} L ${fx} ${fy} L ${fx} ${fy + fh} L ${fx + tick} ${fy + fh}`,
        `M ${fx + fw - tick} ${fy} L ${fx + fw} ${fy} L ${fx + fw} ${fy + fh} L ${fx + fw - tick} ${fy + fh}`,
      ].join(' ');
      framePaths.push(
        `<path d="${d}" fill="none" stroke="${frameStrokeColor}" stroke-width="${sw}" stroke-linecap="square" />`
      );
    } else if (options.frameStyle === 'crosshairs') {
      const arm = Math.max(12, Math.min(28, Math.min(fw, fh) * 0.14));
      const cross = Math.max(7, arm * 0.45);
      const corners = [
        { cx: fx, cy: fy, dx: 1, dy: 1 },
        { cx: fx + fw, cy: fy, dx: -1, dy: 1 },
        { cx: fx, cy: fy + fh, dx: 1, dy: -1 },
        { cx: fx + fw, cy: fy + fh, dx: -1, dy: -1 },
      ];
      const segs: string[] = [];
      for (const c of corners) {
        segs.push(`M ${c.cx - cross} ${c.cy} L ${c.cx + cross} ${c.cy}`);
        segs.push(`M ${c.cx} ${c.cy - cross} L ${c.cx} ${c.cy + cross}`);
        segs.push(
          `M ${c.cx + c.dx * (cross * 0.6)} ${c.cy} L ${c.cx + c.dx * (cross + arm)} ${c.cy}`
        );
        segs.push(
          `M ${c.cx} ${c.cy + c.dy * (cross * 0.6)} L ${c.cx} ${c.cy + c.dy * (cross + arm)}`
        );
      }
      const midTick = Math.max(6, cross * 0.6);
      segs.push(`M ${fx + fw / 2} ${fy - midTick} L ${fx + fw / 2} ${fy + midTick}`);
      segs.push(
        `M ${fx + fw / 2} ${fy + fh - midTick} L ${fx + fw / 2} ${fy + fh + midTick}`
      );
      framePaths.push(
        `<path d="${segs.join(' ')}" fill="none" stroke="${frameStrokeColor}" stroke-width="${sw}" stroke-linecap="square" />`
      );
    } else if (options.frameStyle === 'spec-stamp') {
      const headerLineY = fy + specHeaderBand;
      const footerLineY = fy + fh - specFooterBand;
      const insetX = Math.max(10, specFontSize * 0.85);
      const sq = Math.max(6, specFontSize * 0.55);
      const topLabel = escapeXml(
        (options.specHeaderText || 'ARCHIVE // SPEC 01').toUpperCase()
      );
      const bottomLabel = escapeXml(
        (options.specFooterText || 'HEAVYWEIGHT 400GSM · 300DPI').toUpperCase()
      );
      const tag = options.orientation === 'vertical-spine' ? 'SPINE-V' : 'STD-H';

      framePaths.push(
        `<rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" fill="none" stroke="${frameStrokeColor}" stroke-width="${sw}" />`
      );
      framePaths.push(
        `<path d="M ${fx} ${headerLineY} L ${fx + fw} ${headerLineY} M ${fx} ${footerLineY} L ${fx + fw} ${footerLineY}" fill="none" stroke="${frameStrokeColor}" stroke-width="${sw}" />`
      );
      framePaths.push(
        `<text x="${fx + insetX}" y="${fy + specHeaderBand / 2}" fill="${frameStrokeColor}" font-family="'JetBrains Mono', 'Space Mono', monospace" font-weight="700" font-size="${specFontSize}" dominant-baseline="central" text-anchor="start">${topLabel}</text>`
      );
      framePaths.push(
        `<text x="${fx + fw - insetX}" y="${fy + specHeaderBand / 2}" fill="${frameStrokeColor}" font-family="'JetBrains Mono', 'Space Mono', monospace" font-weight="700" font-size="${specFontSize}" dominant-baseline="central" text-anchor="end">${tag}</text>`
      );
      framePaths.push(
        `<text x="${fx + insetX}" y="${footerLineY + specFooterBand / 2}" fill="${frameStrokeColor}" font-family="'JetBrains Mono', 'Space Mono', monospace" font-weight="700" font-size="${specFontSize}" dominant-baseline="central" text-anchor="start">${bottomLabel}</text>`
      );
      framePaths.push(
        `<rect x="${fx + fw - insetX - sq}" y="${footerLineY + (specFooterBand - sq) / 2}" width="${sq}" height="${sq}" fill="${frameStrokeColor}" />`
      );
    }
  }

  // Build Typography SVG elements
  const strokeAttrs =
    options.hasStroke && options.strokeWidth > 0
      ? ` stroke="${escapeXml(options.strokeColor)}" stroke-width="${options.strokeWidth}" stroke-linejoin="round" stroke-linecap="round" paint-order="stroke fill"`
      : '';

  const baseFontAttrs = `font-family="'${escapeXml(options.fontFamily)}', sans-serif" font-size="${options.fontSize}" font-weight="${options.fontWeight}" font-style="${options.fontStyle}"`;

  const renderSvgTextGroup = (
    dx: number,
    dy: number,
    fillOverride?: string,
    includeStroke: boolean = true
  ): string => {
    const f = fillOverride ?? fillAttr;
    const s = includeStroke ? strokeAttrs : '';
    const els: string[] = [];

    if (options.orientation === 'vertical-spine') {
      const centerX = layout.contentX + layout.contentW / 2 + dx;
      for (const slot of layout.verticalSlots) {
        if (slot.isGap) continue;
        const y = (layout.contentY + slot.centerY + dy).toFixed(2);
        els.push(
          `<text x="${centerX.toFixed(2)}" y="${y}" ${baseFontAttrs} fill="${f}"${s} text-anchor="middle">${escapeXml(
            slot.char
          )}</text>`
        );
      }
    } else {
      const firstBaselineY = layout.contentY + layout.globalMaxAscent + dy;
      layout.lines.forEach((lm, idx) => {
        if (!lm.text) return;
        const y = (firstBaselineY + idx * layout.actualLineHeight).toFixed(2);
        let x = layout.contentX + dx;
        let anchor = 'start';
        if (options.textAlign === 'center') {
          x = layout.contentX + layout.contentW / 2 + dx;
          anchor = 'middle';
        } else if (options.textAlign === 'right') {
          x = layout.contentX + layout.contentW + dx;
          anchor = 'end';
        }
        els.push(
          `<text x="${x.toFixed(2)}" y="${y}" ${baseFontAttrs} letter-spacing="${options.letterSpacing}px" fill="${f}"${s} text-anchor="${anchor}">${escapeXml(
            lm.text
          )}</text>`
        );
      });
    }

    return els.join('\n    ');
  };

  const extrusionLayers: string[] = [];
  if (options.has3D && options.depth3D > 0) {
    for (let d = options.depth3D; d >= 1; d--) {
      extrusionLayers.push(renderSvgTextGroup(d, d, escapeXml(options.color3D), false));
    }
  }

  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">`,
    `  <defs>`,
    `    ${defs.join('\n    ')}`,
    `  </defs>`,
    `  <g id="alphastudio-artwork"${filterAttr}${maskAttr}>`,
    extrusionLayers.length > 0
      ? `    <g id="extrusion-3d">\n    ${extrusionLayers.join('\n    ')}\n    </g>`
      : '',
    framePaths.length > 0
      ? `    <g id="technical-frame">\n      ${framePaths.join('\n      ')}\n    </g>`
      : '',
    `    <g id="typography">\n    ${renderSvgTextGroup(0, 0)}\n    </g>`,
    `  </g>`,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('\n');
}
