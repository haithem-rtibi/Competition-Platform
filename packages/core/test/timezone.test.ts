import { describe, it, expect } from 'vitest';
import {
  formatDateTimeInTimezone,
  getTimeRemaining,
  toCanonicalUtcIso,
} from '../src/timezone';

describe('Timezone & Countdown Utilities', () => {
  it('formats UTC dates in designated competition timezone', () => {
    // 2026-10-20T22:00:00Z -> In Africa/Tunis (UTC+1) is 23:00
    const utcDate = '2026-10-20T22:00:00Z';
    const formatted = formatDateTimeInTimezone(utcDate, 'Africa/Tunis');
    expect(formatted).toContain('2026');
    expect(formatted).toContain('11:00'); // 11:00 PM or 23:00
  });

  it('calculates remaining time accurately', () => {
    const now = new Date('2026-10-20T10:00:00Z');
    const deadline = new Date('2026-10-22T14:30:15Z');

    const remaining = getTimeRemaining(deadline, now);
    expect(remaining.isPast).toBe(false);
    expect(remaining.days).toBe(2);
    expect(remaining.hours).toBe(4);
    expect(remaining.minutes).toBe(30);
    expect(remaining.seconds).toBe(15);
  });

  it('marks remaining time as past when deadline expired', () => {
    const now = new Date('2026-10-25T10:00:00Z');
    const deadline = new Date('2026-10-20T10:00:00Z');

    const remaining = getTimeRemaining(deadline, now);
    expect(remaining.isPast).toBe(true);
    expect(remaining.days).toBe(0);
    expect(remaining.hours).toBe(0);
    expect(remaining.minutes).toBe(0);
    expect(remaining.seconds).toBe(0);
  });

  it('converts dates to canonical UTC ISO strings', () => {
    const date = new Date('2026-10-20T12:00:00Z');
    expect(toCanonicalUtcIso(date)).toBe('2026-10-20T12:00:00.000Z');
  });
});
