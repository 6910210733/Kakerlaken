import { SettingsForm } from '../components/SettingsForm.tsx';
import { PageShell } from '../components/ui.tsx';
import { useT } from '../i18n/index.ts';

export const SettingsPage = () => <PageShell title={useT()('settings')}><div className="panel p-6 sm:p-8"><SettingsForm /></div></PageShell>;
