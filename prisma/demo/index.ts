import type { Prisma } from '../../src/generated/prisma/client';
import prisma from '../../src/lib/db/prisma';
import { characteristicCost } from '../../src/lib/rules';
import {
  parentPrerequisite,
  prerequisitesMet,
} from '../../src/lib/rules/skills';
import {
  createItem,
  deleteItem,
  restoreItem,
  strikeItem,
} from '../../src/lib/server/collections';
import {
  type Actor,
  chargePoints,
  lockSheet,
  resetSheet,
  validateSheet,
  withStruckPoints,
} from '../../src/lib/server/xp';
import {
  COLLECTIONS,
  type CollectionKey,
  sanitizeFields,
  SHEET_FIELDS,
} from '../../src/lib/sheet/fields';
import {
  DEMO_ASPECTS,
  DEMO_GOLEM_PARTS,
  DEMO_MODELS,
  DEMO_RANDOM_TABLES,
  DEMO_USERS,
  DEMO_WHITELIST,
} from './catalog';
import {
  DEMO_SHEETS,
  DEMO_TEAMS,
  type DemoAction,
  type DemoGear,
  type DemoGrant,
  type DemoSheet,
} from './sheets';

/**
 * Données de test des aperçus : un exemple de chaque cas de figure. Lancé par
 * prisma/seed-test.ts, jamais par le serveur : ce dossier n'est pas dans
 * l'image de production.
 *
 * Tout a un identifiant ou un nom fixe. Ce qui existe déjà n'est pas touché
 * (tes essais restent), ce qui a été supprimé revient au build suivant.
 */

const MJ: Actor = { id: 'test-user-mj', role: 'ADMIN' };
const DAY = 86_400_000;

type Log = (line: string) => void;

const loadCatalog = async () => {
  const [corpusTypes, potentials, skills, properties] = await Promise.all([
    prisma.corpusType.findMany(),
    prisma.potential.findMany({ select: { id: true, name: true } }),
    prisma.skill.findMany({
      select: {
        id: true,
        name: true,
        category: true,
        requires: { select: { prerequisiteId: true, group: true } },
      },
    }),
    prisma.property.findMany({ select: { id: true, name: true } }),
  ]);
  const byName = (rows: { id: string; name: string | null }[]) =>
    new Map(rows.map((r) => [r.name, r.id]));
  return {
    corpusTypes: byName(corpusTypes),
    potentials: byName(potentials),
    properties: byName(properties),
    skills: new Map(skills.map((s) => [`${s.category} › ${s.name}`, s])),
  };
};
type Catalog = Awaited<ReturnType<typeof loadCatalog>>;

const xpGrant = (sheetId: string, grant: DemoGrant) => {
  const { daysAgo = 0, ...entry } = grant;
  return {
    sheetId,
    authorId: MJ.id,
    kind: 'GAIN' as const,
    createdAt: new Date(Date.now() - daysAgo * DAY),
    ...entry,
  };
};

const createSheet = async (demo: DemoSheet, catalog: Catalog, log: Log) => {
  const { id: sheetId } = demo;
  // Un élément renommé ou supprimé du catalogue est sauté, pas bloquant.
  const find = <T>(map: Map<string | null, T>, name: string) => {
    const found = map.get(name);
    if (!found) log(`  absent du catalogue, sauté : ${name}`);
    return found;
  };
  // Dans l'ordre d'écriture : les listes se trient par date de création.
  const start = Date.now();
  const rows = (list: CollectionKey, items: Record<string, unknown>[] = []) =>
    items.map((item, i) => ({
      ...sanitizeFields(COLLECTIONS[list].fields, item),
      createdAt: new Date(start + i),
    }));
  const golemId = (rank: number) => `${sheetId}-golem-${rank}`;

  const owned = new Set<string>();
  const skills = (demo.skills ?? []).flatMap(([category, name, suffixe], i) => {
    const skill = find(catalog.skills, `${category} › ${name}`);
    if (!skill) return [];
    if (!prerequisitesMet(skill.requires, owned)) {
      log(`  prérequis manquant, sauté : ${category} › ${name}`);
      return [];
    }
    const prerequisiteId = parentPrerequisite(skill.requires, owned);
    owned.add(skill.id);
    return {
      skillId: skill.id,
      prerequisiteId,
      suffixe,
      createdAt: new Date(start + i),
    };
  });

  const { name, ...fields } = demo.fields;
  await prisma.sheet.create({
    data: {
      id: sheetId,
      userId: `test-user-${demo.owner}`,
      hidden: demo.hidden ?? false,
      name,
      ...sanitizeFields(SHEET_FIELDS, fields),
      ...demo.stats,
      notes: demo.notes,
      corpus: {
        create: (demo.corpus ?? []).flatMap(({ type, ...aspect }, i) => {
          const typeId = find(catalog.corpusTypes, type);
          return typeId
            ? { ...aspect, typeId, createdAt: new Date(start + i) }
            : [];
        }),
      },
      spyree: {
        create: (demo.spyree ?? []).flatMap(([potential, level], i) => {
          const potentialId = find(catalog.potentials, potential);
          return potentialId
            ? { potentialId, level, createdAt: new Date(start + i) }
            : [];
        }),
      },
      skills: { create: skills },
      amee: { create: rows('amee', demo.amee) },
      traits: { create: rows('traits', demo.traits) },
      spells: { create: rows('spells', demo.spells) },
      items: { create: rows('items', demo.items) },
      golems: {
        create: rows('golems', demo.golems).map((g, i) => ({
          ...g,
          id: golemId(i),
        })),
      },
    } as Prisma.SheetUncheckedCreateInput,
  });

  // Après les golems, auxquels l'équipement peut être lié.
  const gear = (list: 'armors' | 'meleeWeapons' | 'rangeWeapons') => ({
    create: (demo[list] ?? []).map(
      ({ properties = [], golem, ...item }: DemoGear, i) => ({
        ...sanitizeFields(COLLECTIONS[list].fields, item),
        createdAt: new Date(start + i),
        ...(golem === undefined ? {} : { golemId: golemId(golem) }),
        properties: {
          connect: properties.flatMap((property) => {
            const id = find(catalog.properties, property);
            return id ? { id } : [];
          }),
        },
      }),
    ),
  });
  if (demo.armors || demo.meleeWeapons || demo.rangeWeapons) {
    await prisma.sheet.update({
      where: { id: sheetId },
      data: {
        armors: gear('armors'),
        meleeWeapons: gear('meleeWeapons'),
        rangeWeapons: gear('rangeWeapons'),
      } as Prisma.SheetUncheckedUpdateInput,
    });
  }

  if (demo.legacy) await writeLegacy(demo);
  if (demo.xp?.length) {
    await prisma.xpEntry.createMany({
      data: demo.xp.map((grant) => xpGrant(sheetId, grant)),
    });
  }
  if (demo.validated) {
    await prisma.$transaction((tx) => validateSheet(tx, sheetId, MJ));
  }
  for (const action of demo.then ?? []) await act(sheetId, action, catalog);
};

/** Les écritures qu'a faites la migration du journal d'XP. */
const writeLegacy = async ({ id: sheetId, stats }: DemoSheet) => {
  const live = Object.values(stats).reduce(
    (total, value) => total + characteristicCost(value),
    0,
  );
  const base = { sheetId, batch: `legacy-${sheetId}` };
  await prisma.xpEntry.createMany({
    data: [
      {
        ...base,
        kind: 'GAIN',
        live: live + 40,
        label: "XP reprise de l'ancienne fiche",
      },
      {
        ...base,
        kind: 'SPEND',
        live,
        target: 'legacy',
        label: 'Dépenses antérieures (ancienne fiche)',
      },
    ],
  });
  await prisma.sheet.update({
    where: { id: sheetId },
    data: { unlocked: [] },
  });
};

/** L'élément de cette liste qui porte ce nom. */
const itemId = async (sheetId: string, list: CollectionKey, name: string) => {
  const where =
    list === 'skills'
      ? { sheetId, skill: { name } }
      : list === 'spyree'
        ? { sheetId, potential: { name } }
        : { sheetId, name };
  const delegate = prisma[COLLECTIONS[list].model] as unknown as {
    findFirst(args: object): Promise<{ id: string } | null>;
  };
  return (await delegate.findFirst({ where, select: { id: true } }))?.id;
};

const act = async (sheetId: string, action: DemoAction, catalog: Catalog) => {
  if ('list' in action) {
    const id = await itemId(sheetId, action.list, action.name);
    // Sauté à la création : rien à rayer.
    if (!id) return;
    if (action.do === 'strike') {
      await strikeItem(sheetId, action.list, id, MJ);
    } else if (action.do === 'restore') {
      const body = { xp: { gift: true } };
      await restoreItem(sheetId, action.list, id, body, MJ);
    } else {
      const { refund } = action;
      await deleteItem(sheetId, action.list, id, MJ, { refund });
    }
    return;
  }
  switch (action.do) {
    case 'giftSkill': {
      const skill = catalog.skills.get(action.skill.join(' › '));
      if (!skill) return;
      const body = { skillId: skill.id, xp: { gift: true } };
      await createItem(sheetId, 'skills', body, MJ);
      return;
    }
    case 'grant':
      await prisma.xpEntry.create({ data: xpGrant(sheetId, action.grant) });
      return;
    case 'reset':
      await prisma.$transaction((tx) =>
        resetSheet(tx, sheetId, MJ, action.scopes),
      );
      return;
    case 'bypassXp':
      await prisma.sheet.update({
        where: { id: sheetId },
        data: { [action.key]: action.to },
      });
      return;
    case 'points':
      // Comme PATCH /api/sheets/:id.
      await prisma.$transaction(async (tx) => {
        await lockSheet(tx, sheetId);
        const current = await tx.sheet.findUnique({ where: { id: sheetId } });
        const target = { [action.key]: action.to };
        const { struck } = await chargePoints(
          tx,
          sheetId,
          { current, target },
          MJ,
          { refund: action.refund },
        );
        await tx.sheet.update({
          where: { id: sheetId },
          data: {
            ...target,
            ...(Object.keys(struck).length
              ? { lostPoints: withStruckPoints(current?.lostPoints, struck) }
              : {}),
          },
        });
      });
  }
};

const createSheets = async (log: Log) => {
  const existing = new Set(
    (
      await prisma.sheet.findMany({
        where: { id: { in: DEMO_SHEETS.map((s) => s.id) } },
        select: { id: true },
      })
    ).map((s) => s.id),
  );
  const missing = DEMO_SHEETS.filter((s) => !existing.has(s.id));
  if (missing.length === 0) return new Set<string>();
  const catalog = await loadCatalog();
  for (const demo of missing) {
    try {
      await createSheet(demo, catalog, log);
    } catch (error) {
      // Pas de fiche à moitié faite : elle passerait pour déjà là ensuite.
      await prisma.sheet.deleteMany({ where: { id: demo.id } });
      throw error;
    }
    log(`✔ ${demo.fields.name ?? 'Fiche sans nom'}`);
  }
  return new Set(missing.map((s) => s.id));
};

/** Les fiches qui viennent d'être créées rejoignent leurs tables. */
const createTeams = async (created: Set<string>) => {
  for (const { id, name, members } of DEMO_TEAMS) {
    const team = await prisma.team.findFirst({
      where: { OR: [{ id }, { name }] },
      select: { id: true },
    });
    const connect = (
      team ? members.filter((m) => created.has(m)) : members
    ).map((member) => ({ id: member }));
    if (!team) {
      await prisma.team.create({ data: { id, name, members: { connect } } });
    } else if (connect.length) {
      await prisma.team.update({
        where: { id: team.id },
        data: { members: { connect } },
      });
    }
  }
};

const shareSheets = async (created: Set<string>) => {
  for (const { id, sharedWith } of DEMO_SHEETS) {
    if (!sharedWith || !created.has(id)) continue;
    const ids = (list: string[] = []) => list.map((shared) => ({ id: shared }));
    await prisma.sheet.update({
      where: { id },
      data: {
        sharedUsers: { connect: ids(sharedWith.users) },
        sharedTeams: { connect: ids(sharedWith.teams) },
      },
    });
  }
};

const createCatalogEntries = async () => {
  const skipDuplicates = true;
  await prisma.user.createMany({ data: DEMO_USERS, skipDuplicates });
  await prisma.whitelist.createMany({
    data: DEMO_WHITELIST.map((email) => ({ email })),
    skipDuplicates,
  });
  await prisma.aspect.createMany({
    data: DEMO_ASPECTS.map((name) => ({ name })),
    skipDuplicates,
  });
  await prisma.golemPart.createMany({
    data: DEMO_GOLEM_PARTS.map(([kind, name, description]) => ({
      kind,
      name,
      description,
    })),
    skipDuplicates,
  });
  await prisma.equipmentModel.createMany({
    data: DEMO_MODELS.map((m) => ({
      ...m,
      data: m.data as Prisma.InputJsonObject,
    })),
    skipDuplicates,
  });
};

const createRandomTables = async () => {
  const existing = await prisma.randomTable.findMany({
    select: { id: true, category: true, name: true },
  });
  const missing = DEMO_RANDOM_TABLES.filter(
    (t) =>
      !existing.some(
        (e) =>
          e.id === t.id || (e.category === t.category && e.name === t.name),
      ),
  );
  if (missing.length === 0) return;
  await prisma.randomTable.createMany({
    data: missing.map(({ entries: _entries, ...table }) => table),
  });
  const ids = new Set([...existing, ...missing].map((t) => t.id));
  await prisma.randomTableEntry.createMany({
    data: missing.flatMap(({ id: tableId, entries }) =>
      entries.map(([last, text, target]) => ({
        tableId,
        last,
        text,
        targetId: target && ids.has(target) ? target : null,
      })),
    ),
  });
};

/** À appeler après `ensureTestData`, qui crée les comptes de test. */
export const seedDemo = async (log: Log = console.log) => {
  await createCatalogEntries();
  await createRandomTables();
  const created = await createSheets(log);
  await createTeams(created);
  await shareSheets(created);
  return created.size;
};
