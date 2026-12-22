import {
  LOSING_SET, MAX_PLAYERS, MIN_PLAYERS,
  type Card, type Creature, type ErrorCode, type GamePhase, type GameResult, type PlayerId, type Reveal,
} from '@kakerlaken/shared';
import { createDeck, deal, secureRandom, shuffle, type RandomInt } from './deck.ts';

export class GameError extends Error {
  constructor(readonly code: ErrorCode) {
    super(code);
  }
}

export interface Seat {
  playerId: PlayerId;
  hand: Card[];
  collected: Card[];
}

interface Offer {
  card: Card;
  fromId: PlayerId;
  toId: PlayerId;
  claim: Creature;
  /** Players who know the card: whoever played it, then everyone who looked. */
  seenBy: PlayerId[];
  moves: number;
}

/** The rules, and nothing else: no sockets, no rooms, no timers. Every illegal move throws a GameError. */
export class GameEngine {
  readonly seats: Seat[];
  round = 1;
  phase: GamePhase = 'choosing';
  offer: Offer | null = null;
  lastReveal: Reveal | null = null;
  result: GameResult | null = null;
  private activeId: PlayerId;

  constructor(playerIds: PlayerId[], random: RandomInt = secureRandom) {
    if (playerIds.length < MIN_PLAYERS || playerIds.length > MAX_PLAYERS) throw new GameError('NOT_ENOUGH_PLAYERS');
    const first = random(playerIds.length);
    const hands = deal(shuffle(createDeck(), random), playerIds.length, first);
    this.seats = playerIds.map((playerId, i) => ({ playerId, hand: hands[i]!, collected: [] }));
    this.activeId = playerIds[first]!;
  }

  /** Whoever has to act now. */
  get actorId(): PlayerId | null {
    if (this.phase === 'ended') return null;
    return this.offer ? this.offer.toId : this.activeId;
  }

  seat(playerId: PlayerId): Seat {
    const seat = this.seats.find((s) => s.playerId === playerId);
    if (!seat) throw new GameError('PLAYER_NOT_FOUND');
    return seat;
  }

  /** Players the current holder may still pass to. The holder never counts as a target. */
  passTargets(): PlayerId[] {
    const { offer } = this;
    if (!offer) return [];
    return this.seats.map((s) => s.playerId).filter((id) => id !== offer.toId && !offer.seenBy.includes(id));
  }

  play(playerId: PlayerId, cardId: string, targetId: PlayerId, claim: Creature): void {
    this.requireActor(playerId, 'choosing');
    const { hand } = this.seat(playerId);
    const index = hand.findIndex((c) => c.id === cardId);
    if (index < 0) throw new GameError('CARD_NOT_IN_HAND');
    this.requireTarget(playerId, targetId);

    const [card] = hand.splice(index, 1);
    this.offer = { card: card!, fromId: playerId, toId: targetId, claim, seenBy: [playerId], moves: 0 };
    this.phase = 'responding';
  }

  /** Looking is a commitment to pass. */
  peek(playerId: PlayerId): Card {
    if (this.phase === 'passing' && this.offer?.toId === playerId) throw new GameError('ALREADY_INSPECTED');
    this.requireActor(playerId, 'responding');
    if (this.passTargets().length === 0) throw new GameError('NO_PASS_TARGET');
    this.offer!.seenBy.push(playerId);
    this.phase = 'passing';
    return this.offer!.card;
  }

  /** Only after looking. The new claim is free: repeat it or change it. */
  pass(playerId: PlayerId, targetId: PlayerId, claim: Creature): void {
    this.requireActor(playerId, 'passing');
    this.requireTarget(playerId, targetId);
    const offer = this.offer!;
    if (offer.seenBy.includes(targetId)) throw new GameError('TARGET_HAS_SEEN');
    this.offer = { ...offer, fromId: playerId, toId: targetId, claim, moves: offer.moves + 1 };
    this.phase = 'responding';
  }

  /** `guess` true means "I believe the claim". */
  guess(playerId: PlayerId, guess: boolean): Reveal {
    if (this.phase === 'passing' && this.offer?.toId === playerId) throw new GameError('MUST_PASS');
    this.requireActor(playerId, 'responding');
    const { card, fromId, toId, claim } = this.offer!;
    const correct = (card.creature === claim) === guess;
    const receiverId = correct ? fromId : toId;
    const receiver = this.seat(receiverId);
    receiver.collected.push(card);
    this.offer = null;
    this.lastReveal = { card, fromId, toId, claim, guess, correct, receiverId };

    if (receiver.collected.filter((c) => c.creature === card.creature).length >= LOSING_SET) {
      this.end({ loserId: receiverId, reason: 'fourOfAKind', creature: card.creature });
    } else {
      this.startRound(receiverId);
    }
    return this.lastReveal;
  }

  /** Not a table rule: how the server closes a game when a player is gone for good. */
  forfeit(playerId: PlayerId): void {
    if (this.phase === 'ended') return;
    this.seat(playerId);
    this.end({ loserId: playerId, reason: 'forfeit' });
  }

  private startRound(playerId: PlayerId): void {
    this.round++;
    this.activeId = playerId;
    this.phase = 'choosing';
    if (this.seat(playerId).hand.length === 0) this.end({ loserId: playerId, reason: 'emptyHand' });
  }

  private end(result: GameResult): void {
    this.result = result;
    this.offer = null;
    this.phase = 'ended';
  }

  private requireActor(playerId: PlayerId, phase: GamePhase): void {
    this.seat(playerId);
    if (this.phase === 'ended') throw new GameError('WRONG_PHASE');
    if (this.actorId !== playerId) throw new GameError('NOT_YOUR_TURN');
    if (this.phase !== phase) throw new GameError('WRONG_PHASE');
  }

  private requireTarget(playerId: PlayerId, targetId: PlayerId): void {
    if (targetId === playerId || !this.seats.some((s) => s.playerId === targetId)) throw new GameError('INVALID_TARGET');
  }
}
