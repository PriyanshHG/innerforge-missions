import type { CSSProperties, ReactNode } from 'react';
import {
  activeTasks,
  dailyCounts,
  formatDayMonth,
  formatLongDate,
  projection,
  statusLabel,
  streak,
  today,
  totals,
  velocity,
} from '../domain/analytics';
import { celebrate } from '../lib/celebrate';
import { daysLeft, displayTitle, elapsedFraction, periodLength } from '../lib/period';
import { useTracker } from '../store/useTracker';
import { BurnUpChart, DailyBars, Heatmap, ProgressRing } from './Charts';
import { Icon } from './Icon';
import { Stat, type StatTone } from './Stat';

export function TodayView() {
  const state = useTracker((s) => s.state);
  const toggleTick = useTracker((s) => s.toggleTick);
  const openEditor = useTracker((s) => s.openEditor);
  const setView = useTracker((s) => s.setView);

  const config = state.config;
  const left = daysLeft(config);
  const period = periodLength(config);
  const elapsed = elapsedFraction(config);
  const elapsedDays = period - left;
  const elapsedPercent = Math.round(elapsed * 100);

  const active = activeTasks(state.tasks);
  const summary = totals(state.tasks);
  const counts = dailyCounts(state);
  const rate = velocity(counts);
  const forecast = projection(summary.remaining, rate, today(), config.endDate);
  const streakDays = streak(counts);
  const status = statusLabel(summary.percent, elapsed, summary.total);
  const pace = summary.remaining === 0 ? 0 : Math.ceil(summary.remaining / Math.max(1, left));
  const idealNow = Math.ceil(summary.total * elapsed);
  const behind = Math.max(0, idealNow - summary.done);
  const bestDay = Math.max(0, ...Object.values(counts));

  const statusTone: StatTone = status === 'On track' || status === 'Complete' ? 'good' : status === 'Catch up' ? 'warn' : 'neutral';
  const pillTone = statusTone === 'good' ? 'good' : statusTone === 'warn' ? 'warn' : 'neutral';

  const focus = active
    .filter((task) => task.ticks.some((tick) => !tick.done))
    .sort((a, b) => {
      if (a.dueDate && b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate) return -1;
      if (b.dueDate) return 1;
      return a.order - b.order;
    })
    .slice(0, 4);

  let note: ReactNode;
  if (!summary.total) {
    note = <>Add your first mission and your progress will appear here.</>;
  } else if (summary.remaining === 0) {
    note = <>Every mission is complete. <b>Take a moment to enjoy it.</b></>;
  } else if (behind > 0) {
    note = <><b>{behind} tick{behind === 1 ? '' : 's'} behind</b> the ideal line. A {pace}-tick day puts you back on pace.</>;
  } else if (summary.done === 0) {
    note = <><b>Clean slate.</b> Complete {pace} tick{pace === 1 ? '' : 's'} a day to stay on pace.</>;
  } else {
    note = <><b>On or ahead of the ideal line.</b> Keep the rhythm — {pace} per day finishes on time.</>;
  }

  const message = summary.total === 0
    ? 'Add a mission to begin.'
    : summary.percent >= 100
      ? 'Every mission is complete. Unleashed.'
      : behind > 0
        ? 'One tick at a time.'
        : summary.done === 0
          ? 'Day one. Open a mission and tick your first item.'
          : 'Momentum is building. Keep going.';

  return (
    <div className="view">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><i className="eyebrow-dot" />{formatLongDate(today())}</div>
          <h1>{displayTitle(config).toUpperCase()}<span>{config.subtitle}</span></h1>
          <p>{active.length} active mission{active.length === 1 ? '' : 's'} · one finish line on {formatDayMonth(config.endDate)}. {message}</p>
        </div>
        <div className="countdown" aria-label={`${left} days left`}>
          <div className="countdown-head"><Icon name="calendar" /><span>Deadline · {formatDayMonth(config.endDate)}</span></div>
          <div className="countdown-body"><b>{left}</b><span>{left === 1 ? 'day left' : 'days left'}</span></div>
          <div className="countdown-track"><i style={{ width: `${elapsedPercent}%` }} /></div>
          <div className="countdown-foot"><span>{elapsedDays} of {period} days elapsed</span><span>{elapsedPercent}%</span></div>
        </div>
      </section>

      <section className="overview" aria-label="Progress overview">
        <div className="panel momentum-panel">
          <div className="panel-head">
            <h2>Overall progress</h2>
            <span className={`pill ${pillTone}`}>{status}</span>
          </div>
          <div className="momentum-body">
            <div className="ring-wrap">
              <ProgressRing percent={summary.percent} />
              <div className="ring-center">
                <b>{summary.percent}<small>%</small></b>
                <span>complete</span>
              </div>
            </div>
            <div className="momentum-copy">
              <div className="momentum-caption"><b>{summary.done}</b> of {summary.total} ticks complete</div>
              <div className="momentum-note"><Icon name="spark" /><span>{note}</span></div>
            </div>
          </div>
        </div>

        <div className="stats" aria-label="Progress summary">
          <Stat value={`${summary.percent}%`} label="Complete" icon="target" tone={summary.percent >= 100 && summary.total > 0 ? 'good' : 'accent'} hint={`${summary.done} of ${summary.total} ticks`} />
          <Stat value={summary.done} label="Ticks done" icon="check" hint={`${rate}/day · 7-day average`} />
          <Stat value={summary.remaining} label="Remaining" icon="layers" hint={`${pace}/day to finish on time`} />
          <Stat value={pace} label="Needed per day" icon="clock" hint={`${left} day${left === 1 ? '' : 's'} remaining`} />
          <Stat value={streakDays} label="Day streak" icon="flame" tone={streakDays > 0 ? 'good' : 'neutral'} hint={bestDay ? `Best day: ${bestDay} tick${bestDay === 1 ? '' : 's'}` : 'No ticks logged yet'} />
          <Stat value={status} label="Pace status" icon="trend" tone={statusTone} hint={summary.total ? `Ideal by today: ${idealNow} ticks` : 'Waiting for missions'} textValue />
        </div>
      </section>

      <section className="charts">
        <div className="panel chart-panel">
          <div className="panel-head">
            <div className="panel-head-main"><h2>Burn-up</h2><p>Completed ticks against the ideal pace</p></div>
            <span className="pill neutral">{summary.done}/{summary.total}</span>
          </div>
          <BurnUpChart state={state} />
          <div className="legend"><span><i />Actual progress</span><span><i className="dash" />Ideal pace</span></div>
        </div>
        <div className="panel chart-panel">
          <div className="panel-head">
            <div className="panel-head-main"><h2>Daily momentum</h2><p>{counts[today()] || 0} today · {rate}/day average</p></div>
          </div>
          <DailyBars state={state} />
          <div className="legend"><span><i className="bar-swatch" />Completed</span><span><i className="bar-swatch today" />Today</span></div>
        </div>
      </section>

      <section className="panel focus-panel">
        <div className="panel-head">
          <div className="panel-title">
            <span className="panel-title-icon"><Icon name="target" /></span>
            <div><h2>Today&rsquo;s focus</h2><p>Your next best tick across {focus.length ? `${focus.length} mission${focus.length === 1 ? '' : 's'}` : 'all missions'}</p></div>
          </div>
          <p>{forecast.finishDate ? `Projected finish ${formatDayMonth(forecast.finishDate)} at ${rate}/day` : summary.total ? 'Tick something to unlock your forecast' : 'Nothing scheduled yet'}</p>
        </div>
        {focus.length ? (
          <div className="focus-list">
            {focus.map((task) => {
              const next = task.ticks.find((tick) => !tick.done);
              if (!next) return null;
              const done = task.ticks.length - task.ticks.filter((tick) => !tick.done).length;
              return (
                <button
                  key={task.id}
                  className="step focus-item"
                  style={{ '--tint': task.color } as CSSProperties}
                  aria-label={`Complete ${next.label} for ${task.title}`}
                  onClick={(event) => {
                    toggleTick(task.id, next.id);
                    if (task.animation !== 'none') celebrate(event.clientX, event.clientY, task.color);
                  }}
                >
                  <span className="check"><Icon name="check" /></span>
                  <span className="step-icon">{task.icon}</span>
                  <span className="step-copy">
                    <strong>{task.title}</strong>
                    <small>Next: <b>{next.label}</b></small>
                  </span>
                  <span className="step-count">{done}/{task.ticks.length}</span>
                  <Icon name="chevron" className="step-chevron" />
                </button>
              );
            })}
          </div>
        ) : (
          <div className="empty">
            <div className="big">{active.length ? '🎉' : '✨'}</div>
            <p>{active.length ? 'Every mission is complete. Nothing open right now.' : 'Start by adding your first mission.'}</p>
            <button className="btn primary" onClick={() => openEditor()}><Icon name="plus" /> New mission</button>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head">
          <div className="panel-title">
            <span className="panel-title-icon"><Icon name="calendar" /></span>
            <div><h2>Consistency</h2><p>Last 12 weeks · small steps, every day</p></div>
          </div>
          <button className="link-btn" onClick={() => setView('insights')}>Open insights <Icon name="chevron" /></button>
        </div>
        <Heatmap state={state} />
      </section>
    </div>
  );
}
