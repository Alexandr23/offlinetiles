import styled from 'styled-components';
import { track } from '@/shared/analytics/analytics';
import { FINAL_CTA, SITE } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Arrow, Container, CtaRow, GUTTER, PrimaryLink, SecondaryAnchor, display, scrollToId, useReducedMotion } from './landing.ui';

const Wrap = styled.section`
  padding: clamp(64px, 9vw, 112px) ${GUTTER};
  scroll-margin-top: 64px;
`;

const Box = styled(Container)`
  padding: clamp(32px, 6vw, 72px);
  border: 1px solid ${t.accent};
  background: linear-gradient(135deg, rgba(79, 209, 255, 0.1), ${t.glass} 60%);
  h2 {
    ${display}
    margin: 0;
    max-width: 18ch;
    font-size: clamp(30px, 4.6vw, 56px);
  }
  p {
    max-width: 52ch;
    margin: 20px 0 32px;
    color: ${t.textSecondary};
    font-size: clamp(15px, 1.3vw, 17px);
    line-height: 1.65;
  }
`;

export function FinalCta({ hasSamples }: { hasSamples: boolean }) {
  const reduced = useReducedMotion();
  return (
    <Wrap aria-labelledby="final-cta-title">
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
