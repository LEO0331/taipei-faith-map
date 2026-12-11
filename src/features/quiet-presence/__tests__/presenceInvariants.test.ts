import { describe, expect, it } from 'vitest';
import { AVATAR_VARIANTS, SEAT_IDS, parseGesture, parsePresence, reconcilePresence } from '../presenceTypes';

const guestKey = '11111111-1111-4111-8111-111111111111';
const ownKey = '22222222-2222-4222-8222-222222222222';

describe('generated neutral presence contracts', () => {
  it('rejects any visitor metadata or unknown key regardless of allowed gesture and avatar', () => {
    for (const gesture of ['idle', 'wave', 'sit'] as const) for (const avatarVariant of AVATAR_VARIANTS) for (const seatId of SEAT_IDS) {
      const state = { guestKey, gesture, avatarVariant, seatId };
      const event = { guestKey, gesture, nonce: 1 };
      expect(parsePresence(state)).toEqual(state);
      expect(parseGesture(event)).toEqual(event);
      for (const key of ['name', 'religion', 'location', 'coordinates', 'email', 'userId', 'ip', 'message', 'token', 'unexpected']) {
        expect(parsePresence({ ...state, [key]: 'private' })).toBeUndefined();
        expect(parseGesture({ ...event, [key]: 'private' })).toBeUndefined();
      }
      expect(parsePresence({ ...state, presence_ref: 'sdk-ref' })).toEqual(state);
      expect(reconcilePresence({ wrong: [state], [ownKey]: [{ ...state, guestKey: ownKey }], [guestKey]: [state, state] }, ownKey)).toEqual([state]);
    }
  });
  it('rejects invalid nonce, oversized SDK metadata and malformed channel payloads', () => {
    for (const nonce of [-1, 0.5, Infinity, NaN, Number.MAX_SAFE_INTEGER + 1, '1']) {
      expect(parseGesture({ guestKey, gesture: 'wave', nonce })).toBeUndefined();
    }
    expect(parsePresence({ guestKey, avatarVariant: 'sage', gesture: 'idle', presence_ref: 'x'.repeat(129) })).toBeUndefined();
    expect(reconcilePresence(null, ownKey)).toEqual([]);
  });
});
