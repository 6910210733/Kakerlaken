import { useState } from 'react';
import { useT } from '../i18n/index.ts';
import type { RequestError } from '../socket/client.ts';

/** One request at a time, with its error as readable text. */
export function useSubmit() {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<RequestError['code'] | null>(null);
  const submit = async (work: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    setError(null);
    try { await work(); } catch (e) { setError((e as RequestError).code ?? 'SERVER_ERROR'); } finally { setBusy(false); }
  };
  return { busy, error: error && t(error), submit };
}
