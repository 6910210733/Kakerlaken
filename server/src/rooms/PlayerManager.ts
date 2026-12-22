import { randomBytes, randomUUID } from 'node:crypto';
import type { Player, Session, Store } from '../storage/store.ts';

const REMEMBERED_ACTIONS = 200;

/** Guest identities. The secret token is the only proof of who a socket is. */
export class PlayerManager {
  private readonly store: Store;
  constructor(store: Store) {
    this.store = store;
  }

  /**
   * `token` belongs to the reconnecting tab and always wins its seat back.
   * `lastToken` comes from an earlier tab of the same browser: it only revives a player who is
   * offline and seated, so opening a second tab never steals a running game.
   */
  open(token: string | undefined, lastToken: string | undefined): { session: Session; player: Player } {
    const own = token && this.store.sessions.get(token);
    if (own) return { session: own, player: this.store.players.get(own.playerId)! };

    const last = lastToken && this.store.sessions.get(lastToken);
    if (last) {
      const player = this.store.players.get(last.playerId)!;
      if (player.socketId === null && player.roomCode !== null) return { session: last, player };
    }

    const player: Player = {
      id: randomUUID(), name: '', avatar: 0, ready: false, roomCode: null, socketId: null, offlineSince: Date.now(),
    };
    const session: Session = { token: randomBytes(32).toString('hex'), playerId: player.id, handledActions: new Set() };
    this.store.players.set(player.id, player);
    this.store.sessions.set(session.token, session);
    return { session, player };
  }

  /** False if this action was already handled. */
  claimAction(session: Session, actionId: string): boolean {
    const { handledActions } = session;
    if (handledActions.has(actionId)) return false;
    handledActions.add(actionId);
    if (handledActions.size > REMEMBERED_ACTIONS) handledActions.delete(handledActions.values().next().value!);
    return true;
  }

  /** Forgets offline guests who hold no seat. */
  sweep(now: number, holdMs: number): void {
    for (const [token, { playerId }] of this.store.sessions) {
      const player = this.store.players.get(playerId)!;
      if (player.socketId === null && player.roomCode === null && now - player.offlineSince >= holdMs) {
        this.store.sessions.delete(token);
        this.store.players.delete(playerId);
      }
    }
  }
}
