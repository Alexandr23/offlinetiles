import { describe, expect, it } from 'vitest';
import type { UserRole } from '@map-exporter/contracts';

/** Mirrors GenerationService + AuthService retention → expiresAt resolution. */
function expiresAtFor(role: UserRole, retentionMinutes: number | null | undefined, now: number): Date | null {
  if (role === 'admin') return null;
  const minutes = retentionMinutes ?? 0;
  if (minutes <= 0) return null;
  return new Date(now + minutes * 60_000);
}

describe('generation retention', () => {
  const now = Date.parse('2026-05-01T12:00:00.000Z');

  it('keeps admin generations forever', () => {
    expect(expiresAtFor('admin', 10, now)).toBeNull();
    expect(expiresAtFor('admin', null, now)).toBeNull();
  });

  it('uses role retention for guests and users', () => {
    expect(expiresAtFor('guest', 10, now)?.toISOString()).toBe('2026-05-01T12:10:00.000Z');
    expect(expiresAtFor('user', 60, now)?.toISOString()).toBe('2026-05-01T13:00:00.000Z');
  });

  it('treats 0 minutes as forever', () => {
    expect(expiresAtFor('guest', 0, now)).toBeNull();
    expect(expiresAtFor('user', 0, now)).toBeNull();
  });
});
