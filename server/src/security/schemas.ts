import {
  AVATAR_COUNT, CREATURES, MAX_PLAYERS, MIN_PLAYERS, NAME_MAX, NAME_MIN, ROOM_CODE_PATTERN,
} from '@kakerlaken/shared';
import { z } from 'zod';

const actionId = z.string().min(8).max(64);
const playerId = z.string().min(1).max(64);
const claim = z.enum(CREATURES);
/** Letters and marks of any script (Thai vowels are marks), digits and a little punctuation. */
const name = z.string().max(100)
  .transform((s) => s.normalize('NFC').trim().replace(/\s+/g, ' '))
  .pipe(z.string().regex(/^[\p{L}\p{M}\p{N} _.'-]+$/u).refine((s) => [...s].length >= NAME_MIN && [...s].length <= NAME_MAX));
const avatar = z.number().int().min(0).max(AVATAR_COUNT - 1);
const code = z.string().max(20).transform((s) => s.trim().toUpperCase()).pipe(z.string().regex(ROOM_CODE_PATTERN));

export const schemas = {
  'room:create': z.strictObject({
    actionId, name, avatar, isPublic: z.boolean(), maxPlayers: z.number().int().min(MIN_PLAYERS).max(MAX_PLAYERS),
  }),
  'room:join': z.strictObject({ actionId, name, avatar, code }),
  'room:quickPlay': z.strictObject({ actionId, name, avatar }),
  'room:check': z.strictObject({ code }),
  'room:list': z.strictObject({}),
  'room:leave': z.strictObject({ actionId }),
  'room:ready': z.strictObject({ actionId, ready: z.boolean() }),
  'room:kick': z.strictObject({ actionId, playerId }),
  'game:start': z.strictObject({ actionId }),
  'card:play': z.strictObject({ actionId, cardId: z.string().max(64), targetId: playerId, claim }),
  'card:peek': z.strictObject({ actionId }),
  'card:pass': z.strictObject({ actionId, targetId: playerId, claim }),
  'card:guess': z.strictObject({ actionId, guess: z.boolean() }),
};
export type EventName = keyof typeof schemas;
export type Payload<E extends EventName> = z.output<(typeof schemas)[E]>;

const token = z.string().regex(/^[0-9a-f]{64}$/).optional().catch(undefined);
export const handshakeSchema = z.object({ token, lastToken: token }).catch({ token: undefined, lastToken: undefined });
