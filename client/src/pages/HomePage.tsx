import { Link } from 'react-router-dom';
import { Embers } from '../components/Embers.tsx';
import { LanguageSwitch } from '../components/ui.tsx';
import { useT } from '../i18n/index.ts';
import { useGame } from '../store/game.ts';

export function HomePage() {
  const t = useT();
  const { room, online, connection } = useGame();
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden">
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet="/art/home-tall.webp" />
        <img src="/art/home-wide.webp" alt="" className="absolute inset-0 -z-20 h-full w-full object-cover object-[70%_50%] landscape:left-[7%]" />
      </picture>
      <div aria-hidden="true" className="flicker absolute inset-0 -z-10 bg-[radial-gradient(circle_at_72%_45%,#ff9d3a1c,transparent_45%)]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[linear-gradient(#10100fd9_45%,#10100f59_72%,transparent)] landscape:bg-[linear-gradient(90deg,#10100f_7%,#10100fcc_24%,#10100f80_42%,transparent_64%)]" />
      <Embers />

      <div className="relative flex justify-end p-3 sm:p-5"><LanguageSwitch /></div>
      <div className="relative flex w-full max-w-xl grow flex-col justify-center portrait:justify-start portrait:pt-[3dvh] px-6 pb-10 sm:px-12 lg:ml-[4vw]">
        <h1 className="text-[clamp(4rem,17vw,7rem)] leading-[0.78] text-[#dfbf83] [text-shadow:0_2px_0_#5b431d,0_6px_22px_#000]" lang="de">
          Kakerlaken<br />Poker
        </h1>
        <p className="mt-4 font-display text-3xl text-ink">{t('onlineEdition')}</p>
        <p className="mt-2 max-w-sm text-xl text-[#cfc5b4]">{t('tagline')}</p>

        <nav className="mt-8 max-w-sm">
          {room
            ? <Link to={`/room/${room.code}`} className="btn btn-brass min-h-14 w-full text-xl">{t('returnToRoom', { code: room.code })}</Link>
            : (
              <>
                <Link to="/play" className="btn btn-brass min-h-14 w-full text-xl">{t('playNow')}</Link>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <Link to="/create" className="btn">{t('createRoom')}</Link>
                  <Link to="/join" className="btn">{t('joinRoom')}</Link>
                </div>
              </>
            )}
          <div className="mt-4 flex flex-wrap gap-x-6">
            {([['/how-to-play', 'howToPlay'], ['/collection', 'cardCollection'], ['/settings', 'settings']] as const).map(([to, key]) => (
              <Link key={to} to={to} className="link flex min-h-11 items-center">{t(key)}</Link>
            ))}
          </div>
        </nav>
        <p className="mt-5 text-[#b9ad9a]" aria-live="polite">
          {connection !== 'online' ? t('connecting') : online === 1 ? t('onlineOne') : t('onlineMany', { n: online })}
        </p>
      </div>
    </main>
  );
}
