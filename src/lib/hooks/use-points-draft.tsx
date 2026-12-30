import ActionDialog from '@/components/molecules/_shared/action-dialog';
import { CharacteristicKey } from '@/lib/rules';
import {
  createContext,
  Dispatch,
  PropsWithChildren,
  SetStateAction,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useBlocker } from 'react-router';

/** Valeurs visées des caractères, avant validation. */
export type PointsDraft = Partial<Record<CharacteristicKey, number>>;

export const EMPTY_DRAFT: PointsDraft = {};

interface PointsDraftState {
  draft: PointsDraft;
  setDraft: Dispatch<SetStateAction<PointsDraft>>;
}

const PointsDraftContext = createContext<PointsDraftState | null>(null);

/** Points en attente de la fiche affichée (null hors d'une fiche). */
export const usePointsDraft = () => useContext(PointsDraftContext);

/**
 * Garde les points ajoutés aux caractères jusqu'à leur validation, pour
 * toutes les cartes de la fiche (et d'un onglet à l'autre). Quitter la page
 * avec des points en attente demande confirmation, que ce soit pour un autre
 * site (`beforeunload`) ou pour une autre fiche (`useBlocker`).
 */
export const PointsDraftProvider = ({ children }: PropsWithChildren) => {
  const [draft, setDraft] = useState<PointsDraft>(EMPTY_DRAFT);
  const pending = Object.keys(draft).length > 0;

  useEffect(() => {
    if (!pending) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [pending]);

  // Changer d'onglet ne change que l'ancre : seule une autre page retient.
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      pending &&
      currentLocation.pathname !== nextLocation.pathname &&
      !nextLocation.state?.sheetDeleted,
  );

  const value = useMemo(() => ({ draft, setDraft }), [draft]);
  return (
    <PointsDraftContext.Provider value={value}>
      {children}
      <ActionDialog
        open={blocker.state === 'blocked'}
        onClose={() => blocker.reset?.()}
        title="Quitter sans valider les points ?"
        confirmLabel="Quitter la fiche"
        confirmColor="warning"
        onConfirm={() => blocker.proceed?.()}
      >
        Les points ajoutés aux caractères ne sont pas encore validés{'\u00a0'}:
        ils seront perdus.
      </ActionDialog>
    </PointsDraftContext.Provider>
  );
};
