import { z } from 'zod';
import type { TrackerState } from './types';

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Expected a #rrggbb color');
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected a YYYY-MM-DD date');

const tickSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  kind: z.enum(['count', 'pages', 'step']),
  done: z.boolean(),
  completedAt: isoDate.optional(),
});

const taskSchema = z.object({
  id: z.string().min(1),
  icon: z.string().default('🎯'),
  title: z.string().min(1),
  description: z.string().default(''),
  color: hex,
  accent: hex,
  background: hex,
  priority: z.enum(['core', 'also']).default('core'),
  animation: z.enum(['confetti', 'glow', 'none']).default('confetti'),
  tags: z.array(z.string()).default([]),
  notes: z.string().default(''),
  dueDate: isoDate.optional(),
  startDate: isoDate.optional(),
  dailyTarget: z.number().int().min(0).default(0),
  order: z.number().int().default(0),
  archived: z.boolean().default(false),
  ticks: z.array(tickSchema).default([]),
  createdAt: z.string().default(new Date().toISOString()),
  updatedAt: z.string().default(new Date().toISOString()),
});

const configSchema = z.object({
  title: z.string().default('PriyanshHG {n}'),
  subtitle: z.string().default('InnerForge Missions'),
  startDate: isoDate.default('2026-12-16'),
  endDate: isoDate.default('2026-12-31'),
  // Legacy payloads carried theme/accent; zod strips unknown keys so old
  // backups keep importing cleanly into the forced red-black config.
  reduceMotion: z.boolean().default(false),
});

export const trackerStateSchema = z
  .object({
    version: z.literal(3),
    config: configSchema,
    tasks: z.array(taskSchema),
    legacyLog: z.record(isoDate, z.number().int().min(0)).default({}),
    updatedAt: z.string(),
  })
  .refine((s) => s.config.endDate >= s.config.startDate, {
    message: 'The end date must be on or after the start date',
    path: ['config', 'endDate'],
  });

export function validateState(input: unknown): TrackerState | null {
  const result = trackerStateSchema.safeParse(input);
  return result.success ? (result.data as unknown as TrackerState) : null;
}

export function safeHex(value: unknown, fallback = '#7c5cff'): string {
  return typeof value === 'string' && /^#[0-9a-fA-F]{6}$/.test(value) ? value : fallback;
}

export function safeDate(value: unknown, fallback: string): string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback;
}
