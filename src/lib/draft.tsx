import { createContext, use, useState, type PropsWithChildren } from 'react';

import type { Profile } from './profile';

type DraftValue = { draft: Profile | null; setDraft: (draft: Profile) => void };

const DraftContext = createContext<DraftValue>({ draft: null, setDraft: () => {} });

export const useDraft = () => use(DraftContext);

/** Guarda lo que se va llenando en el registro mientras se pasa de una pantalla a otra. */
export function DraftProvider({ children }: PropsWithChildren) {
  const [draft, setDraft] = useState<Profile | null>(null);
  return <DraftContext value={{ draft, setDraft }}>{children}</DraftContext>;
}
