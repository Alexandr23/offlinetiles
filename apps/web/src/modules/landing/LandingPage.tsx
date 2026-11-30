import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { track } from '@/shared/analytics/analytics';
import { usePageMeta } from '@/shared/hooks/usePageMeta';
import { CapabilityStrip } from './CapabilityStrip';
import { Contact } from './Contact';
import { Faq } from './Faq';
import { FinalCta } from './FinalCta';
import { Hero } from './Hero';
import { SITE } from './landing.content';
import { scrollToId } from './landing.ui';
import { LandingShell } from './LandingShell';
import { OfflineUsage } from './OfflineUsage';
import { PolygonComparison } from './PolygonComparison';
import { SampleDatasets } from './SampleDatasets';
import { StyleShowcase } from './StyleShowcase';
import { TechSpecs } from './TechSpecs';
import { Integrations, UseCases } from './UseCases';
import { useSamples } from './useSamples';
import { Workflow } from './Workflow';
import { WorkflowComparison } from './WorkflowComparison';

/**
 * Landing page. Sections follow the visitor's questions in order: what is it, how does it work,
 * what does it look like, what is special, why not the usual way, how do I use the result, can I
 * try one, who is it for, what exactly do I get, what else should I know, go.
 */
export function LandingPage() {
  const { samples } = useSamples();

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

  const hasSamples = samples.length > 0;

  // Arriving from another page with #section in the URL: scroll once the page has been laid out.
  const { hash } = useLocation();
  useEffect(() => {
    if (!hash) return;
    const id = hash.slice(1);
    const timer = window.setTimeout(() => scrollToId(id, true), 50);
    return () => window.clearTimeout(timer);
  }, [hash]);

  return (
    <LandingShell hasSamples={hasSamples}>
      <Hero />
      <CapabilityStrip />
      <Workflow />
      <StyleShowcase />
      <PolygonComparison />
      <WorkflowComparison />
      <OfflineUsage />
      <SampleDatasets samples={samples} />
      <UseCases />
      <Integrations />
      <TechSpecs />
      <Faq />
      <FinalCta hasSamples={hasSamples} />
      <Contact />
    </LandingShell>
  );
}
