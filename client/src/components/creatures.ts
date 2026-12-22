import type { Creature } from '@kakerlaken/shared';

/** One colour identity per creature, used for gems, rings and highlights. */
export const ACCENT: Record<Creature, string> = {
  bat: '#9a7fc7', fly: '#3fa394', cockroach: '#c8783a', toad: '#8fac4c',
  rat: '#86a0c0', scorpion: '#d04c3e', spider: '#b9b3c6', stinkbug: '#cbbf45',
};
