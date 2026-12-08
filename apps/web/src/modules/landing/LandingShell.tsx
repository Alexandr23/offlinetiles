import type { ReactNode, Ref } from 'react';
import styled, { createGlobalStyle } from 'styled-components';
import { BackdropTrace } from './BackdropTrace';
import { TILE_BACKDROP } from './landing.backdrop';
import { landingTokens as t } from './landing.tokens';
import { Footer } from './Footer';
import { Navigation } from './Navigation';
import { SlidePager, type SlideItem } from './SlidePager';
import { ROOMY } from './useSlides';

/**
 * Snap only on roomy desktops. Mobile and short windows keep free scroll. Wheel/key paging
 * in useSlides stops trackpad inertia from skipping a snap point.
 */
const SlideSnap = createGlobalStyle`
  @media ${ROOMY} {
    html {
      scroll-snap-type: y mandatory;
    }
  }
`;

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
    opacity: 0.55;
    pointer-events: none;
  }
  color: ${t.text};
  font-family: ${t.fontDisplay};
  font-size: 15px;
  line-height: 1.5;
  overflow-x: clip;
  -webkit-font-smoothing: antialiased;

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

type ShellProps = {
  children: ReactNode;
  hasSamples?: boolean;
  /**
   * When false, the caller renders the footer inside the page (e.g. inside the post-slide
   * block so scroll-snap can reach it). Defaults to true for sub-pages.
   */
  showFooter?: boolean;
  /** When set, enables desktop slide snap + pager. Omit on sub-pages like data licensing. */
  slides?: {
    items: readonly SlideItem[];
    active: number;
    pageRef: Ref<HTMLDivElement>;
  };
};

/** Navigation, skip link, page backdrop and footer shared by the landing page and its sub-pages. */
export function LandingShell({ children, hasSamples = false, showFooter = true, slides }: ShellProps) {
  return (
    <Page className="landing" ref={slides?.pageRef}>
      {slides && <SlideSnap />}
      <BackdropTrace />
      <SkipLink href="#main">Skip to content</SkipLink>
      <Navigation />
      {slides && <SlidePager slides={slides.items} active={slides.active} />}
      <main id="main">{children}</main>
      {showFooter && <Footer hasSamples={hasSamples} />}
    </Page>
  );
}
