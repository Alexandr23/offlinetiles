import type { ReactNode } from 'react';
import styled from 'styled-components';
import { TILE_BACKDROP } from './landing.backdrop';
import { landingTokens as t } from './landing.tokens';
import { Footer } from './Footer';
import { Navigation } from './Navigation';

const Page = styled.div`
  min-height: 100%;
  background: ${t.bg};
  isolation: isolate;
  /* Page backdrop, fixed to the screen: big tiles in the bottom-left corner, smaller and fainter towards the top-right. */
  &::before {
    content: '';
    position: fixed;
    inset: 0;
    z-index: -1;
    background: ${TILE_BACKDROP} left bottom / cover no-repeat;
    opacity: 0.7;
    pointer-events: none;
  }
  color: ${t.text};
  font-family: ${t.fontDisplay};
  font-size: 15px;
  line-height: 1.5;
  overflow-x: clip;

  a:focus-visible,
  button:focus-visible,
  summary:focus-visible {
    outline: 2px solid ${t.accent};
    outline-offset: 3px;
  }
  ::selection {
    background: ${t.accent};
    color: ${t.onAccent};
  }
  img {
    max-width: 100%;
  }
  [hidden] {
    display: none !important;
  }
`;

const SkipLink = styled.a`
  position: fixed;
  top: 8px;
  left: 8px;
  z-index: 60;
  padding: 10px 14px;
  background: ${t.accent};
  color: ${t.onAccent};
  font: 700 12px ${t.fontMono};
  letter-spacing: 0.1em;
  transform: translateY(-200%);
  &:focus {
    transform: none;
  }
`;

/** Navigation, skip link, page backdrop and footer shared by the landing page and its sub-pages. */
export function LandingShell({ children, hasSamples = false }: { children: ReactNode; hasSamples?: boolean }) {
  return (
    <Page className="landing">
      <SkipLink href="#main">Skip to content</SkipLink>
      <Navigation />
      <main id="main">{children}</main>
      <Footer hasSamples={hasSamples} />
    </Page>
  );
}
