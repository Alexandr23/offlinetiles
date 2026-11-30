import styled from 'styled-components';
import { OFFLINE } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Container, Kicker, Lede, Section, SectionHead, SectionTitle, panel } from './landing.ui';

const Flow = styled.div`
  display: grid;
  gap: 16px;
  align-items: stretch;
  @media (min-width: 860px) {
    grid-template-columns: 1fr 96px 1fr;
    gap: 0;
  }
`;

const Phase = styled.div<{ $offline?: boolean }>`
  ${panel}
  padding: 28px;
  border-style: ${({ $offline }) => ($offline ? 'dashed' : 'solid')};
  border-color: ${({ $offline }) => ($offline ? t.cut : t.line)};
  h3 {
    margin: 0 0 10px;
    font: 800 20px ${t.fontDisplay};
    font-stretch: 125%;
    text-transform: uppercase;
  }
  p {
    margin: 0;
    color: ${t.textSecondary};
    line-height: 1.65;
  }
`;

const Link = styled.div`
  display: grid;
  place-items: center;
  color: ${t.accent};
  font: 700 11px ${t.fontMono};
  letter-spacing: 0.06em;
  text-align: center;
  @media (max-width: 859px) {
    padding: 4px 0;
    &::after {
      content: '↓';
      font-size: 20px;
    }
  }
  @media (min-width: 860px) {
    grid-auto-flow: row;
    align-content: center;
    gap: 4px;
    &::after {
      content: '→';
      font-size: 24px;
    }
  }
`;

const Kinds = styled.div`
  display: grid;
  gap: 16px;
  margin-top: 16px;
  @media (min-width: 860px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const Kind = styled.div`
  padding: 20px 24px;
  border-left: 3px solid ${t.accent};
  background: ${t.glass};
  h3 {
    margin: 0 0 8px;
    font: 700 13px ${t.fontMono};
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  p {
    margin: 0;
    color: ${t.textSecondary};
    font-size: 14px;
    line-height: 1.65;
  }
`;

const Tools = styled.p`
  margin: 24px 0 0;
  color: ${t.textSecondary};
  font-size: 15px;
`;

export function OfflineUsage() {
  return (
    <Section id="offline" aria-labelledby="offline-title">
      <Container>
        <SectionHead>
          <Kicker>{OFFLINE.kicker}</Kicker>
          <SectionTitle id="offline-title">
            {OFFLINE.headline} <em>{OFFLINE.headlineAccent}</em>
          </SectionTitle>
          <Lede>{OFFLINE.lede}</Lede>
        </SectionHead>
        <Flow>
          <Phase>
            <h3>{OFFLINE.online.title}</h3>
            <p>{OFFLINE.online.body}</p>
          </Phase>
          <Link aria-hidden>.mbtiles</Link>
          <Phase $offline>
            <h3>{OFFLINE.offline.title}</h3>
            <p>{OFFLINE.offline.body}</p>
          </Phase>
        </Flow>
        <Kinds>
          <Kind>
            <h3>{OFFLINE.raster.title}</h3>
            <p>{OFFLINE.raster.body}</p>
          </Kind>
          <Kind>
            <h3>{OFFLINE.vector.title}</h3>
            <p>{OFFLINE.vector.body}</p>
          </Kind>
        </Kinds>
        <Tools>{OFFLINE.tools}</Tools>
      </Container>
    </Section>
  );
}
