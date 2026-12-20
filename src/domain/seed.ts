import type { Priority, Tick, TrackerState } from './types';

interface TickSpec {
  count?: number;
  pages?: number;
  per?: number;
  steps?: string[];
}

function makeTicks(id: string, spec: TickSpec): Tick[] {
  const ticks: Tick[] = [];
  const count = Math.max(0, spec.count || 0);
  for (let i = 0; i < count; i += 1) {
    ticks.push({ id: `${id}-c${i}`, label: String(i + 1), kind: 'count', done: false });
  }
  const pages = Math.max(0, spec.pages || 0);
  const per = Math.max(1, spec.per || 10);
  for (let i = 0; i < Math.ceil(pages / per); i += 1) {
    ticks.push({
      id: `${id}-p${i}`,
      label: `Pages ${i * per + 1}–${Math.min(pages, (i + 1) * per)}`,
      kind: 'pages',
      done: false,
    });
  }
  (spec.steps || []).forEach((label, i) => {
    ticks.push({ id: `${id}-s${i}`, label, kind: 'step', done: false });
  });
  return ticks;
}

function task(
  id: string,
  icon: string,
  title: string,
  description: string,
  color: string,
  priority: Priority,
  spec: TickSpec,
) {
  const now = new Date().toISOString();
  return {
    id,
    icon,
    title,
    description,
    color,
    accent: color,
    background: color,
    priority,
    animation: 'confetti' as const,
    tags: [],
    notes: '',
    dailyTarget: 0,
    order: 0,
    archived: false,
    ticks: makeTicks(id, spec),
    createdAt: now,
    updatedAt: now,
  };
}

export function seedState(): TrackerState {
  const definitions = [
    task('gfx', '🎨', 'GFX design and illustrations', '30+ designs, then the portfolio set to showcase them', '#a78bfa', 'core', { count: 30, steps: ['Portfolio set to showcase all designs'] }),
    task('ig', '📸', 'Instagram reels on the new page', 'Scheduled day after day, with journaling and documentation. Ideas from Sanket Pali', '#f472b6', 'core', { count: 30, steps: ['Journaling and documentation'] }),
    task('li', '💼', 'LinkedIn posts', '30+ posts on an AI-automated daily schedule. Build in public', '#38bdf8', 'core', { count: 30 }),
    task('x', '✖️', 'X (Twitter) posts', '30+ posts, same system as LinkedIn', '#a1a8c6', 'core', { count: 30 }),
    task('yt', '▶️', 'YouTube long-form videos', '5 to 6 raw, clear journey and documentation videos', '#f87171', 'core', { count: 6 }),
    task('rm', '🧠', 'Arestic Mindset channel', '35 pieces: clips from Sanket Pali’s channel and some from Jeet’s page', '#34d399', 'core', { count: 35 }),
    task('cf', '🎬', 'Crazy for Content shorts', '18 shorts, scheduled day after day', '#fbbf24', 'core', { count: 18 }),
    task('ms', '📖', 'Finish Mastery', 'Complete the book by 31 December. One tick per 10 pages, 207 pages in total', '#fb923c', 'core', { pages: 207, per: 10 }),
    task('bb', '💪', 'Bodybuilding ball knowledge series', '16 episodes, one Sanket edit every day', '#4ade80', 'core', { count: 16 }),
    task('pf', '🚀', 'Launch the editing portfolio set', 'Important, but after the core list', '#22d3ee', 'also', { steps: ['Launch the editing portfolio set'] }),
    task('mm', '😂', 'Meme edits', '30 memes delivered by 31 December', '#e879f9', 'also', { count: 30 }),
    task('if', '🔥', 'Inner Forge 2027 plan and goals', 'A solo task: I create it myself', '#f97316', 'also', { steps: ['Create the 2027 Inner Forge plan and goals'] }),
    task('jr', '📓', '2026 year journal', 'Document the whole of 2026 in my diary', '#a3e635', 'also', {
      steps: [
        'Document the whole year in my diary',
        'Analyse what went wrong and what went right in 2026',
        'Curate the whole 2026 diary and document it properly',
      ],
    }),
  ];

  return {
    version: 3,
    config: {
      title: 'PriyanshHG',
      subtitle: 'InnerForge Missions',
      startDate: '2026-12-16',
      endDate: '2026-12-31',
      theme: 'system',
      accent: '#e02020',
      reduceMotion: false,
    },
    tasks: definitions.map((item, index) => ({ ...item, order: index })),
    legacyLog: {},
    updatedAt: new Date().toISOString(),
  };
}
