import { useMemo, type ComponentPropsWithoutRef } from 'react';
import styled, { keyframes } from 'styled-components';
import { track } from '@/shared/analytics/analytics';
import { CapabilityStrip } from './CapabilityStrip';
import { HeroMapDemo } from './HeroMapDemo';
import { HERO, SITE } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import {
  Arrow,
  Container,
  GUTTER,
  HEADER_HEIGHT,
  Kicker,
  PrimaryLink,
  ROOMY,
  display,
  scrollToId,
  slideFrame,
  useReducedMotion,
} from './landing.ui';

const rise = keyframes`
  from { opacity: 0; transform: translateY(12px); }
  to { opacity: 1; transform: none; }
`;

const Wrap = styled.section`
  position: relative;
  padding: calc(${HEADER_HEIGHT} + env(safe-area-inset-top, 0px) + clamp(36px, 6vw, 80px)) ${GUTTER}
    clamp(36px, 5vw, 64px);
  ${slideFrame}
  @media ${ROOMY} {
    justify-content: center;
    gap: 0;
  }
`;

const Grid = styled(Container)`
  display: grid;
  gap: clamp(32px, 5vw, 64px);
  align-items: center;
  @media (min-width: 1100px) {
    grid-template-columns: minmax(0, 1fr) minmax(0, 1.05fr);
    gap: clamp(40px, 5vw, 72px);
  }
  @media ${ROOMY} {
    flex: 1 1 auto;
    min-height: 0;
  }
`;

const Copy = styled.div`
  min-width: 0;
  @media (prefers-reduced-motion: no-preference) {
    animation: ${rise} 700ms cubic-bezier(0.2, 0, 0, 1) both;
  }
`;

const Title = styled.h1`
  ${display}
  margin: 0;
  max-width: 12ch;
  font-size: clamp(34px, 8vw, 60px);
  @media (min-width: 1100px) {
    font-size: clamp(40px, 4.2vw, 58px);
  }
  line-height: 0.98;
  em {
    font-style: normal;
    color: ${t.violet};
  }
`;

const Lead = styled.p`
  max-width: 36ch;
  margin: 22px 0 0;
  color: ${t.textSecondary};
  font-size: clamp(15px, 1.35vw, 17px);
  line-height: 1.55;
  @media ${ROOMY} {
    margin-top: 18px;
    font-size: 15px;
    line-height: 1.5;
  }
`;

const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 18px 28px;
  margin-top: 28px;
  @media ${ROOMY} {
    margin-top: 24px;
  }
`;

const Ghost = styled.a`
  color: ${t.textMuted};
  font: 500 12px ${t.fontMono};
  letter-spacing: 0.12em;
  text-decoration: none;
  text-transform: uppercase;
  transition: color 160ms ease;
  &:hover {
    color: ${t.text};
  }
`;

const Demo = styled.div`
  min-width: 0;
  @media (prefers-reduced-motion: no-preference) {
    animation: ${rise} 900ms 120ms cubic-bezier(0.2, 0, 0, 1) both;
  }
  @media ${ROOMY} {
    max-height: min(58vh, 480px);
    display: flex;
    align-items: center;
    > * {
      width: 100%;
    }
  }
`;

/** The H1 with its closing phrase picked out: "Generate tiles online. [Use offline]". */
function useTitleParts() {
  return useMemo(() => {
    const accent = 'use offline';
    const i = HERO.h1.toLowerCase().lastIndexOf(accent);
    return i < 0 ? ([HERO.h1, ''] as const) : ([HERO.h1.slice(0, i), HERO.h1.slice(i)] as const);
  }, []);
}

export function Hero(props: ComponentPropsWithoutRef<'section'>) {
  const reduced = useReducedMotion();
  const [before, accent] = useTitleParts();
  return (
    <Wrap id="top" aria-labelledby="hero-title" {...props}>
      <Grid>
        <Copy>
          <Kicker>{HERO.kicker}</Kicker>
          <Title id="hero-title">
            {before}
            {accent && <em>{accent}</em>}
          </Title>
          <Lead>{HERO.body}</Lead>
          <Actions>
            <PrimaryLink to={SITE.editorPath} onClick={() => track('hero_cta_clicked', { location: 'hero_primary' })}>
              {HERO.primaryCta} <Arrow aria-hidden>→</Arrow>
            </PrimaryLink>
            <Ghost
              href="#how-it-works"
              onClick={(event) => {
                event.preventDefault();
                track('hero_cta_clicked', { location: 'hero_secondary' });
                scrollToId('how-it-works', reduced);
              }}
            >
              {HERO.secondaryCta}
            </Ghost>
          </Actions>
        </Copy>
        <Demo>
          <HeroMapDemo />
        </Demo>
      </Grid>
      <CapabilityStrip embedded />
    </Wrap>
  );
}
