import { describe, expect, it } from 'vitest';
import { transitionPresence } from '../presenceLifecycle';
import type { PresencePhase } from '../presenceLifecycle';

describe('presence lifecycle transitions', () => {
  it('requires successful registration before sending and re-registers only once on reconnect', () => {
    let phase: PresencePhase = 'joining';
    for (const [event, expected] of [
      ['registered', 'joining'], ['subscribed', 'registering'], ['subscribed', 'registering'],
      ['registered', 'connected'], ['subscribed', 'connected'], ['interrupted', 'reconnecting'],
      ['registered', 'reconnecting'], ['interrupted', 'reconnecting'], ['subscribed', 'reregistering'],
      ['subscribed', 'reregistering'], ['interrupted', 'reconnecting'], ['subscribed', 'reregistering'],
      ['registered', 'connected'], ['leave', 'closed'], ['registered', 'closed'],
    ] as const) {
      phase = transitionPresence(phase, event);
      expect(phase).toBe(expected);
    }
  });
  it('cannot revive a closed or failed initial connection', () => {
    for (const phase of ['joining', 'registering'] as const) expect(transitionPresence(phase, 'interrupted')).toBe('closed');
    for (const event of ['subscribed', 'registered', 'interrupted', 'leave'] as const) expect(transitionPresence('closed', event)).toBe('closed');
  });
});
