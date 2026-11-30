import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addAnalyticsSink,
  errorCategory,
  resetAnalyticsForTests,
  sanitizeProps,
  setAnalyticsConsent,
  track,
  type AnalyticsEvent,
} from './analytics';

function stubStorage() {
  const make = () => {
    const data = new Map<string, string>();
    return {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
      removeItem: (k: string) => void data.delete(k),
    };
  };
  vi.stubGlobal('localStorage', make());
  vi.stubGlobal('sessionStorage', make());
}

describe('analytics', () => {
  const received: AnalyticsEvent[] = [];

  beforeEach(() => {
    stubStorage();
    resetAnalyticsForTests();
    received.length = 0;
    addAnalyticsSink({ id: 'test', send: (e) => void received.push(e) });
  });

  afterEach(() => vi.unstubAllGlobals());

  it('sends nothing before consent', () => {
    track('landing_view');
    expect(received).toHaveLength(0);
  });

  it('sends events after consent, with an anonymous session id that is stable per tab', () => {
    setAnalyticsConsent(true);
    track('landing_view');
    track('hero_cta_clicked', { location: 'hero' });
    expect(received.map((e) => e.name)).toEqual(['landing_view', 'hero_cta_clicked']);
    expect(received[0]!.props.session).toMatch(/^[0-9a-f-]{36}$/);
    expect(received[1]!.props.session).toBe(received[0]!.props.session);
  });

  it('stops sending and forgets the session when consent is withdrawn', () => {
    setAnalyticsConsent(true);
    track('landing_view');
    const first = received[0]!.props.session;
    setAnalyticsConsent(false);
    track('landing_view');
    expect(received).toHaveLength(1);
    setAnalyticsConsent(true);
    track('landing_view');
    expect(received[1]!.props.session).not.toBe(first);
  });

  it('drops anything that is not an allow-listed flat property', () => {
    const clean = sanitizeProps({
      location: 'hero',
      style: 'dark',
      selection: { type: 'Polygon', coordinates: [[[1, 2]]] },
      geometry: '{"type":"Polygon"}',
      token: 'secret',
      url: 'https://x/private.mbtiles',
      minZoom: 6.4,
      durationMs: Number.NaN,
      question: 'x'.repeat(500),
      nested: { a: 1 },
      result: true,
    });
    expect(Object.keys(clean).sort()).toEqual(['location', 'minZoom', 'question', 'result', 'style']);
    expect(clean.minZoom).toBe(6);
    expect(String(clean.question)).toHaveLength(64);
  });

  it('turns API error codes into coarse categories', () => {
    expect(errorCategory('GENERATION_LIMIT_EXCEEDED')).toBe('quota');
    expect(errorCategory('TILE_LIMIT_EXCEEDED')).toBe('quota');
    expect(errorCategory('INVALID_GEOMETRY')).toBe('validation');
    expect(errorCategory('DATASET_NOT_READY')).toBe('dataset');
    expect(errorCategory('WORKER_INTERRUPTED')).toBe('generator');
    expect(errorCategory('NETWORK_ERROR')).toBe('network');
    expect(errorCategory('something at /srv/data/exports/…')).toBe('unknown');
    expect(errorCategory(null)).toBe('unknown');
  });

  it('never throws, even when a sink does', () => {
    addAnalyticsSink({
      id: 'broken',
      send: () => {
        throw new Error('boom');
      },
    });
    setAnalyticsConsent(true);
    expect(() => track('landing_view')).not.toThrow();
    expect(received).toHaveLength(1);
  });
});
