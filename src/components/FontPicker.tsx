import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, Search, X, Check } from 'lucide-react';
import { FONTS, FONT_CATEGORIES, FontCategory, FontDef, ensureFont, getFont } from '../utils/fonts';

/** One row; loads its font only when it scrolls into view. */
function FontRow({ font, selected, sample, onPick }: { font: FontDef; selected: boolean; sample: string; onPick: () => void }) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          io.disconnect();
          ensureFont(font.name, font.w[0]).then(() => setReady(true));
        }
      },
      { rootMargin: '200px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [font]);

  return (
    <button
      ref={ref}
      type="button"
      onClick={onPick}
      aria-pressed={selected}
      className={`w-full min-h-16 px-4 py-2 flex items-center justify-between gap-3 text-left border-b border-neutral-800/70 cursor-pointer transition-colors ${
        selected ? 'bg-indigo-500/10' : 'hover:bg-neutral-800/60'
      }`}
    >
      <span className="min-w-0">
        <span
          className={`block text-2xl leading-tight truncate text-neutral-100 transition-opacity ${ready ? 'opacity-100' : 'opacity-40'}`}
          style={{ fontFamily: `"${font.name}", system-ui`, fontWeight: Number(font.w[font.w.length > 2 ? font.w.length - 2 : 0]) }}
        >
          {sample || font.name}
        </span>
        <span className="block text-xs text-neutral-500 mt-0.5">
          {font.name}
          {font.w.length > 1 && ` · ${font.w.length} weights`}
        </span>
      </span>
      {selected && <Check className="w-5 h-5 text-indigo-400 shrink-0" />}
    </button>
  );
}

export function FontPicker({ value, onChange, sampleText }: { value: string; onChange: (font: string) => void; sampleText: string }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cat, setCat] = useState<FontCategory | 'all'>(getFont(value)?.cat ?? 'sans');
  const [useSample, setUseSample] = useState(true);
  const searchRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setCat(getFont(value)?.cat ?? 'sans');
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    ensureFont(value);
  }, [value]);

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (q) return FONTS.filter((f) => f.name.toLowerCase().includes(q));
    return cat === 'all' ? FONTS : FONTS.filter((f) => f.cat === cat);
  }, [query, cat]);

  const sample = useSample ? sampleText.split('\n')[0].slice(0, 24) : '';

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className="w-full min-h-11 bg-neutral-950 border border-neutral-800 rounded-xl px-3 flex items-center justify-between gap-2 text-left cursor-pointer hover:border-neutral-600"
      >
        <span className="text-base truncate text-neutral-100" style={{ fontFamily: `"${value}", system-ui` }}>
          {value}
        </span>
        <ChevronDown className="w-4 h-4 text-neutral-400 shrink-0" />
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70" onClick={() => setOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Choose a font"
            onClick={(e) => e.stopPropagation()}
            className="w-full sm:max-w-lg h-[88vh] sm:h-[80vh] bg-neutral-900 border border-neutral-800 rounded-t-3xl sm:rounded-3xl flex flex-col overflow-hidden"
          >
            <div className="p-3 space-y-3 border-b border-neutral-800">
              <div className="flex items-center gap-2">
                <div className="flex-1 flex items-center gap-2 bg-neutral-950 border border-neutral-800 rounded-xl px-3 min-h-11">
                  <Search className="w-4 h-4 text-neutral-500" />
                  <input
                    ref={searchRef}
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={`Search ${FONTS.length} fonts`}
                    aria-label="Search fonts"
                    className="flex-1 bg-transparent text-base text-neutral-100 placeholder-neutral-500 focus:outline-none"
                  />
                  {query && (
                    <button type="button" aria-label="Clear search" onClick={() => setQuery('')} className="p-1 cursor-pointer">
                      <X className="w-4 h-4 text-neutral-400" />
                    </button>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Close"
                  onClick={() => setOpen(false)}
                  className="w-11 h-11 rounded-xl flex items-center justify-center text-neutral-300 hover:bg-neutral-800 cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              {!query && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-3 px-3">
                  {[{ id: 'all' as const, label: 'All' }, ...FONT_CATEGORIES].map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      aria-pressed={cat === c.id}
                      onClick={() => setCat(c.id)}
                      className={`shrink-0 min-h-9 px-3.5 rounded-full text-sm font-semibold border cursor-pointer ${
                        cat === c.id ? 'bg-white text-neutral-950 border-white' : 'bg-neutral-950 text-neutral-300 border-neutral-800'
                      }`}
                    >
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
              <label className="flex items-center gap-2 text-xs text-neutral-400 cursor-pointer">
                <input type="checkbox" checked={useSample} onChange={(e) => setUseSample(e.target.checked)} className="w-4 h-4 accent-indigo-500" />
                Preview with my text
              </label>
            </div>
            <div className="flex-1 overflow-y-auto overscroll-contain">
              {list.map((f) => (
                <FontRow
                  key={f.name}
                  font={f}
                  sample={sample}
                  selected={f.name === value}
                  onPick={() => {
                    onChange(f.name);
                    setOpen(false);
                  }}
                />
              ))}
              {list.length === 0 && <p className="p-6 text-center text-sm text-neutral-500">No fonts match "{query}"</p>}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
