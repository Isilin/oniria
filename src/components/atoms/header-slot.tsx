import { useSlot } from '@/lib/hooks/use-slot';
import { PropsWithChildren } from 'react';
import { createPortal } from 'react-dom';

interface Props {
  /**
   * `start` : avant le titre (retour) ; `title` : titre de la page, frappé
   * avant ONIRIA ; `end` : après l'affichage (⋯).
   */
  side: 'start' | 'title' | 'end';
}

/**
 * Place un contrôle de la page dans la barre du haut : une seule barre fine
 * (retour, ONIRIA, affichage, ⋯) au lieu d'une ligne de plus sous elle.
 */
const HeaderSlot = ({ side, children }: PropsWithChildren<Props>) => {
  const target = useSlot(`header-${side}`);

  return target ? createPortal(children, target) : null;
};

export default HeaderSlot;
