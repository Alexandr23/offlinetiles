import styled from 'styled-components';
import { Button } from '@/shared/components/Button';
import { IconGenerate } from '@/shared/components/Icons';
import { Hint, Mono, PanelBody, PanelFooter } from '@/shared/components/Panel';
import { useGenerateStore } from '../generate.store';
import { useGenerateDefaults, useGenerateGate } from '../useGenerateGate';
import { EstimateCard } from './EstimateCard';
import { AreaStep, ExportStep, StepSection, StyleStep } from './GenerateSteps';

const Pipeline = styled.div`
  display: flex;
  flex-direction: column;
  gap: 22px;
`;

const FooterStats = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 10px;
`;

const GenerateRow = styled.div`
  display: grid;
  grid-template-columns: 1fr auto;
  gap: 10px;
  align-items: stretch;
`;

export const Remaining = styled.div<{ $exhausted: boolean }>`
  min-width: 72px;
  padding: 0 10px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  border-radius: var(--radius-md);
  border: 1px solid ${({ $exhausted }) => ($exhausted ? 'rgba(255, 92, 108, 0.35)' : 'var(--color-border-subtle)')};
  background: ${({ $exhausted }) => ($exhausted ? 'var(--color-danger-muted)' : 'var(--color-surface2)')};
  text-align: center;
  small {
    display: block;
    font-size: 9px;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--color-text-secondary);
  }
  strong {
    display: block;
    margin-top: 1px;
    font-family: var(--font-mono);
    font-size: var(--font-size-md);
    font-variant-numeric: tabular-nums;
    color: ${({ $exhausted }) => ($exhausted ? 'var(--color-danger)' : 'var(--color-text-primary)')};
  }
`;

/** Desktop: the three steps stacked in one slim panel, estimate + Generate pinned underneath. */
export function GeneratePanel() {
  const content = useGenerateStore((s) => s.content);
  const gate = useGenerateGate();
  useGenerateDefaults();

  return (
    <>
      <PanelBody>
        <Pipeline>
          <StepSection id="generate-step-area" number={1} title="Area">
            <AreaStep />
          </StepSection>

          <StepSection id="generate-step-style" number={2} title="Style">
            <StyleStep />
          </StepSection>

          <StepSection
            id="generate-step-output"
            number={3}
            title="Export"
            meta={
              <Mono $muted $size="xs">
                {content === 'raster' ? 'PNG' : 'MVT'} · MBTiles
              </Mono>
            }
          >
            <ExportStep />
          </StepSection>
        </Pipeline>
      </PanelBody>

      <PanelFooter>
        <FooterStats>
          <EstimateCard />
          {gate.limitMessage && <Hint style={{ color: 'var(--color-danger)', margin: 0 }}>{gate.limitMessage}</Hint>}
        </FooterStats>

        <GenerateRow>
          <Button
            block
            size="lg"
            variant="primary"
            icon={<IconGenerate />}
            disabled={!gate.canSubmit}
            loading={gate.submitting}
            onClick={gate.submit}
          >
            {gate.busy ? 'Add to queue' : 'Generate'}
          </Button>
          <Remaining $exhausted={!gate.withinGenerationQuota} title="Generations remaining">
            <small>Left</small>
            <strong>{gate.unlimited ? '∞' : (gate.remaining ?? '—')}</strong>
          </Remaining>
        </GenerateRow>
      </PanelFooter>
    </>
  );
}
