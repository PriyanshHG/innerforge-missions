import { describe, expect, it } from 'vitest';
import { addDays, dailyCounts, paceNeeded, projection, streak, totals, velocity } from './analytics';
import type { Task, TrackerState } from './types';

const task = (id: string, done: boolean[]): Task => ({
  id, icon: '🎯', title: id, description: '', color: '#7c5cff', accent: '#7c5cff', background: '#7c5cff',
  priority: 'core', animation: 'none', tags: [], notes: '', dailyTarget: 0, order: 0, archived: false,
  ticks: done.map((value, index) => ({ id: `${id}-${index}`, label: String(index + 1), kind: 'count' as const, done: value })),
  createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
});

const state = (tasks: Task[]): TrackerState => ({
  version: 3,
  config: { title: 'T', subtitle: 'S', startDate: '2026-12-16', endDate: '2026-12-31', theme: 'system' as const, accent: '#e02020', reduceMotion: false },
  tasks, legacyLog: {}, updatedAt: '2026-12-19T00:00:00.000Z',
});

describe('analytics', () => {
  it('sums totals and ignores archived missions', () => {
    const result = totals([task('a', [true, false]), task('b', [true, true]), { ...task('c', [true]), archived: true }]);
    expect(result).toEqual({ done: 3, total: 4, remaining: 1, percent: 75 });
  });

  it('attributes completions to the day they happened', () => {
    const result = state([{
      ...task('a', [true, true]),
      ticks: [
        { id: 'a-0', label: '1', kind: 'count', done: true, completedAt: '2026-12-17' },
        { id: 'a-1', label: '2', kind: 'count', done: true, completedAt: '2026-12-18' },
      ],
    }]);
    expect(dailyCounts(result)).toEqual({ '2026-12-17': 1, '2026-12-18': 1 });
  });

  it('counts a streak through yesterday when today is empty', () => {
    expect(streak({ '2026-12-16': 1, '2026-12-17': 2, '2026-12-18': 1 }, '2026-12-19')).toBe(3);
  });

  it('computes velocity and pace', () => {
    const counts = { '2026-12-19': 4, '2026-12-18': 3, '2026-12-17': 3 };
    expect(velocity(counts, '2026-12-19', 3)).toBe(3.3);
    expect(paceNeeded(10, 5)).toBe(2);
  });

  it('projects a finish date and slippage', () => {
    expect(projection(10, 2, '2026-12-19', '2026-12-25')).toEqual({ finishDate: '2026-12-24', slippage: -1, onTrack: true });
    expect(projection(10, 2, '2026-12-19', '2026-12-22')).toEqual({ finishDate: '2026-12-24', slippage: 2, onTrack: false });
    expect(projection(0, 0, '2026-12-19', '2026-12-22').onTrack).toBe(true);
  });

  it('adds days across month boundaries', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
  });
});
