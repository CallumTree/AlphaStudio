/**
 * High-Precision Mathematical White Background Remover for Text & Graphics
 * 
 * Specifically designed to separate text from white backgrounds with zero cutting:
 * Uses Porter-Duff alpha reconstruction to perfectly preserve every anti-aliased subpixel curve,
 * diagonal slash, and narrow stem.
 */

export interface WhiteRemovalOptions {
  whiteThreshold: number; // 220 to 255 (default 245) - pixels brighter than this are 100% transparent
  blackThreshold: number; // 0 to 180 (default 80) - pixels darker than this are 100% solid text
  textColorMode: 'solid-black' | 'original' | 'invert-white' | 'custom';
  customColor?: string; // hex color if custom
}

export function removeWhiteFromCanvas(
  sourceImage: HTMLImageElement | HTMLCanvasElement,
  options: WhiteRemovalOptions
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = sourceImage.width || (sourceImage as HTMLImageElement).naturalWidth;
  canvas.height = sourceImage.height || (sourceImage as HTMLImageElement).naturalHeight;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  // Draw source image
  ctx.drawImage(sourceImage, 0, 0);

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;

  const {
    whiteThreshold = 245,
    blackThreshold = 80,
    textColorMode = 'solid-black',
    customColor = '#ffffff',
  } = options;

  let customR = 255, customG = 255, customB = 255;
  if (textColorMode === 'custom' && customColor.startsWith('#')) {
    const hex = customColor.replace('#', '');
    if (hex.length === 6) {
      customR = parseInt(hex.substring(0, 2), 16);
      customG = parseInt(hex.substring(2, 4), 16);
      customB = parseInt(hex.substring(4, 6), 16);
    }
  }

  const whiteT = Math.max(100, Math.min(255, whiteThreshold));
  const blackT = Math.max(0, Math.min(whiteT - 5, blackThreshold));
  const range = whiteT - blackT;

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    // Minimum channel luminance for white detection
    // In white (255,255,255), all channels are high.
    // In black/dark text, channels are low.
    const minChannel = Math.min(r, g, b);
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const brightness = Math.max(minChannel, lum);

    if (brightness >= whiteT) {
      // 100% White background -> Fully hollow / transparent
      data[i + 3] = 0;
    } else if (brightness <= blackT) {
      // 100% Text body -> Fully opaque solid
      data[i + 3] = 255;

      if (textColorMode === 'solid-black') {
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
      } else if (textColorMode === 'invert-white') {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
      } else if (textColorMode === 'custom') {
        data[i] = customR;
        data[i + 1] = customG;
        data[i + 2] = customB;
      }
    } else {
      // Anti-aliased text edge: smooth mathematical transition
      // Preserves font curves, slashes, and narrow stems without jagged cutouts
      const t = (whiteT - brightness) / range; // 0 at whiteT, 1 at blackT
      const alpha = Math.round(t * 255);
      data[i + 3] = alpha;

      if (textColorMode === 'solid-black') {
        data[i] = 0;
        data[i + 1] = 0;
        data[i + 2] = 0;
      } else if (textColorMode === 'invert-white') {
        data[i] = 255;
        data[i + 1] = 255;
        data[i + 2] = 255;
      } else if (textColorMode === 'custom') {
        data[i] = customR;
        data[i + 1] = customG;
        data[i + 2] = customB;
      } else {
        // Original color: de-whiten blended edge
        const normA = alpha / 255;
        if (normA > 0.05) {
          data[i] = Math.max(0, Math.min(255, Math.round((r - 255 * (1 - normA)) / normA)));
          data[i + 1] = Math.max(0, Math.min(255, Math.round((g - 255 * (1 - normA)) / normA)));
          data[i + 2] = Math.max(0, Math.min(255, Math.round((b - 255 * (1 - normA)) / normA)));
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

/**
 * Automatically crop transparent empty border space down to text content with safety padding
 */
export function cropToTextBounds(
  canvas: HTMLCanvasElement,
  padding: number = 24
): HTMLCanvasElement {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;

  const width = canvas.width;
  const height = canvas.height;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = data[(y * width + x) * 4 + 3];
      if (alpha > 10) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  // If no text found or entire canvas is solid
  if (maxX === -1 || maxY === -1) return canvas;

  const pad = Math.max(4, padding);
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(width - cropX, maxX - minX + 1 + pad * 2);
  const cropH = Math.min(height - cropY, maxY - minY + 1 + pad * 2);

  const cropped = document.createElement('canvas');
  cropped.width = cropW;
  cropped.height = cropH;

  const croppedCtx = cropped.getContext('2d');
  if (!croppedCtx) return canvas;

  croppedCtx.drawImage(canvas, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);
  return cropped;
}
