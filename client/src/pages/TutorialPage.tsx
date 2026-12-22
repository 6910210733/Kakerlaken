import type { Creature } from '@kakerlaken/shared';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { audio } from '../audio/AudioManager.ts';
import { CardFace, FlipCard } from '../components/Card.tsx';
import { ClaimPicker, Thumb } from '../components/ClaimPicker.tsx';
import { Seal } from '../components/Seal.tsx';
import { PageShell } from '../components/ui.tsx';
import { useT } from '../i18n/index.ts';

type Step =
  | { at: '1pick' } | { at: '1claim'; card: Creature } | { at: '1done'; card: Creature; claim: Creature }
  | { at: '2' } | { at: '2done'; right: boolean }
  | { at: '3' } | { at: '3pass' } | { at: '3done'; claim: Creature; believed: boolean } | { at: 'end' };

const HAND: Creature[] = ['rat', 'spider', 'scorpion'];

/** A fixed script, played locally. It teaches the moves; real games run on the server only. */
export function TutorialPage() {
  const t = useT();
  const [step, setStep] = useState<Step>({ at: '1pick' });
  const go = (next: Step, sound: Parameters<typeof audio.play>[0] = 'slide') => { audio.play(sound); setStep(next); };
  /** The card that ended up with Bram in lesson 1. */
  const [bramTook, setBramTook] = useState<Creature | null>(null);
  const flyWith = step.at === '2done' ? (step.right ? 'cleo' : 'you') : null;
  const lesson = step.at === 'end' ? 3 : Number(step.at[0]);

  const table = (card: Creature | null, faceUp: boolean) => <div key={step.at[0]} className="mx-auto w-36"><FlipCard creature={card} faceUp={faceUp} /></div>;
  const nextButton = (next: Step) => <button className="btn btn-brass" onClick={() => go(next)}>{t('next')}</button>;

  const view = () => {
    switch (step.at) {
      case '1pick': return { text: t('t1a'), body: (
        <div className="flex justify-center gap-3">{HAND.map((c) => (
          <button key={c} aria-label={t(c)} className="drop-shadow-card relative aspect-[5/7] w-26 transition-transform hover:-translate-y-2 sm:w-32" onClick={() => go({ at: '1claim', card: c }, 'select')}><CardFace creature={c} /></button>
        ))}</div>) };
      case '1claim': return { text: t('t1b'), body: <>{table(step.card, true)}<ClaimPicker value={null} onChange={(claim) => { setBramTook(step.card); go({ at: '1done', card: step.card, claim }); }} /></> };
      case '1done': return { text: t(step.card === step.claim ? 't1truth' : 't1lie'), body: <>{table(step.card, true)}{nextButton({ at: '2' })}</> };
      case '2': return { text: t('t2a'), body: <>{table(null, false)}<div className="grid grid-cols-2 gap-3">
        <button className="btn btn-true flex-col gap-0 py-2" onClick={() => go({ at: '2done', right: false }, 'flip')}><b>{t('trueBtn')}</b>{t('trueHint', { creature: t('toad') })}</button>
        <button className="btn btn-false flex-col gap-0 py-2" onClick={() => go({ at: '2done', right: true }, 'flip')}><b>{t('falseBtn')}</b>{t('falseHint', { creature: t('toad') })}</button></div></> };
      case '2done': return { text: t(step.right ? 't2right' : 't2wrong'), body: <>{table('fly', true)}{nextButton({ at: '3' })}</> };
      case '3': return { text: t('t3a'), body: <>{table(null, false)}<button className="btn btn-brass" onClick={() => go({ at: '3pass' }, 'flip')}>{t('lookAndPass')}</button></> };
      case '3pass': return { text: t('t3b'), body: <>{table('bat', true)}<ClaimPicker value={null} onChange={(claim) => go({ at: '3done', claim, believed: claim !== 'bat' })} /></> };
      case '3done': {
        const right = (step.claim === 'bat') === step.believed;
        return { text: t('t3c', { guess: t(step.believed ? 'trueBtn' : 'falseBtn'), result: t(right ? 't3hit' : 't3miss') }), body: <>{table('bat', true)}{nextButton({ at: 'end' })}</> };
      }
      case 'end': return { text: t('tDoneText'), body: <div className="flex flex-wrap gap-3"><button className="btn grow" onClick={() => { setBramTook(null); go({ at: '1pick' }); }}>{t('again')}</button><Link className="btn btn-brass grow" to="/play">{t('finish')}</Link></div> };
    }
  };
  const { text, body } = view();
  const seat = (name: string, avatar: number, cards: Creature[]) => (
    <div className="flex items-center gap-2"><Seal index={avatar} className="size-10" /><div><p>{name}</p><div className="flex h-7 gap-1">{cards.map((c, i) => <Thumb key={i} creature={c} className="size-7" />)}</div></div></div>
  );
  return (
    <PageShell title={step.at === 'end' ? t('tDone') : t('lesson', { n: lesson })}>
      <div className="panel p-6 sm:p-8">
        <div className="mb-6 flex justify-between">{seat(t('bram'), 4, bramTook ? [bramTook] : [])}{seat(t('cleo'), 1, ['toad', 'toad', 'toad', ...(flyWith === 'cleo' ? ['fly' as const] : [])])}</div>
        <p aria-live="polite" className="min-h-20 text-xl leading-snug">{text}</p>
        <div className="mt-4 flex flex-col gap-5">{body}</div>
        <div className="mt-6 border-t border-oldgold/30 pt-4">{seat(t('you'), 0, flyWith === 'you' ? ['fly'] : [])}</div>
      </div>
      <Link to="/how-to-play" className="link mt-5 inline-flex min-h-11 items-center">{t('howToPlay')}</Link>
    </PageShell>
  );
}
