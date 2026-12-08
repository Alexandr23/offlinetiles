import type { ComponentPropsWithoutRef } from 'react';
import styled from 'styled-components';
import { track } from '@/shared/analytics/analytics';
import { FINAL_CTA, SITE } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import {
  Arrow,
  Container,
  CtaRow,
  GUTTER,
  PrimaryLink,
  SecondaryAnchor,
  display,
  scrollToId,
  slideFrame,
  useReducedMotion,
} from './landing.ui';

const Wrap = styled.section`
  padding: clamp(64px, 9vw, 112px) ${GUTTER};
  scroll-margin-top: 64px;
  ${slideFrame}
`;

const Box = styled(Container)`
  padding: clamp(28px, 6vw, 72px);
  border: 1px solid ${t.lineStrong};
  border-left: 3px solid ${t.accent};
  background: linear-gradient(135deg, rgba(255, 77, 184, 0.08), ${t.glass} 55%);
  h2 {
    ${display}
    margin: 0;
    max-width: 18ch;
    font-size: clamp(28px, 5.2vw, 56px);
  }
  p {
    max-width: 52ch;
    margin: 20px 0 28px;
    color: ${t.textSecondary};
    font-size: clamp(15px, 1.3vw, 17px);
    line-height: 1.65;
  }
`;

export function FinalCta({ hasSamples, ...props }: { hasSamples: boolean } & ComponentPropsWithoutRef<'section'>) {
  const reduced = useReducedMotion();
  return (
    <Wrap id="final-cta" aria-labelledby="final-cta-title" {...props}>
      <Box>
        <h2 id="final-cta-title">{FINAL_CTA.headline}</h2>
        <p>{FINAL_CTA.body}</p>
        <CtaRow>
          <PrimaryLink to={SITE.editorPath} onClick={() => track('final_cta_clicked', { location: 'final_primary' })}>
            {FINAL_CTA.primary} <Arrow aria-hidden>→</Arrow>
          </PrimaryLink>
          {hasSamples && (
            <SecondaryAnchor
              href="#samples"
              onClick={(event) => {
                event.preventDefault();
                track('final_cta_clicked', { location: 'final_sample' });
                scrollToId('samples', reduced);
              }}
            >
              {FINAL_CTA.secondary}
            </SecondaryAnchor>
          )}
        </CtaRow>
      </Box>
    </Wrap>
  );
}
