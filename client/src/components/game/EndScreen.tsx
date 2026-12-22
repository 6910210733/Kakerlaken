import type { PlayerId, PublicGame } from '@kakerlaken/shared';
import { motion } from 'framer-motion';
import { useT } from '../../i18n/index.ts';
import { useMotionOn } from '../../store/settings.ts';
import { CardFace } from '../Card.tsx';
import { Embers } from '../Embers.tsx';
import { Seal } from '../Seal.tsx';

export function EndScreen({ game, me, onLobby, onLeave }: { game: PublicGame; me: PlayerId; onLobby: () => void; onLeave: () => void }) {
  const t = useT();
  const moving = useMotionOn();
  const { loserId, reason, creature } = game.result!;
  const loser = game.seats.find((s) => s.playerId === loserId)!;
  const mine = loserId === me;
  const wait = moving && reason !== 'forfeit' ? 2.6 : 0.2; // the last card turns over first
  const why = reason === 'fourOfAKind' ? t(mine ? 'lostFourYou' : 'lostFour', { name: loser.name, creature: t(creature!) })
    : reason === 'emptyHand' ? t(mine ? 'lostEmptyYou' : 'lostEmpty', { name: loser.name }) : t('lostLeft', { name: loser.name });
  return (
    <motion.section role="alertdialog" aria-labelledby="end-title" aria-describedby="end-why" className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-5 text-center"
      style={{ background: mine ? 'radial-gradient(#4a1414f2, #100808fa 70%)' : 'radial-gradient(#3b2b14f2, #10100ffa 70%)' }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: wait, duration: 0.6 }}>
      {!mine && <Embers count={70} />}
      <div className="relative max-w-xl">
        {creature
          ? (
            <div className="mb-8 flex justify-center" aria-hidden="true">
              {[-1.5, -0.5, 0.5, 1.5].map((offset, i) => (
                <motion.div key={i} className="drop-shadow-card relative -mx-3 aspect-[5/7] w-[min(7.5rem,22vw)]"
                  initial={{ y: -260, rotate: offset * 40, opacity: 0 }} animate={{ y: Math.abs(offset) * 10, rotate: offset * 8, opacity: 1 }}
                  transition={{ delay: wait + 0.35 + i * 0.16, type: 'spring', stiffness: 170, damping: 17 }}><CardFace creature={creature} /></motion.div>
              ))}
            </div>
          )
          : <Seal index={loser.avatar} className="mx-auto mb-6 size-28 grayscale" />}
        <motion.h2 id="end-title" className={`text-6xl sm:text-8xl ${mine ? 'text-blood' : 'text-gold'}`} initial={{ scale: 1.25, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: wait + 0.95, duration: 0.5 }}>
          {t(mine ? 'youLost' : 'youSurvived')}
        </motion.h2>
        <p id="end-why" className="mt-3 text-xl">{why}{mine ? ` ${t('everyoneElseWins')}` : ''}</p>
        <p className="mt-1 text-dim">{t('roundsPlayed', { n: game.round })}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <button className="btn btn-brass min-w-48" onClick={onLobby}>{t('backToLobby')}</button>
          <button className="btn min-w-48" onClick={onLeave}>{t('leaveRoom')}</button>
        </div>
      </div>
    </motion.section>
  );
}
