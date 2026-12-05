import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { selectIsAdmin, useAuthStore } from '@/modules/auth/auth.store';
import { IconButton } from '@/shared/components/IconButton';
import { IconDashboard, IconLogout, IconUser } from '@/shared/components/Icons';
import { mapOverlayRadius, mapOverlaySurface, mapOverlayText } from '@/shared/styles/overlay';
import { mobile } from '@/shared/styles/responsive';
import { HistoryButton } from './RightPanel';

/** Height of the mobile header bar, below the status-bar safe area. */
export const MOBILE_HEADER_H = 56;

const Brand = styled(Link)`
  position: absolute;
  top: 14px;
  left: 14px;
  z-index: var(--z-map-overlay);
  display: inline-flex;
  text-decoration: none !important;
  transition: opacity var(--duration-fast) var(--easing-standard);
  &:hover {
    opacity: 0.8;
  }
  ${mobile} {
    top: calc(${MOBILE_HEADER_H}px / 2 + env(safe-area-inset-top, 0px));
    left: calc(16px + env(safe-area-inset-left, 0px));
    transform: translateY(-50%);
    padding: 10px 0;
  }
`;

const Wordmark = styled.span`
  font-size: 13px;
  font-weight: 800;
  letter-spacing: 0.2em;
  line-height: 1;
  color: #0b1220;
  user-select: none;
  white-space: nowrap;
  text-shadow:
    -1.5px -1.5px 0 rgba(255, 255, 255, 0.95),
    1.5px -1.5px 0 rgba(255, 255, 255, 0.95),
    -1.5px 1.5px 0 rgba(255, 255, 255, 0.95),
    1.5px 1.5px 0 rgba(255, 255, 255, 0.95),
    -2px 0 0 rgba(255, 255, 255, 0.95),
    2px 0 0 rgba(255, 255, 255, 0.95),
    0 -2px 0 rgba(255, 255, 255, 0.95),
    0 2px 0 rgba(255, 255, 255, 0.95),
    0 0 10px rgba(255, 255, 255, 0.85),
    0 0 18px rgba(255, 255, 255, 0.55);

  /* On the dark mobile header the halo trick is not needed. */
  ${mobile} {
    color: ${mapOverlayText};
    text-shadow: none;
  }
`;

/** Mobile-only header bar behind the brand and account actions. */
const Bar = styled.div`
  display: none;
  ${mobile} {
    display: block;
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: calc(${MOBILE_HEADER_H}px + env(safe-area-inset-top, 0px));
    z-index: var(--z-map-overlay);
    border-width: 0 0 1px;
    border-radius: 0;
    ${mapOverlaySurface}
    border-width: 0 0 1px;
    pointer-events: none;
  }
`;

const Dock = styled.div`
  position: absolute;
  left: 12px;
  bottom: 12px;
  z-index: var(--z-map-overlay);
  display: flex;
  flex-direction: column;
  gap: 8px;

  /* Mobile: bottom-left would sit under the sheet, so the account actions move top-right. */
  ${mobile} {
    top: calc((${MOBILE_HEADER_H}px - 46px) / 2 + env(safe-area-inset-top, 0px));
    right: calc(10px + env(safe-area-inset-right, 0px));
    bottom: auto;
    left: auto;
    flex-direction: row;
    align-items: center;
    gap: 0;
  }
`;

const Root = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 1px;
  width: 30px;
  padding: 2px;
  box-sizing: border-box;
  border-radius: ${mapOverlayRadius};
  ${mapOverlaySurface}

  button,
  a {
    width: 24px !important;
    height: 24px !important;
    flex-shrink: 0;
    border-radius: 4px;
    color: ${mapOverlayText};
  }
  button:hover:not(:disabled),
  a:hover {
    color: ${mapOverlayText};
  }
  button svg,
  a svg {
    width: 14px !important;
    height: 14px !important;
  }

  ${mobile} {
    flex-direction: row;
    width: auto;
    padding: 3px;
    gap: 2px;
    /* The header bar already provides the surface. */
    background: transparent;
    border-color: transparent;
    box-shadow: none;
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
    button,
    a {
      width: 40px !important;
      height: 40px !important;
      border-radius: 6px;
    }
    button svg,
    a svg {
      width: 20px !important;
      height: 20px !important;
    }
  }
`;

const DashBtn = styled(Link)`
  display: inline-grid;
  place-items: center;
  text-decoration: none !important;
  background: transparent;
  border: 1px solid transparent;
  transition: background var(--duration-fast) var(--easing-standard);
  &:hover {
    background: rgba(255, 255, 255, 0.08);
  }
`;

const MobileOnly = styled.div`
  display: none;
  ${mobile} {
    display: contents;
  }
`;

/** Floating brand mark over the map. */
export function Header() {
  return (
    <>
      <Bar aria-hidden />
      <Brand to="/" aria-label="Offline Tiles home">
        <Wordmark>OFFLINE TILES</Wordmark>
      </Brand>
    </>
  );
}

/** Bottom-left account dock: dashboard (admin) above user actions. */
export function AccountBar() {
  const user = useAuthStore((s) => s.user);
  const isAdmin = useAuthStore(selectIsAdmin);
  const setLoginOpen = useAuthStore((s) => s.setLoginOpen);
  const logout = useAuthStore((s) => s.logout);
  const role = user?.role ?? 'guest';
  const label = user?.login ?? (role === 'guest' ? 'Guest' : role);

  return (
    <Dock>
      {/* On desktop History lives in the panel header; on mobile it joins the header bar. */}
      <MobileOnly>
        <Root role="toolbar" aria-label="History">
          <HistoryButton />
        </Root>
      </MobileOnly>
      {isAdmin && (
        <Root role="toolbar" aria-label="Admin">
          <DashBtn to="/admin" aria-label="Dashboard" title="Dashboard">
            <IconDashboard size={14} />
          </DashBtn>
        </Root>
      )}
      <Root role="toolbar" aria-label="Account">
        {role === 'guest' ? (
          <IconButton size="sm" label="Sign in" tooltipSide="right" onClick={() => setLoginOpen(true)}>
            <IconUser />
          </IconButton>
        ) : (
          <>
            <IconButton size="sm" label={label} tooltipSide="right" aria-label={`Signed in as ${label}`}>
              <IconUser />
            </IconButton>
            <IconButton size="sm" label="Sign out" tooltipSide="right" onClick={() => void logout()}>
              <IconLogout />
            </IconButton>
          </>
        )}
      </Root>
    </Dock>
  );
}
