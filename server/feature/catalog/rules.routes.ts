import { type Context, Hono } from 'hono';

import * as random from '@/lib/server/random-tables';
import * as rules from '@/lib/server/rules-catalog';

import { handle, readJson, requireAdmin } from '../../platform/api';

type Body = Record<string, unknown>;

/** Ce que le MJ crée, modifie et supprime, par adresse. */
const RESOURCES: ReadonlyArray<{
  readonly path: string;
  /** Les propriétés se créent dans catalog.routes.ts (depuis une fiche). */
  readonly create?: (body: Body) => Promise<unknown>;
  readonly update: (id: string, body: Body) => Promise<unknown>;
  readonly remove: (id: string) => Promise<unknown>;
}> = [
  {
    path: '/skills',
    create: rules.createSkill,
    update: rules.updateSkill,
    remove: rules.deleteSkill,
  },
  {
    path: '/potentials',
    create: rules.createPotential,
    update: rules.updatePotential,
    remove: rules.deletePotential,
  },
  {
    path: '/potential-types',
    create: rules.createPotentialType,
    update: rules.updatePotentialType,
    remove: rules.deletePotentialType,
  },
  {
    path: '/corpus-types',
    create: rules.createCorpusType,
    update: rules.updateCorpusType,
    remove: rules.deleteCorpusType,
  },
  {
    path: '/aspects',
    create: rules.createAspect,
    update: rules.updateAspect,
    remove: rules.deleteAspect,
  },
  {
    path: '/golem-parts',
    create: rules.createGolemPart,
    update: rules.updateGolemPart,
    remove: rules.deleteGolemPart,
  },
  {
    path: '/properties',
    update: rules.updateProperty,
    remove: rules.deleteProperty,
  },
  {
    path: '/random-tables',
    create: random.createRandomTable,
    update: random.updateRandomTable,
    remove: random.deleteRandomTable,
  },
];

/**
 * Catalogues de règles : écritures réservées aux MJ, lecture par /catalog.
 * Les tables aléatoires se lisent à part : /catalog est ouvert aux joueurs.
 */
export const rulesRoutes = () => {
  const app = new Hono();
  const admin = (c: Context, action: () => Promise<unknown>) =>
    handle(c, async () => {
      await requireAdmin(c);
      return action();
    });
  app.get('/random-tables', (c) => admin(c, random.listRandomTables));
  for (const { path, create, update, remove } of RESOURCES) {
    if (create) {
      app.post(path, (c) => admin(c, async () => create(await readJson(c))));
    }
    app.patch(`${path}/:id`, (c) =>
      admin(c, async () => update(c.req.param('id'), await readJson(c))),
    );
    app.delete(`${path}/:id`, (c) => admin(c, () => remove(c.req.param('id'))));
  }
  return app;
};
