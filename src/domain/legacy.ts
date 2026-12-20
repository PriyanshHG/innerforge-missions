import { safeDate, safeHex } from './schema';
import type { Animation, Priority, Tick, TrackerState } from './types';

type RecordLike = Record<string, unknown>;

const asRecord = (value: unknown): RecordLike | null =>
  value && typeof value === 'object' && !Array.isArray(value) ? (value as RecordLike) : null;

const asString = (value: unknown, fallback = ''): string => (typeof value === 'string' ? value : fallback);
const asNumber = (value: unknown, fallback = 0): number =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

function legacyTicks(raw: RecordLike, done: boolean[]): Tick[] {
  const id = asString(raw.id, 'legacy');
  const pg = Math.max(0, Math.floor(asNumber(raw.pg)));
  const per = Math.max(1, Math.floor(asNumber(raw.per, 10)));
  const count = pg > 0 ? Math.ceil(pg / per) : Math.max(0, Math.floor(asNumber(raw.k)));
  const ticks: Tick[] = [];

  for (let i = 0; i < Math.min(count, 500); i += 1) {
    ticks.push({
      id: `${id}-c${i}`,
      label: pg > 0 ? `Pages ${i * per + 1}–${Math.min(pg, (i + 1) * per)}` : String(i + 1),
      kind: pg > 0 ? 'pages' : 'count',
      done: Boolean(done[i]),
    });
  }

  const steps = Array.isArray(raw.x)
    ? raw.x.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];
  steps.forEach((label, index) => {
    ticks.push({
      id: `${id}-s${index}`,
      label: label.trim(),
      kind: 'step',
      done: Boolean(done[count + index]),
    });
  });

  return ticks;
}

/** Accepts either a raw v2 state or the exported `{ app, v, state }` backup wrapper. */
export function looksLegacy(input: unknown): boolean {
  const outer = asRecord(input);
  if (!outer) return false;
  const inner = asRecord(outer.state) ?? outer;
  return Array.isArray(inner.tasks);
}

export function migrateLegacy(input: unknown): TrackerState | null {
  const outer = asRecord(input);
  if (!outer) return null;
  const inner = asRecord(outer.state) ?? outer;
  if (!Array.isArray(inner.tasks)) return null;

  const cfg = asRecord(inner.cfg);
  const start = safeDate(cfg?.start, '2026-12-16');
  const endRaw = safeDate(cfg?.end, '2026-12-31');
  const end = endRaw >= start ? endRaw : start;
  const rawTheme = asString(inner.theme);
  const theme = rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : 'system';

  const stored = asRecord(inner.t);
  const legacyLog: Record<string, number> = {};
  const rawLog = asRecord(inner.log);
  if (rawLog) {
    for (const [day, value] of Object.entries(rawLog)) {
      if (/^\d{4}-\d{2}-\d{2}$/.test(day)) legacyLog[day] = Math.max(0, Math.floor(asNumber(value)));
    }
  }

  const tasks = inner.tasks.map((entry, index) => {
    const raw = asRecord(entry);
    if (!raw) return null;
    const id = asString(raw.id, `legacy-${index}`);
    const flags = Array.isArray(stored?.[id]) ? (stored![id] as unknown[]) : [];
    const color = safeHex(raw.c);
    const priority: Priority = asNumber(raw.p, 1) === 2 ? 'also' : 'core';
    const animation: Animation =
      raw.an === 'glow' || raw.an === 'none' ? raw.an : 'confetti';

    return {
      id,
      icon: asString(raw.i, '🎯').slice(0, 8) || '🎯',
      title: asString(raw.n, 'Untitled mission') || 'Untitled mission',
      description: asString(raw.d),
      color,
      accent: safeHex(raw.ac, color),
      background: safeHex(raw.bg, color),
      priority,
      animation,
      tags: [],
      notes: '',
      dailyTarget: 0,
      order: index,
      archived: false,
      ticks: legacyTicks(raw, flags.map(Boolean)),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }).filter((task): task is NonNullable<typeof task> => task !== null);

  return {
    version: 3,
    config: {
      title: asString(cfg?.title, 'PriyanshHG') || 'PriyanshHG',
      subtitle: asString(cfg?.sub, 'InnerForge Missions'),
      startDate: start,
      endDate: end,
      theme,
      accent: '#e02020',
      reduceMotion: false,
    },
    tasks,
    legacyLog,
    updatedAt: new Date().toISOString(),
  };
}
