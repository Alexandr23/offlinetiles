import { useEffect, useState } from 'react';
import styled from 'styled-components';
import { api } from '@/shared/api/endpoints';
import { FACTS, SPEC_GROUPS, SPECS_SECTION } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Container, Kicker, Lede, Section, SectionHead, SectionTitle, panel } from './landing.ui';

const Grid = styled.div`
  display: grid;
  gap: 16px;
  @media (min-width: 820px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
`;

const Group = styled.section`
  ${panel}
  padding: 24px 24px 12px;
  h3 {
    margin: 0 0 12px;
    color: ${t.accent};
    font: 700 12px ${t.fontMono};
    letter-spacing: 0.16em;
    text-transform: uppercase;
  }
  dl {
    margin: 0;
  }
  dl > div {
    display: grid;
    grid-template-columns: minmax(110px, 0.4fr) 1fr;
    gap: 16px;
    padding: 12px 0;
    border-top: 1px solid ${t.line};
  }
  dt {
    color: ${t.textMuted};
    font-size: 14px;
  }
  dd {
    margin: 0;
    font-size: 14px;
    line-height: 1.5;
    overflow-wrap: anywhere;
  }
  @media (max-width: 480px) {
    dl > div {
      grid-template-columns: 1fr;
      gap: 4px;
    }
  }
`;

const Badge = styled.span`
  margin-left: 8px;
  padding: 1px 6px;
  border: 1px solid ${t.line};
  color: ${t.textMuted};
  font: 500 10px ${t.fontMono};
  letter-spacing: 0.1em;
  text-transform: uppercase;
`;

type Live = { maxZoom: number; version: string; layers: number } | null;

/** Reads what the running service reports. If it cannot be reached the static value is shown, unlabelled. */
function useLiveDataset(): Live {
  const [live, setLive] = useState<Live>(null);
  useEffect(() => {
    const controller = new AbortController();
    api.dataset
      .get(controller.signal)
      .then((info) => {
        if (info.ready) setLive({ maxZoom: info.maxZoom, version: info.version, layers: info.vectorLayers.length });
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, []);
  return live;
}

export function TechSpecs() {
  const live = useLiveDataset();
  return (
    <Section id="specs" aria-labelledby="specs-title">
      <Container>
        <SectionHead>
          <Kicker>{SPECS_SECTION.kicker}</Kicker>
          <SectionTitle id="specs-title">
            {SPECS_SECTION.headline} <em>{SPECS_SECTION.headlineAccent}</em>
          </SectionTitle>
          <Lede>{SPECS_SECTION.lede}</Lede>
        </SectionHead>
        <Grid>
          <Group aria-labelledby="spec-zoom">
            <h3 id="spec-zoom">Zoom and data</h3>
            <dl>
              <div>
                <dt>{SPECS_SECTION.liveMaxZoomLabel}</dt>
                <dd>
                  {live?.maxZoom ?? FACTS.datasetMaxZoom}
                  {live && <Badge>Live</Badge>}
                </dd>
              </div>
              <div>
                <dt>Minimum zoom</dt>
                <dd>0</dd>
              </div>
              {live && (
                <>
                  <div>
                    <dt>Map data version</dt>
                    <dd>
                      {live.version}
                      <Badge>Live</Badge>
                    </dd>
                  </div>
                  <div>
                    <dt>Vector layers</dt>
                    <dd>
                      {live.layers}
                      <Badge>Live</Badge>
                    </dd>
                  </div>
                </>
              )}
            </dl>
          </Group>
          {SPEC_GROUPS.map((g) => (
            <Group key={g.title} aria-label={g.title}>
              <h3>{g.title}</h3>
              <dl>
                {g.rows.map((r) => (
                  <div key={r.label}>
                    <dt>{r.label}</dt>
                    <dd>{r.value}</dd>
                  </div>
                ))}
              </dl>
            </Group>
          ))}
        </Grid>
      </Container>
    </Section>
  );
}
