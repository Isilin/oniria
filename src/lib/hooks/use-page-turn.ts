import { useEffectEvent, useLayoutEffect } from 'react';
import { matchPath, useViewTransitionState } from 'react-router';

const SHEET = '/sheet/:id';

/**
 * Pendant qu'on passe d'une fiche à une autre, marque la page d'un
 * `data-turn` : theme.ts y fait tourner la feuille, vers l'avant (`next`) ou
 * vers l'arrière (`prev`) selon la place des deux fiches dans `order`. Le
 * bouton Retour du navigateur tourne donc dans le bon sens lui aussi.
 */
export const usePageTurn = (id: string, order: string[]) => {
  const turning = useViewTransitionState(SHEET);

  const start = useEffectEvent(() => {
    // L'adresse est déjà celle de la page qui arrive.
    const to = matchPath(SHEET, window.location.pathname)?.params.id;
    // Entre deux fiches déjà parcourues, le routeur annonce aussi une
    // transition quand seul l'onglet change : la feuille ne tourne pas.
    if (!to || to === id) return;
    const root = document.documentElement;
    const leaf = document.getElementById('leaf');
    root.dataset.turn = order.indexOf(to) < order.indexOf(id) ? 'prev' : 'next';
    // La feuille est bien plus haute que l'écran : elle tourne autour du
    // milieu de ce qu'on en voit.
    const top = leaf?.getBoundingClientRect().top ?? 0;
    root.style.setProperty('--turn-y', `${window.innerHeight / 2 - top}px`);
  });

  useLayoutEffect(() => {
    if (!turning) return;
    start();
    return () => {
      const root = document.documentElement;
      delete root.dataset.turn;
      root.style.removeProperty('--turn-y');
    };
  }, [turning]);
};
