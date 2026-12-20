import type { TaskDraft, Tick } from './types';

/** Rebuild ticks from the editor draft while preserving progress wherever identity is stable. */
export function ticksFromDraft(draft: TaskDraft, previous: Tick[] = []): Tick[] {
  const id = draft.id || 'new';
  const preserve = (index: number, fallbackId: string, label: string, kind: Tick['kind']): Tick => {
    const match = previous.find((tick) => tick.id === fallbackId) ?? previous[index];
    return {
      id: fallbackId,
      label,
      kind,
      done: match ? match.done : false,
      ...(match?.completedAt ? { completedAt: match.completedAt } : {}),
    };
  };

  let ticks: Tick[];
  if (draft.tickMode === 'step') {
    ticks = draft.steps
      .map((step) => step.trim())
      .filter(Boolean)
      .map((label, index) => preserve(index, `${id}-s${index}`, label, 'step'));
  } else if (draft.tickMode === 'pages') {
    const pages = Math.max(0, Math.floor(draft.totalPages));
    const per = Math.max(1, Math.floor(draft.pagesPerTick));
    ticks = Array.from({ length: Math.ceil(pages / per) }, (_, index) =>
      preserve(index, `${id}-p${index}`, `Pages ${index * per + 1}–${Math.min(pages, (index + 1) * per)}`, 'pages'),
    );
  } else {
    ticks = Array.from({ length: Math.max(0, Math.min(500, Math.floor(draft.count))) }, (_, index) =>
      preserve(index, `${id}-c${index}`, String(index + 1), 'count'),
    );
  }

  if (draft.preserveOtherKinds) {
    const generated = new Set(ticks.map((tick) => tick.id));
    ticks = [
      ...ticks,
      ...previous.filter((tick) => tick.kind !== draft.tickMode && !generated.has(tick.id)),
    ];
  }

  return ticks;
}
