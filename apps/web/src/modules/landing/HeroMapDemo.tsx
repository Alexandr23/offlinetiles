import { useEffect, useRef, useState } from 'react';
import styled, { css } from 'styled-components';
import { formatBytes } from '@/shared/utils/format';
import { BBOX_TILES, GRID_RECT, POLYGON_PATH, POLYGON_TILES, TILE_PX } from './area-scene';
import { HERO } from './landing.content';
import { AREA_IMAGES, AREA_VIEW } from './landing-maps.data';
import { landingTokens as t } from './landing.tokens';
import { EXPORT_TOTALS, GRID_ZOOM, PRECISION_ZOOMS } from './precision.data';
import { useInView, useReducedMotion } from './landing.ui';

/**
 * Looping product demo for the hero: a polygon is drawn over a real render of the Dubai coast, the
 * z12 tiles it touches light up, the style switches from Dark to Streets, a generation runs and a
 * finished file appears. The tiles, polygon, counts and file size are the real sample export's
 * (precision.data.ts); the pictures are real renders of the presets.
 *
 * It is plain HTML/SVG/CSS (no WebGL, no canvas, no video). It only runs while visible and while the
 * visitor has not paused it, and with reduced motion it shows the finished state and never moves.
 */

/** How long each stage lasts, ms. Stage 6 fades everything back before the loop restarts. */
const STAGE_MS = [1200, 2400, 2300, 2200, 2800, 3200, 600] as const;
const FINAL_STAGE = 5;
const STEP_LABELS = ['Select area', 'Style', 'Generate'] as const;

const raster = EXPORT_TOTALS.raster;
const tileCount = raster.polygonTiles;
const fileSize = formatBytes(raster.polygonBytes, 1);

function useStage(running: boolean, reduced: boolean): number {
  const [stage, setStage] = useState(reduced ? FINAL_STAGE : 0);
  const stageRef = useRef(stage);
  stageRef.current = stage;

  useEffect(() => {
    if (reduced) {
      setStage(FINAL_STAGE);
      return;
    }
    if (!running) return;
    let timer: number;
    const advance = () => {
      const next = (stageRef.current + 1) % STAGE_MS.length;
      setStage(next);
      timer = window.setTimeout(advance, STAGE_MS[next]);
    };
    timer = window.setTimeout(advance, STAGE_MS[stageRef.current]);
    return () => window.clearTimeout(timer);
  }, [running, reduced]);

  return stage;
}

const Frame = styled.div`
  position: relative;
  width: 100%;
  max-width: 600px;
  margin-inline: auto;
  border: 1px solid ${t.lineStrong};
  background: ${t.bgElevated};
  box-shadow: 0 30px 80px rgba(0, 0, 0, 0.45);
`;

const Bar = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 10px 12px;
  border-bottom: 1px solid ${t.line};
  font: 500 11px ${t.fontMono};
  letter-spacing: 0.1em;
  text-transform: uppercase;
`;

const Step = styled.span<{ $state: 'todo' | 'now' | 'done' }>`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border: 1px solid ${({ $state }) => ($state === 'now' ? t.accent : t.line)};
  color: ${({ $state }) => ($state === 'now' ? t.accent : $state === 'done' ? t.text : t.textMuted)};
  transition:
    color 300ms ease,
    border-color 300ms ease;
  &::before {
    content: '';
    width: 6px;
    height: 6px;
    background: ${({ $state }) => ($state === 'todo' ? t.lineStrong : 'currentColor')};
  }
`;

const Controls = styled.button`
  margin-left: auto;
  min-width: 44px;
  min-height: 28px;
  padding: 0 8px;
  border: 1px solid ${t.line};
  background: transparent;
  color: ${t.textSecondary};
  font: inherit;
  cursor: pointer;
  &:hover {
    border-color: ${t.accent};
    color: ${t.accent};
  }
`;

const Picture = styled.div`
  position: relative;
  aspect-ratio: 1;
  overflow: hidden;
  img,
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
  }
`;

const Fade = styled.img<{ $on: boolean; $quick: boolean }>`
  opacity: ${({ $on }) => ($on ? 1 : 0)};
  transition: opacity ${({ $quick }) => ($quick ? '400ms' : '1200ms')} ease;
`;

const pathDraw = css<{ $draw: boolean; $quick: boolean }>`
  stroke-dasharray: 1;
  stroke-dashoffset: ${({ $draw }) => ($draw ? 0 : 1)};
  transition: stroke-dashoffset ${({ $draw, $quick }) => ($draw ? '2.2s' : $quick ? '0.4s' : '0s')} ease-in-out;
`;

const Outline = styled.path<{ $draw: boolean; $quick: boolean }>`
  fill: none;
  stroke: ${t.cut};
  stroke-width: 5;
  stroke-linejoin: round;
  ${pathDraw}
`;

const PolygonFill = styled.path<{ $on: boolean }>`
  fill: ${t.cut};
  fill-opacity: ${({ $on }) => ($on ? 0.14 : 0)};
  transition: fill-opacity 600ms ease;
`;

const TileRect = styled.rect<{ $on: boolean; $delay: number; $quick: boolean }>`
  fill: ${t.accent};
  fill-opacity: 0.16;
  stroke: ${t.accent};
  stroke-opacity: 0.85;
  stroke-width: 2;
  opacity: ${({ $on }) => ($on ? 1 : 0)};
  transition: opacity ${({ $quick }) => ($quick ? '300ms' : '320ms')} ease
    ${({ $on, $delay }) => ($on ? `${$delay}ms` : '0ms')};
`;

const Badge = styled.div<{ $on: boolean }>`
  position: absolute;
  left: 12px;
  top: 12px;
  padding: 6px 10px;
  border: 1px solid ${t.lineStrong};
  background: ${t.glass};
  backdrop-filter: blur(8px);
  font: 500 11px ${t.fontMono};
  letter-spacing: 0.1em;
  text-transform: uppercase;
  opacity: ${({ $on }) => ($on ? 1 : 0)};
  transform: translateY(${({ $on }) => ($on ? 0 : '-6px')});
  transition:
    opacity 400ms ease,
    transform 400ms ease;
  b {
    color: ${t.accent};
    font-weight: 700;
  }
`;

const Card = styled.div<{ $on: boolean }>`
  position: absolute;
  inset: auto 12px 12px 12px;
  padding: 12px 14px;
  border: 1px solid ${t.lineStrong};
  background: rgba(7, 11, 18, 0.88);
  backdrop-filter: blur(10px);
  font: 500 12px ${t.fontMono};
  letter-spacing: 0.06em;
  opacity: ${({ $on }) => ($on ? 1 : 0)};
  transform: translateY(${({ $on }) => ($on ? 0 : '10px')});
  transition:
    opacity 400ms ease,
    transform 400ms ease;
`;

const CardRow = styled.div`
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  color: ${t.textSecondary};
  strong {
    color: ${t.text};
    font-weight: 700;
  }
`;

const Progress = styled.div<{ $run: boolean; $full: boolean }>`
  height: 4px;
  margin-top: 10px;
  background: ${t.line};
  overflow: hidden;
  &::after {
    content: '';
    display: block;
    height: 100%;
    width: ${({ $full }) => ($full ? '100%' : '0%')};
    background: ${({ $full }) => ($full ? t.cut : t.accent)};
    transition: width ${({ $run }) => ($run ? '2.4s linear' : '0s')};
  }
`;

export function HeroMapDemo() {
  const frame = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const visible = useInView(frame, { threshold: 0.2 });
  const [paused, setPaused] = useState(false);
  const stage = useStage(visible && !paused, reduced);

  const quick = stage === 6;
  const drawn = stage >= 1 && stage <= 5;
  const tilesOn = stage >= 2 && stage <= 5;
  const streets = stage >= 3 && stage <= 5;
  const generating = stage === 4;
  const done = stage === 5;
  const stepState = (i: number): 'todo' | 'now' | 'done' => {
    const at = stage <= 2 ? 0 : stage === 3 ? 1 : 2;
    if (stage === 6 || stage === 0) return 'todo';
    if (done) return 'done';
    return i < at ? 'done' : i === at ? 'now' : 'todo';
  };
  const label = stage >= 3 ? 'Streets' : 'Dark';

  return (
    <Frame ref={frame}>
      <Bar aria-hidden>
        {STEP_LABELS.map((s, i) => (
          <Step key={s} $state={stepState(i)}>
            {s}
          </Step>
        ))}
      </Bar>
      <Picture role="img" aria-label={HERO.demoLabel}>
        <img
          src={AREA_IMAGES.dark}
          width={AREA_VIEW.width}
          height={AREA_VIEW.height}
          alt=""
          decoding="async"
          fetchPriority="high"
        />
        <Fade
          $on={streets}
          $quick={quick}
          src={AREA_IMAGES.streets}
          width={AREA_VIEW.width}
          height={AREA_VIEW.height}
          alt=""
          decoding="async"
        />
        <svg viewBox={`0 0 ${AREA_VIEW.width} ${AREA_VIEW.height}`} aria-hidden focusable="false">
          <PolygonFill $on={tilesOn} d={POLYGON_PATH} />
          {POLYGON_TILES.map((tile, i) => (
            <TileRect
              key={`${tile.x}-${tile.y}`}
              $on={tilesOn}
              $quick={quick}
              $delay={i * 55}
              x={tile.px}
              y={tile.py}
              width={TILE_PX}
              height={TILE_PX}
            />
          ))}
          <Outline $draw={drawn} $quick={quick} d={POLYGON_PATH} pathLength={1} />
        </svg>
        <Badge $on={stage >= 2 && stage <= 5} aria-hidden>
          z{GRID_ZOOM} · <b>{POLYGON_TILES.length}</b> of {BBOX_TILES.length} tiles
        </Badge>
        <Card $on={generating || done} aria-hidden>
          <CardRow>
            <span>
              {label} · raster · z{PRECISION_ZOOMS.min}–{PRECISION_ZOOMS.max}
            </span>
            <strong>{done ? 'Ready' : 'Generating'}</strong>
          </CardRow>
          <CardRow style={{ marginTop: 6 }}>
            <strong>{done ? 'map.mbtiles' : `${tileCount} tiles`}</strong>
            <span>{done ? `${fileSize} · ${tileCount} tiles` : 'PNG 256 px'}</span>
          </CardRow>
          <Progress $run={generating} $full={generating || done} />
        </Card>
      </Picture>
      {!reduced && (
        <Bar as="div" style={{ borderTop: `1px solid ${t.line}`, borderBottom: 0 }}>
          <span style={{ color: t.textMuted }}>Real render · Dubai coast</span>
          <Controls type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
            {paused ? 'Play demo' : 'Pause demo'}
          </Controls>
        </Bar>
      )}
    </Frame>
  );
}
