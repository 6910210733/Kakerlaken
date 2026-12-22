import { MIN_PLAYERS, type PlayerId, type PublicRoom } from '@kakerlaken/shared';
import { Link } from 'react-router-dom';
import { Seal } from '../components/Seal.tsx';
import { CopyButton, Icon, inviteLink, LanguageSwitch } from '../components/ui.tsx';
import { useT } from '../i18n/index.ts';
import { act } from '../socket/client.ts';

export function LobbyPage({ room, me, onLeave }: { room: PublicRoom; me: PlayerId; onLeave: () => void }) {
  const t = useT();
  const mine = room.players.find((p) => p.id === me);
  const host = room.players.find((p) => p.id === room.hostId)!;
  const isHost = room.hostId === me;
  const enough = room.players.length >= MIN_PLAYERS;
  const allReady = room.players.every((p) => p.ready && p.connected);
  return (
    <main className="page-bg min-h-dvh px-4 pb-12 pt-4 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <nav className="flex items-center justify-between">
          <button onClick={onLeave} className="-ml-2 flex min-h-11 items-center gap-2 px-2 text-dim hover:text-ink"><Icon name="door" />{t('leaveRoom')}</button>
          <LanguageSwitch />
        </nav>
        <header className="mb-8 mt-6 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-dim">{t('roomCode')} ({t(room.isPublic ? 'publicTable' : 'privateTable')})</p>
            <h1 className="font-body! text-5xl font-bold! tracking-[0.12em] text-gold sm:text-6xl">{room.code}</h1>
          </div>
          <div className="flex flex-wrap gap-3"><CopyButton text={room.code} label={t('copyCode')} /><CopyButton text={inviteLink(room.code)} label={t('copyLink')} className="btn btn-brass" /></div>
        </header>

        <ul className="grid gap-3 sm:grid-cols-2">
          {room.players.map((p) => (
            <li key={p.id} className={`panel flex min-h-22 items-center gap-4 p-4 ${p.ready ? 'border-moss!' : ''}`}>
              <Seal index={p.avatar} className={`size-13 ${p.connected ? '' : 'grayscale'}`} />
              <div className="min-w-0 grow">
                <p className="truncate text-xl font-medium">{p.name}{p.id === me && <span className="text-dim"> ({t('you')})</span>}</p>
                <p className="flex flex-wrap gap-x-3 leading-snug">
                  {p.id === room.hostId && <span className="text-gold">{t('host')}</span>}
                  {!p.connected ? <span className="text-blood">{t('offline')}</span> : p.ready ? <span className="text-leaf">{t('ready')}</span> : <span className="text-dim">{t('notReady')}</span>}
                </p>
              </div>
              {isHost && p.id !== me && <button onClick={() => act('room:kick', { playerId: p.id })} aria-label={t('removePlayer', { name: p.name })} title={t('removePlayer', { name: p.name })} className="grid size-11 place-items-center text-dim hover:text-blood"><Icon name="close" /></button>}
            </li>
          ))}
          {Array.from({ length: room.maxPlayers - room.players.length }, (_, i) => (
            <li key={i} className="flex min-h-22 items-center gap-4 rounded-[4px] border border-dashed border-[#5e4c30] bg-black/25 p-4 text-dim"><span className="size-13 rounded-full border border-dashed border-[#5e4c30]" />{t('emptySeat')}</li>
          ))}
        </ul>

        <footer className="mt-8 flex flex-wrap items-center gap-3">
          <button className={`btn min-h-13 min-w-52 text-lg ${mine?.ready ? '' : 'btn-brass'}`} onClick={() => act('room:ready', { ready: !mine?.ready })}>{t(mine?.ready ? 'notYet' : 'imReady')}</button>
          {isHost && <button className={`btn min-h-13 min-w-52 text-lg ${enough && allReady ? 'btn-brass' : ''}`} disabled={!enough || !allReady} onClick={() => act('game:start', {})}>{t('startGame')}</button>}
          <p aria-live="polite" className="text-dim">{!enough ? t('needPlayers') : !allReady ? t('needReady') : isHost ? t('canStart') : t('waitHost', { name: host.name })}</p>
        </footer>
        <Link to="/how-to-play" className="link mt-6 inline-flex min-h-11 items-center">{t('howToPlay')}</Link>
      </div>
    </main>
  );
}
