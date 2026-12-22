import { CREATURES, type Creature } from '@kakerlaken/shared';
import { audio } from '../audio/AudioManager.ts';
import { useT } from '../i18n/index.ts';
import { ACCENT } from './creatures.ts';

export const Thumb = ({ creature, className = '' }: { creature: Creature; className?: string }) => (
  <img src={`/art/thumb/${creature}.webp`} alt="" draggable={false} className={`rounded-[3px] border-2 object-cover ${className}`} style={{ borderColor: ACCENT[creature] }} />
);

export function ClaimPicker({ value, onChange }: { value: Creature | null; onChange: (creature: Creature) => void }) {
  const t = useT();
  return (
    <div role="group" aria-label={t('pickClaim')} className="grid grid-cols-4 gap-1.5">
      {CREATURES.map((creature) => (
        <button key={creature} type="button" aria-pressed={value === creature} onClick={() => { audio.play('select'); onChange(creature); }}
          className={`flex min-h-11 flex-col items-center gap-0.5 rounded-[3px] border p-1 leading-tight transition-colors
            ${value === creature ? 'border-gold bg-gold/25 text-ink' : 'border-transparent bg-black/45 text-[#cfc5b4] hover:border-oldgold'}`}>
          <Thumb creature={creature} className="size-9 sm:size-11" />
          <span className="text-[0.82rem] sm:text-[0.95rem]">{t(creature)}</span>
        </button>
      ))}
    </div>
  );
}
