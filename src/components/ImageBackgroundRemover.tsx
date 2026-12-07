import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  Upload,
  Sparkles,
  Wand2,
  Paintbrush,
  RotateCcw,
  Download,
  Copy,
  Check,
  Crop,
  Undo2,
  Redo2,
  AlertCircle,
  Scissors,
  Eraser,
  Type,
  ImagePlus,
  Share2,
  X,
} from 'lucide-react';
import {
  removeBackgroundAI,
  removeColorBackground,
  extractTextFromBackground,
  defringeCanvas,
  trimTransparentCanvas,
  addStickerBorder,
} from '../utils/backgroundRemoval';
import { SAMPLE_IMAGES } from '../utils/sampleImages';
import {
  canvasToBlob,
  saveImage,
  copyImage,
  canCopyImages,
  canShareFiles,
  slugify,
  setPngDpi,
  makePrintSafe,
  hasTransparency,
} from '../utils/exportImage';
import { saveCutoutDraft, loadCutoutDraft, clearCutoutDraft, CutoutDraft } from '../utils/draftStore';
import { Slider, Toggle, Segmented, Panel, Button, Swatches, isTouchDevice } from './ui';
import { useTween } from '../utils/useTween';

type Mode = 'ai' | 'white' | 'wand' | 'brush';
type ViewMode = 'compare' | 'cutout' | 'original';
type Backdrop = 'check-dark' | 'check-light' | 'white' | 'black';

/** Largest side we keep in memory. Phone photos get scaled to this. */
const MAX_SIDE = 4096;
/** Undo steps kept (each one is a full-size image copy). */
const MAX_HISTORY = 10;
const STICKER_SHADOW = 8;

const SAMPLES = SAMPLE_IMAGES.filter((s) => s.id !== 'civil-war');

export function ImageBackgroundRemover() {
  const [hasImage, setHasImage] = useState(false);
  const [imageName, setImageName] = useState('image');
  const [dims, setDims] = useState({ width: 0, height: 0 });
  const [wasDownscaled, setWasDownscaled] = useState(false);

  const [mode, setMode] = useState<Mode>('ai');

  // White / text extraction
  const [textBgMode, setTextBgMode] = useState<'white' | 'black'>('white');
  const [textThreshold, setTextThreshold] = useState(93);
  const [textFeather, setTextFeather] = useState(18);
  const [textMakeSolid, setTextMakeSolid] = useState(false);
  const [textRecolorOn, setTextRecolorOn] = useState(false);
  const [textRecolor, setTextRecolor] = useState('#ffffff');

  // AI
  const [aiBusy, setAiBusy] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiStatus, setAiStatus] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Wand
  const [wandColor, setWandColor] = useState({ r: 255, g: 255, b: 255 });
  const [wandTolerance, setWandTolerance] = useState(30);
  const [wandFeather, setWandFeather] = useState(4);
  const [wandContiguous, setWandContiguous] = useState(true);

  // Brush (size is in screen pixels so it feels the same on any image)
  const [brushMode, setBrushMode] = useState<'erase' | 'restore'>('erase');
  const [brushSize, setBrushSize] = useState(28);

  // Sticker
  const [sticker, setSticker] = useState(false);
  const [stickerWidth, setStickerWidth] = useState(10);
  const [stickerColor, setStickerColor] = useState('#ffffff');

  // View
  const [viewMode, setViewMode] = useState<ViewMode>('original');
  const [hasAlpha, setHasAlpha] = useState(false);
  const [printSafeEdges, setPrintSafeEdges] = useState(false);
  const [confirmClose, setConfirmClose] = useState(false);
  const [resumable, setResumable] = useState<CutoutDraft | null>(null);
  const [splitPos, setSplitPos] = useState(50);
  const [backdrop, setBackdrop] = useState<Backdrop>('check-dark');
  const [isDragging, setIsDragging] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saving, setSaving] = useState(false);
  const [scanKey, setScanKey] = useState(0);
  const [savedAt, setSavedAt] = useState(0);

  // History (kept in refs so handlers never see stale copies)
  const historyRef = useRef<ImageData[]>([]);
  const stepRef = useRef(-1);
  const [, setHistoryVersion] = useState(0);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rawFileRef = useRef<File | null>(null);
  const origCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const resultCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);
  const drawingRef = useRef(false);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const loadTokenRef = useRef(0);

  const touch = isTouchDevice();
  const stickerPad = sticker ? stickerWidth * 2 + STICKER_SHADOW : 0;
  const shownW = useTween(dims.width + stickerPad * 2);
  const shownH = useTween(dims.height + stickerPad * 2);

  /** Result + optional sticker outline: what gets exported. */
  const composeFinal = useCallback((): HTMLCanvasElement | null => {
    const res = resultCanvasRef.current;
    if (!res) return null;
    return sticker ? addStickerBorder(res, stickerWidth, stickerColor, STICKER_SHADOW) : res;
  }, [sticker, stickerWidth, stickerColor]);

  /** Draw the on-screen preview for the current view mode. */
  const renderDisplay = useCallback(() => {
    const disp = displayCanvasRef.current;
    const orig = origCanvasRef.current;
    const final = composeFinal();
    if (!disp || !orig || !final) return;

    if (disp.width !== final.width) disp.width = final.width;
    if (disp.height !== final.height) disp.height = final.height;
    const ctx = disp.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, disp.width, disp.height);

    // Where the original sits on the preview. After a crop the sizes differ,
    // so fit the original into the same box instead.
    const res = resultCanvasRef.current!;
    const pad = (final.width - res.width) / 2;
    const drawOriginal = () => {
      if (res.width === orig.width && res.height === orig.height) {
        ctx.drawImage(orig, pad, pad);
      } else {
        const s = Math.min(res.width / orig.width, res.height / orig.height);
        const w = orig.width * s;
        const h = orig.height * s;
        ctx.drawImage(orig, pad + (res.width - w) / 2, pad + (res.height - h) / 2, w, h);
      }
    };
    if (viewMode === 'original') {
      drawOriginal();
      return;
    }
    ctx.drawImage(final, 0, 0);
    if (viewMode === 'compare') {
      const splitX = Math.round((splitPos / 100) * disp.width);
      ctx.save();
      ctx.beginPath();
      ctx.rect(splitX, 0, disp.width - splitX, disp.height);
      ctx.clip();
      ctx.clearRect(0, 0, disp.width, disp.height);
      drawOriginal();
      ctx.restore();
    }
  }, [composeFinal, viewMode, splitPos]);

  useEffect(() => {
    renderDisplay();
  }, [renderDisplay, hasImage]);

  // ---------- Autosave (IndexedDB) ----------
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const imageNameRef = useRef('image');
  const scheduleDraftSave = () => {
    if (draftTimer.current) clearTimeout(draftTimer.current);
    draftTimer.current = setTimeout(async () => {
      const orig = origCanvasRef.current;
      const res = resultCanvasRef.current;
      if (!orig || !res) return;
      try {
        const [original, result] = await Promise.all([canvasToBlob(orig), canvasToBlob(res)]);
        await saveCutoutDraft({ name: imageNameRef.current, original, result, savedAt: Date.now() });
      } catch {
        /* best effort */
      }
    }, 900);
  };

  // Offer to resume the last cutout
  useEffect(() => {
    loadCutoutDraft().then((d) => d && setResumable(d));
  }, []);

  // ---------- History ----------
  const pushHistory = useCallback(() => {
    const canvas = resultCanvasRef.current;
    const ctx = canvas?.getContext('2d', { willReadFrequently: true });
    if (!canvas || !ctx) return;
    const snap = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const h = historyRef.current.slice(0, stepRef.current + 1);
    h.push(snap);
    while (h.length > MAX_HISTORY) h.shift();
    historyRef.current = h;
    stepRef.current = h.length - 1;
    setHistoryVersion((v) => v + 1);
    setHasAlpha(hasTransparency(canvas));
    scheduleDraftSave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const restoreStep = (step: number) => {
    const snap = historyRef.current[step];
    const canvas = resultCanvasRef.current;
    if (!snap || !canvas) return;
    canvas.width = snap.width;
    canvas.height = snap.height;
    canvas.getContext('2d', { willReadFrequently: true })?.putImageData(snap, 0, 0);
    stepRef.current = step;
    setDims({ width: snap.width, height: snap.height });
    setHistoryVersion((v) => v + 1);
    setHasAlpha(hasTransparency(canvas));
    scheduleDraftSave();
    renderDisplay();
  };

  const canUndo = stepRef.current > 0;
  const canRedo = stepRef.current < historyRef.current.length - 1;

  /** Put the result back to the original pixels (without recording history). */
  const resetResultToOriginal = () => {
    const orig = origCanvasRef.current;
    const res = resultCanvasRef.current;
    if (!orig || !res) return null;
    res.width = orig.width;
    res.height = orig.height;
    const ctx = res.getContext('2d', { willReadFrequently: true });
    ctx?.clearRect(0, 0, res.width, res.height);
    ctx?.drawImage(orig, 0, 0);
    setDims({ width: res.width, height: res.height });
    return res;
  };

  // ---------- Loading ----------
  const loadFromUrl = useCallback(
    (src: string, name: string, file: File | null, revoke = false) => {
      const token = ++loadTokenRef.current;
      setError(null);
      const img = new Image();
      img.onload = () => {
        if (revoke) URL.revokeObjectURL(src);
        if (token !== loadTokenRef.current) return;
        const w0 = img.naturalWidth || 1024;
        const h0 = img.naturalHeight || 1024;
        const scale = Math.min(1, MAX_SIDE / Math.max(w0, h0));
        const w = Math.max(1, Math.round(w0 * scale));
        const h = Math.max(1, Math.round(h0 * scale));

        const orig = document.createElement('canvas');
        orig.width = w;
        orig.height = h;
        orig.getContext('2d')?.drawImage(img, 0, 0, w, h);
        origCanvasRef.current = orig;

        const res = document.createElement('canvas');
        resultCanvasRef.current = res;
        resetResultToOriginal();

        rawFileRef.current = scale === 1 ? file : null;
        setWasDownscaled(scale < 1);
        historyRef.current = [];
        stepRef.current = -1;
        pushHistory();
        setImageName(name);
        imageNameRef.current = name;
        setViewMode('original');
        setSticker(false);
        setAiStatus('');
        setHasImage(true);
        // display canvas mounts after hasImage flips; effect re-renders it
        requestAnimationFrame(() => renderDisplay());
      };
      img.onerror = () => {
        if (revoke) URL.revokeObjectURL(src);
        setError(`Couldn't open "${name}". Try a PNG, JPG or WebP.`);
      };
      img.src = src;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pushHistory, renderDisplay]
  );

  const processFile = useCallback(
    (file: File) => {
      if (!file.type.startsWith('image/')) {
        setError(`"${file.name}" isn't an image. Try a PNG, JPG or WebP.`);
        return;
      }
      const name = file.name.replace(/\.[^/.]+$/, '') || 'image';
      loadFromUrl(URL.createObjectURL(file), slugify(name, 'image'), file, true);
    },
    [loadFromUrl]
  );

  // Paste from clipboard (desktop)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const f = item.getAsFile();
          if (f) {
            processFile(f);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [processFile]);

  const onFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (f) processFile(f);
    e.target.value = '';
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files?.[0];
    if (f) processFile(f);
  };

  // ---------- Tools ----------
  const runWhite = (crop: boolean) => {
    const res = resetResultToOriginal();
    if (!res) return;
    extractTextFromBackground(res, {
      mode: textBgMode,
      threshold: textThreshold,
      feather: textFeather,
      makeSolidBlack: textMakeSolid && !textRecolorOn,
      recolor: textRecolorOn ? textRecolor : undefined,
    });
    if (crop) trimInPlace(res);
    pushHistory();
    setViewMode('compare');
    renderDisplay();
  };

  const trimInPlace = (res: HTMLCanvasElement) => {
    const trimmed = trimTransparentCanvas(res);
    res.width = trimmed.width;
    res.height = trimmed.height;
    res.getContext('2d', { willReadFrequently: true })?.drawImage(trimmed, 0, 0);
    setDims({ width: trimmed.width, height: trimmed.height });
  };

  const runAi = async () => {
    const orig = origCanvasRef.current;
    if (!orig || aiBusy) return;
    setAiBusy(true);
    setAiProgress(0.02);
    setAiStatus('Loading AI engine…');
    setError(null);
    try {
      const source: Blob = rawFileRef.current ?? (await canvasToBlob(orig));
      const out = await removeBackgroundAI(source, (p, s) => {
        setAiProgress(p);
        setAiStatus(s);
      });
      const url = URL.createObjectURL(out);
      await new Promise<void>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          const res = resultCanvasRef.current;
          if (res) {
            res.width = orig.width;
            res.height = orig.height;
            const ctx = res.getContext('2d', { willReadFrequently: true });
            ctx?.clearRect(0, 0, res.width, res.height);
            ctx?.drawImage(img, 0, 0, res.width, res.height);
            setDims({ width: res.width, height: res.height });
            pushHistory();
            renderDisplay();
          }
          URL.revokeObjectURL(url);
          resolve();
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          reject(new Error('The AI result could not be opened'));
        };
        img.src = url;
      });
      setAiStatus('Done');
      setViewMode('compare');
      setScanKey((k) => k + 1);
    } catch (err) {
      console.error('AI removal error:', err);
      const msg = err instanceof Error ? err.message : 'AI cutout failed';
      setError(`${msg}. Check your connection and try again, or use Wand / Brush.`);
      setAiStatus('');
    } finally {
      setAiBusy(false);
    }
  };

  /** Map a pointer position on the preview to result-canvas pixels. */
  const toResultCoords = (clientX: number, clientY: number) => {
    const disp = displayCanvasRef.current;
    if (!disp) return null;
    const rect = disp.getBoundingClientRect();
    const scale = disp.width / rect.width;
    return {
      x: (clientX - rect.left) * scale - stickerPad,
      y: (clientY - rect.top) * (disp.height / rect.height) - stickerPad,
      scale,
    };
  };

  const applyWandAt = (x: number, y: number) => {
    const res = resultCanvasRef.current;
    if (!res) return;
    const xi = Math.round(x);
    const yi = Math.round(y);
    if (xi < 0 || yi < 0 || xi >= res.width || yi >= res.height) return;
    const p = res.getContext('2d', { willReadFrequently: true })!.getImageData(xi, yi, 1, 1).data;
    if (p[3] === 0) return; // already transparent
    const color = { r: p[0], g: p[1], b: p[2] };
    setWandColor(color);
    removeColorBackground(res, color, wandTolerance, wandFeather, wandContiguous, xi, yi);
    pushHistory();
    if (viewMode === 'original') setViewMode('compare');
    renderDisplay();
  };

  const paintAt = (x: number, y: number, radius: number) => {
    const res = resultCanvasRef.current;
    const orig = origCanvasRef.current;
    const ctx = res?.getContext('2d', { willReadFrequently: true });
    if (!res || !orig || !ctx) return;
    if (brushMode === 'restore' && (res.width !== orig.width || res.height !== orig.height)) {
      setError('Restore needs the uncropped image — undo the crop, restore, then crop again.');
      return;
    }
    // Interpolate between points so fast strokes stay continuous
    const from = lastPointRef.current ?? { x, y };
    const dist = Math.hypot(x - from.x, y - from.y);
    const steps = Math.max(1, Math.ceil(dist / (radius / 2)));
    ctx.save();
    ctx.beginPath();
    for (let i = 1; i <= steps; i++) {
      const px = from.x + ((x - from.x) * i) / steps;
      const py = from.y + ((y - from.y) * i) / steps;
      ctx.moveTo(px + radius, py);
      ctx.arc(px, py, radius, 0, Math.PI * 2);
    }
    if (brushMode === 'erase') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.fill();
    } else {
      ctx.clip();
      ctx.drawImage(orig, 0, 0, res.width, res.height);
    }
    ctx.restore();
    lastPointRef.current = { x, y };
    renderDisplay();
  };

  const onCanvasPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = toResultCoords(e.clientX, e.clientY);
    if (!pt) return;
    if (mode === 'wand') {
      applyWandAt(pt.x, pt.y);
      return;
    }
    if (mode === 'brush') {
      e.currentTarget.setPointerCapture(e.pointerId);
      drawingRef.current = true;
      lastPointRef.current = null;
      paintAt(pt.x, pt.y, (brushSize / 2) * pt.scale);
    }
  };

  const onCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (mode !== 'brush' || !drawingRef.current) return;
    const pt = toResultCoords(e.clientX, e.clientY);
    if (pt) paintAt(pt.x, pt.y, (brushSize / 2) * pt.scale);
  };

  const endStroke = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    lastPointRef.current = null;
    pushHistory();
  };

  // Split handle drag
  const onHandlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onHandlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!e.currentTarget.hasPointerCapture(e.pointerId) || !wrapRef.current) return;
    const rect = wrapRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    setSplitPos(Math.round((x / rect.width) * 100));
  };

  const pickMode = (m: Mode) => {
    setMode(m);
    if ((m === 'brush' || m === 'wand') && viewMode === 'original') setViewMode('cutout');
    if (m === 'brush') setViewMode('cutout');
  };

  const handleAutoCrop = () => {
    const res = resultCanvasRef.current;
    if (!res) return;
    trimInPlace(res);
    pushHistory();
    renderDisplay();
  };

  const handleDefringe = () => {
    const res = resultCanvasRef.current;
    if (!res) return;
    defringeCanvas(res);
    pushHistory();
    renderDisplay();
  };

  const handleReset = () => {
    if (!resetResultToOriginal()) return;
    pushHistory();
    renderDisplay();
  };

  /** Final file: transparent PNG tagged 300 dpi, optionally with hard print-safe edges. */
  const buildExport = (): HTMLCanvasElement | null => {
    const final = composeFinal();
    if (!final) return null;
    if (!printSafeEdges) return final;
    const copy = document.createElement('canvas');
    copy.width = final.width;
    copy.height = final.height;
    copy.getContext('2d')!.drawImage(final, 0, 0);
    return makePrintSafe(copy);
  };

  const handleSave = async () => {
    if (!hasAlpha) return;
    const final = buildExport();
    if (!final) return;
    setSaving(true);
    try {
      const blob = await setPngDpi(await canvasToBlob(final), 300);
      const result = await saveImage(blob, `${imageName}-transparent.png`);
      if (result !== 'cancelled') {
        setSavedAt(Date.now());
        setTimeout(() => setSavedAt(0), 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = async () => {
    const final = buildExport();
    if (!final || !hasAlpha) return;
    const ok = await copyImage(() => canvasToBlob(final));
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } else {
      setError("Copy isn't supported in this browser — use Save instead.");
    }
  };

  const closeImage = () => {
    if (hasAlpha && !confirmClose) {
      setConfirmClose(true);
      setTimeout(() => setConfirmClose(false), 3000);
      return;
    }
    setConfirmClose(false);
    clearCutoutDraft();
    setResumable(null);
    setHasAlpha(false);
    setHasImage(false);
    origCanvasRef.current = null;
    resultCanvasRef.current = null;
    historyRef.current = [];
    stepRef.current = -1;
    setError(null);
  };

  const resumeDraft = () => {
    const d = resumable;
    if (!d) return;
    const origUrl = URL.createObjectURL(d.original);
    const resUrl = URL.createObjectURL(d.result);
    loadFromUrl(origUrl, d.name, null, true);
    // once the original is in, swap the saved result back in
    const img = new Image();
    img.onload = () => {
      const wait = () => {
        const res = resultCanvasRef.current;
        if (!res || !origCanvasRef.current) return requestAnimationFrame(wait);
        res.width = img.naturalWidth;
        res.height = img.naturalHeight;
        const ctx = res.getContext('2d', { willReadFrequently: true })!;
        ctx.clearRect(0, 0, res.width, res.height);
        ctx.drawImage(img, 0, 0);
        URL.revokeObjectURL(resUrl);
        setDims({ width: res.width, height: res.height });
        pushHistory();
        setViewMode('compare');
        renderDisplay();
      };
      setTimeout(wait, 60);
    };
    img.src = resUrl;
  };

  const fileInput = (
    <input
      ref={fileInputRef}
      type="file"
      accept="image/*"
      onChange={onFileInput}
      className="hidden"
    />
  );

  // ---------- Empty state ----------
  if (!hasImage) {
    return (
      <div className="max-w-2xl mx-auto">
        {fileInput}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={onDrop}
          className={`panel p-8 sm:p-12 text-center ${
            isDragging ? 'outline-2 outline-dashed outline-readout -outline-offset-[10px]' : ''
          }`}
        >
          <div className="w-16 h-16 mx-auto well rounded-[3px] flex items-center justify-center mb-5">
            <ImagePlus className="w-7 h-7 text-readout" />
          </div>
          <h2 className="font-display text-base text-steel-50 uppercase">Remove a background</h2>
          <p className="text-sm text-steel-400 mt-1">
            Photos, products, logos or text on white. Everything stays on your device.
          </p>
          <Button variant="primary" className="mx-auto mt-6 w-full sm:w-auto" onClick={() => fileInputRef.current?.click()}>
            <Upload className="w-4 h-4" />
            {touch ? 'Choose photo' : 'Choose image'}
          </Button>
          {resumable && (
            <Button variant="secondary" className="mx-auto mt-3 w-full sm:w-auto" onClick={resumeDraft}>
              <RotateCcw className="w-4 h-4" />
              Resume "{resumable.name}"
            </Button>
          )}
          {!touch && (
            <p className="text-xs text-steel-400 mt-3">Or drop a file here, or paste with Ctrl/⌘+V</p>
          )}
          {error && (
            <p className="mt-4 text-sm text-rose-300 flex items-center justify-center gap-2">
              <AlertCircle className="w-4 h-4" />
              {error}
            </p>
          )}
        </div>

        <div className="mt-6">
          <p className="text-xs font-semibold text-steel-500 uppercase tracking-wider mb-3 text-center">
            Or try a sample
          </p>
          <div className="grid grid-cols-4 gap-3">
            {SAMPLES.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => loadFromUrl(s.dataUrl, s.id, null)}
                className="group panel panel-sm p-2 cursor-pointer hover:brightness-125"
              >
                <img src={s.dataUrl} alt="" className="w-full aspect-square object-contain rounded-[3px] bg-white" />
                <span className="block text-xs text-steel-400 group-hover:text-steel-200 mt-1.5 truncate">
                  {s.title}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ---------- Editor ----------
  const backdropClass = {
    'check-dark': 'checkerboard-dark',
    'check-light': 'checkerboard-light',
    white: 'bg-white',
    black: 'bg-steel-950',
  }[backdrop];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6 items-start">
      {fileInput}

      {/* Preview — first on mobile, right column on desktop */}
      <div className="lg:col-span-7 lg:order-2 sticky top-14 lg:top-20 z-20 space-y-3">
        <div className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 border-b border-steel-950 bg-steel-800/70">
            <div className="flex-1 min-w-[220px] max-w-xs">
              <Segmented<ViewMode>
                ariaLabel="Preview"
                value={viewMode}
                onChange={setViewMode}
                options={[
                  { value: 'compare', label: 'Compare' },
                  { value: 'cutout', label: 'Cutout' },
                  { value: 'original', label: 'Original' },
                ]}
              />
            </div>
            <div className="flex items-center gap-1.5" role="group" aria-label="Preview background">
              {(
                [
                  ['check-dark', 'checkerboard-dark', 'Dark checks'],
                  ['check-light', 'checkerboard-light', 'Light checks'],
                  ['white', 'bg-white', 'White'],
                  ['black', 'bg-steel-950', 'Black'],
                ] as [Backdrop, string, string][]
              ).map(([v, cls, label]) => (
                <button
                  key={v}
                  type="button"
                  aria-label={`${label} background`}
                  aria-pressed={backdrop === v}
                  onClick={() => setBackdrop(v)}
                  className={`w-7 h-7 sm:w-8 sm:h-8 rounded-[3px] border cursor-pointer ${cls} ${
                    backdrop === v ? 'border-readout outline outline-1 outline-offset-1 outline-readout' : 'border-steel-950'
                  }`}
                />
              ))}
            </div>
          </div>

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={onDrop}
            className={`viewport relative flex items-center justify-center p-4 sm:p-8 min-h-[170px] sm:min-h-[260px] ${backdropClass}`}
          >
            <div className="brackets" aria-hidden="true" />
            <div className="ruler-x" aria-hidden="true" />
            <div className="ruler-y" aria-hidden="true" />
            {aiBusy && <div className="scan-line scan-loop" aria-hidden="true" />}
            {!aiBusy && scanKey > 0 && <div key={scanKey} className="scan-line" aria-hidden="true" />}
            {savedAt > 0 && (
              <div key={savedAt} className="stamp absolute inset-0 z-[8] flex items-center justify-center pointer-events-none" role="status">
                <span className="font-display text-sm sm:text-base text-signal-300 uppercase border-2 border-signal-500 bg-steel-950/70 px-5 py-2.5 -rotate-6 shadow-[0_0_24px_rgba(242,58,43,0.45)]">
                  Saved
                </span>
              </div>
            )}
            <div ref={wrapRef} className="relative z-[2] inline-block max-w-full">
              <canvas
                ref={displayCanvasRef}
                onPointerDown={onCanvasPointerDown}
                onPointerMove={onCanvasPointerMove}
                onPointerUp={endStroke}
                onPointerCancel={endStroke}
                className={`block max-w-full w-auto h-auto max-h-[22vh] sm:max-h-[44vh] lg:max-h-[560px] ${
                  mode === 'brush' || mode === 'wand' ? 'cursor-crosshair' : ''
                }`}
                style={{ touchAction: mode === 'brush' ? 'none' : 'manipulation' }}
              />
              {viewMode === 'compare' && (
                <>
                  <div
                    role="slider"
                    aria-label="Compare cutout and original"
                    aria-valuenow={splitPos}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === 'ArrowLeft') setSplitPos((p) => Math.max(0, p - 5));
                      if (e.key === 'ArrowRight') setSplitPos((p) => Math.min(100, p + 5));
                    }}
                    onPointerDown={onHandlePointerDown}
                    onPointerMove={onHandlePointerMove}
                    className="absolute top-0 bottom-0 w-11 -translate-x-1/2 cursor-ew-resize z-10 flex justify-center"
                    style={{ left: `${splitPos}%`, touchAction: 'none' }}
                  >
                    <div className="w-0.5 h-full bg-white shadow-[0_0_4px_rgba(0,0,0,0.6)]" />
                    <div className="absolute top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white text-steel-900 shadow-lg flex items-center justify-center text-xs font-bold">
                      ⇆
                    </div>
                  </div>
                  <span className="absolute bottom-2 left-2 text-[11px] font-semibold bg-steel-900/80 text-white px-2 py-0.5 rounded pointer-events-none">
                    Cutout
                  </span>
                  <span className="absolute bottom-2 right-2 text-[11px] font-semibold bg-steel-900/80 text-white px-2 py-0.5 rounded pointer-events-none">
                    Original
                  </span>
                </>
              )}
            </div>
            {mode === 'brush' && (
              <span className="absolute top-2 left-1/2 -translate-x-1/2 text-xs bg-steel-900/85 text-white px-3 py-1 rounded-[2px] pointer-events-none">
                {brushMode === 'erase' ? 'Draw to erase' : 'Draw to bring back'}
              </span>
            )}
            {mode === 'wand' && (
              <span className="absolute top-2 left-1/2 -translate-x-1/2 text-xs bg-steel-900/85 text-white px-3 py-1 rounded-[2px] pointer-events-none">
                Tap a colour to remove it
              </span>
            )}
          </div>

          <div className="p-3 border-t border-steel-800 flex flex-wrap items-center gap-2">
            <Button variant="ghost" className="px-3" aria-label="Undo" onClick={() => restoreStep(stepRef.current - 1)} disabled={!canUndo}>
              <Undo2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" className="px-3" aria-label="Redo" onClick={() => restoreStep(stepRef.current + 1)} disabled={!canRedo}>
              <Redo2 className="w-4 h-4" />
            </Button>
            <Button variant="ghost" className="px-3" aria-label="Reset to original" onClick={handleReset}>
              <RotateCcw className="w-4 h-4" />
              <span className="hidden sm:inline">Reset</span>
            </Button>
            <span className="readout text-[13px] hidden md:inline">
              {shownW} × {shownH} px
              <span className="text-steel-400 ml-2">
                {(shownW / 300).toFixed(1)} × {(shownH / 300).toFixed(1)} in @300
              </span>
            </span>
            <div className="flex-1 text-right sm:hidden text-[11px] leading-tight text-steel-400">
              {!hasAlpha && 'Remove the background first'}
            </div>
            <div className="hidden sm:block flex-1" />
            {canCopyImages() && (
              <Button variant="secondary" onClick={handleCopy}>
                {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Copied' : 'Copy'}
              </Button>
            )}
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={saving || !hasAlpha}
              title={hasAlpha ? undefined : 'Remove the background first'}
              className={`flex-1 sm:flex-none ${saving ? 'busy-stripes' : ''}`}
            >
              {touch && canShareFiles() ? <Share2 className="w-4 h-4" /> : <Download className="w-4 h-4" />}
              {touch && canShareFiles() ? 'Save / Share' : 'Download'}
            </Button>
          </div>
          {!hasAlpha && (
            <p className="hidden sm:block px-3 pb-3 -mt-1 text-xs text-steel-400">
              Nothing removed yet. Use Auto, White, Wand or Brush first, then download your transparent PNG.
            </p>
          )}
        </div>
        {error && (
          <div className="p-3 rounded-[3px] bg-rose-950/50 border border-rose-800/70 text-sm text-rose-200 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span className="flex-1">{error}</span>
            <button type="button" aria-label="Dismiss" onClick={() => setError(null)} className="p-1 -m-1 cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="lg:col-span-5 lg:order-1 panel p-4 space-y-5">
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="font-semibold text-steel-200 truncate">{imageName}</span>
          <div className="flex items-center gap-1 shrink-0">
            <Button variant="ghost" className="px-3" onClick={() => fileInputRef.current?.click()}>
              <ImagePlus className="w-4 h-4" />
              New
            </Button>
            <Button
              variant={confirmClose ? 'primary' : 'ghost'}
              className="px-3"
              aria-label={confirmClose ? 'Tap again to discard this image' : 'Close image'}
              onClick={closeImage}
            >
              <X className="w-4 h-4" />
              {confirmClose && <span className="text-xs">Discard?</span>}
            </Button>
          </div>
        </div>
        {wasDownscaled && (
          <p className="text-xs text-steel-500 -mt-3">Large image scaled to {MAX_SIDE}px on the longest side.</p>
        )}

        <Segmented<Mode>
          ariaLabel="Removal method"
          value={mode}
          onChange={pickMode}
          size="lg"
          options={[
            { value: 'ai', label: (<><Sparkles className="w-4 h-4" />Auto</>) },
            { value: 'white', label: (<><Type className="w-4 h-4" />White</>) },
            { value: 'wand', label: (<><Wand2 className="w-4 h-4" />Wand</>) },
            { value: 'brush', label: (<><Paintbrush className="w-4 h-4" />Brush</>) },
          ]}
        />

        {mode === 'ai' && (
          <div key="ai" className="boot-in">
          <Panel>
            <p className="text-sm text-steel-400">
              AI finds the subject and removes everything else. Best for people, products and photos.
            </p>
            <Button variant="primary" className={`w-full ${aiBusy ? 'busy-stripes' : ''}`} onClick={runAi} disabled={aiBusy}>
              {aiBusy ? (
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <Scissors className="w-4 h-4" />
              )}
              {aiBusy ? 'Working…' : 'Remove background'}
            </Button>
            {aiBusy && (
              <div className="space-y-1.5" aria-live="polite">
                <div className="flex justify-between text-xs text-steel-400">
                  <span>{aiStatus}</span>
                  <span className="font-mono">{Math.round(aiProgress * 100)}%</span>
                </div>
                <div className="h-2 well overflow-hidden">
                  <div className="h-full bg-signal-500 shadow-[0_0_8px_rgba(242,58,43,0.7)] transition-all duration-300" style={{ width: `${Math.round(aiProgress * 100)}%` }} />
                </div>
              </div>
            )}
            <p className="text-xs text-steel-500">
              First use downloads the AI model (a large one-off download — Wi-Fi recommended). Text or a logo on white? Use{' '}
              <button type="button" className="underline text-steel-300 cursor-pointer" onClick={() => pickMode('white')}>
                White
              </button>{' '}
              for sharper letters. Bits missing? Fix them with{' '}
              <button
                type="button"
                className="underline text-steel-300 cursor-pointer"
                onClick={() => {
                  setBrushMode('restore');
                  pickMode('brush');
                }}
              >
                Brush → Restore
              </button>
              .
            </p>
          </Panel>
          </div>
        )}

        {mode === 'white' && (
          <div key="white" className="boot-in">
          <Panel>
            <p className="text-sm text-steel-400">
              For text, logos and line art on a plain background. Keeps every thin stroke.
            </p>
            <Segmented<'white' | 'black'>
              ariaLabel="Background colour"
              value={textBgMode}
              onChange={setTextBgMode}
              options={[
                { value: 'white', label: 'On white' },
                { value: 'black', label: 'On black' },
              ]}
            />
            <div className="grid grid-cols-2 gap-2">
              <Button variant="primary" onClick={() => runWhite(false)}>
                <Eraser className="w-4 h-4" />
                Remove
              </Button>
              <Button variant="secondary" onClick={() => runWhite(true)}>
                <Crop className="w-4 h-4" />
                Remove + crop
              </Button>
            </div>
            <Slider label="Strength" value={textThreshold} min={75} max={99} unit="%" onChange={setTextThreshold} hint="90–95% suits sharp text" />
            <Slider label="Edge softness" value={textFeather} min={5} max={40} unit="%" onChange={setTextFeather} />
            <Toggle
              label={textBgMode === 'white' ? 'Make text solid black' : 'Make text solid'}
              hint="Removes the grey wash from scans and photos"
              checked={textMakeSolid}
              onChange={setTextMakeSolid}
            />
            <Toggle label="Recolour text" hint="E.g. white text for dark garments" checked={textRecolorOn} onChange={setTextRecolorOn} />
            {textRecolorOn && (
              <Swatches label="Text colour" value={textRecolor} onChange={setTextRecolor} colors={['#ffffff', '#000000', '#d4af37', '#e11d48', '#2563eb']} />
            )}
            <p className="text-xs text-steel-500">Change a setting, then press Remove again.</p>
          </Panel>
          </div>
        )}

        {mode === 'wand' && (
          <div key="wand" className="boot-in">
          <Panel>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-steel-400">Tap a colour on the image to remove it.</p>
              <span
                className="w-9 h-9 rounded-[3px] border border-steel-700 shrink-0"
                style={{ backgroundColor: `rgb(${wandColor.r},${wandColor.g},${wandColor.b})` }}
                title="Last colour picked"
              />
            </div>
            <Slider label="Tolerance" value={wandTolerance} min={1} max={90} unit="%" onChange={setWandTolerance} />
            <Slider label="Edge softness" value={wandFeather} min={0} max={15} onChange={setWandFeather} />
            <Toggle label="Connected area only" hint="Off = remove that colour everywhere" checked={wandContiguous} onChange={setWandContiguous} />
          </Panel>
          </div>
        )}

        {mode === 'brush' && (
          <div key="brush" className="boot-in">
          <Panel>
            <Segmented<'erase' | 'restore'>
              ariaLabel="Brush"
              value={brushMode}
              onChange={setBrushMode}
              options={[
                { value: 'erase', label: 'Erase' },
                { value: 'restore', label: 'Restore' },
              ]}
            />
            <Slider label="Brush size" value={brushSize} min={6} max={90} unit="px" onChange={setBrushSize} />
            <p className="text-xs text-steel-500">Tip: zoom the page with two fingers for fine detail.</p>
          </Panel>
          </div>
        )}

        <Panel title="Finish">
          <div className="grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={handleAutoCrop}>
              <Crop className="w-4 h-4" />
              Crop to fit
            </Button>
            <Button variant="secondary" onClick={handleDefringe}>
              <Sparkles className="w-4 h-4" />
              Clean edges
            </Button>
          </div>
          <Toggle
            label="Print-safe edges"
            hint="No half-transparent pixels, for DTF and screen print. Leave off for web"
            checked={printSafeEdges}
            onChange={setPrintSafeEdges}
          />
          <Toggle label="Sticker outline" hint="Die-cut border around the subject" checked={sticker} onChange={setSticker} />
          {sticker && (
            <div className="space-y-3">
              <Slider label="Outline width" value={stickerWidth} min={2} max={30} unit="px" onChange={setStickerWidth} />
              <Swatches label="Outline colour" value={stickerColor} onChange={setStickerColor} colors={['#ffffff', '#000000', '#facc15', '#ef4444']} />
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
