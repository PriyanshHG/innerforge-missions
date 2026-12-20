import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { useEffectiveTheme } from './hooks/useEffectiveTheme';
import { writeSyncFile } from './lib/fileSync';
import { getSyncHandle } from './lib/syncState';
import { saveState } from './store/persist';
import { useTracker } from './store/useTracker';

function onGlobalKey(event: KeyboardEvent) {
  const store = useTracker.getState();
  const key = event.key.toLowerCase();
  if ((event.metaKey || event.ctrlKey) && key === 'k') {
    event.preventDefault();
    store.setPalette(true);
    return;
  }
  if ((event.metaKey || event.ctrlKey) && key === 'z') {
    event.preventDefault();
    if (event.shiftKey) store.redo(); else store.undo();
    return;
  }
  if ((event.metaKey || event.ctrlKey) && key === 'y') {
    event.preventDefault();
    store.redo();
    return;
  }
  if (event.key === 'Escape') {
    store.setPalette(false);
    store.closeEditor();
    return;
  }
  const target = event.target as HTMLElement | null;
  if (target && (/^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName) || target.isContentEditable)) return;
  if (event.metaKey || event.ctrlKey || event.altKey) return;

  if (key === '1') store.setView('today');
  else if (key === '2') store.setView('missions');
  else if (key === '3') store.setView('insights');
  else if (key === '4') store.setView('settings');
  else if (key === 'n') { event.preventDefault(); store.openEditor(); }
  else if (key === '/') { event.preventDefault(); store.setView('missions'); }
  else if (key === 't') store.setConfig({ theme: document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark' });
  else if (key === 'u') store.undo();
}

// Bind as soon as the module loads so shortcuts work even before React finishes hydrating.
if (typeof window !== 'undefined') {
  const registry = window as Window & { __missionTrackerKeydown?: (event: KeyboardEvent) => void };
  if (registry.__missionTrackerKeydown) window.removeEventListener('keydown', registry.__missionTrackerKeydown);
  registry.__missionTrackerKeydown = onGlobalKey;
  window.addEventListener('keydown', onGlobalKey);
}

export default function App() {
  const effectiveTheme = useEffectiveTheme();
  const reduceMotion = useTracker((s) => s.state.config.reduceMotion);
  const accent = useTracker((s) => s.state.config.accent);
  const [, setMinuteTick] = useState(0);

  useEffect(() => {
    document.documentElement.dataset.theme = effectiveTheme;
    const meta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (meta) meta.setAttribute('content', effectiveTheme === 'dark' ? '#000000' : '#f5f5f7');
  }, [effectiveTheme]);

  useEffect(() => {
    const value = /^#[0-9a-f]{6}$/i.test(accent) ? accent : '#e02020';
    document.documentElement.style.setProperty('--accent', value);
    // Pair the accent with a lighter tint of itself so gradient text/shimmers
    // stay visible for every custom colour.
    document.documentElement.style.setProperty('--accent-2', `color-mix(in srgb, ${value} 52%, white)`);
  }, [accent]);

  useEffect(() => {
    document.documentElement.dataset.reduceMotion = String(reduceMotion);
  }, [reduceMotion]);

  useEffect(() => useTracker.subscribe((current, previous) => {
    if (current.state !== previous.state) saveState(current.state);
  }), []);

  useEffect(() => {
    let timer: number | undefined;
    const unsubscribe = useTracker.subscribe((current, previous) => {
      if (current.state === previous.state) return;
      const handle = getSyncHandle();
      if (!handle) return;
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        void writeSyncFile(handle, current.state).catch(() => undefined);
      }, 900);
    });
    return () => { window.clearTimeout(timer); unsubscribe(); };
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => setMinuteTick((value) => value + 1), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  return <AppShell />;
}
