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
import { PanelBody } from '@/shared/components/Panel';
import { ToastStack } from '@/shared/components/Toast';
import { mapOverlayRadius, mapOverlaySurface } from '@/shared/styles/overlay';
import { mobile } from '@/shared/styles/responsive';
import { SHEET_PEEK_ATTR } from '@/shared/utils/viewport';
import { useUiStore } from '@/modules/ui/ui.store';
import { EDITOR_HEADER_H, Header } from './Header';
import { SheetGrip, useMobileSheetBehavior } from './MobileSheet';
import { RightPanel } from './RightPanel';
import { StatusBar } from './StatusBar';

const PANEL_GAP = '12px';

const Grid = styled.div`
  position: relative;
  height: 100%;
  background: var(--color-background);

  /* Mobile: bottom-sheet geometry. The whole sheet translates together — the peek (grip +
     SheetHeader) sits at the top of the sheet. --sheet-shift is a registered @property so it
     interpolates on open/close; the form fades from it (see Right) instead of popping off at
     the end of the slide. */
  ${mobile} {
    --sheet-height: 0px;
    --sheet-travel: 0px;
    --sheet-shift: 0px;
    --sheet-visible: calc(var(--sheet-height) - var(--sheet-shift));
    --sheet-duration: 320ms;
    --sheet-easing: cubic-bezier(0.32, 0.72, 0, 1);
    transition: --sheet-shift var(--sheet-duration) var(--sheet-easing);
    &[data-sheet-collapsed='true'] {
      --sheet-shift: var(--sheet-travel);
    }
    &[data-sheet-dragging='true'] {
      --sheet-duration: 0ms;
    }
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
  top: calc(${EDITOR_HEADER_H}px + ${PANEL_GAP});
  right: ${PANEL_GAP};
  width: var(--layout-right-panel-width);
  z-index: var(--z-panel);
  display: flex;
  flex-direction: column;
  min-height: 0;
  overflow: hidden;
  border-radius: ${mapOverlayRadius};
  ${mapOverlaySurface}

  max-height: calc(100% - ${EDITOR_HEADER_H}px - ${PANEL_GAP} * 2);

  > section {
    flex: 0 1 auto;
    min-height: 0;
    width: 100%;
    background: transparent;
    border-color: transparent;
  }

  ${mobile} {
    top: auto;
    right: 0;
    bottom: 0;
    left: 0;
    width: auto;
    max-height: min(52vh, 440px);
    @supports (height: 1dvh) {
      max-height: min(52dvh, 440px);
    }
    border-radius: 20px 20px 0 0;
    border-bottom: 0;
    padding-bottom: env(safe-area-inset-bottom, 0px);
    background: var(--color-background);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    transform: translateY(var(--sheet-shift));
    will-change: transform;
    /* Vertical swipes belong to the sheet; scroll areas inside still scroll natively. */
    touch-action: pan-x;

    ${PanelBody} {
      flex: 0 1 auto;
      overflow-x: hidden;
      overscroll-behavior: contain;
      -webkit-overflow-scrolling: touch;
      padding: 4px max(16px, env(safe-area-inset-right, 0px)) 20px max(16px, env(safe-area-inset-left, 0px));
    }

    /* Form (everything under the peek) fades with the slide — gone by halfway so it never
       hangs around under the browser chrome. Driven by --sheet-shift, not a delayed toggle. */
    & > section > :not([${SHEET_PEEK_ATTR}]) {
      opacity: clamp(
        0,
        calc(1 - var(--sheet-shift) / max(1px, calc(var(--sheet-travel) * 0.5))),
        1
      );
    }
    /* After it has finished fading, drop it from hit-testing / the a11y tree. */
    [data-sheet-collapsed='true'] & > section > :not([${SHEET_PEEK_ATTR}]) {
      visibility: hidden;
      pointer-events: none;
      transition: visibility 0s linear calc(var(--sheet-duration) * 0.5);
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

  useEffect(() => {
    if (!userId) return;
    void useQueueStore.getState().refresh();
    void useStyleStore.getState().loadSaved();
  }, [userId]);

  useEventStream(authStatus === 'ready');
  useTerraDraw();
  useEstimate();
  useMobileSheetBehavior();

  const sheetOpen = useUiStore((s) => s.rightPanelOpen);

  return (
    <Grid data-editor-shell="" data-sheet-collapsed={!sheetOpen}>
      <MapArea>
        {ready && <MapView />}
        {ready && <DrawingToolbar />}
        <Header />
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
      <Right data-mobile-sheet="">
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
