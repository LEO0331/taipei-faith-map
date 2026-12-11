import { describe, expect, it } from 'vitest';
import { eventOccursOn, eventsInMonth, upcomingEvents } from '../calendarUtils';
import type { ConfirmedCulturalEvent } from '../calendarTypes';
import { testEvent } from './calendarFixtures';

describe('generated calendar interval invariants', () => {
  it('never includes reversed dates; monthly overlap agrees with day membership', () => {
    const day = (n: number) => '2026-11-' + String(n).padStart(2, '0');
    for (let start = 1; start <= 30; start += 3) for (let end = 1; end <= 30; end += 2) {
      const event = { ...testEvent, startDate: day(start), endDate: day(end) };
      const occurs = Array.from({ length: 30 }, (_, index) => eventOccursOn(event, day(index + 1)));
      expect(eventsInMonth([event], '2026-11').length).toBe(Number(occurs.some(Boolean)));
      expect(occurs.filter(Boolean).length).toBe(Math.max(0, end - start + 1));
      expect(upcomingEvents([event], day(15)).length).toBe(Number(start <= end && end >= 15));
    }
  });
  it('excludes unpublished, cancelled, postponed, ended and malformed occurrences from upcoming', () => {
    for (const status of ['confirmed', 'cancelled', 'postponed'] as const) {
      for (const editorialReviewStatus of ['internal-reviewed', 'community-reviewed', 'pending'] as const) {
        for (const endDate of ['2026-11-29', '2026-11-30', '2026-12-01', '2026-11-31', '2026-11-01']) {
          const event: ConfirmedCulturalEvent = { ...testEvent, status, editorialReviewStatus, endDate };
          const eligible = status === 'confirmed' && editorialReviewStatus !== 'pending' && ['2026-11-30', '2026-12-01'].includes(endDate);
          expect(upcomingEvents([event], '2026-11-30').length).toBe(Number(eligible));
        }
      }
    }
    expect(eventsInMonth([testEvent], '2026-13')).toEqual([]);
    expect(upcomingEvents([testEvent], 'not-a-date')).toEqual([]);
  });
});
