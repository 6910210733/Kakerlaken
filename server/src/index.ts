import { existsSync } from 'node:fs';
import { createServer } from 'node:http';
import { fileURLToPath } from 'node:url';
import express from 'express';
import { config } from './config.ts';
import { GameServer } from './socket/GameServer.ts';

const app = express();
app.disable('x-powered-by');
app.use((_req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'same-origin',
    'Content-Security-Policy': "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self' data:; connect-src 'self' ws: wss:; frame-ancestors 'none'",
  });
  next();
});

const http = createServer(app);
const game = new GameServer(http, config);
app.get('/health', (_req, res) => {
  res.json({ ok: true, rooms: game.store.rooms.size, sessions: game.store.sessions.size });
});

const site = fileURLToPath(new URL('../../client/dist', import.meta.url));
if (existsSync(site)) {
  app.use('/assets', express.static(`${site}/assets`, { immutable: true, maxAge: '1y', fallthrough: false }));
  app.use(express.static(site, { maxAge: '1h', index: false }));
  app.get('/{*path}', (_req, res) => res.sendFile(`${site}/index.html`, { headers: { 'Cache-Control': 'no-cache' } }));
}

http.listen(config.port, () => console.log(`Kakerlaken Poker server on http://localhost:${config.port}`));

let stopping = false;
async function shutdown(): Promise<void> {
  if (stopping) return;
  stopping = true;
  console.log('Shutting down. All rooms and sessions end here.');
  setTimeout(() => process.exit(1), 5000).unref();
  await game.close(); // also closes the HTTP server
  process.exit(0);
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
