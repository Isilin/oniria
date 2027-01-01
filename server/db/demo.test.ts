import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import { DEMO_MODELS, DEMO_RANDOM_TABLES } from '../../prisma/demo/catalog';
import { demoRefusal } from '../../prisma/demo/guard';
import { DEMO_SHEETS, DEMO_TEAMS } from '../../prisma/demo/sheets';
import { creationStep, xpSummary } from '@/lib/rules/xp';
import { isTestLoginEnabled } from '@/lib/server/test-login';
import { readEquipmentModel } from '@/lib/sheet/equipment-models';
import { COLLECTIONS, type CollectionKey } from '@/lib/sheet/fields';
import { TINTS } from '@/lib/tints';
import { startTestDatabase } from '../testing/test-db';

const NEON = 'postgresql://u:p@ep-calme-123.eu-central-1.aws.neon.tech/neondb';
const FORGE = 'postgresql://oniria_app:p@forge-pg:5432/oniria';
const LOCAL = 'postgresql://postgres:postgres@127.0.0.1:5432/oniria';

describe('jamais en production', () => {
  it('n’écrit que sur un aperçu ou en local, dans une base Neon ou locale', () => {
    expect(demoRefusal({ VERCEL_ENV: 'preview' }, NEON)).toBeNull();
    // Vercel peut poser NODE_ENV=production pendant le build.
    const build = { VERCEL_ENV: 'preview', NODE_ENV: 'production' };
    expect(demoRefusal(build, NEON)).toBeNull();
    expect(demoRefusal({}, LOCAL)).toBeNull();

    // forge : son image, puis sa base depuis n'importe où.
    expect(demoRefusal({ NODE_ENV: 'production' }, FORGE)).toBeTruthy();
    expect(demoRefusal({ NODE_ENV: 'production' }, LOCAL)).toBeTruthy();
    expect(demoRefusal({}, FORGE)).toBeTruthy();
    expect(demoRefusal({ VERCEL_ENV: 'preview' }, FORGE)).toBeTruthy();
    expect(demoRefusal({ VERCEL_ENV: 'production' }, NEON)).toBeTruthy();
    expect(
      demoRefusal({}, 'postgresql://u@neon.tech.exemple.fr/x'),
    ).toBeTruthy();
    expect(demoRefusal({}, undefined)).toBeTruthy();
    expect(demoRefusal({}, 'illisible')).toBeTruthy();
  });

  it('la connexion de test reste fermée, même avec sa variable', () => {
    const env = { ENABLE_TEST_LOGIN: 'true' };
    expect(isTestLoginEnabled(env)).toBe(true);
    const preview = { VERCEL_ENV: 'preview', NODE_ENV: 'production' };
    expect(isTestLoginEnabled({ ...env, ...preview })).toBe(true);
    expect(isTestLoginEnabled({ ...env, NODE_ENV: 'production' })).toBe(false);
    expect(isTestLoginEnabled({ ...env, VERCEL_ENV: 'production' })).toBe(
      false,
    );
    expect(isTestLoginEnabled(preview)).toBe(false);
  });

  it('ni l’app, ni le seed de production n’importent ces données', async () => {
    const root = path.resolve(import.meta.dirname, '../..');
    const files = (
      await Promise.all(
        ['src', 'server', 'prisma/seeds'].map(async (dir) =>
          (await readdir(path.join(root, dir), { recursive: true })).map(
            (file) => path.join(root, dir, file),
          ),
        ),
      )
    )
      .flat()
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\.ts$|generated/.test(f));
    files.push(path.join(root, 'prisma/seed.ts'));
    expect(files.length).toBeGreaterThan(100);
    for (const file of files) {
      const source = await readFile(file, 'utf8');
      expect(/prisma\/demo|\.\/demo|seed-test'/.test(source), file).toBe(false);
    }
  });
});

describe('données de test', () => {
  let stop: () => Promise<void>;
  let prisma: typeof import('@/lib/db/prisma').default;
  let seedDemo: typeof import('../../prisma/demo').seedDemo;
  const log: string[] = [];

  beforeAll(async () => {
    ({ stop } = await startTestDatabase());
    ({ default: prisma } = await import('@/lib/db/prisma'));
    const { seedCatalog } = await import('../../prisma/seeds');
    const { ensureTestData } = await import('@/lib/server/test-data');
    ({ seedDemo } = await import('../../prisma/demo'));
    await seedCatalog(prisma);
    await ensureTestData(prisma);
    await seedDemo((line) => log.push(line));
  }, 120_000);

  afterAll(async () => {
    await prisma?.$disconnect();
    await stop?.();
  });

  const load = (id: string) =>
    prisma.sheet.findUniqueOrThrow({
      where: { id },
      include: {
        xpEntries: { orderBy: { seq: 'asc' } },
        skills: { include: { skill: true } },
        spyree: { include: { potential: true } },
        corpus: true,
      },
    });

  it('crée toutes les fiches, sans rien sauter', async () => {
    expect(log.filter((line) => line.includes('sauté'))).toEqual([]);
    expect(
      await prisma.sheet.count({ where: { id: { startsWith: 'test-cas-' } } }),
    ).toBe(DEMO_SHEETS.length);
  });

  it('montre chaque état d’XP', async () => {
    const step = async (id: string) => creationStep(xpSummary(await load(id)));
    expect(await step('test-cas-creation-1')).toBe(1);
    expect(await step('test-cas-creation-2')).toBe(2);
    expect(await step('test-cas-creation-3')).toBe(3);

    const summary = async (id: string) => xpSummary(await load(id));
    const reopened = await summary('test-cas-reset-partiel');
    expect([...reopened.unlocked].sort()).toEqual(['body', 'martial']);
    const old = await summary('test-cas-ancienne');
    expect(old.unlocked).toEqual([]);
    expect(old.consistency.legacy).toBeGreaterThan(0);
    expect(old.consistency.diff).toBe(0);
    expect((await summary('test-cas-ecart')).consistency.diff).not.toBe(0);
    const spent = await summary('test-cas-zero-xp');
    expect(spent.left).toEqual({ feel: 0, learn: 0, live: 0 });
    // Les autres fiches validées ont un journal juste.
    for (const id of ['test-cas-complete', 'test-cas-rayures']) {
      expect((await summary(id)).consistency.diff, id).toBe(0);
    }
    const kinds = (await load('test-cas-rayures')).xpEntries.map((e) => e.kind);
    expect(new Set(kinds)).toEqual(
      new Set(['GAIN', 'SPEND', 'REFUND', 'LOSS', 'GIFT']),
    );
  });

  it('a, dans chaque liste, un élément rayé et un actif', async () => {
    for (const key of Object.keys(COLLECTIONS) as CollectionKey[]) {
      const delegate = prisma[COLLECTIONS[key].model] as unknown as {
        count(args: object): Promise<number>;
      };
      const sheetId = 'test-cas-rayures';
      const active = { where: { sheetId, lostAt: null } };
      const struck = { where: { sheetId, lostAt: { not: null } } };
      expect(await delegate.count(active), key).toBeGreaterThan(0);
      expect(await delegate.count(struck), key).toBeGreaterThan(0);
    }
    const { lostPoints } = await load('test-cas-rayures');
    expect(lostPoints).toMatchObject({ strength: expect.anything() });
  });

  it('montre toutes les teintes, tous les rangs et tous les degrés', async () => {
    const tints = new Set(DEMO_SHEETS.map((s) => s.fields.tint));
    for (const { key } of TINTS) expect(tints, key).toContain(key);
    const full = await load('test-cas-complete');
    expect(full.spyree.map((s) => s.level).sort()).toEqual([1, 2, 3, 4, 5]);
    expect(new Set(full.skills.map((s) => s.skill.degree)).size).toBe(5);
    expect(full.corpus).toHaveLength(await prisma.corpusType.count());
  });

  it('n’a que des modèles que l’app accepterait', () => {
    for (const model of DEMO_MODELS) {
      expect(readEquipmentModel({ ...model }).data).toEqual(model.data);
    }
    for (const { name, die, entries } of DEMO_RANDOM_TABLES) {
      const faces = entries.map(([last]) => last);
      expect(faces, name).toEqual([...new Set(faces)].sort((a, b) => a - b));
      expect(faces.at(-1), name).toBe(die);
      expect(name.length, name).toBeLessThanOrEqual(200);
    }
  });

  it('relancé, ne double rien, garde les essais et rend ce qui manque', async () => {
    const count = async () => ({
      sheets: await prisma.sheet.count(),
      teams: await prisma.team.count(),
      users: await prisma.user.count(),
      whitelist: await prisma.whitelist.count(),
      models: await prisma.equipmentModel.count(),
      parts: await prisma.golemPart.count(),
      aspects: await prisma.aspect.count(),
      tables: await prisma.randomTable.count(),
      entries: await prisma.randomTableEntry.count(),
      xp: await prisma.xpEntry.count(),
    });
    const before = await count();
    await prisma.sheet.update({
      where: { id: 'test-cas-zeros' },
      data: { name: 'Renommée' },
    });
    await prisma.team.update({
      where: { id: 'test-table-petite' },
      data: { members: { set: [] } },
    });
    await prisma.sheet.delete({ where: { id: 'test-cas-ancienne' } });
    await prisma.randomTable.delete({ where: { id: 'test-alea-boucle-a' } });

    expect(await seedDemo(() => {})).toBe(1);
    expect(await count()).toEqual(before);
    expect((await load('test-cas-zeros')).name).toBe('Renommée');
    const [small, large] = await Promise.all(
      ['test-table-petite', 'test-table-grande'].map((id) =>
        prisma.team.findUniqueOrThrow({
          where: { id },
          include: { members: true },
        }),
      ),
    );
    expect(small.members).toEqual([]);
    expect(large.members).toHaveLength(DEMO_TEAMS[0].members.length);
    expect(await seedDemo(() => {})).toBe(0);
  }, 60_000);
});
