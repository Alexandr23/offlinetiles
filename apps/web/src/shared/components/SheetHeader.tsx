import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styled from 'styled-components';
import { SHEET_PEEK_ATTR } from '@/shared/utils/viewport';
import { IconChevronRight } from './Icons';
import { Spinner } from './Spinner';

/**
 * Title bar of the mobile bottom sheet, and the only part of it left on screen when the sheet
 * is minimized. It says where you are in one line, what is going on in a second one, and
 * carries the single primary action of the view.
 */

const Root = styled.header`
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  min-height: 56px;
  padding: 4px max(16px, env(safe-area-inset-right, 0px)) 12px max(16px, env(safe-area-inset-left, 0px));
`;

const Back = styled.button`
  display: grid;
  place-items: center;
  flex-shrink: 0;
  width: 32px;
  height: 40px;
  /* Pull the chevron out to the text margin; the tap target stays 40px tall. */
  margin: 0 -6px 0 -10px;
  color: var(--color-text-secondary);
  svg {
    width: 20px;
    height: 20px;
    transform: rotate(180deg);
  }
`;

const Text = styled.div`
  flex: 1;
  min-width: 0;
`;

const Title = styled.h2`
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin: 0;
  font-size: 16px;
  font-weight: var(--font-weight-semibold);
  line-height: 20px;
  letter-spacing: -0.01em;
  color: var(--color-text-primary);
  > span:first-child {
    min-width: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
`;

const Meta = styled.span`
  flex-shrink: 0;
  font-size: 13px;
  font-weight: var(--font-weight-regular);
  letter-spacing: 0;
  color: var(--color-text-muted);
  font-variant-numeric: tabular-nums;
`;

const Subtitle = styled.div<{ $tone: 'muted' | 'danger' | 'accent' }>`
  font-size: 13px;
  line-height: 18px;
  color: ${({ $tone }) =>
    $tone === 'danger' ? 'var(--color-danger)' : $tone === 'accent' ? 'var(--color-accent)' : 'var(--color-text-muted)'};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
`;

export interface SheetHeaderProps {
  title: ReactNode;
  /** Small muted note after the title, e.g. the step counter. */
  meta?: ReactNode;
  subtitle?: ReactNode;
  /** `danger` / `accent` color the subtitle (blocked reason vs positive note). */
  tone?: 'muted' | 'danger' | 'accent';
  onBack?: () => void;
  backLabel?: string;
  /** Actions on the right; keep it to one primary `SheetAction`. */
  children?: ReactNode;
}

export function SheetHeader({
  title,
  meta,
  subtitle,
  tone = 'muted',
  onBack,
  backLabel = 'Back',
  children,
}: SheetHeaderProps) {
  return (
    <Root {...{ [SHEET_PEEK_ATTR]: '' }}>
      {onBack && (
        <Back type="button" aria-label={backLabel} onClick={onBack}>
          <IconChevronRight />
        </Back>
      )}
      <Text>
        <Title>
          <span>{title}</span>
          {meta && <Meta>{meta}</Meta>}
        </Title>
        {subtitle && (
          <Subtitle $tone={tone} role={tone === 'danger' ? 'status' : undefined}>
            {subtitle}
          </Subtitle>
        )}
      </Text>
      {children && <Actions>{children}</Actions>}
    </Root>
  );
}

const ActionRoot = styled.button<{ $variant: 'primary' | 'quiet'; $loading: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  height: 40px;
  min-width: 40px;
  padding: 0 ${({ $variant }) => ($variant === 'primary' ? 18 : 14)}px;
  border-radius: 12px;
  font-size: 15px;
  font-weight: var(--font-weight-semibold);
  white-space: nowrap;
  background: ${({ $variant }) => ($variant === 'primary' ? 'var(--color-accent)' : 'rgba(255, 255, 255, 0.08)')};
  color: ${({ $variant, $loading }) =>
    $loading ? 'transparent' : $variant === 'primary' ? 'var(--color-text-inverse)' : 'var(--color-text-primary)'};
  transition:
    opacity var(--duration-fast) var(--easing-standard),
    transform var(--duration-fast) var(--easing-standard);
  &:active:not(:disabled) {
    transform: scale(0.97);
  }
  &:disabled {
    opacity: ${({ $loading }) => ($loading ? 1 : 0.35)};
    cursor: not-allowed;
  }
  svg {
    width: 20px;
    height: 20px;
  }
`;

const Busy = styled.span<{ $variant: 'primary' | 'quiet' }>`
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;
  color: ${({ $variant }) => ($variant === 'primary' ? 'var(--color-text-inverse)' : 'var(--color-text-primary)')};
`;

export interface SheetActionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** `primary` is the one accent-coloured thing in the sheet; `quiet` is everything else. */
  variant?: 'primary' | 'quiet';
  loading?: boolean;
}

export function SheetAction({ variant = 'primary', loading = false, disabled, children, ...rest }: SheetActionProps) {
  return (
    <ActionRoot type="button" $variant={variant} $loading={loading} disabled={disabled || loading} {...rest}>
      {children}
      {loading && (
        <Busy $variant={variant} aria-hidden>
          <Spinner size={16} />
        </Busy>
      )}
    </ActionRoot>
  );
}
