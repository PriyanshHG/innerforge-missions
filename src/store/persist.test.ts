import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { seedState } from '../domain/seed';
import { loadState, saveState } from './persist';

const values = new Map<string, string>();
const storage = {
  getItem: (key: string) => values.get(key) ?? null,
  setItem: (key: string, value: string) => { values.set(key, value); },
  removeItem: (key: string) => { values.delete(key); },
  clear: () => values.clear(),
  key: (index: number) => [...values.keys()][index] ?? null,
  get length() { return values.size; },
};

describe('persistence', () => {
  beforeEach(() => {
    values.clear();
    vi.stubGlobal('localStorage', storage);
  });

  afterEach(() => vi.unstubAllGlobals());

  it('restores the wrapped v3 state it wrote', () => {
    const state = seedState();
    state.config.title = 'Saved title';
    saveState(state);

    expect(loadState()).toEqual(state);
  });

  it('falls back to a seed when storage is corrupt', () => {
    values.set('innerforge-missions/v3', '{not json');
    expect(loadState().config.title).toBe('PriyanshHG {n}');
  });
});
