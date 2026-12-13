import { createHash, randomUUID } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import pg from 'pg';

/**
 * Une connexion. `exec` passe par le protocole de requête simple : un fichier
 * de migration entier (blocs DO compris) s'exécute en une fois, dans une
 * transaction implicite, comme avec `prisma migrate deploy`. Un client
 * node-postgres et PGlite conviennent tous les deux.
 */
export interface MigrationConnection {
  readonly query: (
    text: string,
    params?: Array<unknown>,
  ) => Promise<{ rows: ReadonlyArray<Record<string, unknown>> }>;
  readonly exec: (text: string) => Promise<unknown>;
}

/** Clé du verrou consultatif que prend le moteur de migration de Prisma. */
const PRISMA_LOCK_KEY = 72707369;

// Table d'historique de Prisma, à l'identique : `prisma migrate deploy` et
// ce module lisent et écrivent le même historique.
const HISTORY_DDL = `CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
    "id"                    VARCHAR(36) PRIMARY KEY NOT NULL,
    "checksum"              VARCHAR(64) NOT NULL,
    "finished_at"           TIMESTAMPTZ,
    "migration_name"        VARCHAR(255) NOT NULL,
    "logs"                  TEXT,
    "rolled_back_at"        TIMESTAMPTZ,
    "started_at"            TIMESTAMPTZ NOT NULL DEFAULT now(),
    "applied_steps_count"   INTEGER NOT NULL DEFAULT 0
);`;

interface Migration {
  readonly name: string;
  readonly script: string;
}

/** Les dossiers `<nom>/migration.sql` de `dir`, dans l'ordre des noms. */
const readMigrations = async (
  dir: string,
): Promise<ReadonlyArray<Migration>> => {
  const entries = await readdir(dir, { withFileTypes: true });
  const names = entries
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  return Promise.all(
    names.map(async (name) => ({
      name,
      script: await readFile(join(dir, name, 'migration.sql'), 'utf8'),
    })),
  );
};

/** Somme de contrôle de Prisma : SHA-256 du script, en hexadécimal. */
export const checksum = (script: string) =>
  createHash('sha256').update(script).digest('hex');

/**
 * Refuse une base qui a déjà des tables mais pas d'historique Prisma (erreur
 * P3005 de `prisma migrate deploy`) : on n'y applique jamais la baseline.
 */
const assertManaged = async (connection: MigrationConnection) => {
  const { rows } = await connection.query(`
    SELECT
      to_regclass('"_prisma_migrations"') IS NOT NULL AS has_history,
      EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = current_schema()
      ) AS has_tables
  `);
  const [state] = rows;
  if (!state?.has_history && state?.has_tables) {
    throw new Error(
      'Migration refusée : la base contient des tables sans historique de migrations (_prisma_migrations).',
    );
  }
};

/** Refuse de continuer après une migration échouée (erreur P3009). */
const assertNoFailed = async (connection: MigrationConnection) => {
  const { rows } = await connection.query(
    `SELECT migration_name FROM "_prisma_migrations"
     WHERE finished_at IS NULL AND rolled_back_at IS NULL
     ORDER BY started_at`,
  );
  if (rows.length) {
    const names = rows.map((row) => row.migration_name as string).join(', ');
    throw new Error(
      `Migration refusée : migration(s) en échec dans la base (${names}). Corriger puis la marquer avec \`prisma migrate resolve\`.`,
    );
  }
};

/**
 * Applique les migrations de `dir` (dossier `prisma/migrations`) qui ne sont
 * pas encore dans `_prisma_migrations`, comme `prisma migrate deploy` :
 * même verrou, même table, mêmes lignes (somme de contrôle, horodatages,
 * `applied_steps_count`). Chaque migration est atomique ; en cas d'échec,
 * sa ligne garde `finished_at` vide et l'erreur dans `logs`.
 * Renvoie les noms des migrations appliquées.
 */
export const migrate = async (
  connection: MigrationConnection,
  dir: string,
): Promise<ReadonlyArray<string>> => {
  const migrations = await readMigrations(dir);
  await connection.query('SELECT pg_advisory_lock($1)', [PRISMA_LOCK_KEY]);
  try {
    await assertManaged(connection);
    await connection.exec(HISTORY_DDL);
    await assertNoFailed(connection);

    const { rows } = await connection.query(
      `SELECT migration_name FROM "_prisma_migrations"
       WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`,
    );
    const done = new Set(rows.map((row) => row.migration_name as string));

    const applied: Array<string> = [];
    for (const { name, script } of migrations) {
      if (done.has(name)) continue;
      const id = randomUUID();
      await connection.query(
        `INSERT INTO "_prisma_migrations" (id, checksum, migration_name)
         VALUES ($1, $2, $3)`,
        [id, checksum(script), name],
      );
      try {
        await connection.exec(script);
      } catch (error) {
        // pg et PGlite lèvent tous deux des Error.
        const { message } = error as Error;
        await connection.query(
          `UPDATE "_prisma_migrations" SET logs = $2 WHERE id = $1`,
          [id, `Migration ${name} en échec :\n${message}`],
        );
        throw new Error(`Migration ${name} en échec : ${message}`, {
          cause: error,
        });
      }
      await connection.query(
        `UPDATE "_prisma_migrations"
         SET applied_steps_count = applied_steps_count + 1
         WHERE id = $1`,
        [id],
      );
      await connection.query(
        `UPDATE "_prisma_migrations" SET finished_at = now() WHERE id = $1`,
        [id],
      );
      applied.push(name);
    }
    return applied;
  } finally {
    await connection.query('SELECT pg_advisory_unlock($1)', [PRISMA_LOCK_KEY]);
  }
};

/**
 * Applique les migrations sur la base de `url`, avec une connexion directe
 * dédiée (pas de pooler : le verrou consultatif est lié à la session).
 */
export const migrateDatabase = async (
  url: string,
  dir: string,
): Promise<ReadonlyArray<string>> => {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    return await migrate(
      {
        query: (text, params) => client.query(text, params),
        exec: (text) => client.query(text),
      },
      dir,
    );
  } finally {
    await client.end();
  }
};
