import type { Creature } from '../constants/index.ts';

export type PlayerId = string;

export interface Card {
  /** Random per game, so an id never hints at the creature. */
  id: string;
  creature: Creature;
}

// ---------- Room ----------

export type RoomStatus = 'lobby' | 'playing' | 'finished';

export interface PublicPlayer {
  id: PlayerId;
  name: string;
  avatar: number;
  ready: boolean;
  connected: boolean;
}

export interface PublicRoom {
  code: string;
  status: RoomStatus;
  isPublic: boolean;
  maxPlayers: number;
  hostId: PlayerId;
  players: PublicPlayer[];
}

export interface RoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
}

// ---------- Game: visible to everyone in the room ----------

/**
 * choosing   the active player picks a card, a target and a claim
 * responding the target decides: true, false, or look and pass
 * passing    the target has looked and must now pass
 * ended      someone lost
 */
export type GamePhase = 'choosing' | 'responding' | 'passing' | 'ended';

export interface PublicSeat {
  playerId: PlayerId;
  name: string;
  avatar: number;
  connected: boolean;
  handCount: number;
  collected: Card[];
}

export interface PublicOffer {
  /** Changes each time the card moves. Never the real card id. */
  id: string;
  fromId: PlayerId;
  toId: PlayerId;
  claim: Creature;
  /** Everyone who already knows this card. */
  seenBy: PlayerId[];
  /** Who the current holder may still pass to. Empty means they must guess. */
  passTargets: PlayerId[];
}

export interface Reveal {
  card: Card;
  fromId: PlayerId;
  toId: PlayerId;
  claim: Creature;
  guess: boolean;
  correct: boolean;
  /** Who keeps the card, and starts the next round. */
  receiverId: PlayerId;
}

export type LossReason = 'fourOfAKind' | 'emptyHand' | 'forfeit';

export interface GameResult {
  loserId: PlayerId;
  reason: LossReason;
  creature?: Creature;
}

export type LogEntry = { id: number } & (
  | { type: 'started'; playerId: PlayerId }
  | { type: 'sent'; fromId: PlayerId; toId: PlayerId; claim: Creature }
  | { type: 'inspected'; playerId: PlayerId }
  | { type: 'passed'; fromId: PlayerId; toId: PlayerId; claim: Creature }
  | { type: 'guessed'; playerId: PlayerId; guess: boolean }
  | { type: 'revealed'; creature: Creature; correct: boolean }
  | { type: 'collected'; playerId: PlayerId; creature: Creature }
  | { type: 'ended'; result: GameResult }
);

export interface PublicGame {
  id: string;
  round: number;
  phase: GamePhase;
  /** Whoever has to act now, or null when the game is over. */
  actorId: PlayerId | null;
  seats: PublicSeat[];
  offer: PublicOffer | null;
  lastReveal: Reveal | null;
  result: GameResult | null;
  log: LogEntry[];
  /** Set while the table waits for a disconnected player. */
  pause: { playerId: PlayerId; msLeft: number } | null;
}

// ---------- Game: visible to one player only ----------

export interface PrivateGame {
  hand: Card[];
  /** The card this player is allowed to look at right now. */
  peek: Card | null;
}

export interface GameView {
  public: PublicGame;
  private: PrivateGame;
}
