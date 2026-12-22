import type { Server as HttpServer } from 'node:http';
import type { ClientToServerEvents, ErrorCode, PlayerId, ServerToClientEvents } from '@kakerlaken/shared';
import { Server, type Socket } from 'socket.io';
import type { Config } from '../config.ts';
import { GameError } from '../engine/GameEngine.ts';
import { GameManager } from '../rooms/GameManager.ts';
import { PlayerManager } from '../rooms/PlayerManager.ts';
import { RoomManager } from '../rooms/RoomManager.ts';
import { RateLimiter } from '../security/rateLimiter.ts';
import { handshakeSchema, schemas, type EventName, type Payload } from '../security/schemas.ts';
import { privateGame, publicGame, publicRoom, roomSummary } from '../security/serializers.ts';
import { Store, type Player, type Room, type Session } from '../storage/store.ts';

type GameSocket = Socket<ClientToServerEvents, ServerToClientEvents>;
type Handlers = { [E in EventName]: (player: Player, payload: Payload<E>, socket: GameSocket) => unknown };

/** Connects sockets to the managers. Every decision is theirs; this class validates input and broadcasts results. */
export class GameServer {
  readonly store = new Store();
  readonly io: Server<ClientToServerEvents, ServerToClientEvents>;
  private readonly config: Config;
  private readonly players = new PlayerManager(this.store);
  private readonly rooms = new RoomManager(this.store);
  private readonly games = new GameManager(this.store);
  private readonly connectionLimit = new RateLimiter(60, 1);
  private readonly eventLimit = new RateLimiter(20, 8);
  /** Opening rooms and trying codes, per address: a table of 8 fits easily, guessing codes does not. */
  private readonly roomLimit = new RateLimiter(40, 0.5);
  private readonly clock: NodeJS.Timeout;
  private announcedOnline = 0;

  constructor(http: HttpServer, config: Config) {
    this.config = config;
    this.io = new Server(http, { maxHttpBufferSize: 10_000, serveClient: false });
    this.io.use((socket, next) =>
      this.connectionLimit.take(this.address(socket)) ? next() : next(new Error('RATE_LIMITED')));
    this.io.on('connection', (socket) => this.connect(socket));
    this.clock = setInterval(() => this.tick(), 1000);
    this.clock.unref();
  }

  async close(): Promise<void> {
    clearInterval(this.clock);
    await this.io.close();
  }

  /** The only timer: every deadline is checked here once a second, so there are no per-player timers to leak. */
  tick(now = Date.now()): void {
    for (const room of [...this.store.rooms.values()]) {
      if (room.status === 'playing') this.enforceGameDeadlines(room, now);
      else {
        for (const id of [...room.playerIds]) if (this.offlineFor(id, now) >= this.config.lobbyHoldMs) this.removeFrom(room, id, 'timeout');
      }
    }
    this.players.sweep(now, this.config.lobbyHoldMs);
    for (const limiter of [this.connectionLimit, this.eventLimit, this.roomLimit]) limiter.sweep(now);
    this.announceOnline();
  }

  // ---------- Connections ----------

  private connect(socket: GameSocket): void {
    const auth = handshakeSchema.parse(socket.handshake.auth);
    const { session, player } = this.players.open(auth.token, auth.lastToken);

    const oldSocketId = player.socketId;
    player.socketId = socket.id;
    if (oldSocketId) {
      const old = this.io.sockets.sockets.get(oldSocketId);
      old?.emit('player:disconnect', { reason: 'replaced' });
      old?.disconnect(true);
    }

    socket.emit('session:ready', { playerId: player.id, token: session.token, roomCode: player.roomCode });
    socket.emit('server:online', { count: this.io.of('/').sockets.size });
    for (const event of Object.keys(schemas) as EventName[]) this.listen(socket, session, player, event);
    socket.on('disconnect', () => this.disconnect(socket, player));

    const room = player.roomCode && this.store.rooms.get(player.roomCode);
    if (room) {
      void socket.join(room.code);
      socket.emit('player:reconnect', { room: publicRoom(this.store, room), game: this.viewFor(room, player.id) });
      this.io.to(room.code).emit('player:connectionChanged', { playerId: player.id, connected: true });
      this.sync(room);
    }
  }

  private disconnect(socket: GameSocket, player: Player): void {
    if (player.socketId !== socket.id) return; // a newer connection already took over
    player.socketId = null;
    player.offlineSince = Date.now();
    const room = player.roomCode && this.store.rooms.get(player.roomCode);
    if (!room) return;
    this.io.to(room.code).emit('player:connectionChanged', { playerId: player.id, connected: false });
    this.sync(room);
  }

  private listen<E extends EventName>(socket: GameSocket, session: Session, player: Player, event: E): void {
    const handle = this.handlers[event] as (p: Player, payload: Payload<E>, s: GameSocket) => unknown;
    const receive = (raw: unknown, ack: unknown) => {
      const reply = typeof ack === 'function' ? (ack as (r: unknown) => void) : () => {};
      const fail = (error: ErrorCode) => reply({ ok: false, error });
      if (player.socketId !== socket.id) return;
      if (!this.eventLimit.take(player.id)) return fail('RATE_LIMITED');
      const parsed = schemas[event].safeParse(raw);
      if (!parsed.success) return fail('INVALID_PAYLOAD');
      const payload = parsed.data as Payload<E>;
      if ('actionId' in payload && !this.players.claimAction(session, payload.actionId)) return fail('DUPLICATE_ACTION');
      try {
        reply({ ok: true, data: handle(player, payload, socket) ?? null });
      } catch (error) {
        if (error instanceof GameError) return fail(error.code);
        console.error(`${event} failed`, error);
        fail('SERVER_ERROR');
      }
    };
    socket.on(event as string as 'room:list', receive as never);
  }

  // ---------- Events ----------

  private readonly handlers: Handlers = {
    'room:create': (player, p, socket) => {
      this.limitRooms(socket);
      return this.enter(socket, player, this.rooms.create(player, p, p.maxPlayers, p.isPublic));
    },
    'room:join': (player, p, socket) => {
      this.limitRooms(socket);
      return this.enter(socket, player, this.rooms.join(player, p, p.code));
    },
    'room:quickPlay': (player, p, socket) => {
      this.limitRooms(socket);
      return this.enter(socket, player, this.rooms.quickPlay(player, p));
    },
    'room:check': (_player, p, socket) => {
      this.limitRooms(socket);
      return roomSummary(this.store, this.rooms.requireOpen(p.code));
    },
    'room:list': () => this.rooms.publicRooms().slice(0, 20).map((room) => roomSummary(this.store, room)),
    'room:leave': (player) => this.removeFrom(this.rooms.roomOf(player), player.id, 'left'),
    'room:ready': (player, { ready }) => {
      const room = this.rooms.roomOf(player);
      if (room.status === 'playing') throw new GameError('ROOM_IN_PROGRESS');
      player.ready = ready;
      this.sync(room);
    },
    'room:kick': (player, { playerId }) => {
      const room = this.rooms.requireHost(player);
      if (room.status === 'playing') throw new GameError('ROOM_IN_PROGRESS');
      if (playerId === player.id || !room.playerIds.includes(playerId)) throw new GameError('PLAYER_NOT_FOUND');
      this.removeFrom(room, playerId, 'kicked');
    },
    'game:start': (player) => {
      const room = this.rooms.requireHost(player);
      const game = this.games.start(room);
      const firstPlayerId = game.engine.actorId!;
      this.io.to(room.code).emit('game:started', { gameId: game.id, firstPlayerId });
      this.io.to(room.code).emit('game:turnChanged', { playerId: firstPlayerId, round: 1 });
      this.sync(room);
    },
    'card:play': (player, { cardId, targetId, claim }) => {
      const room = this.rooms.roomOf(player);
      this.games.play(room, player, cardId, targetId, claim);
      this.announceMove(room, 'card:played');
    },
    'card:peek': (player, _p, socket) => {
      const room = this.rooms.roomOf(player);
      socket.emit('card:peekResult', { card: this.games.peek(room, player) });
      this.sync(room);
    },
    'card:pass': (player, { targetId, claim }) => {
      const room = this.rooms.roomOf(player);
      this.games.pass(room, player, targetId, claim);
      this.announceMove(room, 'card:passed');
    },
    'card:guess': (player, { guess }) => {
      const room = this.rooms.roomOf(player);
      const reveal = this.games.guess(room, player, guess);
      this.io.to(room.code).emit('card:revealed', reveal);
      this.io.to(room.code).emit('card:collected', { playerId: reveal.receiverId, card: reveal.card });
      this.announceTurn(room);
    },
  };

  // ---------- Helpers ----------

  private enter(socket: GameSocket, player: Player, room: Room) {
    void socket.join(room.code);
    const view = publicRoom(this.store, room);
    socket.to(room.code).emit('room:playerJoined', { player: view.players.find((p) => p.id === player.id)! });
    this.sync(room);
    return view;
  }

  private removeFrom(room: Room, playerId: PlayerId, reason: 'left' | 'kicked' | 'timeout'): void {
    const player = this.store.players.get(playerId)!;
    if (room.status === 'playing') {
      this.games.forfeit(room, playerId);
      this.announceTurn(room);
    }
    this.rooms.remove(room, playerId);
    const socket = player.socketId ? this.io.sockets.sockets.get(player.socketId) : undefined;
    void socket?.leave(room.code);
    if (reason === 'kicked') socket?.emit('player:disconnect', { reason: 'kicked' });
    this.io.to(room.code).emit('room:playerLeft', { playerId, name: player.name, reason });
    this.sync(room);
  }

  private enforceGameDeadlines(room: Room, now: number): void {
    const pause = room.game!.pause;
    const gone = pause && now >= pause.until
      ? pause.playerId
      : room.playerIds.find((id) => this.offlineFor(id, now) >= this.config.seatHoldMs);
    if (gone) this.removeFrom(room, gone, 'timeout');
  }

  private offlineFor(id: PlayerId, now: number): number {
    const player = this.store.players.get(id)!;
    return player.socketId === null ? now - player.offlineSince : 0;
  }

  private announceMove(room: Room, event: 'card:played' | 'card:passed'): void {
    const { id, fromId, toId, claim } = publicGame(this.store, room, room.game!).offer!;
    this.io.to(room.code).emit(event, { offerId: id, fromId, toId, claim });
    this.sync(room);
  }

  private announceTurn(room: Room): void {
    const { engine } = room.game!;
    if (engine.result) this.io.to(room.code).emit('game:ended', engine.result);
    else this.io.to(room.code).emit('game:turnChanged', { playerId: engine.actorId!, round: engine.round });
    this.sync(room);
  }

  /** Sends everyone the room, and each player their own view of the game. */
  private sync(room: Room): void {
    this.games.updatePause(room, Date.now(), this.config.turnHoldMs);
    this.io.to(room.code).emit('room:updated', publicRoom(this.store, room));
    for (const id of room.playerIds) {
      const { socketId } = this.store.players.get(id)!;
      const view = socketId && this.viewFor(room, id);
      if (view) this.io.to(socketId).emit('game:state', view);
    }
  }

  private viewFor(room: Room, playerId: PlayerId) {
    const { game } = room;
    if (!game || !game.names.has(playerId)) return null;
    return { public: publicGame(this.store, room, game), private: privateGame(game, playerId) };
  }

  private announceOnline(): void {
    const count = this.io.of('/').sockets.size;
    if (count === this.announcedOnline) return;
    this.announcedOnline = count;
    this.io.emit('server:online', { count });
  }

  private limitRooms(socket: GameSocket): void {
    if (!this.roomLimit.take(this.address(socket))) throw new GameError('RATE_LIMITED');
  }

  private address(socket: Socket): string {
    const forwarded = this.config.trustProxy ? socket.handshake.headers['x-forwarded-for'] : undefined;
    // The last entry is the one our own proxy added; earlier ones can be faked by the visitor.
    return String(forwarded ?? '').split(',').pop()!.trim() || socket.handshake.address;
  }
}
