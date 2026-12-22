import { AVATAR_COUNT } from '@kakerlaken/shared';
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export type Language = 'en' | 'th';
export type Quality = 'low' | 'medium' | 'high';

export interface Settings {
  master: number;
  music: number;
  sfx: number;
  muted: boolean;
  animations: boolean;
  reducedMotion: boolean;
  language: Language;
  quality: Quality;
  name: string;
  avatar: number;
  set: (patch: Partial<Settings>) => void;
}

/** Display preferences only. Nothing about a running game is stored in the browser. */
export const useSettings = create<Settings>()(
  persist(
    (set) => ({
      master: 0.8,
      music: 0.35,
      sfx: 0.8,
      muted: false,
      animations: true,
      reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
      language: navigator.language.startsWith('th') ? 'th' : 'en',
      quality: 'high',
      name: '',
      avatar: Math.floor(Math.random() * AVATAR_COUNT),
      set: (patch) => set(patch),
    }),
    { name: 'kakerlaken-settings', partialize: ({ set: _, ...rest }) => rest as Settings },
  ),
);

/** Whether cards may travel, flip and get dealt. */
export const useMotionOn = () => useSettings((s) => s.animations && !s.reducedMotion);
