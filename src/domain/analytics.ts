import type { Task, TrackerState } from './types';

const DAY = 86_400_000;

export const isoDay = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

export const today = (): string => isoDay(new Date());

export const parseDay = (value: string): Date => new Date(`${value}T00:00:00`);

export const addDays = (value: string, amount: number): string => {
  const d = parseDay(value);
  d.setDate(d.getDate() + amount);
  return isoDay(d);
};

export const diffDays = (from: string, to: string): number =>
  Math.round((parseDay(to).getTime() - parseDay(from).getTime()) / DAY);

export function enumerateDays(start: string, end: string, cap = 400): string[] {
  const count = Math.max(0, Math.min(cap, diffDays(start, end) + 1));
  return Array.from({ length: count }, (_, i) => addDays(start, i));
}

export const activeTasks = (tasks: Task[]): Task[] => tasks.filter((task) => !task.archived);

export const taskDone = (task: Task): number => task.ticks.filter((tick) => tick.done).length;

export function totals(tasks: Task[]): { done: number; total: number; percent: number; remaining: number } {
  const active = activeTasks(tasks);
  const total = active.reduce((sum, task) => sum + task.ticks.length, 0);
  const done = active.reduce((sum, task) => sum + taskDone(task), 0);
  const remaining = Math.max(0, total - done);
  return { done, total, remaining, percent: total ? Math.round((done / total) * 100) : 0 };
}

/** Legacy history plus newly attributed completions. Old migrated ticks have no completedAt,
 *  so they contribute to overall progress but are not double-counted in the daily chart. */
export function dailyCounts(state: TrackerState): Record<string, number> {
  const result: Record<string, number> = { ...state.legacyLog };
  for (const task of activeTasks(state.tasks)) {
    for (const tick of task.ticks) {
      if (!tick.done || !tick.completedAt) continue;
      result[tick.completedAt] = (result[tick.completedAt] || 0) + 1;
    }
  }
  return result;
}

export function streak(counts: Record<string, number>, from = today()): number {
  let cursor = from;
  if (!counts[cursor]) cursor = addDays(cursor, -1);
  let result = 0;
  while (counts[cursor] > 0) {
    result += 1;
    cursor = addDays(cursor, -1);
  }
  return result;
}

export function velocity(counts: Record<string, number>, from = today(), window = 7): number {
  let sum = 0;
  for (let i = 0; i < window; i += 1) sum += counts[addDays(from, -i)] || 0;
  return Math.round((sum / window) * 10) / 10;
}

export const paceNeeded = (remaining: number, daysLeft: number): number =>
  remaining === 0 ? 0 : Math.ceil(remaining / Math.max(1, daysLeft));

export interface Projection {
  finishDate: string | null;
  slippage: number | null;
  onTrack: boolean;
}

export function projection(
  remaining: number,
  rate: number,
  from: string,
  endDate: string,
): Projection {
  if (remaining <= 0) return { finishDate: from, slippage: Math.min(0, diffDays(endDate, from)), onTrack: true };
  if (rate <= 0) return { finishDate: null, slippage: null, onTrack: false };
  const finishDate = addDays(from, Math.ceil(remaining / rate));
  const slippage = diffDays(endDate, finishDate);
  return { finishDate, slippage, onTrack: slippage <= 0 };
}

export function statusLabel(percent: number, elapsedFraction: number, total: number): string {
  if (!total) return 'No missions yet';
  if (percent >= 100) return 'Complete';
  if (percent + 1 >= elapsedFraction * 100) return 'On track';
  return 'Catch up';
}

export const formatDayMonth = (value: string): string =>
  parseDay(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

export const formatLongDate = (value: string): string =>
  parseDay(value).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
