import { taskDone } from '../domain/analytics';
import type { TrackerState } from '../domain/types';

const quote = (value: unknown): string => `"${String(value ?? '').replace(/"/g, '""')}"`;

export function backupJson(state: TrackerState): string {
  return JSON.stringify({ app: 'innerforge-missions', v: 3, state }, null, 2);
}

export function csvText(state: TrackerState): string {
  const rows = ['Mission,Priority,Item,Status,Completed'];
  for (const task of state.tasks) {
    for (const tick of task.ticks) {
      rows.push(
        [
          quote(task.title),
          task.priority === 'core' ? 'Core' : 'Also important',
          quote(tick.label),
          tick.done ? 'Done' : 'Open',
          tick.completedAt || '',
        ].join(','),
      );
    }
  }
  return rows.join('\r\n');
}

export function markdownText(state: TrackerState): string {
  const lines = [
    `# ${state.config.title.replace('{n}', '')}`.trim(),
    '',
    `${state.config.subtitle} · ${state.config.startDate} → ${state.config.endDate}`,
    '',
    '| Mission | Priority | Done | Total | Progress |',
    '| --- | --- | ---: | ---: | ---: |',
  ];
  for (const task of state.tasks) {
    const done = taskDone(task);
    const pct = task.ticks.length ? Math.round((done / task.ticks.length) * 100) : 0;
    lines.push(`| ${task.icon} ${task.title} | ${task.priority === 'core' ? 'Core' : 'Also'} | ${done} | ${task.ticks.length} | ${pct}% |`);
  }
  return `${lines.join('\n')}\n`;
}

export function downloadText(filename: string, text: string, type: string): void {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
