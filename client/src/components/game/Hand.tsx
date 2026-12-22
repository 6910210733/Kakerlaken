import { CREATURES, type Card } from '@kakerlaken/shared';
import { AnimatePresence, motion } from 'framer-motion';
import { useLayoutEffect, useRef, useState } from 'react';
import { audio } from '../../audio/AudioManager.ts';
import { useT } from '../../i18n/index.ts';
import { useMotionOn } from '../../store/settings.ts';
import { CardFace } from '../Card.tsx';

/** Overlaps as much as the width asks for, but leaves every card a finger's width; beyond that it scrolls. */
export function Hand({ cards, selectedId, onSelect, dealing }: { cards: Card[]; selectedId: string | null; onSelect: (id: string | null) => void; dealing: boolean }) {
  const t = useT();
  const moving = useMotionOn();
  const ref = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(600);
  useLayoutEffect(() => {
    const watch = new ResizeObserver(([entry]) => setWidth(entry!.contentRect.width));
    watch.observe(ref.current!);
    return () => watch.disconnect();
  }, []);

  const sorted = [...cards].sort((a, b) => CREATURES.indexOf(a.creature) - CREATURES.indexOf(b.creature));
  const [cardWidth, least] = width < 560 ? [84, 38] : [112, 26];
  const step = Math.max(least, Math.min(cardWidth * 0.86, (width - cardWidth - 16) / Math.max(1, cards.length - 1)));
  return (
    <div ref={ref} role="group" aria-label={t('yourHand')} className="overflow-x-auto overflow-y-hidden px-2 pb-2 pt-6 [scrollbar-width:thin]">
      {cards.length === 0 && <p className="mx-auto max-w-md py-8 text-center text-dim">{t('handEmpty')}</p>}
      <div className="mx-auto flex w-max" style={{ paddingRight: cardWidth - step }}>
        <AnimatePresence initial={dealing}>
          {sorted.map((card, i) => {
            const selected = card.id === selectedId;
            return (
              <motion.button key={card.id} layout={moving ? 'position' : false} aria-label={t(card.creature)} aria-pressed={selected}
                onClick={() => { audio.play('select'); onSelect(selected ? null : card.id); }}
                className="relative shrink-0 rounded-md" style={{ width: step, height: (cardWidth * 7) / 5, zIndex: selected ? 99 : i }}
                initial={{ opacity: 0, y: 70 }} animate={{ opacity: 1, y: selected ? -20 : 0 }} exit={{ opacity: 0, y: -90, transition: { duration: 0.2 } }}
                whileHover={{ y: selected ? -20 : -12 }}
                transition={{ type: 'spring', stiffness: 380, damping: 30, delay: dealing ? 1 + i * 0.03 : 0 }}>
                <span className={`drop-shadow-card absolute left-0 top-0 block h-full rounded-[6px] ${selected ? 'shadow-[0_0_0_3px_#C6A15B,0_0_26px_#c6a15baa]' : ''}`} style={{ width: cardWidth }}>
                  <CardFace creature={card.creature} />
                </span>
              </motion.button>
            );
          })}
        </AnimatePresence>
      </div>
    </div>
  );
}
