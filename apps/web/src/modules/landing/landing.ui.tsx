import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import styled, { css } from 'styled-components';
import { track, type AnalyticsEventName } from '@/shared/analytics/analytics';
import { landingTokens as t } from './landing.tokens';
import { ROOMY, SLIDE_ATTR } from './useSlides';

export const HEADER_HEIGHT = '64px';
export const GUTTER = 'clamp(20px, 4vw, 48px)';
export const EASE = 'cubic-bezier(0.2, 0, 0, 1)';
export { ROOMY, SLIDE_ATTR };

/** Spread onto slide roots: `<Section {...slideProps} id="…">`. */
export const slideProps = { [SLIDE_ATTR]: '' } as const;

/**
 * Exact one-viewport snap slide on roomy desktops, only when the root carries `data-slide`.
 * Height is locked to the viewport so snap never lands mid-section. Content inside each slide
 * is designed to fit; free-scroll sections (FAQ, contact) omit the attribute.
 */
export const slideFrame = css`
  &[${SLIDE_ATTR}] {
    @media ${ROOMY} {
      scroll-snap-align: start;
      scroll-snap-stop: always;
      scroll-margin-top: 0;
      display: flex;
      flex-direction: column;
      justify-content: center;
      height: 100svh;
      max-height: 100svh;
      min-height: 100svh;
      box-sizing: border-box;
      padding-top: calc(${HEADER_HEIGHT} + 20px);
      padding-bottom: 28px;
      overflow: hidden;
    }
  }
`;

/** True while the visitor asks for less motion. Updates live. */
export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = () => setReduced(query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

/**
 * Whether the element is on screen. With `once` it turns true on first sight and stays true; without
 * it, it follows visibility, which is how animations are paused while off screen.
 */
export function useInView<T extends Element>(
  ref: RefObject<T | null>,
  { once = false, rootMargin = '0px', threshold = 0.15 }: { once?: boolean; rootMargin?: string; threshold?: number } = {},
): boolean {
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        if (entry.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { rootMargin, threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [ref, once, rootMargin, threshold]);
  return inView;
}

export const display = css`
  font-stretch: 125%;
  font-weight: 800;
  letter-spacing: 0;
  line-height: 1;
  text-wrap: balance;
  text-transform: uppercase;
`;

export const Section = styled.section`
  position: relative;
  padding: clamp(48px, 7vw, 88px) ${GUTTER};
  scroll-margin-top: calc(${HEADER_HEIGHT} + env(safe-area-inset-top, 0px));
  ${slideFrame}
`;

export const Container = styled.div`
  width: 100%;
  /* 1200px on laptops, growing with the screen up to 1560px so wide monitors are not left mostly empty. */
  max-width: clamp(${t.maxWidth}, 60vw, 1560px);
  margin: 0 auto;
`;

export const Kicker = styled.p`
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 16px;
  color: ${t.accent};
  font: 500 11px ${t.fontMono};
  letter-spacing: 0.18em;
  text-transform: uppercase;
  &::before {
    content: '';
    width: 7px;
    height: 7px;
    background: currentColor;
  }
`;

export const SectionTitle = styled.h2`
  ${display}
  margin: 0;
  font-size: clamp(28px, 5.2vw, 56px);
  em {
    font-style: normal;
    color: ${t.violet};
  }
  /* Slides lock to one viewport on roomy desktops — keep the title from eating the body. */
  [${SLIDE_ATTR}] & {
    @media ${ROOMY} {
      font-size: clamp(28px, 3vw, 40px);
    }
  }
`;

export const Lede = styled.p`
  max-width: 62ch;
  margin: 20px 0 0;
  color: ${t.textSecondary};
  font-size: clamp(15px, 1.3vw, 17px);
  line-height: 1.65;
  [${SLIDE_ATTR}] & {
    @media ${ROOMY} {
      margin-top: 10px;
      font-size: 15px;
      line-height: 1.5;
    }
  }
`;

export const SectionHead = styled.header`
  margin-bottom: clamp(28px, 5vw, 56px);
  @media ${ROOMY} {
    margin-bottom: 16px;
  }
`;

export const Arrow = styled.span`
  transition: transform 160ms ${EASE};
`;

export const buttonCss = css`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  min-height: 48px;
  padding: 0 22px;
  border: 1px solid transparent;
  border-radius: ${t.radiusButton};
  font: 700 13px ${t.fontMono};
  letter-spacing: 0.12em;
  text-decoration: none;
  text-transform: uppercase;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background 140ms ease,
    border-color 140ms ease,
    color 140ms ease;
  &:hover ${Arrow} {
    transform: translateX(4px);
  }
  &:active {
    transform: translateY(1px);
  }
`;

const primary = css<{ $compact?: boolean }>`
  ${buttonCss}
  background: ${t.accent};
  color: ${t.onAccent};
  &:hover {
    background: ${t.accentHover};
  }
  ${({ $compact }) =>
    $compact &&
    css`
      min-height: 40px;
      padding: 0 16px;
      font-size: 12px;
    `}
`;

const secondary = css`
  ${buttonCss}
  border-color: ${t.lineStrong};
  background: ${t.glass};
  color: ${t.text};
  &:hover {
    border-color: ${t.accent};
    color: ${t.accent};
  }
`;

export const PrimaryLink = styled(Link)<{ $compact?: boolean }>`
  ${primary}
`;
export const PrimaryAnchor = styled.a<{ $compact?: boolean }>`
  ${primary}
`;
export const PrimaryButton = styled.button<{ $compact?: boolean }>`
  ${primary}
`;
export const SecondaryAnchor = styled.a`
  ${secondary}
`;
export const SecondaryButton = styled.button`
  ${secondary}
`;

export const CtaRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  @media (max-width: 520px) {
    flex-direction: column;
    > a,
    > button {
      width: 100%;
    }
  }
`;

export const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  padding: 0;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
  border: 0;
`;

/** A bordered glass panel used by cards across the page. */
export const panel = css`
  border: 1px solid ${t.line};
  background: ${t.glass};
  backdrop-filter: blur(10px);
`;

/** Scrolls to an in-page anchor, honouring reduced motion. */
export function scrollToId(id: string, reduced: boolean): void {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  history.replaceState(null, '', `#${id}`);
}

/** Ref helper for sections that only render their content once they near the viewport. */
export function useNearViewport<T extends Element>(rootMargin = '300px'): [RefObject<T | null>, boolean] {
  const ref = useRef<T>(null);
  const near = useInView(ref, { once: true, rootMargin, threshold: 0 });
  return [ref, near];
}

/** Fires an analytics event once, the first time the element is meaningfully on screen. */
export function useTrackView<T extends Element>(ref: RefObject<T | null>, name: AnalyticsEventName): void {
  const seen = useInView(ref, { once: true, threshold: 0.3 });
  useEffect(() => {
    if (seen) track(name);
  }, [seen, name]);
}

/**
 * Click handler factory for in-page links ("#faq"). On the landing page it scrolls; elsewhere it goes
 * to the landing page and lands on the section.
 */
export function useAnchorNav(): (href: string, after?: () => void) => (event: { preventDefault: () => void }) => void {
  const reduced = useReducedMotion();
  const { pathname } = useLocation();
  const navigate = useNavigate();
  return (href, after) => (event) => {
    event.preventDefault();
    after?.();
    if (pathname === '/') scrollToId(href.slice(1), reduced);
    else navigate(`/${href}`);
  };
}
