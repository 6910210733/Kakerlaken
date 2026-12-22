import { randomUUID } from 'node:crypto';
import { MIN_PLAYERS, type Card, type Creature, type LogEntry, type PlayerId, type Reveal } from '@kakerlaken/shared';
import { GameEngine, GameError } from '../engine/GameEngine.ts';
import type { Game, Player, Room, Store } from '../storage/store.ts';

type NewEntry = LogEntry extends infer E ? (E extends LogEntry ? Omit<E, 'id'> : never) : never;

/** Runs one GameEngine per room and writes the public log. The log never says what someone saw. */
export class GameManager {
  private readonly store: Store;
  constructor(store: Store) {
    this.store = store;
  }

  start(room: Room): Game {
    if (room.status === 'playing') throw new GameError('ROOM_IN_PROGRESS');
    if (room.playerIds.length < MIN_PLAYERS) throw new GameError('NOT_ENOUGH_PLAYERS');
    const players = room.playerIds.map((id) => this.store.players.get(id)!);
    if (!players.every((p) => p.ready && p.socketId !== null)) throw new GameError('NOT_ALL_READY');

    const engine = new GameEngine(room.playerIds);
    const game: Game = {
      id: randomUUID().slice(0, 8),
      engine,
      names: new Map(players.map((p) => [p.id, { name: p.name, avatar: p.avatar }])),
      log: [],
      nextLogId: 1,
      pause: null,
    };
    this.write(game, { type: 'started', playerId: engine.actorId! });
    room.game = game;
    room.status = 'playing';
    return game;
  }

  running(room: Room): Game {
    if (!room.game || room.status !== 'playing') throw new GameError('NO_GAME');
    return room.game;
  }

  play(room: Room, player: Player, cardId: string, targetId: PlayerId, claim: Creature): void {
    const game = this.running(room);
    game.engine.play(player.id, cardId, targetId, claim);
    this.write(game, { type: 'sent', fromId: player.id, toId: targetId, claim });
  }

  peek(room: Room, player: Player): Card {
    const game = this.running(room);
    const card = game.engine.peek(player.id);
    this.write(game, { type: 'inspected', playerId: player.id });
    return card;
  }

  pass(room: Room, player: Player, targetId: PlayerId, claim: Creature): void {
    const game = this.running(room);
    game.engine.pass(player.id, targetId, claim);
    this.write(game, { type: 'passed', fromId: player.id, toId: targetId, claim });
  }

  guess(room: Room, player: Player, guess: boolean): Reveal {
    const game = this.running(room);
    const reveal = game.engine.guess(player.id, guess);
    this.write(game, { type: 'guessed', playerId: player.id, guess });
    this.write(game, { type: 'revealed', creature: reveal.card.creature, correct: reveal.correct });
    this.write(game, { type: 'collected', playerId: reveal.receiverId, creature: reveal.card.creature });
    this.closeIfEnded(room, game);
    return reveal;
  }

  forfeit(room: Room, playerId: PlayerId): void {
    const game = this.running(room);
    game.engine.forfeit(playerId);
    this.closeIfEnded(room, game);
  }

  /** Starts, keeps or clears the countdown, depending on whether the player to act is online. */
  updatePause(room: Room, now: number, holdMs: number): void {
    const { game } = room;
    if (!game) return;
    const actorId = game.engine.actorId;
    if (actorId === null || this.store.players.get(actorId)?.socketId != null) game.pause = null;
    else if (game.pause?.playerId !== actorId) game.pause = { playerId: actorId, until: now + holdMs };
  }

  private closeIfEnded(room: Room, game: Game): void {
    if (!game.engine.result) return;
    this.write(game, { type: 'ended', result: game.engine.result });
    room.status = 'finished';
    for (const id of room.playerIds) this.store.players.get(id)!.ready = false;
  }

  private write(game: Game, entry: NewEntry): void {
    game.log.push({ id: game.nextLogId++, ...entry } as LogEntry);
  }
}
