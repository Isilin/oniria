import type { GOLEM_KINDS, GOLEM_PART_KINDS } from './fields';

/**
 * Golems : un golem d'âme a des artefacts, des symbioses et des cœurs ; un
 * golem d'esprit, des consciences à la place des cœurs. Partagé par l'écran,
 * l'API et l'export PDF.
 */

export type GolemKind = (typeof GOLEM_KINDS)[number];
export type GolemPartKind = (typeof GOLEM_PART_KINDS)[number];

export const GOLEM_KIND_OPTIONS: { value: GolemKind; label: string }[] = [
  { value: 'SOUL', label: "Golem d'âme" },
  { value: 'SPIRIT', label: "Golem d'esprit" },
];

/** La liste d'un golem que remplit chaque sorte d'entrée du catalogue. */
export const GOLEM_LISTS = {
  ARTEFACT: 'artefacts',
  SYMBIOSIS: 'symbioses',
  HEART: 'hearts',
  CONSCIENCE: 'consciences',
} as const satisfies Record<GolemPartKind, string>;

export type GolemList = (typeof GOLEM_LISTS)[GolemPartKind];

export const GOLEM_PART_LABELS: Record<GolemPartKind, string> = {
  ARTEFACT: 'Artefacts',
  SYMBIOSIS: 'Symbioses',
  HEART: 'Cœurs',
  CONSCIENCE: 'Consciences',
};

/** Ce qui anime le golem : ses cœurs, ou ses consciences. */
export const golemCore = (kind: string | null | undefined): GolemPartKind =>
  kind === 'SPIRIT' ? 'CONSCIENCE' : 'HEART';

/**
 * La colonne de ce qui anime le golem porte le titre de son type : « Cœurs »
 * ou « Consciences ».
 */
export const GOLEM_CORE_LABELS = GOLEM_KIND_OPTIONS.map(
  (o) => GOLEM_PART_LABELS[golemCore(o.value)],
);

const sameName = (a: string, b: string) =>
  a.localeCompare(b, 'fr', { sensitivity: 'accent' }) === 0;

/** L'entrée du catalogue qui porte ce nom (la casse ne compte pas). */
export const findPart = <P extends { kind: string; name: string }>(
  parts: P[],
  kind: GolemPartKind,
  name: string,
) => parts.find((p) => p.kind === kind && sameName(p.name, name));

/**
 * Ajoute des entrées à une liste, sans doublon ni vide ; un nom du catalogue
 * y prend son écriture exacte.
 */
export const mergeEntries = (
  entries: string[],
  parts: { kind: string; name: string }[],
  kind: GolemPartKind,
) =>
  entries.reduce<string[]>((list, entry) => {
    const text = entry.trim();
    const name = findPart(parts, kind, text)?.name ?? text;
    return !name || list.some((e) => sameName(e, name))
      ? list
      : [...list, name];
  }, []);
