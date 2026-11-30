import { useEffect } from 'react';
import styled from 'styled-components';
import { usePageMeta } from '@/shared/hooks/usePageMeta';
import { CONTACT, LICENSING, SITE } from './landing.content';
import { LandingShell } from './LandingShell';
import { landingTokens as t } from './landing.tokens';
import { Container, GUTTER, HEADER_HEIGHT, Lede, SectionTitle } from './landing.ui';

const Wrap = styled.section`
  padding: calc(${HEADER_HEIGHT} + clamp(40px, 7vw, 88px)) ${GUTTER} clamp(64px, 9vw, 112px);
`;

const Narrow = styled(Container)`
  max-width: 820px;
`;

const Block = styled.section`
  padding: 28px 0;
  border-top: 1px solid ${t.line};
  h2 {
    margin: 0 0 12px;
    font: 800 20px ${t.fontDisplay};
    font-stretch: 125%;
    text-transform: uppercase;
  }
  p {
    margin: 0;
    color: ${t.textSecondary};
    font-size: 16px;
    line-height: 1.75;
  }
  ul {
    display: grid;
    gap: 6px;
    margin: 16px 0 0;
    padding: 0;
    list-style: none;
  }
  a {
    color: ${t.accent};
  }
`;

const List = styled.div`
  margin-top: 40px;
`;

export function DataLicensingPage() {
  usePageMeta({
    title: LICENSING.title,
    description: LICENSING.description,
    canonical: `${SITE.url}${SITE.licensingPath}`,
    robots: 'index, follow',
  });
  useEffect(() => {
    document.body.dataset.scroll = 'auto';
    window.scrollTo(0, 0);
    return () => {
      delete document.body.dataset.scroll;
    };
  }, []);

  return (
    <LandingShell>
      <Wrap aria-labelledby="licensing-title">
        <Narrow>
          <SectionTitle as="h1" id="licensing-title">
            {LICENSING.headline}
          </SectionTitle>
          <Lede>{LICENSING.lede}</Lede>
          <List>
            {LICENSING.sections.map((s) => (
              <Block key={s.title}>
                <h2>{s.title}</h2>
                <p>{s.body}</p>
                {s.links.length > 0 && (
                  <ul>
                    {s.links.map((l) => (
                      <li key={l.href}>
                        <a href={l.href} rel="noopener noreferrer">
                          {l.label}
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </Block>
            ))}
            <Block>
              <h2>{LICENSING.contactLabel}</h2>
              <p>
                <a href={`mailto:${CONTACT.email}`}>{CONTACT.email}</a>
              </p>
            </Block>
          </List>
        </Narrow>
      </Wrap>
    </LandingShell>
  );
}
