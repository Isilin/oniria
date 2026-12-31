/**
 * Catalogue du MJ : un modèle (« Épée bâtarde », un sortilège, un golem)
 * pré-remplit une ligne de la fiche. Ses champs sont ceux de la liste
 * correspondante de la fiche, validés de la même façon.
 */

import {
  COLLECTIONS,
  type FieldSpecs,
  readName,
  sanitizeFields,
  ValidationError,
} from './fields';

export const EQUIPMENT_KINDS = [
  'MELEE',
  'RANGE',
  'ARMOR',
  'SPELL',
  'GOLEM',
] as const;
export type EquipmentKind = (typeof EQUIPMENT_KINDS)[number];

export const KIND_COLLECTION = {
  MELEE: 'meleeWeapons',
  RANGE: 'rangeWeapons',
  ARMOR: 'armors',
  SPELL: 'spells',
  GOLEM: 'golems',
} as const satisfies Record<EquipmentKind, keyof typeof COLLECTIONS>;

export const KIND_LABELS: Record<EquipmentKind, string> = {
  MELEE: 'Armes de mêlée',
  RANGE: 'Armes de tir',
  ARMOR: 'Armures',
  SPELL: 'Sortilèges',
  GOLEM: 'Golems',
};

/** Les propriétés (Hybride, Pesante…) ne valent que pour l'équipement. */
export const hasProperties = (kind: EquipmentKind) =>
  'properties' in COLLECTIONS[KIND_COLLECTION[kind]].fields;

/** Ce qui ne vient pas du modèle : le nom, les propriétés, l'état porté, le golem lié. */
const NOT_MODEL = new Set([
  'name',
  'properties',
  'equipped',
  'current_protection',
  'golemId',
]);

/** Champs qu'un modèle peut porter, par type d'équipement. */
export const modelFields = (kind: EquipmentKind): FieldSpecs =>
  Object.fromEntries(
    Object.entries(COLLECTIONS[KIND_COLLECTION[kind]].fields).filter(
      ([key]) => !NOT_MODEL.has(key),
    ),
  );

export const isEquipmentKind = (value: unknown): value is EquipmentKind =>
  EQUIPMENT_KINDS.includes(value as EquipmentKind);

export interface EquipmentModelInput {
  kind: EquipmentKind;
  category: string;
  name: string;
  data: Record<string, unknown>;
  properties?: string[];
}

/**
 * Valide un modèle envoyé par un MJ (création, ou modification avec
 * `partial`) : type connu, nom et catégorie courts, champs de la liste.
 */
export const readEquipmentModel = (
  body: Record<string, unknown>,
  partial = false,
): Partial<EquipmentModelInput> => {
  const out: Partial<EquipmentModelInput> = {};
  if (!partial || body.kind !== undefined) {
    if (!isEquipmentKind(body.kind)) {
      throw new ValidationError('Type de modèle inconnu.');
    }
    out.kind = body.kind;
  }
  for (const key of ['name', 'category'] as const) {
    if (partial && body[key] === undefined) continue;
    const value = readName(body[key]);
    if (!value) {
      throw new ValidationError(
        key === 'name' ? 'Nom manquant.' : 'Catégorie manquante.',
      );
    }
    out[key] = value;
  }
  if (body.data !== undefined) {
    if (!out.kind) {
      throw new ValidationError('Le type du modèle accompagne ses champs.');
    }
    // Un champ vide n'a pas à être gardé : le modèle n'écrit que ce qu'il fixe.
    out.data = Object.fromEntries(
      Object.entries(sanitizeFields(modelFields(out.kind), body.data)).filter(
        ([, value]) => value !== null,
      ),
    );
  } else if (!partial) {
    out.data = {};
  }
  if (body.properties !== undefined && out.kind && hasProperties(out.kind)) {
    if (!Array.isArray(body.properties)) {
      throw new ValidationError('« properties » doit être une liste.');
    }
    out.properties = body.properties.map(String);
  }
  return out;
};

/** La ligne de la fiche qu'un modèle pré-remplit. */
export const itemFromModel = (model: {
  kind: EquipmentKind;
  name: string;
  data: unknown;
  properties: { id: string }[];
}) => ({
  ...(model.data as Record<string, unknown>),
  name: model.name,
  ...(hasProperties(model.kind)
    ? { properties: model.properties.map((p) => p.id) }
    : {}),
});
