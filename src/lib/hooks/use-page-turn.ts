import { type Box, curlRadius, pageTurnCss } from '@/lib/page-turn';
import { useEffectEvent, useLayoutEffect, useRef } from 'react';
import { matchPath, useViewTransitionState } from 'react-router';

const SHEET = '/sheet/:id';

const leafBox = (): Box | null =>
  document.getElementById('leaf')?.getBoundingClientRect() ?? null;

/**
 * Pendant qu'on passe d'une fiche à une autre, marque la page d'un
 * `data-turn` : theme.ts y fait tourner la feuille, vers l'avant (`next`) ou
 * vers l'arrière (`prev`) selon la place des deux fiches dans `order`. Le
 * bouton Retour du navigateur tourne donc dans le bon sens lui aussi.
 */
export const usePageTurn = (id: string, order: string[]) => {
  const turning = useViewTransitionState(SHEET);
  /** La feuille qui s'en va, et la courbe calculée pour ce passage. */
  const leaving = useRef<Box | null>(null);
  const curl = useRef<CSSStyleSheet | null>(null);

  const start = useEffectEvent(() => {
    // L'adresse est déjà celle de la page qui arrive.
    const to = matchPath(SHEET, window.location.pathname)?.params.id;
    // Entre deux fiches déjà parcourues, le routeur annonce aussi une
    // transition quand seul l'onglet change : la feuille ne tourne pas.
    if (!to || to === id) return;
    leaving.current = leafBox();
    document.documentElement.dataset.turn =
      order.indexOf(to) < order.indexOf(id) ? 'prev' : 'next';
  });

  useLayoutEffect(() => {
    if (!turning) return;
    start();
    return () => {
      const root = document.documentElement;
      delete root.dataset.turn;
      root.style.removeProperty('--turn-r');
      root.style.removeProperty('--turn-shift');
      document.adoptedStyleSheets = document.adoptedStyleSheets.filter(
        (sheet) => sheet !== curl.current,
      );
      curl.current = null;
    };
  }, [turning]);

  // La nouvelle fiche est en place, la page ne tourne pas encore : on connaît
  // les deux feuilles, on calcule la courbe de celle qui tourne.
  useLayoutEffect(() => {
    const root = document.documentElement;
    const { turn } = root.dataset;
    const from = leaving.current;
    const to = leafBox();
    if (!turn || !from || !to) return;
    const leaf = turn === 'prev' ? to : from;
    curl.current = new CSSStyleSheet();
    curl.current.replaceSync(pageTurnCss(leaf, window.innerHeight));
    document.adoptedStyleSheets = [
      ...document.adoptedStyleSheets,
      curl.current,
    ];
    root.style.setProperty('--turn-r', `${curlRadius(leaf)}px`);
    // Une fiche plus courte fait remonter la page : l'ancienne reste où elle
    // était.
    root.style.setProperty('--turn-shift', `${from.top - to.top}px`);
  }, [id]);
};
