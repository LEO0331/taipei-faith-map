export type PresencePhase = 'joining' | 'registering' | 'connected' | 'reconnecting' | 'reregistering' | 'closed';
type PresenceEvent = 'subscribed' | 'registered' | 'interrupted' | 'leave';

export const isPresenceLive = (phase: PresencePhase) => phase !== 'closed';
export const hasJoinedPresence = (phase: PresencePhase) => phase === 'connected' || phase === 'reconnecting' || phase === 'reregistering';

/** Transport transition table; timers, SDK calls and epoch checks stay in the client. */
export function transitionPresence(phase: PresencePhase, event: PresenceEvent): PresencePhase {
  if (phase === 'closed' || event === 'leave') return 'closed';
  switch (event) {
    case 'subscribed': return phase === 'joining' ? 'registering' : phase === 'reconnecting' ? 'reregistering' : phase;
    case 'registered': return phase === 'registering' || phase === 'reregistering' ? 'connected' : phase;
    case 'interrupted': return hasJoinedPresence(phase) ? 'reconnecting' : 'closed';
  }
}
