export const en = {
  // General
  back: 'Back', close: 'Close', leave: 'Leave', next: 'Next', you: 'You', on: 'On', off: 'Off',
  language: 'Language', loading: 'Loading…', copied: 'Copied', of: '{a} of {b}',

  // Creatures
  bat: 'Bat', fly: 'Fly', cockroach: 'Cockroach', toad: 'Toad', rat: 'Rat', scorpion: 'Scorpion', spider: 'Spider', stinkbug: 'Stink bug',
  batText: 'Hangs over the chapel door and hears every whisper at the table.',
  flyText: 'First to arrive, last to leave. Nobody admits to having invited it.',
  cockroachText: 'The guest of honour. It outlived the last three owners of this table.',
  toadText: 'Sits, stares and says nothing. The best bluffer in the deck.',
  ratText: 'Knows what is in the cellar and would rather not discuss it.',
  scorpionText: 'Polite until touched. Most losing hands start with one of these.',
  spiderText: 'Has been in the corner since the building had a corner.',
  stinkbugText: 'Small and slow, but the whole room knows when it changes hands.',

  // Home
  onlineEdition: 'Online edition',
  tagline: 'Slide a card across the table. Look them in the eye. Lie.',
  playNow: 'Play now', createRoom: 'Create a room', joinRoom: 'Join a room', howToPlay: 'How to play',
  cardCollection: 'Card collection', settings: 'Settings', returnToRoom: 'Return to room {code}',
  onlineOne: '1 player online', onlineMany: '{n} players online', connecting: 'Connecting to the server…',

  // Rooms
  yourName: 'Your name', namePlaceholder: 'What should the others call you?', nameHint: '2 to 16 letters or numbers',
  yourSeal: 'Your seal', maxPlayers: 'Seats at the table', playersN: '{n} players',
  visibility: 'Who can join', publicRoom: 'Anyone', publicHint: 'Listed for everyone and used by Play now',
  privateRoom: 'Friends only', privateHint: 'Only people with the code or link',
  createTitle: 'Create a room', createIntro: 'You are the host: you decide who stays and when the game starts.',
  roomCreated: 'Room {code} is open', roomCreatedHint: 'Send this link to your friends, then go to the lobby.', goToLobby: 'Go to the lobby',
  copyLink: 'Copy invitation link', copyCode: 'Copy code',
  joinTitle: 'Join a room', roomCode: 'Room code', codeHint: '6 letters or numbers, from the host',
  hostedBy: '{name} is hosting. {a} of {b} seats taken.', openTables: 'Open tables', noOpenTables: 'No public table is open right now. Create one and others can find it here.',
  refresh: 'Refresh', join: 'Join',
  quickTitle: 'Play now', quickIntro: 'You get a seat at an open public table. If there is none, a new one is opened for you.', findTable: 'Find me a table',

  // Lobby
  lobby: 'Lobby', host: 'Host', ready: 'Ready', notReady: 'Not ready', imReady: 'I’m ready', notYet: 'Wait, not yet',
  startGame: 'Start the game', emptySeat: 'Empty seat', removePlayer: 'Remove {name}', offline: 'Offline', online: 'Online',
  needPlayers: 'At least 2 players are needed.', needReady: 'Everyone has to be ready first.', canStart: 'Everyone is ready.',
  waitHost: 'Waiting for {name} to start the game.', leaveRoom: 'Leave the room', publicTable: 'Public table', privateTable: 'Private table',

  // Game
  round: 'Round {n}', room: 'Room {code}', history: 'History', gameInfo: 'This game', turnOf: 'Turn', cardsInHand: '{n} cards in hand', yourHand: 'Your hand',
  handEmpty: 'Your hand is empty. If you have to start a round now, you lose.',
  yourTurnPick: 'Your turn. Choose a card from your hand.', theirTurnPick: '{name} is choosing a card.',
  pickClaim: 'What do you say it is?',
  itIsReally: 'It is really a {creature}.', send: 'Send', sendTo: 'Send to {name} as “{creature}”', passTo: 'Pass to {name} as “{creature}”',
  chooseBoth: 'Choose a player and a creature', chooseTarget: 'Tap a player at the table', chooseClaim: 'Choose a creature',
  says: '{name} says:', saysYou: 'You say:', itsA: '“{creature}”',
  trueBtn: 'True', falseBtn: 'False', trueHint: 'It is a {creature}', falseHint: 'It is not a {creature}',
  lookAndPass: 'Look and pass on', lookHint: 'Once you look, you must pass it on.', mustGuess: 'Everyone else has seen this card. You have to decide.',
  deciding: '{name} is deciding.', looking: '{name} looked at the card and has to pass it on.', sentFromTo: '{a} to {b}',
  revealWas: 'It was a {creature}.', guessRight: '{name} was right.', guessWrong: '{name} was wrong.', guessRightYou: 'You were right.', guessWrongYou: 'You were wrong.',
  goesTo: 'The card goes to {name}.', goesToYou: 'The card goes to you.',
  paused: 'Waiting for {name} to reconnect: {s} s', paused2: 'If they don’t return, the game ends and they lose.',
  leaveGame: 'Leave the game?', leaveGameText: 'If you leave now, the game ends for everyone and you lose. If you only close the page, you can come back within a short time.', stay: 'Stay', leaveAndLose: 'Leave and lose',
  collectedBy: 'Face up in front of {name}', nothingCollected: 'No cards yet',

  // End
  youLost: 'You lost', youSurvived: 'You survived', everyoneElseWins: 'Everyone else wins.',
  lostFour: '{name} collected four of a kind: {creature}.', lostFourYou: 'You collected four of a kind: {creature}.',
  lostEmpty: '{name} had to start a round with an empty hand.', lostEmptyYou: 'You had to start a round with an empty hand.',
  lostLeft: '{name} left the table.', backToLobby: 'Back to the lobby', roundsPlayed: 'Rounds played: {n}',

  // Log
  logStarted: 'The cards are dealt. {a} starts.', logSent: '{a} sent a card to {b}: “{creature}”', logInspected: '{a} looked at the card.',
  logPassed: '{a} passed the card to {b}: “{creature}”', logTrue: '{a} said it was true.', logFalse: '{a} said it was false.',
  logRevealed: 'Card revealed: {creature}.', logCollected: '{a} received the card.', logEnded: '{a} lost the game.',

  // Notices
  joined: '{name} sat down.', left: '{name} left.', kickedOther: '{name} was removed by the host.',  kickedYou: 'The host removed you from the room.', timedOut: '{name} was offline too long.',
  lostConnection: 'Connection lost. Trying to get you back to the table…', backOnline: 'You are back at the table.',
  roomGone: 'That room no longer exists. The server may have been restarted.',
  replacedTitle: 'Open in another tab', replacedText: 'This seat was taken over by a newer tab or window of yours.', useHere: 'Play here instead',
  notFound: 'There is nothing at this address.', home: 'To the home page',

  // Collection
  collectionIntro: 'Eight creatures, eight cards of each: 64 cards. Select a card to turn it over.', turnOver: 'Turn it over', inDeck: '8 in the deck. Four face up in front of you and you lose.',

  // Settings
  sound: 'Sound', masterVolume: 'Master volume', musicVolume: 'Music', sfxVolume: 'Sound effects', mute: 'Mute everything',
  display: 'Display', animations: 'Animations', animationsHint: 'Cards fly, flip and get dealt', reducedMotion: 'Reduced motion', reducedHint: 'Replaces movement with short fades',
  fullscreen: 'Fullscreen', fullscreenUnavailable: 'This browser does not allow fullscreen', quality: 'Graphics quality', low: 'Low', medium: 'Medium', high: 'High', savedHere: 'Settings are saved in this browser only.',

  // How to play
  howIntro: 'Nobody wins this game. One player loses. Make sure it is not you.', tryIt: 'Learn by playing', tryItText: 'Three short rounds against two scripted opponents. Takes about two minutes.', startLesson: 'Start the lesson',
  h1: 'The deck', p1: 'There are 64 cards: eight creatures, eight cards of each. All of them are shuffled and dealt out face down, as evenly as possible. With eight players everyone gets eight. Look at your own hand only.',
  h2: 'Send a card', p2: 'On your turn, pick a card from your hand and slide it face down to any other player. Say which creature it is.',
  h3: 'Bluff, or don’t', p3: 'You may tell the truth or lie. Nobody but you knows, and nobody has to believe you.',
  h4: 'True or false', p4: 'If you receive a card, you can settle it: say whether the claim is true or false. The card is turned over. If you were right, it goes back to whoever handed it to you. If you were wrong, you keep it. It stays face up on the table.',
  h5: 'Look and pass on', p5: 'Or you can look at the card in secret and slide it on to someone who has not seen it yet. Repeat the claim or make a new one. Once you have looked, you can’t guess any more: you must pass.',
  p5b: 'When everyone else has already seen the card, the last player has to say true or false. With only two players, that is every time.',
  h6: 'Who starts next', p6: 'Whoever had to take the card starts the next round.',
  h7: 'How to lose', p7a: 'You have four of the same creature face up in front of you.', p7b: 'You have to start a round and your hand is empty.', p7c: 'That player is the only loser. Everyone else wins.',
  h8: 'An example', ex1: 'Ada slides a card to Bram and says “Rat”. It is really a spider.', ex2: 'Bram isn’t sure. He looks, sees the spider, and passes it to Cleo: “Spider.” This time it’s the truth.', ex3: 'Cleo thinks Bram is lying and says “False”.', ex4: 'The card is turned over: a spider. Cleo was wrong, so she keeps it face up and starts the next round.',
  h9: 'At this online table', p9: 'If someone loses their connection, the table waits up to 90 seconds when it is their turn. After that, or if they leave, the game ends and they lose.',

  // Tutorial
  bram: 'Bram', cleo: 'Cleo',
  lesson: 'Lesson {n} of 3', tDone: 'You know everything you need', tDoneText: 'Watch what is already face up in front of people. Three of a kind makes anyone nervous.', finish: 'Find a table', again: 'Start over',
  t1a: 'Your turn. Choose a card from your hand.', t1b: 'Now say what it is. You may lie.', t1truth: 'You told the truth. Bram says “False”. He is wrong, so he keeps the card.', t1lie: 'You lied. Bram says “True”. He fell for it, so he keeps the card.',
  t2a: 'Cleo slides you a card and says “Toad”. She already has three toads in front of her. Do you believe her?', t2right: 'It was a fly. You saw through her, so Cleo has to take it back.', t2wrong: 'It was a fly. Cleo bluffed, and the card now stays in front of you.',
  t3a: 'Bram sends you a card: “Bat”. This time, look at it and pass it on.', t3b: 'It really is a bat. Pass it to Cleo and repeat the claim, or change it.', t3c: 'Cleo has no one left to pass to, so she has to decide. She says “{guess}”. {result}',
  t3hit: 'She is right, so the card comes back to you.', t3miss: 'She is wrong and keeps the card.',

  // Errors
  INVALID_PAYLOAD: 'That was not a valid entry. Check it and try again.', RATE_LIMITED: 'That was too fast. Wait a moment and try again.', DUPLICATE_ACTION: 'That was already sent.', SERVER_ERROR: 'The server had a problem. Try again.', TIMEOUT: 'The server did not answer. Check your connection.',
  ROOM_NOT_FOUND: 'There is no room with this code.', ROOM_FULL: 'This room is full.', ROOM_IN_PROGRESS: 'A game is running in this room. Try again when it is over.', NAME_TAKEN: 'Someone in this room already uses that name.', ALREADY_IN_ROOM: 'You already sit in a room. Leave it first.', NOT_IN_ROOM: 'You are not in a room.',
  NOT_HOST: 'Only the host can do that.', NOT_ENOUGH_PLAYERS: 'At least 2 players are needed.', NOT_ALL_READY: 'Everyone has to be ready and online.', PLAYER_NOT_FOUND: 'That player is not in the room.',
  NO_GAME: 'No game is running.', NOT_YOUR_TURN: 'It is not your turn.', WRONG_PHASE: 'That is not possible right now.', CARD_NOT_IN_HAND: 'That card is not in your hand.', INVALID_TARGET: 'You can’t choose that player.', TARGET_HAS_SEEN: 'That player has already seen this card.', NO_PASS_TARGET: 'There is no one left to pass to.', MUST_PASS: 'You looked at the card, so you have to pass it on.', ALREADY_INSPECTED: 'You have already looked at this card.',
};
