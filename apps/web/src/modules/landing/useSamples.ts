import type { PublicSample } from '@map-exporter/contracts';
import { useEffect, useState } from 'react';
import { api } from '@/shared/api/endpoints';

export type SamplesState =
  | { status: 'loading'; samples: readonly PublicSample[] }
  | { status: 'ready' | 'error'; samples: readonly PublicSample[] };

/**
 * The sample files the server really has. Anything that goes wrong (API down, nothing generated yet)
 * ends as `samples: []`, and the page then hides every sample link rather than show a broken one.
 */
export function useSamples(): SamplesState {
  const [state, setState] = useState<SamplesState>({ status: 'loading', samples: [] });
  useEffect(() => {
    const controller = new AbortController();
    api.samples
      .list(controller.signal)
      .then((res) => setState({ status: 'ready', samples: res.samples }))
      .catch((err: unknown) => {
        if ((err as Error).name !== 'AbortError') setState({ status: 'error', samples: [] });
      });
    return () => controller.abort();
  }, []);
  return state;
}
