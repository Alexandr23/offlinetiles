import type { ComponentPropsWithoutRef } from 'react';
import styled, { css } from 'styled-components';
import { COMPARISON } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Container, Kicker, Section, SectionHead, SectionTitle, panel } from './landing.ui';

const Grid = styled.div`
  display: grid;
  gap: 16px;
  @media (min-width: 820px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const Col = styled.div<{ $ours?: boolean }>`
  ${panel}
  padding: 28px;
  ${({ $ours }) =>
    $ours &&
    css`
      border-color: ${t.accent};
      background: linear-gradient(180deg, rgba(255, 77, 184, 0.08), ${t.glass});
    `}
  h3 {
    margin: 0 0 20px;
    font: 800 20px ${t.fontDisplay};
    font-stretch: 125%;
    text-transform: uppercase;
    color: ${({ $ours }) => ($ours ? t.accent : t.text)};
  }
  ol {
    display: grid;
    gap: 14px;
    margin: 0;
    padding: 0;
    list-style: none;
    counter-reset: step;
  }
  li {
    display: grid;
    grid-template-columns: 32px 1fr;
    align-items: baseline;
    color: ${({ $ours }) => ($ours ? t.text : t.textSecondary)};
    line-height: 1.5;
    counter-increment: step;
    &::before {
      content: counter(step, decimal-leading-zero);
      color: ${({ $ours }) => ($ours ? t.accent : t.textMuted)};
      font: 500 12px ${t.fontMono};
    }
  }
`;

const Note = styled.p`
  margin: 20px 0 0;
  color: ${t.textMuted};
  font-size: 13px;
  line-height: 1.6;
`;

export function WorkflowComparison(props: ComponentPropsWithoutRef<'section'>) {
  return (
    <Section id="why" aria-labelledby="why-title" {...props}>
      <Container>
        <SectionHead>
          <Kicker>{COMPARISON.kicker}</Kicker>
          <SectionTitle id="why-title">
            {COMPARISON.headline} <em>{COMPARISON.headlineAccent}</em>
          </SectionTitle>
        </SectionHead>
        <Grid>
          <Col>
            <h3>{COMPARISON.traditional.title}</h3>
            <ol>
              {COMPARISON.traditional.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </Col>
          <Col $ours>
            <h3>{COMPARISON.ours.title}</h3>
            <ol>
              {COMPARISON.ours.steps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </Col>
        </Grid>
        <Note>{COMPARISON.note}</Note>
      </Container>
    </Section>
  );
}
