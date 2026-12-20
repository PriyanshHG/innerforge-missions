import { useEffect, useMemo, useRef, useState } from 'react';
import { activeTasks, taskDone, today } from '../domain/analytics';
import { backupJson, csvText, downloadText, markdownText } from '../lib/exporters';
import { useEffectiveTheme } from '../hooks/useEffectiveTheme';
import { useTracker } from '../store/useTracker';
import { Icon, type IconName } from './Icon';

interface Command {
  group: 'Navigate' | 'Actions' | 'Missions' | 'Data';
  label: string;
  hint?: string;
  icon?: IconName;
  emoji?: string;
  run: () => void;
}

export function CommandPalette() {
  const setPalette = useTracker((s) => s.setPalette);
  const state = useTracker((s) => s.state);
  const effective = useEffectiveTheme();
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    input.current?.focus();
    document.body.classList.add('modal-open');
    return () => document.body.classList.remove('modal-open');
  }, []);

  const commands = useMemo<Command[]>(() => {
    const s = useTracker.getState();
    const missions = activeTasks(state.tasks).map<Command>((task) => ({
      group: 'Missions',
      label: task.title,
      icon: undefined,
      emoji: task.icon,
      hint: `${taskDone(task)}/${task.ticks.length}`,
      run: () => s.openEditor(task.id),
    }));
    return [
      { group: 'Navigate', label: 'Go to Today', hint: '1', icon: 'target', run: () => s.setView('today') },
      { group: 'Navigate', label: 'Go to Missions', hint: '2', icon: 'missions', run: () => s.setView('missions') },
      { group: 'Navigate', label: 'Go to Insights', hint: '3', icon: 'chart', run: () => s.setView('insights') },
      { group: 'Navigate', label: 'Go to Settings', hint: '4', icon: 'settings', run: () => s.setView('settings') },
      { group: 'Navigate', label: 'Go to Appearance', icon: 'sun', run: () => s.setView('settings') },
      { group: 'Actions', label: effective === 'dark' ? 'Switch to Light appearance' : 'Switch to Dark appearance', icon: 'sun', run: () => s.setConfig({ theme: effective === 'dark' ? 'light' : 'dark' }) },
      { group: 'Actions', label: 'New mission', hint: 'N', icon: 'plus', run: () => s.openEditor() },
      { group: 'Actions', label: 'Search missions', hint: '/', icon: 'search', run: () => { s.setView('missions'); window.setTimeout(() => document.getElementById('mission-search')?.focus(), 60); } },
      { group: 'Actions', label: 'Undo last change', hint: '⌘Z', icon: 'undo', run: () => s.undo() },
      { group: 'Actions', label: 'Redo change', hint: '⌘Y', icon: 'redo', run: () => s.redo() },
      { group: 'Data', label: 'Download backup', icon: 'download', run: () => downloadText(`innerforge-missions-backup-${today()}.json`, backupJson(state), 'application/json') },
      { group: 'Data', label: 'Restore a backup', icon: 'upload', run: () => document.getElementById('restore-input')?.click() },
      { group: 'Data', label: 'Export CSV', icon: 'file', run: () => downloadText(`innerforge-missions-${today()}.csv`, csvText(state), 'text/csv') },
      { group: 'Data', label: 'Export Markdown report', icon: 'file', run: () => downloadText(`innerforge-missions-${today()}.md`, markdownText(state), 'text/markdown') },
      { group: 'Data', label: 'Print report', hint: '⌘P', icon: 'print', run: () => window.print() },
      ...missions,
    ];
  }, [state, effective]);

  const results = commands.filter((command) => command.label.toLowerCase().includes(query.trim().toLowerCase()));
  const execute = (command: Command) => { command.run(); setPalette(false); };

  useEffect(() => {
    listRef.current?.querySelector<HTMLButtonElement>('button.active')?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  let lastGroup = '';

  return (
    <div className="command" onMouseDown={(event) => { if (event.target === event.currentTarget) setPalette(false); }}>
      <div className="command-box" role="dialog" aria-modal="true" aria-label="Command palette">
        <div className="command-search">
          <Icon name="search" />
          <input
            ref={input}
            value={query}
            placeholder="Type a command or mission…"
            aria-label="Search commands"
            onChange={(event) => { setQuery(event.target.value); setActive(0); }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') { event.preventDefault(); setActive((n) => Math.min(results.length - 1, n + 1)); }
              if (event.key === 'ArrowUp') { event.preventDefault(); setActive((n) => Math.max(0, n - 1)); }
              if (event.key === 'Enter' && results[active]) { event.preventDefault(); execute(results[active]); }
              if (event.key === 'Escape') setPalette(false);
            }}
          />
          <kbd>Esc</kbd>
        </div>
        <div className="command-list" ref={listRef}>
          {results.length ? results.map((command, index) => {
            const header = command.group !== lastGroup ? command.group : null;
            lastGroup = command.group;
            return (
              <div key={`${command.group}-${command.label}`} style={{ display: 'contents' }}>
                {header && <div className="command-group">{header}</div>}
                <button
                  type="button"
                  className={index === active ? 'active' : ''}
                  onMouseEnter={() => setActive(index)}
                  onClick={() => execute(command)}
                >
                  {command.emoji ? <span className="cmd-emoji">{command.emoji}</span> : command.icon ? <Icon name={command.icon} /> : null}
                  <span>{command.label}</span>
                  {command.hint && <kbd>{command.hint}</kbd>}
                </button>
              </div>
            );
          }) : <p className="command-empty">No matching commands or missions.</p>}
        </div>
        <div className="command-foot">
          <span><kbd>↑</kbd><kbd>↓</kbd> navigate</span>
          <span><kbd>↵</kbd> select</span>
          <span><kbd>esc</kbd> close</span>
        </div>
      </div>
    </div>
  );
}
