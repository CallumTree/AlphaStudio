import React, { useId } from 'react';

/**
 * Shared controls styled as 90s workstation hardware:
 * bevelled steel keys, recessed wells, lit red indicators, cyan readouts.
 */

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
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex justify-between items-baseline text-[13px] text-steel-200 mb-1.5">
        <label htmlFor={id}>{label}</label>
        <span className="readout text-sm">
          {value}
          {unit}
        </span>
      </div>
      <div className="relative h-8 flex items-center">
        <div className="absolute inset-x-0 h-2 well">
          <div className="h-full bg-signal-600/80 shadow-[0_0_8px_rgba(242,58,43,0.5)]" style={{ width: `${pct}%` }} />
        </div>
        <input
          id={id}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => onChange(Number(e.target.value))}
          className="hw-range relative w-full h-8 cursor-pointer"
        />
      </div>
      {hint && <p className="text-xs text-steel-400 mt-0.5">{hint}</p>}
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
      className="w-full min-h-11 flex items-center justify-between gap-3 text-left cursor-pointer group"
    >
      <span>
        <span className="block text-[14px] font-semibold text-steel-100">{label}</span>
        {hint && <span className="block text-xs text-steel-400">{hint}</span>}
      </span>
      {/* rocker switch with a status lamp */}
      <span className="flex items-center gap-2 shrink-0">
        <span
          className={`w-2 h-2 rounded-full transition-colors ${
            checked ? 'lamp-on bg-signal-500 shadow-[0_0_8px_2px_rgba(242,58,43,0.7)]' : 'bg-steel-700'
          }`}
        />
        <span className="relative w-12 h-7 well rounded-[3px]">
          <span
            className={`absolute top-[3px] w-[22px] h-[19px] rounded-[2px] key transition-transform duration-150 ${
              checked ? 'translate-x-[23px]' : 'translate-x-[3px]'
            }`}
          />
        </span>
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
    <div role="group" aria-label={ariaLabel} className="flex w-full well p-[3px] gap-[3px] rounded-[3px]">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`flex-1 flex items-center justify-center gap-1.5 px-2 rounded-[2px] font-semibold whitespace-nowrap cursor-pointer ${
            size === 'lg' ? 'min-h-11 text-sm' : 'min-h-10 text-[13px]'
          } ${value === o.value ? 'key-on' : 'key text-steel-300'}`}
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
          <h3 className="text-[13px] font-semibold text-steel-300">{title}</h3>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/** Section heading used at the top of each steel panel. */
export function PanelHeading({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <h2 className="font-display text-[11px] text-steel-200 uppercase">{children}</h2>
      <span className="flex-1 h-px bg-gradient-to-r from-steel-600 to-transparent" />
      {aside}
    </div>
  );
}

export function Button({
  variant = 'secondary',
  className = '',
  type = 'button',
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'secondary' | 'ghost' }) {
  const styles = {
    primary: 'key-primary',
    secondary: 'key',
    ghost: 'text-steel-200 hover:text-white hover:bg-steel-800',
  }[variant];
  return (
    <button
      {...props}
      type={type}
      className={`min-h-11 px-4 rounded-[3px] text-sm font-semibold whitespace-nowrap flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${styles} ${className}`}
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
      {colors.map((c) => {
        const on = value.toLowerCase() === c.toLowerCase();
        return (
          <button
            key={c}
            type="button"
            aria-label={c}
            aria-pressed={on}
            onClick={() => onChange(c)}
            className={`w-9 h-9 rounded-[2px] cursor-pointer border ${
              on ? 'border-readout outline outline-1 outline-offset-2 outline-readout' : 'border-steel-950'
            }`}
            style={{ backgroundColor: c, boxShadow: 'inset 1px 1px 0 rgba(255,255,255,0.25), inset -1px -1px 0 rgba(0,0,0,0.35)' }}
          />
        );
      })}
      <label className="relative w-9 h-9 rounded-[2px] border border-steel-950 overflow-hidden cursor-pointer bg-[conic-gradient(red,yellow,lime,cyan,blue,magenta,red)]">
        <span className="sr-only">Custom colour</span>
        <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
      </label>
    </div>
  );
}

export const isTouchDevice = () =>
  typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
