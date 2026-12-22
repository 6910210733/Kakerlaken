import type { Card, GameView, PublicRoom } from '@kakerlaken/shared';
import { create } from 'zustand';

/** Something travelling over the table. Purely visual: the state below is already up to date. */
export interface Flight {
  id: string;
  from: string;
  to: string;
  /** Only set for cards that are public. */
  card?: Card;
  /** Where to come to rest after visiting `to`. */
  thenCenter?: boolean;
  delay?: number;
}
export interface Toast { id: number; text: string; tone: 'info' | 'error' }

interface GameStore {
  connection: 'connecting' | 'online' | 'offline' | 'replaced';
  online: number;
  playerId: string | null;
  room: PublicRoom | null;
  game: GameView | null;
  /** When `game` arrived, to count down from the server's remaining time. */
  receivedAt: number;
  /** The finished game whose result the player has already closed. */
  dismissedGameId: string | null;
  dealingGameId: string | null;
  flights: Flight[];
  toasts: Toast[];
}

export const useGame = create<GameStore>()(() => ({
  connection: 'connecting',
  online: 0,
  playerId: null,
  room: null,
  game: null,
  receivedAt: 0,
  dismissedGameId: null,
  dealingGameId: null,
  flights: [],
  toasts: [],
}));

let serial = 0;
export function toast(text: string, tone: Toast['tone'] = 'info'): void {
  const id = ++serial;
  useGame.setState((s) => ({ toasts: [...s.toasts.filter((t) => t.text !== text), { id, text, tone }].slice(-3) }));
  setTimeout(() => useGame.setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 4500);
}

export const addFlight = (flight: Flight) => useGame.setState((s) => ({ flights: [...s.flights, flight] }));
export const endFlight = (id: string) => useGame.setState((s) => ({ flights: s.flights.filter((f) => f.id !== id) }));
