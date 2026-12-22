import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { CardBack, CardFace } from '../components/Card.tsx';
import { PageShell } from '../components/ui.tsx';
import { useT } from '../i18n/index.ts';

const Rule = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="space-y-2"><h2 className="text-3xl text-gold">{title}</h2>{children}</section>
);
const Mini = ({ children, tilt }: { children: ReactNode; tilt: number }) => (
  <span className="drop-shadow-card relative -ml-6 block aspect-[5/7] w-24 first:ml-0 sm:w-32" style={{ rotate: `${tilt}deg` }}>{children}</span>
);

export function HowToPlayPage() {
  const t = useT();
  return (
    <PageShell title={t('howToPlay')}>
      <p className="text-2xl leading-snug">{t('howIntro')}</p>
      <div className="my-10 flex justify-center" aria-hidden="true">
        <Mini tilt={-9}><CardFace creature="toad" /></Mini><Mini tilt={-2}><CardFace creature="rat" /></Mini><Mini tilt={5}><CardBack /></Mini><Mini tilt={12}><CardFace creature="fly" /></Mini>
      </div>
      <div className="panel mb-10 flex flex-wrap items-center justify-between gap-4 p-6">
        <div><h2 className="text-3xl text-gold">{t('tryIt')}</h2><p className="text-dim">{t('tryItText')}</p></div>
        <Link to="/how-to-play/lesson" className="btn btn-brass">{t('startLesson')}</Link>
      </div>
      <div className="space-y-9 text-[1.12rem] leading-relaxed">
        <Rule title={t('h1')}><p>{t('p1')}</p></Rule>
        <Rule title={t('h2')}><p>{t('p2')}</p></Rule>
        <Rule title={t('h3')}><p>{t('p3')}</p></Rule>
        <Rule title={t('h4')}><p>{t('p4')}</p></Rule>
        <Rule title={t('h5')}><p>{t('p5')}</p><p>{t('p5b')}</p></Rule>
        <Rule title={t('h6')}><p>{t('p6')}</p></Rule>
        <Rule title={t('h7')}><ul className="list-disc space-y-1 pl-6 marker:text-gold"><li>{t('p7a')}</li><li>{t('p7b')}</li></ul><p>{t('p7c')}</p></Rule>
        <Rule title={t('h8')}><ol className="list-decimal space-y-2 pl-6 marker:text-gold"><li>{t('ex1')}</li><li>{t('ex2')}</li><li>{t('ex3')}</li><li>{t('ex4')}</li></ol></Rule>
        <Rule title={t('h9')}><p>{t('p9')}</p></Rule>
      </div>
      <Link to="/play" className="btn btn-brass mt-10 min-h-13 w-full text-lg">{t('playNow')}</Link>
    </PageShell>
  );
}
