import { useEffect, useState } from 'react';
import { useTracker } from '../store/useTracker';

export function useEffectiveTheme(): 'dark' | 'light' {
  const theme = useTracker((s) => s.state.config.theme);
  const [systemDark, setSystemDark] = useState(
    () => typeof window !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches,
  );

  useEffect(() => {
    const query = matchMedia('(prefers-color-scheme: dark)');
    const listener = (event: MediaQueryListEvent) => setSystemDark(event.matches);
    query.addEventListener('change', listener);
    return () => query.removeEventListener('change', listener);
  }, []);

  if (theme === 'system') return systemDark ? 'dark' : 'light';
  return theme;
}
