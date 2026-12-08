import type { ServerMetrics } from '@map-exporter/contracts';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toastError } from '@/modules/ui/ui.store';
import { api } from '@/shared/api/endpoints';

const POLL_MS = 60_000;

/** Host metrics for the admin console: load on open, then once a minute while the page is visible. */
export function useServerMetrics(enabled: boolean) {
  const [metrics, setMetrics] = useState<ServerMetrics | null>(null);
  const [updatedAt, setUpdatedAt] = useState<number | null>(null);
  const inFlight = useRef<Promise<void> | null>(null);

  const refresh = useCallback(async () => {
    if (!enabled) return;
    if (inFlight.current) return inFlight.current;
    const run = (async () => {
      try {
        const next = await api.admin.metrics();
        setMetrics(next);
        setUpdatedAt(Date.now());
      } catch (e) {
        toastError('Failed to load server metrics', e);
      } finally {
        inFlight.current = null;
      }
    })();
    inFlight.current = run;
    return run;
  }, [enabled]);

  useEffect(() => {
    if (!enabled) return;
    void refresh();
    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') void refresh();
    }, POLL_MS);
    const onVisible = () => {
      if (document.visibilityState === 'visible') void refresh();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, [enabled, refresh]);

  return { metrics, updatedAt, refresh };
}
