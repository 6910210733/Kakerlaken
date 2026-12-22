import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { IdentityFields, nameIsValid } from '../components/IdentityFields.tsx';
import { PageShell } from '../components/ui.tsx';
import { useSubmit } from '../hooks/useSubmit.ts';
import { useT } from '../i18n/index.ts';
import { request } from '../socket/client.ts';
import { useGame } from '../store/game.ts';
import { useSettings } from '../store/settings.ts';

export function PlayPage() {
  const t = useT();
  const { name, avatar } = useSettings();
  const room = useGame((s) => s.room);
  const { busy, error, submit } = useSubmit();
  const [tried, setTried] = useState(false);
  if (room) return <Navigate to={`/room/${room.code}`} replace />;
  return (
    <PageShell title={t('quickTitle')}>
      <p className="mb-6 text-dim">{t('quickIntro')}</p>
      <form noValidate className="panel space-y-6 p-6 sm:p-8" onSubmit={(e) => {
        e.preventDefault();
        setTried(true);
        if (nameIsValid(name)) void submit(() => request('room:quickPlay', { name, avatar }));
      }}>
        <IdentityFields showErrors={tried} />
        {error && <p role="alert" className="text-blood">{error}</p>}
        <button className="btn btn-brass min-h-13 w-full text-lg" disabled={busy}>{t('findTable')}</button>
      </form>
    </PageShell>
  );
}
