import React, { useState, useRef, useEffect } from 'react';
import {
  PenTool,
  Stamp,
  RotateCcw,
  Download,
  Copy,
  Check,
  Crop,
  ShieldCheck,
} from 'lucide-react';
import { trimTransparentCanvas } from '../utils/backgroundRemoval';

type PadMode = 'signature' | 'watermark';

export function SignatureWatermarkStudio() {
  const [mode, setMode] = useState<PadMode>('signature');

  // Signature state
  const [penColor, setPenColor] = useState('#ffffff');
  const [penWidth, setPenWidth] = useState(4);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  // Watermark stamp state
  const [watermarkText, setWatermarkText] = useState('CONFIDENTIAL');
  const [watermarkOpacity, setWatermarkOpacity] = useState(30); // %
  const [watermarkAngle, setWatermarkAngle] = useState(-30); // deg
  const [watermarkRepeat, setWatermarkRepeat] = useState(true);
  const [watermarkFontSize, setWatermarkFontSize] = useState(42);

  const [copied, setCopied] = useState(false);
  const [backdrop, setBackdrop] = useState<'check-dark' | 'check-light' | 'white' | 'black'>('check-dark');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);

  // Render watermark when in watermark mode
  useEffect(() => {
    if (mode !== 'watermark') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    canvas.width = 800;
    canvas.height = 500;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.font = `800 ${watermarkFontSize}px 'Montserrat', sans-serif`;
    ctx.fillStyle = `rgba(255, 255, 255, ${watermarkOpacity / 100})`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (watermarkRepeat) {
      // Repeat in grid
      const gapX = 320;
      const gapY = 180;
      ctx.rotate((watermarkAngle * Math.PI) / 180);

      for (let y = -400; y < canvas.height + 600; y += gapY) {
        for (let x = -500; x < canvas.width + 700; x += gapX) {
          ctx.fillText(watermarkText, x, y);
        }
      }
    } else {
      // Single centered diagonal stamp
      ctx.translate(canvas.width / 2, canvas.height / 2);
      ctx.rotate((watermarkAngle * Math.PI) / 180);
      ctx.fillText(watermarkText, 0, 0);

      // Draw optional stamp border around text
      const metrics = ctx.measureText(watermarkText);
      const textW = metrics.width + 40;
      const textH = watermarkFontSize + 24;
      ctx.strokeStyle = `rgba(255, 255, 255, ${watermarkOpacity / 100})`;
      ctx.lineWidth = 4;
      ctx.strokeRect(-textW / 2, -textH / 2, textW, textH);
    }

    ctx.restore();
    setHasDrawn(true);
  }, [
    mode,
    watermarkText,
    watermarkOpacity,
    watermarkAngle,
    watermarkRepeat,
    watermarkFontSize,
  ]);

  // Handle signature drawing
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (mode !== 'signature') return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    setIsDrawing(true);
    lastPointRef.current = { x, y };

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.arc(x, y, penWidth / 2, 0, Math.PI * 2);
      ctx.fillStyle = penColor;
      ctx.fill();
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>) => {
    if (!isDrawing || mode !== 'signature') return;
    const canvas = canvasRef.current;
    if (!canvas || !lastPointRef.current) return;

    const rect = canvas.getBoundingClientRect();
    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.beginPath();
      ctx.moveTo(lastPointRef.current.x, lastPointRef.current.y);
      ctx.lineTo(x, y);
      ctx.strokeStyle = penColor;
      ctx.lineWidth = penWidth;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    lastPointRef.current = { x, y };
    setHasDrawn(true);
  };

  const stopDrawing = () => {
    setIsDrawing(false);
    lastPointRef.current = null;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
    setHasDrawn(false);
  };

  const handleAutoCropSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const trimmed = trimTransparentCanvas(canvas);
    canvas.width = trimmed.width;
    canvas.height = trimmed.height;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(trimmed, 0, 0);
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = mode === 'signature' ? 'transparent-signature.png' : 'transparent-watermark.png';
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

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
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-5 bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
          {/* Subtabs for Signature vs Watermark */}
          <div className="flex border-b border-neutral-800 bg-neutral-950/60 p-1.5">
            <button
              type="button"
              onClick={() => {
                setMode('signature');
                clearCanvas();
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'signature'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <PenTool className="w-3.5 h-3.5 text-indigo-400" />
              <span>Freehand Signature</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('watermark');
              }}
              className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-semibold rounded-lg transition-all ${
                mode === 'watermark'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Stamp className="w-3.5 h-3.5 text-amber-400" />
              <span>Watermark Stamp</span>
            </button>
          </div>

          <div className="p-5 space-y-5">
            {/* Signature Controls */}
            {mode === 'signature' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-2">
                    Ink Palette
                  </label>
                  <div className="flex items-center gap-2">
                    {[
                      { color: '#ffffff', label: 'White' },
                      { color: '#000000', label: 'Black' },
                      { color: '#1e3a8a', label: 'Navy Ink' },
                      { color: '#2563eb', label: 'Royal Blue' },
                      { color: '#d97706', label: 'Gold' },
                      { color: '#dc2626', label: 'Red' },
                    ].map((c) => (
                      <button
                        key={c.color}
                        type="button"
                        onClick={() => setPenColor(c.color)}
                        title={c.label}
                        className={`w-7 h-7 rounded-lg border transition-all ${
                          penColor === c.color
                            ? 'ring-2 ring-indigo-500 scale-110'
                            : 'border-neutral-700 opacity-80 hover:opacity-100'
                        }`}
                        style={{ backgroundColor: c.color }}
                      />
                    ))}
                    <input
                      type="color"
                      value={penColor}
                      onChange={(e) => setPenColor(e.target.value)}
                      className="w-7 h-7 rounded cursor-pointer bg-transparent border border-neutral-700 ml-1"
                      title="Custom color"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                    <span>Pen Nib Thickness</span>
                    <span className="font-mono">{penWidth}px</span>
                  </div>
                  <input
                    type="range"
                    min={1}
                    max={16}
                    value={penWidth}
                    onChange={(e) => setPenWidth(parseInt(e.target.value, 10))}
                    className="w-full accent-indigo-500"
                  />
                </div>

                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={handleAutoCropSignature}
                    className="flex-1 py-2.5 px-3 bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <Crop className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Auto-Crop Bounds</span>
                  </button>
                  <button
                    type="button"
                    onClick={clearCanvas}
                    className="py-2.5 px-4 bg-neutral-950 hover:bg-neutral-800 text-neutral-400 hover:text-neutral-200 border border-neutral-800 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>
            )}

            {/* Watermark Stamp Controls */}
            {mode === 'watermark' && (
              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-neutral-300 mb-1.5">
                    Stamp Text
                  </label>
                  <input
                    type="text"
                    value={watermarkText}
                    onChange={(e) => setWatermarkText(e.target.value)}
                    className="w-full bg-neutral-950 border border-neutral-800 rounded-xl px-3.5 py-2.5 text-xs text-neutral-100 uppercase tracking-wider font-bold"
                  />
                </div>

                {/* Preset quick buttons */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'CONFIDENTIAL',
                    'DRAFT',
                    'SAMPLE',
                    'COPYRIGHT 2026',
                    'APPROVED',
                    'DO NOT COPY',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setWatermarkText(preset)}
                      className="text-[11px] font-semibold px-2.5 py-1 bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 rounded-lg transition-colors"
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                    <span>Opacity</span>
                    <span className="font-mono">{watermarkOpacity}%</span>
                  </div>
                  <input
                    type="range"
                    min={5}
                    max={100}
                    value={watermarkOpacity}
                    onChange={(e) => setWatermarkOpacity(parseInt(e.target.value, 10))}
                    className="w-full accent-indigo-500"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                    <span>Rotation Angle</span>
                    <span className="font-mono">{watermarkAngle}°</span>
                  </div>
                  <input
                    type="range"
                    min={-90}
                    max={90}
                    value={watermarkAngle}
                    onChange={(e) => setWatermarkAngle(parseInt(e.target.value, 10))}
                    className="w-full accent-indigo-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-1">
                  <div>
                    <span className="text-xs font-semibold text-neutral-300 block">
                      Tile Repeating Pattern
                    </span>
                    <span className="text-[11px] text-neutral-500">
                      Repeats watermark across full surface
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={watermarkRepeat}
                    onChange={(e) => setWatermarkRepeat(e.target.checked)}
                    className="rounded accent-indigo-500 w-4 h-4 cursor-pointer"
                  />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Viewport Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-800 bg-neutral-950/70 text-xs">
              <div className="flex items-center gap-2 text-neutral-300 font-medium">
                <span className="font-semibold">
                  {mode === 'signature' ? 'Sign Here' : 'Watermark Grid'}
                </span>
                <span className="text-neutral-500">·</span>
                <span className="text-neutral-400">Transparent PNG</span>
              </div>

              {/* Backdrop switcher */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  title="Dark Checkerboard"
                  onClick={() => setBackdrop('check-dark')}
                  className={`w-6 h-6 rounded-md border checkerboard-dark ${
                    backdrop === 'check-dark'
                      ? 'ring-2 ring-indigo-500 border-white'
                      : 'border-neutral-700 opacity-70'
                  }`}
                />
                <button
                  type="button"
                  title="Light Checkerboard"
                  onClick={() => setBackdrop('check-light')}
                  className={`w-6 h-6 rounded-md border checkerboard-light ${
                    backdrop === 'check-light'
                      ? 'ring-2 ring-indigo-500 border-white'
                      : 'border-neutral-700 opacity-70'
                  }`}
                />
                <button
                  type="button"
                  title="White Backdrop"
                  onClick={() => setBackdrop('white')}
                  className={`w-6 h-6 rounded-md border bg-white ${
                    backdrop === 'white'
                      ? 'ring-2 ring-indigo-500 border-neutral-400'
                      : 'border-neutral-700 opacity-70'
                  }`}
                />
                <button
                  type="button"
                  title="Black Backdrop"
                  onClick={() => setBackdrop('black')}
                  className={`w-6 h-6 rounded-md border bg-neutral-950 ${
                    backdrop === 'black'
                      ? 'ring-2 ring-indigo-500 border-neutral-500'
                      : 'border-neutral-700 opacity-70'
                  }`}
                />
              </div>
            </div>

            {/* Drawing Surface */}
            <div
              className={`p-6 min-h-[380px] max-h-[500px] flex items-center justify-center overflow-auto select-none ${
                backdrop === 'check-light'
                  ? 'checkerboard-light'
                  : backdrop === 'check-dark'
                  ? 'checkerboard-dark'
                  : backdrop === 'white'
                  ? 'bg-white'
                  : 'bg-neutral-950'
              }`}
            >
              <canvas
                ref={canvasRef}
                width={800}
                height={460}
                onMouseDown={startDrawing}
                onMouseMove={draw}
                onMouseUp={stopDrawing}
                onMouseLeave={stopDrawing}
                onTouchStart={startDrawing}
                onTouchMove={draw}
                onTouchEnd={stopDrawing}
                className="max-w-full h-auto cursor-crosshair drop-shadow-sm select-none"
              />
            </div>

            {/* Action Bar */}
            <div className="p-4 bg-neutral-950 border-t border-neutral-800 flex items-center justify-between">
              <div className="text-xs text-neutral-400">
                {mode === 'signature'
                  ? 'Sign inside the box using mouse or finger'
                  : 'Live rendered transparent watermark overlay'}
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopy}
                  disabled={!hasDrawn}
                  className="px-4 py-2.5 text-xs font-semibold text-neutral-200 hover:text-white disabled:opacity-40 bg-neutral-900 border border-neutral-700/80 rounded-xl transition-all flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400">Copied!</span>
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
                  disabled={!hasDrawn}
                  className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 rounded-xl shadow-lg shadow-indigo-600/25 transition-all flex items-center gap-2 cursor-pointer disabled:cursor-not-allowed"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Transparent PNG</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
