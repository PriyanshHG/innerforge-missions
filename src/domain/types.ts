export type Theme = 'system' | 'light' | 'dark';
export type Priority = 'core' | 'also';
export type TickKind = 'count' | 'pages' | 'step';
export type Animation = 'confetti' | 'glow' | 'none';

export type View = 'today' | 'missions' | 'insights' | 'settings';
export type Filter = 'all' | 'core' | 'also' | 'open' | 'done' | 'archived';
export type SortKey = 'order' | 'progress' | 'title' | 'due';

export interface Tick {
  id: string;
  label: string;
  kind: TickKind;
  done: boolean;
  completedAt?: string;
}

export interface Task {
  id: string;
  icon: string;
  title: string;
  description: string;
  color: string;
  accent: string;
  background: string;
  priority: Priority;
  animation: Animation;
  tags: string[];
  notes: string;
  dueDate?: string;
  startDate?: string;
  dailyTarget: number;
  order: number;
  archived: boolean;
  ticks: Tick[];
  createdAt: string;
  updatedAt: string;
}

export interface Config {
  title: string;
  subtitle: string;
  startDate: string;
  endDate: string;
  theme: Theme;
  accent: string;
  reduceMotion: boolean;
}

export interface TrackerState {
  version: 3;
  config: Config;
  tasks: Task[];
  legacyLog: Record<string, number>;
  updatedAt: string;
}

export interface TaskDraft {
  id?: string;
  icon: string;
  title: string;
  description: string;
  color: string;
  accent: string;
  background: string;
  priority: Priority;
  animation: Animation;
  tags: string[];
  notes: string;
  dueDate?: string;
  startDate?: string;
  dailyTarget: number;
  tickMode: 'count' | 'pages' | 'step';
  count: number;
  totalPages: number;
  pagesPerTick: number;
  steps: string[];
  /** Keep ticks of other kinds when a mixed legacy mission keeps its primary tick mode. */
  preserveOtherKinds?: boolean;
}
