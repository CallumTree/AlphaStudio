/**
 * Export helpers: save / share / copy a canvas or blob as PNG.
 * On phones the native share sheet is used (gives "Save Image" / "Save to Photos"),
 * elsewhere it falls back to a normal file download.
 */

export function canvasToBlob(canvas: HTMLCanvasElement, type = 'image/png'): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Export failed — image too large for this device.'))), type);
  });
}

export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function canShareFiles(): boolean {
  if (typeof navigator === 'undefined' || !navigator.canShare) return false;
  try {
    const probe = new File([new Blob(['x'], { type: 'image/png' })], 'probe.png', { type: 'image/png' });
    return navigator.canShare({ files: [probe] });
  } catch {
    return false;
  }
}

/** Share sheet on mobile, download elsewhere. Resolves to what happened. */
export async function saveImage(blob: Blob, filename: string): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const isTouch = window.matchMedia?.('(pointer: coarse)').matches;
  if (isTouch && canShareFiles()) {
    const file = new File([blob], filename, { type: blob.type || 'image/png' });
    try {
      await navigator.share({ files: [file] });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'cancelled';
      // fall through to download
    }
  }
  downloadBlob(blob, filename);
  return 'downloaded';
}

/** Copy PNG to clipboard. Uses a promise-based ClipboardItem so Safari accepts it. */
export async function copyImage(getBlob: () => Promise<Blob>): Promise<boolean> {
  try {
    if (!navigator.clipboard || typeof ClipboardItem === 'undefined') return false;
    await navigator.clipboard.write([new ClipboardItem({ 'image/png': getBlob() })]);
    return true;
  } catch (err) {
    console.error('Clipboard copy failed', err);
    return false;
  }
}

export function canCopyImages(): boolean {
  return (
    typeof navigator !== 'undefined' &&
    !!navigator.clipboard?.write &&
    typeof ClipboardItem !== 'undefined' &&
    !window.matchMedia?.('(pointer: coarse)').matches
  );
}

/** Make a safe file name from user text. */
export function slugify(text: string, fallback = 'alphastudio'): string {
  const s = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
  return s || fallback;
}

// ---------------------------------------------------------------------------
// Print helpers
// ---------------------------------------------------------------------------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) c = CRC_TABLE[(c ^ bytes[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

/**
 * Write the resolution into a PNG (pHYs chunk) so Photoshop, RIP software and
 * print shops open it at the right physical size instead of assuming 72 dpi.
 */
export async function setPngDpi(blob: Blob, dpi: number): Promise<Blob> {
  const src = new Uint8Array(await blob.arrayBuffer());
  const sig = [137, 80, 78, 71, 13, 10, 26, 10];
  if (src.length < 33 || sig.some((b, i) => src[i] !== b)) return blob;

  const ppm = Math.round(dpi / 0.0254);
  const chunk = new Uint8Array(21);
  const dv = new DataView(chunk.buffer);
  dv.setUint32(0, 9);
  chunk.set([0x70, 0x48, 0x59, 0x73], 4); // "pHYs"
  dv.setUint32(8, ppm);
  dv.setUint32(12, ppm);
  chunk[16] = 1; // unit: metre
  dv.setUint32(17, crc32(chunk.subarray(4, 17)));

  // copy chunks, dropping any existing pHYs, inserting ours after IHDR
  const parts: Uint8Array[] = [src.subarray(0, 8)];
  let off = 8;
  while (off + 8 <= src.length) {
    const len = new DataView(src.buffer, src.byteOffset + off, 4).getUint32(0);
    const type = String.fromCharCode(src[off + 4], src[off + 5], src[off + 6], src[off + 7]);
    const end = off + 12 + len;
    if (type !== 'pHYs') parts.push(src.subarray(off, end));
    if (type === 'IHDR') parts.push(chunk);
    off = end;
  }
  return new Blob(parts as BlobPart[], { type: 'image/png' });
}

/** Bounding box of every pixel that isn't fully transparent. */
export function alphaBounds(canvas: HTMLCanvasElement): { x: number; y: number; w: number; h: number } | null {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !canvas.width || !canvas.height) return null;
  const { width: W, height: H } = canvas;
  const d = ctx.getImageData(0, 0, W, H).data;
  let minX = W, minY = H, maxX = -1, maxY = -1;
  for (let y = 0; y < H; y++) {
    const row = y * W * 4;
    for (let x = 0; x < W; x++) {
      if (d[row + x * 4 + 3] > 0) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }
  if (maxX < 0) return null;
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 };
}

/** True when at least one pixel is (partly) transparent. */
export function hasTransparency(canvas: HTMLCanvasElement): boolean {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx || !canvas.width || !canvas.height) return false;
  const d = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) return true;
  return false;
}

/**
 * Print-safe pixels for DTF / DTG / screen print.
 * Half-transparent pixels print as haze or halos, so every pixel becomes either
 * solid or empty: mostly-solid pixels go solid, and soft areas (shadows, glows,
 * fades) become round halftone dots, about 50 lines per inch at 300 dpi.
 */
export function makePrintSafe(canvas: HTMLCanvasElement, cell = 6): HTMLCanvasElement {
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return canvas;
  const { width: W, height: H } = canvas;
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  const SQ = Math.SQRT1_2;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = (y * W + x) * 4 + 3;
      const a = d[p];
      if (a === 0 || a === 255) continue;
      if (a >= 160) {
        d[p] = 255;
        continue;
      }
      // 45° screen, round dots sized by coverage
      const u = (x + y) * SQ;
      const v = (x - y) * SQ;
      const cu = (((u % cell) + cell) % cell) - cell / 2;
      const cv = (((v % cell) + cell) % cell) - cell / 2;
      const r = cell * Math.sqrt(a / 255 / Math.PI);
      d[p] = cu * cu + cv * cv <= r * r ? 255 : 0;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}
