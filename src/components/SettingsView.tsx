import { useEffect, useState } from 'react';
import type { CSSProperties } from 'react';
import { today } from '../domain/analytics';
import type { Theme } from '../domain/types';
import { backupJson, csvText, downloadText, markdownText } from '../lib/exporters';
import {
  createSyncFile,
  fileSyncSupported,
  loadStoredHandle,
  pickSyncFile,
  readSyncFile,
  storeHandle,
  writeSyncFile,
} from '../lib/fileSync';
import { getSyncHandle, setSyncHandle } from '../lib/syncState';
import { useTracker } from '../store/useTracker';
import { Icon } from './Icon';

const THEMES: { value: Theme; label: string }[] = [
  { value: 'system', label: 'System' },
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
];

const ACCENTS = [
  { name: 'InnerForge', value: '#e02020' },
  { name: 'Violet', value: '#7c5cff' },
  { name: 'Blue', value: '#0a84ff' },
  { name: 'Teal', value: '#0fb5ba' },
  { name: 'Green', value: '#2fbf5b' },
  { name: 'Amber', value: '#f59e0b' },
  { name: 'Rose', value: '#ff375f' },
  { name: 'Orchid', value: '#d65cf0' },
];

export function SettingsView() {
  const state = useTracker((s) => s.state);
  const setConfig = useTracker((s) => s.setConfig);
  const resetProgress = useTracker((s) => s.resetProgress);
  const importPayload = useTracker((s) => s.importPayload);
  const notify = useTracker((s) => s.notify);
  const config = state.config;
  const [form, setForm] = useState({
    title: config.title,
    subtitle: config.subtitle,
    startDate: config.startDate,
    endDate: config.endDate,
  });
  const [syncName, setSyncName] = useState<string | null>(null);

  useEffect(() => {
    setForm({ title: config.title, subtitle: config.subtitle, startDate: config.startDate, endDate: config.endDate });
  }, [config.title, config.subtitle, config.startDate, config.endDate]);

  useEffect(() => {
    loadStoredHandle()
      .then((handle) => { setSyncHandle(handle); setSyncName(handle?.name || null); })
      .catch(() => undefined);
  }, []);

  const exportData = (kind: 'backup' | 'csv' | 'markdown') => {
    const date = today();
    if (kind === 'backup') {
      downloadText(`innerforge-missions-backup-${date}.json`, backupJson(state), 'application/json');
      notify('Backup downloaded');
    } else if (kind === 'csv') {
      downloadText(`innerforge-missions-${date}.csv`, csvText(state), 'text/csv');
      notify('CSV downloaded');
    } else {
      downloadText(`innerforge-missions-${date}.md`, markdownText(state), 'text/markdown');
      notify('Markdown report downloaded');
    }
  };

  const syncNow = async () => {
    const handle = getSyncHandle();
    if (!handle) return;
    try {
      await writeSyncFile(handle, state);
      notify('Synced to your file');
    } catch {
      notify('Could not write to that file');
    }
  };

  const syncFrom = async (handle = getSyncHandle()) => {
    if (!handle) return false;
    try {
      const payload = await readSyncFile(handle);
      const imported = importPayload(payload);
      notify(imported ? `Loaded data from ${handle.name}` : 'That sync file is not a valid backup');
      return imported;
    } catch {
      notify('Could not read that sync file');
      return false;
    }
  };

  const chooseSync = async (create: boolean) => {
    let handle = null;
    try {
      handle = create ? await createSyncFile(state) : await pickSyncFile();
    } catch {
      notify('File sync was cancelled');
      return;
    }
    if (!handle) {
      notify('File sync was cancelled');
      return;
    }
    setSyncHandle(handle);
    setSyncName(handle.name);
    if (create) notify(`Syncing with ${handle.name}`);
    else await syncFrom(handle);
  };

  const detachSync = () => {
    setSyncHandle(null);
    setSyncName(null);
    void storeHandle(null);
    notify('Sync file detached');
  };

  return (
    <div className="view">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><i className="eyebrow-dot" />Settings</div>
          <h1>Make it yours<span>Calm by default, powerful when needed.</span></h1>
          <p>Your data stays on this device unless you choose to sync it to a file.</p>
        </div>
      </section>

      <div className="settings-grid">
        <div className="settings-col">
          <section className="panel settings-panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="panel-title-icon"><Icon name="calendar" /></span>
                <div><h2>Mission window</h2><p>Use {'{n}'} in the title for the live day count</p></div>
              </div>
            </div>
            <div className="form">
              <div className="field wide">
                <label htmlFor="s-title">Title</label>
                <input id="s-title" value={form.title} placeholder="PriyanshHG" onChange={(event) => setForm({ ...form, title: event.target.value })} />
              </div>
              <div className="field wide">
                <label htmlFor="s-sub">Subtitle</label>
                <input id="s-sub" value={form.subtitle} placeholder="2026 Unleashed" onChange={(event) => setForm({ ...form, subtitle: event.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="s-start">First day</label>
                <input id="s-start" type="date" value={form.startDate} onChange={(event) => setForm({ ...form, startDate: event.target.value })} />
              </div>
              <div className="field">
                <label htmlFor="s-end">Last day</label>
                <input id="s-end" type="date" value={form.endDate} onChange={(event) => setForm({ ...form, endDate: event.target.value })} />
              </div>
            </div>
            <div className="form-actions">
              <button className="btn primary" onClick={() => setConfig(form)}><Icon name="check" /> Save window</button>
            </div>
          </section>

          <section className="panel settings-panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="panel-title-icon"><Icon name="sun" /></span>
                <div><h2>Appearance</h2><p>Follows your system by default</p></div>
              </div>
            </div>
            <div className="theme-options" role="group" aria-label="Appearance">
              {THEMES.map((option) => (
                <button
                  key={option.value}
                  className={`theme-option${config.theme === option.value ? ' active' : ''}`}
                  aria-pressed={config.theme === option.value}
                  onClick={() => setConfig({ theme: option.value })}
                >
                  <span className={`theme-preview ${option.value}`} aria-hidden="true"><i /><i /></span>
                  <span>{option.label}</span>
                  {config.theme === option.value && <span className="theme-check" aria-hidden="true"><Icon name="check" /></span>}
                </button>
              ))}
            </div>

            <div className="setting-row">
              <div className="setting-copy">
                <strong>Accent color</strong>
                <small>Highlights, progress and focus states — pick any color</small>
              </div>
              <div className="accent-swatches" role="group" aria-label="Accent color">
                {ACCENTS.map((accent) => (
                  <button
                    key={accent.value}
                    className={`accent-swatch${config.accent.toLowerCase() === accent.value ? ' active' : ''}`}
                    style={{ '--sw': accent.value } as CSSProperties}
                    aria-label={`${accent.name} accent`}
                    aria-pressed={config.accent.toLowerCase() === accent.value}
                    title={accent.name}
                    onClick={() => setConfig({ accent: accent.value })}
                  >
                    {config.accent.toLowerCase() === accent.value && <Icon name="check" />}
                  </button>
                ))}
                <input
                  type="color"
                  className="accent-custom"
                  value={/^#[0-9a-f]{6}$/i.test(config.accent) ? config.accent : '#e02020'}
                  aria-label="Custom accent color"
                  title="Custom color"
                  onChange={(event) => setConfig({ accent: event.target.value })}
                />
              </div>
            </div>

            <label className="setting-row">
              <span className="setting-copy">
                <strong>Reduce motion</strong>
                <small>Minimize animations, shimmer and confetti</small>
              </span>
              <input
                type="checkbox"
                className="switch"
                checked={config.reduceMotion}
                onChange={(event) => setConfig({ reduceMotion: event.target.checked })}
                aria-label="Reduce motion"
              />
            </label>
          </section>
        </div>

        <div className="settings-col">
          <section className="panel settings-panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="panel-title-icon"><Icon name="download" /></span>
                <div><h2>Backup &amp; export</h2><p>Take your progress anywhere</p></div>
              </div>
            </div>
            <div className="action-grid">
              <button className="action-tile" onClick={() => exportData('backup')}>
                <span className="action-icon"><Icon name="download" /></span>
                <span><strong>Backup</strong><small>Full JSON snapshot</small></span>
              </button>
              <button className="action-tile" onClick={() => document.getElementById('restore-input')?.click()}>
                <span className="action-icon"><Icon name="upload" /></span>
                <span><strong>Restore</strong><small>From a backup file</small></span>
              </button>
              <button className="action-tile" onClick={() => exportData('csv')}>
                <span className="action-icon"><Icon name="file" /></span>
                <span><strong>Export CSV</strong><small>For spreadsheets</small></span>
              </button>
              <button className="action-tile" onClick={() => exportData('markdown')}>
                <span className="action-icon"><Icon name="file" /></span>
                <span><strong>Markdown report</strong><small>Readable summary</small></span>
              </button>
              <button className="action-tile wide" onClick={() => window.print()}>
                <span className="action-icon"><Icon name="print" /></span>
                <span><strong>Print report</strong><small>Print or save as PDF</small></span>
              </button>
            </div>
          </section>

          <section className="panel settings-panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="panel-title-icon"><Icon name="sync" /></span>
                <div><h2>File sync</h2><p>Optional, private, no account needed</p></div>
              </div>
            </div>
            {fileSyncSupported() ? (
              <div className="sync-box" style={{ marginTop: 0 }}>
                <div className="sync-head">
                  <span className={`sync-dot${syncName ? ' on' : ''}`} />
                  <div>
                    <strong>{syncName || 'No sync file attached'}</strong>
                    <small>{syncName ? 'Changes write to this file automatically.' : 'Attach a file to keep a portable copy in sync.'}</small>
                  </div>
                </div>
                <div className="sync-actions">
                  {syncName ? (
                    <>
                      <button className="btn primary sm" onClick={() => void syncNow()}><Icon name="sync" /> Sync now</button>
                      <button className="btn sm" onClick={() => void syncFrom()}><Icon name="download" /> Load from file</button>
                      <button className="btn sm" onClick={() => void chooseSync(false)}><Icon name="folder" /> Open another</button>
                      <button className="btn sm" onClick={detachSync}><Icon name="close" /> Detach</button>
                    </>
                  ) : (
                    <>
                      <button className="btn primary sm" onClick={() => void chooseSync(true)}><Icon name="sync" /> Create sync file</button>
                      <button className="btn sm" onClick={() => void chooseSync(false)}><Icon name="folder" /> Choose existing file</button>
                    </>
                  )}
                </div>
              </div>
            ) : (
              <div className="info-callout" style={{ marginTop: 0 }}>
                <Icon name="info" />
                <p style={{ margin: 0 }}>One-tap file sync is built for Chromium browsers. Elsewhere, use <strong>Backup</strong> and <strong>Restore</strong> — the file format is identical.</p>
              </div>
            )}
            <div className="info-callout">
              <Icon name="upload" />
              <p style={{ margin: 0 }}><strong>Coming from the original single-file tracker?</strong> Use its Backup button, then Restore here. Missions, ticks, page ranges and history migrate automatically.</p>
            </div>
          </section>

          <section className="panel settings-panel">
            <div className="panel-head">
              <div className="panel-title">
                <span className="panel-title-icon"><Icon name="trash" /></span>
                <div><h2>Reset progress</h2><p>Start fresh without losing your missions</p></div>
              </div>
            </div>
            <div className="danger-row">
              <p className="small muted" style={{ margin: 0, maxWidth: 350 }}>Clears every tick and daily record. Missions, notes and settings stay as they are — and you can undo right after.</p>
              <button className="btn danger" onClick={() => { if (window.confirm('Erase all ticks and history? Your missions stay.')) resetProgress(); }}>
                <Icon name="trash" /> Reset progress
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
