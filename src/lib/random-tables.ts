import { ValidationError } from './sheet/fields';

/**
 * Tables aléatoires du MJ : un dé, et ce que donne chaque résultat.
 *
 * Les entrées se partagent les faces du dé sans trou ni chevauchement, par
 * construction : chacune ne dit que sa dernière face, et commence juste après
 * celle d'avant. La dernière finit sur la dernière face du dé.
 *
 * Partagé entre l'API (validation) et l'interface.
 */

export interface RandomEntry {
  /** La dernière face de la plage. */
  last: number;
  text: string;
  /** La table où ce résultat envoie. */
  targetId: string | null;
}

export interface RandomTable {
  id: string;
  /** Vide : sans catégorie. */
  category: string;
  name: string;
  die: number;
  entries: RandomEntry[];
}

/** Paramètre d'adresse de la page Catalogue : la table à ouvrir. */
export const RANDOM_TABLE_PARAM = 'alea';
/** L'onglet « Tables aléatoires » de la page Catalogue. */
export const RANDOM_TABLES_TAB = 5;

/** Nombre de faces des dés proposés. */
export const DICE = [4, 6, 8, 10, 12, 20, 100] as const;

export const dieLabel = (die: number) => `d${die}`;

const blank = (last: number): RandomEntry => ({
  last,
  text: '',
  targetId: null,
});

const isWritten = (entry: RandomEntry) =>
  entry.text.trim() !== '' || entry.targetId !== null;

/** Une nouvelle table : une entrée vide par face. */
export const facesOf = (die: number): RandomEntry[] =>
  Array.from({ length: die }, (_, i) => blank(i + 1));

/** Les entrées avec leur première face, déduite de celle d'avant. */
export const withFirst = (entries: RandomEntry[]) =>
  entries.map((entry, i) => ({
    ...entry,
    first: i === 0 ? 1 : entries[i - 1].last + 1,
  }));

export const rangeLabel = (first: number, last: number) =>
  first === last ? String(first) : `${first}–${last}`;

/** Deux entrées en une : rien de ce qui est écrit ne se perd. */
const merge = (a: RandomEntry, b: RandomEntry): RandomEntry => {
  if (a.targetId && b.targetId && a.targetId !== b.targetId) {
    throw new ValidationError(
      'Ces résultats mènent à deux tables différentes\u00a0: retire un des liens d’abord.',
    );
  }
  return {
    last: Math.max(a.last, b.last),
    text: [a.text, b.text].filter((t) => t.trim()).join('\n'),
    targetId: a.targetId ?? b.targetId,
  };
};

/**
 * L'entrée `index` finit maintenant sur la face `last`.
 *
 * Plus loin : elle absorbe les entrées qu'elle recouvre en entier (leur texte
 * s'ajoute au sien), et la suivante commence plus tard. Plus tôt : les faces
 * libérées deviennent une entrée vide.
 */
export const setLast = (
  entries: RandomEntry[],
  index: number,
  last: number,
): RandomEntry[] => {
  const { first, last: before } = withFirst(entries)[index];
  const die = entries.at(-1)?.last ?? 0;
  if (!Number.isInteger(last) || last < first || last > die) {
    throw new ValidationError(
      `Cette plage finit entre ${first} et ${die}, les faces qui restent.`,
    );
  }
  const head = entries.slice(0, index);
  const entry = { ...entries[index], last };
  const next = entries.slice(index + 1);
  if (last < before) return [...head, entry, blank(before), ...next];
  const covered = next.filter((e) => e.last <= last);
  return [...head, covered.reduce(merge, entry), ...next.slice(covered.length)];
};

/**
 * Les mêmes entrées sur un autre dé : une entrée vide par face en plus ; avec
 * moins de faces, celles qui n'existent plus disparaissent.
 */
export const resize = (entries: RandomEntry[], die: number): RandomEntry[] => {
  const current = entries.at(-1)?.last ?? 0;
  if (die >= current) return [...entries, ...facesOf(die).slice(current)];
  return withFirst(entries)
    .filter((e) => e.first <= die)
    .map(({ last, text, targetId }) => ({
      last: Math.min(last, die),
      text,
      targetId,
    }));
};

/** Les entrées écrites qu'un dé plus petit ferait disparaître. */
export const lostByResize = (entries: RandomEntry[], die: number) =>
  withFirst(entries).filter((e) => e.first > die && isWritten(e));

/** Les tables par catégorie, dans l'ordre alphabétique ; les autres à la fin. */
export const byCategory = <T extends { category: string; name: string }>(
  tables: T[],
): { category: string; tables: T[] }[] => {
  const groups = Map.groupBy(tables, (t) => t.category);
  return [...groups]
    .sort(
      ([a], [b]) =>
        Number(a === '') - Number(b === '') || a.localeCompare(b, 'fr'),
    )
    .map(([category, group]) => ({
      category,
      tables: group.toSorted((a, b) =>
        a.name.localeCompare(b.name, 'fr', { numeric: true }),
      ),
    }));
};
