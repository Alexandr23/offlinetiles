import styled from 'styled-components';
import { InterestForm } from '@/modules/landing/InterestForm';
import { Modal } from '@/shared/components/Modal';

const Intro = styled.p`
  margin: 0 0 16px;
  color: var(--color-text-secondary);
  font-size: var(--font-size-md);
  line-height: 1.55;
  strong {
    color: var(--color-text-primary);
    font-weight: var(--font-weight-semibold);
  }
`;

/** Shown when Generate is clicked with no remaining quota — same contact form as the landing page. */
export function QuotaInterestModal({
  open,
  onClose,
  onSent,
}: {
  open: boolean;
  onClose: () => void;
  onSent?: () => void;
}) {
  return (
    <Modal open={open} onClose={onClose} title="Need more generations?" width={640}>
      <Intro>
        <strong>You have no more free generations.</strong> Want more? Tell us a bit about your use case and we will
        follow up.
      </Intro>
      <InterestForm
        onSent={() => {
          onSent?.();
          onClose();
        }}
      />
    </Modal>
  );
}
