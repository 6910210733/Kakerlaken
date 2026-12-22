import { MAX_PLAYERS, MIN_PLAYERS } from '@kakerlaken/shared';
import { useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { IdentityFields, nameIsValid } from '../components/IdentityFields.tsx';
import { CopyButton, inviteLink, PageShell } from '../components/ui.tsx';
import { useSubmit } from '../hooks/useSubmit.ts';
import { useT } from '../i18n/index.ts';
import { request } from '../socket/client.ts';
import { useGame } from '../store/game.ts';
import { useSettings } from '../store/settings.ts';

export function CreateRoomPage() {
  const t = useT();
  const { name, avatar } = useSettings();
  const room = useGame((s) => s.room);
  const { busy, error, submit } = useSubmit();
  const [tried, setTried] = useState(false);
  const [maxPlayers, setMaxPlayers] = useState(4);
  const [isPublic, setPublic] = useState(false);
  const [created, setCreated] = useState<string | null>(null);

  if (created && room?.code === created) {
    return (
      <PageShell title={t('roomCreated', { code: created })}>
        <div className="panel space-y-5 p-6 sm:p-8">
          <p>{t('roomCreatedHint')}</p>
          <p className="field flex items-center break-all">{inviteLink(created)}</p>
          <div className="flex flex-wrap gap-3">
            <CopyButton text={inviteLink(created)} label={t('copyLink')} className="btn grow" />
            <Link to={`/room/${created}`} className="btn btn-brass grow">{t('goToLobby')}</Link>
          </div>
        </div>
      </PageShell>
    );
  }
  if (room && !busy) return <Navigate to={`/room/${room.code}`} replace />;

  return (
    <PageShell title={t('createTitle')}>
      <p className="mb-6 text-dim">{t('createIntro')}</p>
      <form noValidate className="panel space-y-6 p-6 sm:p-8" onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (nameIsValid(name)) void submit(async () => setCreated((await request('room:create', { name, avatar, maxPlayers, isPublic })).code));
      }}>
        <IdentityFields showErrors={tried} />
        <fieldset>
          <legend className="mb-1 font-medium">{t('maxPlayers')}</legend>
          <div className="grid grid-cols-7 gap-1.5">
            {Array.from({ length: MAX_PLAYERS - MIN_PLAYERS + 1 }, (_, i) => i + MIN_PLAYERS).map((n) => (
              <button key={n} type="button" aria-pressed={maxPlayers === n} aria-label={t('playersN', { n })} onClick={() => setMaxPlayers(n)}
                className={`btn px-0 text-xl ${maxPlayers === n ? 'btn-brass' : ''}`}>{n}</button>
            ))}
          </div>
        </fieldset>
        <fieldset>
          <legend className="mb-1 font-medium">{t('visibility')}</legend>
          {([[false, 'privateRoom', 'privateHint'], [true, 'publicRoom', 'publicHint']] as const).map(([value, label, hint]) => (
            <label key={label} className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
              <input type="radio" name="visibility" className="mt-1.5 size-4 accent-gold" checked={isPublic === value} onChange={() => setPublic(value)} />
              <span>{t(label)}<span className="block text-[0.95rem] text-dim">{t(hint)}</span></span>
            </label>
          ))}
        </fieldset>
        {error && <p role="alert" className="text-blood">{error}</p>}
        <button className="btn btn-brass min-h-13 w-full text-lg" disabled={busy}>{t('createRoom')}</button>
      </form>
    </PageShell>
  );
}
