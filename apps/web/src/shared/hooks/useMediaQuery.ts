import { useSyncExternalStore } from 'react';
import { MOBILE_QUERY } from '@/shared/styles/responsive';

function subscribeTo(query: string) {
  return (onChange: () => void) => {
    const mq = window.matchMedia(query);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  };
}

export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    subscribeTo(query),
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** True on phone-sized viewports (bottom-sheet layout). */
export function useIsMobile(): boolean {
  return useMediaQuery(MOBILE_QUERY);
}
