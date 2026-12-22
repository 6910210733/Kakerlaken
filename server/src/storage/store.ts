import type { LogEntry, PlayerId, RoomStatus } from '@kakerlaken/shared';
import type { GameEngine } from '../engine/GameEngine.ts';

export interface Player {
  id: PlayerId;
  name: string;
  avatar: number;
  ready: boolean;
  roomCode: string | null;
  /** The one live connection, or null while offline. */
  socketId: string | null;
  offlineSince: number;
}

export interface Session {
  token: string;
  playerId: PlayerId;
  handledActions: Set<string>;
}

export interface Game {
  id: string;
  engine: GameEngine;
  /** Kept here because a player may leave the room before the game's result is read. */
  names: Map<PlayerId, { name: string; avatar: number }>;
  log: LogEntry[];
  nextLogId: number;
  pause: { playerId: PlayerId; until: number } | null;
}

export interface Room {
  code: string;
  status: RoomStatus;
  isPublic: boolean;
  maxPlayers: number;
  hostId: PlayerId;
  playerIds: PlayerId[];
  game: Game | null;
}

/** All state of the whole application. It lives in RAM: a restart ends every room, game and session. */
export class Store {
  readonly rooms = new Map<string, Room>();
  readonly players = new Map<PlayerId, Player>();
  readonly sessions = new Map<string, Session>();
}
