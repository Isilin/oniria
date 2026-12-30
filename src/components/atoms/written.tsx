import { MOTION } from '@/theme/theme';
import { PropsWithChildren, useEffect, useState } from 'react';

interface Props {
  /** La valeur écrite : quand elle change, elle se trace à nouveau. */
  value: unknown;
}

/**
 * Une valeur écrite à la plume : quand elle change (saisie, −/+, point
 * ajouté, relecture), elle se trace de gauche à droite (`.oniria-write`,
 * voir le thème). Rien ne bouge au premier affichage ni en mouvement
 * réduit.
 *
 * Si elle change encore avant la fin du tracé (−/+ maintenu, clics rapides),
 * elle s'affiche d'un coup : un tracé sans cesse relancé la rendrait
 * illisible.
 */
const Written = ({ value, children }: PropsWithChildren<Props>) => {
  const [previous, setPrevious] = useState(value);
  const [phase, setPhase] = useState<'still' | 'writing' | 'rapid'>('still');
  if (!Object.is(value, previous)) {
    // Valeur dérivée pendant le rendu (et non dans un effet).
    setPrevious(value);
    setPhase(phase === 'still' ? 'writing' : 'rapid');
  }

  // Le temps d'un tracé sans changement : le suivant pourra s'animer.
  useEffect(() => {
    const timer = window.setTimeout(() => setPhase('still'), MOTION.write);
    return () => window.clearTimeout(timer);
  }, [value]);

  return (
    // La clé relance l'animation à chaque nouvelle valeur.
    <span
      key={String(value)}
      className={phase === 'writing' ? 'oniria-write' : undefined}
    >
      {children}
    </span>
  );
};

export default Written;
