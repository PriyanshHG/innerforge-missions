import { create } from 'zustand';
import { today } from '../domain/analytics';
import { looksLegacy, migrateLegacy } from '../domain/legacy';
import { validateState } from '../domain/schema';
import { ticksFromDraft } from '../domain/ticks';
import type {
  Config,
  Filter,
  SortKey,
  Task,
  TaskDraft,
  TrackerState,
  View,
} from '../domain/types';
import { loadState } from './persist';

let toastId = 0;

export interface ToastMessage {
  id: number;
  message: string;
  action?: 'undo';
}

interface Store {
  state: TrackerState;
  view: View;
  filter: Filter;
  search: string;
  sort: SortKey;
  past: TrackerState[];
  future: TrackerState[];
  toast: ToastMessage | null;
  paletteOpen: boolean;
  editorId: string | null;

  setView: (view: View) => void;
  setFilter: (filter: Filter) => void;
  setSearch: (search: string) => void;
  setSort: (sort: SortKey) => void;
  openEditor: (id?: string) => void;
  closeEditor: () => void;
  setPalette: (open: boolean) => void;
  notify: (message: string, action?: 'undo') => void;
  dismissToast: () => void;
  commit: (next: TrackerState, message?: string, action?: 'undo') => void;
  toggleTick: (taskId: string, tickId: string) => void;
  saveTask: (draft: TaskDraft) => void;
  deleteTask: (id: string) => void;
  toggleArchive: (id: string) => void;
  reorder: (fromId: string, toId: string) => void;
  setConfig: (patch: Partial<Config>) => void;
  resetProgress: () => void;
  replaceState: (next: TrackerState, message: string) => void;
  importPayload: (payload: unknown) => boolean;
  undo: () => void;
  redo: () => void;
}

const stamp = () => new Date().toISOString();

export const useTracker = create<Store>()((set, get) => ({
  state: loadState(),
  view: 'today',
  filter: 'all',
  search: '',
  sort: 'order',
  past: [],
  future: [],
  toast: null,
  paletteOpen: false,
  editorId: null,

  setView: (view) => set({ view, search: '' }),
  setFilter: (filter) => set({ filter }),
  setSearch: (search) => set({ search }),
  setSort: (sort) => set({ sort }),
  openEditor: (id) => set({ editorId: id ?? 'new' }),
  closeEditor: () => set({ editorId: null }),
  setPalette: (paletteOpen) => set({ paletteOpen }),
  notify: (message, action) => set({ toast: { id: ++toastId, message, action } }),
  dismissToast: () => set({ toast: null }),

  commit: (next, message, action) =>
    set((current) => ({
      state: { ...next, updatedAt: stamp() },
      past: [...current.past.slice(-29), current.state],
      future: [],
      ...(message ? { toast: { id: ++toastId, message, action } } : {}),
    })),

  toggleTick: (taskId, tickId) => {
    const { state } = get();
    const task = state.tasks.find((item) => item.id === taskId);
    const tick = task?.ticks.find((item) => item.id === tickId);
    if (!task || !tick) return;

    const wasDone = tick.done;
    const next: TrackerState = {
      ...state,
      tasks: state.tasks.map((item) =>
        item.id !== taskId
          ? item
          : {
              ...item,
              updatedAt: stamp(),
              ticks: item.ticks.map((candidate) => {
                if (candidate.id !== tickId) return candidate;
                if (candidate.done) {
                  const copy = { ...candidate, done: false };
                  delete copy.completedAt;
                  return copy;
                }
                return { ...candidate, done: true, completedAt: today() };
              }),
            },
      ),
    };
    get().commit(next, wasDone ? 'Tick undone' : 'Tick complete', 'undo');
  },

  saveTask: (draft) => {
    const { state } = get();
    const existing = draft.id ? state.tasks.find((item) => item.id === draft.id) : undefined;
    const now = stamp();
    const task: Task = {
      id: existing?.id ?? `t${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`,
      icon: draft.icon.trim() || '🎯',
      title: draft.title.trim() || 'Untitled mission',
      description: draft.description.trim(),
      color: draft.color,
      accent: draft.accent,
      background: draft.background,
      priority: draft.priority,
      animation: draft.animation,
      tags: draft.tags,
      notes: draft.notes,
      dueDate: draft.dueDate || undefined,
      startDate: draft.startDate || undefined,
      dailyTarget: Math.max(0, draft.dailyTarget),
      order: existing?.order ?? state.tasks.length,
      archived: existing?.archived ?? false,
      ticks: ticksFromDraft(draft, existing?.ticks),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };

    const tasks = existing
      ? state.tasks.map((item) => (item.id === task.id ? task : item))
      : [...state.tasks, task];
    get().commit({ ...state, tasks }, existing ? 'Mission updated' : 'Mission added', 'undo');
    set({ editorId: null });
  },

  deleteTask: (id) => {
    const { state } = get();
    get().commit({ ...state, tasks: state.tasks.filter((item) => item.id !== id) }, 'Mission deleted', 'undo');
    set({ editorId: null });
  },

  toggleArchive: (id) => {
    const { state } = get();
    const next: TrackerState = {
      ...state,
      tasks: state.tasks.map((item) =>
        item.id === id ? { ...item, archived: !item.archived, updatedAt: stamp() } : item,
      ),
    };
    get().commit(next, next.tasks.find((item) => item.id === id)?.archived ? 'Mission archived' : 'Mission restored', 'undo');
  },

  reorder: (fromId, toId) => {
    const { state } = get();
    const tasks = [...state.tasks];
    const from = tasks.findIndex((item) => item.id === fromId);
    const to = tasks.findIndex((item) => item.id === toId);
    if (from < 0 || to < 0 || from === to) return;
    const [moved] = tasks.splice(from, 1);
    tasks.splice(to, 0, moved);
    get().commit({ ...state, tasks: tasks.map((item, index) => ({ ...item, order: index })) }, 'Order updated', 'undo');
  },

  setConfig: (patch) => {
    const { state } = get();
    const config = { ...state.config, ...patch };
    if (config.endDate < config.startDate) {
      get().notify('The last day must be on or after the first day');
      return;
    }
    get().commit({ ...state, config }, 'Settings saved', 'undo');
  },

  resetProgress: () => {
    const { state } = get();
    get().commit(
      {
        ...state,
        tasks: state.tasks.map((item) => ({
          ...item,
          ticks: item.ticks.map((tick) => {
            const copy = { ...tick, done: false };
            delete copy.completedAt;
            return copy;
          }),
        })),
        legacyLog: {},
      },
      'Progress reset',
      'undo',
    );
  },

  replaceState: (next, message) => get().commit(next, message, 'undo'),

  importPayload: (payload) => {
    const wrapper = payload as Record<string, unknown> | null;
    const candidate = wrapper && typeof wrapper === 'object' && 'state' in wrapper ? wrapper.state : payload;
    const valid = validateState(candidate) ?? (looksLegacy(payload) ? migrateLegacy(payload) : null);
    if (!valid) {
      get().notify('That file is not a valid backup');
      return false;
    }
    get().commit(valid, 'Backup restored', 'undo');
    return true;
  },

  undo: () => {
    const current = get();
    if (!current.past.length) return;
    const previous = current.past[current.past.length - 1];
    set({
      state: previous,
      past: current.past.slice(0, -1),
      future: [current.state, ...current.future].slice(0, 30),
      toast: { id: ++toastId, message: 'Undone', action: 'undo' },
    });
  },

  redo: () => {
    const current = get();
    if (!current.future.length) return;
    const next = current.future[0];
    set({
      state: next,
      past: [...current.past.slice(-29), current.state],
      future: current.future.slice(1),
      toast: { id: ++toastId, message: 'Redone', action: 'undo' },
    });
  },
}));
