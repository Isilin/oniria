/**
 * Prérequis des compétences, par groupes (table `skill_prerequisites`) : il
 * faut une compétence acquise et non rayée dans chaque groupe. Un seul
 * groupe : l'une ou l'autre (Épées à une main ou à deux mains) ; un groupe
 * par prérequis : toutes (un enchaînement exige chacune de ses techniques).
 *
 * Un prérequis narratif (`requirement` : « Mentor »…) ne se vérifie pas sur
 * la fiche : seul le MJ peut ajouter la compétence.
 */

export interface SkillRequirement {
  prerequisiteId: string;
  group: number;
}

export interface RequiringSkill {
  id: string;
  requires: SkillRequirement[];
  requirement?: string | null;
}

/** Les groupes de prérequis, dans l'ordre de leur numéro. */
export const requirementGroups = (requires: SkillRequirement[]): string[][] => {
  const groups = new Map<number, string[]>();
  for (const r of requires) {
    groups.set(r.group, [...(groups.get(r.group) ?? []), r.prerequisiteId]);
  }
  return [...groups.entries()].sort(([a], [b]) => a - b).map(([, ids]) => ids);
};

/** Les groupes que les compétences actives ne satisfont pas encore. */
export const missingGroups = (
  requires: SkillRequirement[],
  activeIds: ReadonlySet<string>,
): string[][] =>
  requirementGroups(requires).filter(
    (ids) => !ids.some((id) => activeIds.has(id)),
  );

export const prerequisitesMet = (
  requires: SkillRequirement[],
  activeIds: ReadonlySet<string>,
) => missingGroups(requires, activeIds).length === 0;

/**
 * Les compétences qu'on peut acquérir en partant de rien, une par une. Celle
 * qui n'y est pas a ses prérequis en boucle (elle se demande elle-même).
 */
export const attainableSkills = (skills: RequiringSkill[]): Set<string> => {
  const attained = new Set<string>();
  let left = skills;
  for (;;) {
    const next = left.filter((s) => prerequisitesMet(s.requires, attained));
    if (!next.length) return attained;
    for (const s of next) attained.add(s.id);
    left = left.filter((s) => !attained.has(s.id));
  }
};

/** Une compétence au prérequis narratif : le MJ seul l'ajoute. */
export const gmOnly = (skill: { requirement?: string | null }) =>
  !!skill.requirement?.trim();

/**
 * Le prérequis à retenir comme parent dans l'arbre : celui demandé s'il est
 * actif et possible, sinon le premier actif.
 */
export const parentPrerequisite = (
  requires: SkillRequirement[],
  activeIds: ReadonlySet<string>,
  wanted?: string | null,
): string | null => {
  const possible = requires
    .map((r) => r.prerequisiteId)
    .filter((id) => activeIds.has(id));
  if (wanted && possible.includes(wanted)) return wanted;
  return possible[0] ?? null;
};

/**
 * Les compétences actives qui ne tiendraient plus sans `skillId` : on ne
 * retire ni ne raye une compétence dont elles dépendent.
 */
export const blockingDependents = <T extends RequiringSkill>(
  skillId: string,
  active: T[],
): T[] => {
  const activeIds = new Set(active.map((s) => s.id));
  if (!activeIds.has(skillId)) return [];
  const without = new Set(activeIds);
  without.delete(skillId);
  return active.filter(
    (s) =>
      s.id !== skillId &&
      s.requires.some((r) => r.prerequisiteId === skillId) &&
      prerequisitesMet(s.requires, activeIds) &&
      !prerequisitesMet(s.requires, without),
  );
};

/**
 * « A et (B ou C) » : les groupes manquants, avec le nom de chaque
 * compétence. Un groupe de plusieurs compétences est entre parenthèses
 * quand il y en a d'autres.
 */
export const describeGroups = (
  groups: string[][],
  label: (id: string) => string | undefined,
) => {
  const parts = groups
    .map((ids) => ids.map(label).filter(Boolean) as string[])
    .filter((names) => names.length > 0);
  return parts
    .map((names) =>
      names.length > 1 && parts.length > 1
        ? `(${names.join(' ou ')})`
        : names.join(' ou '),
    )
    .join(' et ');
};
