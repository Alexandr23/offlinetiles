import type maplibregl from 'maplibre-gl';
import type { MapLibreStyle } from '@map-exporter/contracts';

/** Prefixes of sources/layers owned by overlays (Terra Draw uses `td-`). */
const OVERLAY_PREFIXES = ['td-', 'td', 'me-'];

function isOverlayId(id: string): boolean {
  return OVERLAY_PREFIXES.some((p) => id.startsWith(p));
}

/** Turn `/api/...` into an absolute URL for the current page origin (LAN IP, localhost, prod). */
function absolutize(url: string, origin: string): string {
  if (!url.startsWith('/')) return url;
  return `${origin}${url}`;
}

/**
 * MapLibre's tile worker builds `new Request(url)` without a base, so path-only URLs like
 * `/api/tiles/...` throw. Styles are authored with origin-relative paths; expand them to the
 * page origin before `setStyle` so opening via `http://192.168.x.x:5173` works.
 */
export function absolutizeStyleUrls(style: MapLibreStyle, origin = typeof window !== 'undefined' ? window.location.origin : ''): MapLibreStyle {
  if (!origin) return style;

  const sources: MapLibreStyle['sources'] = {};
  for (const [id, source] of Object.entries(style.sources)) {
    const copy = { ...source } as Record<string, unknown>;
    if (typeof copy.url === 'string') copy.url = absolutize(copy.url, origin);
    if (Array.isArray(copy.tiles)) {
      copy.tiles = copy.tiles.map((t) => (typeof t === 'string' ? absolutize(t, origin) : t));
    }
    sources[id] = copy as MapLibreStyle['sources'][string];
  }

  return {
    ...style,
    sources,
    glyphs: style.glyphs ? absolutize(style.glyphs, origin) : style.glyphs,
    sprite: typeof style.sprite === 'string' ? absolutize(style.sprite, origin) : style.sprite,
  };
}

/**
 * Applies a new style with MapLibre's diffing, while keeping overlay sources and
 * layers (drawing tools) that are not part of the authored style.
 */
export function applyStylePreservingOverlays(map: maplibregl.Map, style: MapLibreStyle): void {
  let current: maplibregl.StyleSpecification | undefined;
  try {
    current = map.getStyle();
  } catch {
    current = undefined;
  }

  const resolved = absolutizeStyleUrls(style);
  const next = { ...resolved, sources: { ...resolved.sources }, layers: [...resolved.layers] } as maplibregl.StyleSpecification;

  if (current) {
    for (const [id, source] of Object.entries(current.sources ?? {})) {
      if (isOverlayId(id) && !(id in next.sources)) {
        next.sources[id] = source;
      }
    }
    for (const layer of current.layers ?? []) {
      if (isOverlayId(layer.id) && !next.layers.some((l) => l.id === layer.id)) {
        next.layers.push(layer);
      }
    }
  }

  map.setStyle(next, { diff: true });
}
