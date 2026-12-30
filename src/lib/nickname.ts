import { ValidationError } from '@/lib/sheet/fields';

/** Longueur maximale d'un pseudo : il tient sur une ligne des fiches. */
export const NICKNAME_MAX = 40;

/**
 * Pseudo choisi par la personne connectée : sans espaces autour ni en
 * double, jamais vide. Partagé entre l'API (validation) et l'interface.
 */
export const readNickname = (value: unknown) => {
  const name =
    typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '';
  if (!name) throw new ValidationError('Pseudo manquant.');
  if (name.length > NICKNAME_MAX) {
    throw new ValidationError(
      `Le pseudo\u00a0: ${NICKNAME_MAX} caractères au plus.`,
    );
  }
  return name;
};
