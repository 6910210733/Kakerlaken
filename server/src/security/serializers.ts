import type { PlayerId, PrivateGame, PublicGame, PublicRoom, RoomSummary } from '@kakerlaken/shared';
import type { Game, Room, Store } from '../storage/store.ts';

export function publicRoom(store: Store, room: Room): PublicRoom {
  return {
    code: room.code,
    status: room.status,
    isPublic: room.isPublic,
    maxPlayers: room.maxPlayers,
    hostId: room.hostId,
    players: room.playerIds.map((id) => {
      const p = store.players.get(id)!;
      return { id, name: p.name, avatar: p.avatar, ready: p.ready, connected: p.socketId !== null };
    }),
  };
}

export function roomSummary(store: Store, room: Room): RoomSummary {
  return {
    code: room.code,
    hostName: store.players.get(room.hostId)!.name,
    playerCount: room.playerIds.length,
    maxPlayers: room.maxPlayers,
  };
}

/**
 * What everyone may know. Built field by field, never by copying engine state, so a new
 * engine field stays private until someone adds it here on purpose.
 */
export function publicGame(store: Store, room: Room, game: Game, now = Date.now()): PublicGame {
  const { engine } = game;
  const { offer } = engine;
  return {
    id: game.id,
    round: engine.round,
    phase: engine.phase,
    actorId: engine.actorId,
    seats: engine.seats.map((seat) => ({
      playerId: seat.playerId,
      ...game.names.get(seat.playerId)!,
      connected: room.playerIds.includes(seat.playerId) && store.players.get(seat.playerId)?.socketId != null,
      handCount: seat.hand.length,
      collected: [...seat.collected],
    })),
    offer: offer && {
      id: `${game.id}:${engine.round}:${offer.moves}`,
      fromId: offer.fromId,
      toId: offer.toId,
      claim: offer.claim,
      seenBy: [...offer.seenBy],
      passTargets: engine.passTargets(),
    },
    lastReveal: engine.lastReveal,
    result: engine.result,
    log: game.log.slice(-100),
    pause: game.pause && { playerId: game.pause.playerId, msLeft: Math.max(0, game.pause.until - now) },
  };
}

/** What only `playerId` may know. */
export function privateGame(game: Game, playerId: PlayerId): PrivateGame {
  const { engine } = game;
  const maySeeOffer = engine.phase === 'passing' && engine.offer?.toId === playerId;
  return { hand: [...engine.seat(playerId).hand], peek: maySeeOffer ? engine.offer!.card : null };
}
