import { MotionConfig } from 'framer-motion';
import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { Modal, PageShell, Toasts } from './components/ui.tsx';
import { useT } from './i18n/index.ts';
import { CollectionPage } from './pages/CollectionPage.tsx';
import { CreateRoomPage } from './pages/CreateRoomPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import { HowToPlayPage } from './pages/HowToPlayPage.tsx';
import { JoinRoomPage } from './pages/JoinRoomPage.tsx';
import { PlayPage } from './pages/PlayPage.tsx';
import { RoomPage } from './pages/RoomPage.tsx';
import { SettingsPage } from './pages/SettingsPage.tsx';
import { TutorialPage } from './pages/TutorialPage.tsx';
import { takeOver } from './socket/client.ts';
import { useGame } from './store/game.ts';
import { useMotionOn, useSettings } from './store/settings.ts';

function ConnectionNotices() {
  const t = useT();
  const connection = useGame((s) => s.connection);
  const seated = useGame((s) => s.room !== null);
  if (connection === 'replaced') {
    return (
      <Modal title={t('replacedTitle')} onClose={takeOver}>
        <p className="mb-5">{t('replacedText')}</p>
        <button className="btn btn-brass w-full" onClick={takeOver}>{t('useHere')}</button>
      </Modal>
    );
  }
  if (connection === 'offline' && seated) {
    return <p role="alert" className="fixed inset-x-0 top-0 z-[70] bg-danger px-4 py-2 text-center text-white">{t('lostConnection')}</p>;
  }
  return null;
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => { scrollTo(0, 0); }, [pathname]);
  return null;
}

const NotFound = () => {
  const t = useT();
  return <PageShell title="404"><p className="mb-6">{t('notFound')}</p><Link className="btn btn-brass" to="/">{t('home')}</Link></PageShell>;
};

export function App() {
  const moving = useMotionOn();
  const { language, quality } = useSettings();
  useEffect(() => {
    Object.assign(document.documentElement, { lang: language });
    Object.assign(document.documentElement.dataset, { motion: moving ? 'on' : 'off', quality });
  }, [language, moving, quality]);
  return (
    <MotionConfig reducedMotion={moving ? 'never' : 'always'}>
      <BrowserRouter>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/play" element={<PlayPage />} />
          <Route path="/create" element={<CreateRoomPage />} />
          <Route path="/join/:code?" element={<JoinRoomPage />} />
          <Route path="/room/:code" element={<RoomPage />} />
          <Route path="/collection" element={<CollectionPage />} />
          <Route path="/how-to-play" element={<HowToPlayPage />} />
          <Route path="/how-to-play/lesson" element={<TutorialPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <Toasts />
        <ConnectionNotices />
      </BrowserRouter>
    </MotionConfig>
  );
}
