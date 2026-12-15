import { Hono } from 'hono';

import prisma from '@/lib/db/prisma';
import { listWhitelist } from '@/lib/server/queries';
import { explainDuplicate, normalizeEmail } from '@/lib/server/whitelist';

import { handle, readJson, requireAdmin } from '../../platform/api';

/** Whitelist (MJ) : portage de src/app/api/whitelist/**. */
export const whitelistRoutes = () =>
  new Hono()
    .get('/whitelist', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        return listWhitelist();
      }),
    )

    .post('/whitelist', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        const { email } = await readJson(c);
        const data = { email: normalizeEmail(email) };
        return explainDuplicate(() => prisma.whitelist.create({ data }));
      }),
    )

    /** Corrige une adresse (mêmes règles qu'à l'ajout ; 409 si elle existe déjà). */
    .patch('/whitelist/:id', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        const { email } = await readJson(c);
        const data = { email: normalizeEmail(email) };
        return explainDuplicate(() =>
          prisma.whitelist.update({ where: { id: c.req.param('id') }, data }),
        );
      }),
    )

    .delete('/whitelist/:id', (c) =>
      handle(c, async () => {
        await requireAdmin(c);
        await prisma.whitelist.delete({ where: { id: c.req.param('id') } });
        return null;
      }),
    );
