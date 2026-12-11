import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseOrganizations } from '../src/utils/organizationContract';

describe('committed organization snapshot', () => {
  it('accepts the actual committed snapshot and preserves the raw data', () => {
    const raw: unknown = JSON.parse(readFileSync(new URL('../public/data/religious-organizations.json', import.meta.url), 'utf8'));
    const parsed = parseOrganizations(raw);
    expect(parsed.length).toBeGreaterThan(0);
    expect(parsed).toEqual(raw);
    expect(new Set(parsed.map(row => row.id)).size).toBe(parsed.length);
  });
});
