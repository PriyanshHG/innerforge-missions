import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Animation, Priority, Task, TaskDraft } from '../domain/types';
import { useTracker } from '../store/useTracker';
import { Icon } from './Icon';

const PALETTE = ['#7c5cff', '#22d3ee', '#a78bfa', '#f472b6', '#38bdf8', '#f87171', '#34d399', '#fbbf24', '#fb923c', '#4ade80', '#e879f9', '#a3e635'];
const EMOJIS = ['🎯', '🎨', '📸', '💼', '▶️', '🧠', '🎬', '📖', '💪', '🚀', '🔥', '📓', '✅', '💡', '🏆', '✍️'];

type Mode = TaskDraft['tickMode'];

interface FormState {
  icon: string; title: string; description: string; color: string; accent: string;
  priority: Priority; animation: Animation; tags: string; notes: string;
  dueDate: string; startDate: string; dailyTarget: string;
  mode: Mode; count: string; totalPages: string; per: string; steps: string;
}

function initialForm(task?: Task): FormState {
  if (!task) {
    return {
      icon: '🎯', title: '', description: '', color: '#7c5cff', accent: '#7c5cff',
      priority: 'core', animation: 'confetti', tags: '', notes: '', dueDate: '', startDate: '', dailyTarget: '0',
      mode: 'count', count: '10', totalPages: '200', per: '10', steps: '',
    };
  }
  const steps = task.ticks.filter((tick) => tick.kind === 'step');
  const pages = task.ticks.filter((tick) => tick.kind === 'pages');
  const counts = task.ticks.filter((tick) => tick.kind === 'count');
  const mode: Mode = steps.length && !pages.length && !counts.length ? 'step' : pages.length ? 'pages' : 'count';
  const firstRange = pages[0]?.label.match(/Pages (\d+)–(\d+)/);
  return {
    icon: task.icon, title: task.title, description: task.description, color: task.color, accent: task.accent,
    priority: task.priority, animation: task.animation, tags: task.tags.join(', '), notes: task.notes,
    dueDate: task.dueDate || '', startDate: task.startDate || '', dailyTarget: String(task.dailyTarget),
    mode,
    count: String(counts.length || 10),
    totalPages: String(firstRange ? Number(firstRange[2]) : 200),
    per: String(firstRange ? Number(firstRange[2]) - Number(firstRange[1]) + 1 : 10),
    steps: steps.map((tick) => tick.label).join('\n'),
  };
}

export function TaskEditorSheet({ id }: { id?: string }) {
  const state = useTracker((s) => s.state);
  const close = useTracker((s) => s.closeEditor);
  const saveTask = useTracker((s) => s.saveTask);
  const deleteTask = useTracker((s) => s.deleteTask);
  const toggleArchive = useTracker((s) => s.toggleArchive);
  const task = id ? state.tasks.find((item) => item.id === id) : undefined;
  const [form, setForm] = useState<FormState>(() => initialForm(task));
  const [originalMode] = useState<Mode | null>(() => (task ? initialForm(task).mode : null));
  const [error, setError] = useState('');
  const firstInput = useRef<HTMLInputElement>(null);

  useEffect(() => {
    firstInput.current?.focus();
    document.body.classList.add('modal-open');
    return () => document.body.classList.remove('modal-open');
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') close(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [close]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((prev) => ({ ...prev, [key]: value }));
  const tickCount = form.mode === 'count'
    ? Math.max(0, Math.min(500, Number(form.count) || 0))
    : form.mode === 'pages'
      ? Math.ceil(Math.max(0, Number(form.totalPages) || 0) / Math.max(1, Number(form.per) || 10))
      : form.steps.split('\n').map((line) => line.trim()).filter(Boolean).length;
  const preserveOtherKinds = Boolean(task && originalMode === form.mode);
  const preservedCount = preserveOtherKinds && task
    ? task.ticks.filter((tick) => tick.kind !== form.mode).length
    : 0;
  const totalTickCount = tickCount + preservedCount;
  const completedKept = preserveOtherKinds && task
    ? task.ticks.filter((tick) => tick.done).length
    : 0;

  const submit = () => {
    if (!form.title.trim()) { setError('Give the mission a title.'); return; }
    if (!totalTickCount) { setError('Add at least one tick, page range, or step.'); return; }
    if (task && originalMode !== form.mode && task.ticks.some((tick) => tick.done)) {
      if (!window.confirm('Changing the tick type replaces existing ticks and progress. Continue?')) return;
    }
    if (task && totalTickCount < task.ticks.length && task.ticks.some((tick) => tick.done)) {
      if (!window.confirm('This removes ticks, including completed ones. Continue?')) return;
    }
    const draft: TaskDraft = {
      id: task?.id,
      icon: form.icon.trim() || '🎯',
      title: form.title.trim(),
      description: form.description.trim(),
      color: form.color,
      accent: form.accent,
      background: form.color,
      priority: form.priority,
      animation: form.animation,
      tags: form.tags.split(',').map((tag) => tag.trim()).filter(Boolean),
      notes: form.notes.trim(),
      dueDate: form.dueDate || undefined,
      startDate: form.startDate || undefined,
      dailyTarget: Math.max(0, Number(form.dailyTarget) || 0),
      tickMode: form.mode,
      count: Number(form.count) || 0,
      totalPages: Math.max(0, Number(form.totalPages) || 0),
      pagesPerTick: Math.max(1, Number(form.per) || 10),
      steps: form.steps.split('\n').map((line) => line.trim()).filter(Boolean),
      preserveOtherKinds,
    };
    saveTask(draft);
  };

  return (
    <>
      <div className="backdrop" onClick={close} />
      <div
        className="sheet"
        role="dialog"
        aria-modal="true"
        aria-label={task ? 'Edit mission' : 'New mission'}
        style={{ '--tint': form.color } as CSSProperties}
      >
        <div className="sheet-grab" />
        <header className="sheet-head">
          <span className="sheet-preview-icon">{form.icon.trim() || '🎯'}</span>
          <div className="sheet-head-copy">
            <h2>{task ? 'Edit mission' : 'New mission'}</h2>
            <p className="sub">{task ? 'Refine the details, ticks, or color.' : 'Keep it focused. You can refine it any time.'}</p>
          </div>
          <button type="button" className="icon-btn sheet-close" aria-label="Close editor" onClick={close}>
            <Icon name="close" />
          </button>
        </header>

        <form
          className="form"
          onSubmit={(event) => { event.preventDefault(); submit(); }}
        >
          <div className="sheet-section-label">Basics</div>
          <div className="field">
            <label htmlFor="f-title">Title</label>
            <input ref={firstInput} id="f-title" value={form.title} placeholder="e.g. Record 5 videos" onChange={(e) => set('title', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="f-icon">Icon</label>
            <div className="emoji-row">
              <input id="f-icon" value={form.icon} maxLength={8} aria-label="Icon" onChange={(e) => set('icon', e.target.value)} />
              <div className="swatches">
                {EMOJIS.map((emoji) => (
                  <button
                    type="button"
                    key={emoji}
                    className={`swatch emoji${form.icon === emoji ? ' active' : ''}`}
                    onClick={() => set('icon', emoji)}
                    aria-label={`Use ${emoji}`}
                    aria-pressed={form.icon === emoji}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="field wide">
            <label htmlFor="f-desc">Description</label>
            <textarea id="f-desc" rows={2} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="What does done look like?" />
          </div>

          <div className="field wide">
            <span className="field-label">Accent color</span>
            <div className="swatches">
              {PALETTE.map((color) => (
                <button
                  type="button"
                  key={color}
                  className={`swatch color${form.color === color ? ' active' : ''}`}
                  style={{ background: color }}
                  aria-label={`Use ${color}`}
                  aria-pressed={form.color === color}
                  onClick={() => { set('color', color); set('accent', color); }}
                >
                  {form.color === color && <Icon name="check" />}
                </button>
              ))}
            </div>
          </div>

          <div className="sheet-section-label">Ticks</div>
          <div className="field wide">
            <span className="field-label">Tick type</span>
            <div className="segmented wide" role="group" aria-label="Tick type">
              <button type="button" className={form.mode === 'count' ? 'active' : ''} aria-pressed={form.mode === 'count'} onClick={() => set('mode', 'count')}>Numbered</button>
              <button type="button" className={form.mode === 'pages' ? 'active' : ''} aria-pressed={form.mode === 'pages'} onClick={() => set('mode', 'pages')}>Page ranges</button>
              <button type="button" className={form.mode === 'step' ? 'active' : ''} aria-pressed={form.mode === 'step'} onClick={() => set('mode', 'step')}>Checklist</button>
            </div>
          </div>
          {form.mode === 'count' && (
            <div className="field wide">
              <label htmlFor="f-count">Number of ticks</label>
              <input id="f-count" type="number" min="0" max="500" value={form.count} onChange={(e) => set('count', e.target.value)} />
            </div>
          )}
          {form.mode === 'pages' && (
            <>
              <div className="field"><label htmlFor="f-pages">Total pages</label><input id="f-pages" type="number" min="0" value={form.totalPages} onChange={(e) => set('totalPages', e.target.value)} /></div>
              <div className="field"><label htmlFor="f-per">Pages per tick</label><input id="f-per" type="number" min="1" value={form.per} onChange={(e) => set('per', e.target.value)} /></div>
            </>
          )}
          {form.mode === 'step' && (
            <div className="field wide">
              <label htmlFor="f-steps">Steps (one per line)</label>
              <textarea id="f-steps" rows={4} value={form.steps} onChange={(e) => set('steps', e.target.value)} />
            </div>
          )}

          <div className="sheet-section-label">Details</div>
          <div className="field">
            <label htmlFor="f-priority">Priority</label>
            <select id="f-priority" value={form.priority} onChange={(e) => set('priority', e.target.value as Priority)}>
              <option value="core">Core</option><option value="also">Also important</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-animation">Completion effect</label>
            <select id="f-animation" value={form.animation} onChange={(e) => set('animation', e.target.value as Animation)}>
              <option value="confetti">Confetti</option><option value="glow">Glow</option><option value="none">None</option>
            </select>
          </div>
          <div className="field">
            <label htmlFor="f-start">Start date</label>
            <input id="f-start" type="date" value={form.startDate} onChange={(e) => set('startDate', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="f-due">Due date</label>
            <input id="f-due" type="date" value={form.dueDate} onChange={(e) => set('dueDate', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="f-target">Daily target (ticks)</label>
            <input id="f-target" type="number" min="0" value={form.dailyTarget} onChange={(e) => set('dailyTarget', e.target.value)} />
          </div>
          <div className="field">
            <label htmlFor="f-tags">Tags (comma separated)</label>
            <input id="f-tags" value={form.tags} onChange={(e) => set('tags', e.target.value)} />
          </div>
          <div className="field wide">
            <label htmlFor="f-notes">Notes</label>
            <textarea id="f-notes" rows={2} value={form.notes} onChange={(e) => set('notes', e.target.value)} />
          </div>

          <div className="tick-summary wide">
            <span className="pill neutral">{totalTickCount} tick{totalTickCount === 1 ? '' : 's'} kept</span>
            {completedKept > 0 && <span>{completedKept} completed tick{completedKept === 1 ? '' : 's'} preserved</span>}
          </div>

          {error && <p className="form-error wide" role="alert">{error}</p>}

          <div className="sheet-actions wide">
            {task && (
              <div className="left">
                <button
                  type="button"
                  className="btn danger"
                  onClick={() => { if (window.confirm('Delete this mission and its progress?')) deleteTask(task.id); }}
                >
                  <Icon name="trash" /> Delete
                </button>
              </div>
            )}
            {task && (
              <button type="button" className="btn" onClick={() => { toggleArchive(task.id); close(); }}>
                <Icon name="archive" /> {task.archived ? 'Restore' : 'Archive'}
              </button>
            )}
            <button type="button" className="btn ghost" onClick={close}>Cancel</button>
            <button type="submit" className="btn primary"><Icon name="check" /> Save mission</button>
          </div>
        </form>
      </div>
    </>
  );
}
