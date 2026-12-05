import { useEffect } from 'react';
import styled from 'styled-components';
import { LoginModal } from '@/modules/auth/LoginModal';
import { useAuthStore } from '@/modules/auth/auth.store';
import { useDatasetStore } from '@/modules/dataset/dataset.store';
import { InitRequiredScreen } from '@/modules/dataset/InitRequiredScreen';
import { DrawingToolbar } from '@/modules/drawing/DrawingToolbar';
import { useTerraDraw } from '@/modules/drawing/useTerraDraw';
import { useEstimate } from '@/modules/generate/useEstimate';
import { MapView } from '@/modules/map/MapView';
import { useEventStream } from '@/modules/queue/useEventStream';
import { useQueueStore } from '@/modules/queue/queue.store';
import { RenameStyleDialog, SaveStyleDialog } from '@/modules/style-editor/components/StyleDialogs';
import { useStyleStore } from '@/modules/style-editor/style.store';
import { PanelBody, PanelFooter } from '@/shared/components/Panel';
import { ToastStack } from '@/shared/components/Toast';
import { mapOverlayRadius, mapOverlaySurface } from '@/shared/styles/overlay';
import { mobile } from '@/shared/styles/responsive';
import { useUiStore } from '@/modules/ui/ui.store';
import { AccountBar, Header } from './Header';
import { SheetGrip, useMobileSheetBehavior } from './MobileSheet';
import { RightPanel } from './RightPanel';
import { StatusBar } from './StatusBar';

const PANEL_GAP = '12px';

const Grid = styled.div`
  position: relative;
  height: 100%;
  background: var(--color-background);

  /* Mobile: --sheet-visible (set by useMobileSheetBehavior) is the on-screen sheet height. */
  ${mobile} {
    --sheet-visible: 0px;
    @supports (height: 1dvh) {
      height: 100dvh;
    }
  }
`;

const MapArea = styled.main`
  position: absolute;
  inset: 0;
  min-width: 0;
  min-height: 0;
  overflow: hidden;
`;

const Right = styled.aside`
  position: absolute;
  top: ${PANEL_GAP};
  right: ${PANEL_GAP};
  width: var(--layout-right-panel-width);
  z-index: var(--z-panel);
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border-radius: ${mapOverlayRadius};
  ${mapOverlaySurface}

  /* Desktop: a compact card that is only as tall as its content (scrolls past the viewport). */
  max-height: calc(100% - ${PANEL_GAP} * 2);

  > section {
    flex: 0 1 auto;
    min-height: 0;
    width: 100%;
    background: transparent;
    border-color: transparent;
  }

  ${mobile} {
    /* 0 = open, 1 = collapsed — driven by data-collapsed or live grip drag. */
    --sheet-collapse: 0;
    --sheet-body-max: 52dvh;

    top: auto;
    right: 0;
    bottom: 0;
    left: 0;
    width: auto;
    max-height: min(74vh, 660px);
    @supports (height: 1dvh) {
      max-height: min(74dvh, 660px);
    }
    border-radius: 18px 18px 0 0;
    border-bottom: 0;
    background: rgba(9, 12, 17, 0.97);

    ${PanelBody} {
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      padding-left: max(14px, env(safe-area-inset-left, 0px));
      padding-right: max(14px, env(safe-area-inset-right, 0px));
      /* Animate height instead of display:none so the curtain slides. */
      flex: 0 1 auto;
      max-height: calc(var(--sheet-body-max) * (1 - var(--sheet-collapse)));
      opacity: calc(1 - var(--sheet-collapse));
      padding-top: calc(12px * (1 - var(--sheet-collapse)));
      padding-bottom: calc(12px * (1 - var(--sheet-collapse)));
      overflow-x: hidden;
      overflow-y: auto;
      pointer-events: auto;
      transition:
        max-height 320ms cubic-bezier(0.32, 0.72, 0, 1),
        opacity 220ms ease,
        padding 320ms cubic-bezier(0.32, 0.72, 0, 1);
    }
    ${PanelBody}:last-child {
      padding-bottom: calc((16px + env(safe-area-inset-bottom, 0px)) * (1 - var(--sheet-collapse)));
    }
    ${PanelFooter} {
      padding-top: 10px;
      padding-bottom: calc(12px + env(safe-area-inset-bottom, 0px));
      padding-left: max(14px, env(safe-area-inset-left, 0px));
      padding-right: max(14px, env(safe-area-inset-right, 0px));
    }

    &[data-collapsed='true'] {
      --sheet-collapse: 1;
    }
    &[data-collapsed='true'] ${PanelBody} {
      pointer-events: none;
      overflow: hidden;
    }
    /* While the finger is down, follow drag with no transition lag. */
    &[data-dragging='true'] ${PanelBody} {
      transition: none;
      overflow: hidden;
    }
  }
`;

export function AppShell() {
  const datasetStatus = useDatasetStore((s) => s.status);
  const info = useDatasetStore((s) => s.info);
  const error = useDatasetStore((s) => s.error);
  const load = useDatasetStore((s) => s.load);
  const ready = info?.ready === true;
  const authStatus = useAuthStore((s) => s.status);
  const bootstrap = useAuthStore((s) => s.bootstrap);
  const userId = useAuthStore((s) => s.user?.id ?? null);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  // Refresh own jobs/styles when the signed-in identity changes (guest → user/admin).
  useEffect(() => {
    if (!userId) return;
    void useQueueStore.getState().refresh();
    void useStyleStore.getState().loadSaved();
  }, [userId]);

  // The event stream is independent of the dataset: styles, queue and history
  // are live even before a master dataset exists.
  useEventStream(authStatus === 'ready');
  useTerraDraw();
  useEstimate();
  useMobileSheetBehavior();

  const sheetOpen = useUiStore((s) => s.rightPanelOpen);

  return (
    <Grid data-editor-shell="">
      <MapArea>
        {ready && <MapView />}
        {ready && <DrawingToolbar />}
        <Header />
        <AccountBar />
        <StatusBar />
        {!ready && (
          <InitRequiredScreen
            info={info}
            error={error}
            onRetry={() => void load()}
            loading={datasetStatus === 'idle' || datasetStatus === 'loading'}
          />
        )}
      </MapArea>
      <Right data-mobile-sheet="" data-collapsed={!sheetOpen}>
        <SheetGrip />
        <RightPanel />
      </Right>
      <ToastStack />
      <SaveStyleDialog />
      <RenameStyleDialog />
      <LoginModal />
    </Grid>
  );
}
