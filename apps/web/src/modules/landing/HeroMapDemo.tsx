import { useEffect, useRef, useState } from 'react';
import styled, { css } from 'styled-components';
import { formatBytes } from '@/shared/utils/format';
import { BBOX_TILES, POLYGON_PATH, POLYGON_TILES, TILE_PX } from './area-scene';
import { FACTS, HERO } from './landing.content';
import { AREA_IMAGES, AREA_VIEW } from './landing-maps.data';
import { landingTokens as t } from './landing.tokens';
import { EXPORT_TOTALS, GRID_ZOOM, PRECISION_ZOOMS } from './precision.data';
import { ROOMY, useInView, useReducedMotion } from './landing.ui';

/**
 * Looping product demo for the hero: a polygon is drawn over a real render of the Dubai coast, the
 * z12 tiles it touches light up, the style switches from Dark to Streets, a generation runs and a
 * finished file appears. The tiles, polygon, counts and file size are the real sample export's
 * (precision.data.ts); the pictures are real renders of the presets.
 *
 * Plain HTML/SVG/CSS. Runs while visible and not paused; reduced motion shows the finished state.
 */

/** How long each stage lasts, ms. Stage 6 fades everything back before the loop restarts. */
const STAGE_MS = [1200, 2400, 2300, 2200, 2800, 3200, 600] as const;
const FINAL_STAGE = 5;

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
  max-width: 560px;
  margin-inline: auto;
  isolation: isolate;
  @media ${ROOMY} {
    max-width: min(100%, 480px);
  }
`;

const Picture = styled.div`
  position: relative;
  aspect-ratio: 5 / 4;
  overflow: hidden;
  background: ${t.bgElevated};
  /* Soft edge instead of a heavy chrome frame */
  box-shadow:
    0 0 0 1px ${t.line},
    0 28px 80px rgba(0, 0, 0, 0.45);
  img,
  svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    display: block;
    object-fit: cover;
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

const Meta = styled.div<{ $on: boolean }>`
  position: absolute;
  left: 14px;
  right: 14px;
  bottom: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  background: rgba(7, 11, 18, 0.72);
  backdrop-filter: blur(10px);
  font: 500 11px ${t.fontMono};
  letter-spacing: 0.1em;
  text-transform: uppercase;
  color: ${t.textSecondary};
  opacity: ${({ $on }) => ($on ? 1 : 0)};
  transform: translateY(${({ $on }) => ($on ? 0 : '8px')});
  transition:
    opacity 400ms ease,
    transform 400ms ease;
  strong {
    color: ${t.text};
    font-weight: 700;
  }
  b {
    color: ${t.accent};
    font-weight: 700;
  }
`;

const Progress = styled.div<{ $run: boolean; $full: boolean }>`
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 2px;
  background: transparent;
  overflow: hidden;
  pointer-events: none;
  &::after {
    content: '';
    display: block;
    height: 100%;
    width: ${({ $full }) => ($full ? '100%' : '0%')};
    background: ${({ $full }) => ($full ? t.cut : t.accent)};
    transition: width ${({ $run }) => ($run ? '2.4s linear' : '0s')};
  }
`;

const Pause = styled.button`
  position: absolute;
  top: 12px;
  right: 12px;
  z-index: 2;
  min-width: 44px;
  min-height: 28px;
  padding: 0 10px;
  border: 0;
  background: rgba(7, 11, 18, 0.55);
  color: ${t.textMuted};
  font: 500 10px ${t.fontMono};
  letter-spacing: 0.12em;
  text-transform: uppercase;
  cursor: pointer;
  backdrop-filter: blur(8px);
  transition: color 160ms ease;
  &:hover {
    color: ${t.text};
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
  const showMeta = stage >= 2 && stage <= 5;
  const label = stage >= 3 ? 'Streets' : 'Dark';

  return (
    <Frame ref={frame}>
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
        <Meta $on={showMeta} aria-hidden>
          {done ? (
            <>
              <strong>map.mbtiles</strong>
              <span>
                {fileSize} · {tileCount} tiles
              </span>
            </>
          ) : generating ? (
            <>
              <span>
                {label} · PNG {FACTS.defaultRasterTileSize}
              </span>
              <strong>Generating</strong>
            </>
          ) : (
            <>
              <span>
                z{GRID_ZOOM} · <b>{POLYGON_TILES.length}</b> / {BBOX_TILES.length} tiles
              </span>
              <span>
                z{PRECISION_ZOOMS.min}–{PRECISION_ZOOMS.max}
              </span>
            </>
          )}
        </Meta>
        <Progress $run={generating} $full={generating || done} />
        {!reduced && (
          <Pause type="button" onClick={() => setPaused((p) => !p)} aria-pressed={paused}>
            {paused ? 'Play' : 'Pause'}
          </Pause>
        )}
      </Picture>
    </Frame>
  );
}
