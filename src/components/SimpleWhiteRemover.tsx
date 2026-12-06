import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload,
  Download,
  Copy,
  Check,
  Crop,
  RotateCcw,
  Sliders,
  Sparkles,
  Eye,
  FileImage,
  ArrowRight,
} from 'lucide-react';
import {
  removeWhiteFromCanvas,
  cropToTextBounds,
  WhiteRemovalOptions,
} from '../utils/removeWhiteBackground';

// Default graphic matching the user's image: "01 // CIVIL WAR" on white background
const DEFAULT_CIVIL_WAR_SVG = `
<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000" viewBox="0 0 1000 1000">
  <rect width="1000" height="1000" fill="#ffffff" />
  <text x="500" y="240" font-family="'Plus Jakarta Sans', system-ui, -apple-system, sans-serif" font-weight="700" font-size="44" letter-spacing="4" fill="#000000" text-anchor="middle">
    01 // CIVIL WAR
  </text>
</svg>
`;

function svgToDataUrl(svg: string): string {
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg.trim())}`;
}

export function SimpleWhiteRemover() {
  const [sourceImage, setSourceImage] = useState<HTMLImageElement | null>(null);
  const [imageName, setImageName] = useState<string>('01-civil-war');
  const [isCropped, setIsCropped] = useState(false);

  // Settings
  const [whiteThreshold, setWhiteThreshold] = useState<number>(245);
  const [blackThreshold, setBlackThreshold] = useState<number>(75);
  const [colorMode, setColorMode] = useState<'solid-black' | 'invert-white' | 'original' | 'custom'>('solid-black');
  const [customColor, setCustomColor] = useState<string>('#ffffff');

  // Preview options
  const [backdrop, setBackdrop] = useState<'check-dark' | 'check-light' | 'black' | 'white'>('check-dark');
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Process and render the image onto the hollow transparent canvas
  const processAndRender = useCallback(() => {
    if (!sourceImage) return;

    const opts: WhiteRemovalOptions = {
      whiteThreshold,
      blackThreshold,
      textColorMode: colorMode,
      customColor,
    };

    let processed = removeWhiteFromCanvas(sourceImage, opts);

    if (isCropped) {
      processed = cropToTextBounds(processed, 24);
    }

    setDimensions({ width: processed.width, height: processed.height });

    const targetCanvas = canvasRef.current;
    if (targetCanvas) {
      targetCanvas.width = processed.width;
      targetCanvas.height = processed.height;
      const ctx = targetCanvas.getContext('2d');
      if (ctx) {
        ctx.clearRect(0, 0, processed.width, processed.height);
        ctx.drawImage(processed, 0, 0);
      }
    }
  }, [sourceImage, whiteThreshold, blackThreshold, colorMode, customColor, isCropped]);

  // Load image from data URL or blob
  const loadSource = useCallback((src: string, name: string) => {
    const img = new Image();
    img.onload = () => {
      setSourceImage(img);
      setImageName(name);
      setIsCropped(false);
    };
    img.src = src;
  }, []);

  // On mount: load the "01 // CIVIL WAR" graphic immediately
  useEffect(() => {
    loadSource(svgToDataUrl(DEFAULT_CIVIL_WAR_SVG), '01-civil-war');
  }, [loadSource]);

  // Re-run whenever settings change
  useEffect(() => {
    processAndRender();
  }, [processAndRender]);

  // Handle file upload
  const handleFile = (file: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (dataUrl) {
        const cleanName = file.name.replace(/\.[^/.]+$/, '') || 'transparent-text';
        loadSource(dataUrl, cleanName);
      }
    };
    reader.readAsDataURL(file);
  };

  // Clipboard Paste (Ctrl+V anywhere)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            handleFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, []);

  // Download Transparent PNG
  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${imageName}-transparent.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Copy PNG to Clipboard
  const handleCopy = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      canvas.toBlob(async (blob) => {
        if (!blob) return;
        await navigator.clipboard.write([
          new ClipboardItem({ 'image/png': blob }),
        ]);
        setCopied(true);
        setTimeout(() => setCopied(false), 2200);
      }, 'image/png');
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFile(file);
          e.target.value = '';
        }}
        className="hidden"
      />

      {/* Main Studio Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Direct Controls */}
        <div className="lg:col-span-4 bg-neutral-900 border border-neutral-800 rounded-2xl p-5 space-y-5 shadow-xl">
          {/* Quick Upload Box */}
          <div
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) handleFile(file);
            }}
            className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center cursor-pointer transition-all ${
              isDragging
                ? 'border-indigo-400 bg-indigo-950/40 ring-2 ring-indigo-500/20'
                : 'border-neutral-800 hover:border-indigo-500/80 bg-neutral-950/60'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-indigo-400 mb-2">
              <Upload className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-neutral-200 text-center">
              Upload Any Image or Text
            </span>
            <span className="text-[11px] text-neutral-500 mt-1 text-center">
              Click to browse, drag & drop, or paste (Ctrl+V)
            </span>
          </div>

          {/* Core Controls */}
          <div className="space-y-4">
            {/* White Sensitivity */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-neutral-300 mb-1.5">
                <span>White Removal Threshold</span>
                <span className="font-mono text-indigo-400">{whiteThreshold}</span>
              </div>
              <input
                type="range"
                min={210}
                max={255}
                value={whiteThreshold}
                onChange={(e) => setWhiteThreshold(parseInt(e.target.value, 10))}
                className="w-full accent-indigo-500 cursor-pointer"
              />
              <span className="text-[11px] text-neutral-500 mt-0.5 block">
                Default 245: removes pure white & off-white while preserving 100% of text
              </span>
            </div>

            {/* Crop to Text */}
            <div className="pt-2 border-t border-neutral-800">
              <button
                type="button"
                onClick={() => setIsCropped(!isCropped)}
                className={`w-full py-2.5 px-3 rounded-xl text-xs font-bold transition-all flex items-center justify-center gap-2 border ${
                  isCropped
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-md shadow-indigo-600/20'
                    : 'bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border-neutral-800'
                }`}
              >
                <Crop className="w-3.5 h-3.5" />
                <span>{isCropped ? 'Cropped to Text Bounds (Active)' : 'Crop Tight to Text (Remove Blank Space)'}</span>
              </button>
            </div>

            {/* Text Color Setting */}
            <div className="pt-2 border-t border-neutral-800 space-y-2">
              <label className="block text-xs font-bold text-neutral-300">
                Text Color Mode
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setColorMode('solid-black')}
                  className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-all text-center ${
                    colorMode === 'solid-black'
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:text-neutral-200'
                  }`}
                >
                  Pure Black Text
                </button>
                <button
                  type="button"
                  onClick={() => setColorMode('invert-white')}
                  className={`py-2 px-2.5 rounded-lg text-xs font-semibold border transition-all text-center ${
                    colorMode === 'invert-white'
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:text-neutral-200'
                  }`}
                >
                  Turn Text White
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setColorMode('original')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold border transition-all text-center ${
                    colorMode === 'original'
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:text-neutral-200'
                  }`}
                >
                  Original Colors
                </button>
                <button
                  type="button"
                  onClick={() => setColorMode('custom')}
                  className={`py-1.5 px-2.5 rounded-lg text-xs font-semibold border transition-all text-center ${
                    colorMode === 'custom'
                      ? 'bg-indigo-600 text-white border-indigo-500'
                      : 'bg-neutral-950 text-neutral-400 border-neutral-800 hover:text-neutral-200'
                  }`}
                >
                  Custom Color
                </button>
              </div>

              {colorMode === 'custom' && (
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="color"
                    value={customColor}
                    onChange={(e) => setCustomColor(e.target.value)}
                    className="w-8 h-8 rounded bg-transparent border border-neutral-700 cursor-pointer"
                  />
                  <span className="text-xs font-mono text-neutral-300">
                    {customColor}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Live Hollow Canvas Viewport */}
        <div className="lg:col-span-8 bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl flex flex-col">
          {/* Top Bar with Dimensions & Hollow Backdrop Toggles */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-800 bg-neutral-950/70 text-xs">
            <div className="flex items-center gap-2 text-neutral-300 font-medium">
              <span className="font-bold text-white">Live Transparent Output</span>
              <span className="text-neutral-500">·</span>
              <span className="font-mono text-neutral-400">
                {dimensions.width} × {dimensions.height} px
              </span>
              <span className="text-neutral-500">·</span>
              <span className="text-emerald-400 font-semibold">100% Hollow Alpha</span>
            </div>

            {/* Test Backdrop Toggle */}
            <div className="flex items-center gap-1.5">
              <span className="text-neutral-500 text-[11px] mr-1 hidden sm:inline">
                Hollow Test:
              </span>
              <button
                type="button"
                title="Dark Checkerboard (Standard Hollow)"
                onClick={() => setBackdrop('check-dark')}
                className={`w-6 h-6 rounded-md border checkerboard-dark transition-all ${
                  backdrop === 'check-dark'
                    ? 'ring-2 ring-indigo-500 border-white'
                    : 'border-neutral-700 opacity-70'
                }`}
              />
              <button
                type="button"
                title="Light Checkerboard"
                onClick={() => setBackdrop('check-light')}
                className={`w-6 h-6 rounded-md border checkerboard-light transition-all ${
                  backdrop === 'check-light'
                    ? 'ring-2 ring-indigo-500 border-white'
                    : 'border-neutral-700 opacity-70'
                }`}
              />
              <button
                type="button"
                title="Black Backdrop"
                onClick={() => setBackdrop('black')}
                className={`w-6 h-6 rounded-md border bg-neutral-950 transition-all ${
                  backdrop === 'black'
                    ? 'ring-2 ring-indigo-500 border-white'
                    : 'border-neutral-700 opacity-70'
                }`}
              />
              <button
                type="button"
                title="White Backdrop"
                onClick={() => setBackdrop('white')}
                className={`w-6 h-6 rounded-md border bg-white transition-all ${
                  backdrop === 'white'
                    ? 'ring-2 ring-indigo-500 border-neutral-400'
                    : 'border-neutral-700 opacity-70'
                }`}
              />
            </div>
          </div>

          {/* The Canvas Itself - Falling onto the Hollow Pattern */}
          <div
            className={`p-6 min-h-[460px] max-h-[580px] flex items-center justify-center overflow-auto select-none transition-colors ${
              backdrop === 'check-dark'
                ? 'checkerboard-dark'
                : backdrop === 'check-light'
                ? 'checkerboard-light'
                : backdrop === 'black'
                ? 'bg-neutral-950'
                : 'bg-white'
            }`}
          >
            <canvas
              ref={canvasRef}
              className="max-w-full max-h-[500px] h-auto object-contain drop-shadow-md select-none"
            />
          </div>

          {/* Action Download / Copy Bar */}
          <div className="p-4 bg-neutral-950 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-3">
            <div className="text-xs text-neutral-400">
              White background is 100% removed · All letter strokes preserved
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={handleCopy}
                className="px-4 py-2.5 text-xs font-semibold text-neutral-200 hover:text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 rounded-xl transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
              >
                {copied ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-400">Copied PNG!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-neutral-400" />
                    <span>Copy PNG</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleDownload}
                className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-600/25 transition-all flex items-center gap-2 active:scale-95 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Download Transparent PNG</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
