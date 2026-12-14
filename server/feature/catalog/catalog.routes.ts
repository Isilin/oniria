import { Hono } from 'hono';

import prisma from '@/lib/db/prisma';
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
