/**
 * Keeps the cutout in progress on this device (IndexedDB), so a reload or a
 * closed tab doesn't lose work. Images are too big for localStorage.
 */
export interface CutoutDraft {
  name: string;
  original: Blob;
  result: Blob;
  savedAt: number;
}

const DB = 'alphastudio';
const STORE = 'drafts';
const KEY = 'cutout';

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') return reject(new Error('No storage'));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = fn(tx.objectStore(STORE));
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    tx.oncomplete = () => db.close();
  });
}

export const saveCutoutDraft = (d: CutoutDraft) => run('readwrite', (s) => s.put(d, KEY)).catch(() => undefined);
export const loadCutoutDraft = () => run<CutoutDraft | undefined>('readonly', (s) => s.get(KEY)).catch(() => undefined);
export const clearCutoutDraft = () => run('readwrite', (s) => s.delete(KEY)).catch(() => undefined);
