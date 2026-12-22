import { CREATURES, LOSING_SET, type Card, type PublicSeat } from '@kakerlaken/shared';
import { useT } from '../../i18n/index.ts';
import { Thumb } from '../ClaimPicker.tsx';
import { Seal } from '../Seal.tsx';
import { Icon } from '../ui.tsx';
import { anchor } from './anchors.ts';

export const countByCreature = (cards: Card[]) =>
  CREATURES.map((creature) => ({ creature, count: cards.filter((c) => c.creature === creature).length })).filter((c) => c.count > 0);

/** Face-up cards as one tile per creature. The number is what matters: at four, the game is over. */
export function Collected({ cards, className = 'max-w-7' }: { cards: Card[]; className?: string }) {
  const t = useT();
  return (
    <ul className="flex min-w-0 gap-1">
      {countByCreature(cards).map(({ creature, count }) => (
        <li key={creature} title={`${t(creature)}: ${count}`} aria-label={`${t(creature)}: ${count}`} className={`relative aspect-square min-w-0 flex-1 ${className}`}>
          <Thumb creature={creature} className={`h-full w-full ${count >= LOSING_SET - 1 ? 'shadow-[0_0_0_2px_#d8716a]' : ''}`} />
          <span className={`absolute -bottom-1 -right-1 grid size-[1.05rem] place-items-center rounded-full text-[0.8rem] font-bold leading-none ${count >= LOSING_SET - 1 ? 'bg-[#b23c3c] text-white' : 'bg-night text-ink ring-1 ring-oldgold'}`}>{count}</span>
        </li>
      ))}
    </ul>
  );
}

export const HandCount = ({ n }: { n: number }) => {
  const t = useT();
  return (
    <span title={t('cardsInHand', { n })} aria-label={t('cardsInHand', { n })} className="relative grid h-7 w-5 shrink-0 place-items-center">
      <img src="/art/back-s.webp" alt="" className="absolute inset-0 h-full w-full brightness-50" /><b className="relative text-[0.9rem] leading-none text-white">{n}</b>
    </span>
  );
};

export function Seat({ seat, acting, selectable, dimmed, selected, onClick }: {
  seat: PublicSeat; acting: boolean; selectable: boolean; dimmed: boolean; selected: boolean; onClick: () => void;
}) {
  const t = useT();
  return (
    <button ref={anchor(seat.playerId)} onClick={onClick} aria-pressed={selectable ? selected : undefined}
      className={`relative w-full min-w-0 rounded-[4px] border bg-[#15120fd9] p-1.5 text-left transition-[border-color,box-shadow,opacity] md:p-2.5
        ${selected ? 'border-gold bg-[#3b2d18]! shadow-[0_0_0_2px_#C6A15B,0_0_28px_#c6a15b88]'
          : acting ? 'border-gold shadow-[0_0_22px_#c6a15b66]'
          : selectable ? 'border-gold/80 shadow-[0_0_14px_#c6a15b40] hover:bg-[#2b2114]' : 'border-[#4b3d28]'}
        ${dimmed ? 'opacity-45' : ''}`}>
      <span className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-2 gap-y-0.5 md:gap-y-2">
        <span className={`relative max-md:row-span-2 ${seat.connected ? '' : 'grayscale'}`}>
          <Seal index={seat.avatar} className="size-9 md:size-10" />
          {acting && <span className="flicker absolute -inset-1 -z-10 rounded-full bg-[radial-gradient(#ffb257aa,transparent_70%)]" />}
        </span>
        <span className="flex min-w-0 items-center justify-between gap-1">
          <span className="min-w-0">
            <span className="block truncate font-medium leading-tight">{seat.name}</span>
            {!seat.connected && <span className="block text-[0.85rem] leading-tight text-blood max-md:hidden">{t('offline')}</span>}
          </span>
          <HandCount n={seat.handCount} />
        </span>
        <span className="flex h-6 min-w-0 items-start md:col-span-2 md:h-7">
          {!seat.connected && <span className="mr-2 text-[0.85rem] leading-5 text-blood md:hidden">{t('offline')}</span>}
          {seat.collected.length > 0
            ? <span className="min-w-0 grow"><Collected cards={seat.collected} className="max-w-5.5 md:max-w-7" /></span>
            : seat.connected && <span className="text-[0.85rem] leading-5 text-dim">{t('nothingCollected')}</span>}
        </span>
      </span>
      {selected && <Icon name="back" className="absolute -right-1.5 -top-1.5 size-5 rotate-[-90deg] rounded-full bg-gold p-0.5 text-night" />}
    </button>
  );
}
