import { useSettings, type Language } from '../store/settings.ts';
import { en } from './en.ts';
import { th } from './th.ts';

export type Key = keyof typeof en;
export type Translate = (key: Key, vars?: Record<string, string | number>) => string;

export const translate = (lang: Language): Translate => (key, vars) =>
  (lang === 'th' ? th : en)[key].replace(/\{(\w+)\}/g, (_, name: string) => String(vars?.[name] ?? ''));

export const useT = (): Translate => translate(useSettings((s) => s.language));
