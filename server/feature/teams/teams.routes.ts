import { Hono } from 'hono';

import prisma from '@/lib/db/prisma';
import { sanitizeFilename } from '@/lib/helpers/download';
import { renderTeamPdf } from '@/lib/pdf/render';
import { findTeam, listTeams } from '@/lib/server/queries';
import { grantXp, readGrant } from '@/lib/server/xp';
import { readName } from '@/lib/sheet/fields';

import {
  handle,
  handleFile,
  HttpError,
  readJson,
  requireAdmin,
} from '../../platform/api';

/** Tables de jeu (MJ) : portage de src/app/api/teams/**. */
export const teamsRoutes = () =>
  new Hono()
    .get('/teams', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        return listTeams();
      }),
    )

    .post('/teams', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        const name = readName((await readJson(c)).name);
        if (!name) throw new HttpError(400, 'Nom manquant.');
        return prisma.team.create({ data: { name } });
      }),
    )

    .get('/teams/:id', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        const team = await findTeam(c.req.param('id'));
        if (!team) throw new HttpError(404, 'Table introuvable.');
        return team;
      }),
    )

    .patch('/teams/:id', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        const name = readName((await readJson(c)).name);
        if (!name) throw new HttpError(400, 'Nom manquant.');
        return prisma.team.update({
          where: { id: c.req.param('id') },
          data: { name },
        });
      }),
    )

    .delete('/teams/:id', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        await prisma.team.delete({ where: { id: c.req.param('id') } });
        return null;
      }),
    )

    /** Toutes les fiches d'une table en un PDF, après la vue d'ensemble. */
    .get('/teams/:id/pdf', (c) =>
      handleFile(c, async () => {
        await requireAdmin(c);
        const team = await findTeam(c.req.param('id'));
        if (!team) throw new HttpError(404, 'Table introuvable.');
        if (team.members.length === 0) {
          throw new HttpError(400, 'Aucun personnage à cette table.');
        }
        const body = await renderTeamPdf(team);
        return {
          body,
          filename: `${sanitizeFilename(team.name, 'Table')}.pdf`,
          type: 'application/pdf',
        };
      }),
    )

    /** Ajoute une fiche à la table. */
    .post('/teams/:id/members', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        const { sheetId } = await readJson(c);
        if (!sheetId) throw new HttpError(400, 'Fiche manquante.');
        return prisma.team.update({
          where: { id: c.req.param('id') },
          data: { members: { connect: [{ id: String(sheetId) }] } },
        });
      }),
    )

    /** Retire une fiche de la table (la fiche n'est pas supprimée). */
    .delete('/teams/:id/members/:memberId', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        return prisma.team.update({
          where: { id: c.req.param('id') },
          data: { members: { disconnect: [{ id: c.req.param('memberId') }] } },
        });
      }),
    )

    /**
     * MJ : distribue la même XP aux personnages d'une table (tous, ou ceux
     * de `sheetIds`).
     */
    .post('/teams/:id/xp', (c) =>
      handle(c, async () => {
        // Droits et membres de la table lus en parallèle.
        const [user, team] = await Promise.all([
          requireAdmin(c),
          prisma.team.findUnique({
            where: { id: c.req.param('id') },
            include: { members: { select: { id: true } } },
          }),
        ]);
        const body = await readJson(c);
        const grant = readGrant(body);
        if (!team) throw new HttpError(404, 'Table introuvable.');
        const members = team.members.map((m) => m.id);
        const sheetIds = Array.isArray(body.sheetIds)
          ? members.filter((id) => body.sheetIds.includes(id))
          : members;
        if (sheetIds.length === 0) {
          throw new HttpError(400, 'Aucun personnage choisi.');
        }
        // Une seule écriture (createMany), atomique à elle seule.
        await grantXp(prisma, sheetIds, user, grant);
        return { count: sheetIds.length };
      }),
    );
