import { PGlite } from '@electric-sql/pglite';
import { PGLiteSocketServer } from '@electric-sql/pglite-socket';
import { PrismaPg } from '@prisma/adapter-pg';
import { cp, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vite-plus/test';

import { PrismaClient } from '@/generated/prisma/client';
import { checkCatalog } from '../../prisma/seeds/skills/catalog';
import { SKILL_CATALOG } from '../../prisma/seeds/skills.seed';
import { seedAtStartup, seedCatalog } from '../../prisma/seeds';
import {
  EQUIPMENT_MODELS,
  PROPERTIES,
} from '../../prisma/seeds/equipment/parse';
import { readEquipmentModel } from '@/lib/sheet/equipment-models';
import { migrate } from './migrate';

const MIGRATIONS = path.resolve(import.meta.dirname, '../../prisma/migrations');
/** Les migrations d'avant le catalogue du MJ : l'état de la prod. */
const BEFORE = [
  '0_baseline',
  '20261101000000_fiches_completes',
  '20261102000000_journal_experience',
  '20261103000000_teinte_et_preferences',
  '20261108000000_elements_rayes',
];

/** Un extrait de l'ancien catalogue, avec une compétence acquise. */
const OLD_CATALOG = `
INSERT INTO "users" ("id", "updated_at") VALUES ('u', now());
INSERT INTO "Sheet" ("id", "user_id") VALUES ('s', 'u');
INSERT INTO "Skill" ("id", "name", "category", "type", "degree") VALUES
  ('lutte', '-', 'Lutte', 'MARTIAL', 'BASE'),
  ('une', 'Une main', 'Lutte', 'MARTIAL', 'BASE'),
  ('epees', 'Épées', 'Lutte', 'MARTIAL', 'PRINCIPLE'),
  ('poings', 'Poings', 'Lutte', 'MARTIAL', 'PRINCIPLE'),
  ('theatre', 'Théatre', 'Art', 'GENERAL', 'BASE'),
  ('ielem', 'Éléments', 'Incantation', 'SPYRAL', 'BASE'),
  ('canal', 'Canaliser', 'Incantation', 'SPYRAL', 'PRINCIPLE'),
  ('ench', 'Enchaîner', 'Incantation', 'SPYRAL', 'MASTERY'),
  ('mante', 'La mante', 'Génériques à deux armes', 'MARTIAL', 'TECHNIQUE');
INSERT INTO "_SkillDependencies" ("A", "B") VALUES
  ('une', 'epees'), ('lutte', 'poings'), ('ielem', 'canal'), ('canal', 'ench');
INSERT INTO "SheetSkill" ("id", "sheet_id", "skill_id", "prerequisite_id")
  VALUES ('owned', 's', 'canal', 'ielem'), ('technique', 's', 'mante', NULL);
INSERT INTO "Armor" ("id", "sheet_id", "type") VALUES
  ('low', 's', 'LOW'), ('partial', 's', 'PARTIAL'), ('full', 's', 'FULL');
INSERT INTO "RangeWeapon" ("id", "sheet_id", "damage", "rate", "reload_rate")
  VALUES ('bow', 's', 4, 1, 3), ('sling', 's', 2, 2, NULL);
`;

let db: PGlite;
let server: PGLiteSocketServer;
let prisma: PrismaClient;
let dir: string;

beforeAll(async () => {
  db = await PGlite.create();
  dir = await mkdtemp(path.join(tmpdir(), 'oniria-catalog-'));
  for (const name of BEFORE) {
    await cp(path.join(MIGRATIONS, name), path.join(dir, name), {
      recursive: true,
    });
  }
  await migrate(db, dir);
  await db.exec(OLD_CATALOG);
  await migrate(db, MIGRATIONS);

  server = new PGLiteSocketServer({
    db,
    host: '127.0.0.1',
    port: 0,
    maxConnections: 20,
  });
  await server.start();
  const url = `postgresql://postgres:postgres@${server.getServerConn()}/postgres?sslmode=disable`;
  prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: url }),
  });
}, 60_000);

afterAll(async () => {
  await prisma?.$disconnect();
  await server?.stop();
  await db?.close();
  await rm(dir, { recursive: true, force: true });
});

const skill = (id: string) =>
  prisma.skill.findUnique({
    where: { id },
    include: { requires: true },
  });

/** Le catalogue entier, comparable d'un passage du seed à l'autre. */
const snapshot = async () => ({
  skills: await prisma.skill.findMany({ orderBy: { id: 'asc' } }),
  requires: await prisma.skillPrerequisite.findMany({
    orderBy: [{ skillId: 'asc' }, { prerequisiteId: 'asc' }],
  }),
  properties: await prisma.property.findMany({ orderBy: { id: 'asc' } }),
  potentials: await prisma.potential.findMany({ orderBy: { id: 'asc' } }),
  corpusTypes: await prisma.corpusType.findMany({ orderBy: { id: 'asc' } }),
  models: await prisma.equipmentModel.findMany({
    orderBy: { id: 'asc' },
    include: { properties: { select: { id: true } } },
  }),
});

describe('catalogue du MJ', { timeout: 180_000 }, () => {
  it('est cohérent : pas de doublon, pas de prérequis inconnu', () => {
    expect(checkCatalog(SKILL_CATALOG)).toEqual([]);
  });

  it('la migration corrige l’ancien catalogue sans perdre de fiche', async () => {
    expect(await skill('une')).toMatchObject({ category: 'Armes blanches' });
    expect(await skill('epees')).toMatchObject({
      category: 'Armes blanches',
      requires: [{ prerequisiteId: 'une', group: 0 }],
    });
    expect(await skill('poings')).toMatchObject({ category: 'Lutte' });
    expect(await skill('theatre')).toMatchObject({ name: 'Théâtre' });
    expect(await skill('canal')).toMatchObject({ name: 'Percevoir' });
    expect(await skill('ench')).toMatchObject({
      requires: [{ prerequisiteId: 'canal', group: 0 }],
    });
    expect(
      await prisma.sheetSkill.findUnique({ where: { id: 'owned' } }),
    ).toMatchObject({ skillId: 'canal', prerequisiteId: 'ielem' });
  });

  it('la migration range les techniques à deux armes sous Ambidextrie', async () => {
    expect(await skill('mante')).toMatchObject({ category: 'Ambidextrie' });
    expect(
      await prisma.sheetSkill.findUnique({ where: { id: 'technique' } }),
    ).toMatchObject({ skillId: 'mante' });
    expect(await prisma.property.findMany()).toMatchObject([
      { name: 'Déployable', description: null },
    ]);
  });

  it('la migration convertit armures et armes de tir', async () => {
    const armors = await prisma.armor.findMany({ orderBy: { id: 'asc' } });
    expect(armors.map((a) => [a.id, a.weight, a.coverage])).toEqual([
      ['full', null, 'INTEGRAL'],
      ['low', 'LIGHT', null],
      ['partial', null, 'PARTIAL'],
    ]);
    const weapons = await prisma.rangeWeapon.findMany({
      orderBy: { id: 'asc' },
    });
    expect(weapons.map((w) => [w.id, w.damage, w.rate])).toEqual([
      ['bow', '4', '1/3'],
      ['sling', '2', '2'],
    ]);
  });

  it('le seed complète le catalogue et peut être relancé', async () => {
    await seedCatalog(prisma, () => {});
    const first = await snapshot();
    await seedCatalog(prisma, () => {});
    expect(await snapshot()).toEqual(first);

    // Les compétences existantes sont reprises, pas dupliquées.
    expect(await prisma.skill.count({ where: { name: 'Une main' } })).toBe(1);
    expect(await skill('canal')).toMatchObject({
      name: 'Percevoir',
      category: 'Incantation',
    });
    const total = SKILL_CATALOG.reduce((n, c) => n + c.skills.length, 0);
    expect(first.skills).toHaveLength(total);

    expect(
      first.skills.filter((s) => s.category === 'Ambidextrie'),
    ).toHaveLength(8);

    // Tir monté : depuis n'importe quelle monture.
    const tir = await prisma.skill.findUniqueOrThrow({
      where: { name_category: { name: 'Tir monté', category: 'Conduite' } },
      include: { requires: { include: { prerequisite: true } } },
    });
    expect(
      tir.requires.map((r) => [r.prerequisite.name, r.group]).sort(),
    ).toEqual([
      ['Aquatique', 0],
      ['Aviaire', 0],
      ['Terrestre', 0],
    ]);

    // Un enchaînement exige chacune de ses techniques.
    const pluie = await prisma.skill.findUniqueOrThrow({
      where: {
        name_category: { name: 'Pluie de coups', category: 'Lutte – poings' },
      },
      include: { requires: { include: { prerequisite: true } } },
    });
    expect(pluie).toMatchObject({ degree: 'SEQUENCE', action: 'Enchaînement' });
    expect(new Set(pluie.requires.map((r) => r.group)).size).toBe(3);

    // Un palier d'art martial à prérequis narratif.
    expect(
      await prisma.skill.findUnique({
        where: { name_category: { name: 'Tricéphale', category: 'Hydre' } },
      }),
    ).toMatchObject({ requirement: 'Mentor', degree: 'PRINCIPLE' });

    // L'équipement du MJ : tout le tableau, propriétés comprises.
    expect(first.models).toHaveLength(EQUIPMENT_MODELS().length);
    expect(first.properties).toHaveLength(PROPERTIES().length);
    const model = (name: string) =>
      prisma.equipmentModel.findFirstOrThrow({
        where: { name },
        include: { properties: true },
      });
    const bastard = await model('Épée bâtarde');
    expect(bastard.data).toEqual({
      damage: 5,
      bulk: 10,
      solidity: 40,
      prerequisite_stat: 'strength',
      prerequisite_value: 50,
      prerequisite_value_alt: 30,
    });
    expect(bastard.properties.map((p) => p.name)).toEqual(['Hybride']);
    expect((await model('Fusil d’assaut plasma')).data).toMatchObject({
      damage: '6',
      penetration_damage: 1,
      rate: '9 - 1/3',
      low_range: 300,
    });
    expect((await model('Javelot')).data).toMatchObject({ range_factor: 4 });
    expect((await model('Lourde élevée')).data).toMatchObject({
      weight: 'HEAVY',
      coverage: 'HIGH',
      protection: 32,
      bulk: 60,
    });
  });

  it('le démarrage laisse les catalogues tels que le MJ les a modifiés', async () => {
    const [removed, edited] = await prisma.equipmentModel.findMany({
      orderBy: { id: 'asc' },
      take: 2,
    });
    await prisma.equipmentModel.delete({ where: { id: removed.id } });
    await prisma.equipmentModel.update({
      where: { id: edited.id },
      data: { name: `${edited.name} (MJ)` },
    });
    await prisma.skill.update({
      where: {
        name_category: { name: 'Pluie de coups', category: 'Lutte – poings' },
      },
      data: { description: 'Réécrite', requires: { deleteMany: {} } },
    });
    await prisma.potential.delete({ where: { name: 'Oracle' } });
    await prisma.corpusType.delete({ where: { name: 'Charme' } });
    const before = await snapshot();

    await seedAtStartup(prisma, () => {});

    expect(await snapshot()).toEqual(before);
    expect(
      await prisma.equipmentModel.findUnique({ where: { id: removed.id } }),
    ).toBeNull();
    expect(
      await prisma.equipmentModel.count({ where: { name: removed.name } }),
    ).toBe(0);
  });

  it('le premier démarrage remplit les catalogues, une seule fois', async () => {
    // La prod d'avant : migrée, sans équipement ni trace d'un remplissage.
    await prisma.catalogSeed.deleteMany();
    await prisma.equipmentModel.deleteMany();
    await prisma.property.deleteMany();
    // Un modèle saisi à la main entre-temps ne bloque pas le remplissage.
    await prisma.equipmentModel.create({
      data: { kind: 'MELEE', category: 'Divers', name: 'Balai du MJ' },
    });

    await seedAtStartup(prisma, () => {});
    expect(await prisma.equipmentModel.count()).toBe(
      EQUIPMENT_MODELS().length + 1,
    );
    expect(await prisma.property.count()).toBe(PROPERTIES().length);
    // Les autres catalogues aussi, à jour de cette version.
    expect(await prisma.potential.count({ where: { name: 'Oracle' } })).toBe(1);
    expect(
      (await prisma.catalogSeed.findMany()).map((s) => s.name).sort(),
    ).toEqual([
      'corpus-type.seed.ts',
      'equipment.seed.ts',
      'potential.seed.ts',
      'skills.seed.ts',
    ]);

    // Vidé par le MJ, le catalogue reste vide au démarrage suivant.
    await prisma.equipmentModel.deleteMany();
    await seedAtStartup(prisma, () => {});
    expect(await prisma.equipmentModel.count()).toBe(0);
  });

  it('chaque modèle d’équipement passe la validation de l’API', () => {
    for (const m of EQUIPMENT_MODELS()) {
      const read = readEquipmentModel({ ...m, properties: [] });
      expect(read.data, m.name).toEqual(m.data);
    }
  });
});
