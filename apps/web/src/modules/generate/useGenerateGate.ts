import { useEffect, useMemo } from 'react';
import { selectCanGenerate, useAuthStore } from '@/modules/auth/auth.store';
import { useDatasetStore } from '@/modules/dataset/dataset.store';
import { selectionAreaKm2, selectionBounds, useDrawingStore } from '@/modules/drawing/drawing.store';
import { selectIsBusy, useQueueStore } from '@/modules/queue/queue.store';
import { selectCurrentStyleName, useStyleStore } from '@/modules/style-editor/style.store';
import { formatArea } from '@/shared/utils/format';
import { buildGenerationName, useGenerateStore } from './generate.store';
import { useSubmitGeneration } from './useSubmitGeneration';

/** Human label of the current selection ("Italy", "Rectangle", …), or null when nothing is selected. */
export function useSelectionLabel(): string | null {
  const selection = useDrawingStore((s) => s.selection);
  const selectionShape = useDrawingStore((s) => s.selectionShape);
  const selectionLabel = useDrawingStore((s) => s.selectionLabel);
  if (selectionLabel) return selectionLabel;
  if (selectionShape === 'rectangle') return 'Rectangle';
  if (selection?.geometry.type === 'MultiPolygon') return 'Multi-polygon';
  return selection ? 'Polygon' : null;
}

/**
 * Keeps derived generation state in sync (zoom range vs dataset, generated name).
 * Call once from whichever container renders the generate flow.
 */
export function useGenerateDefaults(): void {
  const minZoom = useGenerateStore((s) => s.minZoom);
  const maxZoom = useGenerateStore((s) => s.maxZoom);
  const setZoomRange = useGenerateStore((s) => s.setZoomRange);
  const setName = useGenerateStore((s) => s.setName);
  const datasetMaxZoom = useDatasetStore((s) => (s.info?.ready ? s.info.maxZoom : 14));
  const styleName = useStyleStore(selectCurrentStyleName);

  useEffect(() => {
    if (maxZoom > datasetMaxZoom) setZoomRange(Math.min(minZoom, datasetMaxZoom), datasetMaxZoom);
  }, [datasetMaxZoom, maxZoom, minZoom, setZoomRange]);

  useEffect(() => {
    setName(buildGenerationName(styleName, minZoom, maxZoom), false);
  }, [styleName, minZoom, maxZoom, setName]);
}

/** Everything the UI needs to decide whether and how the current selection can be generated. */
export function useGenerateGate() {
  const selection = useDrawingStore((s) => s.selection);
  const estimate = useGenerateStore((s) => s.estimate);
  const submitting = useGenerateStore((s) => s.submitting);
  const busy = useQueueStore(selectIsBusy);
  const submit = useSubmitGeneration();
  const limits = useAuthStore((s) => s.user?.limits ?? null);
  const withinGenerationQuota = useAuthStore(selectCanGenerate);

  const bounds = useMemo(() => selectionBounds(selection), [selection]);
  const areaKm2 = useMemo(() => selectionAreaKm2(selection), [selection]);
  const unlimited = limits?.unlimited ?? false;

  const areaOverLimit = areaKm2 !== null && limits?.maxAreaKm2 != null && !unlimited && areaKm2 > limits.maxAreaKm2;
  const tilesOverLimit = estimate != null && limits?.maxTiles != null && !unlimited && estimate.tiles > limits.maxTiles;
  const exceeds = !!(
    estimate?.limits.exceedsTileLimit ||
    estimate?.limits.exceedsZoomLimit ||
    areaOverLimit ||
    tilesOverLimit
  );
  const canSubmit = !!selection && !submitting && !exceeds && (estimate?.tiles ?? 0) > 0 && withinGenerationQuota;

  const limitMessage = !withinGenerationQuota
    ? 'No generations left on this account.'
    : areaOverLimit
      ? `Max area ${formatArea(limits!.maxAreaKm2!)}`
      : tilesOverLimit
        ? `Max tiles ${limits!.maxTiles!.toLocaleString()}`
        : null;

  return {
    selection,
    bounds,
    areaKm2,
    estimate,
    submitting,
    busy,
    submit,
    canSubmit,
    limitMessage,
    areaOverLimit,
    tilesOverLimit,
    withinGenerationQuota,
    remaining: limits?.generationsRemaining ?? null,
    unlimited,
    maxAreaKm2: limits?.maxAreaKm2 ?? null,
    retentionMinutes: limits?.retentionMinutes ?? null,
  };
}
