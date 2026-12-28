import { useSyncExternalStore } from 'react';

const QUERY = '(prefers-reduced-transparency: reduce), (prefers-contrast: more)';

function subscribe(notify: () => void) {
  const query = matchMedia(QUERY);
  query.addEventListener('change', notify);
  return () => query.removeEventListener('change', notify);
}

/** Es true si la persona pidió en su sistema menos transparencia o más contraste. */
export function useSolidSurfaces() {
  return useSyncExternalStore(
    subscribe,
    () => matchMedia(QUERY).matches,
    () => false,
  );
}
