import type { ResolvedCulturalRoute } from '../features/cultural-routes/routeTypes';
import type { MapFocusRequest } from '../components/ReligiousOrganizationMap';

export type ExplorationMode = 'map' | 'calendar' | 'routes' | 'heritage';
type NavigationState = {
  mode: ExplorationMode;
  visited: Record<Exclude<ExplorationMode, 'map'>, boolean>;
  selectedRoute?: ResolvedCulturalRoute;
  selectedRouteStopId?: string;
  focusRequest?: MapFocusRequest;
};
type NavigationAction =
  | { type: 'navigate'; mode: ExplorationMode }
  | { type: 'route'; route: ResolvedCulturalRoute | undefined; stopId: string | undefined }
  | { type: 'stop'; stopId: string | undefined }
  | { type: 'focus'; focus: MapFocusRequest | undefined };

export const initialNavigation: NavigationState = { mode: 'map', visited: { calendar: false, routes: false, heritage: false } };

/** Pure navigation state; DOM focus, lazy imports and return contexts remain in App. */
export function navigationReducer(state: NavigationState, action: NavigationAction): NavigationState {
  switch (action.type) {
    case 'navigate':
      return { ...state, mode: action.mode, visited: action.mode === 'map' ? state.visited : { ...state.visited, [action.mode]: true } };
    case 'route':
      return { ...state, selectedRoute: action.route, selectedRouteStopId: action.route?.organizations.some(item => item.id === action.stopId) ? action.stopId : undefined };
    case 'stop':
      return { ...state, selectedRouteStopId: state.selectedRoute?.organizations.some(item => item.id === action.stopId) ? action.stopId : undefined };
    case 'focus':
      return { ...state, focusRequest: action.focus };
  }
}
