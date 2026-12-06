import React, { Suspense, lazy, useEffect, useState } from 'react';
import { Header, AppTab } from './components/Header';
import { TransparentTextStudio } from './components/TransparentTextStudio';

// The cutout tool (and its AI engine) only loads when it's first opened
const ImageBackgroundRemover = lazy(() =>
  import('./components/ImageBackgroundRemover').then((m) => ({ default: m.ImageBackgroundRemover }))
);

const INTRO: Record<AppTab, { title: string; sub: string }> = {
  text: {
    title: 'Transparent text for print',
    sub: 'Pick a style, type your text, save a print-ready transparent PNG.',
  },
  cutout: {
    title: 'Remove any background',
    sub: 'Photos, products and logos — cut out on your device, nothing uploaded.',
  },
};

const tabFromHash = (): AppTab => (window.location.hash === '#cutout' ? 'cutout' : 'text');

export default function App() {
  const [tab, setTab] = useState<AppTab>(tabFromHash);
  // Keep a tool mounted once opened so switching back doesn't lose work
  const [visited, setVisited] = useState<Record<AppTab, boolean>>({ text: true, cutout: tab === 'cutout' });

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const select = (t: AppTab) => {
    setTab(t);
    setVisited((v) => ({ ...v, [t]: true }));
    history.replaceState(null, '', t === 'text' ? window.location.pathname + window.location.search : '#cutout');
    window.scrollTo({ top: 0 });
  };

  useEffect(() => {
    setVisited((v) => (v[tab] ? v : { ...v, [tab]: true }));
  }, [tab]);

  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col">
      <Header currentTab={tab} onSelectTab={select} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 space-y-4 sm:space-y-6">
        <div className="hidden sm:block">
          <h1 className="text-2xl font-extrabold tracking-tight text-white">{INTRO[tab].title}</h1>
          <p className="text-sm text-neutral-400 mt-1">{INTRO[tab].sub}</p>
        </div>
        <h1 className="sr-only sm:hidden">{INTRO[tab].title}</h1>

        <div hidden={tab !== 'text'}>
          <TransparentTextStudio />
        </div>
        {visited.cutout && (
          <div hidden={tab !== 'cutout'}>
            <Suspense fallback={<div className="py-24 text-center text-sm text-neutral-500">Loading…</div>}>
              <ImageBackgroundRemover />
            </Suspense>
          </div>
        )}
      </main>

      <footer className="border-t border-neutral-900 py-5 text-xs text-neutral-500">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>
            <span className="font-semibold text-neutral-300">AlphaStudio</span> · Transparent PNGs for print & merch
          </span>
          <span>Your images never leave your device.</span>
        </div>
      </footer>
    </div>
  );
}
