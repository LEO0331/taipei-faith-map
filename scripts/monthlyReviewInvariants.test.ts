import { describe, expect, it } from 'vitest';
import { classifyFindings, eventFindings, finding } from './monthlyReviewFindings';
import { testEvent } from '../src/features/religious-calendar/__tests__/calendarFixtures';

describe('monthly review evidence invariants', () => {
  it('carries prior findings on inconclusive scope evidence even without an external uncertainty callback', () => {
    for (const group of ['government', 'editorial', 'source', 'calendar'] as const) {
      const previous = finding(group, 'scope', 'missing', 'review');
      for (const code of ['missing', 'timeout', 'blocked']) {
        const current = finding(group, 'scope', code, 'inconclusive');
        const result = classifyFindings([current], new Set(), [previous], () => false);
        expect(result.resolved).toEqual([]);
        expect(result.carried).toContainEqual(previous);
        expect(result.tracked.map(item => item.id)).toEqual([previous.id]);
      }
      expect(classifyFindings([], new Set(), [previous], () => true).resolved).toEqual([]);
      expect(classifyFindings([], new Set(), [previous], () => false).resolved).toContainEqual(previous);
    }
  });
  it('does not infer a calendar phase from reversed dates or an invalid review date', () => {
    expect(eventFindings([{ ...testEvent, startDate: '2026-11-30', endDate: '2026-11-01' }], '2026-11-15', [])).toEqual([]);
    expect(eventFindings([testEvent], '2026-11-31', [])).toEqual([]);
  });
});
