import { randomInt } from 'node:crypto';
import { MAX_PLAYERS, ROOM_CODE_ALPHABET, ROOM_CODE_LENGTH, type Identity, type PlayerId } from '@kakerlaken/shared';
import { GameError } from '../engine/GameEngine.ts';
import type { Player, Room, Store } from '../storage/store.ts';

const nameKey = (name: string) => name.normalize('NFKC').toLocaleLowerCase();

export class RoomManager {
  private readonly store: Store;
  constructor(store: Store) {
    this.store = store;
  }

  create(host: Player, who: Identity, maxPlayers: number, isPublic: boolean): Room {
    this.requireFree(host);
    const room: Room = {
      code: this.newCode(), status: 'lobby', isPublic, maxPlayers, hostId: host.id, playerIds: [], game: null,
    };
    this.store.rooms.set(room.code, room);
    this.seat(room, host, who);
    return room;
  }

  join(player: Player, who: Identity, code: string): Room {
    this.requireFree(player);
    const room = this.requireOpen(code);
    if (this.nameTaken(room, who.name)) throw new GameError('NAME_TAKEN');
    this.seat(room, player, who);
    return room;
  }

  quickPlay(player: Player, who: Identity): Room {
    this.requireFree(player);
    const open = this.publicRooms().find((room) => !this.nameTaken(room, who.name));
    if (!open) return this.create(player, who, MAX_PLAYERS, true);
    this.seat(open, player, who);
    return open;
  }

  /** Fullest first, so tables fill up instead of spreading out. */
  publicRooms(): Room[] {
    return [...this.store.rooms.values()]
      .filter((r) => r.isPublic && r.status !== 'playing' && r.playerIds.length < r.maxPlayers)
      .sort((a, b) => b.playerIds.length - a.playerIds.length);
  }

  /** The room, if a new player could join it. */
  requireOpen(code: string): Room {
    const room = this.store.rooms.get(code);
    if (!room) throw new GameError('ROOM_NOT_FOUND');
    if (room.status === 'playing') throw new GameError('ROOM_IN_PROGRESS');
    if (room.playerIds.length >= room.maxPlayers) throw new GameError('ROOM_FULL');
    return room;
  }

  roomOf(player: Player): Room {
    const room = player.roomCode && this.store.rooms.get(player.roomCode);
    if (!room) throw new GameError('NOT_IN_ROOM');
    return room;
  }

  requireHost(player: Player): Room {
    const room = this.roomOf(player);
    if (room.hostId !== player.id) throw new GameError('NOT_HOST');
    return room;
  }

  /** Frees the seat, hands the host role on, and deletes the room once it is empty. */
  remove(room: Room, playerId: PlayerId): void {
    room.playerIds = room.playerIds.filter((id) => id !== playerId);
    const player = this.store.players.get(playerId);
    if (player) Object.assign(player, { roomCode: null, ready: false });
    if (room.playerIds.length === 0) this.store.rooms.delete(room.code);
    else if (room.hostId === playerId) {
      room.hostId = room.playerIds.find((id) => this.store.players.get(id)!.socketId !== null) ?? room.playerIds[0]!;
    }
  }

  private seat(room: Room, player: Player, who: Identity): void {
    Object.assign(player, { name: who.name, avatar: who.avatar, ready: false, roomCode: room.code });
    room.playerIds.push(player.id);
  }

  private requireFree(player: Player): void {
    if (player.roomCode !== null) throw new GameError('ALREADY_IN_ROOM');
  }

  private nameTaken(room: Room, name: string): boolean {
    return room.playerIds.some((id) => nameKey(this.store.players.get(id)!.name) === nameKey(name));
  }

  private newCode(): string {
    for (;;) {
      const code = Array.from({ length: ROOM_CODE_LENGTH }, () => ROOM_CODE_ALPHABET[randomInt(ROOM_CODE_ALPHABET.length)]).join('');
      if (!this.store.rooms.has(code)) return code;
    }
  }
}
