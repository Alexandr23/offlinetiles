import type { ComponentPropsWithoutRef } from 'react';
import styled from 'styled-components';
import { InterestForm } from './InterestForm';
import { CONTACT } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Container, Kicker, Lede, Section, SectionTitle } from './landing.ui';

const Grid = styled.div`
  display: grid;
  gap: 32px;
  @media (min-width: 940px) {
    grid-template-columns: minmax(0, 5fr) minmax(0, 7fr);
    column-gap: 64px;
    align-items: start;
  }
`;

const Details = styled.dl`
  display: grid;
  gap: 18px;
  margin: 32px 0 0;
  dt {
    color: ${t.accent};
    font: 500 11px ${t.fontMono};
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  dd {
    margin: 6px 0 0;
    font-size: 16px;
    font-weight: 600;
    overflow-wrap: anywhere;
  }
  a {
    color: ${t.text};
    text-decoration: none;
    border-bottom: 1px solid ${t.lineStrong};
    &:hover {
      color: ${t.accent};
      border-color: ${t.accent};
    }
  }
`;

export function Contact(props: ComponentPropsWithoutRef<'section'>) {
  return (
    <Section id="contact" aria-labelledby="contact-title" {...props}>
      <Container>
        <Grid>
          <div>
            <Kicker>{CONTACT.kicker}</Kicker>
            <SectionTitle id="contact-title">
              {CONTACT.headline} <em>{CONTACT.headlineAccent}</em>
            </SectionTitle>
            <Lede>{CONTACT.body}</Lede>
            <Details>
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
                </dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>{CONTACT.location}</dd>
              </div>
            </Details>
          </div>
          <InterestForm />
        </Grid>
      </Container>
    </Section>
  );
}
