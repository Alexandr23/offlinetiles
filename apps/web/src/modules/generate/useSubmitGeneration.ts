import { useCallback } from 'react';
import { useAuthStore } from '@/modules/auth/auth.store';
import { useDrawingStore } from '@/modules/drawing/drawing.store';
import { useQueueStore } from '@/modules/queue/queue.store';
import { selectCurrentStyleId, selectCurrentStyleName, useStyleStore } from '@/modules/style-editor/style.store';
import { toastError, useUiStore } from '@/modules/ui/ui.store';
import { track } from '@/shared/analytics/analytics';
import { api } from '@/shared/api/endpoints';
import { formatRetentionMinutes } from '@/shared/utils/format';
import { buildGenerationName, useGenerateStore } from './generate.store';

/** Builds the immutable generation request from the current UI state and submits it. */
export function useSubmitGeneration(): () => Promise<void> {
  return useCallback(async () => {
    const selection = useDrawingStore.getState().selection;
    if (!selection) return;
    const exp = useGenerateStore.getState();
    const styleState = useStyleStore.getState();
    const styleName = selectCurrentStyleName(styleState);
    const styleId = selectCurrentStyleId(styleState);
    const ui = useUiStore.getState();
    const name = buildGenerationName(styleName, exp.minZoom, exp.maxZoom);

    exp.setSubmitting(true);
    try {
      const created = await api.generations.create({
        name,
        selection,
        minZoom: exp.minZoom,
        maxZoom: exp.maxZoom,
        content: exp.content,
        container: 'mbtiles',
        raster: exp.content === 'raster' ? { format: 'png', tileSize: exp.tileSize } : undefined,
        style: {
          styleId,
          styleName,
          styleSnapshot: styleState.workingStyle,
        },
      });
      track('generation_started', {
        content: exp.content,
        style: styleName,
        minZoom: exp.minZoom,
        maxZoom: exp.maxZoom,
      });
      useQueueStore.getState().handleEvent({ type: 'generation.created', data: created });
      await useAuthStore.getState().refresh();
      const retention = useAuthStore.getState().user?.limits.retentionMinutes ?? null;
      ui.pushToast({
        tone: retention != null && retention > 0 ? 'warning' : 'success',
        title: created.queuePosition && created.queuePosition > 1 ? `Queued #${created.queuePosition}` : 'Generation queued',
        message:
          retention != null && retention > 0
            ? `File will be removed after ${formatRetentionMinutes(retention)}`
            : created.name,
      });
    } catch (err) {
      toastError('Could not start generation', err);
      await useAuthStore.getState().refresh();
    } finally {
      useGenerateStore.getState().setSubmitting(false);
    }
  }, []);
}
