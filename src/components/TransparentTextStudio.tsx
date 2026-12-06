import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Download,
  Copy,
  Check,
  RotateCcw,
  Sparkles,
  Type,
  Palette,
  Layers,
  FileCode2,
  AlignHorizontalJustifyCenter,
  AlignVerticalJustifyCenter,
  Square,
  Crosshair,
  Stamp,
  Brackets,
  Ban,
} from 'lucide-react';
import {
  TextOptions,
  DEFAULT_TEXT_OPTIONS,
  TechnicalFrameStyle,
  renderTextToCanvas,
  exportTextToSVG,
} from '../utils/textCanvas';

interface Preset {
  name: string;
  backdrop?: PreviewBackdrop;
  options: Partial<TextOptions>;
}

type PreviewBackdrop =
  | 'check-dark'
  | 'check-light'
  | 'jet-black'
  | 'washed-charcoal'
  | 'concrete-grey';

const GARMENT_SWATCHES: {
  id: PreviewBackdrop;
  label: string;
  shortLabel: string;
  className: string;
}[] = [
  {
    id: 'check-dark',
    label: 'Transparent Checkerboard (Dark)',
    shortLabel: 'Checker Dark',
    className: 'checkerboard-dark',
  },
  {
    id: 'check-light',
    label: 'Transparent Checkerboard (Light)',
    shortLabel: 'Checker Light',
    className: 'checkerboard-light',
  },
  {
    id: 'jet-black',
    label: 'Jet Black Cotton',
    shortLabel: 'Jet Black',
    className: 'swatch-jet-black',
  },
  {
    id: 'washed-charcoal',
    label: 'Washed Charcoal',
    shortLabel: 'Charcoal',
    className: 'swatch-washed-charcoal',
  },
  {
    id: 'concrete-grey',
    label: 'Concrete Grey',
    shortLabel: 'Concrete',
    className: 'swatch-concrete-grey',
  },
];

const TONAL_APPAREL_SWATCHES = [
  { name: 'Pitch Black', hex: '#0A0A0A' },
  { name: 'Charcoal Ink', hex: '#1C1C1E' },
  { name: 'Industrial Slate', hex: '#3A3A3C' },
  { name: 'Raw Concrete', hex: '#8E8E93' },
  { name: 'Bone White', hex: '#F2F2F7' },
];

const FONT_CATEGORIES: {
  category: string;
  fonts: { label: string; value: string }[];
}[] = [
  {
    category: 'Industrial & Condensed Sans',
    fonts: [
      { label: 'Archivo Black', value: 'Archivo Black' },
      { label: 'Oswald', value: 'Oswald' },
      { label: 'Bebas Neue', value: 'Bebas Neue' },
      { label: 'Anton', value: 'Anton' },
      { label: 'Barlow Condensed', value: 'Barlow Condensed' },
      { label: 'Space Grotesk', value: 'Space Grotesk' },
    ],
  },
  {
    category: 'Brutalist Monospace & Technical',
    fonts: [
      { label: 'JetBrains Mono', value: 'JetBrains Mono' },
      { label: 'Space Mono', value: 'Space Mono' },
      { label: 'IBM Plex Mono', value: 'IBM Plex Mono' },
      { label: 'Share Tech Mono', value: 'Share Tech Mono' },
      { label: 'Roboto Mono', value: 'Roboto Mono' },
    ],
  },
  {
    category: 'Monumental & Carved Serif',
    fonts: [
      { label: 'Cinzel', value: 'Cinzel' },
      { label: 'Cormorant Garamond', value: 'Cormorant Garamond' },
      { label: 'Playfair Display', value: 'Playfair Display' },
      { label: 'Bodoni Moda', value: 'Bodoni Moda' },
      { label: 'Libre Baskerville', value: 'Libre Baskerville' },
    ],
  },
  {
    category: 'Studio Essentials',
    fonts: [
      { label: 'Montserrat', value: 'Montserrat' },
      { label: 'Plus Jakarta Sans', value: 'Plus Jakarta Sans' },
      { label: 'Outfit', value: 'Outfit' },
    ],
  },
];

const FRAME_OPTIONS: {
  id: TechnicalFrameStyle;
  label: string;
  shortLabel: string;
}[] = [
  { id: 'none', label: 'None', shortLabel: 'None' },
  { id: 'solid-box', label: 'Solid Box Border', shortLabel: 'Solid Box' },
  { id: 'bracket', label: 'Bracket Frame [ TEXT ]', shortLabel: '[ Bracket ]' },
  { id: 'crosshairs', label: 'Corner Crosshairs', shortLabel: 'Crosshairs' },
  { id: 'spec-stamp', label: 'Spec Stamp Header/Footer', shortLabel: 'Spec Stamp' },
];

const PRESETS: Preset[] = [
  {
    name: 'Tonal Silicone Black',
    backdrop: 'jet-black',
    options: {
      text: 'CONCRETE ARCHIVE',
      fontFamily: 'Archivo Black',
      fontWeight: '700',
      fontStyle: 'normal',
      fontSize: 64,
      orientation: 'horizontal',
      textTransform: 'uppercase',
      letterSpacing: 14,
      fillType: 'solid',
      fillColor: '#0A0A0A',
      hasStroke: false,
      hasShadow: false,
      has3D: false,
      siliconeEmboss: true,
      frameStyle: 'none',
      distressAmount: 0,
      curved: false,
    },
  },
  {
    name: 'Spine Stack',
    backdrop: 'washed-charcoal',
    options: {
      text: 'DIVISION 01',
      fontFamily: 'Oswald',
      fontWeight: '700',
      fontStyle: 'normal',
      fontSize: 48,
      orientation: 'vertical-spine',
      textTransform: 'uppercase',
      letterSpacing: 8,
      lineHeight: 1.05,
      fillType: 'solid',
      fillColor: '#F2F2F7',
      hasStroke: false,
      hasShadow: false,
      has3D: false,
      siliconeEmboss: true,
      frameStyle: 'bracket',
      frameStrokeWidth: 3,
      framePadding: 24,
      distressAmount: 18,
      curved: false,
    },
  },
  {
    name: 'Brutalist Spec Stamp',
    backdrop: 'check-dark',
    options: {
      text: '01 // CIVIL WAR',
      fontFamily: 'JetBrains Mono',
      fontWeight: '800',
      fontStyle: 'normal',
      fontSize: 58,
      orientation: 'horizontal',
      textTransform: 'uppercase',
      letterSpacing: 8,
      fillType: 'solid',
      fillColor: '#F2F2F7',
      hasStroke: false,
      hasShadow: false,
      has3D: false,
      siliconeEmboss: false,
      frameStyle: 'spec-stamp',
      frameStrokeWidth: 3,
      framePadding: 30,
      specHeaderText: 'ARCHIVE // SPEC 01',
      specFooterText: 'HEAVYWEIGHT 400GSM · 300DPI',
      distressAmount: 14,
      curved: false,
    },
  },
  {
    name: 'Raw Concrete Bracket',
    backdrop: 'concrete-grey',
    options: {
      text: 'MONOLITH',
      fontFamily: 'Bebas Neue',
      fontWeight: '400',
      fontSize: 92,
      orientation: 'horizontal',
      textTransform: 'uppercase',
      letterSpacing: 22,
      fillType: 'solid',
      fillColor: '#1C1C1E',
      hasStroke: false,
      hasShadow: false,
      has3D: false,
      siliconeEmboss: false,
      frameStyle: 'bracket',
      frameStrokeWidth: 4,
      framePadding: 28,
      distressAmount: 42,
      curved: false,
    },
  },
  {
    name: 'Monumental Carved',
    backdrop: 'jet-black',
    options: {
      text: 'ATELIER NOIR',
      fontFamily: 'Cinzel',
      fontWeight: '700',
      fontStyle: 'normal',
      fontSize: 64,
      orientation: 'horizontal',
      textTransform: 'uppercase',
      letterSpacing: 18,
      fillType: 'solid',
      fillColor: '#F2F2F7',
      hasStroke: false,
      hasShadow: false,
      has3D: false,
      siliconeEmboss: true,
      frameStyle: 'crosshairs',
      frameStrokeWidth: 2,
      framePadding: 34,
      distressAmount: 0,
      curved: false,
    },
  },
  {
    name: 'Editorial Bodoni',
    backdrop: 'washed-charcoal',
    options: {
      text: 'maison brutal',
      fontFamily: 'Bodoni Moda',
      fontWeight: '700',
      fontStyle: 'italic',
      fontSize: 74,
      orientation: 'horizontal',
      textTransform: 'lowercase',
      letterSpacing: 4,
      fillType: 'solid',
      fillColor: '#F2F2F7',
      hasStroke: false,
      hasShadow: false,
      has3D: false,
      siliconeEmboss: false,
      frameStyle: 'solid-box',
      frameStrokeWidth: 2,
      framePadding: 32,
      distressAmount: 10,
      curved: false,
    },
  },
  {
    name: 'Industrial Outline',
    backdrop: 'check-dark',
    options: {
      text: 'HEAVYWEIGHT',
      fontFamily: 'Anton',
      fontWeight: '400',
      fontStyle: 'normal',
      fontSize: 82,
      orientation: 'horizontal',
      textTransform: 'uppercase',
      letterSpacing: 10,
      fillType: 'outline-only',
      strokeColor: '#F2F2F7',
      strokeWidth: 3,
      hasStroke: true,
      hasShadow: false,
      has3D: false,
      siliconeEmboss: false,
      frameStyle: 'crosshairs',
      frameStrokeWidth: 2,
      framePadding: 28,
      distressAmount: 24,
      curved: false,
    },
  },
];

export function TransparentTextStudio() {
  const [options, setOptions] = useState<TextOptions>(DEFAULT_TEXT_OPTIONS);
  const [copied, setCopied] = useState(false);
  const [svgExported, setSvgExported] = useState(false);
  const [previewBackdrop, setPreviewBackdrop] =
    useState<PreviewBackdrop>('check-dark');
  const [canvasDim, setCanvasDim] = useState({ width: 0, height: 0 });
  const [activeTab, setActiveTab] = useState<'type' | 'color' | 'effects'>(
    'type'
  );

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Redraw canvas whenever options change
  const updateCanvas = useCallback(() => {
    const rendered = renderTextToCanvas(options);
    setCanvasDim({ width: rendered.width, height: rendered.height });

    const target = previewCanvasRef.current;
    if (target) {
      target.width = rendered.width;
      target.height = rendered.height;
      const ctx = target.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, rendered.width, rendered.height);
        ctx.drawImage(rendered, 0, 0);
      }
    }
  }, [options]);

  // Explicitly ensure the selected Google Font face is loaded before rendering canvas
  useEffect(() => {
    let active = true;
    const fontSpec = `${options.fontStyle} ${options.fontWeight} ${options.fontSize}px "${options.fontFamily}"`;

    if (document.fonts?.load) {
      Promise.all([
        document.fonts.load(fontSpec),
        options.frameStyle === 'spec-stamp'
          ? document.fonts.load('700 16px "JetBrains Mono"')
          : Promise.resolve(),
      ])
        .then(() => {
          if (active) updateCanvas();
        })
        .catch(() => {
          if (active) updateCanvas();
        });
    }

    updateCanvas();
    return () => {
      active = false;
    };
  }, [
    updateCanvas,
    options.fontFamily,
    options.fontWeight,
    options.fontStyle,
    options.fontSize,
    options.frameStyle,
  ]);

  const getSafeFileName = () => {
    return (
      options.text
        .replace(/[^a-zA-Z0-9]/g, '-')
        .replace(/-+/g, '-')
        .replace(/^-|-$/g, '')
        .substring(0, 28)
        .toLowerCase() || 'alphastudio-print'
    );
  };

  const handleDownloadPNG = () => {
    const canvas = renderTextToCanvas(options);
    const link = document.createElement('a');
    link.download = `${getSafeFileName()}-${options.scale}x-transparent.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  const handleExportSVG = () => {
    const svgContent = exportTextToSVG(options);
    if (!svgContent) return;
    const blob = new Blob([svgContent], {
      type: 'image/svg+xml;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.download = `${getSafeFileName()}-vector.svg`;
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSvgExported(true);
    setTimeout(() => setSvgExported(false), 2000);
  };

  const handleCopyToClipboard = async () => {
    try {
      const canvas = renderTextToCanvas(options);
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }, 'image/png');
    } catch (err) {
      console.error('Clipboard copy error', err);
    }
  };

  const applyPreset = (preset: Preset) => {
    setOptions((prev) => ({
      ...prev,
      ...preset.options,
    }));
    if (preset.backdrop) {
      setPreviewBackdrop(preset.backdrop);
    }
  };

  const activeSwatchMeta =
    GARMENT_SWATCHES.find((s) => s.id === previewBackdrop) ||
    GARMENT_SWATCHES[0];

  const isGarmentSwatch =
    previewBackdrop === 'jet-black' ||
    previewBackdrop === 'washed-charcoal' ||
    previewBackdrop === 'concrete-grey';

  return (
    <div className="space-y-6">
      {/* Quick Apparel Presets Bar */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3 flex items-center justify-between gap-3 overflow-x-auto">
        <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400 shrink-0">
          <Sparkles className="w-4 h-4 text-amber-400" />
          <span className="whitespace-nowrap">Print Presets:</span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto py-0.5">
          {PRESETS.map((p) => (
            <button
              key={p.name}
              type="button"
              onClick={() => applyPreset(p)}
              className="text-xs font-medium px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors whitespace-nowrap shrink-0 border border-neutral-700/60 cursor-pointer"
            >
              {p.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-5 bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
          {/* Subtabs for controls */}
          <div className="flex border-b border-neutral-800 bg-neutral-950/60 p-1.5">
            <button
              type="button"
              onClick={() => setActiveTab('type')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'type'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Type className="w-3.5 h-3.5" />
              <span>Typography</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('color')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'color'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Palette className="w-3.5 h-3.5" />
              <span>Color & Fill</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('effects')}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'effects'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Effects & 3D</span>
            </button>
          </div>

          <div className="p-5 space-y-5 max-h-[760px] overflow-y-auto">
            {/* Primary Text Content Input */}
            <div>
              <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                Text Content
              </label>
              <textarea
                rows={2}
                value={options.text}
                onChange={(e) =>
                  setOptions((prev) => ({ ...prev, text: e.target.value }))
                }
                placeholder="Enter lettering for transparent print graphic..."
                className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-sm text-neutral-100 placeholder-neutral-500 focus:outline-none focus:border-indigo-500 font-medium resize-y"
              />
            </div>

            {/* TAB 1: Typography */}
            {activeTab === 'type' && (
              <div className="space-y-4">
                {/* Curated Categorized Font Family Dropdown */}
                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                    Font Family
                  </label>
                  <select
                    value={options.fontFamily}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        fontFamily: e.target.value,
                      }))
                    }
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3 py-2 text-xs text-neutral-100 focus:outline-none focus:border-indigo-500 font-medium"
                  >
                    {FONT_CATEGORIES.map((group) => (
                      <optgroup
                        key={group.category}
                        label={group.category}
                        className="bg-neutral-950 text-neutral-400 font-semibold"
                      >
                        {group.fonts.map((f) => (
                          <option
                            key={f.value}
                            value={f.value}
                            className="bg-neutral-900 text-neutral-100"
                          >
                            {f.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                {/* Orientation Toggle: Horizontal | Vertical Spine Stack */}
                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                    Apparel Orientation
                  </label>
                  <div className="grid grid-cols-2 gap-1.5 p-1 bg-neutral-950 border border-neutral-800 rounded-xl">
                    <button
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({
                          ...prev,
                          orientation: 'horizontal',
                        }))
                      }
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        options.orientation === 'horizontal'
                          ? 'bg-neutral-800 text-white shadow-sm'
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      <AlignHorizontalJustifyCenter className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                      <span>Horizontal</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setOptions((prev) => ({
                          ...prev,
                          orientation: 'vertical-spine',
                          curved: false,
                        }))
                      }
                      className={`py-2 px-2.5 rounded-lg text-xs font-semibold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        options.orientation === 'vertical-spine'
                          ? 'bg-neutral-800 text-white shadow-sm'
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      <AlignVerticalJustifyCenter className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>Vertical Spine Stack</span>
                    </button>
                  </div>
                </div>

                {/* Text Transform Toggle: UPPERCASE | lowercase | Normal */}
                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                    Text Transform
                  </label>
                  <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-950 border border-neutral-800 rounded-xl">
                    {(
                      [
                        { id: 'uppercase', label: 'UPPERCASE' },
                        { id: 'lowercase', label: 'lowercase' },
                        { id: 'none', label: 'Normal' },
                      ] as const
                    ).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() =>
                          setOptions((prev) => ({
                            ...prev,
                            textTransform: t.id,
                          }))
                        }
                        className={`py-1.5 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                          options.textTransform === t.id
                            ? 'bg-neutral-800 text-white shadow-sm'
                            : 'text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {t.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Font Size & Weight */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between items-center mb-1">
                      <label className="text-xs font-medium text-neutral-400">
                        Size
                      </label>
                      <span className="text-xs font-mono tabular-nums text-neutral-300">
                        {options.fontSize}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={18}
                      max={180}
                      value={options.fontSize}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          fontSize: parseInt(e.target.value, 10),
                        }))
                      }
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-neutral-400 block mb-1">
                      Weight
                    </label>
                    <select
                      value={String(options.fontWeight)}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          fontWeight: e.target.value,
                        }))
                      }
                      className="w-full bg-neutral-950 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs text-neutral-100 focus:outline-none"
                    >
                      <option value="400">Regular (400)</option>
                      <option value="600">Semi-Bold (600)</option>
                      <option value="700">Bold (700)</option>
                      <option value="800">Extra Bold (800)</option>
                      <option value="900">Black (900)</option>
                    </select>
                  </div>
                </div>

                {/* Letter Spacing (Expanded up to 40px) & Line Height */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                      <span>
                        {options.orientation === 'vertical-spine'
                          ? 'Stack Tracking'
                          : 'Letter Spacing'}
                      </span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {options.letterSpacing}px
                      </span>
                    </div>
                    <input
                      type="range"
                      min={-4}
                      max={40}
                      value={options.letterSpacing}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          letterSpacing: parseInt(e.target.value, 10),
                        }))
                      }
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                      <span>Line Spacing</span>
                      <span className="font-mono tabular-nums text-neutral-300">
                        {options.lineHeight.toFixed(2)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0.8}
                      max={2.0}
                      step={0.05}
                      value={options.lineHeight}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          lineHeight: parseFloat(e.target.value),
                        }))
                      }
                      className="w-full accent-indigo-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Text Alignment & Style */}
                <div className="flex items-center gap-3 pt-1">
                  <div className="flex bg-neutral-950 border border-neutral-800 rounded-lg p-1 flex-1">
                    {(['left', 'center', 'right'] as const).map((align) => (
                      <button
                        key={align}
                        type="button"
                        disabled={options.orientation === 'vertical-spine'}
                        onClick={() =>
                          setOptions((prev) => ({ ...prev, textAlign: align }))
                        }
                        className={`flex-1 capitalize py-1 text-xs font-medium rounded-md transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                          options.textAlign === align
                            ? 'bg-neutral-800 text-white'
                            : 'text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {align}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setOptions((prev) => ({
                        ...prev,
                        fontStyle:
                          prev.fontStyle === 'italic' ? 'normal' : 'italic',
                      }))
                    }
                    className={`px-3 py-1.5 border border-neutral-800 rounded-lg text-xs font-medium italic transition-colors cursor-pointer whitespace-nowrap ${
                      options.fontStyle === 'italic'
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-neutral-950 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Italic
                  </button>
                </div>

                {/* Canvas Padding / Breathing Room */}
                <div className="pt-2 border-t border-neutral-800/80">
                  <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                    <span>Canvas Padding & Margin</span>
                    <span className="font-mono tabular-nums text-neutral-300">
                      {options.padding}px
                    </span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={120}
                    value={options.padding}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        padding: parseInt(e.target.value, 10),
                      }))
                    }
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                  <span className="text-[11px] text-neutral-500 mt-1 block">
                    Expands transparent print-safe margin around lettering, frames, and bevels
                  </span>
                </div>
              </div>
            )}

            {/* TAB 2: Color & Fill */}
            {activeTab === 'color' && (
              <div className="space-y-4">
                {/* Tonal Apparel Color Presets */}
                <div className="bg-neutral-950 p-3.5 rounded-xl border border-neutral-800 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-neutral-200">
                      Tonal Streetwear Ink Presets
                    </label>
                    <span className="text-[11px] text-neutral-500 font-mono">
                      1-Click Print Ink
                    </span>
                  </div>

                  <div className="grid grid-cols-5 gap-2">
                    {TONAL_APPAREL_SWATCHES.map((swatch) => {
                      const isActive =
                        options.fillType === 'solid' &&
                        options.fillColor.toUpperCase() ===
                          swatch.hex.toUpperCase();
                      return (
                        <button
                          key={swatch.hex}
                          type="button"
                          onClick={() =>
                            setOptions((prev) => ({
                              ...prev,
                              fillType: 'solid',
                              fillColor: swatch.hex,
                            }))
                          }
                          title={`${swatch.name} (${swatch.hex})`}
                          className={`group flex flex-col items-center gap-1.5 p-1.5 rounded-lg border transition-all cursor-pointer ${
                            isActive
                              ? 'bg-neutral-800 border-indigo-500 ring-1 ring-indigo-500/40'
                              : 'bg-neutral-900/70 border-neutral-800 hover:border-neutral-600'
                          }`}
                        >
                          <span
                            className="w-full h-7 rounded-md border border-neutral-700/80 shadow-inner block"
                            style={{ backgroundColor: swatch.hex }}
                          />
                          <span className="text-[10px] font-medium text-neutral-300 leading-tight text-center truncate w-full">
                            {swatch.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-neutral-500 pt-0.5">
                    <span>
                      {TONAL_APPAREL_SWATCHES.find(
                        (s) =>
                          s.hex.toUpperCase() ===
                          options.fillColor.toUpperCase()
                      )?.name || 'Custom Ink'}
                    </span>
                    <span className="font-mono text-neutral-400">
                      {options.fillColor.toUpperCase()}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                    Fill Style
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'solid', label: 'Solid Color' },
                      { id: 'gradient-linear', label: 'Linear Gradient' },
                      { id: 'outline-only', label: 'Outline Only' },
                    ].map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() =>
                          setOptions((prev) => ({
                            ...prev,
                            fillType: m.id as TextOptions['fillType'],
                            hasStroke:
                              m.id === 'outline-only' ? true : prev.hasStroke,
                          }))
                        }
                        className={`text-xs py-2 px-2 rounded-lg font-medium border text-center transition-all whitespace-nowrap cursor-pointer ${
                          options.fillType === m.id
                            ? 'bg-indigo-600/20 border-indigo-500 text-indigo-300'
                            : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {m.label}
                      </button>
                    ))}
                  </div>
                </div>

                {options.fillType === 'solid' && (
                  <div>
                    <label className="text-xs font-medium text-neutral-400 block mb-1">
                      Custom Ink Color
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={options.fillColor}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            fillColor: e.target.value,
                          }))
                        }
                        className="w-10 h-9 rounded-lg bg-transparent cursor-pointer border border-neutral-800"
                      />
                      <input
                        type="text"
                        value={options.fillColor}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            fillColor: e.target.value,
                          }))
                        }
                        className="flex-1 bg-neutral-950 border border-neutral-800 rounded-lg px-3 py-1.5 text-xs font-mono text-neutral-200"
                      />
                    </div>
                  </div>
                )}

                {options.fillType === 'gradient-linear' && (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="text-xs font-medium text-neutral-400 block mb-1">
                          Start Color
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={options.gradientStart}
                            onChange={(e) =>
                              setOptions((prev) => ({
                                ...prev,
                                gradientStart: e.target.value,
                              }))
                            }
                            className="w-9 h-8 rounded-lg cursor-pointer bg-transparent border border-neutral-800"
                          />
                          <span className="text-xs font-mono text-neutral-300">
                            {options.gradientStart}
                          </span>
                        </div>
                      </div>
                      <div>
                        <label className="text-xs font-medium text-neutral-400 block mb-1">
                          End Color
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={options.gradientEnd}
                            onChange={(e) =>
                              setOptions((prev) => ({
                                ...prev,
                                gradientEnd: e.target.value,
                              }))
                            }
                            className="w-9 h-8 rounded-lg cursor-pointer bg-transparent border border-neutral-800"
                          />
                          <span className="text-xs font-mono text-neutral-300">
                            {options.gradientEnd}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                        <span>Gradient Angle</span>
                        <span className="font-mono tabular-nums">
                          {options.gradientAngle}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={360}
                        value={options.gradientAngle}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            gradientAngle: parseInt(e.target.value, 10),
                          }))
                        }
                        className="w-full accent-indigo-500 cursor-pointer"
                      />
                    </div>
                  </div>
                )}

                {/* Stroke / Outline options */}
                <div className="pt-3 border-t border-neutral-800 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-neutral-300">
                      Outline / Stroke Border
                    </label>
                    <input
                      type="checkbox"
                      checked={options.hasStroke}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          hasStroke: e.target.checked,
                        }))
                      }
                      className="rounded accent-indigo-500 w-4 h-4 cursor-pointer"
                    />
                  </div>

                  {options.hasStroke && (
                    <div className="grid grid-cols-2 gap-3 bg-neutral-950 p-3 rounded-xl border border-neutral-800/80">
                      <div>
                        <label className="text-xs font-medium text-neutral-400 block mb-1">
                          Stroke Color
                        </label>
                        <input
                          type="color"
                          value={options.strokeColor}
                          onChange={(e) =>
                            setOptions((prev) => ({
                              ...prev,
                              strokeColor: e.target.value,
                            }))
                          }
                          className="w-full h-8 rounded-lg cursor-pointer bg-transparent border border-neutral-800"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                          <span>Width</span>
                          <span className="font-mono tabular-nums">
                            {options.strokeWidth}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={20}
                          value={options.strokeWidth}
                          onChange={(e) =>
                            setOptions((prev) => ({
                              ...prev,
                              strokeWidth: parseInt(e.target.value, 10),
                            }))
                          }
                          className="w-full accent-indigo-500 mt-1 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 3: Effects & 3D */}
            {activeTab === 'effects' && (
              <div className="space-y-4">
                {/* 1. Industrial Borders, Stamps & Technical Framing */}
                <div className="space-y-3 bg-neutral-950 p-3.5 rounded-xl border border-neutral-800">
                  <div>
                    <span className="text-xs font-bold text-neutral-200 block">
                      Technical Frame / Stamp
                    </span>
                    <span className="text-[11px] text-neutral-400">
                      Architectural borders, brackets, registration marks & garment specs
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                    {FRAME_OPTIONS.map((f) => {
                      const active = options.frameStyle === f.id;
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() =>
                            setOptions((prev) => ({
                              ...prev,
                              frameStyle: f.id,
                              curved: f.id !== 'none' ? false : prev.curved,
                            }))
                          }
                          title={f.label}
                          className={`py-2 px-2 rounded-lg text-[11px] font-semibold border transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-indigo-600/20 border-indigo-500 text-indigo-200'
                              : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                          }`}
                        >
                          {f.id === 'none' && <Ban className="w-3 h-3 shrink-0" />}
                          {f.id === 'solid-box' && (
                            <Square className="w-3 h-3 shrink-0" />
                          )}
                          {f.id === 'bracket' && (
                            <Brackets className="w-3 h-3 shrink-0" />
                          )}
                          {f.id === 'crosshairs' && (
                            <Crosshair className="w-3 h-3 shrink-0" />
                          )}
                          {f.id === 'spec-stamp' && (
                            <Stamp className="w-3 h-3 shrink-0" />
                          )}
                          <span className="truncate">{f.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>

                  {options.frameStyle !== 'none' && (
                    <div className="space-y-3 pt-2 border-t border-neutral-800/80">
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <div className="flex justify-between text-xs text-neutral-400 mb-1">
                            <span>Frame Stroke</span>
                            <span className="font-mono tabular-nums text-neutral-300">
                              {options.frameStrokeWidth}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={1}
                            max={10}
                            value={options.frameStrokeWidth}
                            onChange={(e) =>
                              setOptions((prev) => ({
                                ...prev,
                                frameStrokeWidth: parseInt(e.target.value, 10),
                              }))
                            }
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>
                        <div>
                          <div className="flex justify-between text-xs text-neutral-400 mb-1">
                            <span>Inner Padding</span>
                            <span className="font-mono tabular-nums text-neutral-300">
                              {options.framePadding}px
                            </span>
                          </div>
                          <input
                            type="range"
                            min={8}
                            max={80}
                            value={options.framePadding}
                            onChange={(e) =>
                              setOptions((prev) => ({
                                ...prev,
                                framePadding: parseInt(e.target.value, 10),
                              }))
                            }
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>
                      </div>

                      {options.frameStyle === 'spec-stamp' && (
                        <div className="grid grid-cols-1 gap-2 pt-1">
                          <div>
                            <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                              Spec Stamp Header
                            </label>
                            <input
                              type="text"
                              value={options.specHeaderText}
                              onChange={(e) =>
                                setOptions((prev) => ({
                                  ...prev,
                                  specHeaderText: e.target.value,
                                }))
                              }
                              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-neutral-200 focus:outline-none focus:border-indigo-500"
                            />
                          </div>
                          <div>
                            <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                              Spec Stamp Footer
                            </label>
                            <input
                              type="text"
                              value={options.specFooterText}
                              onChange={(e) =>
                                setOptions((prev) => ({
                                  ...prev,
                                  specFooterText: e.target.value,
                                }))
                              }
                              className="w-full bg-neutral-900 border border-neutral-800 rounded-lg px-2.5 py-1.5 text-xs font-mono text-neutral-200 focus:outline-none focus:border-indigo-500"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                {/* 2. 3D Silicone / Emboss Preview Toggle */}
                <div className="space-y-2 bg-neutral-950 p-3.5 rounded-xl border border-neutral-800">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <span className="text-xs font-bold text-neutral-200 block">
                        3D Silicone / Emboss Preview
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        Simulates raised high-density tonal ink bevels & specular rim
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={options.siliconeEmboss}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          siliconeEmboss: e.target.checked,
                        }))
                      }
                      className="rounded accent-indigo-500 w-4 h-4 cursor-pointer shrink-0"
                    />
                  </div>
                </div>

                {/* 3. Distress / Concrete Grain Texture Slider */}
                <div className="space-y-2.5 bg-neutral-950 p-3.5 rounded-xl border border-neutral-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-neutral-200 block">
                        Distress / Concrete Grain Texture
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        Transparent weathered plastisol & concrete micro-pitting mask
                      </span>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-indigo-400 font-semibold">
                      {options.distressAmount}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={options.distressAmount}
                    onChange={(e) =>
                      setOptions((prev) => ({
                        ...prev,
                        distressAmount: parseInt(e.target.value, 10),
                      }))
                    }
                    className="w-full accent-indigo-500 cursor-pointer"
                  />
                </div>

                {/* 4. Drop Shadow & Glow */}
                <div className="space-y-3 bg-neutral-950 p-3.5 rounded-xl border border-neutral-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-neutral-200 block">
                        Drop Shadow / Glow
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        Adds soft ambient depth or studio halo
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={options.hasShadow}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          hasShadow: e.target.checked,
                        }))
                      }
                      className="rounded accent-indigo-500 w-4 h-4 cursor-pointer"
                    />
                  </div>

                  {options.hasShadow && (
                    <div className="space-y-3 pt-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs text-neutral-400 w-24">
                          Shadow Color
                        </label>
                        <input
                          type="color"
                          value={
                            options.shadowColor.startsWith('#')
                              ? options.shadowColor
                              : '#000000'
                          }
                          onChange={(e) =>
                            setOptions((prev) => ({
                              ...prev,
                              shadowColor: e.target.value,
                            }))
                          }
                          className="w-8 h-7 rounded cursor-pointer bg-transparent border border-neutral-800"
                        />
                        <span className="text-xs font-mono text-neutral-400">
                          {options.shadowColor}
                        </span>
                      </div>
                      <div>
                        <div className="flex justify-between text-xs text-neutral-400 mb-1">
                          <span>Blur Radius</span>
                          <span className="font-mono tabular-nums">
                            {options.shadowBlur}px
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={50}
                          value={options.shadowBlur}
                          onChange={(e) =>
                            setOptions((prev) => ({
                              ...prev,
                              shadowBlur: parseInt(e.target.value, 10),
                            }))
                          }
                          className="w-full accent-indigo-500 cursor-pointer"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <span className="text-xs text-neutral-400 block mb-1">
                            Offset X: {options.shadowOffsetX}px
                          </span>
                          <input
                            type="range"
                            min={-30}
                            max={30}
                            value={options.shadowOffsetX}
                            onChange={(e) =>
                              setOptions((prev) => ({
                                ...prev,
                                shadowOffsetX: parseInt(e.target.value, 10),
                              }))
                            }
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>
                        <div>
                          <span className="text-xs text-neutral-400 block mb-1">
                            Offset Y: {options.shadowOffsetY}px
                          </span>
                          <input
                            type="range"
                            min={-30}
                            max={30}
                            value={options.shadowOffsetY}
                            onChange={(e) =>
                              setOptions((prev) => ({
                                ...prev,
                                shadowOffsetY: parseInt(e.target.value, 10),
                              }))
                            }
                            className="w-full accent-indigo-500 cursor-pointer"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 5. 3D Extruded Depth */}
                <div className="space-y-3 bg-neutral-950 p-3.5 rounded-xl border border-neutral-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-neutral-200 block">
                        3D Extrusion Shadow
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        Solid extruded block depth behind typography
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={options.has3D}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          has3D: e.target.checked,
                        }))
                      }
                      className="rounded accent-indigo-500 w-4 h-4 cursor-pointer"
                    />
                  </div>

                  {options.has3D && (
                    <div className="grid grid-cols-2 gap-3 pt-2">
                      <div>
                        <span className="text-xs text-neutral-400 block mb-1">
                          Depth: {options.depth3D}px
                        </span>
                        <input
                          type="range"
                          min={1}
                          max={20}
                          value={options.depth3D}
                          onChange={(e) =>
                            setOptions((prev) => ({
                              ...prev,
                              depth3D: parseInt(e.target.value, 10),
                            }))
                          }
                          className="w-full accent-indigo-500 cursor-pointer"
                        />
                      </div>
                      <div>
                        <span className="text-xs text-neutral-400 block mb-1">
                          3D Color
                        </span>
                        <input
                          type="color"
                          value={options.color3D}
                          onChange={(e) =>
                            setOptions((prev) => ({
                              ...prev,
                              color3D: e.target.value,
                            }))
                          }
                          className="w-full h-8 rounded cursor-pointer bg-transparent border border-neutral-800"
                        />
                      </div>
                    </div>
                  )}
                </div>

                {/* 6. Curved / Arc Text */}
                <div className="space-y-3 bg-neutral-950 p-3.5 rounded-xl border border-neutral-800">
                  <div className="flex items-center justify-between">
                    <div>
                      <span className="text-xs font-bold text-neutral-200 block">
                        Curved Arc Path
                      </span>
                      <span className="text-[11px] text-neutral-400">
                        {options.orientation === 'vertical-spine'
                          ? 'Switch to Horizontal orientation to bend text'
                          : 'Bend text into a collegiate or crest arc'}
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      disabled={options.orientation === 'vertical-spine'}
                      checked={options.curved}
                      onChange={(e) =>
                        setOptions((prev) => ({
                          ...prev,
                          curved: e.target.checked,
                          frameStyle: e.target.checked
                            ? 'none'
                            : prev.frameStyle,
                        }))
                      }
                      className="rounded accent-indigo-500 w-4 h-4 cursor-pointer disabled:opacity-40"
                    />
                  </div>

                  {options.curved && options.orientation === 'horizontal' && (
                    <div className="pt-2">
                      <div className="flex justify-between text-xs text-neutral-400 mb-1">
                        <span>Arc Angle</span>
                        <span className="font-mono tabular-nums">
                          {options.curveAngle}°
                        </span>
                      </div>
                      <input
                        type="range"
                        min={-160}
                        max={160}
                        value={options.curveAngle}
                        onChange={(e) =>
                          setOptions((prev) => ({
                            ...prev,
                            curveAngle: parseInt(e.target.value, 10),
                          }))
                        }
                        className="w-full accent-indigo-500 cursor-pointer"
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Resolution Selector */}
            <div className="pt-3 border-t border-neutral-800">
              <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                PNG Output Resolution
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { scale: 1, label: '1x Standard' },
                  { scale: 2, label: '2x Retina HD' },
                  { scale: 4, label: '4x Ultra Print' },
                ].map((r) => (
                  <button
                    key={r.scale}
                    type="button"
                    onClick={() =>
                      setOptions((prev) => ({ ...prev, scale: r.scale }))
                    }
                    className={`py-1.5 text-xs font-semibold rounded-lg border transition-all whitespace-nowrap cursor-pointer ${
                      options.scale === r.scale
                        ? 'bg-indigo-600 text-white border-indigo-500'
                        : 'bg-neutral-950 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {r.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Live Preview & Export Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl flex flex-col">
            {/* Preview Toolbar with Garment Swatch Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-neutral-800 bg-neutral-950/70 text-xs">
              <div className="flex items-center gap-2 text-neutral-300 font-medium">
                <span className="font-semibold text-white">Print Preview</span>
                <span className="text-neutral-600">·</span>
                <span className="font-mono tabular-nums text-neutral-400">
                  {canvasDim.width} × {canvasDim.height} px
                </span>
                <span className="text-neutral-600 hidden sm:inline">·</span>
                <span className="text-neutral-400 hidden sm:inline">
                  {activeSwatchMeta.label}
                </span>
              </div>

              {/* Preview Garment Swatch Toggles */}
              <div className="flex items-center gap-1.5">
                <span className="text-neutral-500 text-[11px] mr-1 hidden xl:inline whitespace-nowrap">
                  Garment Swatch:
                </span>
                {GARMENT_SWATCHES.map((sw) => {
                  const selected = previewBackdrop === sw.id;
                  return (
                    <button
                      key={sw.id}
                      type="button"
                      title={sw.label}
                      onClick={() => setPreviewBackdrop(sw.id)}
                      className={`h-6 px-2 rounded-md border text-[11px] font-medium transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                        selected
                          ? 'ring-2 ring-indigo-500 border-white/80 bg-neutral-800 text-white'
                          : 'border-neutral-700/80 bg-neutral-900/90 text-neutral-400 hover:text-neutral-200 hover:border-neutral-600'
                      }`}
                    >
                      <span
                        className={`w-3 h-3 rounded-sm border border-neutral-600/80 shrink-0 ${sw.className}`}
                      />
                      <span className="hidden md:inline">{sw.shortLabel}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Canvas Display Viewport */}
            <div
              ref={containerRef}
              className={`relative p-8 min-h-[420px] max-h-[600px] flex items-center justify-center overflow-auto transition-colors ${activeSwatchMeta.className}`}
            >
              <canvas
                ref={previewCanvasRef}
                className="max-w-full max-h-[520px] w-auto h-auto select-none"
              />
              {isGarmentSwatch && (
                <div className="absolute bottom-3 right-3 text-[11px] font-mono text-neutral-400 bg-neutral-950/75 px-2.5 py-1 rounded-md border border-neutral-800/80 pointer-events-none">
                  Garment preview only · Export stays 100% transparent
                </div>
              )}
            </div>

            {/* Print-House Action Bar */}
            <div className="p-4 bg-neutral-950 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setOptions(DEFAULT_TEXT_OPTIONS);
                    setPreviewBackdrop('check-dark');
                  }}
                  className="px-3 py-2 text-xs font-semibold text-neutral-400 hover:text-neutral-200 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 rounded-xl transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyToClipboard}
                  className="px-3.5 py-2 text-xs font-semibold text-neutral-200 hover:text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-700/80 rounded-xl transition-all flex items-center gap-1.5 whitespace-nowrap active:scale-95 cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span className="text-emerald-400">Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-neutral-400" />
                      <span>Copy PNG</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2.5 flex-wrap">
                <button
                  type="button"
                  onClick={handleExportSVG}
                  className="px-4 py-2.5 text-xs font-semibold text-neutral-100 hover:text-white bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 rounded-xl transition-all flex items-center gap-2 whitespace-nowrap active:scale-95 cursor-pointer"
                >
                  {svgExported ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400">SVG Exported</span>
                    </>
                  ) : (
                    <>
                      <FileCode2 className="w-4 h-4 text-amber-400" />
                      <span>Export Vector SVG</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleDownloadPNG}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-600/25 transition-all flex items-center gap-2 whitespace-nowrap active:scale-95 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Download {options.scale}x PNG</span>
                </button>
              </div>
            </div>
          </div>

          {/* Print-House Spec Note */}
          <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800/80 text-xs text-neutral-400 flex items-start gap-3">
            <span className="text-indigo-400 font-bold shrink-0">Print-House Ready:</span>
            <span>
              Use <strong>4x Ultra Print PNG</strong> for DTG/DTF workflows or <strong>Export Vector SVG</strong> for screen printers and high-density 3D silicone transfer molds. Garment preview swatches never appear in exported files.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
