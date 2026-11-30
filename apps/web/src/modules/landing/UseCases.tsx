import styled from 'styled-components';
import { INTEGRATIONS, USE_CASES } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Container, Kicker, Lede, Section, SectionHead, SectionTitle, panel, useTrackView } from './landing.ui';
import { useRef } from 'react';

const List = styled.ul`
  display: grid;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
  grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
`;

const Card = styled.li`
  ${panel}
  padding: 24px;
  h3 {
    margin: 16px 0 8px;
    font: 800 18px ${t.fontDisplay};
    font-stretch: 125%;
    text-transform: uppercase;
  }
  p {
    margin: 0;
    color: ${t.textSecondary};
    font-size: 14px;
    line-height: 1.6;
  }
  svg {
    display: block;
    color: ${t.accent};
  }
`;

const Tool = styled(Card)`
  border-left: 3px solid ${t.accent};
  h3 {
    margin-top: 0;
    font-size: 16px;
  }
`;

const Note = styled.p`
  margin: 24px 0 0;
  color: ${t.textMuted};
  font-size: 13px;
`;

type IconName = (typeof USE_CASES.items)[number]['icon'];

/** Plain line icons drawn here: no stock imagery, no third-party logos. */
function Icon({ name }: { name: IconName }) {
  const common = { width: 40, height: 40, viewBox: '0 0 40 40', fill: 'none', stroke: 'currentColor', strokeWidth: 2, 'aria-hidden': true, focusable: false } as const;
  switch (name) {
    case 'phone':
      return (
        <svg {...common}>
          <rect x="11" y="3" width="18" height="34" />
          <path d="M17 32h6" />
          <path d="M15 12l5 4 5-4M15 20l5 4 5-4" stroke="#ff85b3" />
        </svg>
      );
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="16" />
          <path d="M26 14l-4 10-8 2 4-10z" stroke="#ff85b3" />
        </svg>
      );
    case 'route':
      return (
        <svg {...common}>
          <circle cx="9" cy="31" r="4" />
          <circle cx="31" cy="9" r="4" />
          <path d="M13 31h12a5 5 0 000-10H15a5 5 0 010-10h12" stroke="#ff85b3" />
        </svg>
      );
    case 'code':
      return (
        <svg {...common}>
          <path d="M14 11L5 20l9 9M26 11l9 9-9 9" />
          <path d="M23 8l-6 24" stroke="#ff85b3" />
        </svg>
      );
    case 'cap':
      return (
        <svg {...common}>
          <path d="M2 15l18-8 18 8-18 8z" />
          <path d="M9 19v8c0 3 5 6 11 6s11-3 11-6v-8" stroke="#ff85b3" />
        </svg>
      );
  }
}

export function UseCases() {
  return (
    <Section id="use-cases" aria-labelledby="use-cases-title">
      <Container>
        <SectionHead>
          <Kicker>{USE_CASES.kicker}</Kicker>
          <SectionTitle id="use-cases-title">
            {USE_CASES.headline} <em>{USE_CASES.headlineAccent}</em>
          </SectionTitle>
        </SectionHead>
        <List>
          {USE_CASES.items.map((u) => (
            <Card key={u.title}>
              <Icon name={u.icon} />
              <h3>{u.title}</h3>
              <p>{u.body}</p>
            </Card>
          ))}
        </List>
      </Container>
    </Section>
  );
}

export function Integrations() {
  const ref = useRef<HTMLElement>(null);
  useTrackView(ref, 'integration_section_viewed');
  return (
    <Section id="integrations" ref={ref} aria-labelledby="integrations-title">
      <Container>
      <SectionHead>
        <Kicker>{INTEGRATIONS.kicker}</Kicker>
        <SectionTitle id="integrations-title">
          {INTEGRATIONS.headline} <em>{INTEGRATIONS.headlineAccent}</em>
        </SectionTitle>
        <Lede>{INTEGRATIONS.lede}</Lede>
      </SectionHead>
      <List>
        {INTEGRATIONS.items.map((i) => (
          <Tool key={i.title}>
            <h3>{i.title}</h3>
            <p>{i.body}</p>
          </Tool>
        ))}
      </List>
      <Note>{INTEGRATIONS.note}</Note>
      </Container>
    </Section>
  );
}
