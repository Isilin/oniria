import { Prisma } from '@/generated/prisma/client';
import prisma from '@/lib/db/prisma';
import {
  POTENTIAL_INCLUDE,
  POTENTIAL_TYPE_INCLUDE,
  SKILL_CATALOG_INCLUDE,
} from '@/lib/db/sheet';
import { attainableSkills } from '@/lib/rules/skills';
import { skillLabel } from '@/lib/rules/xp';
import { HttpError } from '@/lib/server/errors';
import {
  type FieldSpecs,
  GOLEM_PART_KINDS,
  readName,
  sanitizeFields,
  SKILL_DEGREES,
  SKILL_TYPES,
  ValidationError,
} from '@/lib/sheet/fields';

import {
  GOLEM_LISTS,
  type GolemPartKind,
  mergeEntries,
} from '@/lib/sheet/golems';

import type { Tx } from './xp';

/**
 * Catalogues de règles que le MJ modifie (page Catalogue) : compétences,
 * potentiels de la Spyrée, types de Corpus, éléments de golem, propriétés,
 * aspects.
 *
 * Une fiche garde un lien vers ces éléments : un renommage la suit, mais on
 * ne supprime pas ce qu'une fiche utilise encore.
 */

type Body = Record<string, unknown>;

/** « Lyse, Corwin, Mira et 2 autres » : ce qui retient un élément. */
const listNames = (names: (string | null)[]) => {
  const unique = [...new Set(names.map((n) => n || 'Sans nom'))];
  const shown = unique.slice(0, 3).join(', ');
  const more = unique.length - 3;
  return more > 0 ? `${shown} et ${more} autre${more > 1 ? 's' : ''}` : shown;
};

const ON_SHEET = { sheet: { select: { id: true, name: true } } } as const;

const assertUnused = (
  used: { sheet: { id: string; name: string | null } }[],
  what: string,
) => {
  if (!used.length) return;
  const names = [...new Map(used.map((u) => [u.sheet.id, u.sheet.name]))];
  throw new HttpError(
    409,
    `${what} : encore sur des fiches (${listNames(names.map(([, n]) => n))}).`,
  );
};

/** Une fiche a pris l'élément entre la vérification et la suppression. */
const removing = async (action: () => Promise<unknown>) => {
  try {
    await action();
    return { ok: true };
  } catch (e) {
    if ((e as { code?: string }).code === 'P2003') {
      throw new HttpError(409, 'Une fiche vient de l’utiliser.');
    }
    throw e;
  }
};

/** Le nom envoyé : obligatoire à la création, jamais vide ensuite. */
const nameIn = (body: Body, partial: boolean, key = 'name') => {
  if (partial && body[key] === undefined) return undefined;
  const name = readName(body[key]);
  if (!name) {
    throw new ValidationError(
      key === 'category' ? 'Catégorie manquante.' : 'Nom manquant.',
    );
  }
  return name;
};

/* -------------------------------------------------------------------------- */
/*                                 Compétences                                */
/* -------------------------------------------------------------------------- */

const SKILL_FIELDS: FieldSpecs = {
  type: { type: 'enum', values: SKILL_TYPES },
  degree: { type: 'enum', values: SKILL_DEGREES },
  description: { type: 'text' },
  action: { type: 'string' },
  condition: { type: 'text' },
  effect: { type: 'text' },
  requirement: { type: 'text' },
};

/** Les prérequis envoyés : une liste de groupes d'identifiants. */
const readGroups = (value: unknown): string[][] | undefined => {
  if (value === undefined) return undefined;
  if (!Array.isArray(value) || !value.every(Array.isArray)) {
    throw new ValidationError('« requires » doit être une liste de groupes.');
  }
  const groups = (value as unknown[][])
    .map((ids) => [...new Set(ids.map(String))])
    .filter((ids) => ids.length > 0);
  const all = groups.flat();
  if (new Set(all).size !== all.length) {
    throw new ValidationError(
      'Une même compétence ne compte que dans un groupe de prérequis.',
    );
  }
  return groups;
};

const readSkill = (body: Body, partial = false) => {
  const fields = sanitizeFields(SKILL_FIELDS, body);
  for (const key of ['type', 'degree'] as const) {
    if ((!partial || key in fields) && !fields[key]) {
      throw new ValidationError(
        key === 'type' ? 'Type manquant.' : 'Degré manquant.',
      );
    }
  }
  const name = nameIn(body, partial);
  const category = nameIn(body, partial, 'category');
  return {
    data: {
      ...fields,
      ...(name ? { name } : {}),
      ...(category ? { category } : {}),
    },
    groups: readGroups(body.requires),
  };
};

/** Remplace les prérequis, sans en laisser un que personne n'atteindrait. */
const writeRequires = async (tx: Tx, skillId: string, groups: string[][]) => {
  await tx.skillPrerequisite.deleteMany({ where: { skillId } });
  const ids = groups.flat();
  const known = await tx.skill.count({ where: { id: { in: ids } } });
  if (known !== ids.length) throw new HttpError(400, 'Prérequis inconnu.');
  await tx.skillPrerequisite.createMany({
    data: groups.flatMap((group, i) =>
      group.map((prerequisiteId) => ({ skillId, prerequisiteId, group: i })),
    ),
  });
  const skills = await tx.skill.findMany({
    select: { id: true, ...SKILL_CATALOG_INCLUDE },
  });
  if (!attainableSkills(skills).has(skillId)) {
    throw new HttpError(
      400,
      'Prérequis en boucle : cette compétence se demanderait elle-même.',
    );
  }
};

/** Une compétence du même nom dans la même catégorie : refus lisible. */
const skillConflict = (e: unknown): never => {
  if ((e as { code?: string }).code === 'P2002') {
    throw new HttpError(
      409,
      'Cette compétence existe déjà dans cette catégorie.',
    );
  }
  throw e;
};

const readBack = (tx: Tx, id: string) =>
  tx.skill.findUniqueOrThrow({ where: { id }, include: SKILL_CATALOG_INCLUDE });

export const createSkill = (body: Body) => {
  const { data, groups } = readSkill(body);
  return prisma
    .$transaction(async (tx) => {
      const { id } = await tx.skill.create({
        data: data as Prisma.SkillUncheckedCreateInput,
      });
      await writeRequires(tx, id, groups ?? []);
      return readBack(tx, id);
    })
    .catch(skillConflict);
};

export const updateSkill = (id: string, body: Body) => {
  const { data, groups } = readSkill(body, true);
  return prisma
    .$transaction(async (tx) => {
      const current = await tx.skill.findUnique({ where: { id } });
      if (!current) throw new HttpError(404, 'Compétence introuvable.');
      // Le type dit quelle XP la paie, le degré son prix : les changer
      // fausserait le compte des fiches qui l'ont acquise.
      const next = data as { type?: string; degree?: string };
      if (
        (next.type ?? current.type) !== current.type ||
        (next.degree ?? current.degree) !== current.degree
      ) {
        assertUnused(
          await tx.sheetSkill.findMany({
            where: { skillId: id },
            select: ON_SHEET,
          }),
          'Son type et son degré fixent l’XP payée',
        );
      }
      await tx.skill.update({ where: { id }, data });
      if (groups) await writeRequires(tx, id, groups);
      return readBack(tx, id);
    })
    .catch(skillConflict);
};

export const deleteSkill = async (id: string) => {
  const skill = await prisma.skill.findUnique({
    where: { id },
    include: {
      sheets: { select: ON_SHEET },
      requiredBy: { select: { skill: true } },
    },
  });
  if (!skill) throw new HttpError(404, 'Compétence introuvable.');
  assertUnused(skill.sheets, `« ${skillLabel(skill)} »`);
  // Sans elle, ces compétences s'ouvriraient à tout le monde.
  if (skill.requiredBy.length) {
    const names = skill.requiredBy.map((r) => skillLabel(r.skill));
    throw new HttpError(
      409,
      `D'autres compétences la demandent : ${listNames(names)}.`,
    );
  }
  return removing(() => prisma.skill.delete({ where: { id } }));
};

/* -------------------------------------------------------------------------- */
/*                                  La Spyrée                                 */
/* -------------------------------------------------------------------------- */

/** Une catégorie n'existe que par ses types : créée et retirée avec eux. */
const categoryId = async (tx: Tx, name: string) =>
  (
    await tx.potentialCategory.upsert({
      where: { name },
      create: { name },
      update: {},
    })
  ).id;

const dropEmptyCategories = (tx: Tx) =>
  tx.potentialCategory.deleteMany({ where: { types: { none: {} } } });

export const createPotentialType = (body: Body) => {
  const name = nameIn(body, false) as string;
  const category = nameIn(body, false, 'category') as string;
  return prisma.$transaction(async (tx) =>
    tx.potentialType.create({
      data: { name, categoryId: await categoryId(tx, category) },
      include: POTENTIAL_TYPE_INCLUDE,
    }),
  );
};

export const updatePotentialType = (id: string, body: Body) => {
  const name = nameIn(body, true);
  const category = nameIn(body, true, 'category');
  return prisma.$transaction(async (tx) => {
    const updated = await tx.potentialType.update({
      where: { id },
      data: {
        ...(name ? { name } : {}),
        ...(category ? { categoryId: await categoryId(tx, category) } : {}),
      },
      include: POTENTIAL_TYPE_INCLUDE,
    });
    await dropEmptyCategories(tx);
    return updated;
  });
};

export const deletePotentialType = async (id: string) => {
  const potentials = await prisma.potential.count({ where: { typeId: id } });
  if (potentials) {
    throw new HttpError(
      409,
      `Ce type a encore ${potentials} potentiel${potentials > 1 ? 's' : ''}.`,
    );
  }
  return removing(() =>
    prisma.$transaction(async (tx) => {
      await tx.potentialType.delete({ where: { id } });
      await dropEmptyCategories(tx);
    }),
  );
};

const readPotential = async (body: Body, partial = false) => {
  const name = nameIn(body, partial);
  const { description, typeId } = sanitizeFields(
    { description: { type: 'text' }, typeId: { type: 'ref' } },
    body,
  ) as { description?: string | null; typeId?: string | null };
  if (!partial || typeId !== undefined) {
    const type =
      typeId &&
      (await prisma.potentialType.findUnique({ where: { id: typeId } }));
    if (!type) throw new HttpError(400, 'Type de potentiel inconnu.');
  }
  return {
    ...(name ? { name } : {}),
    ...(typeId ? { typeId } : {}),
    ...(description !== undefined || !partial
      ? { description: description ?? '' }
      : {}),
  };
};

export const createPotential = async (body: Body) =>
  prisma.potential.create({
    data: (await readPotential(body)) as Prisma.PotentialUncheckedCreateInput,
    include: POTENTIAL_INCLUDE,
  });

export const updatePotential = async (id: string, body: Body) =>
  prisma.potential.update({
    where: { id },
    data: await readPotential(body, true),
    include: POTENTIAL_INCLUDE,
  });

export const deletePotential = async (id: string) => {
  assertUnused(
    await prisma.spyree.findMany({
      where: { potentialId: id },
      select: ON_SHEET,
    }),
    'Ce potentiel',
  );
  return removing(() => prisma.potential.delete({ where: { id } }));
};

/* -------------------------------------------------------------------------- */
/*                         Types de Corpus et aspects                         */
/* -------------------------------------------------------------------------- */

export const createCorpusType = (body: Body) =>
  prisma.corpusType.create({ data: { name: nameIn(body, false) as string } });

export const updateCorpusType = (id: string, body: Body) =>
  prisma.corpusType.update({
    where: { id },
    data: { name: nameIn(body, true) },
  });

export const deleteCorpusType = async (id: string) => {
  assertUnused(
    await prisma.corpus.findMany({ where: { typeId: id }, select: ON_SHEET }),
    'Ce type de Corpus',
  );
  return removing(() => prisma.corpusType.delete({ where: { id } }));
};

/** Propositions pour le champ « Aspect », texte libre : rien n'y est lié. */
export const createAspect = (body: Body) =>
  prisma.aspect.create({ data: { name: nameIn(body, false) as string } });

export const updateAspect = (id: string, body: Body) =>
  prisma.aspect.update({ where: { id }, data: { name: nameIn(body, true) } });

export const deleteAspect = (id: string) =>
  removing(() => prisma.aspect.delete({ where: { id } }));

/* -------------------------------------------------------------------------- */
/*                                   Golems                                   */
/* -------------------------------------------------------------------------- */

const GOLEM_PART_FIELDS: FieldSpecs = { description: { type: 'text' } };

/** Même nom dans la même liste (la casse ne compte pas) : refus lisible. */
const assertNewGolemPart = async (
  tx: Tx,
  kind: GolemPartKind,
  name: string,
  id?: string,
) => {
  const existing = await tx.golemPart.findFirst({
    where: {
      kind,
      name: { equals: name, mode: 'insensitive' },
      ...(id ? { id: { not: id } } : {}),
    },
  });
  if (existing) throw new HttpError(409, `« ${existing.name} » existe déjà.`);
};

export const createGolemPart = async (body: Body) => {
  const name = nameIn(body, false) as string;
  const kind = GOLEM_PART_KINDS.find((k) => k === body.kind);
  if (!kind) throw new ValidationError('Type d’élément de golem inconnu.');
  await assertNewGolemPart(prisma, kind, name);
  const { description } = sanitizeFields(GOLEM_PART_FIELDS, body);
  return prisma.golemPart.create({
    data: { kind, name, description: description as string | null },
  });
};

const golemPart = async (tx: Tx, id: string) => {
  const part = await tx.golemPart.findUnique({ where: { id } });
  if (!part) throw new HttpError(404, 'Élément de golem introuvable.');
  return part;
};

/** Les golems des fiches et les modèles du catalogue qui portent l'élément. */
const golemPartUses = async (
  tx: Tx,
  part: { kind: GolemPartKind; name: string },
) => {
  const list = GOLEM_LISTS[part.kind];
  const [golems, models] = await Promise.all([
    tx.golem.findMany({
      where: { [list]: { has: part.name } },
      include: ON_SHEET,
    }),
    tx.equipmentModel.findMany({ where: { kind: 'GOLEM' } }),
  ]);
  const entriesOf = (data: unknown) =>
    ((data as Record<string, unknown>)[list] as string[] | undefined) ?? [];
  return {
    list,
    golems,
    models: models
      .map((m) => ({ ...m, entries: entriesOf(m.data) }))
      .filter((m) => m.entries.includes(part.name)),
  };
};

/** Un nouveau nom suit sur les fiches et les modèles, qui ne gardent que lui. */
export const updateGolemPart = async (id: string, body: Body) => {
  const name = nameIn(body, true);
  const { description } = sanitizeFields(GOLEM_PART_FIELDS, body) as {
    description?: string | null;
  };
  return prisma.$transaction(async (tx) => {
    const part = await golemPart(tx, id);
    if (name && name !== part.name) {
      await assertNewGolemPart(tx, part.kind, name, id);
      const { list, golems, models } = await golemPartUses(tx, part);
      // Le nouveau nom était peut-être déjà écrit à la main sur le golem.
      const renamed = (entries: string[]) =>
        mergeEntries(
          entries.map((e) => (e === part.name ? name : e)),
          [],
          part.kind,
        );
      for (const golem of golems) {
        await tx.golem.update({
          where: { id: golem.id },
          data: { [list]: renamed(golem[list]) },
        });
      }
      for (const { id: modelId, data, entries } of models) {
        await tx.equipmentModel.update({
          where: { id: modelId },
          data: { data: { ...(data as object), [list]: renamed(entries) } },
        });
      }
    }
    return tx.golemPart.update({
      where: { id },
      data: {
        ...(name ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
      },
    });
  });
};

export const deleteGolemPart = async (id: string) => {
  const part = await golemPart(prisma, id);
  const { golems, models } = await golemPartUses(prisma, part);
  assertUnused(golems, `« ${part.name} »`);
  if (models.length) {
    throw new HttpError(
      409,
      `« ${part.name} » : encore sur des modèles du catalogue (${listNames(
        models.map((m) => m.name),
      )}).`,
    );
  }
  return removing(() => prisma.golemPart.delete({ where: { id } }));
};

/* -------------------------------------------------------------------------- */
/*                           Propriétés d'équipement                          */
/* -------------------------------------------------------------------------- */

export const updateProperty = async (id: string, body: Body) => {
  const name = nameIn(body, true);
  const { description } = sanitizeFields(
    { description: { type: 'text' } },
    body,
  ) as { description?: string | null };
  // Pas d'unicité en base : même règle qu'à la création, sans casse.
  if (
    name &&
    (await prisma.property.findFirst({
      where: { id: { not: id }, name: { equals: name, mode: 'insensitive' } },
    }))
  ) {
    throw new HttpError(409, 'Cette propriété existe déjà.');
  }
  return prisma.property.update({
    where: { id },
    data: {
      ...(name ? { name } : {}),
      ...(description !== undefined ? { description } : {}),
    },
  });
};

export const deleteProperty = async (id: string) => {
  const property = await prisma.property.findUnique({
    where: { id },
    include: {
      armors: { select: ON_SHEET },
      meleeWeapons: { select: ON_SHEET },
      rangeWeapons: { select: ON_SHEET },
      equipmentModels: { select: { name: true } },
    },
  });
  if (!property) throw new HttpError(404, 'Propriété introuvable.');
  const { armors, meleeWeapons, rangeWeapons, equipmentModels } = property;
  assertUnused(
    [...armors, ...meleeWeapons, ...rangeWeapons],
    `« ${property.name} »`,
  );
  if (equipmentModels.length) {
    throw new HttpError(
      409,
      `« ${property.name} » : encore sur des modèles du catalogue (${listNames(
        equipmentModels.map((m) => m.name),
      )}).`,
    );
  }
  return removing(() => prisma.property.delete({ where: { id } }));
};
