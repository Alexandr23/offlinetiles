import type { ComponentPropsWithoutRef } from 'react';
import type { PublicSample } from '@map-exporter/contracts';
import styled from 'styled-components';
import { track } from '@/shared/analytics/analytics';
import { api } from '@/shared/api/endpoints';
import { formatBytes, formatInt } from '@/shared/utils/format';
import { lonLatToNorm } from './geo';
import { SAMPLES } from './landing.content';
import { ATTRIBUTION } from './landing.content';
import { landingTokens as t } from './landing.tokens';
import { Container, Kicker, Lede, PrimaryAnchor, ROOMY, Section, SectionHead, SectionTitle, panel } from './landing.ui';

const Grid = styled.ul`
  display: grid;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
  @media (min-width: 760px) {
    grid-template-columns: repeat(auto-fit, minmax(min(340px, 100%), 1fr));
  }
  @media ${ROOMY} {
    gap: 12px;
  }
`;

const Card = styled.li`
  ${panel}
  display: grid;
  gap: 16px;
  padding: 24px;
  min-width: 0;
  height: 100%;
  @media ${ROOMY} {
    gap: 12px;
    padding: 16px 18px;
  }
  header {
    display: flex;
    align-items: flex-start;
    gap: 16px;
    justify-content: space-between;
  }
  h3 {
    margin: 0 0 6px;
    font: 800 20px ${t.fontDisplay};
    font-stretch: 125%;
    text-transform: uppercase;
  }
`;

const Tag = styled.span`
  display: inline-block;
  padding: 3px 8px;
  border: 1px solid ${t.accent};
  color: ${t.accent};
  font: 700 11px ${t.fontMono};
  letter-spacing: 0.14em;
  text-transform: uppercase;
`;

const Outline = styled.svg`
  flex: none;
  width: 72px;
  height: 72px;
  border: 1px solid ${t.line};
  background: ${t.bgElevated};
  @media ${ROOMY} {
    width: 56px;
    height: 56px;
  }
`;

const Facts = styled.dl`
  display: grid;
  grid-template-columns: auto 1fr;
  gap: 8px 20px;
  margin: 0;
  font-size: 14px;
  @media ${ROOMY} {
    gap: 4px 16px;
    font-size: 13px;
  }
  dt {
    color: ${t.textMuted};
  }
  dd {
    margin: 0;
    text-align: right;
    overflow-wrap: anywhere;
    font-variant-numeric: tabular-nums;
  }
`;

const Note = styled.p`
  margin: 0;
  color: ${t.textSecondary};
  font-size: 13px;
  line-height: 1.6;
`;

const DownloadButton = styled(PrimaryAnchor)`
  width: 100%;
  margin-top: auto;
  min-height: 48px;
  box-sizing: border-box;
  justify-content: center;
  text-align: center;
  white-space: nowrap;
`;

const Foot = styled.p`
  margin: 24px 0 0;
  color: ${t.textMuted};
  font-size: 13px;
  @media ${ROOMY} {
    margin-top: 12px;
  }
  a {
    color: ${t.textSecondary};
  }
`;

/** The sample's selection polygon, drawn from its real coordinates. */
function ShapeOutline({ sample }: { sample: PublicSample }) {
  const ring = sample.geometry.coordinates[0] ?? [];
  const pts = ring.map(([lon, lat]) => lonLatToNorm([lon!, lat!]));
  const xs = pts.map((p) => p[0]);
  const ys = pts.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const span = Math.max(x1 - x0, y1 - y0) || 1;
  const d = pts
    .map(([x, y], i) => `${i ? 'L' : 'M'}${(8 + ((x - x0) / span) * 84).toFixed(1)} ${(8 + ((y - y0) / span) * 84).toFixed(1)}`)
    .join('');
  return (
    <Outline viewBox="0 0 100 100" role="img" aria-label={`Outline of the ${sample.area} selection`}>
      <path d={`${d}Z`} fill={t.cut} fillOpacity={0.16} stroke={t.cut} strokeWidth={2.5} strokeLinejoin="round" />
    </Outline>
  );
}

function describe(sample: PublicSample): string {
  return sample.content === 'raster'
    ? `PNG, ${sample.tileSize} px, ${sample.styleName ?? 'styled'} style`
    : 'MVT (PBF), gzip, OpenMapTiles schema';
}

export function SampleDatasets({ samples, ...props }: { samples: readonly PublicSample[] } & ComponentPropsWithoutRef<'section'>) {
  if (samples.length === 0) return null;
  return (
    <Section id="samples" aria-labelledby="samples-title" {...props}>
      <Container>
        <SectionHead>
          <Kicker>{SAMPLES.kicker}</Kicker>
          <SectionTitle id="samples-title">
            {SAMPLES.headline} <em>{SAMPLES.headlineAccent}</em>
          </SectionTitle>
          <Lede>{SAMPLES.lede}</Lede>
        </SectionHead>
        <Grid>
          {samples.map((s) => (
            <Card key={s.id}>
              <header>
                <div>
                  <h3>{s.area}</h3>
                  <Tag>{s.content}</Tag>
                </div>
                <ShapeOutline sample={s} />
              </header>
              <Facts>
                <dt>Zoom</dt>
                <dd>
                  {s.minZoom} – {s.maxZoom}
                </dd>
                <dt>Tiles</dt>
                <dd>{formatInt(s.tileCount)}</dd>
                <dt>File size</dt>
                <dd>{formatBytes(s.bytes, 1)}</dd>
                <dt>Tile format</dt>
                <dd>{describe(s)}</dd>
                {s.vectorLayers && (
                  <>
                    <dt>Layers</dt>
                    <dd>{s.vectorLayers.length}</dd>
                  </>
                )}
              </Facts>
              {s.content === 'vector' && (
                <Note>Tiles only: no style, fonts or sprites are included. Use a style for the OpenMapTiles schema.</Note>
              )}
              <DownloadButton
                href={api.samples.downloadUrl(s.id)}
                download={s.filename}
                onClick={() =>
                  track(s.content === 'raster' ? 'sample_raster_download_started' : 'sample_vector_download_started', {
                    sample: s.id,
                    content: s.content,
                  })
                }
              >
                Download {s.content} sample · {formatBytes(s.bytes, 1)}
              </DownloadButton>
            </Card>
          ))}
        </Grid>
        <Foot>
          <a href={ATTRIBUTION.href} rel="noopener">
            {SAMPLES.attribution}
          </a>
        </Foot>
      </Container>
    </Section>
  );
}
