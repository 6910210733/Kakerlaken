import type { Creature } from '../constants/index.ts';
import type {
  Card, GameResult, GameView, PlayerId, PublicPlayer, PublicRoom, Reveal, RoomSummary,
} from '../types/index.ts';

export type ErrorCode =
  | 'INVALID_PAYLOAD' | 'RATE_LIMITED' | 'DUPLICATE_ACTION' | 'SERVER_ERROR'
  | 'ROOM_NOT_FOUND' | 'ROOM_FULL' | 'ROOM_IN_PROGRESS' | 'NAME_TAKEN' | 'ALREADY_IN_ROOM' | 'NOT_IN_ROOM'
  | 'NOT_HOST' | 'NOT_ENOUGH_PLAYERS' | 'NOT_ALL_READY' | 'PLAYER_NOT_FOUND'
  | 'NO_GAME' | 'NOT_YOUR_TURN' | 'WRONG_PHASE' | 'CARD_NOT_IN_HAND' | 'INVALID_TARGET'
  | 'TARGET_HAS_SEEN' | 'NO_PASS_TARGET' | 'MUST_PASS' | 'ALREADY_INSPECTED';

export type Ack<T = null> = (response: { ok: true; data: T } | { ok: false; error: ErrorCode }) => void;

/** Unique per attempt. The server refuses an id it has already handled. */
export interface Action { actionId: string }

export interface Identity { name: string; avatar: number }

export interface SessionInfo {
  playerId: PlayerId;
  /** Secret. Only ever sent to its owner. */
  token: string;
  /** The room this player already sits in, if the server recognised the token. */
  roomCode: string | null;
}

export interface ClientToServerEvents {
  'room:create': (p: Action & Identity & { maxPlayers: number; isPublic: boolean }, ack: Ack<PublicRoom>) => void;
  'room:join': (p: Action & Identity & { code: string }, ack: Ack<PublicRoom>) => void;
  /** Join an open public room, or open a new one. */
  'room:quickPlay': (p: Action & Identity, ack: Ack<PublicRoom>) => void;
  'room:check': (p: { code: string }, ack: Ack<RoomSummary>) => void;
  'room:list': (p: Record<string, never>, ack: Ack<RoomSummary[]>) => void;
  'room:leave': (p: Action, ack: Ack) => void;
  'room:ready': (p: Action & { ready: boolean }, ack: Ack) => void;
  'room:kick': (p: Action & { playerId: PlayerId }, ack: Ack) => void;
  'game:start': (p: Action, ack: Ack) => void;
  'card:play': (p: Action & { cardId: string; targetId: PlayerId; claim: Creature }, ack: Ack) => void;
  'card:peek': (p: Action, ack: Ack) => void;
  'card:pass': (p: Action & { targetId: PlayerId; claim: Creature }, ack: Ack) => void;
  'card:guess': (p: Action & { guess: boolean }, ack: Ack) => void;
}

export interface CardMove { offerId: string; fromId: PlayerId; toId: PlayerId; claim: Creature }

export interface ServerToClientEvents {
  /** First message on every connection. */
  'session:ready': (s: SessionInfo) => void;
  'server:online': (p: { count: number }) => void;

  'room:playerJoined': (p: { player: PublicPlayer }) => void;
  'room:playerLeft': (p: { playerId: PlayerId; name: string; reason: 'left' | 'kicked' | 'timeout' }) => void;
  'room:updated': (room: PublicRoom) => void;

  'game:started': (p: { gameId: string; firstPlayerId: PlayerId }) => void;
  /** Sent separately to each player: the private part is theirs alone. */
  'game:state': (view: GameView) => void;
  'game:turnChanged': (p: { playerId: PlayerId; round: number }) => void;
  'game:ended': (p: GameResult) => void;

  'card:played': (p: CardMove) => void;
  'card:passed': (p: CardMove) => void;
  /** Only to the player who is allowed to look. */
  'card:peekResult': (p: { card: Card }) => void;
  'card:revealed': (p: Reveal) => void;
  'card:collected': (p: { playerId: PlayerId; card: Card }) => void;

  /** This socket no longer holds a seat. */
  'player:disconnect': (p: { reason: 'replaced' | 'kicked' | 'expired' }) => void;
  /** This socket got its old seat back. */
  'player:reconnect': (p: { room: PublicRoom; game: GameView | null }) => void;
  'player:connectionChanged': (p: { playerId: PlayerId; connected: boolean }) => void;
}

/** Socket.IO `auth` payload. */
export interface HandshakeAuth {
  /** Token of this very tab. Takes over from an older connection. */
  token?: string;
  /** Last token used in this browser. Only honoured if that player is offline. */
  lastToken?: string;
}
