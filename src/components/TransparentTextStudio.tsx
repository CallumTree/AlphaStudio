import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { Download, Copy, Check, RotateCcw, FileCode2, Share2, Plus, X, AlertCircle } from 'lucide-react';
import {
  TextOptions,
  DEFAULT_TEXT_OPTIONS,
  TechnicalFrameStyle,
  Style3D,
  renderTextToCanvas,
  exportTextToSVG,
} from '../utils/textCanvas';
import { PRESETS, PRESET_CATEGORIES, Preset, PresetCategory, PreviewBackdrop, loadMyStyles, saveMyStyles } from '../utils/presets';
import { WEIGHT_LABELS, weightsFor, nearestWeight, ensureFont } from '../utils/fonts';
import { FontPicker } from './FontPicker';
import { canvasToBlob, saveImage, copyImage, canCopyImages, canShareFiles, downloadBlob, slugify } from '../utils/exportImage';
import { Slider, Toggle, Segmented, Panel, Button, Swatches, isTouchDevice } from './ui';

const BACKDROPS: { id: PreviewBackdrop; label: string; className: string }[] = [
  { id: 'check-dark', label: 'Transparent (dark)', className: 'checkerboard-dark' },
  { id: 'check-light', label: 'Transparent (light)', className: 'checkerboard-light' },
  { id: 'jet-black', label: 'Black garment', className: 'swatch-jet-black' },
  { id: 'washed-charcoal', label: 'Charcoal garment', className: 'swatch-washed-charcoal' },
  { id: 'concrete-grey', label: 'Grey garment', className: 'swatch-concrete-grey' },
  { id: 'blush', label: 'Blush garment', className: 'swatch-blush' },
  { id: 'sage', label: 'Sage garment', className: 'swatch-sage' },
  { id: 'cream', label: 'Cream garment', className: 'swatch-cream' },
  { id: 'baby-blue', label: 'Baby blue garment', className: 'swatch-baby-blue' },
];

const INK_COLOURS = ['#F2F2F7', '#0A0A0A', '#8E8E93', '#F3E9D2', '#F6D9DE', '#B9C4AA', '#BCD1E3', '#D4AF37', '#B91C1C', '#1D4ED8', '#F4A63A'];

const FRAMES: { id: TechnicalFrameStyle; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'solid-box', label: 'Box' },
  { id: 'bracket', label: '[ Bracket ]' },
  { id: 'crosshairs', label: 'Crosshairs' },
  { id: 'spec-stamp', label: 'Spec stamp' },
];

const STYLES_3D: { id: Style3D; label: string }[] = [
  { id: 'block', label: 'Block' },
  { id: 'shaded', label: 'Shaded' },
  { id: 'long', label: 'Long shadow' },
  { id: 'echo', label: 'Stacked' },
  { id: 'outline-echo', label: 'Echo lines' },
];

const DIRECTIONS = [
  { angle: 0, arrow: '→', label: 'Right' },
  { angle: 45, arrow: '↘', label: 'Down right' },
  { angle: 90, arrow: '↓', label: 'Down' },
  { angle: 135, arrow: '↙', label: 'Down left' },
  { angle: 180, arrow: '←', label: 'Left' },
  { angle: 225, arrow: '↖', label: 'Up left' },
  { angle: 270, arrow: '↑', label: 'Up' },
  { angle: 315, arrow: '↗', label: 'Up right' },
];

const COLOURS_3D = ['#0A0A0A', '#1C1C1E', '#6B7280', '#F2F2F7', '#B91C1C', '#F97316', '#DB2777', '#1D4ED8', '#7A5200', '#16A34A'];

type ExportSize = '1' | '2' | '4' | '10in' | '12in';
const EXPORT_SIZES: { value: ExportSize; label: string }[] = [
  { value: '1', label: '1×' },
  { value: '2', label: '2×' },
  { value: '4', label: '4×' },
  { value: '10in', label: '10″' },
  { value: '12in', label: '12″' },
];
/** Biggest export side. Above this phones (Safari especially) fail to make the image. */
const MAX_EXPORT_PX = 8192;
const MAX_TEXT = 200;

const isDark = (hex: string) => {
  const h = hex.replace('#', '');
  if (h.length !== 6) return false;
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b < 60;
};

type Tab = 'text' | 'colour' | 'effects';

export function TransparentTextStudio() {
  const [options, setOptions] = useState<TextOptions>(DEFAULT_TEXT_OPTIONS);
  const [backdrop, setBackdrop] = useState<PreviewBackdrop>('check-dark');
  const [tab, setTab] = useState<Tab>('text');
  const [category, setCategory] = useState<PresetCategory>('puff');
  const [activePreset, setActivePreset] = useState<string | null>(null);
  const [myStyles, setMyStyles] = useState<Preset[]>(() => loadMyStyles());
  const [exportSize, setExportSize] = useState<ExportSize>('4');
  const [previewDims, setPreviewDims] = useState({ width: 0, height: 0 });
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const previewRef = useRef<HTMLCanvasElement | null>(null);
  const touch = isTouchDevice();

  // Preview is drawn at screen resolution only; full size is made on export.
  const previewScale = typeof window !== 'undefined' ? Math.min(2, Math.max(1, Math.round(window.devicePixelRatio || 1))) : 1;

  const set = useCallback(<K extends keyof TextOptions>(key: K, value: TextOptions[K]) => {
    setOptions((prev) => ({ ...prev, [key]: value }));
  }, []);

  const draw = useCallback(() => {
    const rendered = renderTextToCanvas({ ...options, scale: previewScale });
    const target = previewRef.current;
    setPreviewDims({ width: rendered.width, height: rendered.height });
    if (!target) return;
    target.width = rendered.width;
    target.height = rendered.height;
    const ctx = target.getContext('2d');
    ctx?.clearRect(0, 0, target.width, target.height);
    ctx?.drawImage(rendered, 0, 0);
  }, [options, previewScale]);

  // Make sure the chosen font is loaded before drawing (otherwise a fallback font shows)
  useEffect(() => {
    let alive = true;
    draw();
    Promise.all([
      ensureFont(options.fontFamily, options.fontWeight, options.fontStyle),
      options.frameStyle === 'spec-stamp' ? ensureFont('JetBrains Mono', 600) : null,
    ]).then(() => alive && draw());
    return () => {
      alive = false;
    };
  }, [draw, options.fontFamily, options.fontWeight, options.fontStyle, options.frameStyle]);

  // ---------- Export size ----------
  const baseW = previewDims.width / previewScale;
  const baseH = previewDims.height / previewScale;
  const { exportScale, capped } = useMemo(() => {
    if (!baseW || !baseH) return { exportScale: 1, capped: false };
    const wanted = exportSize.endsWith('in') ? (parseInt(exportSize, 10) * 300) / baseW : Number(exportSize);
    const maxScale = MAX_EXPORT_PX / Math.max(baseW, baseH);
    return { exportScale: Math.min(wanted, maxScale), capped: wanted > maxScale };
  }, [exportSize, baseW, baseH]);
  const exportW = Math.round(baseW * exportScale);
  const exportH = Math.round(baseH * exportScale);

  const fileBase = slugify(options.text, 'alphastudio');

  const makeBlob = () => canvasToBlob(renderTextToCanvas({ ...options, scale: exportScale }));

  const handleSave = async () => {
    setBusy(true);
    setError(null);
    try {
      // let the "Saving…" state paint before the heavy render
      await new Promise((r) => setTimeout(r, 30));
      const canvas = renderTextToCanvas({ ...options, scale: exportScale });
      const blob = await canvasToBlob(canvas);
      await saveImage(blob, `${fileBase}-${canvas.width}px.png`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setBusy(false);
    }
  };

  const handleCopy = async () => {
    const ok = await copyImage(makeBlob);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else setError("Copy isn't supported in this browser — use Save instead.");
  };

  // SVG only matches the PNG for plain styles
  const svgSupported =
    options.fillType !== 'chrome' &&
    options.fillType !== 'gold' &&
    !options.curved &&
    !options.siliconeEmboss &&
    !options.puffPrint &&
    !options.has3D &&
    !options.hasOuterStroke &&
    options.distressAmount === 0;

  const handleSvg = () => {
    const svg = exportTextToSVG(options);
    if (svg) downloadBlob(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }), `${fileBase}.svg`);
  };

  // ---------- Presets ----------
  const applyPreset = (p: Preset) => {
    setOptions((prev) => ({
      ...DEFAULT_TEXT_OPTIONS,
      ...p.options,
      text: prev.text,
      scale: prev.scale,
    }));
    if (p.backdrop) setBackdrop(p.backdrop);
    setActivePreset(p.id);
  };

  const saveCurrentStyle = () => {
    const name = window.prompt('Name this style', `My style ${myStyles.length + 1}`);
    if (!name) return;
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { text, scale, ...look } = options;
    const next = [
      ...myStyles,
      { id: `mine-${Date.now()}`, name: name.slice(0, 30), category: 'mine' as const, backdrop, options: look },
    ];
    setMyStyles(next);
    saveMyStyles(next);
    setCategory('mine');
  };

  const deleteStyle = (id: string) => {
    const next = myStyles.filter((s) => s.id !== id);
    setMyStyles(next);
    saveMyStyles(next);
  };

  const shownPresets = category === 'mine' ? myStyles : PRESETS.filter((p) => p.category === category);
  useEffect(() => {
    shownPresets.forEach((p) => p.options.fontFamily && ensureFont(p.options.fontFamily, p.options.fontWeight ?? 400));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [category, myStyles]);
  const backdropClass = BACKDROPS.find((b) => b.id === backdrop)?.className ?? 'checkerboard-dark';
  const isGarment = !backdrop.startsWith('check');
  const isVertical = options.orientation === 'vertical-spine';

  const exportBar = (
    <div className="p-3 border-t border-neutral-800 space-y-2">
      <div className="flex items-center gap-2">
        <div className="flex-1">
          <Segmented<ExportSize> ariaLabel="Export size" value={exportSize} onChange={setExportSize} options={EXPORT_SIZES} />
        </div>
        <Button
          variant="ghost"
          className="px-3 shrink-0"
          aria-label="Reset design"
          title="Reset"
          onClick={() => {
            setOptions(DEFAULT_TEXT_OPTIONS);
            setBackdrop('check-dark');
            setActivePreset(null);
          }}
        >
          <RotateCcw className="w-4 h-4" />
        </Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs text-neutral-400 font-mono tabular-nums">
          {exportW}×{exportH}px
          {exportSize.endsWith('in') && ` · ${parseInt(exportSize, 10)}in wide @300dpi`}
          {capped && <span className="text-amber-400"> · capped for device</span>}
        </span>
        <div className="flex-1" />
        {svgSupported && (
          <Button variant="ghost" className="px-3" onClick={handleSvg} title="Editable SVG — needs the fonts installed to open correctly">
            <FileCode2 className="w-4 h-4" />
            SVG
          </Button>
        )}
        {canCopyImages() && (
          <Button variant="secondary" onClick={handleCopy}>
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            {copied ? 'Copied' : 'Copy'}
          </Button>
        )}
        <Button variant="primary" onClick={handleSave} disabled={busy || !options.text.trim()}>
          {touch && canShareFiles() ? <Share2 className="w-4 h-4" /> : <Download className="w-4 h-4" />}
          {busy ? 'Saving…' : touch && canShareFiles() ? 'Save / Share' : 'Download PNG'}
        </Button>
      </div>
      {error && (
        <p className="text-sm text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </p>
      )}
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
      {/* ---------- Preview (top on mobile, sticky right column on desktop) ---------- */}
      <div className="lg:col-span-7 lg:order-2 sticky top-14 lg:top-20 z-20">
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl shadow-black/40">
          <div
            className={`relative flex items-center justify-center p-4 sm:p-8 h-[32vh] min-h-[180px] lg:h-auto lg:min-h-[420px] ${backdropClass}`}
          >
            <canvas
              ref={previewRef}
              aria-label="Preview of your design"
              className="block max-w-full max-h-full lg:max-h-[520px] w-auto h-auto select-none"
            />
            {isGarment && (
              <span className="absolute bottom-2 right-2 text-[11px] text-neutral-300 bg-neutral-950/75 px-2 py-0.5 rounded pointer-events-none">
                Preview only · export is transparent
              </span>
            )}
            <div className="absolute top-2 right-2 left-2 flex justify-end gap-1.5 overflow-x-auto no-scrollbar" role="group" aria-label="Preview background">
              {BACKDROPS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  aria-label={b.label}
                  title={b.label}
                  aria-pressed={backdrop === b.id}
                  onClick={() => setBackdrop(b.id)}
                  className={`shrink-0 w-7 h-7 rounded-full border cursor-pointer ${b.className} ${
                    backdrop === b.id ? 'ring-2 ring-indigo-400 border-white' : 'border-neutral-600'
                  }`}
                />
              ))}
            </div>
          </div>

          <div className="hidden lg:block">{exportBar}</div>
        </div>
      </div>

      {/* Export bar sits under the sticky preview on phones */}
      <div className="lg:hidden bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden">{exportBar}</div>

      {/* ---------- Controls ---------- */}
      <div className="lg:col-span-5 lg:order-1 space-y-4">
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
          <label htmlFor="text-input" className="text-xs font-bold uppercase tracking-wider text-neutral-400">
            Your text
          </label>
          <textarea
            id="text-input"
            rows={2}
            maxLength={MAX_TEXT}
            value={options.text}
            onChange={(e) => set('text', e.target.value)}
            placeholder="Type your text…"
            className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-3 text-base text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-indigo-500 resize-y"
          />
        </div>

        {/* Presets */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">Styles</h3>
          <div className="flex gap-2 overflow-x-auto -mx-4 px-4 pb-1 no-scrollbar" role="tablist" aria-label="Style categories">
            {PRESET_CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                role="tab"
                aria-selected={category === c.id}
                onClick={() => setCategory(c.id)}
                className={`shrink-0 min-h-10 px-4 rounded-full text-sm font-semibold border cursor-pointer transition-colors ${
                  category === c.id
                    ? 'bg-white text-neutral-950 border-white'
                    : 'bg-neutral-950 text-neutral-300 border-neutral-800 hover:border-neutral-600'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-2">
            {shownPresets.map((p) => {
              const bd = BACKDROPS.find((b) => b.id === p.backdrop)?.className ?? 'checkerboard-dark';
              const o = { ...DEFAULT_TEXT_OPTIONS, ...p.options };
              return (
                <div key={p.id} className="relative">
                  <button
                    type="button"
                    onClick={() => applyPreset(p)}
                    aria-pressed={activePreset === p.id}
                    className={`w-full h-20 rounded-xl border overflow-hidden flex items-center justify-center px-2 cursor-pointer ${bd} ${
                      activePreset === p.id ? 'ring-2 ring-indigo-400 border-transparent' : 'border-neutral-800 hover:border-neutral-500'
                    }`}
                  >
                    <span
                      className="truncate text-xl leading-tight"
                      style={{
                        fontFamily: `"${o.fontFamily}"`,
                        fontWeight: Number(o.fontWeight),
                        fontStyle: o.fontStyle,
                        letterSpacing: `${Math.min(o.letterSpacing, 12) / 6}px`,
                        textTransform: o.textTransform === 'none' ? 'none' : o.textTransform,
                        color:
                          o.fillType === 'outline-only'
                            ? 'transparent'
                            : o.fillType === 'gradient-linear'
                            ? o.gradientStart
                            : o.fillType === 'chrome'
                            ? '#D4D7DC'
                            : o.fillType === 'gold'
                            ? '#E8B84A'
                            : o.fillColor,
                        WebkitTextStroke:
                          o.fillType === 'outline-only' || o.hasStroke
                            ? `1px ${o.strokeColor}`
                            : o.fillType === 'solid' && isDark(o.fillColor) && !(p.backdrop ?? '').includes('grey')
                            ? '1px #6b6b70'
                            : undefined,
                        textShadow: o.puffPrint
                          ? '0 -1px 0 rgba(255,255,255,0.45), 0 2px 3px rgba(0,0,0,0.35)'
                          : o.hasShadow
                          ? `2px 2px 0 ${o.shadowColor}`
                          : undefined,
                      }}
                    >
                      {p.name}
                    </span>
                  </button>
                  {category === 'mine' && (
                    <button
                      type="button"
                      aria-label={`Delete ${p.name}`}
                      onClick={() => deleteStyle(p.id)}
                      className="absolute -top-2 -right-2 w-7 h-7 rounded-full bg-neutral-800 border border-neutral-600 flex items-center justify-center cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
            {category === 'mine' && (
              <button
                type="button"
                onClick={saveCurrentStyle}
                className="h-20 rounded-xl border border-dashed border-neutral-700 hover:border-neutral-500 text-sm text-neutral-300 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Save current
              </button>
            )}
          </div>
          {category === 'mine' && myStyles.length === 0 && (
            <p className="text-xs text-neutral-500">Save the look you've built to reuse it. Styles are kept on this device.</p>
          )}
        </div>

        {/* Fine-tune */}
        <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-4 space-y-5">
          <Segmented<Tab>
            ariaLabel="Settings"
            value={tab}
            onChange={setTab}
            size="lg"
            options={[
              { value: 'text', label: 'Text' },
              { value: 'colour', label: 'Colour' },
              { value: 'effects', label: 'Effects' },
            ]}
          />

          {tab === 'text' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2">
                <div className="col-span-2">
                  <span className="block text-[13px] text-neutral-300 mb-1">Font</span>
                  <FontPicker
                    value={options.fontFamily}
                    sampleText={options.text}
                    onChange={(f) => setOptions((prev) => ({ ...prev, fontFamily: f, fontWeight: nearestWeight(f, prev.fontWeight) }))}
                  />
                </div>
                <div>
                  <label htmlFor="weight-select" className="block text-[13px] text-neutral-300 mb-1">
                    Weight
                  </label>
                  <select
                    id="weight-select"
                    value={String(options.fontWeight)}
                    disabled={weightsFor(options.fontFamily).length < 2}
                    onChange={(e) => set('fontWeight', e.target.value)}
                    className="w-full min-h-11 bg-neutral-950 border border-neutral-800 rounded-xl px-2 text-sm text-neutral-100 disabled:opacity-50"
                  >
                    {weightsFor(options.fontFamily).map((w) => (
                      <option key={w} value={w}>
                        {WEIGHT_LABELS[w] ?? w}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <Slider label="Size" value={options.fontSize} min={18} max={180} unit="px" onChange={(v) => set('fontSize', v)} />
              <Slider
                label={isVertical ? 'Stack spacing' : 'Letter spacing'}
                value={options.letterSpacing}
                min={-4}
                max={40}
                unit="px"
                onChange={(v) => set('letterSpacing', v)}
                hint={options.letterSpacing === 0 ? undefined : 'Set to 0 for joined-up script fonts'}
              />
              <Slider label="Line spacing" value={options.lineHeight} min={0.8} max={2} step={0.05} onChange={(v) => set('lineHeight', v)} />

              <Segmented
                ariaLabel="Letter case"
                value={options.textTransform}
                onChange={(v) => set('textTransform', v)}
                options={[
                  { value: 'uppercase', label: 'ABC' },
                  { value: 'lowercase', label: 'abc' },
                  { value: 'none', label: 'As typed' },
                ]}
              />
              <Segmented
                ariaLabel="Layout"
                value={options.orientation}
                onChange={(v) => setOptions((p) => ({ ...p, orientation: v, curved: v === 'vertical-spine' ? false : p.curved }))}
                options={[
                  { value: 'horizontal', label: 'Horizontal' },
                  { value: 'vertical-spine', label: 'Vertical stack' },
                ]}
              />
              {!isVertical && (
                <Segmented
                  ariaLabel="Alignment"
                  value={options.textAlign}
                  onChange={(v) => set('textAlign', v)}
                  options={[
                    { value: 'left', label: 'Left' },
                    { value: 'center', label: 'Centre' },
                    { value: 'right', label: 'Right' },
                  ]}
                />
              )}
              <Toggle label="Italic" checked={options.fontStyle === 'italic'} onChange={(v) => set('fontStyle', v ? 'italic' : 'normal')} />
              <Slider label="Margin" value={options.padding} min={20} max={120} unit="px" onChange={(v) => set('padding', v)} hint="Transparent space around the design" />
            </div>
          )}

          {tab === 'colour' && (
            <div className="space-y-5">
              <Segmented
                ariaLabel="Fill"
                value={options.fillType === 'gradient-radial' ? 'gradient-linear' : options.fillType}
                onChange={(v) => setOptions((p) => ({ ...p, fillType: v, hasStroke: v === 'outline-only' ? true : p.hasStroke }))}
                options={[
                  { value: 'solid', label: 'Solid' },
                  { value: 'gradient-linear', label: 'Fade' },
                  { value: 'chrome', label: 'Chrome' },
                  { value: 'gold', label: 'Gold' },
                  { value: 'outline-only', label: 'Outline' },
                ]}
              />
              {options.fillType === 'solid' && (
                <Panel title="Colour">
                  <Swatches label="Text colour" value={options.fillColor} colors={INK_COLOURS} onChange={(c) => set('fillColor', c)} />
                </Panel>
              )}
              {options.fillType.startsWith('gradient') && (
                <>
                  <Panel title="From">
                    <Swatches label="Gradient start" value={options.gradientStart} colors={INK_COLOURS} onChange={(c) => set('gradientStart', c)} />
                  </Panel>
                  <Panel title="To">
                    <Swatches label="Gradient end" value={options.gradientEnd} colors={INK_COLOURS} onChange={(c) => set('gradientEnd', c)} />
                  </Panel>
                  <Slider label="Angle" value={options.gradientAngle} min={0} max={360} unit="°" onChange={(v) => set('gradientAngle', v)} />
                </>
              )}

              <div className="border-t border-neutral-800 pt-4 space-y-3">
                <Toggle
                  label="Outline"
                  checked={options.hasStroke}
                  onChange={(v) => set('hasStroke', v || options.fillType === 'outline-only')}
                />
                {options.hasStroke && (
                  <>
                    <Swatches label="Outline colour" value={options.strokeColor} colors={INK_COLOURS} onChange={(c) => set('strokeColor', c)} />
                    <Slider label="Outline width" value={options.strokeWidth} min={1} max={20} unit="px" onChange={(v) => set('strokeWidth', v)} />
                  </>
                )}
              </div>
              <div className="border-t border-neutral-800 pt-4 space-y-3">
                <Toggle label="Second outline" hint="Varsity / sticker look" checked={options.hasOuterStroke} onChange={(v) => set('hasOuterStroke', v)} />
                {options.hasOuterStroke && (
                  <>
                    <Swatches label="Second outline colour" value={options.outerStrokeColor} colors={INK_COLOURS} onChange={(c) => set('outerStrokeColor', c)} />
                    <Slider label="Second outline width" value={options.outerStrokeWidth} min={1} max={16} unit="px" onChange={(v) => set('outerStrokeWidth', v)} />
                  </>
                )}
              </div>
            </div>
          )}

          {tab === 'effects' && (
            <div className="space-y-5">
              <Panel title="Frame">
                <div className="grid grid-cols-3 gap-2">
                  {FRAMES.map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      aria-pressed={options.frameStyle === f.id}
                      onClick={() => setOptions((p) => ({ ...p, frameStyle: f.id, curved: f.id !== 'none' ? false : p.curved }))}
                      className={`min-h-11 rounded-xl text-[13px] font-semibold border cursor-pointer ${
                        options.frameStyle === f.id
                          ? 'bg-neutral-800 border-indigo-400 text-white'
                          : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
                {options.frameStyle !== 'none' && (
                  <div className="space-y-3">
                    <Slider label="Frame line" value={options.frameStrokeWidth} min={1} max={10} unit="px" onChange={(v) => set('frameStrokeWidth', v)} />
                    <Slider label="Frame spacing" value={options.framePadding} min={8} max={80} unit="px" onChange={(v) => set('framePadding', v)} />
                    {options.frameStyle === 'spec-stamp' && (
                      <>
                        <input
                          aria-label="Stamp top line"
                          value={options.specHeaderText}
                          onChange={(e) => set('specHeaderText', e.target.value)}
                          className="w-full min-h-11 bg-neutral-950 border border-neutral-800 rounded-xl px-3 text-sm font-mono text-neutral-200"
                        />
                        <input
                          aria-label="Stamp bottom line"
                          value={options.specFooterText}
                          onChange={(e) => set('specFooterText', e.target.value)}
                          className="w-full min-h-11 bg-neutral-950 border border-neutral-800 rounded-xl px-3 text-sm font-mono text-neutral-200"
                        />
                      </>
                    )}
                  </div>
                )}
              </Panel>

              <div className="border-t border-neutral-800 pt-4 space-y-3">
                <Toggle
                  label="Puff print"
                  hint="Soft raised bubble look — works best on its own, without 3D"
                  checked={options.puffPrint}
                  onChange={(v) => setOptions((p) => ({ ...p, puffPrint: v, siliconeEmboss: v ? false : p.siliconeEmboss }))}
                />
                {options.puffPrint && (
                  <>
                    <Slider label="Puffiness" value={options.puffSize} min={10} max={100} unit="%" onChange={(v) => set('puffSize', v)} />
                    <Slider label="Shine" value={options.puffShine} min={0} max={100} unit="%" onChange={(v) => set('puffShine', v)} />
                    <Toggle label="Soft shadow underneath" hint="Turn off for the print file" checked={options.puffShadow} onChange={(v) => set('puffShadow', v)} />
                  </>
                )}
              </div>

              <div className="border-t border-neutral-800 pt-4 space-y-3">
                <Slider label="Distressed / worn" value={options.distressAmount} min={0} max={100} unit="%" onChange={(v) => set('distressAmount', v)} />
                <Toggle
                  label="Raised silicone look"
                  hint="Hard-edged high-density print"
                  checked={options.siliconeEmboss}
                  onChange={(v) => setOptions((p) => ({ ...p, siliconeEmboss: v, puffPrint: v ? false : p.puffPrint }))}
                />
              </div>

              <div className="border-t border-neutral-800 pt-4 space-y-3">
                <Toggle label="Shadow" checked={options.hasShadow} onChange={(v) => set('hasShadow', v)} />
                {options.hasShadow && (
                  <>
                    <Swatches
                      label="Shadow colour"
                      value={options.shadowColor.startsWith('#') ? options.shadowColor : '#000000'}
                      colors={['#000000', '#C2410C', '#E11D48', '#1D4ED8']}
                      onChange={(c) => set('shadowColor', c)}
                    />
                    <Slider label="Blur" value={options.shadowBlur} min={0} max={50} unit="px" onChange={(v) => set('shadowBlur', v)} hint="0 = hard retro offset" />
                    <div className="grid grid-cols-2 gap-3">
                      <Slider label="Across" value={options.shadowOffsetX} min={-30} max={30} onChange={(v) => set('shadowOffsetX', v)} />
                      <Slider label="Down" value={options.shadowOffsetY} min={-30} max={30} onChange={(v) => set('shadowOffsetY', v)} />
                    </div>
                  </>
                )}
              </div>

              <div className="border-t border-neutral-800 pt-4 space-y-3">
                <Toggle label="3D" hint="Extrusion, long shadow and stacked styles" checked={options.has3D} onChange={(v) => set('has3D', v)} />
                {options.has3D && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-3 gap-2" role="group" aria-label="3D style">
                      {STYLES_3D.map((st) => (
                        <button
                          key={st.id}
                          type="button"
                          aria-pressed={options.style3D === st.id}
                          onClick={() => set('style3D', st.id)}
                          className={`min-h-11 rounded-xl text-[13px] font-semibold border cursor-pointer ${
                            options.style3D === st.id
                              ? 'bg-neutral-800 border-indigo-400 text-white'
                              : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                          }`}
                        >
                          {st.label}
                        </button>
                      ))}
                    </div>
                    <div>
                      <span className="block text-[13px] text-neutral-300 mb-1">Direction</span>
                      <div className="grid grid-cols-8 gap-1" role="group" aria-label="3D direction">
                        {DIRECTIONS.map((d) => (
                          <button
                            key={d.angle}
                            type="button"
                            aria-label={d.label}
                            aria-pressed={options.angle3D === d.angle}
                            onClick={() => set('angle3D', d.angle)}
                            className={`h-10 rounded-lg text-lg border cursor-pointer ${
                              options.angle3D === d.angle ? 'bg-white text-neutral-950 border-white' : 'bg-neutral-950 border-neutral-800 text-neutral-300'
                            }`}
                          >
                            {d.arrow}
                          </button>
                        ))}
                      </div>
                    </div>
                    <Slider
                      label={options.style3D === 'echo' || options.style3D === 'outline-echo' ? 'Gap' : options.style3D === 'long' ? 'Length' : 'Depth'}
                      value={options.depth3D}
                      min={1}
                      max={30}
                      unit="px"
                      onChange={(v) => set('depth3D', v)}
                    />
                    {(options.style3D === 'echo' || options.style3D === 'outline-echo') && (
                      <Slider label="Copies" value={options.layers3D} min={1} max={8} onChange={(v) => set('layers3D', v)} />
                    )}
                    <Panel title={options.style3D === 'shaded' ? 'Near colour' : options.style3D === 'echo' ? 'Colour 1' : 'Colour'}>
                      <Swatches label="3D colour" value={options.color3D} colors={COLOURS_3D} onChange={(c) => set('color3D', c)} />
                    </Panel>
                    {(options.style3D === 'shaded' || options.style3D === 'echo') && (
                      <Panel title={options.style3D === 'shaded' ? 'Far colour' : 'Colour 2'}>
                        <Swatches label="Second 3D colour" value={options.color3DEnd} colors={COLOURS_3D} onChange={(c) => set('color3DEnd', c)} />
                      </Panel>
                    )}
                  </div>
                )}
              </div>

              <div className="border-t border-neutral-800 pt-4 space-y-3">
                <Toggle
                  label="Arc"
                  hint={isVertical ? 'Switch to Horizontal to use the arc' : 'Bend text into a curve (no frame or 3D)'}
                  checked={options.curved}
                  onChange={(v) => !isVertical && setOptions((p) => ({ ...p, curved: v, frameStyle: v ? 'none' : p.frameStyle }))}
                />
                {options.curved && !isVertical && (
                  <Slider label="Curve" value={options.curveAngle} min={-160} max={160} unit="°" onChange={(v) => set('curveAngle', v)} />
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
