/**
 * True vector export: every letter becomes an outlined path (no fonts needed
 * to open the file), so Illustrator, CorelDRAW, Inkscape, vinyl cutters and
 * screen-print separators all read it correctly.
 *
 * Positions come from the same layout the PNG renderer uses, so the SVG
 * matches the preview letter for letter.
 */
import opentype from 'opentype.js';
import {
  TextOptions,
  computeLayout,
  LayoutBox,
  applyTextTransform,
  reach3D,
  mixColor,
} from './textCanvas';

type Font = opentype.Font;
type Cmd = opentype.PathCommand;

const fontCache = new Map<string, Promise<Font>>();

const slugOf = (family: string) => family.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function fetchFont(family: string, weight: string | number, style: 'normal' | 'italic'): Promise<Font> {
  const key = `${family}|${weight}|${style}`;
  let p = fontCache.get(key);
  if (!p) {
    const url = `https://cdn.jsdelivr.net/fontsource/fonts/${slugOf(family)}@latest/latin-${weight}-${style}.woff`;
    p = fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error(`Font file not found (${r.status})`);
        return r.arrayBuffer();
      })
      .then((buf) => opentype.parse(buf));
    p.catch(() => fontCache.delete(key));
    fontCache.set(key, p);
  }
  return p;
}

/** Load the right file, falling back to upright (we slant it) if there's no italic. */
async function loadFont(family: string, weight: string | number, italic: boolean): Promise<{ font: Font; fakeItalic: boolean }> {
  if (italic) {
    try {
      return { font: await fetchFont(family, weight, 'italic'), fakeItalic: false };
    } catch {
      /* no real italic, slant the upright */
    }
  }
  return { font: await fetchFont(family, weight, 'normal'), fakeItalic: italic };
}

// ---------- geometry helpers ----------

type Pt = { x: number; y: number };
type Xform = (p: Pt) => Pt;

class Bounds {
  minX = Infinity;
  minY = Infinity;
  maxX = -Infinity;
  maxY = -Infinity;
  add(x: number, y: number, pad = 0) {
    if (x - pad < this.minX) this.minX = x - pad;
    if (y - pad < this.minY) this.minY = y - pad;
    if (x + pad > this.maxX) this.maxX = x + pad;
    if (y + pad > this.maxY) this.maxY = y + pad;
  }
  get ok() {
    return this.maxX > this.minX && this.maxY > this.minY;
  }
}

const n = (v: number) => (Math.round(v * 100) / 100).toString();

function cmdsToD(cmds: Cmd[], xf?: Xform): string {
  const t = (x: number, y: number) => (xf ? xf({ x, y }) : { x, y });
  let d = '';
  for (const c of cmds) {
    if (c.type === 'M' || c.type === 'L') {
      const p = t(c.x, c.y);
      d += `${c.type}${n(p.x)} ${n(p.y)}`;
    } else if (c.type === 'Q') {
      const a = t(c.x1, c.y1);
      const p = t(c.x, c.y);
      d += `Q${n(a.x)} ${n(a.y)} ${n(p.x)} ${n(p.y)}`;
    } else if (c.type === 'C') {
      const a = t(c.x1, c.y1);
      const b = t(c.x2, c.y2);
      const p = t(c.x, c.y);
      d += `C${n(a.x)} ${n(a.y)} ${n(b.x)} ${n(b.y)} ${n(p.x)} ${n(p.y)}`;
    } else if (c.type === 'Z') {
      d += 'Z';
    }
  }
  return d;
}

function addCmdBounds(b: Bounds, cmds: Cmd[], xf: Xform | undefined, pad: number) {
  for (const c of cmds) {
    if (c.type === 'Z') continue;
    const pts: Pt[] = [{ x: c.x, y: c.y }];
    if (c.type === 'Q' || c.type === 'C') pts.push({ x: c.x1, y: c.y1 });
    if (c.type === 'C') pts.push({ x: c.x2, y: c.y2 });
    for (const p of pts) {
      const q = xf ? xf(p) : p;
      b.add(q.x, q.y, pad);
    }
  }
}

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// ---------- glyph geometry ----------

interface GlyphRun {
  cmds: Cmd[];
  xf?: Xform;
}

const SLANT = Math.tan((12 * Math.PI) / 180);

function slantAround(baseline: number): Xform {
  return (p) => ({ x: p.x + (baseline - p.y) * SLANT, y: p.y });
}

/** Glyph outlines laid out exactly as the PNG renderer lays them out. */
function buildFlatRuns(font: Font, layout: LayoutBox, o: TextOptions, fakeItalic: boolean): GlyphRun[] {
  const size = layout.actualFontSize;
  const runs: GlyphRun[] = [];

  if (o.orientation === 'vertical-spine') {
    const centerX = layout.contentX + layout.contentW / 2;
    for (const slot of layout.verticalSlots) {
      if (slot.isGap) continue;
      const x = centerX - slot.width / 2;
      const y = layout.contentY + slot.centerY;
      runs.push({ cmds: font.getPath(slot.char, x, y, size).commands, xf: fakeItalic ? slantAround(y) : undefined });
    }
    return runs;
  }

  const firstBaseline = layout.contentY + layout.globalMaxAscent;
  layout.lines.forEach((lm, i) => {
    if (!lm.text) return;
    let startX = layout.contentX;
    if (o.textAlign === 'center') startX = layout.contentX + (layout.contentW - lm.totalAdvance) / 2;
    else if (o.textAlign === 'right') startX = layout.contentX + (layout.contentW - lm.totalAdvance);
    const baseline = firstBaseline + i * layout.actualLineHeight;
    const xf = fakeItalic ? slantAround(baseline) : undefined;
    if (lm.whole) {
      runs.push({ cmds: font.getPath(lm.text, startX, baseline, size, { kerning: true }).commands, xf });
    } else {
      let x = startX;
      for (const cm of lm.chars) {
        runs.push({ cmds: font.getPath(cm.char, x, baseline, size).commands, xf });
        x += cm.width + layout.actualLetterSpacing;
      }
    }
  });
  return runs;
}

/** Arc layout, mirroring the PNG arc renderer (centred on 0,0). */
function buildArcRuns(font: Font, o: TextOptions, fakeItalic: boolean): GlyphRun[] {
  const size = o.fontSize;
  const text = applyTextTransform(o.text.length ? o.text : ' ', o.textTransform);
  const measure = document.createElement('canvas').getContext('2d')!;
  measure.font = `${o.fontStyle} ${o.fontWeight} ${size}px "${o.fontFamily}", sans-serif`;
  const lineH = size * o.lineHeight;
  const lines = text.split('\n').map((line) => {
    const chars = Array.from(line).map((ch) => ({ ch, w: measure.measureText(ch).width }));
    const total = chars.reduce((acc, c, i) => acc + c.w + (i < chars.length - 1 ? o.letterSpacing : 0), 0);
    return { chars, total };
  });
  const maxW = Math.max(1, ...lines.map((l) => l.total));
  const rad = (o.curveAngle * Math.PI) / 180;
  const radius = Math.max(120, maxW / Math.abs(rad) || 220);
  const perPx = rad / maxW;
  const up = o.curveAngle > 0;
  const asc = (font.ascender / font.unitsPerEm) * size;
  const desc = (-font.descender / font.unitsPerEm) * size;
  const baseOff = (asc - desc) / 2; // canvas 'middle' baseline

  const runs: GlyphRun[] = [];
  lines.forEach((li, idx) => {
    const r = up ? radius - idx * lineH : radius + idx * lineH;
    let cx = -li.total / 2;
    for (const c of li.chars) {
      const mid = cx + c.w / 2;
      const theta = mid * perPx - (Math.PI / 2) * (up ? 1 : -1);
      const px = r * Math.cos(theta);
      const py = r * Math.sin(theta);
      const rot = theta + (Math.PI / 2) * (up ? 1 : -1);
      const cos = Math.cos(rot);
      const sin = Math.sin(rot);
      const glyph = font.getPath(c.ch, -c.w / 2, baseOff, size).commands;
      const xf: Xform = (p) => {
        const x0 = fakeItalic ? p.x + (baseOff - p.y) * SLANT : p.x;
        return { x: px + x0 * cos - p.y * sin, y: py + x0 * sin + p.y * cos };
      };
      runs.push({ cmds: glyph, xf });
      cx += c.w + o.letterSpacing;
    }
  });
  return runs;
}

// ---------- frames ----------

function framePaths(layout: LayoutBox, o: TextOptions, color: string, mono: Font | null, b: Bounds): string[] {
  const out: string[] = [];
  if (o.frameStyle === 'none') return out;
  const { frameX: fx, frameY: fy, frameW: fw, frameH: fh, actualFrameStroke: sw } = layout;
  const stroke = `fill="none" stroke="${color}" stroke-width="${n(sw)}"`;
  const pad = sw / 2;
  b.add(fx, fy, pad);
  b.add(fx + fw, fy + fh, pad);

  if (o.frameStyle === 'solid-box') {
    out.push(`<rect x="${n(fx)}" y="${n(fy)}" width="${n(fw)}" height="${n(fh)}" ${stroke}/>`);
  } else if (o.frameStyle === 'bracket') {
    const tick = Math.max(14, Math.min(fw * 0.16, fh * 0.25, 42));
    const d =
      `M${n(fx + tick)} ${n(fy)}L${n(fx)} ${n(fy)}L${n(fx)} ${n(fy + fh)}L${n(fx + tick)} ${n(fy + fh)}` +
      `M${n(fx + fw - tick)} ${n(fy)}L${n(fx + fw)} ${n(fy)}L${n(fx + fw)} ${n(fy + fh)}L${n(fx + fw - tick)} ${n(fy + fh)}`;
    out.push(`<path d="${d}" ${stroke} stroke-linecap="square"/>`);
  } else if (o.frameStyle === 'crosshairs') {
    const arm = Math.max(12, Math.min(28, Math.min(fw, fh) * 0.14));
    const cross = Math.max(7, arm * 0.45);
    let d = '';
    for (const c of [
      { cx: fx, cy: fy, dx: 1, dy: 1 },
      { cx: fx + fw, cy: fy, dx: -1, dy: 1 },
      { cx: fx, cy: fy + fh, dx: 1, dy: -1 },
      { cx: fx + fw, cy: fy + fh, dx: -1, dy: -1 },
    ]) {
      d += `M${n(c.cx - cross)} ${n(c.cy)}L${n(c.cx + cross)} ${n(c.cy)}`;
      d += `M${n(c.cx)} ${n(c.cy - cross)}L${n(c.cx)} ${n(c.cy + cross)}`;
      d += `M${n(c.cx + c.dx * cross * 0.6)} ${n(c.cy)}L${n(c.cx + c.dx * (cross + arm))} ${n(c.cy)}`;
      d += `M${n(c.cx)} ${n(c.cy + c.dy * cross * 0.6)}L${n(c.cx)} ${n(c.cy + c.dy * (cross + arm))}`;
      b.add(c.cx, c.cy, cross + pad);
    }
    const mid = Math.max(6, cross * 0.6);
    d += `M${n(fx + fw / 2)} ${n(fy - mid)}L${n(fx + fw / 2)} ${n(fy + mid)}`;
    d += `M${n(fx + fw / 2)} ${n(fy + fh - mid)}L${n(fx + fw / 2)} ${n(fy + fh + mid)}`;
    out.push(`<path d="${d}" ${stroke} stroke-linecap="square"/>`);
  } else if (o.frameStyle === 'spec-stamp') {
    const { specFontSize: fs, specHeaderBand: hb, specFooterBand: fb } = layout;
    const headY = fy + hb;
    const footY = fy + fh - fb;
    const inset = Math.max(10, fs * 0.85);
    const sq = Math.max(6, fs * 0.55);
    out.push(`<rect x="${n(fx)}" y="${n(fy)}" width="${n(fw)}" height="${n(fh)}" ${stroke}/>`);
    out.push(`<path d="M${n(fx)} ${n(headY)}L${n(fx + fw)} ${n(headY)}M${n(fx)} ${n(footY)}L${n(fx + fw)} ${n(footY)}" ${stroke}/>`);
    out.push(`<rect x="${n(fx + fw - inset - sq)}" y="${n(footY + (fb - sq) / 2)}" width="${n(sq)}" height="${n(sq)}" fill="${color}"/>`);
    if (mono) {
      const label = (t: string, x: number, midY: number, anchor: 'start' | 'end') => {
        const base = midY + ((mono.ascender + mono.descender) / 2 / mono.unitsPerEm) * fs * 0.85;
        const w = mono.getAdvanceWidth(t, fs);
        const p = mono.getPath(t, anchor === 'end' ? x - w : x, base, fs);
        out.push(`<path d="${cmdsToD(p.commands)}" fill="${color}"/>`);
      };
      label((o.specHeaderText || 'ARCHIVE // SPEC 01').toUpperCase(), fx + inset, fy + hb / 2, 'start');
      label(o.orientation === 'vertical-spine' ? 'SPINE-V' : 'STD-H', fx + fw - inset, fy + hb / 2, 'end');
      label((o.specFooterText || 'HEAVYWEIGHT 400GSM').toUpperCase(), fx + inset, footY + fb / 2, 'start');
    }
  }
  return out;
}

// ---------- main ----------

export interface VectorResult {
  svg: string;
  /** Effects that only exist in the PNG and were left out of the vector */
  omitted: string[];
}

/**
 * Build an outlined SVG. `widthIn` sets the document's physical width so it
 * opens at print size (artwork edge to edge, no margin).
 */
export async function exportVectorSVG(o: TextOptions, widthIn?: number): Promise<VectorResult> {
  const omitted: string[] = [];
  if (o.puffPrint) omitted.push('puff shading');
  if (o.siliconeEmboss) omitted.push('silicone bevel');
  if (o.distressAmount > 0) omitted.push('distress texture');
  if (o.hasShadow && o.shadowBlur > 0) omitted.push('soft shadow / glow');
  if (o.has3D && (o.style3D === 'long' || o.style3D === 'outline-echo'))
    omitted.push(o.style3D === 'long' ? 'long shadow' : 'echo lines');

  const [{ font, fakeItalic }, mono] = await Promise.all([
    loadFont(o.fontFamily, o.fontWeight, o.fontStyle === 'italic'),
    o.frameStyle === 'spec-stamp' && !o.curved ? fetchFont('JetBrains Mono', 700, 'normal').catch(() => null) : Promise.resolve(null),
  ]);

  const opts = { ...o, scale: 1 };
  let layout: LayoutBox | null = null;
  let runs: GlyphRun[];
  if (o.curved && o.orientation !== 'vertical-spine') {
    runs = buildArcRuns(font, opts, fakeItalic);
  } else {
    const ctx = document.createElement('canvas').getContext('2d')!;
    layout = computeLayout(ctx, opts, 1);
    runs = buildFlatRuns(font, layout, opts, fakeItalic);
  }

  const glyphD = runs.map((r) => cmdsToD(r.cmds, r.xf)).join('');
  const glyphBox = new Bounds();
  runs.forEach((r) => addCmdBounds(glyphBox, r.cmds, r.xf, 0));
  if (!glyphBox.ok) glyphBox.add(0, 0, 1);

  const strokeW = o.hasStroke ? o.strokeWidth : 0;
  const outerW = o.hasOuterStroke ? o.outerStrokeWidth * 2 : 0;
  const outline = strokeW + outerW;
  const total = new Bounds();
  const addBox = (dx: number, dy: number, pad: number) => {
    total.add(glyphBox.minX + dx, glyphBox.minY + dy, pad);
    total.add(glyphBox.maxX + dx, glyphBox.maxY + dy, pad);
  };
  addBox(0, 0, outline / 2);

  const defs: string[] = [];
  const body: string[] = [];
  const pathEl = (fill: string, dx = 0, dy = 0, stroke?: { w: number; c: string }) => {
    const t = dx || dy ? ` transform="translate(${n(dx)} ${n(dy)})"` : '';
    const s = stroke && stroke.w > 0 ? ` stroke="${stroke.c}" stroke-width="${n(stroke.w)}" stroke-linejoin="round" stroke-linecap="round"` : '';
    return `<path d="${glyphD}" fill="${fill}"${s}${t}/>`;
  };

  // Fill
  let fill = esc(o.fillColor);
  const cx = layout ? layout.contentX : glyphBox.minX;
  const cy = layout ? layout.contentY : glyphBox.minY;
  const cw = layout ? layout.contentW : glyphBox.maxX - glyphBox.minX;
  const ch = layout ? layout.contentH : glyphBox.maxY - glyphBox.minY;
  if (o.fillType === 'outline-only') {
    fill = 'none';
  } else if (o.fillType === 'gradient-linear' || o.fillType === 'gradient-radial') {
    const a = (o.gradientAngle * Math.PI) / 180;
    const W = layout ? layout.width : cw;
    const H = layout ? layout.height : ch;
    const ox = layout ? 0 : glyphBox.minX;
    const oy = layout ? 0 : glyphBox.minY;
    const diag = Math.hypot(W, H) / 2;
    const mx = ox + W / 2;
    const my = oy + H / 2;
    defs.push(
      `<linearGradient id="fill" gradientUnits="userSpaceOnUse" x1="${n(mx - Math.cos(a) * diag)}" y1="${n(my - Math.sin(a) * diag)}" x2="${n(mx + Math.cos(a) * diag)}" y2="${n(my + Math.sin(a) * diag)}"><stop offset="0" stop-color="${esc(o.gradientStart)}"/><stop offset="1" stop-color="${esc(o.gradientEnd)}"/></linearGradient>`
    );
    fill = 'url(#fill)';
  } else if (o.fillType === 'chrome' || o.fillType === 'gold') {
    const stops =
      o.fillType === 'chrome'
        ? [[0, '#FFFFFF'], [0.38, '#C9CDD2'], [0.5, '#4B5058'], [0.53, '#2A2D33'], [0.62, '#AEB3BA'], [0.85, '#F4F5F7'], [1, '#8C9198']]
        : [[0, '#FFF6C9'], [0.38, '#E8B84A'], [0.5, '#7A5200'], [0.53, '#5C3D00'], [0.62, '#D9A93A'], [0.85, '#FFE9A3'], [1, '#A67C00']];
    defs.push(
      `<linearGradient id="fill" gradientUnits="userSpaceOnUse" x1="0" y1="${n(cy)}" x2="0" y2="${n(cy + ch)}">${stops
        .map(([off, c]) => `<stop offset="${off}" stop-color="${c}"/>`)
        .join('')}</linearGradient>`
    );
    fill = 'url(#fill)';
  }
  void cx;
  void cw;

  // 3D behind everything
  if (o.has3D && o.style3D !== 'long' && o.style3D !== 'outline-echo') {
    const a = (o.angle3D * Math.PI) / 180;
    const ux = Math.cos(a);
    const uy = Math.sin(a);
    const group: string[] = [];
    if (o.style3D === 'echo') {
      for (let k = o.layers3D; k >= 1; k--) {
        const col = esc(k % 2 === 1 ? o.color3D : o.color3DEnd);
        const dx = ux * o.depth3D * k;
        const dy = uy * o.depth3D * k;
        group.push(pathEl(col, dx, dy, { w: outline, c: col }));
        addBox(dx, dy, outline / 2);
      }
    } else {
      const steps = Math.max(1, Math.round(reach3D(o)));
      for (let d = steps; d >= 1; d--) {
        const col = o.style3D === 'shaded' ? mixColor(o.color3D, o.color3DEnd, d / steps) : esc(o.color3D);
        group.push(pathEl(col, ux * d, uy * d, { w: outline, c: col }));
      }
      addBox(ux * steps, uy * steps, outline / 2);
    }
    body.push(`<g id="3d">${group.join('')}</g>`);
  }

  // Hard drop shadow (blurred ones can't be vector)
  if (o.hasShadow && o.shadowBlur === 0) {
    const col = esc(o.shadowColor);
    body.push(`<g id="shadow">${pathEl(col, o.shadowOffsetX, o.shadowOffsetY, { w: outline, c: col })}</g>`);
    addBox(o.shadowOffsetX, o.shadowOffsetY, outline / 2);
  }

  // Frame
  const frameColor = o.fillType === 'outline-only' ? esc(o.strokeColor) : o.fillType === 'solid' ? fill : esc(o.fillColor);
  if (layout && o.frameStyle !== 'none') {
    const fp = framePaths(layout, o, frameColor, mono, total);
    if (fp.length) body.push(`<g id="frame">${fp.join('')}</g>`);
  }

  // Second outline, main outline, fill
  if (outerW > 0) body.push(`<g id="outer-outline">${pathEl('none', 0, 0, { w: strokeW + outerW, c: esc(o.outerStrokeColor) })}</g>`);
  if (strokeW > 0) body.push(`<g id="outline">${pathEl('none', 0, 0, { w: strokeW, c: esc(o.strokeColor) })}</g>`);
  if (fill !== 'none') body.push(`<g id="lettering">${pathEl(fill)}</g>`);

  const minX = total.minX;
  const minY = total.minY;
  const w = Math.max(1, total.maxX - total.minX);
  const h = Math.max(1, total.maxY - total.minY);
  const size = widthIn
    ? `width="${widthIn}in" height="${n((h / w) * widthIn)}in"`
    : `width="${Math.ceil(w)}" height="${Math.ceil(h)}"`;

  const svg = [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<!-- AlphaStudio vector export: text converted to outlines, transparent background -->`,
    `<svg xmlns="http://www.w3.org/2000/svg" ${size} viewBox="${n(minX)} ${n(minY)} ${n(w)} ${n(h)}">`,
    defs.length ? `<defs>${defs.join('')}</defs>` : '',
    ...body,
    `</svg>`,
  ]
    .filter(Boolean)
    .join('\n');

  return { svg, omitted };
}
