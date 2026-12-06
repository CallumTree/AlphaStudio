import React from 'react';
import { Type, Scissors } from 'lucide-react';

export type AppTab = 'text' | 'cutout';

const TABS: { id: AppTab; label: string; icon: React.ReactNode }[] = [
  { id: 'text', label: 'Text', icon: <Type className="w-4 h-4" /> },
  { id: 'cutout', label: 'Cutout', icon: <Scissors className="w-4 h-4" /> },
];

export function Header({ currentTab, onSelectTab }: { currentTab: AppTab; onSelectTab: (t: AppTab) => void }) {
  return (
    <header className="sticky top-0 z-40 bg-steel-900/95 backdrop-blur border-b border-steel-950 shadow-[0_1px_0_rgba(255,255,255,0.06),0_6px_20px_rgba(0,0,0,0.4)]">
      {/* thin signal stripe across the top, like a status bar on a terminal */}
      <div className="h-[3px] bg-gradient-to-r from-signal-600 via-signal-500 to-transparent" />
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-3">
        <a href="/" className="flex items-center gap-2.5 shrink-0" aria-label="AlphaStudio home">
          <img src="/icon.svg" alt="" className="w-8 h-8" />
          <span className="leading-none">
            <span className="block font-display text-[13px] sm:text-[15px] text-steel-50">ALPHASTUDIO</span>
            <span className="hidden sm:block text-[11px] text-steel-400 mt-1 tracking-wide">Print imaging system</span>
          </span>
        </a>

        <nav aria-label="Tools" className="flex well p-[3px] gap-[3px] rounded-[3px]">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-current={currentTab === t.id ? 'page' : undefined}
              onClick={() => onSelectTab(t.id)}
              className={`min-h-10 px-3 sm:px-5 rounded-[2px] text-sm font-semibold flex items-center gap-1.5 cursor-pointer ${
                currentTab === t.id ? 'key-on' : 'key text-steel-300'
              }`}
            >
              {t.icon}
              {t.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  );
}
