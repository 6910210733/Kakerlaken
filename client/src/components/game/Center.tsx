import type { Card, Creature, PlayerId, PublicGame } from '@kakerlaken/shared';
import type { ReactNode } from 'react';
import { useState } from 'react';
import { useT } from '../../i18n/index.ts';
import { act } from '../../socket/client.ts';
import { useGame } from '../../store/game.ts';
import { FlipCard } from '../Card.tsx';
import { ClaimPicker, Thumb } from '../ClaimPicker.tsx';
import { Icon } from '../ui.tsx';
import { anchor } from './anchors.ts';

export interface Draft { card: Card | null; targetId: PlayerId | null; claim: Creature | null }

/** The middle of the table: the card in play and whatever this player can do about it. */
export function Center({ game, me, peek, draft, setClaim, onSent }: {
  game: PublicGame; me: PlayerId; peek: Card | null; draft: Draft; setClaim: (c: Creature) => void; onSent: () => void;
}) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const flights = useGame((s) => s.flights);
  const name = (id: PlayerId) => game.seats.find((s) => s.playerId === id)!.name;
  const { offer, lastReveal, phase, actorId } = game;
  const myMove = actorId === me;
  const run = async (action: Promise<boolean>) => { setBusy(true); const ok = await action; setBusy(false); return ok; };

  // ---------- Choosing where a card goes and what to call it ----------
  const passing = phase === 'passing' && myMove;
  if (passing || (phase === 'choosing' && myMove && draft.card)) {
    const { targetId, claim } = draft;
    const send = async () => {
      if (!targetId || !claim) return;
      const ok = passing
        ? await run(act('card:pass', { targetId, claim }))
        : await run(act('card:play', { cardId: draft.card!.id, targetId, claim }));
      if (ok) onSent();
    };
    const missing = !targetId && !claim ? 'chooseBoth' : !targetId ? 'chooseTarget' : 'chooseClaim';
    return (
      <div className="flex w-full max-w-xl items-center gap-4">
        <div ref={anchor('center')} className={`w-20 shrink-0 sm:w-32 ${passing ? '' : 'max-sm:hidden'}`}>
          <FlipCard key={passing ? 'peek' : 'draft'} creature={passing ? peek?.creature ?? null : draft.card!.creature} faceUp startFaceDown={passing} />
        </div>
        <div className="min-w-0 grow space-y-2">
          <p className="text-center text-lg leading-tight">
            {passing && peek && <span className="mr-1 text-gold">{t('itIsReally', { creature: t(peek.creature) })}</span>}
            {t('pickClaim')}
          </p>
          <ClaimPicker value={claim} onChange={setClaim} />
          <button className="btn btn-brass w-full" disabled={busy || !targetId || !claim} onClick={send}>
            {targetId && claim ? t(passing ? 'passTo' : 'sendTo', { name: name(targetId), creature: t(claim) }) : t(missing)}
          </button>
        </div>
      </div>
    );
  }

  // ---------- A card is on its way or waiting for a decision ----------
  if (offer) {
    const flying = flights.some((f) => f.id === offer.id);
    return (
      <Stage
        card={<div className={flying ? 'opacity-0' : ''}><FlipCard creature={null} faceUp={false} /></div>}
        actions={myMove && (
          <>
            <div className="grid grid-cols-2 gap-2">
              <button className="btn btn-true flex-col gap-0 py-1.5" disabled={busy} onClick={() => run(act('card:guess', { guess: true }))}><b className="text-lg">{t('trueBtn')}</b><span className="text-[0.92rem]">{t('trueHint', { creature: t(offer.claim) })}</span></button>
              <button className="btn btn-false flex-col gap-0 py-1.5" disabled={busy} onClick={() => run(act('card:guess', { guess: false }))}><b className="text-lg">{t('falseBtn')}</b><span className="text-[0.92rem]">{t('falseHint', { creature: t(offer.claim) })}</span></button>
            </div>
            {offer.passTargets.length > 0
              ? <button className="btn w-full" disabled={busy} title={t('lookHint')} onClick={() => run(act('card:peek', {}))}><Icon name="eye" />{t('lookAndPass')}</button>
              : <p className="text-center text-[0.95rem] text-dim">{t('mustGuess')}</p>}
          </>
        )}
      >
        <p className="text-dim">{t('sentFromTo', { a: name(offer.fromId), b: name(offer.toId) })}</p>
        <p className="text-lg leading-tight">{offer.fromId === me ? t('saysYou') : t('says', { name: name(offer.fromId) })}</p>
        <p className="flex items-center gap-3 font-display text-4xl leading-tight text-gold sm:text-5xl"><Thumb creature={offer.claim} className="size-11 sm:size-14" />{t('itsA', { creature: t(offer.claim) })}</p>
        {!myMove && <p className="flex items-center gap-2 text-lg">{phase === 'passing' && <Icon name="eye" className="size-5 text-gold" />}{t(phase === 'passing' ? 'looking' : 'deciding', { name: name(actorId!) })}</p>}
      </Stage>
    );
  }

  // ---------- Between rounds: the last reveal stays on the table ----------
  const prompt = phase !== 'ended' && <p className={`text-lg leading-tight ${myMove ? 'font-medium text-gold' : 'text-dim'}`}>{myMove ? t('yourTurnPick') : t('theirTurnPick', { name: name(actorId!) })}</p>;
  if (!lastReveal) return <Stage card={<FlipCard creature={null} faceUp={false} />}>{prompt}</Stage>;
  const { card, toId, correct, receiverId } = lastReveal;
  // Turn it over only when it just happened, not after a reload or when a selection is taken back.
  const fresh = flights.some((f) => f.id === `take:${card.id}`);
  return (
    <Stage card={<FlipCard key={card.id} creature={card.creature} faceUp startFaceDown={fresh} />}>
      <p className="font-display text-3xl leading-tight text-gold sm:text-4xl">{t('revealWas', { creature: t(card.creature) })}</p>
      <p className={correct ? 'text-leaf' : 'text-blood'}>
        {toId === me ? t(correct ? 'guessRightYou' : 'guessWrongYou') : t(correct ? 'guessRight' : 'guessWrong', { name: name(toId) })}{' '}
        {receiverId === me ? t('goesToYou') : t('goesTo', { name: name(receiverId) })}
      </p>
      {prompt}
    </Stage>
  );
}

/** Card beside text; on phones the buttons get the full width below both. */
const Stage = ({ card, actions, children }: { card: ReactNode; actions?: ReactNode; children: ReactNode }) => (
  <div className="grid w-full max-w-lg grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-2.5 sm:gap-x-7">
    <div ref={anchor('center')} className={`w-20 sm:w-36 ${actions ? 'sm:row-span-2' : ''}`}>{card}</div>
    <div className={`space-y-1 ${actions ? 'sm:self-end' : ''}`}>{children}</div>
    {actions && <div className="space-y-2 max-sm:col-span-2 sm:self-start">{actions}</div>}
  </div>
);
