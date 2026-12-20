import { describe, expect, it } from 'vitest';
import type { TaskDraft, Tick } from './types';
import { ticksFromDraft } from './ticks';

const draft = (patch: Partial<TaskDraft> = {}): TaskDraft => ({
  id: 't1',
  icon: '🎯',
  title: 'Mission',
  description: '',
  color: '#7c5cff',
  accent: '#7c5cff',
  background: '#7c5cff',
  priority: 'core',
  animation: 'none',
  tags: [],
  notes: '',
  dailyTarget: 0,
  tickMode: 'count',
  count: 2,
  totalPages: 0,
  pagesPerTick: 10,
  steps: [],
  ...patch,
});

const previous: Tick[] = [
  { id: 't1-c0', label: '1', kind: 'count', done: true, completedAt: '2026-12-18' },
  { id: 't1-s0', label: 'Portfolio', kind: 'step', done: false },
];

describe('ticksFromDraft', () => {
  it('preserves progress for stable tick ids', () => {
    const result = ticksFromDraft(draft(), previous);
    expect(result[0]).toEqual(previous[0]);
    expect(result[1].done).toBe(false);
  });

  it('keeps ticks of other kinds when a mixed mission keeps its mode', () => {
    const result = ticksFromDraft(draft({ preserveOtherKinds: true }), previous);
    expect(result.map((tick) => tick.id)).toEqual(['t1-c0', 't1-c1', 't1-s0']);
    expect(result[2]).toEqual(previous[1]);
  });

  it('drops old ticks when the tick type changes', () => {
    const result = ticksFromDraft(draft({ tickMode: 'step', steps: ['New step'] }), previous);
    expect(result.map((tick) => tick.id)).toEqual(['t1-s0']);
    expect(result[0].label).toBe('New step');
  });
});
