import styled, { css } from 'styled-components';
import { CAPABILITIES } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Container, GUTTER, ROOMY, VisuallyHidden } from './landing.ui';

const Wrap = styled.div<{ $embedded?: boolean }>`
  ${({ $embedded }) =>
    $embedded
      ? css`
          width: 100%;
          margin-top: clamp(20px, 3vw, 32px);
          @media ${ROOMY} {
            margin-top: 18px;
            flex: none;
          }
        `
      : css`
          padding: 0 ${GUTTER};
        `}
`;

/** Quiet mono titles — no card grid. Bodies stay in static SEO / JSON-LD. */
const List = styled.ul`
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 10px 0;
  margin: 0;
  padding: 0;
  list-style: none;
  color: ${t.textMuted};
  font: 500 11px ${t.fontMono};
  letter-spacing: 0.14em;
  text-transform: uppercase;
`;

const Item = styled.li`
  display: inline-flex;
  align-items: baseline;
  &:not(:last-child)::after {
    content: '·';
    margin: 0 14px;
    color: ${t.lineStrong};
    font-weight: 400;
  }
`;

/** Capability strip. Pass `embedded` when it lives inside the hero slide (no orphan snap gap). */
export function CapabilityStrip({ embedded = false }: { embedded?: boolean }) {
  return (
    <Wrap $embedded={embedded} aria-labelledby="capabilities-title">
      <Container>
        <VisuallyHidden as="h2" id="capabilities-title">
          {CAPABILITIES.label}
        </VisuallyHidden>
        <List>
          {CAPABILITIES.items.map((c) => (
            <Item key={c.title}>
              <span title={c.body}>{c.title}</span>
            </Item>
          ))}
        </List>
      </Container>
    </Wrap>
  );
}
