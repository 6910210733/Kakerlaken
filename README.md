# Kakerlaken Poker Online

A real-time bluffing card game for 2 to 8 players in the browser. Guests only, no database, Thai and English.

## Run it

You need [Node.js](https://nodejs.org) 20.19 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:5173. To try it alone, open several tabs: every tab is its own player.

**With friends on the same Wi-Fi:** `npm run dev` also prints a `Network` address such as `http://192.168.1.20:5173`. Open that one, create a room and share the link.

| Command | What it does |
|---|---|
| `npm run dev` | Server on port 3001 and website on port 5173, both reload on changes |
| `npm test` | Rule tests plus real multi-client games |
| `npm run typecheck` | Checks all three packages |
| `npm run build` | Type-check, then production build |
| `npm start` | Runs the production build: website and server together on port 3001 |

## Put it online

The production build is one Node process that serves both the website and the game, so any host that runs Node or Docker and supports WebSockets works (Render, Railway, Fly.io, a VPS).

- **Docker:** `docker build -t kakerlaken . && docker run -p 3001:3001 kakerlaken`
- **Without Docker:** build command `npm ci --include=dev && npm run build`, start command `npm start`, and set `TRUST_PROXY=1`. The host's `PORT` is picked up by itself.

Run exactly **one instance**. Rooms live in that process's memory, so two instances would not see each other's rooms. Static hosts such as GitHub Pages or serverless functions do not work, because the server has to stay running.

> **Everything is in RAM.** A restart, a new deployment or a free plan that goes to sleep ends all rooms, games and sessions. Players see a notice and return to the start.

Settings are optional; see `.env.example`.

## Rules as implemented

64 cards, 8 creatures, 8 of each, dealt as evenly as possible. The first player is random.

1. The active player sends a card face down to anyone and names a creature.
2. The receiver says **true** or **false**, or **looks and passes** the card to someone who has not seen it, with the same or a new claim.
3. After true or false the card is turned over. If the receiver was right, the card goes face up to **whoever handed it over last**. If wrong, the receiver keeps it. Whoever takes the card starts the next round.
4. You lose with four of one creature in front of you, or if you must start a round with an empty hand. Everyone else wins.

Details worth knowing:

- Looking commits you to passing. You cannot look and then guess.
- If everyone else has seen the card, you must guess. With 2 players that is always the case.
- The deck and the four-of-a-kind limit are the same for every player count, as the specification asks. Some printed editions use special two-player rules; those are not included.

### When someone disconnects

| Situation | What happens |
|---|---|
| In the lobby | The seat is kept for 60 seconds |
| In a game, while others play | The game continues, the seat is kept for up to 10 minutes |
| In a game, when it is their turn to act | The table pauses for up to 90 seconds with a visible countdown |
| Time runs out, or they leave on purpose | The game ends and that player loses. Hidden cards stay hidden |

A game cannot continue without a player, because their hidden cards are part of the deck. That is why it ends instead. After a game, everyone can ready up again in the same room.

Coming back works by reloading the page, or by opening the site again in the same browser. If the same seat is opened twice, the newer tab takes over.

## How it is built

```
shared/   Types, constants and the socket contract used by both sides
server/
  engine/     GameEngine and deck: the rules only, no network code
  rooms/      Rooms, guest sessions, running games and their public log
  security/   Input schemas, rate limiter, public and private serializers
  socket/     GameServer: validates events, asks the managers, broadcasts
  storage/    The in-memory Maps
  tests/      Rule tests and integration tests with real Socket.IO clients
client/
  pages/ components/ socket/ store/ audio/ i18n/ styles/
  public/art/ Card art, with manifest.json explaining how to replace it
```

**The browser decides nothing.** It sends intentions; the server checks turn, phase, card ownership and target, then sends every player their own view. The client store only mirrors that view.

**What keeps hidden cards hidden**

- `security/serializers.ts` builds the public state field by field. The card in play is described by a move id, never by its real id.
- Card ids are random for every game, so an id says nothing about the creature.
- The integration tests record everything each client receives and check after every single move that nobody got a card id too early.

**Other protections:** 256-bit session tokens, identity taken from the socket and never from the message, strict schemas that reject unknown fields, one-time action ids, rate limits per player and per address, host checks, and one live connection per player.

### Socket events

Requests carry an `actionId` and get an answer: `{ ok: true, data }` or `{ ok: false, error }`. All types are in `shared/events`.

| Client to server | Server to client |
|---|---|
| `room:create` `room:join` `room:quickPlay` `room:check` `room:list` `room:leave` `room:ready` `room:kick` | `session:ready` `server:online` `room:updated` `room:playerJoined` `room:playerLeft` |
| `game:start` | `game:started` `game:state` `game:turnChanged` `game:ended` |
| `card:play` `card:peek` `card:pass` `card:guess` | `card:played` `card:passed` `card:revealed` `card:collected`, and `card:peekResult` to one player only |
| | `player:connectionChanged`, `player:reconnect` (you got your seat back), `player:disconnect` (this tab lost it) |

## Not included

- No turn timer for players who are connected but do nothing.
- No chat and no computer opponents. The lesson under "How to play" uses a fixed script.
- No spectators, and nobody can join a running game.

## Art, sound and name

- **Art:** made for this project as 3D models and rendered. It does not use the board game's artwork. See `client/public/art/manifest.json`.
- **Sound and music:** synthesised in the browser by `client/src/audio/AudioManager.ts`. There are no audio files.
- **Fonts:** Grenze Gotisch, Alegreya and Trirong, all under the SIL Open Font License.
- **Name:** "Kakerlaken Poker" is a commercial board game published by Drei Magier. Playing privately with friends is one thing; before you publish this widely or earn money with it, get permission or change the name.
