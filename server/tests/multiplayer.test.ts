import { randomUUID } from 'node:crypto';
import { CREATURES, type Card } from '@kakerlaken/shared';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { RateLimiter } from '../src/security/rateLimiter.ts';
import { actor, readyRoom, startedGame, startServer, TestClient, until } from './helpers.ts';

let server: Awaited<ReturnType<typeof startServer>>;
let clients: TestClient[] = [];
beforeEach(async () => { server = await startServer(); });
afterEach(async () => {
  clients.forEach((c) => c.socket.disconnect());
  clients = [];
  await server.close();
});
const connect = async (auth = {}) => {
  const c = await TestClient.connect(server.url, auth);
  clients.push(c);
  return c;
};
const pick = <T,>(xs: readonly T[]) => xs[Math.floor(Math.random() * xs.length)]!;
/** Everyone has the state that follows the latest action. */
const settled = (cs: TestClient[]) => {
  const { engine } = server.game.store.rooms.get(cs[0]!.room!.code)!.game!;
  return until(() => cs.every((c) => {
    const p = c.view!.public;
    return p.round === engine.round && p.phase === engine.phase && p.actorId === engine.actorId;
  }), 'matching states');
};
const send = (c: TestClient, targetId: string, claim = 'bat') =>
  c.send('card:play', { cardId: c.view!.private.hand[0]!.id, targetId, claim });

describe.each([2, 3, 4, 5, 6, 7, 8])('%i real clients', (n) => {
  it('play a whole game without anyone learning a hidden card', async () => {
    clients = await startedGame(server.url, n);
    const { engine } = server.game.store.rooms.get(clients[0]!.room!.code)!.game!;
    const deck = new Map<string, Card>(engine.seats.flatMap((s) => s.hand).map((c) => [c.id, c]));
    expect(deck.size).toBe(64);
    expect(clients.reduce((sum, c) => sum + c.view!.private.hand.length, 0)).toBe(64);

    // What each player is entitled to know, tracked independently of the server.
    const allowed = new Map(clients.map((c) => [c.id, new Set(c.view!.private.hand.map((card) => card.id))]));

    /** Checked after every move: a card may turn public later, but must not be known too early. */
    const expectNoLeaks = () => {
      for (const c of clients) {
        const news = JSON.stringify(c.received.splice(0));
        for (const id of deck.keys()) if (!allowed.get(c.id)!.has(id)) expect(news).not.toContain(id);
      }
    };

    for (let step = 0; engine.phase !== 'ended'; step++) {
      expect(step).toBeLessThan(600);
      const me = actor(clients);
      const { public: pub, private: own } = me.view!;
      if (pub.phase === 'choosing') {
        await me.send('card:play', { cardId: pick(own.hand).id, targetId: pick(clients.filter((c) => c !== me)).id, claim: pick(CREATURES) });
      } else if (pub.phase === 'passing') {
        expect(own.peek).toBeTruthy();
        await me.send('card:pass', { targetId: pick(pub.offer!.passTargets), claim: pick(CREATURES) });
      } else if (pub.offer!.passTargets.length > 0 && Math.random() < 0.5) {
        allowed.get(me.id)!.add(engine.offer!.card.id);
        await me.send('card:peek');
      } else {
        const id = engine.offer!.card.id;
        for (const known of allowed.values()) known.add(id);
        await me.send('card:guess', { guess: Math.random() < 0.5 });
      }
      // The limiter allows 8 events a second; bots are faster than people.
      (server.game as unknown as { eventLimit: RateLimiter }).eventLimit = new RateLimiter(20, 8);
      await settled(clients);
      expectNoLeaks();
    }
    for (const c of clients) expect(c.view!.public.result).toEqual(engine.result);
  });
});

describe('rooms', () => {
  const host = { name: 'Morwen', avatar: 1, maxPlayers: 2, isPublic: true };

  it('creates a room with a 6-character code that others can find and join', async () => {
    const [a, b] = [await connect(), await connect()];
    const room = await a.send('room:create', host);
    expect(room.code).toMatch(/^[A-Z2-9]{6}$/);
    expect(await b.send('room:list')).toEqual([{ code: room.code, hostName: 'Morwen', playerCount: 1, maxPlayers: 2 }]);
    await b.send('room:join', { name: 'น้ำแข็ง', avatar: 2, code: room.code.toLowerCase() });
    await until(() => a.room?.players.length === 2);
    expect(a.got('room:playerJoined')).toHaveLength(1);
  });

  it('refuses unknown codes, full rooms, taken names and bad input', async () => {
    const [a, b, c] = [await connect(), await connect(), await connect()];
    const { code } = await a.send('room:create', host);
    await expect(b.send('room:join', { name: 'Bo', avatar: 0, code: 'ZZZZZZ' })).rejects.toThrow('ROOM_NOT_FOUND');
    await expect(b.send('room:join', { name: ' MORWEN ', avatar: 0, code })).rejects.toThrow('NAME_TAKEN');
    await expect(b.send('room:join', { name: '<b>x</b>', avatar: 0, code })).rejects.toThrow('INVALID_PAYLOAD');
    await expect(b.send('room:create', { ...host, maxPlayers: 9 })).rejects.toThrow('INVALID_PAYLOAD');
    await expect(b.send('room:create', { ...host, isAdmin: true })).rejects.toThrow('INVALID_PAYLOAD');
    await b.send('room:join', { name: 'Bo', avatar: 0, code });
    await expect(c.send('room:join', { name: 'Cy', avatar: 0, code })).rejects.toThrow('ROOM_FULL');
    await expect(b.send('room:create', host)).rejects.toThrow('ALREADY_IN_ROOM');
  });

  it('lets only the host start and remove players, and only when all are ready', async () => {
    const [a, b] = [await connect(), await connect()];
    const { code } = await a.send('room:create', host);
    await a.send('room:ready', { ready: true });
    await expect(a.send('game:start')).rejects.toThrow('NOT_ENOUGH_PLAYERS');
    await b.send('room:join', { name: 'Bo', avatar: 0, code });
    await expect(a.send('game:start')).rejects.toThrow('NOT_ALL_READY');
    await expect(b.send('game:start')).rejects.toThrow('NOT_HOST');
    await expect(b.send('room:kick', { playerId: a.id })).rejects.toThrow('NOT_HOST');
    await a.send('room:kick', { playerId: b.id });
    await until(() => b.got('player:disconnect').length === 1);
    expect(a.room!.players).toHaveLength(1);
    await expect(b.send('room:ready', { ready: true })).rejects.toThrow('NOT_IN_ROOM');
  });

  it('hands the host role on, and deletes empty rooms', async () => {
    const [a, b] = [await connect(), await connect()];
    const { code } = await a.send('room:create', host);
    await b.send('room:join', { name: 'Bo', avatar: 0, code });
    await a.send('room:leave');
    await until(() => b.room?.hostId === b.id);
    await b.send('room:leave');
    expect(server.game.store.rooms.size).toBe(0);
  });

  it('quick play fills an open public table before opening a new one', async () => {
    const [a, b, c] = [await connect(), await connect(), await connect()];
    const room = await a.send('room:create', host);
    expect((await b.send('room:quickPlay', { name: 'Bo', avatar: 0 })).code).toBe(room.code);
    expect((await c.send('room:quickPlay', { name: 'Cy', avatar: 0 })).code).not.toBe(room.code);
  });

  it('can play again in the same room', async () => {
    clients = await startedGame(server.url, 3);
    await clients[2]!.send('room:leave');
    await until(() => clients[0]!.room!.status === 'finished');
    for (const c of clients.slice(0, 2)) await c.send('room:ready', { ready: true });
    await clients[0]!.send('game:start');
    await until(() => clients[1]!.view!.public.seats.length === 2);
    expect(clients[1]!.view!.private.hand).toHaveLength(32);
  });
});

describe('protection', () => {
  it('ignores moves from the wrong player, whatever id they claim', async () => {
    clients = await startedGame(server.url, 3);
    const me = actor(clients);
    const other = clients.find((c) => c !== me)!;
    await expect(send(other, me.id)).rejects.toThrow('NOT_YOUR_TURN');
    await expect(other.send('card:play', { cardId: 'x', targetId: me.id, claim: 'bat', playerId: me.id })).rejects.toThrow('INVALID_PAYLOAD');
    await expect(other.send('card:peek')).rejects.toThrow('NOT_YOUR_TURN');
  });

  it('shows a peeked card to one player only', async () => {
    clients = await startedGame(server.url, 3);
    const me = actor(clients);
    const target = clients.find((c) => c !== me)!;
    const third = clients.find((c) => c !== me && c !== target)!;
    const { id } = me.view!.private.hand[0]!;
    await send(me, target.id);
    await target.send('card:peek');
    await until(() => third.view!.public.phase === 'passing');
    expect(target.view!.private.peek!.id).toBe(id);
    expect(third.view!.private.peek).toBeNull();
    expect(third.got('card:peekResult')).toHaveLength(0);
    expect(JSON.stringify(third.received)).not.toContain(id);
    expect(JSON.stringify(third.view!.public.log)).not.toContain(id);
  });

  it('handles each action id once', async () => {
    clients = await startedGame(server.url, 2);
    const me = actor(clients);
    const target = clients.find((c) => c !== me)!;
    const move = { actionId: randomUUID(), cardId: me.view!.private.hand[0]!.id, targetId: target.id, claim: 'bat' };
    const results = await Promise.allSettled([me.send('card:play', move), me.send('card:play', move)]);
    expect(results.map((r) => r.status)).toEqual(['fulfilled', 'rejected']);
    expect((results[1] as PromiseRejectedResult).reason.message).toBe('DUPLICATE_ACTION');
    await until(() => me.view!.private.hand.length === 31);
  });

  it('slows down floods', async () => {
    const a = await connect();
    const results = await Promise.allSettled(Array.from({ length: 60 }, () => a.send('room:list')));
    expect(results.some((r) => r.status === 'rejected' && r.reason.message === 'RATE_LIMITED')).toBe(true);
    await new Promise((r) => setTimeout(r, 300));
    await expect(a.send('room:list')).resolves.toEqual([]);
  });

  it('survives garbage', async () => {
    const a = await connect();
    const raw = a.socket as unknown as { emit(e: string, ...args: unknown[]): void };
    raw.emit('card:play', null);
    raw.emit('room:create');
    raw.emit('room:join', { __proto__: null, code: {} }, 'not a function');
    raw.emit('no:such:event', 1);
    await expect(a.send('room:list')).resolves.toEqual([]);
  });
});

describe('reconnection', () => {
  it('gives back seat, hand and private peek for the right token', async () => {
    clients = await startedGame(server.url, 3);
    const me = actor(clients);
    const target = clients.find((c) => c !== me)!;
    await send(me, target.id);
    await target.send('card:peek');
    await until(() => target.view!.private.peek);
    const before = target.view!;
    target.socket.disconnect();
    await until(() => me.view!.public.pause?.playerId === target.id, 'pause');
    expect(me.view!.public.seats.find((s) => s.playerId === target.id)!.connected).toBe(false);

    const back = await connect({ token: target.session.token });
    expect(back.id).toBe(target.id);
    await until(() => back.view);
    expect(back.view!.private).toEqual(before.private);
    expect(back.got('player:reconnect')).toHaveLength(1);
    await until(() => me.view!.public.pause === null);
  });

  it('gives a stranger a new identity', async () => {
    clients = await startedGame(server.url, 2);
    clients[1]!.socket.disconnect();
    const stranger = await connect({ token: 'f'.repeat(64) });
    expect(stranger.id).not.toBe(clients[1]!.id);
    expect(stranger.got('player:reconnect')).toHaveLength(0);
  });

  it('keeps one connection per player: the newest one of the same tab', async () => {
    clients = await startedGame(server.url, 2);
    const old = clients[1]!;
    const fresh = await connect({ token: old.session.token });
    await until(() => !old.socket.connected);
    expect(old.got('player:disconnect')[0]!.data).toEqual({ reason: 'replaced' });
    expect(fresh.id).toBe(old.id);
    expect(clients[0]!.view!.public.seats.every((s) => s.connected)).toBe(true);
  });

  it('a second tab never steals a running seat, but a new tab revives an offline one', async () => {
    clients = await startedGame(server.url, 2);
    const seated = clients[1]!;
    const lastToken = seated.session.token;
    expect((await connect({ lastToken })).id).not.toBe(seated.id);
    seated.socket.disconnect();
    await until(() => clients[0]!.view!.public.seats.some((s) => !s.connected));
    expect((await connect({ lastToken })).id).toBe(seated.id);
  });

  it('closes the game when the player to act stays away too long, without showing their cards', async () => {
    clients = await startedGame(server.url, 3);
    const me = actor(clients);
    const rest = clients.filter((c) => c !== me);
    me.socket.disconnect();
    await until(() => rest[0]!.view!.public.pause, 'pause');
    server.game.tick(Date.now() + 89_000);
    expect(rest[0]!.got('game:ended')).toHaveLength(0);
    server.game.tick(Date.now() + 91_000);
    await until(() => rest.every((c) => c.got('game:ended').length === 1));
    expect(rest[0]!.view!.public.result).toEqual({ loserId: me.id, reason: 'forfeit' });
    for (const card of me.view!.private.hand) expect(JSON.stringify(rest[0]!.received)).not.toContain(card.id);
  });

  it('plays on while an offline player is not needed', async () => {
    clients = await startedGame(server.url, 3);
    const me = actor(clients);
    const [target, away] = clients.filter((c) => c !== me) as [TestClient, TestClient];
    away.socket.disconnect();
    await until(() => me.view!.public.seats.some((s) => !s.connected));
    expect(me.view!.public.pause).toBeNull();
    server.game.tick(Date.now() + 200_000);
    await send(me, target.id);
    await target.send('card:guess', { guess: true });
    expect(me.got('game:ended')).toHaveLength(0);
  });

  it('forgets everything once everybody is gone', async () => {
    clients = await readyRoom(server.url, 3);
    clients.forEach((c) => c.socket.disconnect());
    await until(() => [...server.game.store.players.values()].every((p) => p.socketId === null));
    server.game.tick(Date.now() + 61_000);
    server.game.tick(Date.now() + 61_000);
    const { rooms, players, sessions } = server.game.store;
    expect([rooms.size, players.size, sessions.size]).toEqual([0, 0, 0]);
  });
});
