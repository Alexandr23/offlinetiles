import { useEffect, useRef, useState, type MouseEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { track } from '@/shared/analytics/analytics';
import { NAV, SITE } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { GUTTER, HEADER_HEIGHT, PrimaryLink, useAnchorNav, useReducedMotion } from './landing.ui';
import { Logo, LOGO_LABEL } from './Logo';

const Header = styled.header<{ $solid: boolean }>`
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  height: calc(${HEADER_HEIGHT} + env(safe-area-inset-top, 0px));
  padding: env(safe-area-inset-top, 0px) ${GUTTER} 0;
  background: ${({ $solid }) => ($solid ? t.glass : 'transparent')};
  border-bottom: 1px solid ${({ $solid }) => ($solid ? t.line : 'transparent')};
  backdrop-filter: blur(14px);
  transition:
    background 280ms ease,
    border-color 280ms ease;
`;

const Brand = styled(Link)`
  display: inline-flex;
  align-items: center;
  min-height: 44px;
  color: ${t.text};
  text-decoration: none;
`;

const Links = styled.nav`
  display: none;
  gap: 4px;
  font: 500 11px ${t.fontMono};
  letter-spacing: 0.14em;
  text-transform: uppercase;
  @media (min-width: 960px) {
    display: flex;
    position: absolute;
    top: calc(50% + env(safe-area-inset-top, 0px) / 2);
    left: 50%;
    transform: translate(-50%, -50%);
  }
  a {
    display: inline-flex;
    align-items: center;
    min-height: 44px;
    padding: 0 12px;
    color: ${t.textSecondary};
    text-decoration: none;
    transition: color 140ms ease;
    &:hover {
      color: ${t.text};
    }
  }
`;

const Actions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const CtaDesktop = styled(PrimaryLink)`
  display: none;
  @media (min-width: 560px) {
    display: inline-flex;
  }
`;

const MenuButton = styled.button`
  display: inline-grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  border: 1px solid ${t.lineStrong};
  background: ${t.glass};
  color: ${t.text};
  cursor: pointer;
  @media (min-width: 960px) {
    display: none;
  }
  &:hover {
    border-color: ${t.accent};
  }
  span {
    display: block;
    width: 18px;
    height: 2px;
    background: currentColor;
    box-shadow:
      0 -6px 0 currentColor,
      0 6px 0 currentColor;
    transition: box-shadow 160ms ease;
  }
  &[aria-expanded='true'] span {
    background: transparent;
    box-shadow: none;
  }
  &[aria-expanded='true'] {
    position: relative;
    &::before,
    &::after {
      content: '';
      position: absolute;
      width: 18px;
      height: 2px;
      background: currentColor;
    }
    &::before {
      transform: rotate(45deg);
    }
    &::after {
      transform: rotate(-45deg);
    }
  }
`;

const Scrim = styled.button`
  position: fixed;
  inset: 0;
  z-index: 38;
  border: 0;
  background: rgba(7, 11, 18, 0.55);
  cursor: pointer;
  @media (min-width: 960px) {
    display: none;
  }
`;

const Drawer = styled.div`
  position: fixed;
  inset: calc(${HEADER_HEIGHT} + env(safe-area-inset-top, 0px)) 0 auto 0;
  z-index: 39;
  display: grid;
  gap: 0;
  padding: 8px ${GUTTER} calc(24px + env(safe-area-inset-bottom, 0px));
  background: ${t.bg};
  border-bottom: 1px solid ${t.lineStrong};
  @media (min-width: 960px) {
    display: none;
  }
  a {
    display: flex;
    align-items: center;
    min-height: 52px;
    border-bottom: 1px solid ${t.line};
    color: ${t.text};
    font: 500 13px ${t.fontMono};
    letter-spacing: 0.14em;
    text-decoration: none;
    text-transform: uppercase;
  }
  a:last-child {
    margin-top: 16px;
    justify-content: center;
    border: 0;
    background: ${t.accent};
    color: ${t.onAccent};
    font-weight: 700;
  }
`;

export function Navigation() {
  const reduced = useReducedMotion();
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const anchor = useAnchorNav();
  const { pathname } = useLocation();
  const goTo = (href: string) => anchor(href, () => setOpen(false));

  const toTop = (event: MouseEvent<HTMLAnchorElement>) => {
    setOpen(false);
    if (pathname !== '/') return;
    event.preventDefault();
    window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
  };

  const onCta = () => {
    setOpen(false);
    track('navigation_cta_clicked', { location: 'header' });
  };

  return (
    <>
      <Header $solid={solid || open}>
        <Brand to="/" onClick={toTop} aria-label={LOGO_LABEL}>
          <Logo />
        </Brand>
        <Links aria-label="Primary">
          {NAV.items.map((item) => (
            <a key={item.href} href={item.href} onClick={goTo(item.href)}>
              {item.label}
            </a>
          ))}
        </Links>
        <Actions>
          <CtaDesktop to={SITE.editorPath} $compact onClick={onCta}>
            {NAV.cta}
          </CtaDesktop>
          <MenuButton
            ref={buttonRef}
            type="button"
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            onClick={() => setOpen((v) => !v)}
          >
            <span aria-hidden />
          </MenuButton>
        </Actions>
      </Header>
      {open && (
        <>
          <Scrim type="button" aria-label="Close menu" onClick={() => setOpen(false)} />
          <Drawer id="mobile-menu">
            {NAV.items.map((item) => (
              <a key={item.href} href={item.href} onClick={goTo(item.href)}>
                {item.label}
              </a>
            ))}
            <Link to={SITE.editorPath} onClick={onCta}>
              {NAV.cta}
            </Link>
          </Drawer>
        </>
      )}
    </>
  );
}
