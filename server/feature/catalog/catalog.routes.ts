import { Hono } from 'hono';

import prisma from '@/lib/db/prisma';
import { EQUIPMENT_MODEL_INCLUDE } from '@/lib/db/sheet';
import { readEquipmentModel } from '@/lib/sheet/equipment-models';
import { readNickname } from '@/lib/nickname';
import { parsePreferences } from '@/lib/preferences';
import { loadCatalog } from '@/lib/server/queries';
import { readName, TEXT_MAX } from '@/lib/sheet/fields';

import {
  handle,
  HttpError,
  readJson,
  requireAdmin,
  requireUser,
} from '../../platform/api';

/** Un modèle du même nom dans la même catégorie : refus lisible. */
const createOrConflict = async <T>(write: () => Promise<T>) => {
  try {
    return await write();
  } catch (e) {
    if ((e as { code?: string }).code === 'P2002') {
      throw new HttpError(409, 'Ce modèle existe déjà dans cette catégorie.');
    }
    throw e;
  }
};

/**
 * Catalogues de règles, propriétés d'équipement et réglages de la personne
 * connectée : portage de src/app/api/{catalog,properties,me/preferences}.
 */
export const catalogRoutes = () =>
  new Hono()
    /** Types de Corpus, potentiels, compétences, propriétés. */
    .get('/catalog', (c) =>
      handle(c, async () => {
        await requireUser(c);
        return loadCatalog();
      }),
    )

    .get('/properties', (c) =>
      handle(c, async () => {
        await requireUser(c);
        return prisma.property.findMany({ orderBy: { name: 'asc' } });
      }),
    )

    /** Les MJ peuvent enrichir le catalogue des propriétés d'équipement. */
    .post('/properties', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        const { name, description } = await readJson(c);
        const trimmed = readName(name);
        if (!trimmed) throw new HttpError(400, 'Nom manquant.');
        const text = description ? String(description) : null;
        if (text && text.length > TEXT_MAX) {
          throw new HttpError(400, 'Description trop longue.');
        }
        const existing = await prisma.property.findFirst({
          where: { name: { equals: trimmed, mode: 'insensitive' } },
        });
        if (existing) return existing;
        return prisma.property.create({
          data: { name: trimmed, description: text },
        });
      }),
    )

    /** Équipement, sortilèges, golems : les MJ créent, modifient, retirent. */
    .post('/equipment-models', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        const { properties, ...model } = readEquipmentModel(await readJson(c));
        return createOrConflict(() =>
          prisma.equipmentModel.create({
            data: {
              kind: model.kind,
              category: model.category,
              name: model.name,
              data: model.data as object,
              properties: { connect: (properties ?? []).map((id) => ({ id })) },
            },
            include: EQUIPMENT_MODEL_INCLUDE,
          }),
        );
      }),
    )

    .patch('/equipment-models/:id', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        const id = c.req.param('id');
        const current = await prisma.equipmentModel.findUnique({
          where: { id },
        });
        if (!current) throw new HttpError(404, 'Modèle introuvable.');
        const body = await readJson(c);
        // Le type ne change pas : les champs se valident selon le sien.
        const { properties, ...model } = readEquipmentModel(
          { ...body, kind: current.kind },
          true,
        );
        return createOrConflict(() =>
          prisma.equipmentModel.update({
            where: { id },
            data: {
              ...(model.category ? { category: model.category } : {}),
              ...(model.name ? { name: model.name } : {}),
              ...(model.data ? { data: model.data as object } : {}),
              ...(properties
                ? { properties: { set: properties.map((p) => ({ id: p })) } }
                : {}),
            },
            include: EQUIPMENT_MODEL_INCLUDE,
          }),
        );
      }),
    )

    .delete('/equipment-models/:id', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        const { count } = await prisma.equipmentModel.deleteMany({
          where: { id: c.req.param('id') },
        });
        if (!count) throw new HttpError(404, 'Modèle introuvable.');
        return { ok: true };
      }),
    )

    /**
     * Pseudo de la personne connectée, à la place du nom de son compte
     * Google. La connexion n'écrit `name` qu'à la création du compte : il
     * n'est jamais écrasé ensuite.
     */
    .patch('/me', (c) =>
      handle(c, async () => {
        const user = await requireUser(c);
        const name = readNickname((await readJson(c)).name);
        return prisma.user.update({
          where: { id: user.id },
          data: { name },
          select: { name: true },
        });
      }),
    )

    /** Réglages de l'interface de la personne connectée. */
    .get('/me/preferences', (c) =>
      handle(c, async () => {
        const user = await requireUser(c);
        const row = await prisma.user.findUnique({
          where: { id: user.id },
          select: { preferences: true },
        });
        return parsePreferences(row?.preferences);
      }),
    )

    /** Fusionne les réglages envoyés avec ceux déjà enregistrés. */
    .patch('/me/preferences', (c) =>
      handle(c, async () => {
        const user = await requireUser(c);
        const patch = parsePreferences(await readJson(c));
        const row = await prisma.user.findUnique({
          where: { id: user.id },
          select: { preferences: true },
        });
        const preferences = { ...parsePreferences(row?.preferences), ...patch };
        await prisma.user.update({
          where: { id: user.id },
          data: { preferences },
        });
        return preferences;
      }),
    );
