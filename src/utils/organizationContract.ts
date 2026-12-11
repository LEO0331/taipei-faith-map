import type { ReligiousOrganization } from '../types';
import { RELIGION_TYPES } from './data';

const religions = new Set<string>(RELIGION_TYPES);
const nonempty = (value: unknown): value is string => typeof value === 'string' && value.trim().length > 0;
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
const optionalText = (value: unknown) => value === undefined || typeof value === 'string';

function isOrganization(value: unknown): value is ReligiousOrganization {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const row = value as Record<string, unknown>;
  return nonempty(row.id) && nonempty(row.name) && nonempty(row.district) && nonempty(row.address)
    && nonempty(row.source) && typeof row.religion === 'string' && religions.has(row.religion)
    && Array.isArray(row.festivalDates) && row.festivalDates.every(item => typeof item === 'string')
    && finite(row.originalX) && finite(row.originalY)
    && finite(row.latitude) && row.latitude >= -90 && row.latitude <= 90
    && finite(row.longitude) && row.longitude >= -180 && row.longitude <= 180
    && optionalText(row.village) && optionalText(row.phone)
    && (row.isCoordinateOutlier === undefined || typeof row.isCoordinateOutlier === 'boolean');
}

/** Reject the complete malformed snapshot rather than silently changing counts or identities.
 * Outlier coordinates, uncertain religion and original festival strings remain source observations.
 */
export function parseOrganizations(value: unknown): ReligiousOrganization[] {
  if (!Array.isArray(value)) throw new Error('Organization snapshot must be an array.');
  const ids = new Set<string>();
  const records: ReligiousOrganization[] = [];
  for (const row of value) {
    if (!isOrganization(row)) throw new Error('Invalid organization record.');
    const id = row.id.normalize('NFC').trim().replace(/\s+/gu, ' ');
    if (ids.has(id)) throw new Error('Duplicate organization identifier.');
    ids.add(id);
    records.push(row);
  }
  return records;
}
