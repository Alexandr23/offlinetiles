import { useId } from 'react';
import styled from 'styled-components';
import { tokens } from '@/shared/styles/tokens';
import { SITE } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { WORDMARK } from './wordmark';

/** Brand ends: violet (bottom-left) → pink (top-right). */
const PINK = tokens.color.selection;
const VIOLET = t.violet;

/** The four small tiles in the top-right corner. */
const Small = styled.g`
  transition: transform 180ms cubic-bezier(0.2, 0, 0, 1);
`;

const Root = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 10px;
  color: ${t.text};
  svg {
    display: block;
    flex: none;
  }
  /* The small tiles drift off towards the corner. */
  a:hover > & ${Small}, a:focus-visible > & ${Small} {
    transform: translate(1.5px, -1.5px);
  }
`;

const Beta = styled.span`
  margin-left: -2px;
  color: ${t.violet};
  font: 600 18px/1 ${t.fontScript};
  letter-spacing: 0.02em;
  transform: rotate(-6deg);
  transform-origin: left center;
`;

/**
 * Three big map tiles, and where the fourth would be, four small ones: the tile pyramid in one
 * mark. Violet (bottom-left) → pink (top-right) glass gradient, sharp rectangles.
 * Same geometry as /favicon.svg.
 */
export function LogoMark({ size = 24 }: { size?: number }) {
  const uid = useId().replace(/:/g, '');
  const brand = `brand-${uid}`;
  const sheen = `sheen-${uid}`;

  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden focusable="false">
      <defs>
        <linearGradient id={brand} x1="3" y1="29" x2="29" y2="3" gradientUnits="userSpaceOnUse">
          <stop stopColor="#4C1D95" />
          <stop offset={0.28} stopColor="#7C3AED" />
          <stop offset={0.55} stopColor="#C026D3" />
          <stop offset={0.78} stopColor="#F472B6" />
          <stop offset="1" stopColor="#FF6BCB" />
        </linearGradient>
        <linearGradient id={sheen} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#fff" stopOpacity={0.55} />
          <stop offset={0.45} stopColor="#fff" stopOpacity={0.08} />
          <stop offset="1" stopColor="#fff" stopOpacity={0} />
        </linearGradient>
      </defs>
      <path fill={`url(#${brand})`} d="M3 3h12v12H3zM3 17h12v12H3zM17 17h12v12H17z" />
      <Small>
        <path fill={`url(#${brand})`} d="M17 3h5v5h-5zM24 3h5v5h-5zM17 10h5v5h-5zM24 10h5v5h-5z" />
      </Small>
      <path
        fill={`url(#${sheen})`}
        d="M3 3h12v12H3zM3 17h12v12H3zM17 17h12v12H17zM17 3h5v5h-5zM24 3h5v5h-5zM17 10h5v5h-5zM24 10h5v5h-5z"
        pointerEvents="none"
      />
    </svg>
  );
}

/** The name in its own cut letterforms, `height` pixels tall. */
export function Wordmark({ height = 11 }: { height?: number }) {
  return (
    <svg
      width={Math.round(height * WORDMARK.aspectRatio)}
      height={height}
      viewBox={WORDMARK.viewBox}
      aria-hidden
      focusable="false"
    >
      <path fill="currentColor" d={WORDMARK.offline} />
      <path fill={VIOLET} d={WORDMARK.tiles} />
    </svg>
  );
}

/** Mark + wordmark + cursive Beta. Decorative on its own: give the surrounding link an accessible name. */
export function Logo({ size }: { size?: number }) {
  return (
    <Root>
      <LogoMark size={size} />
      <Wordmark />
      <Beta aria-hidden>Beta</Beta>
    </Root>
  );
}

export const LOGO_LABEL = `${SITE.name} home (beta)`;

/** Exported for diagrams / accents that should match the mark. */
export const logoColors = { pink: PINK, violet: VIOLET } as const;
