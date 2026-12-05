import { useMemo, type ReactNode } from 'react';
import styled from 'styled-components';
import { useDatasetStore } from '@/modules/dataset/dataset.store';
import { CountrySearch } from '@/modules/drawing/CountrySearch';
import { selectionAreaKm2, useDrawingStore } from '@/modules/drawing/drawing.store';
import { StylePicker } from '@/modules/style-editor/components/StylePicker';
import { IconButton } from '@/shared/components/IconButton';
import { IconClear, IconPolygon, IconRectangle } from '@/shared/components/Icons';
import { SegmentedControl } from '@/shared/components/SegmentedControl';
import { RangeSlider } from '@/shared/components/Slider';
import { mobile } from '@/shared/styles/responsive';
import { formatArea } from '@/shared/utils/format';
import { useGenerateStore } from '../generate.store';
import { useSelectionLabel } from '../useGenerateGate';

/**
 * The three steps of the generate flow as plain building blocks:
 *  - desktop stacks all of them in one slim panel (GeneratePanel),
 *  - mobile shows one at a time (WizardPanel).
 */

/** Future formats land here; the control only renders when length > 1. */
const CONTAINER_OPTIONS = [{ value: 'mbtiles' as const, label: 'MBTiles' }];

/* ---------- section chrome (desktop) ---------- */

const Section = styled.section`
  min-width: 0;
`;

const SectionHead = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 24px;
  margin-bottom: 8px;
`;

const SectionTitle = styled.h3`
  margin: 0;
  display: flex;
  align-items: baseline;
  gap: 8px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-text-secondary);
`;

const SectionNumber = styled.span`
  font-family: var(--font-mono);
  color: var(--color-accent);
`;

export function StepSection({
  id,
  number,
  title,
  meta,
  action,
  children,
}: {
  id: string;
  number: number;
  title: string;
  meta?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Section aria-labelledby={id}>
      <SectionHead>
        <SectionTitle id={id}>
          <SectionNumber>{number}</SectionNumber>
          {title}
        </SectionTitle>
        {meta}
        {action}
      </SectionHead>
      {children}
    </Section>
  );
}

/* ---------- 1 · Area ---------- */

const Stack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  ${mobile} {
    gap: 12px;
  }
`;

const DrawRow = styled.div`
  display: flex;
  flex-shrink: 0;
  gap: 6px;
`;

const DrawBtn = styled.button<{ $active: boolean }>`
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  color: ${({ $active }) => ($active ? 'var(--color-text-inverse)' : 'var(--color-text-secondary)')};
  background: ${({ $active }) => ($active ? 'var(--color-accent)' : 'rgba(255, 255, 255, 0.06)')};
  transition:
    background var(--duration-fast) var(--easing-standard),
    color var(--duration-fast) var(--easing-standard);
  svg {
    width: 20px;
    height: 20px;
  }
`;

const Summary = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  min-height: 32px;
  font-size: var(--font-size-sm);
  color: var(--color-text-secondary);
  line-height: 1.45;
  strong {
    color: var(--color-text-primary);
    font-weight: var(--font-weight-medium);
  }
  em {
    font-style: normal;
    color: var(--color-text-muted);
  }
  .grow {
    flex: 1;
    min-width: 0;
  }
  kbd {
    font-family: var(--font-mono);
    font-size: var(--font-size-xs);
    padding: 0 4px;
    border-radius: var(--radius-sm);
    background: var(--color-surface3);
    color: var(--color-text-primary);
  }
`;

/**
 * Country search plus the current selection. `drawTools` adds Rectangle / Polygon
 * buttons — on desktop those live on the map controls, on mobile there are none.
 */
export function AreaStep({ drawTools = false }: { drawTools?: boolean }) {
  const selection = useDrawingStore((s) => s.selection);
  const tool = useDrawingStore((s) => s.tool);
  const setTool = useDrawingStore((s) => s.setTool);
  const clearSelection = useDrawingStore((s) => s.clear);
  const label = useSelectionLabel();
  const areaKm2 = useMemo(() => selectionAreaKm2(selection), [selection]);

  return (
    <Stack>
      <CountrySearch
        clearable={drawTools}
        selectionName={drawTools ? label : null}
        trailing={
          drawTools ? (
            <DrawRow>
              <DrawBtn
                type="button"
                $active={tool === 'rectangle'}
                aria-pressed={tool === 'rectangle'}
                aria-label="Draw rectangle"
                onClick={() => setTool(tool === 'rectangle' ? 'none' : 'rectangle')}
              >
                <IconRectangle />
              </DrawBtn>
              <DrawBtn
                type="button"
                $active={tool === 'polygon'}
                aria-pressed={tool === 'polygon'}
                aria-label="Draw polygon"
                onClick={() => setTool(tool === 'polygon' ? 'none' : 'polygon')}
              >
                <IconPolygon />
              </DrawBtn>
            </DrawRow>
          ) : undefined
        }
      />
      {/* Desktop: keep the full summary + shortcuts under the field. */}
      {!drawTools && (
        <Summary>
          {selection ? (
            <>
              <span className="grow">
                <strong>{label}</strong> · {formatArea(areaKm2)}
              </span>
              <IconButton label="Clear selection" size="sm" tone="danger" onClick={clearSelection}>
                <IconClear />
              </IconButton>
            </>
          ) : (
            <span className="grow">
              Search a country, or draw on the map: <kbd>R</kbd> rectangle · <kbd>P</kbd> polygon
            </span>
          )}
        </Summary>
      )}
    </Stack>
  );
}

/* ---------- 2 · Style ---------- */

export function StyleStep() {
  return <StylePicker />;
}

/* ---------- 3 · Export options ---------- */

const Field = styled.div`
  display: grid;
  grid-template-columns: 56px minmax(0, 1fr);
  align-items: center;
  gap: 10px;
  margin-bottom: 8px;
  &:last-child {
    margin-bottom: 0;
  }
  ${mobile} {
    grid-template-columns: 1fr;
    gap: 8px;
    margin-bottom: 14px;
  }
`;

const FieldLabel = styled.div`
  font-size: var(--font-size-xs);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-text-secondary);
  line-height: 1.2;
  ${mobile} {
    font-size: 11px;
    letter-spacing: 0.08em;
    color: var(--color-text-muted);
  }
`;

export function ExportStep() {
  const content = useGenerateStore((s) => s.content);
  const setContent = useGenerateStore((s) => s.setContent);
  const minZoom = useGenerateStore((s) => s.minZoom);
  const maxZoom = useGenerateStore((s) => s.maxZoom);
  const setZoomRange = useGenerateStore((s) => s.setZoomRange);
  const datasetMaxZoom = useDatasetStore((s) => (s.info?.ready ? s.info.maxZoom : 14));
  const datasetMinZoom = useDatasetStore((s) => (s.info?.ready ? s.info.minZoom : 0));

  return (
    <div>
      <Field>
        <FieldLabel>Type</FieldLabel>
        <SegmentedControl
          block
          value={content}
          onChange={setContent}
          options={[
            { value: 'vector', label: 'Vector' },
            { value: 'raster', label: 'Raster' },
          ]}
          aria-label="Tile type"
        />
      </Field>

      {CONTAINER_OPTIONS.length > 1 && (
        <Field>
          <FieldLabel>Container</FieldLabel>
          <SegmentedControl
            block
            value="mbtiles"
            onChange={() => {}}
            options={CONTAINER_OPTIONS}
            aria-label="Container"
          />
        </Field>
      )}

      <Field>
        <FieldLabel>Zoom</FieldLabel>
        <RangeSlider
          size="lg"
          showValues
          min={datasetMinZoom}
          max={datasetMaxZoom}
          step={1}
          value={[minZoom, maxZoom]}
          onChange={([a, b]) => setZoomRange(a, b)}
          aria-label="Zoom range"
        />
      </Field>
    </div>
  );
}
