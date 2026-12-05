import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import styled from 'styled-components';
import { useDrawingStore } from '@/modules/drawing/drawing.store';
import { useUiStore } from '@/modules/ui/ui.store';
import { PANEL_BODY_ATTR } from '@/shared/components/Panel';
import { useIsMobile } from '@/shared/hooks/useMediaQuery';
import { mobile } from '@/shared/styles/responsive';
import { MOBILE_SHEET_ATTR } from '@/shared/utils/viewport';

/**
 * Mobile bottom sheet chrome. The grip drags the curtain (PanelBody height) with the finger;
 * on release it snaps open or closed. Hidden on desktop.
 */

const SWIPE_PX = 12;
/** Collapse progress above this snaps shut; below snaps open (unless velocity decides). */
const SNAP = 0.35;
const VELOCITY_SNAP = 0.55; // px / ms

const GripArea = styled.div`
  display: none;
  ${mobile} {
    display: grid;
    place-items: center;
    flex: none;
    height: 22px;
    cursor: grab;
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
    &::before {
      content: '';
      width: 40px;
      height: 4px;
      border-radius: 2px;
      background: rgba(255, 255, 255, 0.28);
    }
  }
`;

function sheetEl(): HTMLElement | null {
  return document.querySelector<HTMLElement>(`[${MOBILE_SHEET_ATTR}]`);
}

function bodyEl(sheet: HTMLElement): HTMLElement | null {
  return sheet.querySelector<HTMLElement>(`[${PANEL_BODY_ATTR}]`);
}

/** Measure the open body height (scrollHeight while fully expanded). */
function measureBodyMax(sheet: HTMLElement): number {
  const body = bodyEl(sheet);
  if (!body) return 0;
  const prevCollapse = sheet.style.getPropertyValue('--sheet-collapse');
  const wasDragging = sheet.dataset.dragging === 'true';
  // Temporarily expand (no transition) so scrollHeight reflects full content.
  sheet.dataset.dragging = 'true';
  sheet.style.setProperty('--sheet-collapse', '0');
  const h = body.scrollHeight;
  if (prevCollapse) sheet.style.setProperty('--sheet-collapse', prevCollapse);
  else sheet.style.removeProperty('--sheet-collapse');
  if (!wasDragging) delete sheet.dataset.dragging;
  return h;
}

function setCollapse(sheet: HTMLElement, t: number, bodyMax: number) {
  const clamped = Math.min(1, Math.max(0, t));
  sheet.style.setProperty('--sheet-collapse', String(clamped));
  if (bodyMax > 0) sheet.style.setProperty('--sheet-body-max', `${bodyMax}px`);
}

function clearInlineCollapse(sheet: HTMLElement) {
  sheet.style.removeProperty('--sheet-collapse');
  delete sheet.dataset.dragging;
}

/** Tap / drag the grip to collapse or expand the step body. */
export function SheetGrip() {
  const open = useUiStore((s) => s.rightPanelOpen);
  const setOpen = useUiStore((s) => s.setRightPanelOpen);
  const startY = useRef(0);
  const startCollapse = useRef(0);
  const bodyMax = useRef(0);
  const lastY = useRef(0);
  const lastTs = useRef(0);
  const velocity = useRef(0);
  const dragging = useRef(false);

  const onPointerDown = (e: PointerEvent<HTMLElement>) => {
    const sheet = sheetEl();
    if (!sheet) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragging.current = true;
    sheet.dataset.dragging = 'true';
    startY.current = e.clientY;
    lastY.current = e.clientY;
    lastTs.current = e.timeStamp;
    velocity.current = 0;
    // Prefer the last measured max; remeasure when opening from collapsed so content size is right.
    bodyMax.current = measureBodyMax(sheet) || bodyMax.current;
    startCollapse.current = open ? 0 : 1;
    setCollapse(sheet, startCollapse.current, bodyMax.current);
  };

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (!dragging.current) return;
    const sheet = sheetEl();
    if (!sheet || bodyMax.current <= 0) return;
    const dy = e.clientY - startY.current;
    // Dragging down increases collapse; up decreases it.
    const next = startCollapse.current + dy / bodyMax.current;
    setCollapse(sheet, next, bodyMax.current);

    const dt = e.timeStamp - lastTs.current;
    if (dt > 0) velocity.current = (e.clientY - lastY.current) / dt;
    lastY.current = e.clientY;
    lastTs.current = e.timeStamp;
  };

  const finish = (e: PointerEvent<HTMLElement>) => {
    if (!dragging.current) return;
    dragging.current = false;
    const sheet = sheetEl();
    if (!sheet) return;

    const dy = e.clientY - startY.current;
    const progress =
      bodyMax.current > 0 ? Math.min(1, Math.max(0, startCollapse.current + dy / bodyMax.current)) : startCollapse.current;

    let nextOpen = open;
    if (Math.abs(dy) < SWIPE_PX && Math.abs(velocity.current) < 0.05) {
      nextOpen = !open; // tap toggles
    } else if (velocity.current > VELOCITY_SNAP) {
      nextOpen = false;
    } else if (velocity.current < -VELOCITY_SNAP) {
      nextOpen = true;
    } else {
      nextOpen = progress < SNAP;
    }

    const target = nextOpen ? 0 : 1;
    // Re-enable CSS transition, then animate from the live drag progress to the snap target.
    delete sheet.dataset.dragging;
    setCollapse(sheet, target, bodyMax.current);
    setOpen(nextOpen);

    const settle = () => clearInlineCollapse(sheet);
    const body = bodyEl(sheet);
    body?.addEventListener('transitionend', settle, { once: true });
    window.setTimeout(settle, 400);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      setOpen(!open);
    }
  };

  return (
    <GripArea
      role="button"
      tabIndex={0}
      aria-expanded={open}
      aria-label={open ? 'Collapse panel' : 'Expand panel'}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finish}
      onPointerCancel={(e) => {
        dragging.current = false;
        const sheet = sheetEl();
        if (sheet) clearInlineCollapse(sheet);
      }}
      onKeyDown={onKeyDown}
    />
  );
}

/** Mobile-only sheet behaviors that have no desktop equivalent. */
export function useMobileSheetBehavior(): void {
  const isMobile = useIsMobile();
  const tool = useDrawingStore((s) => s.tool);
  const open = useUiStore((s) => s.rightPanelOpen);

  // Starting a draw tool collapses the sheet so the whole map is available for drawing.
  useEffect(() => {
    if (isMobile && tool !== 'none') useUiStore.getState().setRightPanelOpen(false);
  }, [isMobile, tool]);

  // Keep --sheet-body-max in sync with content so the collapse animation distance is correct.
  useEffect(() => {
    if (!isMobile) return;
    const sheet = sheetEl();
    if (!sheet) return;
    const body = bodyEl(sheet);
    if (!body) return;

    const publishMax = () => {
      if (sheet.dataset.dragging === 'true') return;
      // Only measure when expanded — collapsed scrollHeight is wrong.
      if (!open) return;
      const h = body.scrollHeight;
      if (h > 0) sheet.style.setProperty('--sheet-body-max', `${h}px`);
    };
    publishMax();
    const ro = new ResizeObserver(publishMax);
    ro.observe(body);
    return () => ro.disconnect();
  }, [isMobile, open]);

  // Publish the on-screen sheet height as --sheet-visible so map overlays (draw badge,
  // attribution) can sit just above it, following step changes and collapse/expand.
  useEffect(() => {
    if (!isMobile) return;
    const sheet = sheetEl();
    const shell = sheet?.closest<HTMLElement>('[data-editor-shell]');
    if (!sheet || !shell) return;
    const publish = () => shell.style.setProperty('--sheet-visible', `${sheet.getBoundingClientRect().height}px`);
    publish();
    const observer = new ResizeObserver(publish);
    observer.observe(sheet);
    return () => {
      observer.disconnect();
      shell.style.removeProperty('--sheet-visible');
    };
  }, [isMobile]);
}
