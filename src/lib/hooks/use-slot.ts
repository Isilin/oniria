import { useSyncExternalStore } from 'react';

// L'emplacement fait partie de la mise en page, rendue avant la page : rien à
// écouter, il suffit de le lire une fois hydraté.
const subscribe = () => () => {};

/** Un emplacement de la mise en page (layout.tsx, header.tsx) où poser un contrôle. */
export const useSlot = (id: string) =>
  useSyncExternalStore(
    subscribe,
    () => document.getElementById(id),
    () => null,
  );
