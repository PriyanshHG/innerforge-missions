import { migrateLegacy } from '../domain/legacy';
import { validateState } from '../domain/schema';
import { seedState } from '../domain/seed';
import type { TrackerState } from '../domain/types';

const KEY = 'innerforge-missions/v3';
/** Pre-rename keys still read so existing data survives the rebrand. */
const VALIDATE_KEYS = [KEY, 'mission-tracker/v3'];
const OLD_KEYS = ['final14_2026_v2', 'final14_2026_v1'];

function unwrap(payload: unknown): unknown {
  if (!payload || typeof payload !== 'object') return payload;
  const wrapper = payload as Record<string, unknown>;
  return 'state' in wrapper ? wrapper.state : payload;
}

export function loadState(): TrackerState {
  for (const key of VALIDATE_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const parsed = validateState(unwrap(JSON.parse(raw)));
        if (parsed) return parsed;
      }
    } catch {
      /* corrupted storage → try the next key */
    }
  }

  for (const key of OLD_KEYS) {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const migrated = migrateLegacy(JSON.parse(raw));
        if (migrated) return migrated;
      }
    } catch {
      /* ignore */
    }
  }

  return seedState();
}

export function saveState(state: TrackerState): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ app: 'innerforge-missions', v: 3, state }));
  } catch {
    /* private mode or quota – the app keeps working in memory */
  }
}
