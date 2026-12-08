import styled from 'styled-components';
import { INTEGRATIONS, USE_CASES } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Container, Kicker, Section, SectionHead, SectionTitle, panel, useTrackView } from './landing.ui';
import { useRef, type ComponentPropsWithoutRef } from 'react';

const List = styled.ul`
  display: grid;
  gap: 12px;
  margin: 0;
  padding: 0;
  list-style: none;
  grid-template-columns: 1fr;
  @media (min-width: 520px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  @media (min-width: 960px) {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
  @media (min-width: 1200px) {
    grid-template-columns: repeat(5, minmax(0, 1fr));
  }
`;

const Card = styled.li`
  ${panel}
  padding: 20px;
  h3 {
    margin: 14px 0 8px;
    font: 800 17px ${t.fontDisplay};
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

const Note = styled.p`
  margin: 24px 0 0;
  color: ${t.textMuted};
  font-size: 13px;
`;

type UseCaseIcon = (typeof USE_CASES.items)[number]['icon'];
type IntegrationIcon = (typeof INTEGRATIONS.items)[number]['icon'];
type IconName = UseCaseIcon | IntegrationIcon;

/** Plain line icons drawn here: no stock imagery, no third-party logos. */
function Icon({ name }: { name: IconName }) {
  const common = {
    width: 40,
    height: 40,
    viewBox: '0 0 40 40',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2,
    'aria-hidden': true,
    focusable: false,
  } as const;
  switch (name) {
    case 'phone':
      return (
        <svg {...common}>
          <rect x="11" y="3" width="18" height="34" />
          <path d="M17 32h6" />
          <path d="M15 12l5 4 5-4M15 20l5 4 5-4" stroke={t.cut} />
        </svg>
      );
    case 'compass':
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="16" />
          <path d="M26 14l-4 10-8 2 4-10z" stroke={t.cut} />
        </svg>
      );
    case 'route':
      return (
        <svg {...common}>
          <circle cx="9" cy="31" r="4" />
          <circle cx="31" cy="9" r="4" />
          <path d="M13 31h12a5 5 0 000-10H15a5 5 0 010-10h12" stroke={t.cut} />
        </svg>
      );
    case 'code':
      return (
        <svg {...common}>
          <path d="M14 11L5 20l9 9M26 11l9 9-9 9" />
          <path d="M23 8l-6 24" stroke={t.cut} />
        </svg>
      );
    case 'cap':
      return (
        <svg {...common}>
          <path d="M2 15l18-8 18 8-18 8z" />
          <path d="M9 19v8c0 3 5 6 11 6s11-3 11-6v-8" stroke={t.cut} />
        </svg>
      );
    case 'desktop':
      return (
        <svg {...common}>
          <rect x="4" y="6" width="32" height="22" />
          <path d="M14 34h12M20 28v6" />
          <path d="M10 14h8M10 19h14" stroke={t.cut} />
        </svg>
      );
    case 'globe':
      return (
        <svg {...common}>
          <circle cx="20" cy="20" r="16" />
          <path d="M4 20h32M20 4c6 6 6 26 0 32M20 4c-6 6-6 26 0 32" />
          <path d="M8 12h24M8 28h24" stroke={t.cut} />
        </svg>
      );
    case 'server':
      return (
        <svg {...common}>
          <rect x="6" y="4" width="28" height="10" />
          <rect x="6" y="15" width="28" height="10" />
          <rect x="6" y="26" width="28" height="10" />
          <path d="M10 9h2M10 20h2M10 31h2" stroke={t.cut} />
        </svg>
      );
    case 'layers':
      return (
        <svg {...common}>
          <path d="M20 5l16 8-16 8L4 13z" />
          <path d="M4 20l16 8 16-8M4 27l16 8 16-8" stroke={t.cut} />
        </svg>
      );
  }
}

export function UseCases(props: ComponentPropsWithoutRef<'section'>) {
  return (
    <Section id="use-cases" aria-labelledby="use-cases-title" {...props}>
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

export function Integrations(props: ComponentPropsWithoutRef<'section'>) {
  const ref = useRef<HTMLElement>(null);
  useTrackView(ref, 'integration_section_viewed');
  return (
    <Section id="integrations" ref={ref} aria-labelledby="integrations-title" {...props}>
      <Container>
        <SectionHead>
          <Kicker>{INTEGRATIONS.kicker}</Kicker>
          <SectionTitle id="integrations-title">
            {INTEGRATIONS.headline} <em>{INTEGRATIONS.headlineAccent}</em>
          </SectionTitle>
        </SectionHead>
        <List>
          {INTEGRATIONS.items.map((i) => (
            <Card key={i.title}>
              <Icon name={i.icon} />
              <h3>{i.title}</h3>
              <p>{i.body}</p>
            </Card>
          ))}
        </List>
        <Note>{INTEGRATIONS.note}</Note>
      </Container>
    </Section>
  );
}
