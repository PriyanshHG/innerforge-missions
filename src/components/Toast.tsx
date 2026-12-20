import { useEffect } from 'react';
import { useTracker } from '../store/useTracker';

export function Toast() {
  const toast = useTracker((s) => s.toast);
  const dismiss = useTracker((s) => s.dismissToast);
  const undo = useTracker((s) => s.undo);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(dismiss, 3400);
    return () => window.clearTimeout(timer);
  }, [toast?.id, dismiss]);

  return (
    <div className={`toast${toast ? ' show' : ''}`} role="status" aria-live="polite">
      <span>{toast?.message}</span>
      {toast?.action === 'undo' && (
        <button type="button" onClick={() => { undo(); dismiss(); }}>Undo</button>
      )}
    </div>
  );
}
