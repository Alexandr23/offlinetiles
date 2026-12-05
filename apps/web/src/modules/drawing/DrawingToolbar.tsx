import styled from 'styled-components';
import { useMapStore } from '@/modules/map/map.store';
import { IconButton } from '@/shared/components/IconButton';
import { IconClear, IconFit, IconPlus, IconPolygon, IconRectangle } from '@/shared/components/Icons';
import {
  mapOverlayDivider,
  mapOverlayRadius,
  mapOverlaySurface,
  mapOverlayText,
  mapOverlayTextMuted,
} from '@/shared/styles/overlay';
import { mobile } from '@/shared/styles/responsive';
import { fitPadding } from '@/shared/utils/viewport';
import { EDITOR_HEADER_H } from '@/app/layout/Header';
import { selectionBounds, useDrawingStore } from './drawing.store';

const Dock = styled.div`
  position: absolute;
  /* Centre in the map area under the shared top header. */
  top: calc(50% + ${EDITOR_HEADER_H / 2}px);
  left: 12px;
  transform: translateY(-50%);
  z-index: var(--z-map-overlay);
  display: flex;
  flex-direction: column;
  gap: 8px;

  /* Mobile: drawing, clearing and zoom-to-selection live in the sheet's "Select area" step and
     the map zooms by pinch, so the floating dock is hidden. */
  ${mobile} {
    display: none;
  }
`;

const Root = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  width: 30px;
  padding: 2px;
  box-sizing: border-box;
  border-radius: ${mapOverlayRadius};
  ${mapOverlaySurface}

  button {
    width: 24px !important;
    height: 24px !important;
    flex-shrink: 0;
    border-radius: 4px;
    color: ${mapOverlayText};
  }
  button:hover:not(:disabled) {
    color: ${mapOverlayText};
  }
  button:disabled {
    opacity: 1;
    color: rgba(255, 255, 255, 0.55);
  }
  button[aria-pressed='true'] {
    color: var(--color-accent);
  }
  button svg {
    width: 14px !important;
    height: 14px !important;
  }
`;

const Gap = styled.div`
  height: 1px;
  width: 14px;
  margin: 2px 0;
  background: ${mapOverlayDivider};
`;

const ZoomLevel = styled.div`
  width: 24px;
  height: 24px;
  flex-shrink: 0;
  display: grid;
  place-items: center;
  text-align: center;
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 8px;
  font-weight: var(--font-weight-semibold);
  letter-spacing: -0.03em;
  color: ${mapOverlayText};
  line-height: 1;
  overflow: hidden;
`;

const ModeBadge = styled.div`
  position: absolute;
  top: calc(${EDITOR_HEADER_H}px + 12px);
  left: 50%;
  transform: translateX(-50%);
  z-index: var(--z-map-overlay);
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 5px 10px 5px 8px;
  border-radius: ${mapOverlayRadius};
  border: 1px solid var(--color-accent);
  color: ${mapOverlayText};
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  ${mapOverlaySurface}
  animation: me-slide-down var(--duration-base) var(--easing-emphasized);
  pointer-events: none;
  svg {
    width: 14px;
    height: 14px;
    color: var(--color-accent);
  }
  span {
    color: ${mapOverlayTextMuted};
    font-weight: var(--font-weight-regular);
    letter-spacing: 0.04em;
    text-transform: none;
  }

  ${mobile} {
    top: auto;
    left: 12px;
    right: 12px;
    bottom: calc(var(--sheet-visible) + 12px);
    transform: none;
    gap: 10px;
    padding: 6px 6px 6px 12px;
    pointer-events: auto;
    transition: bottom var(--sheet-duration) var(--sheet-easing);
    animation: me-slide-up var(--duration-base) var(--easing-emphasized);
  }
`;

const BadgeText = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  ${mobile} {
    flex: 1;
    flex-direction: column;
    align-items: flex-start;
    gap: 2px;
    min-width: 0;
    line-height: 1.25;
  }
`;

/** Desktop and mobile get different hint copy: there is no keyboard (Esc) or hover on touch. */
const DesktopHint = styled.span`
  ${mobile} {
    display: none;
  }
`;

const MobileHint = styled.span`
  display: none;
  ${mobile} {
    display: block;
  }
`;

/** Touch devices have no Esc key, so mobile gets an explicit way out of a draw tool. */
const CancelBtn = styled.button`
  display: none;
  ${mobile} {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
    height: 36px;
    padding: 0 14px;
    border-radius: 6px;
    background: rgba(255, 255, 255, 0.1);
    color: ${mapOverlayText};
    font-size: var(--font-size-md);
    font-weight: var(--font-weight-semibold);
    letter-spacing: 0.04em;
    text-transform: none;
  }
`;

const IconMinus = () => (
  <svg
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.75"
    strokeLinecap="round"
    aria-hidden
  >
    <path d="M5 12h14" />
  </svg>
);

export function DrawingToolbar() {
  const tool = useDrawingStore((s) => s.tool);
  const setTool = useDrawingStore((s) => s.setTool);
  const clear = useDrawingStore((s) => s.clear);
  const hasSelection = useDrawingStore((s) => s.selection !== null);
  const map = useMapStore((s) => s.map);
  const loaded = useMapStore((s) => s.loaded);
  const zoom = useMapStore((s) => s.viewport.zoom);

  const fit = () => {
    const m = useMapStore.getState().map;
    const bounds = selectionBounds(useDrawingStore.getState().selection);
    if (m && bounds) m.fitBounds(bounds, { padding: fitPadding(80), duration: 500 });
  };

  /** Toolbar +/- snaps to whole zoom levels; wheel/pinch zoom stays fractional. */
  const zoomBy = (delta: 1 | -1) => {
    if (!map) return;
    const z = map.getZoom();
    const next = delta > 0 ? Math.floor(z + 1e-6) + 1 : Math.ceil(z - 1e-6) - 1;
    map.easeTo({ zoom: next, duration: 180 });
  };

  return (
    <>
      <Dock>
        <Root role="toolbar" aria-label="Map tools">
          <IconButton
            size="sm"
            label="Draw rectangle (R)"
            tooltipSide="right"
            active={tool === 'rectangle'}
            disabled={!loaded}
            onClick={() => setTool(tool === 'rectangle' ? 'none' : 'rectangle')}
          >
            <IconRectangle />
          </IconButton>
          <IconButton
            size="sm"
            label="Draw polygon (P)"
            tooltipSide="right"
            active={tool === 'polygon'}
            disabled={!loaded}
            onClick={() => setTool(tool === 'polygon' ? 'none' : 'polygon')}
          >
            <IconPolygon />
          </IconButton>
          <Gap />
          <IconButton size="sm" label="Zoom to selection" tooltipSide="right" disabled={!hasSelection} onClick={fit}>
            <IconFit />
          </IconButton>
          <IconButton
            size="sm"
            label="Clear selection"
            tooltipSide="right"
            tone="danger"
            disabled={!hasSelection && tool === 'none'}
            onClick={clear}
          >
            <IconClear />
          </IconButton>
          <Gap />
          <IconButton size="sm" label="Zoom in" tooltipSide="right" disabled={!loaded} onClick={() => zoomBy(1)}>
            <IconPlus />
          </IconButton>
          <ZoomLevel>{zoom.toFixed(1)}</ZoomLevel>
          <IconButton size="sm" label="Zoom out" tooltipSide="right" disabled={!loaded} onClick={() => zoomBy(-1)}>
            <IconMinus />
          </IconButton>
        </Root>
      </Dock>
      {tool !== 'none' && (
        <ModeBadge>
          {tool === 'rectangle' ? <IconRectangle /> : <IconPolygon />}
          <BadgeText>
            <div>{tool} active</div>
            <DesktopHint>
              {tool === 'rectangle'
                ? 'click and drag · Esc to cancel'
                : 'click to add points · click first point to close · Esc'}
            </DesktopHint>
            <MobileHint>
              {tool === 'rectangle' ? 'Tap two corners, or press and drag' : 'Tap to add points · tap the first point to close'}
            </MobileHint>
          </BadgeText>
          <CancelBtn type="button" onClick={() => setTool('none')}>
            Cancel
          </CancelBtn>
        </ModeBadge>
      )}
    </>
  );
}
