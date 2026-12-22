const seconds = (name: string, fallback: number) => {
  const value = Number(process.env[name] ?? fallback);
  if (!Number.isFinite(value) || value <= 0) throw new Error(`${name} must be a positive number of seconds`);
  return value * 1000;
};

export const config = {
  port: Number(process.env.PORT ?? 3001),
  /** Set to 1 behind a reverse proxy, so rate limits see the visitor's address instead of the proxy's. */
  trustProxy: process.env.TRUST_PROXY === '1',
  /** Lobby: how long an offline player keeps their seat. */
  lobbyHoldMs: seconds('LOBBY_HOLD_SECONDS', 60),
  /** Game: how long the table waits when it is an offline player's turn to act. */
  turnHoldMs: seconds('TURN_HOLD_SECONDS', 90),
  /** Game: how long an offline player keeps their seat while others play. */
  seatHoldMs: seconds('SEAT_HOLD_SECONDS', 600),
};
export type Config = typeof config;
