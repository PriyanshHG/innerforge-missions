import { describe, expect, it } from 'vitest';
import { backupJson, csvText, markdownText } from './exporters';
import type { TrackerState } from '../domain/types';

const state: TrackerState = {
  version: 3,
  config: { title: 'FINAL {n}', subtitle: 'S', startDate: '2026-12-16', endDate: '2026-12-31', theme: 'system' as const, accent: '#e02020', reduceMotion: false },
  tasks: [{
    id: 'a', icon: '🎯', title: 'Say "hi", again', description: '', color: '#7c5cff', accent: '#7c5cff', background: '#7c5cff',
    priority: 'core', animation: 'none', tags: [], notes: '', dailyTarget: 0, order: 0, archived: false,
    ticks: [{ id: 'a-0', label: '1', kind: 'count', done: true, completedAt: '2026-12-19' }],
    createdAt: '2026-01-01T00:00:00.000Z', updatedAt: '2026-01-01T00:00:00.000Z',
  }],
  legacyLog: {}, updatedAt: '2026-12-19T00:00:00.000Z',
};

describe('exporters', () => {
  it('quotes CSV fields and includes completion dates', () => {
    const csv = csvText(state);
    expect(csv).toContain('"Say ""hi"", again"');
    expect(csv).toContain('2026-12-19');
  });

  it('writes a versioned backup', () => {
    expect(JSON.parse(backupJson(state)).v).toBe(3);
  });

  it('writes a markdown report', () => {
    expect(markdownText(state)).toContain('| 🎯 Say "hi", again | Core | 1 | 1 | 100% |');
  });
});
