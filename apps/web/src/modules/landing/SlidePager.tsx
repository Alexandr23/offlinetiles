import styled from 'styled-components';
import { landingTokens as t } from './landing.tokens';
import { EASE } from './landing.ui';
import { ROOMY } from './useSlides';

const Pager = styled.nav`
  position: fixed;
  top: 50%;
  right: 6px;
  z-index: 30;
  display: none;
  flex-direction: column;
  align-items: center;
  transform: translateY(-50%);
  color: ${t.textMuted};
  font: 500 10px ${t.fontMono};
  letter-spacing: 0.1em;
  @media ${ROOMY} {
    display: flex;
  }
  span:first-child {
    margin-bottom: 8px;
    color: ${t.accent};
  }
  span:last-child {
    margin-top: 8px;
  }
  a {
    padding: 5px 9px;
    &::before {
      content: '';
      display: block;
      width: 6px;
      height: 6px;
      background: ${t.lineStrong};
      transition:
        height 240ms ${EASE},
        background 240ms ease;
    }
    &:hover::before {
      background: ${t.text};
    }
    &[aria-current='true']::before {
      height: 24px;
      background: ${t.accent};
    }
  }
`;

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

export type SlideItem = { readonly id: string; readonly label: string };

/** Fixed dots on roomy desktops: which slide is showing and jump links. */
export function SlidePager({ slides, active }: { slides: readonly SlideItem[]; active: number }) {
  if (slides.length === 0) return null;
  const onSlide = active >= 0 && active < slides.length;
  return (
    <Pager aria-label="Slides">
      <span aria-hidden>{onSlide ? pad(active + 1) : '··'}</span>
      {slides.map((s, i) => (
        <a key={s.id} href={`#${s.id}`} aria-label={s.label} aria-current={i === active ? 'true' : undefined} />
      ))}
      <span aria-hidden>{pad(slides.length)}</span>
    </Pager>
  );
}
