import type { PaddingOptions } from 'maplibre-gl';
import { MOBILE_QUERY } from '@/shared/styles/responsive';

export function isMobileViewport(): boolean {
  return typeof window !== 'undefined' && window.matchMedia(MOBILE_QUERY).matches;
}

/** Data attribute carried by the mobile bottom sheet (see AppShell). */
export const MOBILE_SHEET_ATTR = 'data-mobile-sheet';

/** Marks the parts of the mobile sheet that stay on screen while it is minimized. */
export const SHEET_PEEK_ATTR = 'data-sheet-peek';

/**
 * Padding for `map.fitBounds`. Desktop keeps the uniform padding; on mobile the bottom sheet
 * covers the lower part of the map, so the shape is fitted into the visible area above it.
 */
export function fitPadding(base: number): number | PaddingOptions {
  if (!isMobileViewport()) return base;
  const sheet = document.querySelector(`[${MOBILE_SHEET_ATTR}]`);
  const covered = sheet ? Math.max(0, window.innerHeight - sheet.getBoundingClientRect().top) : 0;
  const side = Math.round(base / 2.5);
  return {
    top: 128, // header bar and the status chip
    left: side,
    right: side,
    bottom: Math.min(covered, window.innerHeight * 0.62) + side,
  };
}
