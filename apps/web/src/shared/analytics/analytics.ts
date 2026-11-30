/**
 * Privacy-conscious product analytics: a thin, provider-agnostic layer.
 *
 * - Nothing leaves the page by default. Events reach a sink only after consent was granted with
 *   `setAnalyticsConsent(true)` (wire that to your consent flow) and a sink was registered.
 * - Only a fixed set of flat, short properties is accepted. Geometry, request bodies, tokens, URLs
 *   and free-form error text cannot be sent: unknown keys and non-primitive values are dropped.
 * - The anonymous session id is random, lives in sessionStorage for one tab session, and is created
 *   only after consent. No cookies, no fingerprinting.
 * - A failing sink never throws into the app.
 */

export type AnalyticsEventName =
  | 'landing_view'
  | 'hero_cta_clicked'
  | 'navigation_cta_clicked'
  | 'workflow_section_viewed'
  | 'style_preview_selected'
  | 'customize_cta_clicked'
  | 'polygon_comparison_interacted'
  | 'sample_raster_download_started'
  | 'sample_vector_download_started'
  | 'integration_section_viewed'
  | 'faq_expanded'
  | 'final_cta_clicked'
  | 'editor_opened'
  | 'generation_configured'
  | 'generation_started'
  | 'generation_completed'
  | 'generation_failed'
  | 'dataset_download_started';

/** The only properties an event may carry. */
const ALLOWED_PROPS = [
  'location',
  'style',
  'content',
  'sample',
  'minZoom',
  'maxZoom',
  'durationMs',
  'result',
  'errorCategory',
  'mode',
  'question',
  'session',
] as const;
export type AnalyticsProp = (typeof ALLOWED_PROPS)[number];
export type AnalyticsProps = Partial<Record<AnalyticsProp, string | number | boolean>>;

export interface AnalyticsEvent {
  name: AnalyticsEventName;
  props: AnalyticsProps;
  at: number;
}

export interface AnalyticsSink {
  readonly id: string;
  send(event: AnalyticsEvent): void;
}

const CONSENT_KEY = 'offlinetiles:analytics-consent';
const SESSION_KEY = 'offlinetiles:analytics-session';
const MAX_STRING = 64;

const allowed = new Set<string>(ALLOWED_PROPS);

/** Keeps allow-listed keys with short strings, finite numbers or booleans. Exported for tests. */
export function sanitizeProps(props: Record<string, unknown> | undefined): AnalyticsProps {
  const clean: AnalyticsProps = {};
  if (!props) return clean;
  for (const [key, value] of Object.entries(props)) {
    if (!allowed.has(key)) continue;
    if (typeof value === 'string') clean[key as AnalyticsProp] = value.slice(0, MAX_STRING);
    else if (typeof value === 'number' && Number.isFinite(value)) clean[key as AnalyticsProp] = Math.round(value);
    else if (typeof value === 'boolean') clean[key as AnalyticsProp] = value;
  }
  return clean;
}

export type ErrorCategory = 'quota' | 'validation' | 'dataset' | 'generator' | 'network' | 'unknown';

/** Maps an API error code to a coarse category, so raw server messages are never sent. */
export function errorCategory(code: string | null | undefined): ErrorCategory {
  if (!code) return 'unknown';
  if (/LIMIT_EXCEEDED|QUOTA/.test(code)) return 'quota';
  if (/INVALID|VALIDATION|ZOOM/.test(code)) return 'validation';
  if (/DATASET|ARTIFACT/.test(code)) return 'dataset';
  if (/GENERATOR|RENDER|WORKER|ESTIMATE/.test(code)) return 'generator';
  if (/NETWORK|HTTP/.test(code)) return 'network';
  return 'unknown';
}

const sinks: AnalyticsSink[] = [];
let consent: boolean | null = null;

function readConsent(): boolean {
  if (consent !== null) return consent;
  try {
    consent = typeof localStorage !== 'undefined' && localStorage.getItem(CONSENT_KEY) === 'granted';
  } catch {
    consent = false;
  }
  return consent;
}

export function hasAnalyticsConsent(): boolean {
  return readConsent();
}

/** Call with the visitor's decision. Revoking also forgets the session id. */
export function setAnalyticsConsent(granted: boolean): void {
  consent = granted;
  try {
    if (granted) localStorage.setItem(CONSENT_KEY, 'granted');
    else {
      localStorage.removeItem(CONSENT_KEY);
      sessionStorage.removeItem(SESSION_KEY);
    }
  } catch {
    // storage unavailable: the choice lasts for this page view only
  }
}

export function addAnalyticsSink(sink: AnalyticsSink): () => void {
  if (!sinks.some((s) => s.id === sink.id)) sinks.push(sink);
  return () => {
    const index = sinks.findIndex((s) => s.id === sink.id);
    if (index >= 0) sinks.splice(index, 1);
  };
}

function sessionId(): string | undefined {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return undefined;
  }
}

/** Google tag, if the site owner has added one. Receives events only after consent. */
const gtagSink: AnalyticsSink = {
  id: 'gtag',
  send({ name, props }) {
    const gtag = (globalThis as { gtag?: (...args: unknown[]) => void }).gtag;
    if (typeof gtag === 'function') gtag('event', name, props);
  },
};

function devLog(event: AnalyticsEvent, sent: boolean): void {
  if (import.meta.env?.DEV) console.debug(`[analytics${sent ? '' : ' · not sent, no consent'}]`, event.name, event.props);
}

export function track(name: AnalyticsEventName, props?: Record<string, unknown>): void {
  try {
    const event: AnalyticsEvent = { name, props: sanitizeProps(props), at: Date.now() };
    if (!readConsent()) {
      devLog(event, false);
      return;
    }
    const session = sessionId();
    if (session) event.props.session = session;
    devLog(event, true);
    for (const sink of [gtagSink, ...sinks]) {
      try {
        sink.send(event);
      } catch {
        // a broken sink must never affect the app
      }
    }
  } catch {
    // analytics must never throw
  }
}

/** Test helper. */
export function resetAnalyticsForTests(): void {
  sinks.length = 0;
  consent = null;
}
