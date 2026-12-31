import type { Prisma } from '@/generated/prisma/client';
import prisma from '@/lib/db/prisma';
import {
  DICE,
  facesOf,
  type RandomEntry,
  type RandomTable,
} from '@/lib/random-tables';
import { HttpError } from '@/lib/server/errors';
import { readName, sanitizeFields, ValidationError } from '@/lib/sheet/fields';

/**
 * Tables aléatoires, réservées aux MJ : ne jamais les joindre à une réponse
 * qu'un joueur peut lire (`/api/catalog`, une fiche, un PDF).
 */

type Body = Record<string, unknown>;

const SELECT = {
  id: true,
  category: true,
  name: true,
  die: true,
  entries: {
    select: { last: true, text: true, targetId: true },
    orderBy: { last: 'asc' },
  },
} satisfies Prisma.RandomTableSelect;

export const listRandomTables = (): Promise<RandomTable[]> =>
  prisma.randomTable.findMany({
    select: SELECT,
    orderBy: [{ category: 'asc' }, { name: 'asc' }],
  });

const readTableName = (value: unknown) => {
  const name = readName(value);
  if (!name) throw new ValidationError('Nom manquant.');
  return name;
};

const readDie = (value: unknown) => {
  const die = DICE.find((d) => d === Number(value));
  if (!die) throw new ValidationError('Dé inconnu.');
  return die;
};

const readEntries = (value: unknown): RandomEntry[] => {
  if (!Array.isArray(value)) {
    throw new ValidationError('« entries » doit être une liste.');
  }
  return value.map((entry) => {
    const { last, text, targetId } = sanitizeFields(
      {
        last: { type: 'int', required: true },
        text: { type: 'text' },
        targetId: { type: 'ref' },
      },
      entry,
    ) as Partial<RandomEntry>;
    return { last: last ?? 0, text: text ?? '', targetId: targetId ?? null };
  });
};

/** Les plages se suivent, de la première face du dé à la dernière. */
const assertCovers = (entries: RandomEntry[], die: number) => {
  const inOrder = entries.every(
    (e, i) => e.last > (i === 0 ? 0 : entries[i - 1].last),
  );
  if (!inOrder || entries.at(-1)?.last !== die) {
    throw new ValidationError(
      `Les plages doivent couvrir le dé de 1 à ${die}, dans l’ordre.`,
    );
  }
};

const assertTargetsExist = async (entries: RandomEntry[]) => {
  const ids = [
    ...new Set(entries.flatMap((e) => (e.targetId ? [e.targetId] : []))),
  ];
  const known = await prisma.randomTable.count({ where: { id: { in: ids } } });
  if (known !== ids.length) {
    throw new HttpError(400, 'La table liée n’existe plus.');
  }
};

/** Deux tables du même nom dans la même catégorie : refus lisible. */
const conflict = (e: unknown): never => {
  if ((e as { code?: string }).code === 'P2002') {
    throw new HttpError(409, 'Cette table existe déjà dans cette catégorie.');
  }
  throw e;
};

export const createRandomTable = async (body: Body): Promise<RandomTable> => {
  const name = readTableName(body.name);
  const category = readName(body.category) ?? '';
  const die = readDie(body.die);
  return prisma.randomTable
    .create({
      data: { name, category, die, entries: { create: facesOf(die) } },
      select: SELECT,
    })
    .catch(conflict);
};

export const updateRandomTable = async (
  id: string,
  body: Body,
): Promise<RandomTable> => {
  const current = await prisma.randomTable.findUnique({
    where: { id },
    select: SELECT,
  });
  if (!current) throw new HttpError(404, 'Table aléatoire introuvable.');
  const die = body.die === undefined ? current.die : readDie(body.die);
  const entries =
    body.entries === undefined ? undefined : readEntries(body.entries);
  assertCovers(entries ?? current.entries, die);
  if (entries) await assertTargetsExist(entries);
  return prisma.randomTable
    .update({
      where: { id },
      data: {
        die,
        ...(body.name !== undefined ? { name: readTableName(body.name) } : {}),
        ...(body.category !== undefined
          ? { category: readName(body.category) ?? '' }
          : {}),
        // Toutes les entrées à la fois : une plage change ses voisines.
        ...(entries ? { entries: { deleteMany: {}, create: entries } } : {}),
      },
      select: SELECT,
    })
    .catch(conflict);
};

/** On ne supprime pas une table où une autre envoie encore. */
export const deleteRandomTable = async (id: string) => {
  const table = await prisma.randomTable.findUnique({
    where: { id },
    select: {
      name: true,
      linkedFrom: {
        where: { tableId: { not: id } },
        select: { table: { select: { name: true } } },
      },
    },
  });
  if (!table) throw new HttpError(404, 'Table aléatoire introuvable.');
  const names = [...new Set(table.linkedFrom.map((e) => e.table.name))];
  if (names.length) {
    throw new HttpError(
      409,
      `« ${table.name} »\u00a0: une autre table y mène encore (${names.join(', ')}).`,
    );
  }
  await prisma.randomTable.delete({ where: { id } });
  return { ok: true };
};
