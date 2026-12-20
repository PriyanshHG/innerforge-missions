import type { CSSProperties } from 'react';
import {
  activeTasks,
  dailyCounts,
  formatDayMonth,
  projection,
  taskDone,
  today,
  totals,
  velocity,
} from '../domain/analytics';
import { daysLeft, periodLength } from '../lib/period';
import { useTracker } from '../store/useTracker';
import { BurnUpChart, DailyBars, Heatmap, MissionBars } from './Charts';
import { Icon } from './Icon';
import { Stat } from './Stat';

export function InsightsView() {
  const state = useTracker((s) => s.state);
  const left = daysLeft(state.config);
  const period = periodLength(state.config);
  const summary = totals(state.tasks);
  const counts = dailyCounts(state);
  const rate = velocity(counts, today(), 7);
  const forecast = projection(summary.remaining, rate, today(), state.config.endDate);
  const missions = activeTasks(state.tasks);
  const completedMissions = missions.filter((task) => task.ticks.length > 0 && task.ticks.every((tick) => tick.done)).length;
  const pace = summary.remaining === 0 ? 0 : Math.ceil(summary.remaining / Math.max(1, left));

  const slippageValue = forecast.slippage === null
    ? '—'
    : forecast.slippage > 0
      ? `+${forecast.slippage}d late`
      : forecast.slippage === 0
        ? 'On time'
        : `${Math.abs(forecast.slippage)}d early`;
  const slippageTone = forecast.slippage === null ? 'neutral' : forecast.slippage > 0 ? 'warn' : 'good';
  const finishTone = forecast.finishDate ? (forecast.slippage !== null && forecast.slippage > 0 ? 'warn' : 'good') : 'neutral';

  let insight;
  if (summary.total === 0) {
    insight = <>Add a mission and log a few ticks — your pace, projection and consistency will be calculated here automatically.</>;
  } else if (summary.remaining === 0) {
    insight = <>Every tick is complete. Nothing left to forecast — <strong>enjoy the finish.</strong></>;
  } else if (rate > 0 && forecast.finishDate) {
    insight = (
      <>
        At your recent pace of <strong>{rate} tick{rate === 1 ? '' : 's'} per day</strong>, you are projected to finish on{' '}
        <strong>{formatDayMonth(forecast.finishDate)}</strong>.{' '}
        {forecast.slippage !== null && forecast.slippage > 0
          ? `That is ${forecast.slippage} day${forecast.slippage === 1 ? '' : 's'} past your ${formatDayMonth(state.config.endDate)} deadline — about ${pace} per day closes the gap.`
          : 'That is on or ahead of your deadline.'}
      </>
    );
  } else {
    insight = (
      <>
        Your forecast appears once you log a few ticks this week. To finish on time from today, aim for{' '}
        <strong>{pace} tick{pace === 1 ? '' : 's'} per day</strong>.
      </>
    );
  }

  return (
    <div className="view">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><i className="eyebrow-dot" />Insights</div>
          <h1>The bigger picture<span>Measured, not guessed.</span></h1>
          <p>Your pace, your projection, and where the momentum is coming from.</p>
        </div>
        <div className="countdown" aria-label={`${summary.percent}% of all ticks complete`}>
          <div className="countdown-head"><Icon name="chart" /><span>Overall completion</span></div>
          <div className="countdown-body"><b>{summary.percent}%</b></div>
          <div className="countdown-track"><i style={{ width: `${summary.percent}%` }} /></div>
          <div className="countdown-foot"><span>{summary.done} of {summary.total} ticks</span><span>{left} day{left === 1 ? '' : 's'} left</span></div>
        </div>
      </section>

      <section className="stats" aria-label="Insight summary">
        <Stat value={summary.total} label="Total ticks" icon="layers" hint={`${missions.length} active mission${missions.length === 1 ? '' : 's'}`} />
        <Stat value={rate} label="7-day velocity" icon="bolt" hint="Ticks per day" />
        <Stat value={left} label="Days left" icon="clock" hint={`${period - left} of ${period} days elapsed`} />
        <Stat value={forecast.finishDate ? formatDayMonth(forecast.finishDate) : '—'} label="Projected finish" icon="flag" tone={finishTone} hint={forecast.finishDate ? `At ${rate}/day` : 'Needs activity this week'} textValue />
        <Stat value={slippageValue} label="Against deadline" icon="trend" tone={slippageTone} hint={`Deadline ${formatDayMonth(state.config.endDate)}`} textValue />
        <Stat value={missions.length} label="Active missions" icon="missions" hint={`${completedMissions} completed`} />
      </section>

      <section className="charts">
        <div className="panel chart-panel">
          <div className="panel-head">
            <div className="panel-head-main"><h2>Burn-up</h2><p>Reality against the ideal line</p></div>
            <span className="pill neutral">{summary.done}/{summary.total}</span>
          </div>
          <BurnUpChart state={state} />
          <div className="legend"><span><i />Actual progress</span><span><i className="dash" />Ideal pace</span></div>
        </div>
        <div className="panel chart-panel">
          <div className="panel-head">
            <div className="panel-head-main"><h2>Daily output</h2><p>Ticks completed per day</p></div>
          </div>
          <DailyBars state={state} />
          <div className="legend"><span><i className="bar-swatch" />Completed</span><span><i className="bar-swatch today" />Today</span></div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head">
          <div className="panel-title">
            <span className="panel-title-icon"><Icon name="layers" /></span>
            <div><h2>Completion by mission</h2><p>Progress and the daily pace required to finish on time</p></div>
          </div>
        </div>
        <MissionBars tasks={missions} daysLeft={left} />
      </section>

      <section className="panel">
        <div className="panel-head">
          <div className="panel-title">
            <span className="panel-title-icon"><Icon name="calendar" /></span>
            <div><h2>Consistency</h2><p>Activity over the last 12 weeks</p></div>
          </div>
        </div>
        <Heatmap state={state} />
      </section>

      <section className="panel">
        <div className="panel-head">
          <div className="panel-title">
            <span className="panel-title-icon"><Icon name="missions" /></span>
            <div><h2>Mission breakdown</h2><p>{state.config.startDate} → {state.config.endDate}</p></div>
          </div>
        </div>
        <div className="table-wrap">
          <table className="report-table">
            <thead>
              <tr><th>Mission</th><th>Priority</th><th>Done</th><th>Total</th><th>Progress</th><th>Per day</th></tr>
            </thead>
            <tbody>
              {missions.map((task) => {
                const done = taskDone(task);
                const total = task.ticks.length;
                const percent = total ? Math.round((done / total) * 100) : 0;
                return (
                  <tr key={task.id} className={total > 0 && done === total ? 'row-done' : undefined} style={{ '--tint': task.color } as CSSProperties}>
                    <td>
                      <div className="table-task"><span className="task-icon small">{task.icon}</span><span title={task.title}>{task.title}</span></div>
                    </td>
                    <td><span className={`badge ${task.priority === 'core' ? 'core' : 'also'}`}>{task.priority === 'core' ? 'Core' : 'Also'}</span></td>
                    <td className="num">{done}</td>
                    <td className="num">{total}</td>
                    <td>
                      <div className="table-progress">
                        <div className="progress"><i style={{ width: `${percent}%` }} /></div>
                        <b>{percent}%</b>
                      </div>
                    </td>
                    <td className="num">{total - done === 0 ? '—' : Math.ceil((total - done) / Math.max(1, left))}</td>
                  </tr>
                );
              })}
              {!missions.length && (
                <tr><td colSpan={6} className="muted" style={{ textAlign: 'center', padding: '26px 10px' }}>No active missions yet.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="insight-note" aria-label="Forecast note">
        <Icon name="spark" />
        <div>{insight}</div>
      </section>
    </div>
  );
}
