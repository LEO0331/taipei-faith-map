import { describe, expect, it } from 'vitest';
import { initialNavigation, navigationReducer } from './navigationState';
import { testOrganization } from '../features/religious-calendar/__tests__/calendarFixtures';
import type { ResolvedCulturalRoute } from '../features/cultural-routes/routeTypes';

describe('navigation state transitions', () => {
  it('preserves visited workspaces and unrelated state across navigation', () => {
    const focus = { organization: testOrganization, token: 1 };
    let state = navigationReducer(initialNavigation, { type: 'focus', focus });
    for (const mode of ['calendar', 'heritage', 'routes', 'map'] as const) state = navigationReducer(state, { type: 'navigate', mode });
    expect(state).toMatchObject({ mode: 'map', visited: { calendar: true, routes: true, heritage: true }, focusRequest: focus });
    expect(initialNavigation.visited).toEqual({ calendar: false, routes: false, heritage: false });
  });
  it('changes route and stop atomically and rejects stale stop identifiers', () => {
    const route: ResolvedCulturalRoute = { route: { id: 'fixture', title: { zh: '測試', en: 'Test' }, description: { zh: '測試', en: 'Test' }, districtLabels: [], theme: 'heritage', stops: [], lastReviewed: '2026-11-01', editorialReviewStatus: 'internal-reviewed' }, organizations: [testOrganization, { ...testOrganization, id: 'other' }] };
    let state = navigationReducer(initialNavigation, { type: 'route', route, stopId: testOrganization.id });
    state = navigationReducer(state, { type: 'stop', stopId: 'other' });
    expect(state.selectedRouteStopId).toBe('other');
    state = navigationReducer(state, { type: 'stop', stopId: 'not-in-route' });
    expect(state.selectedRouteStopId).toBeUndefined();
    state = navigationReducer(state, { type: 'route', route: undefined, stopId: 'other' });
    expect(state.selectedRoute).toBeUndefined();
    expect(state.selectedRouteStopId).toBeUndefined();
  });
});
