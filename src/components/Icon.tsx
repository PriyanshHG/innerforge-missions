import type { ReactNode } from 'react';

export type IconName =
  | 'target' | 'missions' | 'chart' | 'settings' | 'plus' | 'sun' | 'moon'
  | 'download' | 'upload' | 'search' | 'command' | 'check' | 'undo' | 'redo'
  | 'trash' | 'archive' | 'more' | 'close' | 'spark' | 'calendar' | 'print'
  | 'file' | 'folder' | 'grid' | 'list' | 'sync' | 'flame' | 'clock' | 'chevron'
  | 'trend' | 'layers' | 'monitor' | 'grip' | 'bolt' | 'info' | 'flag' | 'anvil';

const paths: Record<IconName, ReactNode> = {
  anvil: <path d="M4 10h16l-3 3h-3l-.5 3H16l1 3H7l1-3h2.5L10 13H7L4 10Z" fill="currentColor" stroke="none" />,
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="5" /><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" /></>,
  missions: <><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M8 9h8M8 13h8M8 17h5" /></>,
  chart: <><path d="M4 19V5M4 19h16" /><path d="m7 15 4-5 3 3 5-7" /></>,
  settings: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" /></>,
  moon: <path d="M20 15.5A8.5 8.5 0 1 1 8.5 4a6.8 6.8 0 0 0 11.5 11.5Z" />,
  download: <><path d="M12 4v11m0 0 4-4m-4 4-4-4M5 19h14" /></>,
  upload: <><path d="M12 20V9m0 0 4 4m-4-4-4 4M5 5h14" /></>,
  search: <><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></>,
  command: <path d="M9 6.5a2.5 2.5 0 1 0-2.5 2.5H9V6.5Zm0 0V17.5A2.5 2.5 0 1 1 6.5 15H9m0 2.5h6V6.5m0 11V15h2.5A2.5 2.5 0 1 1 15 17.5m0-11V9h2.5A2.5 2.5 0 1 0 15 6.5" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  undo: <><path d="m9 7-5 5 5 5" /><path d="M4 12h11a5 5 0 0 1 0 10h-2" /></>,
  redo: <><path d="m15 7 5 5-5 5" /><path d="M20 12H9a5 5 0 0 0 0 10h2" /></>,
  trash: <><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></>,
  archive: <><rect x="3" y="4" width="18" height="4" rx="1" /><path d="M5 8v11h14V8M10 12h4" /></>,
  more: <><circle cx="5" cy="12" r="1.4" fill="currentColor" stroke="none" /><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" /><circle cx="19" cy="12" r="1.4" fill="currentColor" stroke="none" /></>,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  spark: <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9Z" />,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3" /><path d="M8 3v4m8-4v4M3 10h18" /></>,
  print: <><path d="M7 9V4h10v5M7 17H5a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2h-2" /><path d="M7 14h10v6H7z" /></>,
  file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v4h4" /></>,
  folder: <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  list: <><path d="M8 6h13M8 12h13M8 18h13" /><circle cx="4" cy="6" r="1" fill="currentColor" stroke="none" /><circle cx="4" cy="12" r="1" fill="currentColor" stroke="none" /><circle cx="4" cy="18" r="1" fill="currentColor" stroke="none" /></>,
  sync: <><path d="M20 12a8 8 0 0 1-13.8 5.5M4 12a8 8 0 0 1 13.8-5.5" /><path d="M18 4v4h-4M6 20v-4h4" /></>,
  flame: <path d="M12.5 3c.8 3.7-2.8 5-2.8 8.4a3.3 3.3 0 0 0 6.6 0c0-1.5-.7-2.8-1.6-3.8.2 2-1.3 2.7-1.6 3.8" />,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5.5l3.5 2" /></>,
  chevron: <path d="m9 6 6 6-6 6" />,
  trend: <><path d="m3 17 6-6 4 4 8-8" /><path d="M15 7h6v6" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5 9-5Z" /><path d="m3 13 9 5 9-5" /></>,
  monitor: <><rect x="3" y="4" width="18" height="12" rx="2.5" /><path d="M8 20h8M12 16v4" /></>,
  grip: <><circle cx="9" cy="6" r="1.2" fill="currentColor" stroke="none" /><circle cx="15" cy="6" r="1.2" fill="currentColor" stroke="none" /><circle cx="9" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="15" cy="12" r="1.2" fill="currentColor" stroke="none" /><circle cx="9" cy="18" r="1.2" fill="currentColor" stroke="none" /><circle cx="15" cy="18" r="1.2" fill="currentColor" stroke="none" /></>,
  bolt: <path d="M13 2 4.5 13.5H11l-1 8.5 9-12h-6.5l.5-8Z" />,
  info: <><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 7.6h.01" /></>,
  flag: <><path d="M5 21V4" /><path d="M5 5h11l-2 4 2 4H5" /></>,
};

export function Icon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {paths[name]}
    </svg>
  );
}
