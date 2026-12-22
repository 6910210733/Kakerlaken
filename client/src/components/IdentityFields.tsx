import { AVATAR_COUNT, NAME_MAX, NAME_MIN } from '@kakerlaken/shared';
import { useT } from '../i18n/index.ts';
import { useSettings } from '../store/settings.ts';
import { Seal } from './Seal.tsx';

/** Same rule as the server, so mistakes show before sending. The server still checks. */
export const nameIsValid = (name: string) => {
  const clean = name.trim().replace(/\s+/g, ' ');
  return [...clean].length >= NAME_MIN && [...clean].length <= NAME_MAX && /^[\p{L}\p{M}\p{N} _.'-]+$/u.test(clean);
};

export function IdentityFields({ showErrors }: { showErrors: boolean }) {
  const t = useT();
  const { name, avatar, set } = useSettings();
  const wrong = showErrors && !nameIsValid(name);
  return (
    <>
      <label className="block">
        <span className="mb-1 block font-medium">{t('yourName')}</span>
        <input className="field" value={name} maxLength={40} autoComplete="nickname" placeholder={t('namePlaceholder')}
          aria-invalid={wrong} aria-describedby="name-hint" onChange={(e) => set({ name: e.target.value })} />
        <span id="name-hint" className={`mt-1 block text-[0.95rem] ${wrong ? 'text-blood' : 'text-dim'}`}>{t('nameHint')}</span>
      </label>
      <fieldset>
        <legend className="mb-1 font-medium">{t('yourSeal')}</legend>
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: AVATAR_COUNT }, (_, i) => (
            <label key={i} className="relative cursor-pointer rounded-full p-1 has-checked:bg-gold/25 has-checked:ring-2 has-checked:ring-gold has-focus-visible:outline-2 has-focus-visible:outline-gold">
              <input type="radio" name="seal" className="absolute inset-0 cursor-pointer opacity-0" checked={avatar === i} aria-label={`${t('yourSeal')} ${i + 1}`} onChange={() => set({ avatar: i })} />
              <Seal index={i} className="size-11" />
            </label>
          ))}
        </div>
      </fieldset>
    </>
  );
}
