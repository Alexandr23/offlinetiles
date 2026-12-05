import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { selectIsAdmin, useAuthStore } from '@/modules/auth/auth.store';
import { Logo, LOGO_LABEL } from '@/modules/landing/Logo';
import { landingTokens as t } from '@/modules/landing/landing.tokens';
import { IconButton } from '@/shared/components/IconButton';
import { IconDashboard, IconLogout, IconUser } from '@/shared/components/Icons';
import { mobile } from '@/shared/styles/responsive';
import { HistoryButton } from './RightPanel';

/** Height of the editor header bar, below the status-bar safe area. */
export const MOBILE_HEADER_H = 56;
/** Alias used when the same bar is shown on desktop. */
export const EDITOR_HEADER_H = MOBILE_HEADER_H;

const Bar = styled.header`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  z-index: var(--z-header);
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: calc(${EDITOR_HEADER_H}px + env(safe-area-inset-top, 0px));
  padding: env(safe-area-inset-top, 0px) max(16px, env(safe-area-inset-right, 0px)) 0
    max(16px, env(safe-area-inset-left, 0px));
  box-sizing: border-box;
  background: ${t.glass};
  border-bottom: 1px solid ${t.line};
  backdrop-filter: blur(14px);
  -webkit-backdrop-filter: blur(14px);
  color: ${t.text};
`;

const Brand = styled(Link)`
  display: inline-flex;
  align-items: center;
  color: ${t.text};
  text-decoration: none !important;
  transition: opacity var(--duration-fast) var(--easing-standard);
  &:hover {
    opacity: 0.85;
  }
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
`;

const Group = styled.div`
  display: flex;
  align-items: center;
  gap: 2px;
`;

const DashBtn = styled(Link)`
  display: inline-grid;
  place-items: center;
  width: 36px;
  height: 36px;
  border-radius: 6px;
  color: ${t.text};
  text-decoration: none !important;
  background: transparent;
  border: 1px solid transparent;
  transition: background var(--duration-fast) var(--easing-standard);
  &:hover {
    background: rgba(255, 255, 255, 0.08);
  }
  svg {
    width: 16px;
    height: 16px;
  }
`;

const MobileOnly = styled.div`
  display: none;
  ${mobile} {
    display: contents;
  }
`;

/** Top chrome: landing logo + account actions, glass bar matching the marketing site. */
export function Header() {
  return (
    <Bar>
      <Brand to="/" aria-label={LOGO_LABEL}>
        <Logo size={22} />
      </Brand>
      <AccountBar />
    </Bar>
  );
}

/** Account / admin / history actions in the header. */
export function AccountBar() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = useAuthStore(selectIsAdmin);
  const setLoginOpen = useAuthStore((s) => s.setLoginOpen);
  const logout = useAuthStore((s) => s.logout);
  const role = user?.role ?? 'guest';
  const label = user?.login ?? (role === 'guest' ? 'Guest' : role);

  return (
    <Actions>
      {/* On desktop History lives in the panel header; on mobile it joins the top bar. */}
      <MobileOnly>
        <Group role="toolbar" aria-label="History">
          <HistoryButton />
        </Group>
      </MobileOnly>
      {isAdmin && (
        <Group role="toolbar" aria-label="Admin">
          <DashBtn to="/admin" aria-label="Dashboard" title="Dashboard">
            <IconDashboard size={16} />
          </DashBtn>
        </Group>
      )}
      <Group role="toolbar" aria-label="Account">
        {role === 'guest' ? (
          <IconButton size="sm" label="Sign in" tooltipSide="bottom" onClick={() => setLoginOpen(true)}>
            <IconUser />
          </IconButton>
        ) : (
          <>
            <IconButton size="sm" label={label} tooltipSide="bottom" aria-label={`Signed in as ${label}`}>
              <IconUser />
            </IconButton>
            <IconButton size="sm" label="Sign out" tooltipSide="bottom" onClick={() => void logout()}>
              <IconLogout />
            </IconButton>
          </>
        )}
      </Group>
    </Actions>
  );
}
