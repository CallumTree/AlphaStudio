import React, { useId } from 'react';

/** Shared, touch-friendly controls so every tool looks and behaves the same. */

export function Slider({
  label,
  value,
  min,
  max,
  step = 1,
  unit = '',
  onChange,
  hint,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  onChange: (v: number) => void;
  hint?: string;
}) {
  const id = useId();
  return (
    <div>
      <div className="flex justify-between items-baseline text-[13px] text-neutral-300 mb-1">
        <label htmlFor={id}>{label}</label>
        <span className="font-mono text-neutral-400 tabular-nums">
          {value}
          {unit}
        </span>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full h-8 accent-indigo-500 cursor-pointer"
      />
      {hint && <p className="text-xs text-neutral-500">{hint}</p>}
    </div>
  );
}

export function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full min-h-11 flex items-center justify-between gap-3 text-left cursor-pointer"
    >
      <span>
        <span className="block text-[13px] font-semibold text-neutral-200">{label}</span>
        {hint && <span className="block text-xs text-neutral-500">{hint}</span>}
      </span>
      <span
        className={`relative shrink-0 w-11 h-6 rounded-full transition-colors ${
          checked ? 'bg-indigo-500' : 'bg-neutral-700'
        }`}
      >
        <span
          className={`absolute top-0.5 left-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
            checked ? 'translate-x-5' : ''
          }`}
        />
      </span>
    </button>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  size = 'md',
}: {
  value: T;
  options: { value: T; label: React.ReactNode }[];
  onChange: (v: T) => void;
  ariaLabel: string;
  size?: 'md' | 'lg';
}) {
  return (
    <div
      role="group"
      aria-label={ariaLabel}
      className="flex w-full bg-neutral-950 p-1 rounded-xl border border-neutral-800 gap-1"
    >
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 flex items-center justify-center gap-1.5 px-2 rounded-lg font-semibold whitespace-nowrap transition-colors cursor-pointer ${
            size === 'lg' ? 'min-h-11 text-sm' : 'min-h-10 text-[13px]'
          } ${
            value === o.value
              ? 'bg-neutral-800 text-white shadow-sm'
              : 'text-neutral-400 hover:text-neutral-200'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Panel({
  title,
  children,
  aside,
}: {
  title?: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      {title && (
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-400">{title}</h3>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

export function Button({
  variant = 'secondary',
  className = '',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }) {
  const styles = {
    primary: 'bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-600/20',
    secondary: 'bg-neutral-800 hover:bg-neutral-700 text-neutral-100 border border-neutral-700',
    ghost: 'text-neutral-300 hover:text-white hover:bg-neutral-800',
  }[variant];
  return (
    <button
      type="button"
      {...props}
      className={`min-h-11 px-4 rounded-xl text-sm font-semibold whitespace-nowrap flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${styles} ${className}`}
    />
  );
}

export function Swatches({
  value,
  colors,
  onChange,
  label,
}: {
  value: string;
  colors: string[];
  onChange: (c: string) => void;
  label: string;
}) {
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={label}>
      {colors.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={c}
          aria-pressed={value.toLowerCase() === c.toLowerCase()}
          onClick={() => onChange(c)}
          className={`w-9 h-9 rounded-lg border cursor-pointer transition-transform ${
            value.toLowerCase() === c.toLowerCase()
              ? 'ring-2 ring-indigo-400 ring-offset-2 ring-offset-neutral-900 border-transparent'
              : 'border-neutral-700'
          }`}
          style={{ backgroundColor: c }}
        />
      ))}
      <label className="relative w-9 h-9 rounded-lg border border-neutral-700 overflow-hidden cursor-pointer bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]">
        <span className="sr-only">Custom colour</span>
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="absolute inset-0 opacity-0 cursor-pointer"
        />
      </label>
    </div>
  );
}

export const isTouchDevice = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
