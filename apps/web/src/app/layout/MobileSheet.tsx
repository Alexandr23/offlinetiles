import { useEffect } from 'react';
import { flushSync } from 'react-dom';
import styled from 'styled-components';
import { useDrawingStore } from '@/modules/drawing/drawing.store';
import { useMapStore } from '@/modules/map/map.store';
import { useUiStore } from '@/modules/ui/ui.store';
import { useIsMobile } from '@/shared/hooks/useMediaQuery';
import { mobile } from '@/shared/styles/responsive';
import { MOBILE_SHEET_ATTR, SHEET_PEEK_ATTR } from '@/shared/utils/viewport';

/**
 * Mobile bottom sheet behaviour (hidden on desktop).
 *
 * The sheet rests open or minimized to its "peek": the grip plus whatever carries
 * `data-sheet-peek` (the SheetHeader at the top of the panel). The whole sheet translates
 * by `--sheet-shift` as one piece — no pinned footer — so content never slides under chrome.
 */

/** Finger travel before a touch stops being a tap. */
const SLOP_PX = 8;
/** Holding a text field this long starts caret / selection handling, which the sheet leaves alone. */
const LONG_PRESS_MS = 350;
/** How far ahead a fling is projected when choosing the resting state. */
const FLING_MS = 180;
/** A finger that rested this long before lifting is a drop, not a fling. */
const FLING_IDLE_MS = 80;
/** Share of the travel a drag has to cover to leave the state it started in… */
const SWITCH_AT = 0.35;
/** …capped, so a tall sheet does not need a longer swipe than a short one. */
const SWITCH_MAX_PX = 64;

const INTERACTIVE = 'button, a, input, select, textarea, label, [role="button"], [role="tab"], [role="slider"]';
const EDITABLE = 'input, textarea, [contenteditable="true"]';

const Grip = styled.button`
  display: none;
  ${mobile} {
    display: grid;
    place-items: center;
    flex: none;
    width: 100%;
    height: 20px;
    &::before {
      content: '';
      width: 36px;
      height: 4px;
      border-radius: 999px;
      background: rgba(255, 255, 255, 0.22);
    }
  }
`;

/** The handle at the top of the sheet. Swiping works anywhere on the sheet; this is the tap / keyboard toggle. */
export function SheetGrip() {
  const open = useUiStore((s) => s.rightPanelOpen);
  const toggle = useUiStore((s) => s.toggleRightPanel);
  return (
    <Grip
      type="button"
      data-sheet-peek=""
      aria-expanded={open}
      aria-label={open ? 'Minimize panel' : 'Expand panel'}
      onClick={toggle}
    />
  );
}

/**
 * Where a released drag comes to rest. `shift` is how far the sheet sits below its open position
 * (0 = open, `travel` = minimized), `velocity` is in px/ms and positive downwards.
 */
export function settlesOpen(shift: number, travel: number, startShift: number, velocity: number): boolean {
  const startedOpen = startShift < travel / 2;
  const projected = shift + velocity * FLING_MS;
  const needed = Math.min(travel * SWITCH_AT, SWITCH_MAX_PX);
  return projected < (startedOpen ? needed : travel - needed);
}

function sheetParts(): { sheet: HTMLElement; shell: HTMLElement } | null {
  const sheet = document.querySelector<HTMLElement>(`[${MOBILE_SHEET_ATTR}]`);
  const shell = sheet?.closest<HTMLElement>('[data-editor-shell]');
  return sheet && shell ? { sheet, shell } : null;
}

/** Widgets that handle touches themselves (sliders) declare `touch-action: none`. */
function ownsTouch(target: Element, sheet: Element): boolean {
  for (let el: Element | null = target; el && el !== sheet; el = el.parentElement) {
    if (getComputedStyle(el).touchAction === 'none') return true;
  }
  return false;
}

/** Scroll areas between the touched element and the sheet whose content actually overflows. */
function scrollAreas(target: Element, sheet: Element): Element[] {
  const areas: Element[] = [];
  for (let el: Element | null = target; el && el !== sheet; el = el.parentElement) {
    if (el.scrollHeight - el.clientHeight <= 1) continue;
    const overflowY = getComputedStyle(el).overflowY;
    if (overflowY === 'auto' || overflowY === 'scroll') areas.push(el);
  }
  return areas;
}

/** Whether `el` can still scroll the way a finger moving by `dy` would take it. */
function canScroll(el: Element, dy: number): boolean {
  return dy < 0 ? el.scrollTop < el.scrollHeight - el.clientHeight - 1 : el.scrollTop > 0;
}

function findTouch(touches: TouchList, id: number): Touch | null {
  for (let i = 0; i < touches.length; i++) {
    const touch = touches.item(i);
    if (touch?.identifier === id) return touch;
  }
  return null;
}

/** Publishes the geometry AppShell's CSS works from: the sheet's height and its open → minimized travel. */
function useSheetMetrics(isMobile: boolean): void {
  useEffect(() => {
    const parts = isMobile ? sheetParts() : null;
    if (!parts) return;
    const { sheet, shell } = parts;
    const peekParts = () => sheet.querySelectorAll<HTMLElement>(`[${SHEET_PEEK_ATTR}]`);

    const publish = () => {
      // Minimized, the peek stays on screen above the sheet's bottom padding (the home-indicator inset).
      let resting = parseFloat(getComputedStyle(sheet).paddingBottom) || 0;
      peekParts().forEach((el) => (resting += el.offsetHeight));
      shell.style.setProperty('--sheet-height', `${sheet.offsetHeight}px`);
      shell.style.setProperty('--sheet-travel', `${Math.max(0, sheet.offsetHeight - resting)}px`);
    };

    const sizes = new ResizeObserver(publish);
    // Each view brings its own footer / header, so re-observe whenever the sheet's content changes.
    const observe = () => {
      sizes.disconnect();
      sizes.observe(sheet, { box: 'border-box' });
      peekParts().forEach((el) => sizes.observe(el, { box: 'border-box' }));
    };
    const content = new MutationObserver(observe);
    content.observe(sheet, { childList: true, subtree: true });
    observe();

    return () => {
      sizes.disconnect();
      content.disconnect();
      shell.style.removeProperty('--sheet-height');
      shell.style.removeProperty('--sheet-travel');
    };
  }, [isMobile]);
}

interface PendingTouch {
  id: number;
  x: number;
  y: number;
  at: number;
  target: Element;
}

interface Drag {
  id: number;
  /** Finger position that corresponds to `startShift`; re-anchored whenever the sheet hits a limit. */
  anchorY: number;
  startShift: number;
  travel: number;
  shift: number;
  lastY: number;
  lastAt: number;
  /** px/ms, positive downwards. */
  velocity: number;
}

/**
 * Swiping anywhere on the sheet opens / minimizes it. A touch only becomes a drag once it moves
 * vertically; taps still reach buttons and fields, and sliders, text carets and content that can
 * still scroll keep their own gestures.
 */
function useSheetSwipe(isMobile: boolean): void {
  useEffect(() => {
    const parts = isMobile ? sheetParts() : null;
    if (!parts) return;
    const { sheet, shell } = parts;

    let pending: PendingTouch | null = null;
    let drag: Drag | null = null;

    const claims = (start: PendingTouch, dx: number, dy: number, e: TouchEvent): boolean => {
      if (Math.abs(dx) >= Math.abs(dy)) return false;
      if (start.target.closest(EDITABLE) && e.timeStamp - start.at > LONG_PRESS_MS) return false;
      // Minimized, everything scrollable is hidden.
      if (!useUiStore.getState().rightPanelOpen) return true;
      // Open, overflowing content under the finger keeps the gesture while it can scroll that
      // way — and whenever the browser has already started scrolling it (no longer cancelable).
      const areas = scrollAreas(start.target, sheet);
      return areas.length === 0 || (e.cancelable && !areas.some((el) => canScroll(el, dy)));
    };

    const startDrag = (touch: Touch, at: number): Drag => {
      const travel = parseFloat(shell.style.getPropertyValue('--sheet-travel')) || 0;
      // Read the live position so a sheet caught mid-animation carries on from where it is.
      const live = new DOMMatrixReadOnly(getComputedStyle(sheet).transform).m42;
      const shift = Math.min(travel, Math.max(0, live));
      shell.style.setProperty('--sheet-shift', `${shift}px`);
      shell.dataset.sheetDragging = 'true';
      return {
        id: touch.identifier,
        anchorY: touch.clientY,
        startShift: shift,
        travel,
        shift,
        lastY: touch.clientY,
        lastAt: at,
        velocity: 0,
      };
    };

    const release = (at: number) => {
      if (!drag) return;
      const velocity = at - drag.lastAt > FLING_IDLE_MS ? 0 : drag.velocity;
      const open = settlesOpen(drag.shift, drag.travel, drag.startShift, velocity);
      drag = null;
      // Commit the new state before dropping the inline position, so the sheet animates once,
      // from where the finger left it to where it rests.
      delete shell.dataset.sheetDragging;
      flushSync(() => useUiStore.getState().setRightPanelOpen(open));
      shell.style.removeProperty('--sheet-shift');
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        pending = null;
        release(e.timeStamp);
        return;
      }
      const touch = e.touches.item(0);
      if (!touch || !(e.target instanceof Element) || ownsTouch(e.target, sheet)) return;
      pending = { id: touch.identifier, x: touch.clientX, y: touch.clientY, at: e.timeStamp, target: e.target };
    };

    const onTouchMove = (e: TouchEvent) => {
      if (pending) {
        const touch = findTouch(e.changedTouches, pending.id);
        if (!touch) return;
        const dx = touch.clientX - pending.x;
        const dy = touch.clientY - pending.y;
        if (Math.hypot(dx, dy) < SLOP_PX) return;
        const start = pending;
        pending = null;
        if (!claims(start, dx, dy, e)) return;
        drag = startDrag(touch, e.timeStamp);
      }
      if (!drag) return;
      const touch = findTouch(e.changedTouches, drag.id);
      if (!touch) return;
      if (e.cancelable) e.preventDefault();

      const wanted = drag.startShift + touch.clientY - drag.anchorY;
      drag.shift = Math.min(drag.travel, Math.max(0, wanted));
      // Past a limit, move the anchor along so reversing direction responds immediately.
      drag.anchorY += wanted - drag.shift;
      shell.style.setProperty('--sheet-shift', `${drag.shift}px`);

      const dt = e.timeStamp - drag.lastAt;
      if (dt > 0) drag.velocity = 0.6 * ((touch.clientY - drag.lastY) / dt) + 0.4 * drag.velocity;
      drag.lastY = touch.clientY;
      drag.lastAt = e.timeStamp;
    };

    const onTouchEnd = (e: TouchEvent) => {
      if (pending && findTouch(e.changedTouches, pending.id)) pending = null;
      if (!drag || !findTouch(e.changedTouches, drag.id)) return;
      // The finger moved the sheet, so it must not also click whatever it lifts from.
      if (e.type === 'touchend' && e.cancelable) e.preventDefault();
      release(e.timeStamp);
    };

    // Minimized, the sheet is only its peek: a tap on anything that is not a control opens it.
    const onClick = (e: MouseEvent) => {
      const ui = useUiStore.getState();
      if (ui.rightPanelOpen || !(e.target instanceof Element) || e.target.closest(INTERACTIVE)) return;
      ui.setRightPanelOpen(true);
    };

    sheet.addEventListener('touchstart', onTouchStart, { passive: true });
    sheet.addEventListener('touchmove', onTouchMove, { passive: false });
    sheet.addEventListener('touchend', onTouchEnd);
    sheet.addEventListener('touchcancel', onTouchEnd);
    sheet.addEventListener('click', onClick);
    return () => {
      sheet.removeEventListener('touchstart', onTouchStart);
      sheet.removeEventListener('touchmove', onTouchMove);
      sheet.removeEventListener('touchend', onTouchEnd);
      sheet.removeEventListener('touchcancel', onTouchEnd);
      sheet.removeEventListener('click', onClick);
      delete shell.dataset.sheetDragging;
      shell.style.removeProperty('--sheet-shift');
    };
  }, [isMobile]);
}

/** Mobile-only sheet behaviors that have no desktop equivalent. */
export function useMobileSheetBehavior(): void {
  const isMobile = useIsMobile();
  const tool = useDrawingStore((s) => s.tool);
  const open = useUiStore((s) => s.rightPanelOpen);
  const map = useMapStore((s) => s.map);

  // Collapse while drawing so the map is free; reopen when the tool ends so country search
  // and Rectangle/Polygon stay reachable (otherwise they sit in the hidden sheet body).
  useEffect(() => {
    if (!isMobile) return;
    useUiStore.getState().setRightPanelOpen(tool === 'none');
  }, [isMobile, tool]);

  // Working on the map gets the sheet out of the way: any touch on it (pan, pinch, editing a
  // shape) and any other user-driven move (wheel, keyboard). Programmatic moves such as
  // zoom-to-selection carry no originalEvent and leave the sheet alone.
  useEffect(() => {
    if (!isMobile || !map) return;
    const minimize = () => useUiStore.getState().setRightPanelOpen(false);
    const onMoveStart = (e: { originalEvent?: unknown }) => {
      if (e.originalEvent) minimize();
    };
    const surface = map.getCanvasContainer();
    surface.addEventListener('pointerdown', minimize);
    map.on('movestart', onMoveStart);
    return () => {
      surface.removeEventListener('pointerdown', minimize);
      map.off('movestart', onMoveStart);
    };
  }, [isMobile, map]);

  // A field left focused in the hidden part would keep the on-screen keyboard up over the map.
  useEffect(() => {
    if (!isMobile || open) return;
    const active = document.activeElement;
    if (!(active instanceof HTMLElement) || active.closest(`[${SHEET_PEEK_ATTR}]`)) return;
    if (sheetParts()?.sheet.contains(active)) active.blur();
  }, [isMobile, open]);

  useSheetMetrics(isMobile);
  useSheetSwipe(isMobile);
}
