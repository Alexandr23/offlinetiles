/**
 * Single mobile breakpoint. Everything above it keeps the desktop layout untouched;
 * mobile overrides live in `${mobile} { ... }` blocks next to the desktop rules.
 */
export const MOBILE_MAX_WIDTH = 768;

export const MOBILE_QUERY = `(max-width: ${MOBILE_MAX_WIDTH}px)`;

/** Use inside styled-components: `${mobile} { ... }`. */
export const mobile = `@media ${MOBILE_QUERY}`;

/** Minimum comfortable touch target on mobile. */
export const TOUCH_TARGET = 40;
