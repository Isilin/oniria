import { Hono } from 'hono';

import prisma from '@/lib/db/prisma';
import { sanitizeFilename } from '@/lib/helpers/download';
import { renderSheetPdf } from '@/lib/pdf/render';
import type { CharacteristicKey } from '@/lib/rules';
import { CHARACTERISTIC_MAX, CHARACTERISTIC_MIN } from '@/lib/rules/xp';
import {
  createItem,
  deleteItem,
  restoreItem,
  strikeItem,
  updateItem,
} from '@/lib/server/collections';
import { findSheet, listSheets } from '@/lib/server/queries';
import { readSharing, writeSharing } from '@/lib/server/visibility';
import {
  chargePoints,
  deleteGrant,
  grantXp,
  lockSheet,
  readGrant,
  readScopes,
  readXpPayload,
  readXpState,
  resetSheet,
  restorePoints,
  validateSheet,
  withStruckPoints,
} from '@/lib/server/xp';
import {
  readName,
  SHEET_FIELDS,
  sanitizeFields,
  STAT_KEYS,
} from '@/lib/sheet/fields';
import { Prisma } from '@/generated/prisma/client';

import {
  handle,
  handleFile,
  HttpError,
  readJson,
  requireAdmin,
  requireSheetEditor,
  requireUser,
} from '../../platform/api';

/**
 * Fiches : portage de src/app/api/sheets/**. Les routes au segment fixe
 * (`xp`, `pdf`, `lost-points`) sont déclarées avant `/:collection`, pour
 * passer en premier comme dans le routeur de Next.
 */
export const sheetsRoutes = () =>
  new Hono()
    .get('/sheets', (c) =>
      handle(c, async () => {
        const user = await requireUser(c);
        return listSheets(user);
      }),
    )

    .post('/sheets', (c) =>
      handle(c, async () => {
        const user = await requireUser(c);
        const { name, hidden } = await readJson(c);
        return prisma.sheet.create({
          data: {
            user: { connect: { id: user.id } },
            // Sans espaces autour ; vide (ou fait d'espaces) : « Sans nom ».
            name: readName(name) ?? 'Sans nom',
            // Une fiche neuve n'a pas d'Aspect : la valeur par défaut du
            // schéma (« Type ») s'écrivait à l'encre bleue comme si le joueur
            // l'avait choisie. Les fiches existantes gardent la leur.
            aspect: null,
            // Seul un·e MJ peut cacher une fiche, à sa création ou ensuite.
            hidden: user.role === 'ADMIN' && hidden === true,
          },
        });
      }),
    )

    .get('/sheets/:id', (c) =>
      handle(c, async () => {
        const user = await requireUser(c);
        const sheet = await findSheet(c.req.param('id'), user);
        if (!sheet) throw new HttpError(404, 'Fiche introuvable.');
        return sheet;
      }),
    )

    /** MJ : qui voit la fiche, et avec qui la partager. */
    .get('/sheets/:id/sharing', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        return readSharing(c.req.param('id'));
      }),
    )

    /** MJ : cache la fiche, ou la montre à tous, à des joueurs, à des tables. */
    .put('/sheets/:id/sharing', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        return writeSharing(c.req.param('id'), await readJson(c));
      }),
    )

    /**
     * Modifie la fiche. Changer des caractéristiques d'une partie validée
     * est un achat (ou, pour le MJ, une baisse avec remboursement, ou sans :
     * les points sont alors rayés) : son paiement est dans `xp`.
     * Renvoie seulement les champs de la fiche, plus les écritures d'XP.
     */
    .patch('/sheets/:id', (c) =>
      handle(c, async () => {
        const id = c.req.param('id');
        const { user } = await requireSheetEditor(c, id);
        const body = await readJson(c);
        const data = sanitizeFields(SHEET_FIELDS, body);
        // Un personnage garde toujours un nom, comme à sa création.
        if ('name' in data && !data.name) data.name = 'Sans nom';
        const payload = readXpPayload(body);

        for (const key of STAT_KEYS) {
          const value = data[key];
          if (
            value !== undefined &&
            value !== null &&
            ((value as number) < CHARACTERISTIC_MIN ||
              (value as number) > CHARACTERISTIC_MAX)
          ) {
            throw new HttpError(
              400,
              `Une caractéristique va de ${CHARACTERISTIC_MIN} à ${CHARACTERISTIC_MAX}.`,
            );
          }
        }

        // Sans caractéristique, rien ne coûte d'XP : ni transaction ni verrou.
        if (!STAT_KEYS.some((key) => key in data)) {
          return prisma.sheet.update({ where: { id }, data });
        }

        return prisma.$transaction(async (tx) => {
          await lockSheet(tx, id);
          const current = await tx.sheet.findUnique({ where: { id } });
          const target = Object.fromEntries(
            STAT_KEYS.filter((key) => key in data).map((key) => [
              key,
              data[key],
            ]),
          ) as Partial<Record<CharacteristicKey, number | null>>;
          const { entries: addedXpEntries, struck } = await chargePoints(
            tx,
            id,
            { current, target },
            user,
            payload,
          );
          if (Object.keys(struck).length) {
            data.lostPoints = withStruckPoints(current?.lostPoints, struck);
          }
          const sheet = await tx.sheet.update({ where: { id }, data });
          // Les écritures ajoutées au journal, que le client ajoute à la suite.
          return addedXpEntries.length ? { ...sheet, addedXpEntries } : sheet;
        });
      }),
    )

    .delete('/sheets/:id', (c) =>
      handle(c, async () => {
        const id = c.req.param('id');
        await requireSheetEditor(c, id);
        await prisma.sheet.delete({ where: { id } });
        return null;
      }),
    )

    /**
     * La fiche complète en PDF. L'export est ouvert à qui peut la lire :
     * tout le monde, sauf si elle est cachée.
     */
    .get('/sheets/:id/pdf', (c) =>
      handleFile(c, async () => {
        const user = await requireUser(c);
        const sheet = await findSheet(c.req.param('id'), user);
        if (!sheet) throw new HttpError(404, 'Fiche introuvable.');
        const body = await renderSheetPdf(sheet);
        return {
          body,
          filename: `${sanitizeFilename(sheet.name, 'Fiche')}.pdf`,
          type: 'application/pdf',
        };
      }),
    )

    /**
     * MJ : attribue (ou retire, montants négatifs) de l'XP à une fiche. Une
     * seule écriture, atomique à elle seule. Renvoie le journal à jour.
     */
    .post('/sheets/:id/xp', (c) =>
      handle(c, async () => {
        const id = c.req.param('id');
        const user = await requireAdmin(c);
        const grant = readGrant(await readJson(c));
        await grantXp(prisma, [id], user, grant).catch((error) => {
          // Fiche inexistante : la clé étrangère est refusée.
          if (
            error instanceof Prisma.PrismaClientKnownRequestError &&
            error.code === 'P2003'
          ) {
            throw new HttpError(404, 'Fiche introuvable.');
          }
          throw error;
        });
        return readXpState(prisma, id);
      }),
    )

    /** MJ : reset complet ou d'une partie de la fiche (`scopes`). */
    .post('/sheets/:id/xp/reset', (c) =>
      handle(c, async () => {
        const id = c.req.param('id');
        const user = await requireAdmin(c);
        const scopes = readScopes(await readJson(c));
        return prisma.$transaction(async (tx) => {
          await resetSheet(tx, id, user, scopes);
          return readXpState(tx, id);
        });
      }),
    )

    /**
     * Valide la création (ou ce que le MJ a débloqué) : l'XP est dépensée,
     * selon la répartition choisie (`xp.splits`) ou, sans corps, celle
     * proposée.
     */
    .post('/sheets/:id/xp/validate', (c) =>
      handle(c, async () => {
        const id = c.req.param('id');
        const { user } = await requireSheetEditor(c, id);
        const { splits } = (await c.req.text())
          ? readXpPayload(await readJson(c))
          : {};
        return prisma.$transaction(async (tx) => {
          await validateSheet(tx, id, user, splits);
          return readXpState(tx, id);
        });
      }),
    )

    /** MJ : supprime une attribution d'XP faite par erreur. */
    .delete('/sheets/:id/xp/:entryId', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        await deleteGrant(c.req.param('id'), c.req.param('entryId'));
        return null;
      }),
    )

    /**
     * Le MJ rétablit les points rayés d'une caractéristique : offerts ou
     * rachetés (paiement dans `xp`), et la rature s'efface.
     */
    .delete('/sheets/:id/lost-points/:key', (c) =>
      handle(c, async () => {
        const id = c.req.param('id');
        const key = c.req.param('key');
        const { user } = await requireSheetEditor(c, id);
        if (!(STAT_KEYS as readonly string[]).includes(key)) {
          throw new HttpError(404, 'Caractéristique inconnue.');
        }
        const payload = readXpPayload(await readJson(c));
        return prisma.$transaction((tx) =>
          restorePoints(tx, id, key as CharacteristicKey, user, payload),
        );
      }),
    )

    .post('/sheets/:id/:collection', (c) =>
      handle(c, async () => {
        const id = c.req.param('id');
        const { user } = await requireSheetEditor(c, id);
        return createItem(
          id,
          c.req.param('collection'),
          await readJson(c),
          user,
        );
      }),
    )

    .patch('/sheets/:id/:collection/:itemId', (c) =>
      handle(c, async () => {
        const id = c.req.param('id');
        const { user } = await requireSheetEditor(c, id);
        return updateItem(
          id,
          c.req.param('collection'),
          c.req.param('itemId'),
          await readJson(c),
          user,
        );
      }),
    )

    /** `?refund=false` : le MJ retire un élément validé sans rembourser l'XP. */
    .delete('/sheets/:id/:collection/:itemId', (c) =>
      handle(c, async () => {
        const id = c.req.param('id');
        const { user } = await requireSheetEditor(c, id);
        // L'écriture d'XP s'il y en a une (remboursement, perte), sinon null.
        return deleteItem(
          id,
          c.req.param('collection'),
          c.req.param('itemId'),
          user,
          { refund: c.req.query('refund') !== 'false' },
        );
      }),
    )

    /**
     * Le MJ raye un élément : il reste sur la fiche, barré et sans effet, et
     * l'XP payée pour lui est perdue.
     */
    .post('/sheets/:id/:collection/:itemId/lost', (c) =>
      handle(c, async () => {
        const id = c.req.param('id');
        const { user } = await requireSheetEditor(c, id);
        return strikeItem(
          id,
          c.req.param('collection'),
          c.req.param('itemId'),
          user,
        );
      }),
    )

    /** Le MJ rétablit un élément rayé : offert ou racheté (`xp`). */
    .delete('/sheets/:id/:collection/:itemId/lost', (c) =>
      handle(c, async () => {
        const id = c.req.param('id');
        const { user } = await requireSheetEditor(c, id);
        return restoreItem(
          id,
          c.req.param('collection'),
          c.req.param('itemId'),
          await readJson(c),
          user,
        );
      }),
    );
