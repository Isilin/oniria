import { normalizeStat } from '../../../src/lib/rules';
import { armorCoverageLabel } from '../../../src/lib/sheet/display';
import type { EquipmentKind } from '../../../src/lib/sheet/equipment-models';
import {
  ARMOR_ENHANCEMENTS,
  ARMOR_PROPERTIES,
  ARMOR_TABLES,
  MELEE_ROWS,
  RANGE_ROWS,
  WEAPON_PROPERTIES,
} from './data';

/** Un modèle prêt pour la base : ses champs et le nom de ses propriétés. */
export interface ModelSeed {
  kind: EquipmentKind;
  category: string;
  name: string;
  data: Record<string, string | number>;
  properties: string[];
}

const empty = (cell: string) => cell.trim() === '' || cell.trim() === '-';

const int = (cell: string) => (empty(cell) ? null : parseInt(cell, 10));

/** « -10% » → 10 : un encombrement, toujours en positif. */
export const readBulk = (cell: string) =>
  empty(cell) ? null : Math.abs(parseInt(cell, 10));

/** « For 50/30 » → force, 50, et 30 à deux mains. */
export const readPrerequisite = (cell: string) => {
  if (empty(cell)) return {};
  const [abbr, amount] = cell.trim().split(/\s+/);
  const stat = normalizeStat(abbr);
  if (!stat) throw new Error(`Caractère inconnu : « ${cell} »`);
  const [value, alt] = amount.split('/').map((v) => parseInt(v, 10));
  return {
    prerequisite_stat: stat,
    prerequisite_value: value,
    ...(alt ? { prerequisite_value_alt: alt } : {}),
  };
};

/** « Pénétration - Lunette » → deux propriétés. */
export const readProperties = (cell: string) =>
  empty(cell) ? [] : cell.split(/\s+-\s+|,/).map((p) => p.trim());

/** « 6(1) » → dégâts 6, pénétration 1 ; « 2d10 » reste du texte. */
export const readRangeDamage = (cell: string) => {
  if (empty(cell)) return {};
  const match = /^(\S+?)\((\d+)\)$/.exec(cell.trim());
  return match
    ? { damage: match[1], penetration_damage: Number(match[2]) }
    : { damage: cell.trim() };
};

/** « 30/60/90 » → trois portées ; « (For/5) x4 » → facteur 4. */
export const readRange = (cell: string) => {
  if (empty(cell)) return {};
  const thrown = /x\s*(\d+)/.exec(cell);
  if (thrown) return { range_factor: Number(thrown[1]) };
  const [low, medium, long] = cell.split('/').map((v) => parseInt(v, 10));
  return {
    low_range: low,
    ...(medium ? { medium_range: medium } : {}),
    ...(long ? { long_range: long } : {}),
  };
};

/** Retire les champs vides : un modèle n'écrit que ce qu'il fixe. */
const compact = (data: Record<string, string | number | null | undefined>) =>
  Object.fromEntries(
    Object.entries(data).filter(([, v]) => v !== null && v !== undefined),
  ) as Record<string, string | number>;

export const meleeModels = (): ModelSeed[] =>
  MELEE_ROWS.map(([category, name, damage, bulk, solidity, prereq, props]) => ({
    kind: 'MELEE',
    category,
    name,
    data: compact({
      damage: int(damage),
      bulk: readBulk(bulk),
      solidity: int(solidity),
      ...readPrerequisite(prereq),
    }),
    properties: readProperties(props),
  }));

export const rangeModels = (): ModelSeed[] =>
  RANGE_ROWS.map(
    ([
      cat,
      name,
      damage,
      velocity,
      rate,
      range,
      bulk,
      solidity,
      prereq,
      props,
    ]) => ({
      kind: 'RANGE',
      category: cat,
      name,
      data: compact({
        ...readRangeDamage(damage),
        velocity: int(velocity),
        rate: empty(rate) ? null : rate.trim(),
        ...readRange(range),
        bulk: readBulk(bulk),
        solidity: int(solidity),
        ...readPrerequisite(prereq),
      }),
      properties: readProperties(props),
    }),
  );

export const armorModels = (): ModelSeed[] =>
  ARMOR_TABLES.flatMap(({ weight, label, rows }) =>
    rows.map(([index, coverage, protection, bulk, solidity, prereq]) => ({
      kind: 'ARMOR' as const,
      category: `${label}s`,
      name: `${label} ${armorCoverageLabel(coverage).toLowerCase()}`,
      data: compact({
        weight,
        coverage,
        index,
        protection,
        bulk,
        solidity,
        ...readPrerequisite(prereq),
      }),
      properties: [],
    })),
  );

export const EQUIPMENT_MODELS = (): ModelSeed[] => [
  ...meleeModels(),
  ...rangeModels(),
  ...armorModels(),
];

const ENHANCEMENT_COLUMNS = [
  'Indice',
  'Couverture',
  'Protection',
  'Encombrement',
  'Solidité',
  'Prérequis',
  'Effet',
];

/** Une amélioration d'armure : ses modificateurs, en texte. */
const enhancementDescription = (family: string, cells: string[]) =>
  [
    `${family}.`,
    ...cells
      .map((cell, i) =>
        empty(cell) ? null : `${ENHANCEMENT_COLUMNS[i]} : ${cell}.`,
      )
      .filter(Boolean),
  ].join(' ');

/** Toutes les propriétés du catalogue, avec leur description. */
export const PROPERTIES = (): {
  name: string;
  description: string | null;
}[] => [
  ...[...WEAPON_PROPERTIES, ...ARMOR_PROPERTIES].map(([name, description]) => ({
    name,
    description,
  })),
  ...ARMOR_ENHANCEMENTS.map(([family, name, ...cells]) => ({
    name,
    description: enhancementDescription(family, cells),
  })),
];
