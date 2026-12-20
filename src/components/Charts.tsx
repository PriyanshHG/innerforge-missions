import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import {
  activeTasks,
  addDays,
  dailyCounts,
  diffDays,
  enumerateDays,
  formatDayMonth,
  parseDay,
  streak,
  taskDone,
  today,
} from '../domain/analytics';
import type { Task, TrackerState } from '../domain/types';

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/* ------------------------------------------------------------------ */
/*  Progress ring                                                      */
/* ------------------------------------------------------------------ */
export function ProgressRing({ percent }: { percent: number }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const radius = 78;
  const circumference = 2 * Math.PI * radius;
  const clamped = clamp(percent, 0, 100);

  return (
    <svg className="ring" viewBox="0 0 188 188" aria-hidden="true">
      <defs>
        <linearGradient id={`ring-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--accent)" />
          <stop offset="100%" stopColor="var(--accent-2)" />
        </linearGradient>
      </defs>
      <circle className="ring-track" cx="94" cy="94" r={radius} fill="none" strokeWidth="13" />
      <circle
        className="ring-value"
        cx="94"
        cy="94"
        r={radius}
        fill="none"
        stroke={`url(#ring-${uid})`}
        strokeWidth="13"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - clamped / 100)}
        transform="rotate(-90 94 94)"
      />
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Burn-up chart                                                      */
/* ------------------------------------------------------------------ */
const BW = 620;
const BH = 252;
const BPL = 40;
const BPR = 16;
const BPT = 34;
const BPB = 30;

export function BurnUpChart({ state }: { state: TrackerState }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [hover, setHover] = useState<number | null>(null);
  const days = enumerateDays(state.config.startDate, state.config.endDate, 120);
  const counts = dailyCounts(state);
  const active = activeTasks(state.tasks);
  const total = active.reduce((sum, task) => sum + task.ticks.length, 0);
  const done = active.reduce((sum, task) => sum + taskDone(task), 0);
  const now = today();
  const hasStarted = now >= state.config.startDate;
  const lastIndex = days.length ? clamp(diffDays(state.config.startDate, now), 0, days.length - 1) : 0;

  let actual: number[] = [];
  if (hasStarted && days.length) {
    let inWindow = 0;
    for (let index = 0; index <= lastIndex; index += 1) inWindow += counts[days[index]] || 0;
    let running = Math.max(0, done - inWindow);
    actual = days.slice(0, lastIndex + 1).map((day) => {
      running += counts[day] || 0;
      return Math.min(total, running);
    });
    actual[actual.length - 1] = done;
  }

  const ideal = days.map((_, index) => (total * index) / Math.max(1, days.length - 1));
  const x = (index: number) => BPL + (index * (BW - BPL - BPR)) / Math.max(1, days.length - 1);
  const y = (value: number) => BH - BPB - (value / Math.max(1, total)) * (BH - BPT - BPB);
  const path = (values: number[]) =>
    values.map((value, index) => `${index ? 'L' : 'M'}${x(index).toFixed(1)},${y(value).toFixed(1)}`).join(' ');
  const actualPath = actual.length ? path(actual) : '';
  const areaPath = actual.length
    ? `${actualPath} L${x(actual.length - 1).toFixed(1)},${y(0).toFixed(1)} L${x(0).toFixed(1)},${y(0).toFixed(1)} Z`
    : '';
  const xTickIndices = Array.from(new Set([0, 0.25, 0.5, 0.75, 1].map((fraction) => Math.round((days.length - 1) * fraction))));

  const hoverDay = hover !== null ? days[hover] : undefined;
  const hoverActual = hover !== null && hover < actual.length ? actual[hover] : null;
  const hoverLabel = hoverDay
    ? `${formatDayMonth(hoverDay)} · ${hoverActual !== null ? `${hoverActual} of ${total} ticks` : `ideal ${Math.round(ideal[hover ?? 0] ?? 0)}`}`
    : '';
  const tipWidth = 164;
  const tipHeight = 27;
  const tipX = hover !== null ? clamp(x(hover) - tipWidth / 2, BPL, BW - BPR - tipWidth) : 0;
  const step = (BW - BPL - BPR) / Math.max(1, days.length - 1);

  return (
    <svg className="chart" viewBox={`0 0 ${BW} ${BH}`} role="img" aria-label="Burn-up chart of completed ticks versus the ideal pace">
      <title>Burn-up chart</title>
      <desc>Completed ticks compared with the ideal linear pace across the mission window.</desc>
      <defs>
        <linearGradient id={`burn-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.38" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
        </linearGradient>
      </defs>

      {[0, 0.25, 0.5, 0.75, 1].map((fraction) => (
        <g key={fraction}>
          <line className="grid-line" x1={BPL} x2={BW - BPR} y1={y(total * fraction)} y2={y(total * fraction)} />
          <text className="axis-text" x={BPL - 8} y={y(total * fraction) + 3.5} textAnchor="end">{Math.round(total * fraction)}</text>
        </g>
      ))}

      <path className="ideal" d={path(ideal)} />
      {areaPath && <path d={areaPath} fill={`url(#burn-${uid})`} />}
      {actualPath && <path className="actual" d={actualPath} />}

      {actual.length > 0 && (
        <>
          <circle className="dot-halo" cx={x(actual.length - 1)} cy={y(actual[actual.length - 1])} r="12" />
          <circle cx={x(actual.length - 1)} cy={y(actual[actual.length - 1])} r="5" fill="var(--accent-2)" stroke="var(--surface)" strokeWidth="2" />
        </>
      )}

      {done === 0 && hover === null && (
        <text className="chart-empty-text" x={BPL + (BW - BPL - BPR) * 0.6} y={BPT + 28} textAnchor="middle">
          Your progress will draw here
        </text>
      )}

      {xTickIndices.map((index) => (
        <text key={index} className="axis-text" x={x(index)} y={BH - 9} textAnchor={index === 0 ? 'start' : index === days.length - 1 ? 'end' : 'middle'}>
          {formatDayMonth(days[index])}
        </text>
      ))}

      {hover !== null && hoverDay && (
        <g pointerEvents="none">
          <line className="hover-line" x1={x(hover)} x2={x(hover)} y1={BPT} y2={BH - BPB} />
          {hoverActual !== null && (
            <circle cx={x(hover)} cy={y(hoverActual)} r="5.5" fill="var(--accent-2)" stroke="var(--surface)" strokeWidth="2" />
          )}
          <rect className="tip-bg" x={tipX} y="3" width={tipWidth} height={tipHeight} rx="9" />
          <text className="tip-text" x={tipX + tipWidth / 2} y="20.5" textAnchor="middle">{hoverLabel}</text>
        </g>
      )}

      {days.map((day, index) => {
        const left = index === 0 ? BPL : Math.max(BPL, x(index) - step / 2);
        const right = index === days.length - 1 ? BW - BPR : Math.min(BW - BPR, x(index) + step / 2);
        return (
          <rect
            key={day}
            x={left}
            y={BPT}
            width={Math.max(0, right - left)}
            height={BH - BPT - BPB}
            fill="transparent"
            onMouseEnter={() => setHover(index)}
            onMouseLeave={() => setHover(null)}
          />
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Daily momentum bars                                                */
/* ------------------------------------------------------------------ */
const DW = 520;
const DH = 252;
const DPL = 32;
const DPR = 12;
const DPT = 34;
const DPB = 30;

export function DailyBars({ state }: { state: TrackerState }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [hover, setHover] = useState<number | null>(null);
  const days = enumerateDays(state.config.startDate, state.config.endDate, 40);
  const counts = dailyCounts(state);
  const values = days.map((day) => counts[day] || 0);
  const max = Math.max(1, ...values);
  const current = today();
  const plotW = DW - DPL - DPR;
  const plotH = DH - DPT - DPB;
  const step = plotW / Math.max(1, days.length);
  const barWidth = Math.max(4, Math.min(22, step * 0.56));
  const xCenter = (index: number) => DPL + step * (index + 0.5);
  const y = (value: number) => DH - DPB - (value / max) * plotH;
  const total = values.reduce((sum, value) => sum + value, 0);
  const todayIndex = days.indexOf(current);

  const hoverDay = hover !== null ? days[hover] : undefined;
  const hoverValue = hover !== null ? values[hover] : 0;
  const tipWidth = 132;
  const tipHeight = 27;
  const tipX = hover !== null ? clamp(xCenter(hover) - tipWidth / 2, DPL, DW - DPR - tipWidth) : 0;

  return (
    <svg className="chart" viewBox={`0 0 ${DW} ${DH}`} role="img" aria-label="Ticks completed each day">
      <title>Daily momentum</title>
      <desc>Bar chart showing how many ticks were completed on each day of the mission window.</desc>
      <defs>
        <linearGradient id={`bars-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--accent)" stopOpacity="0.95" />
          <stop offset="1" stopColor="var(--accent)" stopOpacity="0.45" />
        </linearGradient>
      </defs>

      {[0, 0.5, 1].map((fraction) => (
        <g key={fraction}>
          <line className="grid-line" x1={DPL} x2={DW - DPR} y1={y(max * fraction)} y2={y(max * fraction)} />
          <text className="axis-text" x={DPL - 7} y={y(max * fraction) + 3.5} textAnchor="end">{Math.round(max * fraction)}</text>
        </g>
      ))}

      {todayIndex >= 0 && todayIndex < days.length && (
        <rect x={DPL + step * todayIndex + 1} y={DPT - 10} width={Math.max(2, step - 2)} height={plotH + 10} rx="6" fill="var(--accent-2)" opacity="0.07" />
      )}

      {days.map((day, index) => {
        const value = values[index];
        const isToday = day === current;
        const barHeight = (value / max) * plotH;
        const active = hover === index;
        const opacity = hover === null ? (isToday ? 1 : 0.9) : active ? 1 : 0.3;
        return (
          <g key={`bar-${day}`}>
            {value > 0 && (
              <text
                className={`bar-value${isToday ? ' today' : ''}`}
                x={xCenter(index)}
                y={y(value) - 6}
                textAnchor="middle"
                opacity={hover === null || active ? 1 : 0.35}
              >
                {value}
              </text>
            )}
            {value > 0 && (
              <rect
                className="bar"
                x={xCenter(index) - barWidth / 2}
                y={y(value)}
                width={barWidth}
                height={Math.max(1, barHeight)}
                rx={Math.min(6, barWidth / 2)}
                fill={isToday ? 'var(--accent-2)' : `url(#bars-${uid})`}
                opacity={opacity}
              />
            )}
          </g>
        );
      })}

      {total === 0 && hover === null && (
        <text className="chart-empty-text" x={DPL + plotW / 2} y={DPT + 30} textAnchor="middle">
          No ticks yet — momentum starts here
        </text>
      )}

      {days.map((day, index) => {
        const showLabel = days.length <= 20 || index % 3 === 0 || index === days.length - 1 || day === current;
        return showLabel ? (
          <text key={`label-${day}`} className={`axis-text${day === current ? ' axis-today' : ''}`} x={xCenter(index)} y={DH - 9} textAnchor="middle">
            {parseDay(day).getDate()}
          </text>
        ) : null;
      })}

      {hover !== null && hoverDay && (
        <g pointerEvents="none">
          <rect className="tip-bg" x={tipX} y="3" width={tipWidth} height={tipHeight} rx="9" />
          <text className="tip-text" x={tipX + tipWidth / 2} y="20.5" textAnchor="middle">
            {`${formatDayMonth(hoverDay)} · ${hoverValue} tick${hoverValue === 1 ? '' : 's'}`}
          </text>
        </g>
      )}

      {days.map((day, index) => (
        <rect
          key={`hit-${day}`}
          x={DPL + step * index}
          y={DPT}
          width={step}
          height={plotH}
          fill="transparent"
          onMouseEnter={() => setHover(index)}
          onMouseLeave={() => setHover(null)}
        />
      ))}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Activity heatmap (last 12 weeks)                                   */
/* ------------------------------------------------------------------ */
const WEEKS = 12;
const WEEKDAY_ROWS = 7;

export function Heatmap({ state }: { state: TrackerState }) {
  const counts = dailyCounts(state);
  const end = today();
  const endDay = parseDay(end);
  const endDow = (endDay.getDay() + 6) % 7; // Monday = 0
  const start = addDays(end, -endDow - (WEEKS - 1) * 7);
  const days = Array.from({ length: WEEKS * WEEKDAY_ROWS }, (_, index) => addDays(start, index));
  const pastCounts = days.map((day) => (day <= end ? counts[day] || 0 : 0));
  const max = Math.max(1, ...pastCounts);
  const level = (value: number) => (value <= 0 ? 0 : Math.min(4, Math.max(1, Math.ceil((value / max) * 4))));

  const activeDays = days.filter((day, index) => day <= end && pastCounts[index] > 0).length;
  const elapsedDays = days.filter((day) => day <= end).length;
  const totalTicks = pastCounts.reduce((sum, value) => sum + value, 0);
  const bestDay = Math.max(0, ...pastCounts);
  const streakDays = streak(counts, end);

  const monthLabels: { column: number; label: string }[] = [];
  for (let column = 0; column < WEEKS; column += 1) {
    const weekStart = days[column * WEEKDAY_ROWS];
    const label = parseDay(weekStart).toLocaleDateString('en-US', { month: 'short' });
    if (column === 0 || label !== monthLabels[monthLabels.length - 1]?.label) monthLabels.push({ column, label });
  }
  const dayLabels = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'];

  return (
    <div className="heat-layout">
      <div className="heat-main">
        <div className="heat-months" aria-hidden="true">
          {Array.from({ length: WEEKS }, (_, column) => (
            <span key={column}>{monthLabels.find((item) => item.column === column)?.label || ''}</span>
          ))}
        </div>
        <div className="heat-body">
          <div className="heat-days" aria-hidden="true">
            {dayLabels.map((label, index) => <span key={index}>{label}</span>)}
          </div>
          <div className="heat-grid" role="img" aria-label={`Activity heatmap for the last twelve weeks: ${totalTicks} ticks logged across ${activeDays} active days`}>
            {days.map((day, index) => {
              const value = pastCounts[index];
              const isFuture = day > end;
              return (
                <span
                  key={day}
                  className={`heat-cell l${level(value)}${day === end ? ' today' : ''}${isFuture ? ' future' : ''}`}
                  title={isFuture ? undefined : `${formatDayMonth(day)} · ${value} tick${value === 1 ? '' : 's'}`}
                />
              );
            })}
          </div>
        </div>
        <div className="heat-legend" aria-hidden="true">
          <span>Less</span><i /><i className="l1" /><i className="l2" /><i className="l3" /><i className="l4" /><span>More</span>
        </div>
      </div>
      <div className="heat-stats">
        <div className="heat-stat"><b className="tabular">{activeDays}<small> / {elapsedDays}</small></b><span>Active days</span></div>
        <div className="heat-stat"><b className="tabular">{totalTicks}</b><span>Ticks in 12 weeks</span></div>
        <div className="heat-stat"><b className="tabular">{bestDay}</b><span>Best single day</span></div>
        <div className="heat-stat"><b className="tabular">{streakDays}<small>{streakDays === 1 ? ' day' : ' days'}</small></b><span>Current streak</span></div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Completion by mission                                              */
/* ------------------------------------------------------------------ */
export function MissionBars({ tasks, daysLeft }: { tasks: Task[]; daysLeft: number }) {
  if (!tasks.length) return <p className="small muted" style={{ margin: 0 }}>No active missions yet.</p>;
  return (
    <div className="bar-list">
      {tasks.map((task) => {
        const done = taskDone(task);
        const total = task.ticks.length;
        const percent = total ? Math.round((done / total) * 100) : 0;
        const perDay = Math.ceil(Math.max(0, total - done) / Math.max(1, daysLeft));
        return (
          <div className="bar-row" key={task.id} style={{ '--tint': task.color } as CSSProperties}>
            <div className="bar-name">
              <span className="bar-emoji">{task.icon}</span>
              <span title={task.title}>{task.title}</span>
            </div>
            <div className="progress"><i style={{ width: `${percent}%` }} /></div>
            <div className="bar-meta">
              <b>{percent}%</b>
              <small>{total - done === 0 ? `${done}/${total} · done` : `${done}/${total} · ${perDay}/day`}</small>
            </div>
          </div>
        );
      })}
    </div>
  );
}
