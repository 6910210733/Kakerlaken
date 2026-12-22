import type { LogEntry, PublicGame } from '@kakerlaken/shared';
import { useEffect, useRef } from 'react';
import { useT, type Translate } from '../../i18n/index.ts';

function line(entry: LogEntry, name: (id: string) => string, t: Translate): string {
  switch (entry.type) {
    case 'started': return t('logStarted', { a: name(entry.playerId) });
    case 'sent': return t('logSent', { a: name(entry.fromId), b: name(entry.toId), creature: t(entry.claim) });
    case 'inspected': return t('logInspected', { a: name(entry.playerId) });
    case 'passed': return t('logPassed', { a: name(entry.fromId), b: name(entry.toId), creature: t(entry.claim) });
    case 'guessed': return t(entry.guess ? 'logTrue' : 'logFalse', { a: name(entry.playerId) });
    case 'revealed': return t('logRevealed', { creature: t(entry.creature) });
    case 'collected': return t('logCollected', { a: name(entry.playerId) });
    case 'ended': return t('logEnded', { a: name(entry.result.loserId) });
  }
}

export function GameLog({ game }: { game: PublicGame }) {
  const t = useT();
  const list = useRef<HTMLOListElement>(null);
  const name = (id: string) => game.seats.find((s) => s.playerId === id)!.name;
  useEffect(() => { list.current?.scrollTo({ top: list.current.scrollHeight }); }, [game.log.length]);
  return (
    <div className="flex min-h-0 flex-col">
      <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-0.5">
        <dt className="text-dim">{t('turnOf')}</dt><dd className="truncate">{game.actorId ? name(game.actorId) : '–'}</dd>
        <dt className="text-dim">{t('gameInfo')}</dt><dd>{t('round', { n: game.round })}, {t('playersN', { n: game.seats.length })}</dd>
      </dl>
      <h2 className="mb-1 text-2xl text-gold">{t('history')}</h2>
      <ol ref={list} aria-live="polite" tabIndex={0} aria-label={t('history')} className="min-h-0 grow overflow-y-auto pr-2 text-[0.98rem] leading-snug">
        {game.log.map((entry) => {
          const newRound = entry.type === 'sent';
          const key = entry.type === 'revealed' || entry.type === 'ended';
          return <li key={entry.id} className={`py-1 ${newRound ? 'mt-2 border-t border-oldgold/25 pt-2' : ''} ${key ? 'text-gold' : 'text-[#d0c6b6]'}`}>{line(entry, name, t)}</li>;
        })}
      </ol>
    </div>
  );
}
