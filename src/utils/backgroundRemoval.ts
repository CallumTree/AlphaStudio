/**
 * AlphaStudio - Background Removal Utility
 * Supports:
 * 1. AI Cutout (@imgly/background-removal with CDN fallback)
 * 2. Magic Wand & Chroma-Key (Color-based transparent removal with tolerance & feathering)
 * 3. Manual Brush Eraser / Restore
 * 4. Transparent Edge Trimming & Defringe
 * 5. Sticker Border generation
 */

import { removeBackground as imglyRemoveBg } from '@imgly/background-removal';

// Progress callback type
export type ProgressCallback = (progress: number, status: string) => void;

/**
 * Remove background using the client-side AI model
 */
export async function removeBackgroundAI(
  imageSource: Blob | File | string,
  onProgress?: ProgressCallback
): Promise<Blob> {
  onProgress?.(0.1, 'Initializing AI neural model...');

  try {
    const blob = await imglyRemoveBg(imageSource, {
      progress: (key: string, current: number, total: number) => {
        if (total > 0) {
          const ratio = Math.min(1, current / total);
          const percent = Math.round(ratio * 100);
          const label = key.includes('fetch')
            ? `Downloading model: ${percent}%`
            : `Segmenting image: ${percent}%`;
          onProgress?.(ratio, label);
        } else {
          onProgress?.(0.5, 'Processing neural segmentation...');
        }
      },
      output: {
        format: 'image/png',
        quality: 1.0,
      },
    });

    onProgress?.(1.0, 'Background removed successfully!');
    return blob;
  } catch (err) {
    console.warn('npm @imgly/background-removal failed, trying CDN fallback...', err);
    onProgress?.(0.3, 'Retrying via high-speed CDN bundle...');

    // Fallback: Check if window.imglyRemoveBackground is loaded or inject script
    const cdnBlob = await fallbackViaCDN(imageSource, onProgress);
    return cdnBlob;
  }
}

/**
 * Fallback to CDN bundle if Vite local asset resolution has cross-origin or worker mime issues
 */
async function fallbackViaCDN(
  imageSource: Blob | File | string,
  onProgress?: ProgressCallback
): Promise<Blob> {
  // Ensure CDN script is loaded
  if (!(window as unknown as { imglyRemoveBackground?: (img: unknown) => Promise<Blob> }).imglyRemoveBackground) {
    onProgress?.(0.4, 'Loading AI engine from CDN...');
    await new Promise<void>((resolve, reject) => {
      const existing = document.getElementById('imgly-cdn-script');
      if (existing) {
        existing.addEventListener('load', () => resolve());
        existing.addEventListener('error', () => reject(new Error('CDN failed to load')));
        return;
      }
      const script = document.createElement('script');
      script.id = 'imgly-cdn-script';
      script.src = 'https://cdn.jsdelivr.net/npm/@imgly/background-removal@1.4.5/dist/bundle.js';
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Failed to load @imgly from CDN'));
      document.head.appendChild(script);
    });
  }

  const fn = (window as unknown as { imglyRemoveBackground: (img: unknown) => Promise<Blob> }).imglyRemoveBackground;
  if (!fn) throw new Error('AI Background Removal engine could not be initialized.');

  onProgress?.(0.7, 'Executing AI segmentation...');
  return await fn(imageSource);
}

/**
 * Remove background by color (Chroma-Key / Magic Wand)
 * Can be contiguous (flood fill from target pixel) or global (all matching pixels).
 */
export function removeColorBackground(
  canvas: HTMLCanvasElement,
  targetColor: { r: number; g: number; b: number },
  tolerance: number = 30, // 0 - 100
  feather: number = 2, // 0 - 10
  contiguous: boolean = false,
  seedX?: number,
  seedY?: number
): HTMLCanvasElement {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  const width = canvas.width;
  const height = canvas.height;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // Normalized tolerance in Euclidean RGB space (max distance ~441.67)
  const maxDistance = 441.67;
  const tolDist = (tolerance / 100) * maxDistance;
  const featherDist = (feather / 100) * maxDistance;

  function colorDiff(r: number, g: number, b: number) {
    const dr = r - targetColor.r;
    const dg = g - targetColor.g;
    const db = b - targetColor.b;
    return Math.sqrt(dr * dr + dg * dg + db * db);
  }

  if (!contiguous || seedX === undefined || seedY === undefined) {
    // Global color replacement
    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a === 0) continue;

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const diff = colorDiff(r, g, b);

      if (diff <= tolDist) {
        // Fully remove
        data[i + 3] = 0;
      } else if (diff <= tolDist + featherDist && featherDist > 0) {
        // Smooth feather alpha
        const alphaFactor = (diff - tolDist) / featherDist;
        data[i + 3] = Math.round(data[i + 3] * alphaFactor);
      }
    }
  } else {
    // Contiguous Flood Fill removal from clicked pixel
    const visited = new Uint8Array(width * height);
    const queue: [number, number][] = [[Math.round(seedX), Math.round(seedY)]];

    while (queue.length > 0) {
      const [x, y] = queue.pop()!;
      if (x < 0 || x >= width || y < 0 || y >= height) continue;
      const idx = y * width + x;
      if (visited[idx]) continue;
      visited[idx] = 1;

      const pIdx = idx * 4;
      const diff = colorDiff(data[pIdx], data[pIdx + 1], data[pIdx + 2]);

      if (diff <= tolDist) {
        data[pIdx + 3] = 0; // Transparent
        // Enqueue 4-neighbors
        if (x + 1 < width && !visited[idx + 1]) queue.push([x + 1, y]);
        if (x - 1 >= 0 && !visited[idx - 1]) queue.push([x - 1, y]);
        if (y + 1 < height && !visited[idx + width]) queue.push([x, y + 1]);
        if (y - 1 >= 0 && !visited[idx - width]) queue.push([x, y - 1]);
      } else if (diff <= tolDist + featherDist && featherDist > 0) {
        const alphaFactor = (diff - tolDist) / featherDist;
        data[pIdx + 3] = Math.round(data[pIdx + 3] * alphaFactor);
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Defringe algorithm to remove edge halo colors (e.g. lingering white/green edge bleed)
 */
export function defringeCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  const width = canvas.width;
  const height = canvas.height;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  // For semi-transparent edge pixels, adjust RGB based on solid neighboring colors
  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      const a = data[idx + 3];

      // Only adjust semi-transparent edges
      if (a > 20 && a < 235) {
        let neighborR = 0;
        let neighborG = 0;
        let neighborB = 0;
        let solidCount = 0;

        const neighbors = [
          ((y - 1) * width + x) * 4,
          ((y + 1) * width + x) * 4,
          (y * width + (x - 1)) * 4,
          (y * width + (x + 1)) * 4,
        ];

        for (const n of neighbors) {
          if (data[n + 3] >= 235) {
            neighborR += data[n];
            neighborG += data[n + 1];
            neighborB += data[n + 2];
            solidCount++;
          }
        }

        if (solidCount > 0) {
          data[idx] = Math.round(neighborR / solidCount);
          data[idx + 1] = Math.round(neighborG / solidCount);
          data[idx + 2] = Math.round(neighborB / solidCount);
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Crop transparent borders to fit the active pixels snugly
 */
export function trimTransparentCanvas(canvas: HTMLCanvasElement): HTMLCanvasElement {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  const width = canvas.width;
  const height = canvas.height;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  let minX = width;
  let minY = height;
  let maxX = 0;
  let maxY = 0;
  let hasPixels = false;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const a = data[(y * width + x) * 4 + 3];
      if (a > 5) {
        hasPixels = true;
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (!hasPixels) return canvas;

  // Add a small 4px breathing room padding
  const padding = 4;
  minX = Math.max(0, minX - padding);
  minY = Math.max(0, minY - padding);
  maxX = Math.min(width - 1, maxX + padding);
  maxY = Math.min(height - 1, maxY + padding);

  const trimW = maxX - minX + 1;
  const trimH = maxY - minY + 1;

  const trimmedCanvas = document.createElement('canvas');
  trimmedCanvas.width = trimW;
  trimmedCanvas.height = trimH;
  const trimCtx = trimmedCanvas.getContext('2d');
  if (!trimCtx) return canvas;

  trimCtx.drawImage(canvas, minX, minY, trimW, trimH, 0, 0, trimW, trimH);
  return trimmedCanvas;
}

/**
 * Add a sticker outline effect (thick stroke around alpha edges)
 */
export function addStickerBorder(
  sourceCanvas: HTMLCanvasElement,
  borderWidth: number = 8,
  borderColor: string = '#ffffff',
  shadowBlur: number = 8,
  shadowColor: string = 'rgba(0,0,0,0.3)'
): HTMLCanvasElement {
  const pad = borderWidth * 2 + shadowBlur;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = sourceCanvas.width + pad * 2;
  outCanvas.height = sourceCanvas.height + pad * 2;
  const ctx = outCanvas.getContext('2d');
  if (!ctx) return sourceCanvas;

  const ox = pad;
  const oy = pad;

  // Step 1: Draw silhouette repeated in a circle to create the sticker border
  const steps = 36;
  const stepAngle = (2 * Math.PI) / steps;

  // Temporary canvas with solid silhouette color
  const silCanvas = document.createElement('canvas');
  silCanvas.width = sourceCanvas.width;
  silCanvas.height = sourceCanvas.height;
  const silCtx = silCanvas.getContext('2d')!;
  silCtx.drawImage(sourceCanvas, 0, 0);
  silCtx.globalCompositeOperation = 'source-in';
  silCtx.fillStyle = borderColor;
  silCtx.fillRect(0, 0, silCanvas.width, silCanvas.height);

  // If shadow is enabled
  if (shadowBlur > 0) {
    ctx.save();
    ctx.shadowColor = shadowColor;
    ctx.shadowBlur = shadowBlur;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = shadowBlur / 2;
    // draw base outline pass for shadow
    for (let r = 1; r <= borderWidth; r += 2) {
      for (let i = 0; i < steps; i++) {
        const angle = i * stepAngle;
        const dx = ox + Math.cos(angle) * r;
        const dy = oy + Math.sin(angle) * r;
        ctx.drawImage(silCanvas, dx, dy);
      }
    }
    ctx.restore();
  }

  // Draw crisp border passes
  for (let r = 1; r <= borderWidth; r++) {
    for (let i = 0; i < steps; i++) {
      const angle = i * stepAngle;
      const dx = ox + Math.cos(angle) * r;
      const dy = oy + Math.sin(angle) * r;
      ctx.drawImage(silCanvas, dx, dy);
    }
  }

  // Draw original image on top
  ctx.drawImage(sourceCanvas, ox, oy);

  return outCanvas;
}

export interface TextExtractionOptions {
  mode: 'white' | 'black'; // remove white background or remove black background
  threshold: number; // 0 - 100 (where 90-98 means remove pure white)
  feather: number; // anti-aliasing softness preservation (0 - 50)
  makeSolidBlack?: boolean; // ensure true #000000 for text
  recolor?: string; // optional hex color to recolor the extracted text (e.g. #ffffff)
}

/**
 * High-precision typography and logo extraction from solid backgrounds (white or black).
 * Uses smooth luminance-to-alpha mapping and unmultiplied anti-aliasing de-whitening.
 * Preserves 100% of fine letter strokes (slashes, thin lines, curves) without clipping.
 */
export function extractTextFromBackground(
  canvas: HTMLCanvasElement,
  options: TextExtractionOptions
): HTMLCanvasElement {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  const width = canvas.width;
  const height = canvas.height;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  const { mode = 'white', threshold = 92, feather = 18, makeSolidBlack = false, recolor } = options;

  let recolorR = 0;
  let recolorG = 0;
  let recolorB = 0;
  let hasRecolor = false;

  if (recolor && recolor.startsWith('#')) {
    hasRecolor = true;
    const hex = recolor.replace('#', '');
    if (hex.length === 6) {
      recolorR = parseInt(hex.substring(0, 2), 16);
      recolorG = parseInt(hex.substring(2, 4), 16);
      recolorB = parseInt(hex.substring(4, 6), 16);
    }
  }

  // Pure white has lum = 255. Black text has lum = 0.
  const upperCutoff = 255 * (threshold / 100);
  const lowerCutoff = Math.max(0, upperCutoff - (feather / 100) * 255);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const currentA = data[i + 3];
    if (currentA === 0) continue;

    // Perceived luminance (Rec. 709)
    const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;

    if (mode === 'white') {
      if (lum >= upperCutoff) {
        // Pure white background -> 100% transparent
        data[i + 3] = 0;
      } else if (lum <= lowerCutoff) {
        // Solid dark letter stroke -> 100% opaque
        data[i + 3] = currentA;
        if (hasRecolor) {
          data[i] = recolorR;
          data[i + 1] = recolorG;
          data[i + 2] = recolorB;
        } else if (makeSolidBlack) {
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
        }
      } else {
        // Anti-aliased font boundary
        const t = (upperCutoff - lum) / Math.max(1, upperCutoff - lowerCutoff);
        const newAlpha = Math.round(t * currentA);
        data[i + 3] = newAlpha;

        if (hasRecolor) {
          data[i] = recolorR;
          data[i + 1] = recolorG;
          data[i + 2] = recolorB;
        } else if (makeSolidBlack) {
          data[i] = 0;
          data[i + 1] = 0;
          data[i + 2] = 0;
        } else {
          // De-whiten edge pixel: remove white background blending so no white halo remains
          const normA = newAlpha / 255;
          if (normA > 0.04) {
            data[i] = Math.max(0, Math.min(255, Math.round((r - 255 * (1 - normA)) / normA)));
            data[i + 1] = Math.max(0, Math.min(255, Math.round((g - 255 * (1 - normA)) / normA)));
            data[i + 2] = Math.max(0, Math.min(255, Math.round((b - 255 * (1 - normA)) / normA)));
          }
        }
      }
    } else {
      // mode === 'black' (e.g. white or neon text on black background)
      const blackUpper = 255 * (1 - threshold / 100);
      const blackLower = blackUpper + (feather / 100) * 255;

      if (lum <= blackUpper) {
        data[i + 3] = 0;
      } else if (lum >= blackLower) {
        data[i + 3] = currentA;
        if (hasRecolor) {
          data[i] = recolorR;
          data[i + 1] = recolorG;
          data[i + 2] = recolorB;
        }
      } else {
        const t = (lum - blackUpper) / Math.max(1, blackLower - blackUpper);
        data[i + 3] = Math.round(t * currentA);
        if (hasRecolor) {
          data[i] = recolorR;
          data[i + 1] = recolorG;
          data[i + 2] = recolorB;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

