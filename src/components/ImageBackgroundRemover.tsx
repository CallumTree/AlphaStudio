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
  Layers,
  Undo2,
  Redo2,
  AlertCircle,
  Scissors,
  Flame,
  ArrowRightLeft,
  Link,
  FileImage,
  RefreshCw,
  Type,
  Zap,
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

type RemovalMode = 'text-isolator' | 'ai' | 'wand' | 'brush';

export function ImageBackgroundRemover() {
  // Current loaded image state
  const [originalImage, setOriginalImage] = useState<HTMLImageElement | null>(null);
  const [imageName, setImageName] = useState<string>('01-civil-war');
  const [imageSizeStr, setImageSizeStr] = useState<string>('');
  const [imageDimensions, setImageDimensions] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  // Selected tool engine (default to text-isolator for zero-clip typography extraction)
  const [activeEngine, setActiveEngine] = useState<RemovalMode>('text-isolator');

  // Text & Logo Isolator State (Zero-cut white background separation)
  const [textBgMode, setTextBgMode] = useState<'white' | 'black'>('white');
  const [textThreshold, setTextThreshold] = useState<number>(93);
  const [textFeather, setTextFeather] = useState<number>(18);
  const [textMakeSolidBlack, setTextMakeSolidBlack] = useState<boolean>(true);
  const [textRecolorEnabled, setTextRecolorEnabled] = useState<boolean>(false);
  const [textRecolor, setTextRecolor] = useState<string>('#ffffff');

  // AI State
  const [isAiProcessing, setIsAiProcessing] = useState(false);
  const [aiProgress, setAiProgress] = useState(0);
  const [aiStatusMessage, setAiStatusMessage] = useState('');
  const [aiError, setAiError] = useState<string | null>(null);

  // Upload state
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [imageUrlToLoad, setImageUrlToLoad] = useState('');

  // Wand / Chroma-Key State
  const [wandColor, setWandColor] = useState<{ r: number; g: number; b: number }>({
    r: 250,
    g: 204,
    b: 21,
  });
  const [wandTolerance, setWandTolerance] = useState<number>(30);
  const [wandFeather, setWandFeather] = useState<number>(4);
  const [wandContiguous, setWandContiguous] = useState<boolean>(true);
  const [lastWandClick, setLastWandClick] = useState<{ x: number; y: number } | null>(null);

  // Brush State
  const [brushMode, setBrushMode] = useState<'erase' | 'restore'>('erase');
  const [brushSize, setBrushSize] = useState<number>(24);
  const [isDrawing, setIsDrawing] = useState(false);

  // Sticker & Post processing
  const [hasStickerBorder, setHasStickerBorder] = useState(false);
  const [stickerWidth, setStickerWidth] = useState(10);
  const [stickerColor, setStickerColor] = useState('#ffffff');

  // View & Inspection State
  const [viewMode, setViewMode] = useState<'split' | 'cutout' | 'side-by-side' | 'original'>('split');
  const [splitPos, setSplitPos] = useState<number>(50); // percentage 0 - 100
  const [backdrop, setBackdrop] = useState<'check-light' | 'check-dark' | 'white' | 'black'>('check-dark');
  const [copied, setCopied] = useState(false);

  // History for Undo / Redo
  const [history, setHistory] = useState<ImageData[]>([]);
  const [historyStep, setHistoryStep] = useState<number>(-1);

  // Refs
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rawFileRef = useRef<File | Blob | null>(null);
  const resultCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingSplitRef = useRef(false);

  // Re-render the display canvas whenever sticker options change
  const renderDisplay = useCallback(() => {
    const resCanvas = resultCanvasRef.current;
    const dispCanvas = displayCanvasRef.current;
    if (!resCanvas || !dispCanvas) return;

    let finalCanvas = resCanvas;
    if (hasStickerBorder) {
      finalCanvas = addStickerBorder(resCanvas, stickerWidth, stickerColor, 8);
    }

    dispCanvas.width = finalCanvas.width;
    dispCanvas.height = finalCanvas.height;
    const ctx = dispCanvas.getContext('2d');
    if (ctx) {
      ctx.clearRect(0, 0, dispCanvas.width, dispCanvas.height);
      ctx.drawImage(finalCanvas, 0, 0);
    }
  }, [hasStickerBorder, stickerWidth, stickerColor]);

  // Load an image from URL or data URL
  const loadImage = useCallback(
    (src: string, name: string, fileSizeText?: string) => {
      setUploadError(null);
      setAiError(null);

      const img = new Image();
      // CRITICAL: Only set crossOrigin on remote HTTP/HTTPS URLs.
      // Do NOT set crossOrigin on data: or blob: URLs, which triggers browser CORS violation in sandboxed iframes.
      if (src.startsWith('http://') || src.startsWith('https://')) {
        img.crossOrigin = 'anonymous';
      }

      img.onload = () => {
        setOriginalImage(img);
        setImageName(name);
        setImageDimensions({ width: img.naturalWidth, height: img.naturalHeight });
        if (fileSizeText) setImageSizeStr(fileSizeText);
        setHasStickerBorder(false);

        // Initialize result canvas with original image
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
          setHistory([imgData]);
          setHistoryStep(0);
        }
        resultCanvasRef.current = canvas;
        renderDisplay();
      };

      img.onerror = () => {
        setUploadError(
          `Unable to open "${name}". The image could not be decoded. Please ensure it is a valid PNG, JPG, WebP, or SVG file.`
        );
      };

      img.src = src;
    },
    [renderDisplay]
  );

  // Process a File object (from file input, drag & drop, or clipboard paste)
  const processFile = useCallback(
    (file: File) => {
      if (!file) return;

      // Validate image type or extension
      const validTypes = [
        'image/png',
        'image/jpeg',
        'image/jpg',
        'image/webp',
        'image/svg+xml',
        'image/bmp',
        'image/gif',
        'image/avif',
      ];
      const isImage = file.type.startsWith('image/') || validTypes.includes(file.type);

      if (!isImage) {
        setUploadError(
          `"${file.name}" is not a recognized image. Please select a PNG, JPG, WebP, SVG, or BMP file.`
        );
        return;
      }

      setUploadError(null);
      rawFileRef.current = file;

      // Format file size
      const sizeKB = (file.size / 1024).toFixed(1);
      const sizeMB = (file.size / (1024 * 1024)).toFixed(2);
      const sizeStr = file.size > 1024 * 1024 ? `${sizeMB} MB` : `${sizeKB} KB`;

      // Read via FileReader as a base64 Data URL (immune to iframe blob URL revocation)
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target?.result as string;
        if (dataUrl) {
          const cleanName = file.name.replace(/\.[^/.]+$/, '') || 'uploaded-image';
          loadImage(dataUrl, cleanName, sizeStr);
        }
      };
      reader.onerror = () => {
        setUploadError('Failed to read the file from disk. Please try selecting the file again.');
      };
      reader.readAsDataURL(file);
    },
    [loadImage]
  );

  // Set default sample image on mount (loads user's 01 // CIVIL WAR graphic)
  useEffect(() => {
    loadImage(SAMPLE_IMAGES[0].dataUrl, '01-civil-war', 'Text on White');
  }, [loadImage]);

  // Handle Clipboard Paste (Ctrl+V / Cmd+V)
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) {
            processFile(file);
            break;
          }
        }
      }
    };
    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [processFile]);

  // Window-level drag-and-drop prevention to keep browser from opening file outside app
  useEffect(() => {
    const handleDragOver = (e: DragEvent) => {
      e.preventDefault();
    };
    const handleDrop = (e: DragEvent) => {
      e.preventDefault();
    };
    window.addEventListener('dragover', handleDragOver);
    window.addEventListener('drop', handleDrop);
    return () => {
      window.removeEventListener('dragover', handleDragOver);
      window.removeEventListener('drop', handleDrop);
    };
  }, []);

  // Save state to undo history
  const pushToHistory = (canvas: HTMLCanvasElement) => {
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const newHist = history.slice(0, historyStep + 1);
    newHist.push(imgData);
    setHistory(newHist);
    setHistoryStep(newHist.length - 1);
  };

  const handleUndo = () => {
    if (historyStep <= 0) return;
    const prevStep = historyStep - 1;
    const imgData = history[prevStep];
    const canvas = resultCanvasRef.current;
    if (canvas && imgData) {
      canvas.width = imgData.width;
      canvas.height = imgData.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx?.putImageData(imgData, 0, 0);
      setHistoryStep(prevStep);
      renderDisplay();
    }
  };

  const handleRedo = () => {
    if (historyStep >= history.length - 1) return;
    const nextStep = historyStep + 1;
    const imgData = history[nextStep];
    const canvas = resultCanvasRef.current;
    if (canvas && imgData) {
      canvas.width = imgData.width;
      canvas.height = imgData.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx?.putImageData(imgData, 0, 0);
      setHistoryStep(nextStep);
      renderDisplay();
    }
  };

  useEffect(() => {
    renderDisplay();
  }, [renderDisplay]);

  // Execute High-Precision Zero-Cut Text / Logo Extraction
  const handleExtractText = () => {
    const canvas = resultCanvasRef.current;
    if (!canvas || !originalImage) return;

    // Reset to pristine original pixels first before applying extraction
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;
    canvas.width = originalImage.naturalWidth;
    canvas.height = originalImage.naturalHeight;
    ctx.drawImage(originalImage, 0, 0);

    extractTextFromBackground(canvas, {
      mode: textBgMode,
      threshold: textThreshold,
      feather: textFeather,
      makeSolidBlack: textMakeSolidBlack && !textRecolorEnabled,
      recolor: textRecolorEnabled ? textRecolor : undefined,
    });

    pushToHistory(canvas);
    renderDisplay();
  };

  const handleExtractAndCrop = () => {
    handleExtractText();
    // Crop transparent boundaries to fit text tightly
    setTimeout(() => {
      handleAutoTrim();
    }, 40);
  };

  // Execute AI Background Removal
  const handleRunAi = async () => {
    if (!originalImage || !resultCanvasRef.current) return;
    setIsAiProcessing(true);
    setAiProgress(0.05);
    setAiStatusMessage('Loading neural background model...');
    setAiError(null);

    try {
      // Determine source to pass to AI model:
      // Prefer raw File/Blob if available, otherwise convert Data URL to Blob without network fetch
      let sourceToProcess: Blob | File | string;

      if (rawFileRef.current) {
        sourceToProcess = rawFileRef.current;
      } else if (originalImage.src.startsWith('data:')) {
        // Parse data URL directly into a Blob in memory (zero network request)
        try {
          const parts = originalImage.src.split(',');
          const mime = parts[0].match(/:(.*?);/)?.[1] || 'image/png';
          const bstr = atob(parts[1]);
          let n = bstr.length;
          const u8arr = new Uint8Array(n);
          while (n--) {
            u8arr[n] = bstr.charCodeAt(n);
          }
          sourceToProcess = new Blob([u8arr], { type: mime });
        } catch {
          sourceToProcess = originalImage.src;
        }
      } else {
        sourceToProcess = originalImage.src;
      }

      const transparentBlob = await removeBackgroundAI(sourceToProcess, (progress, status) => {
        setAiProgress(progress);
        setAiStatusMessage(status);
      });

      // Load resulting blob into resultCanvas via FileReader
      const reader = new FileReader();
      reader.onload = () => {
        const resDataUrl = reader.result as string;
        const img = new Image();
        img.onload = () => {
          const canvas = resultCanvasRef.current;
          if (canvas) {
            canvas.width = img.naturalWidth;
            canvas.height = img.naturalHeight;
            const ctx = canvas.getContext('2d', { willReadFrequently: true });
            ctx?.drawImage(img, 0, 0);
            pushToHistory(canvas);
            renderDisplay();
          }
          setIsAiProcessing(false);
          setAiStatusMessage('Done! Clean transparent cutout ready.');
        };
        img.src = resDataUrl;
      };
      reader.readAsDataURL(transparentBlob);
    } catch (err: unknown) {
      console.error('AI removal error:', err);
      setIsAiProcessing(false);
      const message = err instanceof Error ? err.message : 'AI model processing encountered an issue';
      setAiError(
        `${message}. You can also use the Magic Wand or Brush tool to remove backgrounds instantly!`
      );
    }
  };

  // Execute Magic Wand Color Removal
  const handleApplyWand = (seedX?: number, seedY?: number) => {
    const canvas = resultCanvasRef.current;
    if (!canvas) return;

    removeColorBackground(
      canvas,
      wandColor,
      wandTolerance,
      wandFeather,
      wandContiguous,
      seedX,
      seedY
    );
    pushToHistory(canvas);
    renderDisplay();
  };

  // Canvas Click (for Wand sampling or floodfill)
  const handleCanvasClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeEngine !== 'wand') return;
    const canvas = displayCanvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    // Sample color at click
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) {
      const p = ctx.getImageData(Math.round(x), Math.round(y), 1, 1).data;
      setWandColor({ r: p[0], g: p[1], b: p[2] });
      setLastWandClick({ x, y });
      handleApplyWand(x, y);
    }
  };

  // Brush drawing (Eraser / Restore)
  const handleBrushMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (activeEngine !== 'brush' || !isDrawing) return;
    const canvas = resultCanvasRef.current;
    const orig = originalImage;
    if (!canvas || !orig) return;

    const disp = displayCanvasRef.current;
    if (!disp) return;

    const rect = disp.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (e.clientX - rect.left) * scaleX;
    const y = (e.clientY - rect.top) * scaleY;

    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return;

    ctx.save();
    if (brushMode === 'erase') {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.beginPath();
      ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.globalCompositeOperation = 'source-over';
      ctx.save();
      ctx.beginPath();
      ctx.arc(x, y, brushSize / 2, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(orig, 0, 0, canvas.width, canvas.height);
      ctx.restore();
    }
    ctx.restore();
    renderDisplay();
  };

  // Auto-Trim Transparent Margins
  const handleAutoTrim = () => {
    const canvas = resultCanvasRef.current;
    if (!canvas) return;
    const trimmed = trimTransparentCanvas(canvas);
    canvas.width = trimmed.width;
    canvas.height = trimmed.height;
    const ctx = canvas.getContext('2d');
    ctx?.drawImage(trimmed, 0, 0);
    setImageDimensions({ width: trimmed.width, height: trimmed.height });
    pushToHistory(canvas);
    renderDisplay();
  };

  // Defringe Edge Cleaning
  const handleDefringe = () => {
    const canvas = resultCanvasRef.current;
    if (!canvas) return;
    defringeCanvas(canvas);
    pushToHistory(canvas);
    renderDisplay();
  };

  // Reset to original image
  const handleReset = () => {
    if (!originalImage) return;
    loadImage(originalImage.src, imageName, imageSizeStr);
  };

  // File Upload handler via native file input
  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    // Reset input value so selecting the exact same file in sequence works cleanly
    e.target.value = '';
  };

  // Load from remote URL
  const handleLoadFromUrl = () => {
    if (!imageUrlToLoad.trim()) return;
    const cleanName = 'url-image';
    loadImage(imageUrlToLoad.trim(), cleanName);
    setShowUrlInput(false);
    setImageUrlToLoad('');
  };

  // Download Transparent PNG
  const handleDownload = () => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    link.download = `${imageName}-transparent.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  // Copy PNG to Clipboard
  const handleCopy = async () => {
    const canvas = displayCanvasRef.current;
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
      console.error('Clipboard copy error', err);
    }
  };

  // Split handle dragging
  const handleSplitMouseMove = (e: React.MouseEvent) => {
    if (!isDraggingSplitRef.current || !splitContainerRef.current) return;
    const rect = splitContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(e.clientX - rect.left, rect.width));
    const pct = Math.round((x / rect.width) * 100);
    setSplitPos(pct);
  };

  // Drop handler on dropzone
  const handleDropOnZone = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  return (
    <div className="space-y-6">
      {/* Hidden real file input */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml,image/bmp,image/*"
        onChange={handleFileInputChange}
        className="hidden"
      />

      {/* Sample presets bar */}
      <div className="bg-neutral-900 border border-neutral-800 rounded-xl p-3 flex items-center justify-between gap-3 overflow-x-auto">
        <div className="flex items-center gap-2 text-xs font-semibold text-neutral-400 shrink-0">
          <Sparkles className="w-4 h-4 text-indigo-400" />
          <span>Quick Demo Presets:</span>
        </div>
        <div className="flex items-center gap-2 overflow-x-auto py-1">
          {SAMPLE_IMAGES.map((sample) => (
            <button
              key={sample.id}
              type="button"
              onClick={() => {
                rawFileRef.current = null;
                loadImage(sample.dataUrl, sample.id, 'Demo SVG');
              }}
              className="text-xs font-medium px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors whitespace-nowrap shrink-0 border border-neutral-700/60 flex items-center gap-2"
            >
              <img
                src={sample.dataUrl}
                alt={sample.title}
                className="w-4 h-4 rounded object-cover"
              />
              <span>{sample.title}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-5 bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl">
          {/* Engine Selector Tabs */}
          <div className="flex border-b border-neutral-800 bg-neutral-950/60 p-1.5 overflow-x-auto">
            <button
              type="button"
              onClick={() => setActiveEngine('text-isolator')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeEngine === 'text-isolator'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Type className="w-3.5 h-3.5 text-cyan-400" />
              <span>Text & Logos</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveEngine('ai')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeEngine === 'ai'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              <span>AI Cutout</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveEngine('wand')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeEngine === 'wand'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5 text-amber-400" />
              <span>Magic Wand</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveEngine('brush')}
              className={`flex-1 flex items-center justify-center gap-1.5 py-2 px-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap ${
                activeEngine === 'brush'
                  ? 'bg-neutral-800 text-white shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <Paintbrush className="w-3.5 h-3.5 text-emerald-400" />
              <span>Brush</span>
            </button>
          </div>

          <div className="p-5 space-y-5 max-h-[720px] overflow-y-auto">
            {/* File Upload Card */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-neutral-300">
                  Upload Image
                </label>
                <button
                  type="button"
                  onClick={() => setShowUrlInput(!showUrlInput)}
                  className="text-[11px] text-indigo-400 hover:text-indigo-300 flex items-center gap-1 font-medium"
                >
                  <Link className="w-3 h-3" />
                  <span>{showUrlInput ? 'Hide URL input' : 'Load via URL'}</span>
                </button>
              </div>

              {/* URL Load Input */}
              {showUrlInput && (
                <div className="flex gap-2 p-2 bg-neutral-950 border border-neutral-800 rounded-xl">
                  <input
                    type="url"
                    placeholder="https://example.com/image.jpg"
                    value={imageUrlToLoad}
                    onChange={(e) => setImageUrlToLoad(e.target.value)}
                    className="flex-1 bg-transparent text-xs text-neutral-200 placeholder-neutral-500 focus:outline-none px-2"
                  />
                  <button
                    type="button"
                    onClick={handleLoadFromUrl}
                    className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-semibold rounded-lg"
                  >
                    Load
                  </button>
                </div>
              )}

              {/* Interactive Drag & Drop Box with Direct Click Handler */}
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragEnter={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(true);
                }}
                onDragLeave={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setIsDragging(false);
                }}
                onDrop={handleDropOnZone}
                className={`border-2 border-dashed rounded-xl p-5 flex flex-col items-center justify-center cursor-pointer transition-all ${
                  isDragging
                    ? 'border-indigo-400 bg-indigo-950/30 ring-2 ring-indigo-500/20 scale-[1.01]'
                    : 'border-neutral-800 hover:border-indigo-500/80 bg-neutral-950/60 hover:bg-neutral-950'
                }`}
              >
                <div className="w-10 h-10 rounded-xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-neutral-300 mb-2.5">
                  <Upload className="w-5 h-5 text-indigo-400" />
                </div>
                <span className="text-xs font-bold text-neutral-200 text-center">
                  {isDragging ? 'Release to upload image' : 'Click to browse or drop an image here'}
                </span>
                <span className="text-[11px] text-neutral-500 mt-1 text-center">
                  Supports PNG, JPG, WebP, SVG, BMP · or paste with Ctrl+V
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="mt-3.5 px-4 py-1.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 border border-neutral-700 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <FileImage className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Choose Image File</span>
                </button>
              </div>

              {/* Currently Loaded File Pill */}
              {originalImage && (
                <div className="flex items-center justify-between p-2.5 bg-neutral-950 border border-neutral-800/80 rounded-xl text-xs">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <FileImage className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-semibold text-neutral-200 truncate">
                      {imageName}
                    </span>
                    <span className="text-neutral-500 text-[11px]">
                      {imageDimensions.width}×{imageDimensions.height}px
                    </span>
                    {imageSizeStr && (
                      <span className="text-neutral-500 text-[11px] font-mono">
                        ({imageSizeStr})
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="text-[11px] text-indigo-400 hover:text-indigo-300 font-semibold shrink-0 ml-2"
                  >
                    Change
                  </button>
                </div>
              )}

              {uploadError && (
                <div className="p-3 rounded-lg bg-rose-950/50 border border-rose-800/70 text-xs text-rose-300 flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                  <span>{uploadError}</span>
                </div>
              )}
            </div>

            {/* ENGINE 0: Zero-Cut Text & Logo Isolator */}
            {activeEngine === 'text-isolator' && (
              <div className="space-y-4">
                <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-3.5">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-cyan-500/10 text-cyan-400 shrink-0">
                      <Type className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-neutral-100">
                        Zero-Cut Text & Logo Separation
                      </h4>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        Extracts lettering and sharp text from solid white backgrounds with subpixel edge fidelity. Zero cut letters, zero white halos.
                      </p>
                    </div>
                  </div>

                  {/* Primary 1-Click Extraction Buttons */}
                  <div className="space-y-2 pt-1">
                    <button
                      type="button"
                      disabled={!originalImage}
                      onClick={handleExtractText}
                      className="w-full py-3 px-4 bg-gradient-to-r from-cyan-600 to-indigo-600 hover:from-cyan-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-cyan-600/20 transition-all active:scale-98 cursor-pointer"
                    >
                      <Zap className="w-4 h-4 text-amber-300" />
                      <span>Extract Text from White Background</span>
                    </button>

                    <button
                      type="button"
                      disabled={!originalImage}
                      onClick={handleExtractAndCrop}
                      className="w-full py-2.5 px-3 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-200 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                    >
                      <Crop className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Extract & Auto-Crop Text Bounds</span>
                    </button>
                  </div>

                  {/* Sensitivity & Threshold */}
                  <div className="pt-2 border-t border-neutral-900 space-y-3">
                    <div>
                      <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                        <span>White Background Threshold</span>
                        <span className="font-mono">{textThreshold}%</span>
                      </div>
                      <input
                        type="range"
                        min={75}
                        max={99}
                        value={textThreshold}
                        onChange={(e) => setTextThreshold(parseInt(e.target.value, 10))}
                        className="w-full accent-cyan-400"
                      />
                      <span className="text-[10px] text-neutral-500 mt-0.5 block">
                        90–95% is optimal for sharp black text on white
                      </span>
                    </div>

                    <div>
                      <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                        <span>Anti-Aliasing Edge Softness</span>
                        <span className="font-mono">{textFeather}%</span>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={40}
                        value={textFeather}
                        onChange={(e) => setTextFeather(parseInt(e.target.value, 10))}
                        className="w-full accent-cyan-400"
                      />
                    </div>

                    {/* Pure Black Text Toggle */}
                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <span className="text-xs font-semibold text-neutral-300 block">
                          Pure Solid Black Text (#000000)
                        </span>
                        <span className="text-[10px] text-neutral-500">
                          Ensures rich, crisp black lettering without gray wash
                        </span>
                      </div>
                      <input
                        type="checkbox"
                        checked={textMakeSolidBlack}
                        onChange={(e) => setTextMakeSolidBlack(e.target.checked)}
                        className="rounded accent-cyan-500 w-4 h-4 cursor-pointer"
                      />
                    </div>

                    {/* Recolor Option */}
                    <div className="pt-2 border-t border-neutral-900 space-y-2">
                      <div className="flex items-center justify-between">
                        <div>
                          <span className="text-xs font-semibold text-neutral-300 block">
                            Recolor Extracted Text
                          </span>
                          <span className="text-[10px] text-neutral-500">
                            Turn into white text for dark shirts, posters & videos
                          </span>
                        </div>
                        <input
                          type="checkbox"
                          checked={textRecolorEnabled}
                          onChange={(e) => setTextRecolorEnabled(e.target.checked)}
                          className="rounded accent-cyan-500 w-4 h-4 cursor-pointer"
                        />
                      </div>

                      {textRecolorEnabled && (
                        <div className="flex items-center gap-2 pt-1">
                          {[
                            { color: '#ffffff', label: 'White' },
                            { color: '#000000', label: 'Black' },
                            { color: '#f59e0b', label: 'Gold' },
                            { color: '#ef4444', label: 'Red' },
                            { color: '#06b6d4', label: 'Cyan' },
                          ].map((c) => (
                            <button
                              key={c.color}
                              type="button"
                              onClick={() => setTextRecolor(c.color)}
                              className={`w-7 h-7 rounded-lg border transition-all ${
                                textRecolor === c.color
                                  ? 'ring-2 ring-cyan-400 scale-110'
                                  : 'border-neutral-700 opacity-80'
                              }`}
                              style={{ backgroundColor: c.color }}
                              title={c.label}
                            />
                          ))}
                          <input
                            type="color"
                            value={textRecolor}
                            onChange={(e) => setTextRecolor(e.target.value)}
                            className="w-7 h-7 rounded bg-transparent border border-neutral-700 cursor-pointer ml-1"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* ENGINE 1: AI Auto Cutout */}
            {activeEngine === 'ai' && (
              <div className="space-y-4">
                <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-3">
                  <div className="flex items-start gap-3">
                    <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 shrink-0">
                      <Sparkles className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-neutral-100">
                        Neural Foreground Segmentation
                      </h4>
                      <p className="text-[11px] text-neutral-400 mt-0.5">
                        Client-side neural network detects subjects and produces ultra-clean transparent cutouts without uploading to remote servers.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={isAiProcessing || !originalImage}
                    onClick={handleRunAi}
                    className="w-full py-3 px-4 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/20 transition-all active:scale-98 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {isAiProcessing ? (
                      <>
                        <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        <span>Processing Cutout...</span>
                      </>
                    ) : (
                      <>
                        <Scissors className="w-4 h-4" />
                        <span>Remove Background with AI</span>
                      </>
                    )}
                  </button>

                  {/* Progress Indicator */}
                  {isAiProcessing && (
                    <div className="space-y-1.5 pt-1">
                      <div className="flex justify-between text-[11px] text-neutral-400 font-medium">
                        <span>{aiStatusMessage || 'Processing...'}</span>
                        <span className="font-mono">{Math.round(aiProgress * 100)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-neutral-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-500 transition-all duration-300 rounded-full"
                          style={{ width: `${Math.round(aiProgress * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {aiError && (
                    <div className="p-3 rounded-lg bg-rose-950/40 border border-rose-800/60 text-xs text-rose-300 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-400" />
                      <span>{aiError}</span>
                    </div>
                  )}

                  {/* Lettering / Detail Recovery Helper */}
                  <div className="pt-2 border-t border-neutral-900 flex items-center justify-between text-xs">
                    <span className="text-[11px] text-neutral-400">
                      Lettering or details cut off?
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveEngine('brush');
                        setBrushMode('restore');
                        setBrushSize(20);
                        setViewMode('cutout');
                      }}
                      className="text-[11px] text-emerald-400 hover:text-emerald-300 font-semibold flex items-center gap-1 bg-emerald-950/40 border border-emerald-800/60 px-2.5 py-1 rounded-lg"
                    >
                      <Paintbrush className="w-3 h-3" />
                      <span>Brush & Restore Letters</span>
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* ENGINE 2: Magic Wand & Color Keying */}
            {activeEngine === 'wand' && (
              <div className="space-y-4">
                <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-xs font-bold text-neutral-100">
                        Chroma Key & Magic Wand
                      </h4>
                      <p className="text-[11px] text-neutral-400">
                        Click on the image to sample and erase that color
                      </p>
                    </div>
                    {/* Color Swatch */}
                    <div
                      className="w-8 h-8 rounded-lg border border-neutral-700 shadow-inner"
                      style={{
                        backgroundColor: `rgb(${wandColor.r}, ${wandColor.g}, ${wandColor.b})`,
                      }}
                      title="Current sampled target color"
                    />
                  </div>

                  {/* Tolerance Slider */}
                  <div>
                    <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                      <span>Color Tolerance</span>
                      <span className="font-mono">{wandTolerance}%</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={90}
                      value={wandTolerance}
                      onChange={(e) => setWandTolerance(parseInt(e.target.value, 10))}
                      className="w-full accent-indigo-500"
                    />
                  </div>

                  {/* Feather Slider */}
                  <div>
                    <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                      <span>Edge Feathering</span>
                      <span className="font-mono">{wandFeather}px</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={15}
                      value={wandFeather}
                      onChange={(e) => setWandFeather(parseInt(e.target.value, 10))}
                      className="w-full accent-indigo-500"
                    />
                  </div>

                  {/* Contiguous Toggle */}
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <span className="text-xs font-semibold text-neutral-300 block">
                        Contiguous Only
                      </span>
                      <span className="text-[11px] text-neutral-500">
                        Only remove connected pixels from clicked point
                      </span>
                    </div>
                    <input
                      type="checkbox"
                      checked={wandContiguous}
                      onChange={(e) => setWandContiguous(e.target.checked)}
                      className="rounded accent-indigo-500 w-4 h-4 cursor-pointer"
                    />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      handleApplyWand(lastWandClick?.x, lastWandClick?.y)
                    }
                    className="w-full py-2.5 bg-neutral-800 hover:bg-neutral-700 text-neutral-200 rounded-xl text-xs font-bold transition-colors flex items-center justify-center gap-2"
                  >
                    <Wand2 className="w-3.5 h-3.5 text-amber-400" />
                    <span>Re-apply Magic Wand</span>
                  </button>
                </div>
              </div>
            )}

            {/* ENGINE 3: Manual Brush Eraser / Restore */}
            {activeEngine === 'brush' && (
              <div className="space-y-4">
                <div className="bg-neutral-950 p-4 rounded-xl border border-neutral-800 space-y-3.5">
                  <div>
                    <h4 className="text-xs font-bold text-neutral-100">
                      Precision Touch-up Brush
                    </h4>
                    <p className="text-[11px] text-neutral-400">
                      Draw directly on preview canvas to erase or restore pixels
                    </p>
                  </div>

                  {/* Erase vs Restore Toggle */}
                  <div className="flex bg-neutral-900 p-1 rounded-lg border border-neutral-800">
                    <button
                      type="button"
                      onClick={() => setBrushMode('erase')}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                        brushMode === 'erase'
                          ? 'bg-rose-600 text-white shadow-sm'
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      Eraser Brush
                    </button>
                    <button
                      type="button"
                      onClick={() => setBrushMode('restore')}
                      className={`flex-1 py-1.5 text-xs font-semibold rounded-md transition-all ${
                        brushMode === 'restore'
                          ? 'bg-emerald-600 text-white shadow-sm'
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      Restore Brush
                    </button>
                  </div>

                  {/* Brush Size */}
                  <div>
                    <div className="flex justify-between text-xs font-medium text-neutral-400 mb-1">
                      <span>Brush Size</span>
                      <span className="font-mono">{brushSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={4}
                      max={120}
                      value={brushSize}
                      onChange={(e) => setBrushSize(parseInt(e.target.value, 10))}
                      className="w-full accent-indigo-500"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Post-Processing Tools (Trimming, Defringe, Sticker Border) */}
            <div className="space-y-3 pt-2 border-t border-neutral-800">
              <label className="block text-xs font-bold text-neutral-300">
                Enhancement Tools
              </label>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={handleAutoTrim}
                  className="p-2.5 bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                  title="Crop out empty transparent padding surrounding the subject"
                >
                  <Crop className="w-3.5 h-3.5 text-indigo-400" />
                  <span>Auto-Crop Edges</span>
                </button>
                <button
                  type="button"
                  onClick={handleDefringe}
                  className="p-2.5 bg-neutral-950 hover:bg-neutral-800 text-neutral-300 border border-neutral-800 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                  title="Clean halo color fringing from transparent borders"
                >
                  <Flame className="w-3.5 h-3.5 text-amber-400" />
                  <span>Defringe Halo</span>
                </button>
              </div>

              {/* Sticker Border Effect */}
              <div className="bg-neutral-950 p-3.5 rounded-xl border border-neutral-800 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-xs font-bold text-neutral-200 block">
                      Sticker Outline Border
                    </span>
                    <span className="text-[11px] text-neutral-400">
                      Add crisp die-cut border around subject
                    </span>
                  </div>
                  <input
                    type="checkbox"
                    checked={hasStickerBorder}
                    onChange={(e) => setHasStickerBorder(e.target.checked)}
                    className="rounded accent-indigo-500 w-4 h-4 cursor-pointer"
                  />
                </div>

                {hasStickerBorder && (
                  <div className="grid grid-cols-2 gap-3 pt-1">
                    <div>
                      <div className="flex justify-between text-xs text-neutral-400 mb-1">
                        <span>Width</span>
                        <span className="font-mono">{stickerWidth}px</span>
                      </div>
                      <input
                        type="range"
                        min={2}
                        max={30}
                        value={stickerWidth}
                        onChange={(e) => setStickerWidth(parseInt(e.target.value, 10))}
                        className="w-full accent-indigo-500"
                      />
                    </div>
                    <div>
                      <span className="text-xs text-neutral-400 block mb-1">
                        Color
                      </span>
                      <input
                        type="color"
                        value={stickerColor}
                        onChange={(e) => setStickerColor(e.target.value)}
                        className="w-full h-8 rounded cursor-pointer bg-transparent border border-neutral-800"
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Preview & Inspection Column */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl overflow-hidden shadow-xl flex flex-col">
            {/* Top Preview Toolbar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-800 bg-neutral-950/70 text-xs">
              {/* View Mode Tabs */}
              <div className="flex items-center gap-1 bg-neutral-900 p-1 rounded-lg border border-neutral-800">
                <button
                  type="button"
                  onClick={() => setViewMode('split')}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                    viewMode === 'split'
                      ? 'bg-neutral-800 text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  <ArrowRightLeft className="w-3 h-3" />
                  <span>Split Slider</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cutout')}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                    viewMode === 'cutout'
                      ? 'bg-neutral-800 text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  Cutout Only
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('original')}
                  className={`px-2.5 py-1 rounded text-xs font-semibold transition-colors ${
                    viewMode === 'original'
                      ? 'bg-neutral-800 text-white'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  Original
                </button>
              </div>

              {/* Backdrop switcher to verify transparency */}
              <div className="flex items-center gap-1.5">
                <span className="text-neutral-500 text-[11px] mr-1 hidden sm:inline">
                  Backdrop:
                </span>
                <button
                  type="button"
                  title="Dark Checkerboard"
                  onClick={() => setBackdrop('check-dark')}
                  className={`w-6 h-6 rounded-md border checkerboard-dark transition-all ${
                    backdrop === 'check-dark'
                      ? 'ring-2 ring-indigo-500 border-white'
                      : 'border-neutral-700 opacity-70 hover:opacity-100'
                  }`}
                />
                <button
                  type="button"
                  title="Light Checkerboard"
                  onClick={() => setBackdrop('check-light')}
                  className={`w-6 h-6 rounded-md border checkerboard-light transition-all ${
                    backdrop === 'check-light'
                      ? 'ring-2 ring-indigo-500 border-white'
                      : 'border-neutral-700 opacity-70 hover:opacity-100'
                  }`}
                />
                <button
                  type="button"
                  title="Solid White Backdrop"
                  onClick={() => setBackdrop('white')}
                  className={`w-6 h-6 rounded-md border bg-white transition-all ${
                    backdrop === 'white'
                      ? 'ring-2 ring-indigo-500 border-neutral-400'
                      : 'border-neutral-700 opacity-70 hover:opacity-100'
                  }`}
                />
                <button
                  type="button"
                  title="Solid Black Backdrop"
                  onClick={() => setBackdrop('black')}
                  className={`w-6 h-6 rounded-md border bg-neutral-950 transition-all ${
                    backdrop === 'black'
                      ? 'ring-2 ring-indigo-500 border-neutral-500'
                      : 'border-neutral-700 opacity-70 hover:opacity-100'
                  }`}
                />
              </div>
            </div>

            {/* Canvas Viewport (Supports Dropping Image Directly onto it) */}
            <div
              ref={splitContainerRef}
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const file = e.dataTransfer.files?.[0];
                if (file) processFile(file);
              }}
              onMouseMove={handleSplitMouseMove}
              onMouseUp={() => {
                isDraggingSplitRef.current = false;
                setIsDrawing(false);
              }}
              onMouseLeave={() => {
                isDraggingSplitRef.current = false;
                setIsDrawing(false);
              }}
              className={`relative min-h-[420px] max-h-[560px] p-6 flex items-center justify-center overflow-hidden select-none ${
                backdrop === 'check-light'
                  ? 'checkerboard-light'
                  : backdrop === 'check-dark'
                  ? 'checkerboard-dark'
                  : backdrop === 'white'
                  ? 'bg-white'
                  : 'bg-neutral-950'
              }`}
            >
              {/* Split view mode container */}
              {viewMode === 'split' && originalImage && (
                <div className="relative max-w-full max-h-[480px] flex items-center justify-center">
                  {/* Background: Original Image */}
                  <img
                    src={originalImage.src}
                    alt="Original"
                    className="max-w-full max-h-[480px] h-auto object-contain pointer-events-none select-none rounded shadow-sm"
                  />

                  {/* Foreground: Cutout with clip-path based on split slider */}
                  <div
                    className="absolute inset-0 overflow-hidden flex items-center justify-center pointer-events-none"
                    style={{
                      clipPath: `polygon(0 0, ${splitPos}% 0, ${splitPos}% 100%, 0 100%)`,
                    }}
                  >
                    <canvas
                      ref={displayCanvasRef}
                      className="max-w-full max-h-[480px] h-auto object-contain pointer-events-auto"
                      onClick={handleCanvasClick}
                      onMouseDown={() => setIsDrawing(true)}
                      onMouseMove={handleBrushMove}
                    />
                  </div>

                  {/* Split divider line & handle */}
                  <div
                    className="absolute top-0 bottom-0 w-0.5 bg-white cursor-ew-resize z-20 shadow-md"
                    style={{ left: `${splitPos}%` }}
                    onMouseDown={(e) => {
                      e.preventDefault();
                      isDraggingSplitRef.current = true;
                    }}
                  >
                    <div className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-7 h-7 bg-white text-neutral-900 rounded-full shadow-lg flex items-center justify-center text-[10px] font-bold border border-neutral-300">
                      <ArrowRightLeft className="w-3.5 h-3.5" />
                    </div>
                  </div>

                  {/* Badges for side labels */}
                  <div className="absolute bottom-3 left-3 bg-neutral-900/80 backdrop-blur text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow pointer-events-none">
                    Transparent Cutout
                  </div>
                  <div className="absolute bottom-3 right-3 bg-neutral-900/80 backdrop-blur text-white text-[10px] font-semibold px-2 py-0.5 rounded shadow pointer-events-none">
                    Original
                  </div>
                </div>
              )}

              {/* Cutout only view */}
              {viewMode === 'cutout' && (
                <canvas
                  ref={displayCanvasRef}
                  className="max-w-full max-h-[480px] h-auto object-contain cursor-crosshair drop-shadow-sm select-none"
                  onClick={handleCanvasClick}
                  onMouseDown={() => setIsDrawing(true)}
                  onMouseMove={handleBrushMove}
                />
              )}

              {/* Original only view */}
              {viewMode === 'original' && originalImage && (
                <img
                  src={originalImage.src}
                  alt="Original"
                  className="max-w-full max-h-[480px] h-auto object-contain select-none"
                />
              )}
            </div>

            {/* Bottom Action & History Bar */}
            <div className="p-4 bg-neutral-950 border-t border-neutral-800 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleUndo}
                  disabled={historyStep <= 0}
                  className="p-2 text-neutral-400 hover:text-white disabled:opacity-30 disabled:hover:text-neutral-400 bg-neutral-900 border border-neutral-800 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                  title="Undo last change"
                >
                  <Undo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRedo}
                  disabled={historyStep >= history.length - 1}
                  className="p-2 text-neutral-400 hover:text-white disabled:opacity-30 disabled:hover:text-neutral-400 bg-neutral-900 border border-neutral-800 rounded-lg transition-colors cursor-pointer disabled:cursor-not-allowed"
                  title="Redo change"
                >
                  <Redo2 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-3 py-2 text-xs font-semibold text-neutral-400 hover:text-neutral-200 bg-neutral-900 border border-neutral-800 rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>

                <div className="text-xs text-neutral-500 font-mono hidden sm:inline ml-2">
                  {imageDimensions.width} × {imageDimensions.height} px
                </div>
              </div>

              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="px-4 py-2.5 text-xs font-semibold text-neutral-200 hover:text-white bg-neutral-900 hover:bg-neutral-800 border border-neutral-700/80 rounded-xl transition-all flex items-center gap-2 active:scale-95"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span className="text-emerald-400">Copied Cutout!</span>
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
                  className="px-5 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-lg shadow-indigo-600/25 transition-all flex items-center gap-2 active:scale-95"
                >
                  <Download className="w-4 h-4" />
                  <span>Download Cutout PNG</span>
                </button>
              </div>
            </div>
          </div>

          {/* Quick Guidance Info */}
          <div className="p-3.5 rounded-xl bg-neutral-900/60 border border-neutral-800/80 text-xs text-neutral-400 flex items-start gap-3">
            <span className="text-indigo-400 font-bold">Fast Upload:</span>
            <span>
              You can click <strong>Choose Image File</strong>, drag any photo straight onto the canvas, or press <strong>Ctrl+V / Cmd+V</strong> after copying any picture.
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
