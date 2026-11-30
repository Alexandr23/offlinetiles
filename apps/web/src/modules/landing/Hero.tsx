import { useMemo } from 'react';
import styled from 'styled-components';
import { track } from '@/shared/analytics/analytics';
import { HeroMapDemo } from './HeroMapDemo';
import { HERO, SITE } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import {
  Arrow,
  Container,
  CtaRow,
  GUTTER,
  HEADER_HEIGHT,
  Kicker,
  PrimaryLink,
  SecondaryAnchor,
  display,
  scrollToId,
  useReducedMotion,
} from './landing.ui';

const Wrap = styled.section`
  position: relative;
  padding: calc(${HEADER_HEIGHT} + clamp(32px, 6vw, 80px)) ${GUTTER} clamp(48px, 7vw, 96px);
`;

const Grid = styled(Container)`
  display: grid;
  gap: clamp(32px, 5vw, 56px);
  align-items: center;
  @media (min-width: 1000px) {
    grid-template-columns: minmax(0, 1.05fr) minmax(0, 0.95fr);
    gap: 64px;
  }
`;

const Title = styled.h1`
  ${display}
  margin: 0;
  font-size: clamp(30px, 4.1vw, 54px);
  @media (min-width: 2000px) {
    font-size: 72px;
  }
  line-height: 1.02;
  em {
    font-style: normal;
    color: ${t.cut};
  }
`;

const Lead = styled.p`
  max-width: 52ch;
  margin: 24px 0 32px;
  color: ${t.textSecondary};
  font-size: clamp(16px, 1.4vw, 18px);
  line-height: 1.65;
`;

const Note = styled.p`
  margin: 18px 0 0;
  color: ${t.textMuted};
  font: 500 12px ${t.fontMono};
  letter-spacing: 0.08em;
`;

const Demo = styled.div`
  min-width: 0;
`;

/** The H1 with its last words picked out: "Generate raster and vector MBTiles for [offline maps]". */
function useTitleParts() {
  return useMemo(() => {
    const accent = 'offline maps';
    const i = HERO.h1.toLowerCase().lastIndexOf(accent);
    return i < 0 ? ([HERO.h1, ''] as const) : ([HERO.h1.slice(0, i), HERO.h1.slice(i)] as const);
  }, []);
}

export function Hero() {
  const reduced = useReducedMotion();
  const [before, accent] = useTitleParts();
  return (
    <Wrap aria-labelledby="hero-title">
      <Grid>
        <div>
          <Kicker>{HERO.kicker}</Kicker>
          <Title id="hero-title">
            {before}
            {accent && <em>{accent}</em>}
          </Title>
          <Lead>{HERO.body}</Lead>
          <CtaRow>
            <PrimaryLink to={SITE.editorPath} onClick={() => track('hero_cta_clicked', { location: 'hero_primary' })}>
              {HERO.primaryCta} <Arrow aria-hidden>→</Arrow>
            </PrimaryLink>
            <SecondaryAnchor
              href="#how-it-works"
              onClick={(event) => {
                event.preventDefault();
                track('hero_cta_clicked', { location: 'hero_secondary' });
                scrollToId('how-it-works', reduced);
              }}
            >
              {HERO.secondaryCta}
            </SecondaryAnchor>
          </CtaRow>
          <Note>{HERO.note}</Note>
        </div>
        <Demo>
          <HeroMapDemo />
        </Demo>
      </Grid>
    </Wrap>
  );
}
