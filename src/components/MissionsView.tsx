import type { CSSProperties, DragEvent, MouseEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { activeTasks, formatDayMonth, taskDone, totals } from '../domain/analytics';
import type { Filter, SortKey, Task } from '../domain/types';
import { celebrate } from '../lib/celebrate';
import { daysLeft } from '../lib/period';
import { useTracker } from '../store/useTracker';
import { Icon } from './Icon';

const FILTERS: [Filter, string][] = [
  ['all', 'All'], ['core', 'Core'], ['also', 'Also'], ['open', 'Open'], ['done', 'Done'], ['archived', 'Archived'],
];

const SORTS: [SortKey, string][] = [
  ['order', 'Manual order'], ['progress', 'Most progress'], ['title', 'Title A–Z'], ['due', 'Due date'],
];

function burstFromEvent(event: MouseEvent<HTMLButtonElement>, color: string) {
  const rect = event.currentTarget.getBoundingClientRect();
  const x = event.detail === 0 ? rect.left + rect.width / 2 : event.clientX;
  const y = event.detail === 0 ? rect.top + rect.height / 2 : event.clientY;
  celebrate(x, y, color);
}

function useTickPulse() {
  const [pulse, setPulse] = useState<string | null>(null);
  useEffect(() => {
    if (!pulse) return undefined;
    const timer = window.setTimeout(() => setPulse(null), 460);
    return () => window.clearTimeout(timer);
  }, [pulse]);
  return [pulse, setPulse] as const;
}

interface MissionCardProps {
  task: Task;
  left: number;
  canDrag: boolean;
  dragging: boolean;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onDrop: (id: string) => void;
}

function MissionCard({ task, left, canDrag, dragging, onDragStart, onDragEnd, onDrop }: MissionCardProps) {
  const toggleTick = useTracker((s) => s.toggleTick);
  const openEditor = useTracker((s) => s.openEditor);
  const toggleArchive = useTracker((s) => s.toggleArchive);
  const [pulse, setPulse] = useTickPulse();
  const done = taskDone(task);
  const total = task.ticks.length;
  const complete = total > 0 && done === total;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const remaining = Math.max(0, total - done);
  const perDay = Math.ceil(remaining / Math.max(1, left));
  const gridTicks = task.ticks.filter((tick) => tick.kind !== 'step');
  const steps = task.ticks.filter((tick) => tick.kind === 'step');
  const badgeClass = task.archived ? 'archived' : task.priority === 'core' ? 'core' : 'also';
  const badgeLabel = task.archived ? 'Archived' : task.priority === 'core' ? 'Core' : 'Also';

  const hit = (tickId: string, event: MouseEvent<HTMLButtonElement>) => {
    const tick = task.ticks.find((item) => item.id === tickId);
    setPulse(tickId);
    toggleTick(task.id, tickId);
    if (!tick?.done && task.animation !== 'none') burstFromEvent(event, task.color);
  };

  const handleDragStart = (event: DragEvent<HTMLElement>) => {
    if (!canDrag || task.archived) { event.preventDefault(); return; }
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', task.id);
    onDragStart(task.id);
  };

  return (
    <article
      className={`card${complete ? ' done' : ''}${task.archived ? ' archived' : ''}${dragging ? ' dragging' : ''}`}
      style={{ '--tint': task.color } as CSSProperties}
      draggable={canDrag && !task.archived}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
      onDragOver={(event) => { if (draggedIsAllowed(canDrag)) event.preventDefault(); }}
      onDrop={(event) => { event.preventDefault(); onDrop(task.id); }}
    >
      <header className="card-head">
        <span className={`task-icon${complete ? ' done' : ''}`}>{task.icon}</span>
        <div className="card-title-wrap">
          <h3>{task.title}</h3>
          {task.description && <p className="desc">{task.description}</p>}
        </div>
        <div className="card-head-actions">
          <span className={`badge ${badgeClass}`}>{badgeLabel}</span>
          <button className="icon-btn mini" aria-label={`Edit ${task.title}`} title="Edit mission" onClick={() => openEditor(task.id)}>
            <Icon name="settings" />
          </button>
        </div>
      </header>

      <div className="progress-row">
        <div className="progress"><i style={{ width: `${percent}%` }} /></div>
        <b>{percent}%</b>
      </div>

      {gridTicks.length > 0 && (
        <div className={`ticks${gridTicks.some((tick) => tick.kind === 'pages') ? ' pages' : ''}`}>
          {gridTicks.map((tick) => (
            <button
              key={tick.id}
              className={`tick${tick.done ? ' done' : ''}${tick.kind === 'pages' ? ' pages' : ''}${pulse === tick.id ? ' pulse' : ''}`}
              title={tick.kind === 'pages' ? `${tick.label} · ${tick.done ? 'done' : 'not done'}` : `Tick ${tick.label}`}
              aria-label={`${tick.kind === 'pages' ? tick.label : `Tick ${tick.label}`}, ${tick.done ? 'complete' : 'not complete'}`}
              aria-pressed={tick.done}
              onClick={(event) => hit(tick.id, event)}
            >
              {tick.kind === 'pages' ? tick.label : tick.done ? <Icon name="check" /> : tick.label}
            </button>
          ))}
        </div>
      )}

      {steps.length > 0 && (
        <div className="steps">
          {steps.map((tick) => (
            <button
              key={tick.id}
              className={`step check-item${tick.done ? ' done' : ''}`}
              aria-pressed={tick.done}
              onClick={(event) => hit(tick.id, event)}
            >
              <span className="check">{tick.done ? <Icon name="check" /> : null}</span>
              <span className="label">{tick.label}</span>
            </button>
          ))}
        </div>
      )}

      <div className="card-foot">
        {complete ? (
          <span className="foot-left foot-complete"><Icon name="check" />All ticks complete</span>
        ) : (
          <span className="foot-left tabular">
            <b>{done}/{total}</b><span className="sep">·</span>{remaining} left<span className="sep">·</span>{perDay}/day
          </span>
        )}
        <span className="foot-right">
          {task.dueDate && <span className="foot-tag"><Icon name="calendar" />{formatDayMonth(task.dueDate)}</span>}
          <button
            className="icon-btn mini"
            aria-label={task.archived ? `Restore ${task.title}` : `Archive ${task.title}`}
            title={task.archived ? 'Restore mission' : 'Archive mission'}
            onClick={() => toggleArchive(task.id)}
          >
            <Icon name="archive" />
          </button>
        </span>
      </div>
    </article>
  );
}

/* Keeps the dragover handler readable; dropping is ignored when ordering is not manual. */
function draggedIsAllowed(canDrag: boolean) { return canDrag; }

interface MissionRowProps {
  task: Task;
  left: number;
  canDrag: boolean;
  dragging: boolean;
  onDragStart: (id: string) => void;
  onDragEnd: () => void;
  onDrop: (id: string) => void;
}

function MissionRow({ task, left, canDrag, dragging, onDragStart, onDragEnd, onDrop }: MissionRowProps) {
  const toggleTick = useTracker((s) => s.toggleTick);
  const openEditor = useTracker((s) => s.openEditor);
  const toggleArchive = useTracker((s) => s.toggleArchive);
  const done = taskDone(task);
  const total = task.ticks.length;
  const complete = total > 0 && done === total;
  const percent = total ? Math.round((done / total) * 100) : 0;
  const next = task.ticks.find((tick) => !tick.done);
  const perDay = Math.ceil(Math.max(0, total - done) / Math.max(1, left));
  const badgeClass = task.archived ? 'archived' : task.priority === 'core' ? 'core' : 'also';
  const badgeLabel = task.archived ? 'Archived' : task.priority === 'core' ? 'Core' : 'Also';

  return (
    <article
      className={`mission-row${complete ? ' done' : ''}${task.archived ? ' archived' : ''}${dragging ? ' dragging' : ''}`}
      style={{ '--tint': task.color } as CSSProperties}
      draggable={canDrag && !task.archived}
      onDragStart={(event) => {
        if (!canDrag || task.archived) { event.preventDefault(); return; }
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', task.id);
        onDragStart(task.id);
      }}
      onDragEnd={onDragEnd}
      onDragOver={(event) => { if (canDrag) event.preventDefault(); }}
      onDrop={(event) => { event.preventDefault(); onDrop(task.id); }}
    >
      <span className={`task-icon small${complete ? ' done' : ''}`}>{task.icon}</span>
      <div className="row-main">
        <div className="row-title">
          <h3>{task.title}</h3>
          <span className={`badge ${badgeClass}`}>{badgeLabel}</span>
        </div>
        {task.description && <p className="row-desc">{task.description}</p>}
      </div>
      <div className="row-progress" title={`${done} of ${total} ticks complete`}>
        <div className="progress"><i style={{ width: `${percent}%` }} /></div>
        <span>{done}/{total}</span>
      </div>
      <div className="row-actions">
        {next && !task.archived ? (
          <button
            className="btn sm row-next"
            title={`Mark “${next.label}” complete`}
            aria-label={`Complete ${next.label} for ${task.title}`}
            onClick={(event) => {
              toggleTick(task.id, next.id);
              if (task.animation !== 'none') burstFromEvent(event, task.color);
            }}
          >
            <Icon name="check" /><span>{next.kind === 'count' ? `Tick ${next.label}` : next.label}</span>
          </button>
        ) : complete ? (
          <span className="done-chip"><Icon name="check" />Complete</span>
        ) : !task.archived && total - done > 0 ? (
          <span className="done-chip">{perDay}/day</span>
        ) : null}
        <button className="icon-btn mini" aria-label={`Edit ${task.title}`} title="Edit mission" onClick={() => openEditor(task.id)}>
          <Icon name="settings" />
        </button>
        <button
          className="icon-btn mini"
          aria-label={task.archived ? `Restore ${task.title}` : `Archive ${task.title}`}
          title={task.archived ? 'Restore mission' : 'Archive mission'}
          onClick={() => toggleArchive(task.id)}
        >
          <Icon name="archive" />
        </button>
      </div>
    </article>
  );
}

export function MissionsView() {
  const state = useTracker((s) => s.state);
  const filter = useTracker((s) => s.filter);
  const search = useTracker((s) => s.search);
  const sort = useTracker((s) => s.sort);
  const setFilter = useTracker((s) => s.setFilter);
  const setSearch = useTracker((s) => s.setSearch);
  const setSort = useTracker((s) => s.setSort);
  const openEditor = useTracker((s) => s.openEditor);
  const reorder = useTracker((s) => s.reorder);
  const [dragged, setDragged] = useState<string | null>(null);
  const filterScrollRef = useRef<HTMLDivElement>(null);
  const [filterFade, setFilterFade] = useState({ left: false, right: false });
  const updateFilterFade = useCallback(() => {
    const el = filterScrollRef.current;
    if (!el) return;
    const left = el.scrollLeft > 2;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 2;
    setFilterFade((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);
  useEffect(() => {
    updateFilterFade();
    const el = filterScrollRef.current;
    if (!el) return undefined;
    const observer = new ResizeObserver(updateFilterFade);
    observer.observe(el);
    window.addEventListener('resize', updateFilterFade);
    return () => { observer.disconnect(); window.removeEventListener('resize', updateFilterFade); };
  }, [updateFilterFade]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>(() => {
    try { return localStorage.getItem('innerforge-missions/view-mode') === 'list' ? 'list' : 'grid'; } catch { return 'grid'; }
  });

  useEffect(() => {
    try { localStorage.setItem('innerforge-missions/view-mode', viewMode); } catch { /* storage may be unavailable */ }
  }, [viewMode]);

  const left = daysLeft(state.config);
  const base = activeTasks(state.tasks);
  const summary = totals(state.tasks);
  const completeCount = base.filter((task) => task.ticks.length > 0 && task.ticks.every((tick) => tick.done)).length;

  const filterCounts: Record<Filter, number> = {
    all: base.length,
    core: base.filter((task) => task.priority === 'core').length,
    also: base.filter((task) => task.priority === 'also').length,
    open: base.filter((task) => task.ticks.some((tick) => !tick.done)).length,
    done: base.filter((task) => task.ticks.length > 0 && task.ticks.every((tick) => tick.done)).length,
    archived: state.tasks.filter((task) => task.archived).length,
  };

  const terms = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
  let tasks = state.tasks.filter((task) => {
    if (filter === 'archived') return task.archived;
    if (task.archived) return false;
    if (filter === 'core') return task.priority === 'core';
    if (filter === 'also') return task.priority === 'also';
    if (filter === 'open') return task.ticks.some((tick) => !tick.done);
    if (filter === 'done') return task.ticks.length > 0 && task.ticks.every((tick) => tick.done);
    return true;
  });
  if (terms.length) {
    tasks = tasks.filter((task) => {
      const haystack = `${task.title} ${task.description} ${task.tags.join(' ')} ${task.priority === 'core' ? 'core' : 'also'}`.toLowerCase();
      return terms.every((term) => haystack.includes(term));
    });
  }
  tasks = [...tasks].sort((a, b) => {
    if (sort === 'title') return a.title.localeCompare(b.title);
    if (sort === 'progress') return taskDone(b) / Math.max(1, b.ticks.length) - taskDone(a) / Math.max(1, a.ticks.length) || a.order - b.order;
    if (sort === 'due') return (a.dueDate || '9999').localeCompare(b.dueDate || '9999') || a.order - b.order;
    return a.order - b.order;
  });

  const canDrag = sort === 'order';
  const dropOn = (id: string) => {
    if (canDrag && dragged && dragged !== id) reorder(dragged, id);
    setDragged(null);
  };

  return (
    <div className="view">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><i className="eyebrow-dot" />Mission control</div>
          <h1>Missions<span>Every tick counts.</span></h1>
          <p>Tap any tick to update progress. {canDrag ? 'Drag a card to reorder.' : 'Switch to Manual order to drag and reorder.'}</p>
        </div>
        <div className="hero-metrics" aria-label="Mission summary">
          <div className="hero-metric"><b className="tabular">{base.length}</b><span>Active</span></div>
          <div className="hero-metric"><b className="tabular">{completeCount}</b><span>Complete</span></div>
          <div className="hero-metric"><b className="tabular">{summary.total}</b><span>Ticks</span></div>
        </div>
      </section>

      <div className="controls">
        <div className="search">
          <Icon name="search" />
          <input
            id="mission-search"
            aria-label="Search missions"
            placeholder="Search missions…"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
          {search && (
            <button className="search-clear" aria-label="Clear search" onClick={() => setSearch('')}><Icon name="close" /></button>
          )}
        </div>

        <div
          className={`filter-scroll${filterFade.left ? ' fade-left' : ''}${filterFade.right ? ' fade-right' : ''}`}
          ref={filterScrollRef}
          onScroll={updateFilterFade}
        >
          <div className="segmented" role="group" aria-label="Filter missions">
            {FILTERS.map(([key, label]) => (
              <button key={key} className={filter === key ? 'active' : ''} aria-pressed={filter === key} onClick={() => setFilter(key)}>
                {label}<span className="seg-count">{filterCounts[key]}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="controls-right">
          <div className="select-wrap">
            <select aria-label="Sort missions" value={sort} onChange={(event) => setSort(event.target.value as SortKey)}>
              {SORTS.map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
            <Icon name="chevron" />
          </div>
          <div className="view-toggle" role="group" aria-label="Layout">
            <button className={viewMode === 'grid' ? 'active' : ''} aria-label="Grid view" aria-pressed={viewMode === 'grid'} onClick={() => setViewMode('grid')}><Icon name="grid" /></button>
            <button className={viewMode === 'list' ? 'active' : ''} aria-label="List view" aria-pressed={viewMode === 'list'} onClick={() => setViewMode('list')}><Icon name="list" /></button>
          </div>
        </div>
      </div>

      {tasks.length ? (
        viewMode === 'grid' ? (
          <section className="cards" aria-label="Missions">
            {tasks.map((task) => (
              <MissionCard
                key={task.id}
                task={task}
                left={left}
                canDrag={canDrag}
                dragging={dragged === task.id}
                onDragStart={setDragged}
                onDragEnd={() => setDragged(null)}
                onDrop={dropOn}
              />
            ))}
          </section>
        ) : (
          <section className="mission-rows" aria-label="Missions">
            {tasks.map((task) => (
              <MissionRow
                key={task.id}
                task={task}
                left={left}
                canDrag={canDrag}
                dragging={dragged === task.id}
                onDragStart={setDragged}
                onDragEnd={() => setDragged(null)}
                onDrop={dropOn}
              />
            ))}
          </section>
        )
      ) : (
        <div className="panel empty">
          <div className="big">🔭</div>
          <p>{search.trim() ? `No missions match “${search.trim()}”.` : filter === 'archived' ? 'No archived missions.' : 'No missions match this view yet.'}</p>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
            {search.trim() && <button className="btn" onClick={() => setSearch('')}><Icon name="close" /> Clear search</button>}
            {filter !== 'archived' && <button className="btn primary" onClick={() => openEditor()}><Icon name="plus" /> New mission</button>}
          </div>
        </div>
      )}
    </div>
  );
}
