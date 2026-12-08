import { useEffect, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import styled from 'styled-components';
import { track } from '@/shared/analytics/analytics';
import { usePageMeta } from '@/shared/hooks/usePageMeta';
import { Contact } from './Contact';
import { Faq } from './Faq';
import { FinalCta } from './FinalCta';
import { Footer } from './Footer';
import { Hero } from './Hero';
import {
  COMPARISON,
  HERO,
  INTEGRATIONS,
  PRECISION,
  SAMPLES,
  SITE,
  STEPS,
  STYLES,
  USE_CASES,
} from './landing.content';
import { ROOMY, scrollToId, slideProps } from './landing.ui';
import { LandingShell } from './LandingShell';
import { PolygonComparison } from './PolygonComparison';
import { SampleDatasets } from './SampleDatasets';
import { StyleShowcase } from './StyleShowcase';
import { Integrations, UseCases } from './UseCases';
import { useSamples } from './useSamples';
import { AFTER_DECK_ATTR, useSlides } from './useSlides';
import { Workflow } from './Workflow';
import { WorkflowComparison } from './WorkflowComparison';

/**
 * FAQ + contact + footer after the slide deck. On roomy desktops this is one more snap
 * frame with its own scrollbar. Wheel-up at its top is handled by useSlides so the visitor
 * can return to the last product slide.
 */
const AfterDeck = styled.div`
  @media ${ROOMY} {
    scroll-snap-align: start;
    scroll-snap-stop: always;
    height: 100svh;
    max-height: 100svh;
    overflow-x: hidden;
    overflow-y: auto;
  }
`;

const afterDeckProps = { [AFTER_DECK_ATTR]: '' } as const;

/**
 * Landing page. On roomy desktops the product deck is a contiguous snap slide show (no orphan
 * blocks between snaps). FAQ and contact follow as free-scroll. Mobile scrolls normally.
 */
export function LandingPage() {
  const { samples } = useSamples();
  const page = useRef<HTMLDivElement>(null);

  const hasSamples = samples.length > 0;

  const slides = useMemo(() => {
    const items = [
      { id: 'top', label: HERO.kicker },
      { id: 'how-it-works', label: STEPS.kicker },
      { id: 'polygon-cutting', label: PRECISION.kicker },
      { id: 'map-styles', label: STYLES.kicker },
      { id: 'why', label: COMPARISON.kicker },
      ...(hasSamples ? [{ id: 'samples', label: SAMPLES.kicker }] : []),
      { id: 'use-cases', label: USE_CASES.kicker },
      { id: 'integrations', label: INTEGRATIONS.kicker },
      { id: 'final-cta', label: 'Get started' },
    ];
    return items;
  }, [hasSamples]);

  // Rebind wheel/key paging when the sample slide mounts after the API responds.
  const { active } = useSlides(page, slides.length);

  usePageMeta({
    title: SITE.title,
    description: SITE.description,
    canonical: `${SITE.url}/`,
    robots: 'index, follow',
  });

  useEffect(() => {
    document.body.dataset.scroll = 'auto';
    track('landing_view');
    return () => {
      delete document.body.dataset.scroll;
    };
  }, []);

  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const timer = window.setTimeout(() => scrollToId(id, true), 50);
    return () => window.clearTimeout(timer);
  }, [hash]);

  return (
    <LandingShell
      hasSamples={hasSamples}
      showFooter={false}
      slides={{ items: slides, active, pageRef: page }}
    >
      <Hero {...slideProps} />
      <Workflow {...slideProps} />
      <PolygonComparison {...slideProps} />
      <StyleShowcase {...slideProps} />
      <WorkflowComparison {...slideProps} />
      <SampleDatasets samples={samples} {...slideProps} />
      <UseCases {...slideProps} />
      <Integrations {...slideProps} />
      <FinalCta hasSamples={hasSamples} {...slideProps} />
      <AfterDeck {...afterDeckProps}>
        <Faq />
        <Contact />
        <Footer hasSamples={hasSamples} />
      </AfterDeck>
    </LandingShell>
  );
}
