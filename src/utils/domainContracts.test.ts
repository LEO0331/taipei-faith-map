import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ReligiousOrganization } from '../types';
import { parseOrganizations } from './organizationContract';
import { resolveOrganizationIdentity } from './curatedContent';
import { buildSummary, RELIGION_TYPES } from './data';

const base: ReligiousOrganization = {
  id: 'org-fixture', name: '測試宮', district: '萬華區', address: '測試街1號',
  religion: '道教', source: 'Test snapshot', latitude: 25.03, longitude: 121.5,
  originalX: 0, originalY: 0, festivalDates: ['農曆每月1日'], phone: '0123456',
};
const identity = { organizationId: base.id, organizationName: base.name, district: base.district, address: base.address };

describe('organization snapshot runtime contract', () => {
  it('accepts the actual committed snapshot and preserves the raw data', () => {
    const raw: unknown = JSON.parse(readFileSync('public/data/religious-organizations.json', 'utf8'));
    const parsed = parseOrganizations(raw);
    expect(parsed.length).toBeGreaterThan(0);
    expect(parsed).toEqual(raw);
    expect(new Set(parsed.map(row => row.id)).size).toBe(parsed.length);
  });
  it.each([
    null, {}, 'not an array', [null], [42], [{ ...base, id: '' }],
    [{ ...base, name: null }], [{ ...base, address: '' }], [{ ...base, district: '' }],
    [{ ...base, source: '' }], [{ ...base, religion: 'unknown' }],
    [{ ...base, festivalDates: undefined }], [{ ...base, festivalDates: [1] }],
    [{ ...base, latitude: '25.03' }], [{ ...base, latitude: NaN }], [{ ...base, longitude: Infinity }],
    [{ ...base, latitude: 91 }], [{ ...base, longitude: 181 }], [{ ...base, originalX: undefined }],
    [{ ...base, originalY: Infinity }], [{ ...base, phone: 123 }], [{ ...base, village: null }],
    [{ ...base, isCoordinateOutlier: 'true' }], [base, { ...base, id: ' org-fixture ' }],
  ].map((value, index) => ({ value, index })))('rejects malformed case $index atomically', ({ value }) => {
    expect(() => parseOrganizations(value)).toThrow();
  });
  it('preserves valid but uncertain source records rather than inferring or removing them', () => {
    const record = { ...base, religion: '未分類', latitude: 0, longitude: 0, isCoordinateOutlier: true, festivalDates: ['日期未詳', '農曆每月1日'] };
    expect(parseOrganizations([record])).toEqual([record]);
  });
});

describe('generated organization identity and summary invariants', () => {
  it('resolves only a unique matching ID and complete source identity', () => {
    for (let i = 0; i < 40; i++) {
      const record = { ...base, id: 'org-' + i, name: '測試宮' + i };
      const target = { ...identity, organizationId: record.id, organizationName: record.name };
      const unrelated = { ...base, id: 'unrelated-' + i, name: '其他宮' + i };
      expect(resolveOrganizationIdentity(target, [record, unrelated])).toBe(record);
      for (const change of [{ id: 'wrong' }, { name: '不同' }, { district: '大安區' }, { address: '其他路' }]) {
        expect(resolveOrganizationIdentity(target, [{ ...record, ...change }, unrelated])).toBeUndefined();
      }
      expect(resolveOrganizationIdentity(target, [record, { ...record }])).toBeUndefined();
      expect(resolveOrganizationIdentity(target, [record, { ...record, id: 'other-id' }])).toBeUndefined();
    }
  });
  it('reconciles all category counts for generated populations, including empty and filtered inputs', () => {
    for (let size = 0; size <= 64; size++) {
      const rows = Array.from({ length: size }, (_, i): ReligiousOrganization => ({
        ...base, id: 'org-' + i, district: 'district-' + ((i * 7 + size) % 5),
        religion: RELIGION_TYPES[(i * 3 + size) % RELIGION_TYPES.length],
        festivalDates: (i + size) % 3 ? [] : ['原始日期'],
      }));
      for (const subset of [rows, rows.filter((_, i) => i % 2 === 0)]) {
        const summary = buildSummary(subset);
        expect(summary.total).toBe(subset.length);
        expect(summary.byReligion.reduce((sum, row) => sum + row.count, 0)).toBe(subset.length);
        expect(summary.byDistrict.reduce((sum, row) => sum + row.count, 0)).toBe(subset.length);
        expect(summary.withFestivalDateCount).toBe(subset.filter(row => row.festivalDates.length > 0).length);
        expect(summary.withFestivalDateCount + summary.withoutFestivalDateCount).toBe(subset.length);
        for (const row of summary.byReligion) expect(row.count).toBe(subset.filter(item => item.religion === row.religion).length);
        for (const row of summary.byDistrict) expect(row.count).toBe(subset.filter(item => item.district === row.district).length);
      }
    }
  });
});
