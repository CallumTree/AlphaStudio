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
