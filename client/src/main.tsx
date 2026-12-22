import '@fontsource/alegreya/latin-400.css';
import '@fontsource/alegreya/latin-500.css';
import '@fontsource/alegreya/latin-700.css';
import '@fontsource/grenze-gotisch/latin-500.css';
import '@fontsource/grenze-gotisch/latin-ext-500.css';
import '@fontsource/trirong/thai-400.css';
import '@fontsource/trirong/thai-500.css';
import '@fontsource/trirong/thai-700.css';
import './styles/index.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App.tsx';
import { audio } from './audio/AudioManager.ts';
import { socket } from './socket/client.ts';

for (const event of ['pointerdown', 'pointerup', 'keydown']) addEventListener(event, () => audio.unlock());
addEventListener('click', (e) => { if ((e.target as Element).closest?.('button, a')) audio.play('click'); });
socket.connect();

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);
