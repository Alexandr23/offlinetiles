import styled from 'styled-components';
import { selectCurrentStyleName, useStyleStore } from '@/modules/style-editor/style.store';
import { useUiStore, WIZARD_STEPS, type WizardStep } from '@/modules/ui/ui.store';
import { Button } from '@/shared/components/Button';
import { IconCheck, IconChevronRight, IconGenerate } from '@/shared/components/Icons';
import { Hint, PanelBody, PanelFooter } from '@/shared/components/Panel';
import { formatArea } from '@/shared/utils/format';
import { useGenerateDefaults, useGenerateGate, useSelectionLabel } from '../useGenerateGate';
import { EstimateCard } from './EstimateCard';
import { AreaStep, ExportStep, StyleStep } from './GenerateSteps';

/**
 * Mobile: the generate flow as three focused steps — Area → Style → Export — with the map
 * visible above. A sticky bar carries Back / Next (and Generate on the last step).
 */

const STEP_META: Record<WizardStep, { label: string; title: string; hint: string }> = {
  area: { label: 'Area', title: 'Select an area', hint: 'Search a country or draw a rectangle or polygon.' },
  style: { label: 'Style', title: 'Choose a style', hint: 'Pick a preset or one of your own styles.' },
  export: { label: 'Export', title: 'Export options', hint: 'Tile type, zoom levels and the size estimate.' },
};

const Stepper = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  flex-shrink: 0;
  border-bottom: 1px solid rgba(148, 176, 204, 0.1);
`;

const StepTab = styled.button<{ $active: boolean; $done: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  height: 44px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${({ $active }) => ($active ? 'var(--color-text-primary)' : 'var(--color-text-muted)')};
  &:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }
  &::after {
    content: '';
    position: absolute;
    left: 14px;
    right: 14px;
    bottom: -1px;
    height: 2px;
    background: ${({ $done }) => ($done ? 'var(--color-success)' : 'var(--color-accent)')};
    opacity: ${({ $active, $done }) => ($active || $done ? 1 : 0)};
  }
`;

const Num = styled.span<{ $active: boolean; $done: boolean }>`
  display: inline-grid;
  place-items: center;
  width: 20px;
  height: 20px;
  border-radius: 50%;
  font-family: var(--font-mono);
  font-size: 11px;
  letter-spacing: 0;
  color: ${({ $active, $done }) => ($done ? 'var(--color-text-inverse)' : $active ? 'var(--color-text-inverse)' : 'var(--color-text-secondary)')};
  background: ${({ $active, $done }) =>
    $done ? 'var(--color-success)' : $active ? 'var(--color-accent)' : 'var(--color-surface3)'};
`;

const Title = styled.h3`
  margin: 0 0 2px;
  font-size: var(--font-size-lg);
  font-weight: var(--font-weight-semibold);
  color: var(--color-text-primary);
`;

const Lead = styled.p`
  margin: 0 0 14px;
  font-size: var(--font-size-md);
  color: var(--color-text-muted);
  line-height: 1.45;
`;

const Bar = styled.div`
  display: grid;
  grid-template-columns: auto minmax(0, 1fr) auto;
  align-items: center;
  gap: 10px;
`;

const BarText = styled.div<{ $tone?: 'danger' }>`
  min-width: 0;
  font-size: var(--font-size-md);
  line-height: 1.3;
  color: ${({ $tone }) => ($tone === 'danger' ? 'var(--color-danger)' : 'var(--color-text-secondary)')};
  strong {
    display: block;
    color: var(--color-text-primary);
    font-weight: var(--font-weight-medium);
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  span {
    display: block;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const Back = styled(Button)`
  padding: 0;
  width: 44px;
  svg {
    transform: rotate(180deg);
  }
`;

const Spacer = styled.span`
  width: 44px;
`;

export function WizardPanel() {
  const step = useUiStore((s) => s.step);
  const setStep = useUiStore((s) => s.setStep);
  const label = useSelectionLabel();
  const styleName = useStyleStore(selectCurrentStyleName);
  const gate = useGenerateGate();
  useGenerateDefaults();

  const index = WIZARD_STEPS.indexOf(step);
  const hasArea = !!gate.selection;
  const canGoTo = (target: number) => target <= index || hasArea;
  const go = (target: number) => {
    const next = WIZARD_STEPS[target];
    if (next && canGoTo(target)) setStep(next);
  };
  const meta = STEP_META[step];

  return (
    <>
      <Stepper role="tablist" aria-label="Generate steps">
        {WIZARD_STEPS.map((s, i) => {
          const done = i < index && hasArea;
          const active = s === step;
          return (
            <StepTab
              key={s}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={!canGoTo(i)}
              $active={active}
              $done={done}
              onClick={() => go(i)}
            >
              <Num $active={active} $done={done}>
                {done ? <IconCheck size={11} /> : i + 1}
              </Num>
              {STEP_META[s].label}
            </StepTab>
          );
        })}
      </Stepper>

      <PanelBody>
        <Title>{meta.title}</Title>
        <Lead>{meta.hint}</Lead>

        {step === 'area' && <AreaStep drawTools />}

        {step === 'style' && <StyleStep />}

        {step === 'export' && (
          <>
            <ExportStep />
            <div style={{ marginTop: 14 }}>
              <EstimateCard />
            </div>
            {gate.limitMessage && (
              <Hint style={{ color: 'var(--color-danger)', marginTop: 10 }}>{gate.limitMessage}</Hint>
            )}
          </>
        )}
      </PanelBody>

      <PanelFooter>
        <Bar>
          {index > 0 ? (
            <Back aria-label="Back" onClick={() => go(index - 1)}>
              <IconChevronRight />
            </Back>
          ) : (
            <Spacer aria-hidden />
          )}

          {step === 'area' && (
            <BarText>
              {hasArea ? (
                <>
                  <strong>{label}</strong>
                  <span>{formatArea(gate.areaKm2)}</span>
                </>
              ) : (
                <span>No area selected</span>
              )}
            </BarText>
          )}
          {step === 'style' && (
            <BarText>
              <span>Style</span>
              <strong>{styleName}</strong>
            </BarText>
          )}
          {step === 'export' && (
            <BarText $tone={gate.limitMessage ? 'danger' : undefined}>
              <span>Generations left</span>
              <strong>{gate.unlimited ? '∞' : (gate.remaining ?? '—')}</strong>
            </BarText>
          )}

          {step !== 'export' ? (
            <Button
              variant="primary"
              size="lg"
              iconRight={<IconChevronRight />}
              disabled={!canGoTo(index + 1)}
              onClick={() => go(index + 1)}
            >
              Next
            </Button>
          ) : (
            <Button
              variant="primary"
              size="lg"
              icon={<IconGenerate />}
              disabled={!gate.canSubmit}
              loading={gate.submitting}
              onClick={gate.submit}
            >
              {gate.busy ? 'Queue' : 'Generate'}
            </Button>
          )}
        </Bar>
      </PanelFooter>
    </>
  );
}
