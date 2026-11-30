import styled from 'styled-components';
import { CAPABILITIES } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Container, GUTTER, VisuallyHidden } from './landing.ui';

const Wrap = styled.section`
  padding: 0 ${GUTTER};
`;

const List = styled.ul`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
  margin: 0;
  padding: 0;
  list-style: none;
  border-top: 1px solid ${t.lineStrong};
  border-bottom: 1px solid ${t.line};
  background: ${t.glass};
  backdrop-filter: blur(8px);
`;

const Item = styled.li`
  padding: 22px 20px;
  border-left: 1px solid ${t.line};
  &:first-child {
    border-left: 0;
  }
  @media (max-width: 640px) {
    border-left: 0;
    border-top: 1px solid ${t.line};
    &:first-child {
      border-top: 0;
    }
  }
  h3 {
    display: flex;
    align-items: center;
    gap: 10px;
    margin: 0 0 8px;
    font: 700 13px ${t.fontMono};
    letter-spacing: 0.12em;
    text-transform: uppercase;
    &::before {
      content: '';
      width: 8px;
      height: 8px;
      background: ${t.accent};
    }
  }
  p {
    margin: 0;
    color: ${t.textSecondary};
    font-size: 14px;
    line-height: 1.55;
  }
`;

export function CapabilityStrip() {
  return (
    <Wrap aria-labelledby="capabilities-title">
      <Container>
        <VisuallyHidden as="h2" id="capabilities-title">
          {CAPABILITIES.label}
        </VisuallyHidden>
        <List>
          {CAPABILITIES.items.map((c) => (
            <Item key={c.title}>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </Item>
          ))}
        </List>
      </Container>
    </Wrap>
  );
}
