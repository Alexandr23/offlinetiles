import { useRef, type ComponentPropsWithoutRef } from 'react';
import styled from 'styled-components';
import { formatBytes } from '@/shared/utils/format';
import { GRID_RECT, POLYGON_PATH, POLYGON_TILES, TILE_PX } from './area-scene';
import { FACTS, STEPS } from './landing.content';
import { AREA_IMAGES, AREA_VIEW, SHOWCASE_IMAGES, SHOWCASE_PRESETS } from './landing-maps.data';
import { landingTokens as t } from './landing.tokens';
import { EXPORT_TOTALS, PRECISION_ZOOMS } from './precision.data';
import { Container, Kicker, ROOMY, Section, SectionHead, SectionTitle, panel, useTrackView } from './landing.ui';

const Grid = styled.ol`
  display: grid;
  gap: 16px;
  margin: 0;
  padding: 0;
  list-style: none;
  @media (min-width: 640px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  @media (min-width: 1100px) {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  @media ${ROOMY} {
    gap: 12px;
  }
`;

const Card = styled.li`
  ${panel}
  display: flex;
  flex-direction: column;
  min-width: 0;
`;

const Art = styled.div`
  position: relative;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-bottom: 1px solid ${t.line};
  background: ${t.bgElevated};
  @media ${ROOMY} {
    aspect-ratio: 16 / 10;
  }
  > img,
  > svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
`;

const Text = styled.div`
  padding: 20px;
  @media ${ROOMY} {
    padding: 14px 16px;
  }
  > span {
    color: ${t.accent};
    font: 500 12px ${t.fontMono};
    letter-spacing: 0.14em;
  }
  h3 {
    margin: 6px 0 8px;
    font: 800 20px ${t.fontDisplay};
    font-stretch: 125%;
    text-transform: uppercase;
  }
  p {
    margin: 0;
    color: ${t.textSecondary};
    font-size: 14px;
    line-height: 1.6;
  }
`;

/** Mini product UI used by the "Generate" and "Use offline" steps. */
const Mini = styled.div`
  position: absolute;
  inset: 0;
  display: grid;
  align-content: center;
  gap: 10px;
  padding: 16px;
  font: 500 11px ${t.fontMono};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: ${t.textSecondary};
`;

const Seg = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  border: 1px solid ${t.lineStrong};
  span {
    padding: 8px 0;
    text-align: center;
  }
  span:first-child {
    background: ${t.accent};
    color: ${t.onAccent};
    font-weight: 700;
  }
`;

const Row = styled.div`
  display: flex;
  justify-content: space-between;
  gap: 8px;
  strong {
    color: ${t.text};
    font-weight: 700;
  }
`;

const Bar = styled.div`
  height: 4px;
  background: ${t.line};
  &::after {
    content: '';
    display: block;
    height: 100%;
    width: 100%;
    background: ${t.cut};
  }
`;

const Swatches = styled.div`
  position: absolute;
  inset: 0;
  display: grid;
  grid-template-columns: repeat(6, 1fr);
  grid-template-rows: repeat(2, 1fr);
  gap: 2px;
  figure {
    grid-column: span 2;
    position: relative;
    margin: 0;
    overflow: hidden;
  }
  figure:nth-child(n + 4) {
    grid-column: span 3;
  }
  img {
    object-fit: cover;
  }
  figcaption {
    position: absolute;
    left: 0;
    bottom: 0;
    padding: 3px 7px;
    background: rgba(7, 11, 18, 0.82);
    color: ${t.text};
    font: 500 10px ${t.fontMono};
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }
`;

const FileGlyph = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px;
  border: 1px solid ${t.lineStrong};
  background: rgba(7, 11, 18, 0.7);
  svg {
    flex: none;
  }
  strong {
    display: block;
    color: ${t.text};
    font-size: 13px;
    letter-spacing: 0.04em;
    text-transform: none;
  }
`;

function SelectArt() {
  return (
    <Art>
      <svg
        viewBox={`${GRID_RECT.x - 40} ${GRID_RECT.y - 10} ${GRID_RECT.width + 80} ${(GRID_RECT.width + 80) * 0.75}`}
        preserveAspectRatio="xMidYMid slice"
        aria-hidden
        focusable="false"
      >
        <image href={AREA_IMAGES.dark} x={0} y={0} width={AREA_VIEW.width} height={AREA_VIEW.height} />
        <path d={POLYGON_PATH} fill={t.cut} fillOpacity={0.14} stroke={t.cut} strokeWidth={4} strokeLinejoin="round" />
        {POLYGON_TILES.map((tile) => (
          <rect
            key={`${tile.x}-${tile.y}`}
            x={tile.px}
            y={tile.py}
            width={TILE_PX}
            height={TILE_PX}
            fill={t.accent}
            fillOpacity={0.12}
            stroke={t.accent}
            strokeOpacity={0.6}
            strokeWidth={1.5}
          />
        ))}
      </svg>
    </Art>
  );
}

function StyleArt() {
  return (
    <Art>
      <Swatches>
        {SHOWCASE_PRESETS.map((p) => (
          <figure key={p.id}>
            <img src={SHOWCASE_IMAGES[p.id].thumb} alt="" width={320} height={180} loading="lazy" decoding="async" />
            <figcaption>{p.name}</figcaption>
          </figure>
        ))}
      </Swatches>
    </Art>
  );
}

function GenerateArt() {
  const r = EXPORT_TOTALS.raster;
  return (
    <Art>
      <Mini>
        <Seg aria-hidden>
          <span>Raster</span>
          <span>Vector</span>
        </Seg>
        <Row>
          <span>Zoom</span>
          <strong>
            {PRECISION_ZOOMS.min} – {PRECISION_ZOOMS.max}
          </strong>
        </Row>
        <Row>
          <span>Tile size</span>
          <strong>{FACTS.defaultRasterTileSize} px</strong>
        </Row>
        <Row>
          <span>Tiles</span>
          <strong>{r.polygonTiles}</strong>
        </Row>
        <Bar />
      </Mini>
    </Art>
  );
}

function OfflineArt() {
  const r = EXPORT_TOTALS.raster;
  return (
    <Art>
      <Mini>
        <FileGlyph>
          <svg width="28" height="34" viewBox="0 0 28 34" fill="none" aria-hidden focusable="false">
            <path d="M1 1h18l8 8v24H1z" stroke={t.accent} strokeWidth="2" />
            <path d="M19 1v8h8" stroke={t.accent} strokeWidth="2" />
            <path d="M6 20h16M6 25h10" stroke={t.cut} strokeWidth="2" />
          </svg>
          <div>
            <strong>map.mbtiles</strong>
            {formatBytes(r.polygonBytes, 1)} · {r.polygonTiles} tiles
          </div>
        </FileGlyph>
        <Row>
          <span>Connection</span>
          <strong>Not needed</strong>
        </Row>
      </Mini>
    </Art>
  );
}

const ARTS = [SelectArt, StyleArt, GenerateArt, OfflineArt] as const;

export function Workflow(props: ComponentPropsWithoutRef<'section'>) {
  const ref = useRef<HTMLElement>(null);
  useTrackView(ref, 'workflow_section_viewed');
  return (
    <Section id="how-it-works" ref={ref} aria-labelledby="steps-title" {...props}>
      <Container>
        <SectionHead>
          <Kicker>{STEPS.kicker}</Kicker>
          <SectionTitle id="steps-title">
            {STEPS.headline} <em>{STEPS.headlineAccent}</em>
          </SectionTitle>
        </SectionHead>
        <Grid>
          {STEPS.items.map((step, i) => {
            const Visual = ARTS[i]!;
            return (
              <Card key={step.title}>
                <Visual />
                <Text>
                  <span aria-hidden>{String(i + 1).padStart(2, '0')}</span>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </Text>
              </Card>
            );
          })}
        </Grid>
      </Container>
    </Section>
  );
}
