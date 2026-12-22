import type { Ack, Action, ClientToServerEvents, ErrorCode, ServerToClientEvents } from '@kakerlaken/shared';
import { io, type Socket } from 'socket.io-client';
import { audio } from '../audio/AudioManager.ts';
import { translate, type Key } from '../i18n/index.ts';
import { addFlight, toast, useGame } from '../store/game.ts';
import { useSettings } from '../store/settings.ts';

const TAB_TOKEN = 'kakerlaken-tab-token';
const LAST_TOKEN = 'kakerlaken-last-token';

/**
 * This tab's token survives a reload; the last seated token of this browser survives closing the tab.
 * The server decides whether either is still worth a seat.
 */
export const socket: Socket<ServerToClientEvents, ClientToServerEvents> = io({
  autoConnect: false,
  transports: ['websocket', 'polling'],
  reconnectionDelayMax: 4000,
  auth: (give) => give({
    token: sessionStorage.getItem(TAB_TOKEN) ?? undefined,
    lastToken: localStorage.getItem(LAST_TOKEN) ?? undefined,
  }),
});

const t = (key: Key, vars?: Record<string, string | number>) => translate(useSettings.getState().language)(key, vars);

/** crypto.randomUUID needs HTTPS; this also works on http://192.168.x.x for playing over home Wi-Fi. */
const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

type Data<E extends keyof ClientToServerEvents> = Parameters<ClientToServerEvents[E]>[1] extends Ack<infer T> ? T : never;
type Input<E extends keyof ClientToServerEvents> = Omit<Parameters<ClientToServerEvents[E]>[0], keyof Action>;
const READ_ONLY = new Set(['room:check', 'room:list']);

export class RequestError extends Error {
  readonly code: ErrorCode | 'TIMEOUT';
  constructor(code: ErrorCode | 'TIMEOUT') {
    super(code);
    this.code = code;
  }
}

export async function request<E extends keyof ClientToServerEvents>(event: E, input: Input<E>): Promise<Data<E>> {
  const payload = READ_ONLY.has(event) ? input : { ...input, actionId: newId() };
  const untyped = socket.timeout(8000) as unknown as { emitWithAck(e: string, p: unknown): Promise<unknown> };
  let response: Parameters<Ack<Data<E>>>[0];
  try {
    response = await untyped.emitWithAck(event, payload) as typeof response;
  } catch {
    throw new RequestError('TIMEOUT');
  }
  if (!response.ok) throw new RequestError(response.error);
  return response.data;
}

/** For table actions: any refusal is shown as a notice. Resolves to whether it worked. */
export async function act<E extends keyof ClientToServerEvents>(event: E, input: Input<E>): Promise<boolean> {
  try {
    await request(event, input);
    return true;
  } catch (error) {
    toast(t((error as RequestError).code), 'error');
    return false;
  }
}

export function takeOver(): void {
  useGame.setState({ connection: 'connecting' });
  socket.connect();
}

const { setState: set, getState: get } = useGame;
const clearTable = { room: null, game: null, flights: [], dealingGameId: null };

socket.on('session:ready', ({ playerId, token, roomCode }) => {
  sessionStorage.setItem(TAB_TOKEN, token);
  const lostRoom = get().room !== null && roomCode === null;
  // With a seat to return to, `player:reconnect` follows and completes the picture.
  set(roomCode === null ? { connection: 'online', playerId, ...clearTable } : { playerId });
  if (lostRoom) toast(t('roomGone'), 'error');
});
socket.on('server:online', ({ count }) => set({ online: count }));
socket.on('player:reconnect', ({ room, game }) => {
  if (get().room) toast(t('backOnline'));
  set({ connection: 'online', room, game, receivedAt: Date.now(), flights: [] });
});
socket.on('player:disconnect', ({ reason }) => {
  if (reason === 'replaced') return set({ connection: 'replaced' });
  set(clearTable);
  toast(t('kickedYou'), 'error');
});
socket.on('disconnect', (reason) => {
  if (get().connection === 'replaced') return;
  set({ connection: 'offline' });
  // Socket.IO retries by itself, except after the server closed the connection on purpose.
  if (reason === 'io server disconnect') setTimeout(() => socket.connect(), 1500);
});

socket.on('room:updated', (room) => {
  // Remembered only once it is worth a seat, so an idle second tab cannot overwrite it.
  if (!get().room) localStorage.setItem(LAST_TOKEN, sessionStorage.getItem(TAB_TOKEN)!);
  set({ room });
});
socket.on('room:playerJoined', ({ player }) => { toast(t('joined', { name: player.name })); audio.play('join'); });
socket.on('room:playerLeft', ({ name, reason }) =>
  toast(t(reason === 'left' ? 'left' : reason === 'kicked' ? 'kickedOther' : 'timedOut', { name })));

socket.on('game:state', (game) => set({ game, receivedAt: Date.now() }));
socket.on('game:started', ({ gameId }) => { set({ dealingGameId: gameId, flights: [] }); audio.play('start'); audio.play('shuffle', 0.5); });
socket.on('game:ended', ({ loserId }) => audio.play(loserId === get().playerId ? 'lose' : 'win', 2.2));

const move = ({ offerId, fromId, toId }: { offerId: string; fromId: string; toId: string }) => {
  addFlight({ id: offerId, from: fromId, to: toId, thenCenter: true });
  audio.play('slide');
};
socket.on('card:played', move);
socket.on('card:passed', move);
socket.on('card:peekResult', () => audio.play('flip'));
socket.on('card:revealed', ({ correct }) => { audio.play('flip'); audio.play(correct ? 'right' : 'wrong', 0.55); });
socket.on('card:collected', ({ playerId, card }) => {
  addFlight({ id: `take:${card.id}`, from: 'center', to: playerId, card, delay: 1.5 });
  audio.play('place', 2.1);
});
