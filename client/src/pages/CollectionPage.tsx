import { CREATURES, type Creature } from '@kakerlaken/shared';
import { motion, useMotionValue, useSpring } from 'framer-motion';
import { useState } from 'react';
import { audio } from '../audio/AudioManager.ts';
import { FlipCard } from '../components/Card.tsx';
import { ACCENT } from '../components/creatures.ts';
import { PageShell } from '../components/ui.tsx';
import { useT, type Key } from '../i18n/index.ts';
import { useMotionOn } from '../store/settings.ts';

export function CollectionPage() {
  const t = useT();
  const moving = useMotionOn();
  const [selected, setSelected] = useState<Creature>('cockroach');
  const [faceUp, setFaceUp] = useState(true);
  const rotateX = useSpring(useMotionValue(0), { stiffness: 150, damping: 18 });
  const rotateY = useSpring(useMotionValue(0), { stiffness: 150, damping: 18 });
  const turn = () => { setFaceUp((up) => !up); audio.play('flip'); };
  return (
    <PageShell title={t('cardCollection')} wide>
      <p className="mb-8 max-w-prose text-dim">{t('collectionIntro')}</p>
      <div className="grid gap-10 lg:grid-cols-[22rem_1fr] lg:items-start">
        <section className="lg:sticky lg:top-6" aria-live="polite">
          <motion.button onClick={turn} aria-label={t('turnOver')} style={{ rotateX, rotateY, transformPerspective: 900 }} className="mx-auto block w-[min(20rem,78vw)]"
            onPointerMove={(e) => {
              if (!moving || e.pointerType === 'touch') return;
              const box = e.currentTarget.getBoundingClientRect();
              rotateY.set(((e.clientX - box.left) / box.width - 0.5) * 18);
              rotateX.set(((e.clientY - box.top) / box.height - 0.5) * -14);
            }}
            onPointerLeave={() => { rotateX.set(0); rotateY.set(0); }}>
            <FlipCard creature={selected} faceUp={faceUp} large />
          </motion.button>
          <h2 className="mt-5 text-4xl" style={{ color: ACCENT[selected] }}>{t(selected)}</h2>
          <p className="mt-1 text-lg">{t(`${selected}Text` as Key)}</p>
          <p className="mt-2 text-dim">{t('inDeck')}</p>
        </section>
        <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4 sm:gap-5">
          {CREATURES.map((creature) => (
            <li key={creature}>
              <motion.button whileHover={moving ? { y: -8 } : undefined} aria-pressed={selected === creature} aria-label={t(creature)}
                onClick={() => {
                  if (selected === creature) return turn();
                  setSelected(creature); setFaceUp(true); audio.play('select');
                  if (innerWidth < 1024) scrollTo({ top: 120, behavior: moving ? 'smooth' : 'auto' });
                }}
                className={`block w-full rounded-lg transition-[box-shadow] ${selected === creature ? 'shadow-[0_0_0_2px_#C6A15B,0_0_30px_#c6a15b55]' : ''}`}>
                <FlipCard creature={creature} faceUp />
              </motion.button>
            </li>
          ))}
        </ul>
      </div>
    </PageShell>
  );
}
