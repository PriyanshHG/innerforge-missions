import { diffDays, today } from '../domain/analytics';
import type { Config } from '../domain/types';

export function periodLength(config: Config): number {
  return Math.max(1, diffDays(config.startDate, config.endDate) + 1);
}

export function daysLeft(config: Config): number {
  const length = periodLength(config);
  const remaining = diffDays(today(), config.endDate) + 1;
  return Math.max(0, Math.min(length, remaining));
}

export function elapsedFraction(config: Config): number {
  return 1 - daysLeft(config) / periodLength(config);
}

export function displayTitle(config: Config): string {
  return config.title.replace('{n}', String(daysLeft(config)));
}
