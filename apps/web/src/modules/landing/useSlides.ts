import { useEffect, useState, type RefObject } from 'react';

/** Put this attribute on each full-screen section, in document order. */
export const SLIDE_ATTR = 'data-slide';

/** Marks the FAQ / contact / footer panel that follows the product slides. */
export const AFTER_DECK_ATTR = 'data-after-deck';

/**
 * Screens where every slide is laid out to fill one viewport (2-col hero, 4-col steps, etc.).
 * Below this, the page scrolls normally — no snap, no pager, no wheel paging.
 */
export const ROOMY = '(min-width: 1100px) and (min-height: 800px)';

/** Ignore wheel input for this long after a page turn, while the scroll animation runs. */
const LOCK_MS = 900;
/** A pause this long between wheel events means a new gesture rather than trackpad inertia. */
const QUIET_MS = 180;
/** Inertia only decays; a jump of more than this between events is the user pushing again. */
const JITTER_PX = 8;
/** Keys that turn a slide. Shift+Space goes back; Home and End are left to the browser. */
const KEY_STEPS: Record<string, number | undefined> = { ArrowDown: 1, PageDown: 1, ' ': 1, ArrowUp: -1, PageUp: -1 };

export interface SlidesState {
  /**
   * Index of the product slide under the viewport, or -1 while the after-deck panel
   * (FAQ / contact / footer) is showing.
   */
  active: number;
  /** Slides that have entered the viewport at least once (drives the reveal animation). */
  seen: ReadonlySet<number>;
}

/**
 * Slide-show behaviour for a page of full-screen sections.
 *
 * CSS scroll-snap still lands touch / scrollbar / no-JS on a section. On roomy desktops, wheel and
 * keys page exactly one section at a time. The after-deck panel (FAQ → footer) scrolls internally;
 * at its top edge, scrolling up returns to the last product slide.
 *
 * `slideCount` must be the number of `[data-slide]` roots currently rendered so the handlers
 * rebind when a late slide appears (sample downloads load from the API).
 */
export function useSlides(root: RefObject<HTMLElement | null>, slideCount: number): SlidesState {
  const [active, setActive] = useState(0);
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set([0]));

  useEffect(() => {
    const rootEl = root.current;
    if (!rootEl) return;

    const slides = Array.from(rootEl.querySelectorAll<HTMLElement>(`[${SLIDE_ATTR}]`));
    if (slides.length === 0) return;
    const after = rootEl.querySelector<HTMLElement>(`[${AFTER_DECK_ATTR}]`);

    const roomy = window.matchMedia(ROOMY);
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    const top = (el: HTMLElement) => el.getBoundingClientRect().top;

    /** Index of the slide closest to the top of the viewport. */
    const nearest = () =>
      slides.reduce((best, slide, i) => (Math.abs(top(slide)) < Math.abs(top(slides[best]!)) ? i : best), 0);

    /** True while the after-deck panel fills most of the viewport. */
    const inAfterDeck = () => {
      if (!after) return false;
      const rect = after.getBoundingClientRect();
      return rect.top < window.innerHeight * 0.45 && rect.bottom > window.innerHeight * 0.55;
    };

    const syncActive = () => {
      if (inAfterDeck()) {
        setActive(-1);
        return;
      }
      setActive(nearest());
    };

    // Layout height is locked to 100svh; do not use scrollHeight — clipped content (samples)
    // would disable paging and let trackpad inertia skip snap points.
    const canPage = () => roomy.matches;

    let lockedUntil = 0;
    let lastAt = 0;
    let lastSize = 0;
    /** Direction of the current page turn; used so trackpad inertia cannot reverse mid-turn. */
    let lockedDir = 0;

    const goTo = (el: HTMLElement, index: number, now: number, direction: number) => {
      if (now < lockedUntil) return false;
      lockedUntil = now + LOCK_MS;
      lockedDir = direction;
      setActive(index);
      window.scrollTo({
        top: window.scrollY + top(el),
        behavior: reducedMotion.matches ? 'auto' : 'smooth',
      });
      return true;
    };

    const turn = (direction: number, now: number) => {
      const i = nearest();
      if (direction > 0 && i === slides.length - 1) {
        return after ? goTo(after, -1, now, direction) : false;
      }
      const next = i + direction;
      const target = slides[next];
      return target ? goTo(target, next, now, direction) : false;
    };

    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || !event.deltaY || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !canPage()) return;

      const direction = Math.sign(event.deltaY) as 1 | -1;
      const now = event.timeStamp;

      // Inside the FAQ / footer panel: scroll the panel itself. Only take over at its top going up.
      if (inAfterDeck() && after) {
        if (direction < 0 && after.scrollTop <= 1) {
          event.preventDefault();
          const size = Math.abs(event.deltaY);
          const newGesture = now - lastAt > QUIET_MS || size > lastSize + JITTER_PX;
          lastAt = now;
          lastSize = size;
          if (newGesture || (now < lockedUntil && lockedDir === direction)) {
            goTo(slides[slides.length - 1]!, slides.length - 1, now, direction);
          }
          return;
        }
        return;
      }

      // Locked mid-turn: eat the gesture so CSS snap / inertia cannot skip a section.
      if (now < lockedUntil) {
        event.preventDefault();
        return;
      }

      const i = nearest();
      if (i === 0 && direction < 0 && top(slides[0]!) >= -2) return;

      event.preventDefault();

      const size = Math.abs(event.deltaY);
      const newGesture = now - lastAt > QUIET_MS || size > lastSize + JITTER_PX;
      lastAt = now;
      lastSize = size;
      if (newGesture) turn(direction, now);
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const step = (event.key === ' ' && event.shiftKey ? -1 : KEY_STEPS[event.key]) as number | undefined;
      if (!step || event.altKey || event.ctrlKey || event.metaKey || !canPage()) return;
      if ((event.target as Element).closest('input, textarea, select, button, a, [contenteditable]')) return;

      const now = event.timeStamp;

      if (inAfterDeck() && after) {
        if (step < 0 && after.scrollTop <= 1) {
          event.preventDefault();
          goTo(slides[slides.length - 1]!, slides.length - 1, now, step);
        }
        return;
      }

      if (nearest() === 0 && step < 0 && top(slides[0]!) >= -2) return;

      event.preventDefault();
      turn(step, now);
    };

    let scrollRaf = 0;
    const onScroll = () => {
      if (scrollRaf) return;
      scrollRaf = window.requestAnimationFrame(() => {
        scrollRaf = 0;
        // While a programmed turn is animating, trust goTo's active index.
        if (performance.now() < lockedUntil) return;
        syncActive();
      });
    };

    const seenObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const index = slides.indexOf(entry.target as HTMLElement);
          if (index < 0) continue;
          setSeen((prev) => (prev.has(index) ? prev : new Set(prev).add(index)));
        }
      },
      { rootMargin: '0px 0px -20% 0px' },
    );
    for (const slide of slides) seenObserver.observe(slide);

    syncActive();
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('scroll', onScroll, { passive: true });
    roomy.addEventListener('change', syncActive);

    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('scroll', onScroll);
      roomy.removeEventListener('change', syncActive);
      if (scrollRaf) window.cancelAnimationFrame(scrollRaf);
      seenObserver.disconnect();
    };
  }, [root, slideCount]);

  return { active, seen };
}
