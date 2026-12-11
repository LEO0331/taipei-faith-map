import type { ReligiousOrganization } from '../types';

export type MapFocusRequest = {
  organization: ReligiousOrganization;
  token: number;
  relatedOrganizations?: ReligiousOrganization[];
  temporary?: boolean;
  historical?: boolean;
  preserveViewport?: boolean;
};
