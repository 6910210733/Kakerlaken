import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type {
  Ack, ClientToServerEvents, ErrorCode, GameView, HandshakeAuth, PublicRoom, ServerToClientEvents, SessionInfo,
} from '@kakerlaken/shared';
import { io, type Socket } from 'socket.io-client';
import { config, type Config } from '../src/config.ts';
import { GameServer } from '../src/socket/GameServer.ts';

export async function startServer(overrides: Partial<Config> = {}) {
  const http = createServer();
  const game = new GameServer(http, { ...config, ...overrides });
  await new Promise<void>((done) => http.listen(0, done));
  const url = `http://localhost:${(http.address() as AddressInfo).port}`;
  return { game, url, close: () => game.close() };
}

type Data<E extends keyof ClientToServerEvents> =
  Parameters<ClientToServerEvents[E]>[1] extends Ack<infer T> ? T : never;

/** A real Socket.IO client that remembers everything the server ever sent it. */
export class TestClient {
  readonly socket: Socket<ServerToClientEvents, ClientToServerEvents>;
  session!: SessionInfo;
  room: PublicRoom | null = null;
  view: GameView | null = null;
  readonly received: { event: string; data: unknown }[] = [];

  private constructor(url: string, auth: HandshakeAuth) {
    this.socket = io(url, { auth, transports: ['websocket'], forceNew: true, reconnection: false });
    this.socket.onAny((event: string, data: unknown) => this.received.push({ event, data }));
    this.socket.on('room:updated', (room) => { this.room = room; });
    this.socket.on('game:state', (view) => { this.view = view; });
  }

  static async connect(url: string, auth: HandshakeAuth = {}): Promise<TestClient> {
    const client = new TestClient(url, auth);
    client.session = await new Promise((done, fail) => {
      client.socket.once('session:ready', done);
      client.socket.once('connect_error', fail);
    });
    return client;
  }

  get id() { return this.session.playerId; }

  /** Sends with a fresh action id unless the payload brings its own. Resolves to data, or throws the error code. */
  async send<E extends keyof ClientToServerEvents>(event: E, payload: Record<string, unknown> = {}): Promise<Data<E>> {
    const withId = event === 'room:list' || event === 'room:check' ? payload : { actionId: randomUUID(), ...payload };
    const res = await (this.socket.timeout(3000) as never as { emitWithAck(e: string, p: unknown): Promise<unknown> })
      .emitWithAck(event, withId) as { ok: true; data: Data<E> } | { ok: false; error: ErrorCode };
    if (!res.ok) throw new Error(res.error);
    return res.data;
  }

  got(event: string) { return this.received.filter((r) => r.event === event); }
}

export async function until(check: () => unknown, what = 'condition'): Promise<void> {
  for (let i = 0; i < 300; i++) {
    if (check()) return;
    await new Promise((r) => setTimeout(r, 10));
  }
  throw new Error(`timed out waiting for ${what}`);
}

/** Opens a room with n connected, ready players. The first is the host. */
export async function readyRoom(url: string, n: number): Promise<TestClient[]> {
  const clients = await Promise.all(Array.from({ length: n }, () => TestClient.connect(url)));
  const room = await clients[0]!.send('room:create', { name: 'Player 0', avatar: 0, maxPlayers: n, isPublic: false });
  for (let i = 1; i < n; i++) await clients[i]!.send('room:join', { name: `Player ${i}`, avatar: i, code: room.code });
  for (const c of clients) await c.send('room:ready', { ready: true });
  return clients;
}

export async function startedGame(url: string, n: number): Promise<TestClient[]> {
  const clients = await readyRoom(url, n);
  await clients[0]!.send('game:start');
  await until(() => clients.every((c) => c.view), 'first state');
  return clients;
}

export const actor = (clients: TestClient[]) => clients.find((c) => c.id === clients[0]!.view!.public.actorId)!;
