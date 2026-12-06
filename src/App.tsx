import React, { useState } from 'react';
import { Header, AppTab } from './components/Header';
import { SimpleWhiteRemover } from './components/SimpleWhiteRemover';
import { TransparentTextStudio } from './components/TransparentTextStudio';
import { ImageBackgroundRemover } from './components/ImageBackgroundRemover';
import {
  FileText,
  Type,
  Sparkles,
  ShieldCheck,
  Zap,
  Layers,
} from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('create-text');

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col selection:bg-indigo-600 selection:text-white">
      {/* Top Bar Header adhering to 3-zone contract */}
      <Header currentTab={activeTab} onSelectTab={setActiveTab} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Hero Section */}
        <div className="text-center max-w-3xl mx-auto space-y-3">
          <div className="flex items-center justify-center gap-2 text-xs text-neutral-400">
            <span>Luxury Streetwear & Brutalist Print-Prep</span>
            <span aria-hidden="true">·</span>
            <span>4x Transparent PNG & Vector SVG</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white" style={{ textWrap: 'balance' }}>
            {activeTab === 'white-remover' && 'Remove White Background from Text'}
            {activeTab === 'create-text' && 'Apparel Print-Prep & Typography Studio'}
            {activeTab === 'advanced' && 'Photo Cutout & Background Remover'}
          </h1>

          <p className="text-sm sm:text-base text-neutral-400 max-w-2xl mx-auto">
            {activeTab === 'white-remover' &&
              'Instantly separates text and graphics from white backgrounds onto a hollow checkered canvas. Every letter, slash, and subpixel curve is preserved.'}
            {activeTab === 'create-text' &&
              'Build vertical spine stacks, architectural frames, concrete-distressed marks, and tonal 3D silicone mockups—exported as 4x transparent PNGs or print-ready Vector SVGs.'}
            {activeTab === 'advanced' &&
              'Neural AI cutout and magic wand tools for portraits, products, and complex photos.'}
          </p>

          {/* Mode Switcher Segmented Control */}
          <div className="pt-2 flex justify-center">
            <div className="inline-flex items-center p-1 bg-neutral-900 rounded-xl border border-neutral-800">
              <button
                type="button"
                onClick={() => setActiveTab('white-remover')}
                className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === 'white-remover'
                    ? 'bg-neutral-800 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>Remove White from Text</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('create-text')}
                className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === 'create-text'
                    ? 'bg-neutral-800 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Type className="w-3.5 h-3.5 text-amber-400" />
                <span>Create Transparent</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('advanced')}
                className={`flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg transition-all whitespace-nowrap cursor-pointer ${
                  activeTab === 'advanced'
                    ? 'bg-neutral-800 text-white shadow-sm'
                    : 'text-neutral-400 hover:text-neutral-200'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                <span>Photo Cutout</span>
              </button>
            </div>
          </div>
        </div>

        {/* Main Interactive Studio Canvas */}
        <section aria-label="Studio Workspace">
          {activeTab === 'white-remover' && <SimpleWhiteRemover />}
          {activeTab === 'create-text' && <TransparentTextStudio />}
          {activeTab === 'advanced' && <ImageBackgroundRemover />}
        </section>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-6 border-t border-neutral-900">
          <div className="p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800/80 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <Zap className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-neutral-100">
              Zero Text Cutting
            </h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Mathematical Porter-Duff alpha extraction ensures thin stems, slashes, and curves are never eaten away or pixelated.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800/80 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-neutral-100">
              Instant Local Processing
            </h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Processed directly in your browser. Instant results with zero server latency, zero queue waiting, and complete privacy.
            </p>
          </div>

          <div className="p-5 rounded-2xl bg-neutral-900/50 border border-neutral-800/80 space-y-2">
            <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-bold text-neutral-100">
              Hollow Transparent PNG
            </h3>
            <p className="text-xs text-neutral-400 leading-relaxed">
              Ready to overlay immediately in Figma, Photoshop, Canva, website headers, video editors, or print merchandise.
            </p>
          </div>
        </div>
      </main>

      {/* Clean quiet footer */}
      <footer className="mt-auto border-t border-neutral-900 py-6 bg-neutral-950 text-neutral-500 text-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-neutral-300">AlphaStudio</span>
            <span>·</span>
            <span>Transparent Asset Engine</span>
          </div>

          <div className="flex items-center gap-4 text-neutral-400">
            <span>32-Bit RGBA Hollow PNG</span>
            <span>·</span>
            <span>Anti-Aliased Font Alpha</span>
            <span>·</span>
            <span>Local Browser Processing</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
