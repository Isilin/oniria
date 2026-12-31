import { useRandomTables } from '@/lib/hooks/use-random-tables';
import { useSlot } from '@/lib/hooks/use-slot';
import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import RandomTableBookmarks from '../molecules/random-table-bookmarks';
import RandomTablesLeaf from './random-tables-leaf';

const INDEX = 'index';

interface View {
  /** Les tables suivies de lien en lien ; la dernière est ouverte. */
  trail: string[];
  direction: 'next' | 'prev';
  leaving: boolean;
}

/**
 * MJ : ses tables aléatoires, en marque-pages sur la tranche gauche de la
 * feuille. Chacun glisse par-dessus la fiche une feuille volante avec
 * l'index, ou la table choisie. À n'afficher que pour un MJ.
 */
const RandomTablesNav = () => {
  const { tables } = useRandomTables();
  const edge = useSlot('leaf-edge-start');
  const over = useSlot('leaf-over');
  const [view, setView] = useState<View | null>(null);
  const leaf = useRef<HTMLElement>(null);
  const id = useId();

  const shown = view && !view.leaving ? (view.trail.at(-1) ?? INDEX) : null;

  // Le clavier suit la page qu'on ouvre : le lien suivi n'y est plus.
  useEffect(() => {
    if (shown) leaf.current?.focus({ preventScroll: true });
  }, [shown]);

  if (!edge || !over || !tables) return null;

  const find = (tableId: string | undefined) =>
    tables.find((t) => t.id === tableId);

  const close = () => {
    if (!view || view.leaving) return;
    setView({ ...view, leaving: true });
    // Retour au marque-page d'où la feuille est sortie.
    const mark = (name: string): HTMLElement | null =>
      edge.querySelector(`[data-view="${name}"]`);
    (mark(shown) ?? mark(INDEX))?.focus({ preventScroll: true });
  };

  const toggle = (next: string) => {
    if (next === shown) {
      close();
      return;
    }
    setView({
      trail: next === INDEX ? [] : [next],
      direction: next === INDEX && shown ? 'prev' : 'next',
      leaving: false,
    });
  };

  const trail = view?.trail ?? [];

  return (
    <>
      {createPortal(
        <RandomTableBookmarks
          tables={tables}
          open={shown}
          controls={id}
          onToggle={toggle}
        />,
        edge,
      )}
      {view &&
        createPortal(
          <RandomTablesLeaf
            id={id}
            ref={leaf}
            tables={tables}
            table={find(trail.at(-1))}
            from={find(trail.at(-2))}
            direction={view.direction}
            leaving={view.leaving}
            onOpen={(next) => {
              // Relancer sur la même table : on y est déjà.
              if (next === trail.at(-1)) return;
              setView({
                trail: [...trail, next],
                direction: 'next',
                leaving: false,
              });
            }}
            onBack={() =>
              setView({
                trail: trail.slice(0, -1),
                direction: 'prev',
                leaving: false,
              })
            }
            onClose={close}
            onLeft={() => setView(null)}
          />,
          over,
        )}
    </>
  );
};

export default RandomTablesNav;
