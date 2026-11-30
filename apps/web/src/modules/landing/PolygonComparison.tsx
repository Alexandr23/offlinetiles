import { useId, useRef, useState } from 'react';
import styled from 'styled-components';
import { track } from '@/shared/analytics/analytics';
import { formatBytes } from '@/shared/utils/format';
import { BBOX_TILES, GRID_RECT, POLYGON_PATH, POLYGON_TILES, TILE_PX, isBoxTile } from './area-scene';
import { PRECISION } from './landing.content';
import { AREA_IMAGES, AREA_VIEW } from './landing-maps.data';
import { landingTokens as t } from './landing.tokens';
import { EXPORT_TOTALS, GRID_ZOOM, PRECISION_ZOOMS, TILES_PER_ZOOM } from './precision.data';
import { Container, Kicker, Lede, Section, SectionHead, SectionTitle, display, panel, VisuallyHidden } from './landing.ui';

type Shape = 'bbox' | 'polygon';
type Kind = 'raster' | 'vector';

const PAD = 28;
const VIEW = { x: GRID_RECT.x - PAD, y: GRID_RECT.y - PAD, size: GRID_RECT.width + PAD * 2 };

const Layout = styled.div`
  display: grid;
  gap: 24px;
  @media (min-width: 960px) {
    grid-template-columns: minmax(0, 1.1fr) minmax(0, 0.9fr);
    gap: 40px;
    align-items: start;
  }
`;

const Figure = styled.figure`
  margin: 0;
  border: 1px solid ${t.lineStrong};
  background: ${t.bgElevated};
  svg {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 1;
  }
  .tile {
    transition: opacity 280ms ease;
  }
  @media (prefers-reduced-motion: reduce) {
    .tile {
      transition: none;
    }
  }
`;

const Legend = styled.ul`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 20px;
  margin: 0;
  padding: 12px 16px;
  border-top: 1px solid ${t.line};
  list-style: none;
  color: ${t.textSecondary};
  font: 500 11px ${t.fontMono};
  letter-spacing: 0.08em;
  text-transform: uppercase;
  li {
    display: inline-flex;
    align-items: center;
    gap: 8px;
  }
  i {
    width: 12px;
    height: 12px;
    border: 2px solid ${t.accent};
    background: rgba(79, 209, 255, 0.16);
  }
  i.poly {
    border-color: ${t.cut};
    background: transparent;
  }
  i.out {
    border: 1px dashed ${t.textMuted};
    background: transparent;
  }
`;

const Side = styled.div`
  display: grid;
  gap: 16px;
  min-width: 0;
`;

const Controls = styled.div`
  display: grid;
  gap: 12px;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
`;

const SegGroup = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  border: 1px solid ${t.lineStrong};
  background: ${t.glass};
`;

const SegLabel = styled.p`
  margin: 0 0 6px;
  color: ${t.textMuted};
  font: 500 11px ${t.fontMono};
  letter-spacing: 0.14em;
  text-transform: uppercase;
`;

const Seg = styled.button<{ $on: boolean }>`
  min-height: 44px;
  padding: 0 12px;
  border: 0;
  background: ${({ $on }) => ($on ? t.accent : 'transparent')};
  color: ${({ $on }) => ($on ? t.onAccent : t.text)};
  font: 700 12px ${t.fontMono};
  letter-spacing: 0.1em;
  text-transform: uppercase;
  cursor: pointer;
  transition: background 140ms ease;
  &:hover {
    background: ${({ $on }) => ($on ? t.accentHover : t.accentMuted)};
  }
`;

const Table = styled.table`
  ${panel}
  width: 100%;
  border-collapse: collapse;
  font-size: 14px;
  caption {
    padding: 12px 16px;
    color: ${t.textMuted};
    font: 500 11px ${t.fontMono};
    letter-spacing: 0.14em;
    text-align: left;
    text-transform: uppercase;
  }
  th,
  td {
    padding: 12px 16px;
    border-top: 1px solid ${t.line};
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  th:first-child,
  td:first-child {
    text-align: left;
    color: ${t.textSecondary};
    font-weight: 400;
  }
  thead th {
    font: 700 12px ${t.fontMono};
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${t.textSecondary};
  }
  [data-active='true'] {
    color: ${t.text};
    background: ${t.accentMuted};
    font-weight: 700;
  }
`;

const Note = styled.p`
  margin: 0;
  color: ${t.textSecondary};
  font-size: 14px;
  line-height: 1.65;
`;

const Saving = styled.p`
  margin: 0;
  padding: 14px 16px;
  border-left: 3px solid ${t.cut};
  background: ${t.glass};
  font-size: 15px;
  line-height: 1.5;
  strong {
    color: ${t.cut};
  }
`;

const Measured = styled.p`
  margin: 0;
  color: ${t.textMuted};
  font-size: 12px;
  line-height: 1.6;
`;

const Joke = styled.div`
  margin-top: clamp(40px, 6vw, 72px);
  padding-top: 32px;
  border-top: 1px solid ${t.line};
  h3 {
    ${display}
    margin: 0;
    font-size: clamp(24px, 3.4vw, 40px);
    em {
      font-style: normal;
      color: ${t.cut};
    }
  }
  p {
    max-width: 60ch;
    margin: 14px 0 0;
    color: ${t.textSecondary};
    line-height: 1.65;
  }
`;

const pct = (from: number, to: number) => Math.round((1 - to / from) * 100);

export function PolygonComparison() {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const [shape, setShape] = useState<Shape>('polygon');
  const [kind, setKind] = useState<Kind>('raster');
  const interacted = useRef(false);

  const note = (next: string) => {
    if (interacted.current) return;
    interacted.current = true;
    track('polygon_comparison_interacted', { mode: next });
  };

  const kept = shape === 'polygon' ? POLYGON_TILES : BBOX_TILES;
  const cutToShape = shape === 'polygon' && kind === 'raster';
  const totals = EXPORT_TOTALS[kind];
  const z12 = TILES_PER_ZOOM.find((r) => r.z === GRID_ZOOM)!;
  const tileSaving = pct(totals.bboxTiles, totals.polygonTiles);
  const sizeSaving = pct(totals.bboxBytes, totals.polygonBytes);
  const keptId = `${uid}-kept`;
  const polyId = `${uid}-poly`;

  return (
    <Section id="polygon-cutting" aria-labelledby="precision-title">
      <Container>
        <SectionHead>
          <Kicker>{PRECISION.kicker}</Kicker>
          <SectionTitle id="precision-title">
            {PRECISION.headline} <em>{PRECISION.headlineAccent}</em>
          </SectionTitle>
          <Lede>{PRECISION.lede}</Lede>
        </SectionHead>
        <Layout>
          <Figure>
            <svg
              viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.size} ${VIEW.size}`}
              role="img"
              aria-label={PRECISION.diagramAlt}
              focusable="false"
            >
              <defs>
                <clipPath id={keptId}>
                  {kept.map((tile) => (
                    <rect key={`${tile.x}-${tile.y}`} x={tile.px} y={tile.py} width={TILE_PX} height={TILE_PX} />
                  ))}
                </clipPath>
                <clipPath id={polyId}>
                  <path d={POLYGON_PATH} />
                </clipPath>
              </defs>
              <image href={AREA_IMAGES.streets} width={AREA_VIEW.width} height={AREA_VIEW.height} />
              <rect x={VIEW.x} y={VIEW.y} width={VIEW.size} height={VIEW.size} fill="#070b12" fillOpacity={0.68} />
              <g clipPath={`url(#${keptId})`}>
                <g clipPath={cutToShape ? `url(#${polyId})` : undefined}>
                  <image href={AREA_IMAGES.streets} width={AREA_VIEW.width} height={AREA_VIEW.height} />
                </g>
              </g>
              {BBOX_TILES.map((tile) => {
                const on = isBoxTile(tile, kept);
                return (
                  <rect
                    key={`${tile.x}-${tile.y}`}
                    className="tile"
                    x={tile.px}
                    y={tile.py}
                    width={TILE_PX}
                    height={TILE_PX}
                    fill="none"
                    stroke={on ? t.accent : t.textMuted}
                    strokeWidth={on ? 2.5 : 1.2}
                    strokeDasharray={on ? undefined : '6 6'}
                    strokeOpacity={on ? 0.95 : 0.55}
                  />
                );
              })}
              <rect
                x={GRID_RECT.x}
                y={GRID_RECT.y}
                width={GRID_RECT.width}
                height={GRID_RECT.height}
                fill="none"
                stroke={t.text}
                strokeWidth={3}
                strokeOpacity={shape === 'bbox' ? 0.9 : 0}
                className="tile"
              />
              <path
                d={POLYGON_PATH}
                fill="none"
                stroke={t.cut}
                strokeWidth={5}
                strokeLinejoin="round"
                strokeOpacity={shape === 'polygon' ? 1 : 0.55}
                strokeDasharray={shape === 'polygon' ? undefined : '14 10'}
              />
            </svg>
            <Legend aria-hidden>
              <li>
                <i /> Tile in the file (zoom {GRID_ZOOM})
              </li>
              <li>
                <i className="out" /> Tile left out
              </li>
              <li>
                <i className="poly" /> Your polygon
              </li>
            </Legend>
          </Figure>
          <Side>
            <Controls>
              <div>
                <SegLabel id={`${uid}-shape`}>Selection</SegLabel>
                <SegGroup role="group" aria-labelledby={`${uid}-shape`}>
                  <Seg
                    type="button"
                    $on={shape === 'bbox'}
                    aria-pressed={shape === 'bbox'}
                    onClick={() => {
                      setShape('bbox');
                      note('bbox');
                    }}
                  >
                    {PRECISION.toggles.bbox}
                  </Seg>
                  <Seg
                    type="button"
                    $on={shape === 'polygon'}
                    aria-pressed={shape === 'polygon'}
                    onClick={() => {
                      setShape('polygon');
                      note('polygon');
                    }}
                  >
                    {PRECISION.toggles.polygon}
                  </Seg>
                </SegGroup>
              </div>
              <div>
                <SegLabel id={`${uid}-kind`}>Tile type</SegLabel>
                <SegGroup role="group" aria-labelledby={`${uid}-kind`}>
                  <Seg
                    type="button"
                    $on={kind === 'raster'}
                    aria-pressed={kind === 'raster'}
                    onClick={() => {
                      setKind('raster');
                      note('raster');
                    }}
                  >
                    {PRECISION.toggles.raster}
                  </Seg>
                  <Seg
                    type="button"
                    $on={kind === 'vector'}
                    aria-pressed={kind === 'vector'}
                    onClick={() => {
                      setKind('vector');
                      note('vector');
                    }}
                  >
                    {PRECISION.toggles.vector}
                  </Seg>
                </SegGroup>
              </div>
            </Controls>
            <Note aria-live="polite">{kind === 'raster' ? PRECISION.rasterNote : PRECISION.vectorNote}</Note>
            <Table>
              <caption>
                {kind} export, zoom {PRECISION_ZOOMS.min}–{PRECISION_ZOOMS.max}
              </caption>
              <thead>
                <tr>
                  <th scope="col">
                    <VisuallyHidden>Measure</VisuallyHidden>
                  </th>
                  <th scope="col" data-active={shape === 'bbox'}>
                    {PRECISION.toggles.bbox}
                  </th>
                  <th scope="col" data-active={shape === 'polygon'}>
                    {PRECISION.toggles.polygon}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">Tiles at zoom {GRID_ZOOM}</th>
                  <td data-active={shape === 'bbox'}>{z12.bbox}</td>
                  <td data-active={shape === 'polygon'}>{z12.polygon}</td>
                </tr>
                <tr>
                  <th scope="row">
                    Tiles, zoom {PRECISION_ZOOMS.min}–{PRECISION_ZOOMS.max}
                  </th>
                  <td data-active={shape === 'bbox'}>{totals.bboxTiles}</td>
                  <td data-active={shape === 'polygon'}>{totals.polygonTiles}</td>
                </tr>
                <tr>
                  <th scope="row">File size</th>
                  <td data-active={shape === 'bbox'}>{formatBytes(totals.bboxBytes, 1)}</td>
                  <td data-active={shape === 'polygon'}>{formatBytes(totals.polygonBytes, 1)}</td>
                </tr>
              </tbody>
            </Table>
            <Saving>
              The polygon keeps <strong>{tileSaving}% fewer tiles</strong> and makes a{' '}
              <strong>{sizeSaving}% smaller</strong> {kind} file than the bounding box.
            </Saving>
            <Measured>{PRECISION.measured}</Measured>
          </Side>
        </Layout>
        <Joke>
          <h3>
            {PRECISION.joke.title} <em>{PRECISION.joke.accent}</em>
          </h3>
          <p>{PRECISION.joke.body}</p>
        </Joke>
      </Container>
    </Section>
  );
}
