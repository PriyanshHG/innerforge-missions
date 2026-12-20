import { describe, expect, it } from 'vitest';
import { looksLegacy, migrateLegacy } from './legacy';

const backup = {
  app: 'final14', v: 2,
  state: {
    cfg: { title: 'FINAL {n}', sub: '2026 Unleashed', start: '2026-12-16', end: '2026-12-31' },
    tasks: [
      { id: 'gfx', i: '🎨', n: 'Designs', d: '30 designs', c: '#a78bfa', p: 1, k: 2, x: ['Portfolio'] },
      { id: 'ms', i: '📖', n: 'Mastery', d: '', c: '#fb923c', p: 2, pg: 20, per: 10 },
    ],
    t: { gfx: [true, false, true] },
    log: { '2026-12-18': 2 },
    theme: 'light',
  },
};

describe('legacy migration', () => {
  it('detects both backup shapes', () => {
    expect(looksLegacy(backup)).toBe(true);
    expect(looksLegacy(backup.state)).toBe(true);
    expect(looksLegacy({ version: 3 })).toBe(false);
  });

  it('converts numbered, page and step ticks with progress', () => {
    const result = migrateLegacy(backup);
    expect(result).not.toBeNull();
    const [first, second] = result!.tasks;
    expect(first.ticks.map((tick) => tick.kind)).toEqual(['count', 'count', 'step']);
    expect(first.ticks.map((tick) => tick.done)).toEqual([true, false, true]);
    expect(second.ticks.map((tick) => tick.label)).toEqual(['Pages 1–10', 'Pages 11–20']);
    expect(second.priority).toBe('also');
    expect(result!.legacyLog).toEqual({ '2026-12-18': 2 });
    expect(result!.tasks.every((task) => task.ticks.every((tick) => !tick.completedAt))).toBe(true);
  });

  it('rejects unknown payloads', () => {
    expect(migrateLegacy({ hello: 'world' })).toBeNull();
  });
});
