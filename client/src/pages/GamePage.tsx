import type { Creature, GameView, PlayerId, PublicRoom, PublicSeat } from '@kakerlaken/shared';
import { useEffect, useState } from 'react';
import { Center } from '../components/game/Center.tsx';
import { EndScreen } from '../components/game/EndScreen.tsx';
import { FlightLayer } from '../components/game/FlightLayer.tsx';
import { GameLog } from '../components/game/GameLog.tsx';
import { Hand } from '../components/game/Hand.tsx';
import { Collected, countByCreature, HandCount, Seat } from '../components/game/Seat.tsx';
import { anchor } from '../components/game/anchors.ts';
import { CardFace } from '../components/Card.tsx';
import { Seal } from '../components/Seal.tsx';
import { SettingsForm } from '../components/SettingsForm.tsx';
import { Icon, Modal } from '../components/ui.tsx';
import { useT } from '../i18n/index.ts';
import { useGame } from '../store/game.ts';

/** How many opponents sit left, along the top, and right, so that no two seats can ever overlap. */
const SIDES: Record<number, [number, number, number]> = { 1: [0, 1, 0], 2: [0, 2, 0], 3: [1, 1, 1], 4: [1, 2, 1], 5: [1, 3, 1], 6: [2, 2, 2], 7: [2, 3, 2] };

function PauseBar({ game }: { game: GameView['public'] }) {
  const t = useT();
  const receivedAt = useGame((s) => s.receivedAt);
  const [now, setNow] = useState(Date.now());
  useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 500); return () => clearInterval(timer); }, []);
  const name = game.seats.find((s) => s.playerId === game.pause!.playerId)!.name;
  const seconds = Math.max(0, Math.ceil((game.pause!.msLeft - Math.max(0, now - receivedAt)) / 1000));
  return <p role="status" className="bg-[#5a2323] px-4 py-1.5 text-center"><b>{t('paused', { name, s: seconds })}</b> {t('paused2')}</p>;
}

export function GamePage({ room, view, me, onLeave }: { room: PublicRoom; view: GameView; me: PlayerId; onLeave: () => void }) {
  const t = useT();
  const { public: game, private: own } = view;
  const dealing = useGame((s) => s.dealingGameId === game.id);
  const [cardId, setCardId] = useState<string | null>(null);
  const [targetId, setTargetId] = useState<PlayerId | null>(null);
  const [claim, setClaim] = useState<Creature | null>(null);
  const [open, setOpen] = useState<'settings' | 'leave' | 'log' | null>(null);
  const [viewing, setViewing] = useState<PublicSeat | null>(null);

  const mySeat = game.seats.find((s) => s.playerId === me)!;
  const myIndex = game.seats.indexOf(mySeat);
  const opponents = [...game.seats.slice(myIndex + 1), ...game.seats.slice(0, myIndex)]; // clockwise from my left
  const card = own.hand.find((c) => c.id === cardId) ?? null;
  const myMove = game.actorId === me;
  const passing = myMove && game.phase === 'passing';
  const targeting = passing || (myMove && game.phase === 'choosing' && card !== null);
  const targets = passing ? game.offer!.passTargets : opponents.map((s) => s.playerId);
  const onlyTarget = targeting && targets.length === 1 ? targets[0]! : null;

  // A new round or a moved card makes an old choice meaningless.
  useEffect(() => { setTargetId(null); setClaim(null); }, [game.round, game.offer?.id, game.phase]);
  useEffect(() => { if (onlyTarget) setTargetId(onlyTarget); }, [onlyTarget]);

  const seatView = (seat: PublicSeat) => {
    const selectable = targeting && targets.includes(seat.playerId);
    return (
      <Seat key={seat.playerId} seat={seat} acting={game.actorId === seat.playerId} selectable={selectable} selected={selectable && targetId === seat.playerId}
        dimmed={targeting && !selectable} onClick={() => (selectable ? setTargetId(seat.playerId) : setViewing(seat))} />
    );
  };
  const [left, top] = SIDES[opponents.length]!;
  const leave = () => { setOpen(null); onLeave(); };

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-darkwood">
      <header className="relative z-10 flex items-center gap-3 border-b border-[#4b3d28] bg-[#141210] px-3 md:px-5">
        <p className="text-xl font-bold tracking-wider text-gold">{room.code}</p>
        <h1 className="grow truncate font-body! text-base! text-dim">{t('round', { n: game.round })}</h1>
        <button onClick={() => setOpen('log')} aria-label={t('history')} className="grid size-11 place-items-center text-dim hover:text-ink table:hidden"><Icon name="log" /></button>
        <button onClick={() => setOpen('settings')} aria-label={t('settings')} className="grid size-11 place-items-center text-dim hover:text-ink"><Icon name="gear" /></button>
        <button onClick={() => (game.phase === 'ended' ? leave() : setOpen('leave'))} aria-label={t('leaveRoom')} className="grid size-11 place-items-center text-dim hover:text-ink"><Icon name="door" /></button>
      </header>
      {game.pause && <PauseBar game={game} />}

      <div className="flex min-h-0 grow">
        <main className="relative isolate flex min-w-0 grow flex-col overflow-y-auto overflow-x-hidden bg-[url(/art/table.webp)] bg-cover bg-center">
          <div aria-hidden="true" className="flicker pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_60%_55%_at_50%_42%,#ffab4a26,transparent)]" />

          {/* Phones: a compact grid above the centre. */}
          <div className="grid grid-cols-2 gap-1.5 p-2 md:hidden">{opponents.map(seatView)}</div>

          <div className={`grid grow items-center md:min-h-0 ${left ? 'md:grid-cols-[minmax(9.5rem,13rem)_minmax(0,1fr)_minmax(9.5rem,13rem)]' : ''} md:grid-rows-[auto_minmax(0,1fr)] md:gap-x-3 md:p-3`}>
            <div className="col-span-full hidden justify-center gap-3 md:flex">{opponents.slice(left, left + top).map((s) => <div key={s.playerId} className="w-full max-w-60">{seatView(s)}</div>)}</div>
            {left > 0 && <div className="hidden flex-col-reverse gap-4 md:flex">{opponents.slice(0, left).map(seatView)}</div>}
            <div className="relative isolate grid place-items-center px-3 py-2">
              <img src="/art/ring.webp" alt="" className="pointer-events-none absolute left-1/2 top-1/2 -z-10 w-[min(27rem,92%)] -translate-x-1/2 -translate-y-1/2 opacity-20" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(closest-side,#0d0906c9_35%,transparent)]" />
              <Center game={game} me={me} peek={own.peek} draft={{ card, targetId, claim }} setClaim={setClaim} onSent={() => setCardId(null)} />
            </div>
            {left > 0 && <div className="hidden flex-col gap-4 md:flex">{opponents.slice(left + top).map(seatView)}</div>}
          </div>

          <section className={`border-t bg-[linear-gradient(#17120ecc,#0f0c0af2)] transition-colors ${myMove ? 'border-gold shadow-[0_-8px_30px_#c6a15b33]' : 'border-[#4b3d28]'}`}>
            <div className="flex min-h-12 items-center gap-3 px-3 pt-2 md:px-5">
              <span ref={anchor(me)}><Seal index={mySeat.avatar} className="size-9" /></span>
              <span className={`max-w-32 truncate font-medium ${myMove ? 'text-gold' : ''}`}>{mySeat.name}</span>
              <HandCount n={own.hand.length} />
              <button className="min-w-0 grow text-left" aria-label={t('collectedBy', { name: mySeat.name })} onClick={() => setViewing(mySeat)}>
                {mySeat.collected.length ? <Collected cards={mySeat.collected} className="max-w-8" /> : <span className="text-[0.95rem] text-dim">{t('nothingCollected')}</span>}
              </button>
            </div>
            <Hand cards={own.hand} selectedId={cardId} onSelect={setCardId} dealing={dealing} />
          </section>
        </main>
        <aside className="hidden w-72 shrink-0 flex-col border-l border-[#4b3d28] bg-[#151310] p-4 table:flex"><GameLog game={game} /></aside>
      </div>

      <FlightLayer gameId={game.id} seats={game.seats} />
      {game.result && <EndScreen game={game} me={me} onLobby={() => useGame.setState({ dismissedGameId: game.id })} onLeave={leave} />}
      {open === 'log' && <Modal title={t('room', { code: room.code })} onClose={() => setOpen(null)}><div className="flex max-h-[65dvh] flex-col"><GameLog game={game} /></div></Modal>}
      {open === 'settings' && <Modal title={t('settings')} onClose={() => setOpen(null)}><SettingsForm /></Modal>}
      {open === 'leave' && !game.result && (
        <Modal title={t('leaveGame')} onClose={() => setOpen(null)}>
          <p className="mb-6">{t('leaveGameText')}</p>
          <div className="grid grid-cols-2 gap-3"><button className="btn" onClick={() => setOpen(null)}>{t('stay')}</button><button className="btn btn-false" onClick={leave}>{t('leaveAndLose')}</button></div>
        </Modal>
      )}
      {viewing && (
        <Modal title={t('collectedBy', { name: viewing.name })} onClose={() => setViewing(null)}>
          {viewing.collected.length === 0 && <p className="text-dim">{t('nothingCollected')}</p>}
          <ul className="grid grid-cols-3 gap-4 sm:grid-cols-4">
            {countByCreature(viewing.collected).map(({ creature, count }) => (
              <li key={creature} className="text-center"><div className="relative aspect-[5/7]"><CardFace creature={creature} /></div><b className={`text-xl ${count > 2 ? 'text-blood' : ''}`}>{count}</b></li>
            ))}
          </ul>
        </Modal>
      )}
    </div>
  );
}

