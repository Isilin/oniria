import {
  CHARACTERISTICS,
  type CharacteristicValues,
  meetsPrerequisite,
  normalizeStat,
} from '@/lib/rules';
import {
  ALL_SCOPES,
  type Amounts,
  POOLS,
  type XpSummary,
} from '@/lib/rules/xp';
import type { SKILL_DEGREES, SKILL_TYPES } from './fields';

/**
 * Libellés et petites mises en forme de la fiche, partagés par l'écran et
 * l'export PDF (qui ne peut pas importer les composants client).
 */

/** Texte « Éprouver 10 · Vivre 5 » d'un montant. */
// Espaces insécables : un montant reste collé à sa catégorie (« Vivre 160 »)
// et le point médian ne commence jamais une ligne.
export const formatAmounts = (amounts: Amounts, empty = '0') =>
  POOLS.filter((p) => amounts[p.key])
    .map((p) => `${p.label}\u00a0${amounts[p.key]}`)
    .join('\u00a0· ') || empty;

/* -------------------------------------------------------------------------- */
/*                                 Compétences                                */
/* -------------------------------------------------------------------------- */

export type SkillType = (typeof SKILL_TYPES)[number];
export type SkillDegree = (typeof SKILL_DEGREES)[number];

export const SKILL_TYPE_LABELS: Record<SkillType, string> = {
  GENERAL: 'Générales',
  SPYRAL: 'Spyrales',
  MARTIAL: 'Martiales',
};

export const DEGREE_LABELS: Record<SkillDegree, string> = {
  BASE: 'Base',
  PRINCIPLE: 'Principe',
  MASTERY: 'Maîtrise',
  TECHNIQUE: 'Technique',
  SEQUENCE: 'Enchaînement',
};

/** Encre de la puce de degré (une couleur de la palette du thème). */
export const DEGREE_COLORS: Record<
  SkillDegree,
  'primary' | 'secondary' | 'success' | 'warning'
> = {
  BASE: 'primary',
  PRINCIPLE: 'secondary',
  MASTERY: 'success',
  TECHNIQUE: 'success',
  SEQUENCE: 'warning',
};

/**
 * Une technique en une ligne : « Offensive · Avantage → Débordement ». Une
 * condition « - » (aucune) est omise ; vide pour une compétence sans
 * type ni effet.
 */
export const techniqueSummary = (skill: {
  action?: string | null;
  condition?: string | null;
  effect?: string | null;
}) => {
  const condition =
    skill.condition && skill.condition.trim() !== '-'
      ? skill.condition.trim()
      : '';
  const head = [skill.action?.trim(), condition].filter(Boolean).join(' · ');
  const effect = skill.effect?.trim() ?? '';
  return head && effect ? `${head} → ${effect}` : head || effect;
};

/* -------------------------------------------------------------------------- */
/*                                   Schémas                                  */
/* -------------------------------------------------------------------------- */

/** Ce que peut renforcer un aspect du Corpus : un caractère, ou la Santé. */
export const CORPUS_STAT_OPTIONS = [
  ...CHARACTERISTICS.map((c) => ({ value: c.key as string, label: c.label })),
  { value: 'health', label: 'Santé' },
];

/** Libellé du caractère renforcé par un aspect du Corpus (« - » sans bonus). */
export const corpusStatLabel = (stat: string | null | undefined) => {
  const key = normalizeStat(stat);
  return CORPUS_STAT_OPTIONS.find((o) => o.value === key)?.label ?? '-';
};

export const potentialLabel = (p: { name: string; type: { name: string } }) =>
  `${p.type.name} - ${p.name}`;

/* -------------------------------------------------------------------------- */
/*                                   Traits                                   */
/* -------------------------------------------------------------------------- */

const signed = (value: number) => (value > 0 ? `+${value}` : `${value}`);

/** Les montants d'un trait, comme le MJ les écrit : « +2 », « -1/+2 ». */
export const formatBalances = (balances: number[]) =>
  balances.map(signed).join('/');

/**
 * Lit « -1/+2 », « -1 / 2 » ou « -1, +2 ». Vide : aucun montant ; `null` :
 * autre chose que des nombres entiers.
 */
export const parseBalances = (text: string): number[] | null => {
  // Le signe moins typographique, et un signe détaché de son nombre.
  const clean = text.replace(/[−–]/g, '-').replace(/([+-])\s+(?=\d)/g, '$1');
  const number = /[+-]?\d+/g;
  if (/[^\s/;,]/.test(clean.replace(number, ''))) return null;
  return (clean.match(number) ?? []).map(Number);
};

/* -------------------------------------------------------------------------- */
/*                                 Équipement                                 */
/* -------------------------------------------------------------------------- */

/** Poids d'une armure : les trois tableaux du MJ. */
export const ARMOR_WEIGHT_OPTIONS = [
  { value: 'LIGHT', label: 'Légère' },
  { value: 'MEDIUM', label: 'Intermédiaire' },
  { value: 'HEAVY', label: 'Lourde' },
];

/** Couverture d'une armure : de l'indice 1 à 4 chez le MJ. */
export const ARMOR_COVERAGE_OPTIONS = [
  { value: 'MINIMAL', label: 'Minime' },
  { value: 'PARTIAL', label: 'Partielle' },
  { value: 'INTEGRAL', label: 'Intégrale' },
  { value: 'HIGH', label: 'Élevée' },
];

const optionLabel =
  (options: { value: string; label: string }[]) =>
  (value: string | null | undefined) =>
    options.find((o) => o.value === value)?.label ?? '-';

export const armorWeightLabel = optionLabel(ARMOR_WEIGHT_OPTIONS);
export const armorCoverageLabel = optionLabel(ARMOR_COVERAGE_OPTIONS);

/** Les caractères qu'un équipement peut exiger, par leur abréviation. */
export const PREREQUISITE_STAT_OPTIONS = CHARACTERISTICS.map((c) => ({
  value: c.key as string,
  label: c.abbr,
}));

/**
 * Prérequis d'un équipement : le caractère exigé (s'il y en a un), le texte
 * tapé (« For 40 », « For 50/30 » pour une arme Hybride), et s'il est rempli
 * par les caractères de la fiche. Une arme Hybride dont seule la valeur à
 * deux mains est atteinte reste utilisable, à deux mains seulement.
 */
export const prerequisiteOf = (
  row: {
    prerequisite_stat?: string | null;
    prerequisite_value?: number | null;
    prerequisite_value_alt?: number | null;
  },
  values: CharacteristicValues,
) => {
  const stat =
    CHARACTERISTICS.find(
      (c) => c.key === normalizeStat(row.prerequisite_stat),
    ) ?? null;
  const alt = row.prerequisite_value_alt;
  const oneHand = meetsPrerequisite(
    values,
    row.prerequisite_stat,
    row.prerequisite_value,
  );
  const twoHands =
    !oneHand && !!alt && meetsPrerequisite(values, row.prerequisite_stat, alt);
  const amount = [row.prerequisite_value, alt].filter((v) => v != null);
  return {
    stat,
    text: stat ? `${stat.abbr} ${amount.join('/')}`.trim() : '-',
    met: oneHand || twoHands,
    /** Arme Hybride maniable à deux mains seulement. */
    twoHandedOnly: twoHands,
    /** Valeur du caractère exigé sur la fiche. */
    current: stat ? values[stat.key] : null,
  };
};

/* -------------------------------------------------------------------------- */
/*                                 Expérience                                 */
/* -------------------------------------------------------------------------- */

export type XpStatus = 'Validée' | 'En création' | 'Reset en cours';

/** État de la fiche vis-à-vis de l'XP : validée, en création, reset en cours. */
export const xpStatusLabel = (xp: Pick<XpSummary, 'unlocked'>): XpStatus =>
  xp.unlocked.length === 0
    ? 'Validée'
    : xp.unlocked.length === ALL_SCOPES.length
      ? 'En création'
      : 'Reset en cours';

/**
 * Puce de la vue d'ensemble d'une table pour une fiche pas encore validée :
 * « à valider » quand l'XP reçue suffit, « en création » sinon.
 */
export const xpListChip = (xp: Pick<XpSummary, 'unlocked' | 'allocation'>) =>
  xp.unlocked.length === 0
    ? null
    : xp.allocation.feasible
      ? 'à valider'
      : 'en création';

/**
 * Les trois temps de la création, dans l'ordre (voir `creationStep`). Les
 * deux-points sont précédés d'une espace insécable : jamais en début de ligne.
 */
export const CREATION_STEPS = [
  "Recevoir l'XP de création du MJ",
  'Répartir les points\u00a0: tout se modifie librement',
  'Valider la fiche\u00a0: son coût est payé, puis elle se verrouille',
] as const;

/** Libellé court d'une étape, pour le rappel en haut de la fiche. */
export const CREATION_STEP_SHORT = [
  "recevoir l'XP de création du MJ",
  'répartir les points',
  'valider la fiche',
] as const;
