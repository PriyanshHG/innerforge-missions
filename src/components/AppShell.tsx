import { useEffect, useRef, useState } from 'react';
import type { ChangeEvent } from 'react';
import { activeTasks, taskDone, today } from '../domain/analytics';
import type { View } from '../domain/types';
import { backupJson, csvText, downloadText, markdownText } from '../lib/exporters';
import { daysLeft, displayTitle, elapsedFraction, periodLength } from '../lib/period';
import { useEffectiveTheme } from '../hooks/useEffectiveTheme';
import { useTracker } from '../store/useTracker';
import { CommandPalette } from './CommandPalette';
import { Icon, type IconName } from './Icon';
import { InsightsView } from './InsightsView';
import { MissionsView } from './MissionsView';
import { SettingsView } from './SettingsView';
import { TaskEditorSheet } from './TaskEditorSheet';
import { Toast } from './Toast';
import { TodayView } from './TodayView';

const NAV: { view: View; label: string; icon: IconName }[] = [
  { view: 'today', label: 'Today', icon: 'target' },
  { view: 'missions', label: 'Missions', icon: 'missions' },
  { view: 'insights', label: 'Insights', icon: 'chart' },
  { view: 'settings', label: 'Settings', icon: 'settings' },
];

function useIsMac() {
  const [mac, setMac] = useState(false);
  useEffect(() => {
    const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || '';
    setMac(/mac|iphone|ipad|ipod/i.test(platform));
  }, []);
  return mac;
}

export function AppShell() {
  const state = useTracker((s) => s.state);
  const view = useTracker((s) => s.view);
  const setView = useTracker((s) => s.setView);
  const openEditor = useTracker((s) => s.openEditor);
  const setPalette = useTracker((s) => s.setPalette);
  const paletteOpen = useTracker((s) => s.paletteOpen);
  const editorId = useTracker((s) => s.editorId);
  const setConfig = useTracker((s) => s.setConfig);
  const importPayload = useTracker((s) => s.importPayload);
  const notify = useTracker((s) => s.notify);
  const undo = useTracker((s) => s.undo);
  const redo = useTracker((s) => s.redo);
  const canUndo = useTracker((s) => s.past.length > 0);
  const canRedo = useTracker((s) => s.future.length > 0);
  const effective = useEffectiveTheme();
  const isMac = useIsMac();
  const [overflow, setOverflow] = useState(false);
  const overflowRef = useRef<HTMLDivElement>(null);

  const config = state.config;
  const left = daysLeft(config);
  const period = periodLength(config);
  const elapsedPercent = Math.round(elapsedFraction(config) * 100);
  const activeCount = activeTasks(state.tasks).length;
  const activeTasksList = activeTasks(state.tasks);
  const completeCount = activeTasksList.filter((task) => task.ticks.length > 0 && task.ticks.every((tick) => tick.done)).length;
  const mod = isMac ? '⌘' : 'Ctrl';

  useEffect(() => {
    const onPointer = (event: PointerEvent) => {
      if (overflowRef.current && !overflowRef.current.contains(event.target as Node)) setOverflow(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOverflow(false);
    };
    document.addEventListener('pointerdown', onPointer);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointer);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  useEffect(() => {
    if (!overflow) return;
    const menu = overflowRef.current?.querySelector<HTMLButtonElement>('.overflow-menu button:not(:disabled)');
    menu?.focus();
  }, [overflow]);

  useEffect(() => {
    document.title = `${displayTitle(config)} · InnerForge Missions`;
  }, [config]);

  const restore = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      importPayload(JSON.parse(await file.text()));
    } catch {
      notify('That file is not valid JSON');
    }
    event.target.value = '';
  };

  const exportText = (kind: 'backup' | 'csv' | 'markdown') => {
    const date = today();
    if (kind === 'backup') downloadText(`innerforge-missions-backup-${date}.json`, backupJson(state), 'application/json');
    if (kind === 'csv') downloadText(`innerforge-missions-${date}.csv`, csvText(state), 'text/csv');
    if (kind === 'markdown') downloadText(`innerforge-missions-${date}.md`, markdownText(state), 'text/markdown');
    setOverflow(false);
  };

  return (
    <div className="app">
      <div className="ambient" aria-hidden="true" />

      <header className="topbar">
        <div className="topbar-inner">
          <button className="brand" onClick={() => setView('today')} aria-label="Go to Today">
            <span className="brand-mark"><img src={`${import.meta.env.BASE_URL}icon-192.png`} alt="" /></span>
            <span className="brand-text">
              <span className="brand-name">InnerForge Missions</span>
              <span className="brand-sub">{config.subtitle || displayTitle(config)}</span>
            </span>
          </button>
          <span className="spacer" />
          <div className="top-actions">
            <button className="btn primary top-add" onClick={() => openEditor()} title={`New mission (${mod}N)`}>
              <Icon name="plus" /><span>New mission</span>
            </button>
            <button className="command-trigger" aria-label="Open command palette" onClick={() => setPalette(true)}>
              <Icon name="search" />
              <span>Jump to…</span>
              <kbd>{mod} K</kbd>
            </button>
            <button
              className="icon-btn"
              aria-label={effective === 'dark' ? 'Switch to light appearance' : 'Switch to dark appearance'}
              title={effective === 'dark' ? 'Light appearance (T)' : 'Dark appearance (T)'}
              onClick={() => setConfig({ theme: effective === 'dark' ? 'light' : 'dark' })}
            >
              <Icon name={effective === 'dark' ? 'sun' : 'moon'} />
            </button>
            <div className="overflow-wrap" ref={overflowRef}>
              <button
                className="icon-btn"
                aria-label="More actions"
                aria-haspopup="menu"
                aria-expanded={overflow}
                onClick={() => setOverflow(!overflow)}
              >
                <Icon name="more" />
              </button>
              {overflow && (
                <div className="overflow-menu" role="menu">
                  <button role="menuitem" disabled={!canUndo} onClick={() => { undo(); setOverflow(false); }}>
                    <Icon name="undo" /> Undo <kbd>{isMac ? '⌘Z' : 'Ctrl Z'}</kbd>
                  </button>
                  <button role="menuitem" disabled={!canRedo} onClick={() => { redo(); setOverflow(false); }}>
                    <Icon name="redo" /> Redo <kbd>{isMac ? '⇧⌘Z' : 'Ctrl Y'}</kbd>
                  </button>
                  <div className="menu-sep" role="separator" />
                  <button role="menuitem" onClick={() => exportText('backup')}><Icon name="download" /> Download backup</button>
                  <button role="menuitem" onClick={() => { document.getElementById('restore-input')?.click(); setOverflow(false); }}><Icon name="upload" /> Restore backup</button>
                  <button role="menuitem" onClick={() => exportText('csv')}><Icon name="file" /> Export CSV</button>
                  <button role="menuitem" onClick={() => exportText('markdown')}><Icon name="file" /> Markdown report</button>
                  <button role="menuitem" onClick={() => { window.print(); setOverflow(false); }}><Icon name="print" /> Print report</button>
                  <div className="menu-sep" role="separator" />
                  <button role="menuitem" onClick={() => { setView('settings'); setOverflow(false); }}><Icon name="sync" /> Sync &amp; settings</button>
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      <input id="restore-input" type="file" accept=".json,application/json" hidden onChange={restore} />

      <div className="shell">
        <aside className="sidebar" aria-label="Main navigation">
          <div className="nav-label">Workspace</div>
          {NAV.map((item) => (
            <button
              key={item.view}
              className={`nav-item${view === item.view ? ' active' : ''}`}
              aria-current={view === item.view ? 'page' : undefined}
              onClick={() => setView(item.view)}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
              {item.view === 'missions' && activeCount > 0 && <span className="nav-count">{activeCount}</span>}
            </button>
          ))}

          <div className="sidebar-widget" aria-label="Mission window progress">
            <div className="sidebar-widget-top">
              <span>Window progress</span>
              <b className="tabular">{elapsedPercent}%</b>
            </div>
            <div className="progress"><i style={{ width: `${elapsedPercent}%` }} /></div>
            <div className="sidebar-widget-foot">
              <span>{period - left} of {period} days elapsed</span>
              <span>{left} left</span>
            </div>
          </div>

          <div className="sidebar-hint">
            <div><kbd>{isMac ? '⌘K' : 'Ctrl K'}</kbd><span>Command palette</span></div>
            <div><kbd>N</kbd><span>New mission</span></div>
          </div>
        </aside>

        <main className="content">
          {view === 'today' && <TodayView />}
          {view === 'missions' && <MissionsView />}
          {view === 'insights' && <InsightsView />}
          {view === 'settings' && <SettingsView />}
        </main>
      </div>

      <nav className="tabbar" aria-label="Main navigation">
        {NAV.map((item) => (
          <button
            key={item.view}
            className={view === item.view ? 'active' : ''}
            aria-current={view === item.view ? 'page' : undefined}
            onClick={() => setView(item.view)}
          >
            <Icon name={item.icon} />
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {paletteOpen && <CommandPalette />}
      {editorId && <TaskEditorSheet id={editorId === 'new' ? undefined : editorId} />}
      <Toast />

      <section className="report panel" aria-label="Printable mission report">
        <h2>{displayTitle(config)} · Mission report</h2>
        <p className="small muted">{config.subtitle} · {config.startDate} → {config.endDate} · {today()} · {completeCount} of {activeCount} missions complete</p>
        <table>
          <thead><tr><th>Mission</th><th>Priority</th><th>Done</th><th>Total</th><th>Progress</th></tr></thead>
          <tbody>
            {state.tasks.filter((task) => !task.archived || task.ticks.length > 0).map((task) => {
              const done = taskDone(task);
              const total = task.ticks.length;
              return (
                <tr key={task.id}>
                  <td>{task.icon} {task.title}</td>
                  <td>{task.priority === 'core' ? 'Core' : 'Also'}</td>
                  <td>{done}</td><td>{total}</td>
                  <td>{total ? Math.round((done / total) * 100) : 0}%</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
