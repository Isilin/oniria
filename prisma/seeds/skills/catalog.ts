import type {
  PrismaClient,
  SkillDegree,
  SkillType,
} from '../../../src/generated/prisma/client';

/**
 * Une compétence du catalogue, telle que l'écrivent les documents du MJ.
 *
 * `requires` : groupes de prérequis ; il faut une compétence de chaque
 * groupe (voir src/lib/rules/skills.ts). Une référence est le nom d'une
 * compétence de la même catégorie, ou « Catégorie › Nom ».
 */
export interface SkillSeed {
  degree: SkillDegree;
  name: string;
  description?: string;
  action?: string;
  condition?: string;
  effect?: string;
  /** Prérequis narratif (« Mentor »…) : seul le MJ ajoute la compétence. */
  requirement?: string;
  requires?: string[][];
}

export interface CategorySeed {
  type: SkillType;
  category: string;
  skills: SkillSeed[];
}

export const SEPARATOR = ' › ';

const key = (category: string, name: string) =>
  `${category}${SEPARATOR}${name}`;

/** « Nom » (même catégorie) ou « Catégorie › Nom ». */
export const resolveRef = (ref: string, category: string) =>
  ref.includes(SEPARATOR) ? ref : key(category, ref);

/**
 * Vérifie le catalogue avant d'écrire quoi que ce soit : pas de doublon
 * (nom, catégorie), pas de prérequis inconnu. Renvoie les erreurs.
 */
export const checkCatalog = (catalog: CategorySeed[]) => {
  const errors: string[] = [];
  const known = new Set<string>();
  for (const c of catalog) {
    for (const s of c.skills) {
      const k = key(c.category, s.name);
      if (known.has(k)) errors.push(`Doublon : ${k}`);
      known.add(k);
    }
  }
  for (const c of catalog) {
    for (const s of c.skills) {
      for (const ref of (s.requires ?? []).flat()) {
        const r = resolveRef(ref, c.category);
        if (!known.has(r)) {
          errors.push(`${key(c.category, s.name)} : prérequis inconnu ${r}`);
        }
      }
    }
  }
  return errors;
};

/**
 * Écrit le catalogue : crée ou met à jour chaque compétence (description,
 * champs de technique, prérequis narratif), puis remplace ses prérequis par
 * ceux du catalogue. On peut le relancer : le résultat est le même. Les
 * renommages se font par migration, pour que les fiches suivent.
 */
export const upsertCatalog = async (
  prisma: PrismaClient,
  catalog: CategorySeed[],
) => {
  const errors = checkCatalog(catalog);
  if (errors.length) throw new Error(errors.join('\n'));

  const ids = new Map<string, string>();
  for (const c of catalog) {
    for (const s of c.skills) {
      const fields = {
        type: c.type,
        degree: s.degree,
        description: s.description ?? null,
        action: s.action ?? null,
        condition: s.condition ?? null,
        effect: s.effect ?? null,
        requirement: s.requirement ?? null,
      };
      const skill = await prisma.skill.upsert({
        where: { name_category: { name: s.name, category: c.category } },
        create: { name: s.name, category: c.category, ...fields },
        update: fields,
        select: { id: true },
      });
      ids.set(key(c.category, s.name), skill.id);
    }
  }

  for (const c of catalog) {
    for (const s of c.skills) {
      const skillId = ids.get(key(c.category, s.name)) as string;
      const rows = (s.requires ?? []).flatMap((group, i) =>
        group.map((ref) => ({
          skillId,
          prerequisiteId: ids.get(resolveRef(ref, c.category)) as string,
          group: i,
        })),
      );
      await prisma.$transaction([
        prisma.skillPrerequisite.deleteMany({ where: { skillId } }),
        prisma.skillPrerequisite.createMany({
          data: rows,
          skipDuplicates: true,
        }),
      ]);
    }
  }
};
