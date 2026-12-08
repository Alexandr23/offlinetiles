import { Link } from 'react-router-dom';
import styled from 'styled-components';
import { ATTRIBUTION, CONTACT, FOOTER, SITE } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Container, GUTTER, useAnchorNav } from './landing.ui';
import { Logo, LOGO_LABEL } from './Logo';

const Wrap = styled.footer`
  padding: clamp(40px, 6vw, 72px) ${GUTTER} 32px;
  border-top: 1px solid ${t.line};
  background: rgba(7, 11, 18, 0.9);
`;

const Top = styled.div`
  display: grid;
  gap: 32px;
  @media (min-width: 820px) {
    grid-template-columns: 1.4fr repeat(3, 1fr);
    gap: 48px;
  }
`;

const Brand = styled.div`
  p {
    max-width: 30ch;
    margin: 16px 0 0;
    color: ${t.textMuted};
    font-size: 14px;
    line-height: 1.6;
  }
`;

const Col = styled.nav`
  h2 {
    margin: 0 0 12px;
    color: ${t.accent};
    font: 500 11px ${t.fontMono};
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  ul {
    display: grid;
    gap: 2px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  a {
    display: inline-flex;
    align-items: center;
    min-height: 36px;
    color: ${t.textSecondary};
    font-size: 14px;
    text-decoration: none;
    &:hover {
      color: ${t.text};
    }
  }
`;

const Bottom = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 8px 32px;
  margin-top: 40px;
  padding-top: 20px;
  border-top: 1px solid ${t.line};
  color: ${t.textMuted};
  font-size: 13px;
  a {
    color: ${t.textSecondary};
  }
`;

export function Footer({ hasSamples }: { hasSamples: boolean }) {
  const onAnchor = useAnchorNav();
  return (
    <Wrap>
      <Container>
        <Top>
          <Brand>
            <Link to="/" aria-label={LOGO_LABEL}>
              <Logo size={22} />
            </Link>
            <p>{FOOTER.tagline}</p>
          </Brand>
          {FOOTER.columns.map((col) => (
            <Col key={col.title} aria-label={col.title}>
              <h2>{col.title}</h2>
              <ul>
                {col.links
                  .filter((l) => hasSamples || l.href !== '#samples')
                  .map((l) => (
                    <li key={l.href}>
                      {l.href.startsWith('#') ? (
                        <a href={l.href} onClick={onAnchor(l.href)}>
                          {l.label}
                        </a>
                      ) : (
                        <Link to={l.href}>{l.label}</Link>
                      )}
                    </li>
                  ))}
                {col.title === 'Resources' && (
                  <li>
                    <a href={`mailto:${CONTACT.email}`}>Contact</a>
                  </li>
                )}
              </ul>
            </Col>
          ))}
        </Top>
        <Bottom>
          <span>
            © {new Date().getFullYear()} {SITE.name}
          </span>
          <a href={ATTRIBUTION.href} rel="noopener">
            {ATTRIBUTION.text}
          </a>
        </Bottom>
      </Container>
    </Wrap>
  );
}
