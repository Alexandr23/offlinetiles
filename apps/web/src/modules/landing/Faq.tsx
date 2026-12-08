import { useId, useState, type ComponentPropsWithoutRef } from 'react';
import styled from 'styled-components';
import { track } from '@/shared/analytics/analytics';
import { FAQ } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Container, Kicker, Section, SectionHead, SectionTitle } from './landing.ui';

const List = styled.div`
  max-width: 860px;
  border-top: 1px solid ${t.lineStrong};
`;

const Item = styled.div`
  border-bottom: 1px solid ${t.line};
`;

const Question = styled.h3`
  margin: 0;
  font: inherit;
`;

const Trigger = styled.button`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  width: 100%;
  min-height: 64px;
  padding: 16px 0;
  border: 0;
  background: transparent;
  color: ${t.text};
  font: 600 clamp(15px, 3.8vw, 17px) ${t.fontDisplay};
  line-height: 1.35;
  text-align: left;
  cursor: pointer;
  transition: color 140ms ease;
  &:hover {
    color: ${t.accent};
  }
  &:focus-visible {
    outline: 2px solid ${t.accent};
    outline-offset: 2px;
  }
  &::after {
    content: '';
    flex: none;
    width: 12px;
    height: 12px;
    border-right: 2px solid ${t.accent};
    border-bottom: 2px solid ${t.accent};
    transform: rotate(45deg);
    transition: transform 200ms ease;
  }
  &[aria-expanded='true']::after {
    transform: rotate(-135deg);
  }
  @media (prefers-reduced-motion: reduce) {
    &::after {
      transition: none;
    }
  }
`;

const Answer = styled.div`
  padding: 0 40px 24px 0;
  color: ${t.textSecondary};
  font-size: 16px;
  line-height: 1.7;
  p {
    margin: 0;
    max-width: 68ch;
  }
`;

export function Faq(props: ComponentPropsWithoutRef<'section'>) {
  const uid = useId();
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());

  const toggle = (i: number) => {
    const isOpen = open.has(i);
    setOpen((prev) => {
      const next = new Set(prev);
      if (isOpen) next.delete(i);
      else next.add(i);
      return next;
    });
    if (!isOpen) track('faq_expanded', { question: FAQ.items[i]!.q });
  };

  return (
    <Section id="faq" aria-labelledby="faq-title" {...props}>
      <Container>
        <SectionHead>
          <Kicker>{FAQ.kicker}</Kicker>
          <SectionTitle id="faq-title">
            {FAQ.headline} <em>{FAQ.headlineAccent}</em>
          </SectionTitle>
        </SectionHead>
        <List>
          {FAQ.items.map((item, i) => {
            const isOpen = open.has(i);
            const panelId = `${uid}-panel-${i}`;
            return (
              <Item key={item.q}>
                <Question>
                  <Trigger type="button" aria-expanded={isOpen} aria-controls={panelId} id={`${uid}-q-${i}`} onClick={() => toggle(i)}>
                    {item.q}
                  </Trigger>
                </Question>
                <Answer id={panelId} role="region" aria-labelledby={`${uid}-q-${i}`} hidden={!isOpen}>
                  <p>{item.a}</p>
                </Answer>
              </Item>
            );
          })}
        </List>
      </Container>
    </Section>
  );
}
