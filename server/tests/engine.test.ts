import { CREATURES, DECK_SIZE, type Card, type Creature, type ErrorCode } from '@kakerlaken/shared';
import { describe, expect, it } from 'vitest';
import { createDeck, deal, shuffle } from '../src/engine/deck.ts';
import { GameEngine, GameError } from '../src/engine/GameEngine.ts';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
let serial = 0;
const card = (creature: Creature): Card => ({ id: `c${serial++}`, creature });

/** A game with chosen hands. Player p0 starts. */
function rigged(hands: Creature[][], collected: Creature[][] = []): GameEngine {
  const game = new GameEngine(ids(hands.length), () => 0);
  hands.forEach((h, i) => {
    game.seats[i]!.hand = h.map(card);
    game.seats[i]!.collected = (collected[i] ?? []).map(card);
  });
  return game;
}
const top = (game: GameEngine, id: string) => game.seat(id).hand[0]!.id;
function expectError(fn: () => unknown, code: ErrorCode) {
  let caught: unknown;
  try { fn(); } catch (e) { caught = e; }
  expect(caught).toBeInstanceOf(GameError);
  expect((caught as GameError).code).toBe(code);
}

describe('deck', () => {
  it('has exactly 64 cards, 8 of each creature, all ids unique', () => {
    const deck = createDeck();
    expect(deck).toHaveLength(64);
    expect(DECK_SIZE).toBe(64);
    for (const c of CREATURES) expect(deck.filter((d) => d.creature === c)).toHaveLength(8);
    expect(new Set(deck.map((d) => d.id)).size).toBe(64);
  });

  it('has ids that do not hint at the creature', () => {
    for (const c of createDeck()) expect(c.id).toMatch(/^[0-9a-f]{16}$/);
  });

  it('shuffles into a new order, keeps every card, and leaves the input alone', () => {
    const deck = createDeck();
    const before = [...deck];
    const mixed = shuffle(deck);
    expect(deck).toEqual(before);
    expect(mixed).not.toEqual(deck);
    expect(new Set(mixed)).toEqual(new Set(deck));
  });

  it('shuffles without favouring any position', () => {
    const counts = [0, 0, 0, 0];
    for (let i = 0; i < 8000; i++) counts[shuffle([0, 1, 2, 3]).indexOf(0)]!++;
    for (const n of counts) expect(n).toBeGreaterThan(1800), expect(n).toBeLessThan(2200);
  });

  it.each([2, 3, 4, 5, 6, 7, 8])('deals all 64 cards as evenly as possible to %i players', (n) => {
    const hands = deal(shuffle(createDeck()), n, 1);
    const sizes = hands.map((h) => h.length);
    expect(new Set(hands.flat().map((c) => c.id)).size).toBe(64);
    expect(Math.max(...sizes) - Math.min(...sizes)).toBeLessThanOrEqual(1);
  });

  it('gives 8 players exactly 8 cards each', () => {
    expect(new GameEngine(ids(8)).seats.map((s) => s.hand.length)).toEqual(Array(8).fill(8));
  });
});

describe('playing a card', () => {
  it('rejects fewer than 2 or more than 8 players', () => {
    expectError(() => new GameEngine(ids(1)), 'NOT_ENOUGH_PLAYERS');
    expectError(() => new GameEngine(ids(9)), 'NOT_ENOUGH_PLAYERS');
  });

  it('only lets the active player play', () => {
    const g = rigged([['bat'], ['rat'], ['fly']]);
    expectError(() => g.play('p1', top(g, 'p1'), 'p0', 'bat'), 'NOT_YOUR_TURN');
    expectError(() => g.play('ghost', 'x', 'p0', 'bat'), 'PLAYER_NOT_FOUND');
  });

  it('only accepts a card from the own hand', () => {
    const g = rigged([['bat'], ['rat']]);
    expectError(() => g.play('p0', top(g, 'p1'), 'p1', 'bat'), 'CARD_NOT_IN_HAND');
  });

  it('only accepts another player at the table as target', () => {
    const g = rigged([['bat'], ['rat']]);
    expectError(() => g.play('p0', top(g, 'p0'), 'p0', 'bat'), 'INVALID_TARGET');
    expectError(() => g.play('p0', top(g, 'p0'), 'ghost', 'bat'), 'INVALID_TARGET');
    expect(g.seat('p0').hand).toHaveLength(1);
  });

  it('moves the card out of the hand and hands the decision to the target', () => {
    const g = rigged([['bat', 'fly'], ['rat']]);
    g.play('p0', top(g, 'p0'), 'p1', 'toad');
    expect(g.seat('p0').hand).toHaveLength(1);
    expect(g.phase).toBe('responding');
    expect(g.actorId).toBe('p1');
    expect(g.offer!.claim).toBe('toad');
    expectError(() => g.play('p0', top(g, 'p0'), 'p1', 'bat'), 'NOT_YOUR_TURN');
  });
});

describe('looking and passing', () => {
  const start = () => {
    const g = rigged([['bat', 'bat'], ['rat', 'rat'], ['fly', 'fly'], ['toad', 'toad']]);
    g.play('p0', top(g, 'p0'), 'p1', 'bat');
    return g;
  };

  it('shows the card to the target only', () => {
    const g = start();
    expectError(() => g.peek('p2'), 'NOT_YOUR_TURN');
    expectError(() => g.peek('p0'), 'NOT_YOUR_TURN');
    expect(g.peek('p1').creature).toBe('bat');
  });

  it('refuses a second look at the same card', () => {
    const g = start();
    g.peek('p1');
    expectError(() => g.peek('p1'), 'ALREADY_INSPECTED');
  });

  it('commits whoever looked to passing', () => {
    const g = start();
    g.peek('p1');
    expectError(() => g.guess('p1', true), 'MUST_PASS');
  });

  it('refuses to pass before looking', () => {
    expectError(() => start().pass('p1', 'p2', 'bat'), 'WRONG_PHASE');
  });

  it('allows the same claim or a new one', () => {
    const g = start();
    g.peek('p1');
    g.pass('p1', 'p2', 'bat');
    expect(g.offer!.claim).toBe('bat');
    g.peek('p2');
    g.pass('p2', 'p3', 'spider');
    expect(g.offer!.claim).toBe('spider');
    expect(g.offer!.fromId).toBe('p2');
  });

  it('refuses to pass to anyone who has seen the card', () => {
    const g = start();
    g.peek('p1');
    expectError(() => g.pass('p1', 'p0', 'bat'), 'TARGET_HAS_SEEN');
    g.pass('p1', 'p2', 'bat');
    g.peek('p2');
    expectError(() => g.pass('p2', 'p1', 'bat'), 'TARGET_HAS_SEEN');
    expect(g.passTargets()).toEqual(['p3']);
  });

  it('forces the last player to guess', () => {
    const g = start();
    g.peek('p1'); g.pass('p1', 'p2', 'bat');
    g.peek('p2'); g.pass('p2', 'p3', 'bat');
    expect(g.passTargets()).toEqual([]);
    expectError(() => g.peek('p3'), 'NO_PASS_TARGET');
    g.guess('p3', true);
    expect(g.round).toBe(2);
  });

  it('never allows a pass with 2 players', () => {
    const g = rigged([['bat', 'bat'], ['rat']]);
    g.play('p0', top(g, 'p0'), 'p1', 'bat');
    expectError(() => g.peek('p1'), 'NO_PASS_TARGET');
  });
});

describe('guessing', () => {
  it.each([
    { claim: 'bat', guess: true, correct: true, receiver: 'p0' },
    { claim: 'bat', guess: false, correct: false, receiver: 'p1' },
    { claim: 'fly', guess: true, correct: false, receiver: 'p1' },
    { claim: 'fly', guess: false, correct: true, receiver: 'p0' },
  ] as const)('a bat claimed as $claim, guess $guess: goes to $receiver, who starts next', ({ claim, guess, correct, receiver }) => {
    const g = rigged([['bat', 'bat'], ['rat', 'rat'], ['fly', 'fly']]);
    g.play('p0', top(g, 'p0'), 'p1', claim);
    const reveal = g.guess('p1', guess);
    expect(reveal).toMatchObject({ correct, receiverId: receiver, card: { creature: 'bat' } });
    expect(g.seat(receiver).collected.map((c) => c.creature)).toEqual(['bat']);
    expect(g.actorId).toBe(receiver);
    expect(g.phase).toBe('choosing');
    expect(g.round).toBe(2);
  });

  it('only lets the target guess', () => {
    const g = rigged([['bat', 'bat'], ['rat'], ['fly']]);
    g.play('p0', top(g, 'p0'), 'p1', 'bat');
    expectError(() => g.guess('p0', true), 'NOT_YOUR_TURN');
    expectError(() => g.guess('p2', true), 'NOT_YOUR_TURN');
  });

  it('gives the card back to whoever passed it last, not to the first sender', () => {
    const g = rigged([['bat', 'bat'], ['rat', 'rat'], ['fly', 'fly']]);
    g.play('p0', top(g, 'p0'), 'p1', 'bat');
    g.peek('p1'); g.pass('p1', 'p2', 'rat');
    expect(g.guess('p2', false).receiverId).toBe('p1');
  });
});

describe('losing', () => {
  it('ends when someone collects four of one creature', () => {
    const g = rigged([['bat', 'fly'], ['rat']], [[], ['bat', 'bat', 'bat']]);
    g.play('p0', top(g, 'p0'), 'p1', 'bat');
    g.guess('p1', false);
    expect(g.result).toEqual({ loserId: 'p1', reason: 'fourOfAKind', creature: 'bat' });
    expect(g.phase).toBe('ended');
    expect(g.actorId).toBeNull();
    expectError(() => g.play('p0', top(g, 'p0'), 'p1', 'bat'), 'WRONG_PHASE');
  });

  it('does not end on four different cards or on three of a kind', () => {
    const g = rigged([['bat', 'fly'], ['rat']], [[], ['bat', 'bat', 'fly', 'toad', 'rat']]);
    g.play('p0', top(g, 'p0'), 'p1', 'bat');
    g.guess('p1', false);
    expect(g.result).toBeNull();
  });

  it('ends when the player who must start has no cards left', () => {
    const g = rigged([['bat'], ['rat', 'rat']]);
    g.play('p0', top(g, 'p0'), 'p1', 'bat');
    g.guess('p1', true);
    expect(g.result).toEqual({ loserId: 'p0', reason: 'emptyHand' });
  });

  it('does not punish an empty hand while someone else starts', () => {
    const g = rigged([['bat'], ['rat', 'rat']]);
    g.play('p0', top(g, 'p0'), 'p1', 'bat');
    g.guess('p1', false);
    expect(g.result).toBeNull();
    expect(g.actorId).toBe('p1');
  });

  it('names a player who is gone for good as the loser, without showing the card', () => {
    const g = rigged([['bat', 'bat'], ['rat'], ['fly']]);
    g.play('p0', top(g, 'p0'), 'p1', 'bat');
    g.forfeit('p1');
    expect(g.result).toEqual({ loserId: 'p1', reason: 'forfeit' });
    expect(g.lastReveal).toBeNull();
  });
});

it.each([2, 3, 4, 5, 6, 7, 8])('random legal play with %i players always ends and never loses a card', (n) => {
  for (let run = 0; run < 100; run++) {
    const g = new GameEngine(ids(n));
    const pick = <T,>(xs: T[]) => xs[Math.floor(Math.random() * xs.length)]!;
    for (let step = 0; g.phase !== 'ended'; step++) {
      expect(step).toBeLessThan(1000);
      const me = g.actorId!;
      if (g.phase === 'choosing') g.play(me, pick(g.seat(me).hand).id, pick(ids(n).filter((p) => p !== me)), pick([...CREATURES]));
      else if (g.phase === 'passing') g.pass(me, pick(g.passTargets()), pick([...CREATURES]));
      else if (g.passTargets().length && Math.random() < 0.4) g.peek(me);
      else g.guess(me, Math.random() < 0.5);
      const held = g.seats.flatMap((s) => [...s.hand, ...s.collected]).length + (g.offer ? 1 : 0);
      expect(held).toBe(64);
    }
    expect(g.result!.loserId).toBeTruthy();
  }
});
