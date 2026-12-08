import { geometryBounds } from '@map-exporter/contracts';
import { useEffect, useRef } from 'react';
import { useDatasetStore } from '@/modules/dataset/dataset.store';
import { useDrawingStore } from '@/modules/drawing/drawing.store';
import { useGenerateStore } from '@/modules/generate/generate.store';
import { consumeLandingHandoff } from '@/modules/landing/handoff';
import { useMapStore } from '@/modules/map/map.store';
import { useStyleStore } from '@/modules/style-editor/style.store';
import { useUiStore } from '@/modules/ui/ui.store';
import { track } from '@/shared/analytics/analytics';
import { usePageMeta } from '@/shared/hooks/usePageMeta';
import { fitPadding } from '@/shared/utils/viewport';
import { AppShell } from './layout/AppShell';

const DATASET_POLL_MS = 5000;

/**
 * Full editor route. Loads dataset state and applies any pending landing handoff
 * (selection + preset + content) once on mount.
 */
export function EditorPage() {
  usePageMeta({ title: 'OfflineTiles Editor', robots: 'noindex, nofollow' });
  const load = useDatasetStore((s) => s.load);
  const ready = useDatasetStore((s) => s.info?.ready === true);
  const loadSaved = useStyleStore((s) => s.loadSaved);
  const handoffApplied = useRef(false);
  const pendingFit = useRef<ReturnType<typeof geometryBounds> | null>(null);

  useEffect(() => {
    document.body.dataset.scroll = 'locked';
    track('editor_opened');
    // Let the editor draw edge to edge on notched phones (safe-area insets keep controls clear).
    const viewport = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    const originalViewport = viewport?.content ?? null;
    if (viewport && !viewport.content.includes('viewport-fit')) {
      viewport.content = `${viewport.content}, viewport-fit=cover`;
    }
    return () => {
      delete document.body.dataset.scroll;
      if (viewport && originalViewport !== null) viewport.content = originalViewport;
    };
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (ready) return;
    const t = window.setInterval(() => void load(), DATASET_POLL_MS);
    return () => window.clearInterval(t);
  }, [ready, load]);

  useEffect(() => {
    if (ready) void loadSaved();
  }, [ready, loadSaved]);

  useEffect(() => {
    if (handoffApplied.current) return;
    handoffApplied.current = true;
    const handoff = consumeLandingHandoff();
    if (!handoff) return;

    useStyleStore.getState().applyPreset(handoff.presetId);
    if (handoff.content) useGenerateStore.getState().setContent(handoff.content);
    if (handoff.selection) {
      useDrawingStore.getState().loadSelection(handoff.selection);
      useUiStore.getState().setStep('style');
      useUiStore.getState().pushToast({
        tone: 'info',
        title: 'Area loaded',
        message: 'Pick a style or zoom, then generate',
      });
      pendingFit.current = geometryBounds(handoff.selection.geometry);
    } else {
      useUiStore.getState().pushToast({
        tone: 'info',
        title: 'Style applied',
        message: 'Select an area on the map, then generate',
      });
    }
  }, []);

  useEffect(() => {
    if (!pendingFit.current) return;
    const unsub = useMapStore.subscribe((state) => {
      if (!state.loaded || !state.map || !pendingFit.current) return;
      state.map.fitBounds(pendingFit.current, { padding: fitPadding(80), duration: 700 });
      pendingFit.current = null;
    });
    const { map, loaded } = useMapStore.getState();
    if (loaded && map && pendingFit.current) {
      map.fitBounds(pendingFit.current, { padding: fitPadding(80), duration: 700 });
      pendingFit.current = null;
    }
    return unsub;
  }, []);

  return <AppShell />;
}
