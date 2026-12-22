import { randomBytes, randomInt } from 'node:crypto';
import { CARDS_PER_CREATURE, CREATURES, type Card } from '@kakerlaken/shared';

/** Returns an integer in [0, max). */
export type RandomInt = (max: number) => number;
export const secureRandom: RandomInt = (max) => randomInt(max);

export function createDeck(): Card[] {
  return CREATURES.flatMap((creature) =>
    Array.from({ length: CARDS_PER_CREATURE }, () => ({ id: randomBytes(8).toString('hex'), creature })),
  );
}

/** Fisher–Yates on a copy. */
export function shuffle<T>(items: readonly T[], random: RandomInt = secureRandom): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Deals one card at a time from seat `first`, so hand sizes differ by at most one. */
export function deal(deck: readonly Card[], seats: number, first = 0): Card[][] {
  const hands: Card[][] = Array.from({ length: seats }, () => []);
  deck.forEach((card, i) => hands[(first + i) % seats]!.push(card));
  return hands;
}
