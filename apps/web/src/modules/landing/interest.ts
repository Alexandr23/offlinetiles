import type { CreateInterestRequest } from '@map-exporter/contracts';

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** One interest form submission per browser — landing and editor share this flag. */
const INTEREST_SENT_KEY = 'me_interest_sent';

export function hasSentInterest(): boolean {
  try {
    return localStorage.getItem(INTEREST_SENT_KEY) === '1';
  } catch {
    return false;
  }
}

export function markInterestSent(): void {
  try {
    localStorage.setItem(INTEREST_SENT_KEY, '1');
  } catch {
    // private mode / quota
  }
}

/** Where the visitor came from, taken from the page URL; sent along with the form. */
export function readLeadQueryDefaults(
  search = typeof window !== 'undefined' ? window.location.search : '',
): Pick<CreateInterestRequest, 'generationId' | 'source' | 'utmSource' | 'utmCampaign'> {
  const params = new URLSearchParams(search);
  return {
    generationId: params.get('generation_id') ?? undefined,
    source: params.get('source') ?? 'landing',
    utmSource: params.get('utm_source') ?? undefined,
    utmCampaign: params.get('utm_campaign') ?? undefined,
  };
}
