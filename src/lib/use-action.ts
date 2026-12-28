import { useState } from 'react';

import type { Problem } from './auth';

/** Ejecuta una acción de la cuenta y recuerda si sigue en curso y qué salió mal. */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<Problem | null>(null);

  const run = async (action: () => Promise<Problem | null>) => {
    setBusy(true);
    setProblem(null);
    const result = await action();
    setProblem(result);
    setBusy(false);
    return !result;
  };

  return { busy, problem, setProblem, run };
}
