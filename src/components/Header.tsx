import React from 'react';
import { Type, Scissors } from 'lucide-react';

export type AppTab = 'text' | 'cutout';

const TABS: { id: AppTab; label: string; icon: React.ReactNode }[] = [
  { id: 'text', label: 'Text', icon: <Type className="w-4 h-4" /> },
  { id: 'cutout', label: 'Cutout', icon: <Scissors className="w-4 h-4" /> },
];

export function Header({ currentTab, onSelectTab }: { currentTab: AppTab; onSelectTab: (t: AppTab) => void }) {
  return (
    <header className="sticky top-0 z-40 bg-neutral-950/85 backdrop-blur-md border-b border-neutral-800/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between gap-4">
        <a href="/" className="flex items-center gap-2 shrink-0" aria-label="AlphaStudio home">
          <img src="/icon.svg" alt="" className="w-7 h-7" />
          <span className="text-base font-bold tracking-tight text-white">AlphaStudio</span>
        </a>

        <nav aria-label="Tools" className="flex bg-neutral-900 border border-neutral-800 rounded-xl p-1 gap-1">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-current={currentTab === t.id ? 'page' : undefined}
              onClick={() => onSelectTab(t.id)}
              className={`min-h-9 px-3 sm:px-4 rounded-lg text-sm font-semibold flex items-center gap-1.5 cursor-pointer transition-colors ${
                currentTab === t.id ? 'bg-white text-neutral-950' : 'text-neutral-400 hover:text-white'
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
