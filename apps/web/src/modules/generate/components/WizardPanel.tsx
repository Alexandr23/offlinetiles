import styled from 'styled-components';
import { selectCurrentStyleName, useStyleStore } from '@/modules/style-editor/style.store';
import { useUiStore, WIZARD_STEPS, type WizardStep } from '@/modules/ui/ui.store';
import { IconChevronRight, IconGenerate, IconWarning } from '@/shared/components/Icons';
import { PanelBody } from '@/shared/components/Panel';
import { SheetAction, SheetHeader } from '@/shared/components/SheetHeader';
import { formatArea, formatRetentionMinutes } from '@/shared/utils/format';
import { useGenerateDefaults, useGenerateGate, useSelectionLabel } from '../useGenerateGate';
import { EstimateCard } from './EstimateCard';
import { AreaStep, ExportStep, StyleStep } from './GenerateSteps';
import { QuotaInterestModal } from './QuotaInterestModal';

/**
 * Mobile generate flow: one quiet title bar (the sheet peek) + the active step.
 * The heavy stepper tabs and sticky footer are gone — progress is a "1/3" note,
 * status lives in the subtitle, and Next/Generate is the only accent control.
 */

const STEP_TITLE: Record<WizardStep, string> = {
  area: 'Area',
  style: 'Style',
  export: 'Export',
};

const Estimate = styled.div`
  margin-top: 14px;
`;

const RetentionNotice = styled.div`
  display: flex;
  gap: 8px;
  align-items: flex-start;
  margin-top: 12px;
  padding: 10px 0 0;
  color: var(--color-warning);
  font-size: 13px;
  line-height: 1.45;
  svg {
    flex: none;
    margin-top: 2px;
  }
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

  const subtitle =
    gate.limitMessage ??
    (step === 'area'
      ? hasArea
        ? `${label} · ${formatArea(gate.areaKm2)}`
        : 'Search a country or draw on the map'
      : step === 'style'
        ? styleName
        : gate.unlimited
          ? 'Unlimited generations'
          : `${gate.remaining ?? '—'} left`);

  return (
    <>
      <SheetHeader
        title={STEP_TITLE[step]}
        meta={`${index + 1}/${WIZARD_STEPS.length}`}
        subtitle={subtitle}
        tone={gate.thanksForInterest ? 'accent' : gate.limitMessage ? 'danger' : 'muted'}
        onBack={index > 0 ? () => go(index - 1) : undefined}
      >
        {step !== 'export' ? (
          <SheetAction disabled={!canGoTo(index + 1)} onClick={() => go(index + 1)} aria-label="Next step">
            Next
            <IconChevronRight />
          </SheetAction>
        ) : (
          <SheetAction
            disabled={!gate.canClickGenerate}
            loading={gate.submitting}
            onClick={gate.requestGenerate}
            title={gate.limitMessage ?? undefined}
            aria-label={gate.generateLabel}
          >
            {gate.showGenerateIcon && <IconGenerate />}
            {gate.thanksForInterest ? 'Thanks for interest' : !gate.withinGenerationQuota ? 'Want more' : gate.busy ? 'Queue' : 'Generate'}
          </SheetAction>
        )}
      </SheetHeader>

      <QuotaInterestModal
        open={gate.quotaModalOpen}
        onClose={gate.closeQuotaModal}
        onSent={gate.markQuotaInterestSent}
      />

      <PanelBody>
        {step === 'area' && <AreaStep drawTools />}

        {step === 'style' && <StyleStep />}

        {step === 'export' && (
          <>
            <ExportStep />
            <Estimate>
              <EstimateCard quiet />
            </Estimate>
            {gate.retentionMinutes != null && gate.retentionMinutes > 0 && (
              <RetentionNotice>
                <IconWarning size={14} />
                <span>File will be removed after {formatRetentionMinutes(gate.retentionMinutes)}</span>
              </RetentionNotice>
            )}
          </>
        )}
      </PanelBody>
    </>
  );
}
