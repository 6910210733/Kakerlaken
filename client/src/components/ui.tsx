import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { audio } from '../audio/AudioManager.ts';
import { useT } from '../i18n/index.ts';
import { useGame } from '../store/game.ts';
import { useSettings, type Language } from '../store/settings.ts';

const PATHS = {
  back: 'M15 5l-7 7 7 7', close: 'M6 6l12 12M18 6L6 18', copy: 'M9 9h10v11H9zM5 15V4h10', log: 'M5 6h14M5 12h14M5 18h9',
  gear: 'M12 8.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7ZM12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M18.7 5.3l-2.1 2.1M7.4 16.6l-2.1 2.1',
  door: 'M13 4H5v16h8M10 12h11M17 8l4 4-4 4', eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
};
export const Icon = ({ name, className = 'size-5' }: { name: keyof typeof PATHS; className?: string }) => (
  <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 ${className}`}>
    <path d={PATHS[name]} />
  </svg>
);

export function PageShell({ title, children, wide = false }: { title: string; children: ReactNode; wide?: boolean }) {
  const t = useT();
  return (
    <main className="page-bg min-h-dvh px-4 pb-16 pt-4 sm:px-8">
      <div className={`mx-auto ${wide ? 'max-w-6xl' : 'max-w-xl'}`}>
        <nav className="flex items-center justify-between">
          <Link to="/" className="-ml-2 flex min-h-11 items-center gap-1 px-2 text-dim hover:text-ink"><Icon name="back" />{t('home')}</Link>
          <LanguageSwitch />
        </nav>
        <h1 className="mb-6 mt-6 text-5xl text-gold sm:text-6xl">{title}</h1>
        {children}
      </div>
    </main>
  );
}

export function LanguageSwitch() {
  const t = useT();
  const { language, set } = useSettings();
  return (
    <div role="group" aria-label={t('language')} className="flex">
      {([['en', 'English'], ['th', 'ไทย']] as [Language, string][]).map(([code, label]) => (
        <button key={code} lang={code} aria-pressed={language === code} onClick={() => set({ language: code })}
          className={`min-h-11 px-3 ${language === code ? 'text-gold underline underline-offset-4' : 'text-dim hover:text-ink'}`}>
          {label}
        </button>
      ))}
    </div>
  );
}

/** Native dialog: focus trap, Escape and inert background come with it. */
export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useT();
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="panel m-auto max-h-[90dvh] w-[min(30rem,calc(100vw-1.5rem))] overflow-y-auto p-0 text-ink backdrop:bg-black/75">
      <div className="p-6">
        <div className="mb-4 flex items-start justify-between gap-4">
          <h2 className="text-3xl text-gold">{title}</h2>
          <button onClick={onClose} aria-label={t('close')} className="-mr-2 -mt-1 grid size-11 place-items-center text-dim hover:text-ink"><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

export function Toasts() {
  const toasts = useGame((s) => s.toasts);
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 top-14 z-[60] flex flex-col items-center gap-2 px-4">
      <AnimatePresence>
        {toasts.map((toast) => (
          <motion.p key={toast.id} layout initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className={`panel max-w-md px-5 py-2.5 text-center ${toast.tone === 'error' ? 'border-danger! text-[#f0b9b4]' : ''}`}>
            {toast.text}
          </motion.p>
        ))}
      </AnimatePresence>
    </div>
  );
}

/** Clipboard API needs HTTPS; the fallback keeps copying alive on a home network address. */
async function copyText(text: string): Promise<void> {
  if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
  const area = Object.assign(document.createElement('textarea'), { value: text });
  document.body.append(area);
  area.select();
  document.execCommand('copy');
  area.remove();
}

export function CopyButton({ text, label, className = 'btn' }: { text: string; label: string; className?: string }) {
  const t = useT();
  const [done, setDone] = useState(false);
  return (
    <button type="button" className={className} onClick={() => copyText(text).then(() => {
      audio.play('select');
      setDone(true);
      setTimeout(() => setDone(false), 1800);
    })}>
      <Icon name="copy" className="size-4" /><span aria-live="polite">{done ? t('copied') : label}</span>
    </button>
  );
}

export const inviteLink = (code: string) => `${location.origin}/join/${code}`;
