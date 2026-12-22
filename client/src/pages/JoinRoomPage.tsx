import { ROOM_CODE_LENGTH, ROOM_CODE_PATTERN, type RoomSummary } from '@kakerlaken/shared';
import { useCallback, useEffect, useState } from 'react';
import { Navigate, useParams } from 'react-router-dom';
import { IdentityFields, nameIsValid } from '../components/IdentityFields.tsx';
import { PageShell } from '../components/ui.tsx';
import { useSubmit } from '../hooks/useSubmit.ts';
import { useT } from '../i18n/index.ts';
import { request, type RequestError } from '../socket/client.ts';
import { useGame } from '../store/game.ts';
import { useSettings } from '../store/settings.ts';

export function JoinRoomPage() {
  const t = useT();
  const { name, avatar } = useSettings();
  const room = useGame((s) => s.room);
  const isOnline = useGame((s) => s.connection === 'online');
  const { busy, error, submit } = useSubmit();
  const [code, setCode] = useState((useParams().code ?? '').toUpperCase());
  const [tried, setTried] = useState(false);
  const [found, setFound] = useState<RoomSummary | RequestError['code'] | null>(null);
  const [tables, setTables] = useState<RoomSummary[] | null>(null);
  const complete = ROOM_CODE_PATTERN.test(code);

  const loadTables = useCallback(() => request('room:list', {}).then(setTables, () => setTables([])), []);
  useEffect(() => { if (isOnline) void loadTables(); }, [isOnline, loadTables]);

  // Look the room up as soon as the code is complete, before asking for anything else.
  useEffect(() => {
    setFound(null);
    if (!complete || !isOnline) return;
    let current = true;
    request('room:check', { code }).then((r) => current && setFound(r), (e: RequestError) => current && setFound(e.code));
    return () => { current = false; };
  }, [code, complete, isOnline]);

  if (room) return <Navigate to={`/room/${room.code}`} replace />;
  const codeProblem = typeof found === 'string' ? t(found) : tried && !complete ? t('codeHint') : null;

  return (
    <PageShell title={t('joinTitle')}>
      <form noValidate className="panel space-y-6 p-6 sm:p-8" onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (complete && nameIsValid(name)) void submit(() => request('room:join', { name, avatar, code }));
      }}>
        <label className="block">
          <span className="mb-1 block font-medium">{t('roomCode')}</span>
          <input className="field text-center text-3xl! font-bold uppercase tracking-[0.18em]" value={code} maxLength={ROOM_CODE_LENGTH}
            autoComplete="off" autoCapitalize="characters" spellCheck={false} aria-invalid={!!codeProblem} aria-describedby="code-hint"
            onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
          <span id="code-hint" aria-live="polite" className={`mt-1 block text-[0.95rem] ${codeProblem ? 'text-blood' : found ? 'text-leaf' : 'text-dim'}`}>
            {codeProblem ?? (found && typeof found === 'object' ? t('hostedBy', { name: found.hostName, a: found.playerCount, b: found.maxPlayers }) : t('codeHint'))}
          </span>
        </label>
        <IdentityFields showErrors={tried} />
        {error && <p role="alert" className="text-blood">{error}</p>}
        <button className="btn btn-brass min-h-13 w-full text-lg" disabled={busy}>{t('joinRoom')}</button>
      </form>

      <section className="mt-10">
        <div className="flex items-center justify-between"><h2 className="text-3xl text-gold">{t('openTables')}</h2><button className="link min-h-11 px-2" onClick={() => void loadTables()}>{t('refresh')}</button></div>
        {tables?.length === 0 && <p className="mt-2 text-dim">{t('noOpenTables')}</p>}
        <ul className="mt-2 divide-y divide-oldgold/30">
          {tables?.map((table) => (
            <li key={table.code} className="flex items-center justify-between gap-4 py-3">
              <span><span className="font-medium">{table.hostName}</span><span className="block text-dim">{t('of', { a: table.playerCount, b: table.maxPlayers })}</span></span>
              <button className="btn" onClick={() => { setCode(table.code); scrollTo({ top: 0, behavior: 'smooth' }); }}>{t('join')}</button>
            </li>
          ))}
        </ul>
      </section>
    </PageShell>
  );
}
