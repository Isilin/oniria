import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { spawn } from 'node:child_process';
import { mkdtemp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import pg from 'pg';
import { afterEach, describe, expect, it } from 'vite-plus/test';

import { checksum, migrate, migrateDatabase } from './migrate';

const ROOT = path.resolve(import.meta.dirname, '../..');
const MIGRATIONS = path.join(ROOT, 'prisma/migrations');
const MIGRATION_NAMES = [
  '0_baseline',
  '20261101000000_fiches_completes',
  '20261102000000_journal_experience',
  '20261103000000_teinte_et_preferences',
  '20261108000000_elements_rayes',
  '20261215000000_catalogue_mj_competences',
  '20261216000000_catalogue_mj_equipement',
  '20261222000000_fiches_cachees',
  '20261222010000_catalogue_initial',
  '20261222020000_catalogue_sorts_golems',
  '20261222030000_catalogue_aspects',
  '20261230000000_ambidextrie_et_deployable',
  '20261231000000_traits_plusieurs_montants',
  '20261231010000_golems_types_et_catalogue',
  '20261231020000_tables_aleatoires',
];

const cleanups: Array<() => Promise<unknown>> = [];
afterEach(async () => {
  while (cleanups.length) await cleanups.pop()?.();
});

/** Base vide en mémoire (PGlite), utilisable directement comme connexion. */
const memoryDb = async () => {
  const db = await PGlite.create();
  cleanups.push(() => db.close());
  return db;
};

/** Dossier de migrations fabriqué pour un test. */
const migrationsDir = async (scripts: Record<string, string>) => {
  const dir = await mkdtemp(path.join(tmpdir(), 'oniria-migrations-'));
  cleanups.push(() => rm(dir, { recursive: true, force: true }));
  for (const [name, script] of Object.entries(scripts)) {
    await mkdir(path.join(dir, name));
    await writeFile(path.join(dir, name, 'migration.sql'), script);
  }
  return dir;
};

const history = async (db: Pick<PGlite, 'query'>) =>
  (
    await db.query<Record<string, unknown>>(
      `SELECT migration_name, checksum, logs, rolled_back_at,
              applied_steps_count, finished_at IS NOT NULL AS finished
       FROM "_prisma_migrations" ORDER BY migration_name`,
    )
  ).rows;

// Démarrer PGlite prend plusieurs secondes.
describe('migrate', { timeout: 30_000 }, () => {
  it('reprend les traits et les golems déjà écrits, sans rien effacer', async () => {
    const db = await memoryDb();
    const split = MIGRATION_NAMES.indexOf(
      '20261231000000_traits_plusieurs_montants',
    );
    const script = (name: string) =>
      readFile(path.join(MIGRATIONS, name, 'migration.sql'), 'utf8');
    for (const name of MIGRATION_NAMES.slice(0, split)) {
      await db.exec(await script(name));
    }
    await db.exec(`
      INSERT INTO "users" ("id", "updated_at") VALUES ('u', now());
      INSERT INTO "Sheet" ("id", "user_id") VALUES ('s', 'u');
      INSERT INTO "Trait" ("id", "sheet_id", "balance") VALUES ('a', 's', -1), ('b', 's', NULL);
      INSERT INTO "Golem" ("id", "sheet_id", "artefact", "symbiosis", "heart")
        VALUES ('g', 's', 'Régénérative / Spirituelle', E'Alliance\\n\\nÉcho', NULL);
      INSERT INTO "equipment_models" ("id", "kind", "category", "name", "data")
        VALUES ('m', 'GOLEM', 'Divers', 'Essai', '{"heart": "Pierre"}');
    `);
    for (const name of MIGRATION_NAMES.slice(split)) {
      await db.exec(await script(name));
    }
    const rows = async (sql: string) => (await db.query(sql)).rows;
    expect(
      await rows('SELECT "balance", "balances" FROM "Trait" ORDER BY "id"'),
    ).toEqual([
      { balance: -1, balances: [-1] },
      { balance: null, balances: [] },
    ]);
    expect(await rows('SELECT * FROM "Golem"')).toMatchObject([
      {
        kind: 'SOUL',
        artefact: 'Régénérative / Spirituelle',
        artefacts: ['Régénérative', 'Spirituelle'],
        symbioses: ['Alliance', 'Écho'],
        hearts: [],
        consciences: [],
      },
    ]);
    expect(
      await rows('SELECT "data" FROM "equipment_models" WHERE "id" = \'m\''),
    ).toEqual([
      {
        data: {
          heart: 'Pierre',
          artefacts: [],
          symbioses: [],
          hearts: ['Pierre'],
        },
      },
    ]);
  });

  it('applique toutes les migrations sur une base vide, puis plus rien', async () => {
    const db = await memoryDb();

    expect(await migrate(db, MIGRATIONS)).toEqual(MIGRATION_NAMES);
    expect(await migrate(db, MIGRATIONS)).toEqual([]);

    const rows = await history(db);
    expect(rows.map((row) => row.migration_name)).toEqual(MIGRATION_NAMES);
    for (const row of rows) {
      expect(row).toMatchObject({
        logs: null,
        rolled_back_at: null,
        applied_steps_count: 1,
        finished: true,
      });
      expect(row.checksum).toMatch(/^[0-9a-f]{64}$/);
    }
  });

  it('n’applique que les migrations nouvelles', async () => {
    const db = await memoryDb();
    const first = await migrationsDir({ '1_a': 'CREATE TABLE a (id int);' });
    expect(await migrate(db, first)).toEqual(['1_a']);

    const second = await migrationsDir({
      '1_a': 'CREATE TABLE a (id int);',
      '2_b': 'CREATE TABLE b (id int);',
    });
    expect(await migrate(db, second)).toEqual(['2_b']);
    expect((await history(db)).map((row) => row.checksum)).toEqual([
      checksum('CREATE TABLE a (id int);'),
      checksum('CREATE TABLE b (id int);'),
    ]);
  });

  it('refuse une base qui a des tables sans historique', async () => {
    const db = await memoryDb();
    await db.exec('CREATE TABLE "User" (id text);');

    await expect(migrate(db, MIGRATIONS)).rejects.toThrow(
      /tables sans historique/,
    );
    const { rows } = await db.query(
      `SELECT to_regclass('"_prisma_migrations"') AS history`,
    );
    expect(rows).toEqual([{ history: null }]);
  });

  it('annule une migration en échec, la note et bloque les suivantes', async () => {
    const db = await memoryDb();
    const dir = await migrationsDir({
      '1_ok': 'CREATE TABLE a (id int);',
      '2_bad': 'CREATE TABLE b (id int);\nSELECT 1 / 0;',
    });

    await expect(migrate(db, dir)).rejects.toThrow(/2_bad en échec/);

    // Le script entier est annulé : pas de table b.
    const { rows } = await db.query(`SELECT to_regclass('b') AS b`);
    expect(rows).toEqual([{ b: null }]);
    const [ok, bad] = await history(db);
    expect(ok).toMatchObject({ migration_name: '1_ok', finished: true });
    expect(bad).toMatchObject({
      migration_name: '2_bad',
      finished: false,
      applied_steps_count: 0,
    });
    expect(bad.logs).toMatch(/division by zero/);

    await expect(migrate(db, dir)).rejects.toThrow(/en échec dans la base/);
  });
});

/**
 * Base Postgres vide joignable par URL, pour la CLI Prisma :
 * - `TEST_DATABASE_URL` (Postgres 18 en CI) : une base créée pour le test ;
 * - sinon, PGlite derrière un serveur de socket local.
 */
const urlDb = async (): Promise<string> => {
  const admin = process.env.TEST_DATABASE_URL;
  if (admin) {
    const name = `oniria_test_${Math.random().toString(36).slice(2, 10)}`;
    const client = new pg.Client({ connectionString: admin });
    await client.connect();
    await client.query(`CREATE DATABASE ${name}`);
    await client.end();
    cleanups.push(async () => {
      const dropper = new pg.Client({ connectionString: admin });
      await dropper.connect();
      await dropper.query(`DROP DATABASE IF EXISTS ${name} WITH (FORCE)`);
      await dropper.end();
    });
    const url = new URL(admin);
    url.pathname = `/${name}`;
    return url.toString();
  }

  const db = await PGlite.create();
  const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 0 });
  await server.start();
  cleanups.push(async () => {
    await server.stop();
    await db.close();
  });
  return `postgresql://postgres:postgres@${server.getServerConn()}/postgres?sslmode=disable`;
};

/**
 * Lance la CLI Prisma sans bloquer ce processus : le serveur PGlite qui
 * répond à la CLI tourne ici.
 */
const prismaCli = (
  args: ReadonlyArray<string>,
  { env }: { env: NodeJS.ProcessEnv },
) =>
  new Promise<{ status: number | null; stdout: string; stderr: string }>(
    (resolve, reject) => {
      const child = spawn(
        process.execPath,
        [path.join(ROOT, 'node_modules/prisma/build/index.js'), ...args],
        { cwd: ROOT, env, timeout: 120_000 },
      );
      let stdout = '';
      let stderr = '';
      child.stdout.on('data', (chunk) => (stdout += chunk));
      child.stderr.on('data', (chunk) => (stderr += chunk));
      child.on('error', reject);
      child.on('close', (status) => resolve({ status, stdout, stderr }));
    },
  );

/** Ce que les deux outils doivent produire à l'identique. */
const snapshot = async (url: string) => {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const query = async (text: string) => (await client.query(text)).rows;
    return {
      history: await query(
        `SELECT migration_name, checksum, logs, rolled_back_at,
                applied_steps_count, finished_at IS NOT NULL AS finished,
                started_at <= finished_at AS ordered,
                length(id) AS id_length
         FROM "_prisma_migrations" ORDER BY migration_name`,
      ),
      columns: await query(
        `SELECT table_name, column_name, data_type, udt_name, is_nullable,
                column_default
         FROM information_schema.columns WHERE table_schema = 'public'
         ORDER BY table_name, column_name`,
      ),
      constraints: await query(
        `SELECT conrelid::regclass::text AS table_name, conname,
                pg_get_constraintdef(oid) AS definition
         FROM pg_constraint WHERE connamespace = 'public'::regnamespace
         ORDER BY 1, 2`,
      ),
      indexes: await query(
        `SELECT tablename, indexname, indexdef FROM pg_indexes
         WHERE schemaname = 'public' ORDER BY 1, 2`,
      ),
      enums: await query(
        `SELECT t.typname, e.enumlabel FROM pg_enum e
         JOIN pg_type t ON t.oid = e.enumtypid ORDER BY 1, e.enumsortorder`,
      ),
    };
  } finally {
    await client.end();
  }
};

describe('parité avec prisma migrate deploy', () => {
  it('produit le même historique et le même schéma', async () => {
    const prismaUrl = await urlDb();
    const ownUrl = await urlDb();

    const result = await prismaCli(['migrate', 'deploy'], {
      // Les trois variables : aucune ne peut venir d'un .env local.
      env: {
        ...process.env,
        POSTGRES_URL_NON_POOLING: prismaUrl,
        POSTGRES_PRISMA_URL: prismaUrl,
        DATABASE_URL: prismaUrl,
        PRISMA_HIDE_UPDATE_MESSAGE: '1',
      },
    });
    expect(result.status, result.stdout + result.stderr).toBe(0);

    expect(await migrateDatabase(ownUrl, MIGRATIONS)).toEqual(MIGRATION_NAMES);

    const [expected, actual] = [
      await snapshot(prismaUrl),
      await snapshot(ownUrl),
    ];
    expect(actual.history).toHaveLength(MIGRATION_NAMES.length);
    expect(actual).toEqual(expected);
  }, 180_000);
});
