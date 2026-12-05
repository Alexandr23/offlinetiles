import styled from 'styled-components';
import { GeneratePanel } from '@/modules/generate/components/GeneratePanel';
import { WizardPanel } from '@/modules/generate/components/WizardPanel';
import { HistoryPanel } from '@/modules/history/HistoryPanel';
import { useQueueStore } from '@/modules/queue/queue.store';
import { StyleForm } from '@/modules/style-editor/components/StyleForm';
import { useUiStore } from '@/modules/ui/ui.store';
import { IconButton } from '@/shared/components/IconButton';
import { IconChevronRight, IconHistory } from '@/shared/components/Icons';
import { Panel } from '@/shared/components/Panel';
import { SheetHeader } from '@/shared/components/SheetHeader';
import { useIsMobile } from '@/shared/hooks/useMediaQuery';
import { mobile } from '@/shared/styles/responsive';

const Top = styled.header`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  height: 44px;
  padding: 0 8px 0 14px;
  flex-shrink: 0;
  border-bottom: 1px solid rgba(148, 176, 204, 0.1);
`;

const Title = styled.h2`
  margin: 0;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-text-primary);
`;

const BackBtn = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  height: 100%;
  padding-right: 10px;
  font-size: var(--font-size-sm);
  font-weight: var(--font-weight-semibold);
  letter-spacing: 0.14em;
  text-transform: uppercase;
  color: var(--color-text-primary);
  svg {
    transform: rotate(180deg);
    color: var(--color-text-muted);
  }
`;

const HistoryWrap = styled.span`
  position: relative;
  display: inline-flex;
`;

const Count = styled.span`
  position: absolute;
  top: -3px;
  right: -3px;
  min-width: 15px;
  height: 15px;
  padding: 0 4px;
  border-radius: 8px;
  display: grid;
  place-items: center;
  font-family: var(--font-mono);
  font-size: 9px;
  line-height: 1;
  color: var(--color-text-inverse);
  background: var(--color-accent);
  pointer-events: none;
`;

/** Opens the history list; shown in the panel header on desktop and the header bar on mobile. */
export function HistoryButton() {
  const count = useQueueStore((s) => s.history.length);
  const tab = useUiStore((s) => s.rightTab);
  const setTab = useUiStore((s) => s.setRightTab);
  return (
    <HistoryWrap>
      <IconButton
        label="History"
        size="md"
        active={tab === 'history'}
        onClick={() => setTab(tab === 'history' ? 'generate' : 'history')}
      >
        <IconHistory />
      </IconButton>
      {count > 0 && <Count aria-hidden>{count > 99 ? '99+' : count}</Count>}
    </HistoryWrap>
  );
}

export function RightPanel() {
  const tab = useUiStore((s) => s.rightTab);
  const generateView = useUiStore((s) => s.generateView);
  const setTab = useUiStore((s) => s.setRightTab);
  const historyCount = useQueueStore((s) => s.history.length);
  const isMobile = useIsMobile();

  if (tab === 'history') {
    return (
      <Panel aria-label="History">
        {isMobile ? (
          <SheetHeader
            title="History"
            subtitle={
              historyCount === 0 ? 'No generations yet' : `${historyCount} generation${historyCount === 1 ? '' : 's'}`
            }
            onBack={() => setTab('generate')}
            backLabel="Back to generate"
          />
        ) : (
          <Top>
            <BackBtn type="button" onClick={() => setTab('generate')}>
              <IconChevronRight size={14} />
              History
            </BackBtn>
          </Top>
        )}
        <HistoryPanel />
      </Panel>
    );
  }

  return (
    <Panel aria-label="Generate">
      {/* Mobile has the wizard title bar (and the header bar's history button) instead. */}
      {!isMobile && (
        <Top>
          <Title>Generate</Title>
          <HistoryButton />
        </Top>
      )}
      {generateView === 'style' ? <StyleForm /> : isMobile ? <WizardPanel /> : <GeneratePanel />}
    </Panel>
  );
}
