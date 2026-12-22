import type { Creature } from '@kakerlaken/shared';
import { motion } from 'framer-motion';
import type { CSSProperties } from 'react';
import { useT } from '../i18n/index.ts';
import { useMotionOn } from '../store/settings.ts';
import { ACCENT } from './creatures.ts';

/** `width` decides the size; the 5:7 shape and the lettering follow. */
export function CardFace({ creature, large = false }: { creature: Creature; large?: boolean }) {
  const t = useT();
  const size = large ? '' : '-s';
  return (
    <div className="absolute inset-0 overflow-hidden rounded-[5.4%/3.9%] bg-night [container-type:inline-size]" style={{ '--accent': ACCENT[creature] } as CSSProperties}>
      <span className="absolute left-1/2 top-[1.2%] h-[6%] w-[9%] -translate-x-1/2 bg-[radial-gradient(circle_at_40%_35%,#fff9,var(--accent)_35%,#000_115%)]" />
      <img src={`/art/${creature}${size}.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full [clip-path:inset(4%_3%_15%)]" />
      <img src={`/art/frame${size}.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full" />
      <span className="absolute inset-x-[9%] top-[86.4%] flex h-[8.4%] items-center justify-center whitespace-nowrap font-display text-[10.4cqw] leading-none text-[#e9cf9a] [text-shadow:0_1px_2px_#000]">
        {t(creature)}
      </span>
    </div>
  );
}

export function CardBack({ large = false }: { large?: boolean }) {
  return <img src={`/art/back${large ? '' : '-s'}.webp`} alt="" draggable={false} className="absolute inset-0 h-full w-full" />;
}

/**
 * Both sides, turning in 3D. The shadow sits outside: a filter on the turning element would flatten it.
 * `creature` null means the front is unknown, so there is nothing to show or leak.
 */
export function FlipCard({ creature, faceUp, large, startFaceDown = false }: {
  creature: Creature | null; faceUp: boolean; large?: boolean; startFaceDown?: boolean;
}) {
  const moving = useMotionOn();
  return (
    <div className="drop-shadow-card relative aspect-[5/7] w-full [perspective:900px]">
      <motion.div
        className="absolute inset-0 [transform-style:preserve-3d]"
        initial={startFaceDown && moving ? { rotateY: 180 } : false}
        animate={{ rotateY: faceUp ? 0 : 180 }}
        transition={moving ? { duration: 0.65, ease: [0.3, 0.7, 0.3, 1] } : { duration: 0 }}
      >
        <div className="face3d">{creature && <CardFace creature={creature} large={large} />}</div>
        <div className="face3d [transform:rotateY(180deg)]"><CardBack large={large} /></div>
      </motion.div>
    </div>
  );
}
