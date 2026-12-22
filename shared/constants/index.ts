export const CREATURES = ['bat', 'fly', 'cockroach', 'toad', 'rat', 'scorpion', 'spider', 'stinkbug'] as const;
export type Creature = (typeof CREATURES)[number];

export const CARDS_PER_CREATURE = 8;
export const DECK_SIZE = CREATURES.length * CARDS_PER_CREATURE;
/** Four face-up cards of one creature lose the game, at every player count. */
export const LOSING_SET = 4;

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;

export const NAME_MIN = 2;
export const NAME_MAX = 16;
export const AVATAR_COUNT = 8;

export const ROOM_CODE_LENGTH = 6;
/** No 0/O, 1/I/L: codes get read out loud. */
export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const ROOM_CODE_PATTERN = new RegExp(`^[${ROOM_CODE_ALPHABET}]{${ROOM_CODE_LENGTH}}$`);
