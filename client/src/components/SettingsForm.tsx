import { useEffect, useState, type ReactNode } from 'react';
import { audio } from '../audio/AudioManager.ts';
import { useT, type Key } from '../i18n/index.ts';
import { useSettings, type Quality } from '../store/settings.ts';
import { LanguageSwitch } from './ui.tsx';

function Volume({ label, name }: { label: string; name: 'master' | 'music' | 'sfx' }) {
  const value = useSettings((s) => s[name]);
  const set = useSettings((s) => s.set);
  return (
    <label className="grid grid-cols-[1fr_auto] items-center gap-x-3">
      <span>{label}</span><span className="text-dim">{Math.round(value * 100)}%</span>
      <input type="range" min={0} max={1} step={0.05} value={value} className="col-span-2"
        onChange={(e) => set({ [name]: Number(e.target.value) })} onPointerUp={() => name !== 'music' && audio.play('place')} />
    </label>
  );
}

function Toggle({ label, hint, checked, disabled, onChange }: { label: string; hint?: string; checked: boolean; disabled?: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className={`flex min-h-11 items-center justify-between gap-4 ${disabled ? 'opacity-50' : 'cursor-pointer'}`}>
      <span>{label}{hint && <span className="block text-[0.95rem] text-dim">{hint}</span>}</span>
      <input type="checkbox" role="switch" className="peer sr-only" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden="true" className="relative h-7 w-13 shrink-0 rounded-[3px] border border-[#5e4c30] bg-[#0c0b0a] shadow-[inset_0_2px_5px_#000] peer-focus-visible:outline-2 peer-focus-visible:outline-gold after:absolute after:left-0.5 after:top-0.5 after:h-5.5 after:w-5.5 after:rounded-[2px] after:bg-[#6d6353] after:transition-transform peer-checked:after:translate-x-6 peer-checked:after:bg-gold" />
    </label>
  );
}

const Section = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-4 border-t border-oldgold/30 pt-5 first:border-0 first:pt-0"><h2 className="text-2xl text-gold">{title}</h2>{children}</section>
);

export function SettingsForm() {
  const t = useT();
  const s = useSettings();
  const [full, setFull] = useState(!!document.fullscreenElement);
  useEffect(() => {
    const update = () => setFull(!!document.fullscreenElement);
    document.addEventListener('fullscreenchange', update);
    return () => document.removeEventListener('fullscreenchange', update);
  }, []);
  return (
    <div className="space-y-6">
      <Section title={t('sound')}>
        <Toggle label={t('mute')} checked={s.muted} onChange={(muted) => s.set({ muted })} />
        <Volume label={t('masterVolume')} name="master" />
        <Volume label={t('musicVolume')} name="music" />
        <Volume label={t('sfxVolume')} name="sfx" />
      </Section>
      <Section title={t('display')}>
        <Toggle label={t('animations')} hint={t('animationsHint')} checked={s.animations} onChange={(animations) => s.set({ animations })} />
        <Toggle label={t('reducedMotion')} hint={t('reducedHint')} checked={s.reducedMotion} onChange={(reducedMotion) => s.set({ reducedMotion })} />
        <Toggle label={t('fullscreen')} hint={document.fullscreenEnabled ? undefined : t('fullscreenUnavailable')} disabled={!document.fullscreenEnabled} checked={full}
          onChange={(on) => void (on ? document.documentElement.requestFullscreen() : document.exitFullscreen()).catch(() => {})} />
        <fieldset>
          <legend className="mb-2">{t('quality')}</legend>
          <div className="grid grid-cols-3 gap-2">
            {(['low', 'medium', 'high'] as Quality[]).map((q) => (
              <button key={q} type="button" aria-pressed={s.quality === q} onClick={() => s.set({ quality: q })} className={`btn px-2 ${s.quality === q ? 'btn-brass' : ''}`}>{t(q as Key)}</button>
            ))}
          </div>
        </fieldset>
        <div className="flex items-center justify-between"><span>{t('language')}</span><LanguageSwitch /></div>
      </Section>
      <p className="text-[0.95rem] text-dim">{t('savedHere')}</p>
    </div>
  );
}
