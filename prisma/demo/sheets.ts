import type { CharacteristicKey } from '../../src/lib/rules';
import type { Scope } from '../../src/lib/rules/xp';
import type { CollectionKey } from '../../src/lib/sheet/fields';
import { LONG_TEXT, LONG_WORD } from './catalog';

/*
 * Une fiche par cas à voir. Le nom dit le cas, les notes disent quoi
 * regarder. Lyse, Corwin et Le Colosse (src/lib/server/test-data.ts) restent
 * les fiches « ordinaires ».
 */

type Fields = Record<string, unknown>;
type Stats = Record<CharacteristicKey, number>;

/** Équipement : propriétés par leur nom, golem par son rang dans la fiche. */
export interface DemoGear extends Fields {
  properties?: string[];
  golem?: number;
}

export interface DemoGrant {
  label: string;
  feel?: number;
  learn?: number;
  live?: number;
  daysAgo?: number;
}

/** Ce que le MJ fait après la validation, par les mêmes fonctions que l'app. */
export type DemoAction =
  | { do: 'strike'; list: CollectionKey; name: string }
  | { do: 'restore'; list: CollectionKey; name: string }
  | { do: 'remove'; list: CollectionKey; name: string; refund: boolean }
  | { do: 'giftSkill'; skill: [string, string] }
  | { do: 'points'; key: CharacteristicKey; to: number; refund?: boolean }
  | { do: 'grant'; grant: DemoGrant }
  | { do: 'reset'; scopes: Scope[] }
  /** Écrit la valeur sans passer par le journal d'XP : la fiche a un écart. */
  | { do: 'bypassXp'; key: CharacteristicKey; to: number };

export interface DemoSheet {
  id: string;
  owner: 'mj' | 'joueuse' | 'joueur';
  fields: Fields & { name: string | null };
  stats: Stats;
  notes: string;
  xp?: DemoGrant[];
  /** Validée ; sinon la fiche reste en création. */
  validated?: boolean;
  /** Fiche d'avant le journal d'XP : ses dépenses ne sont pas détaillées. */
  legacy?: boolean;
  then?: DemoAction[];
  hidden?: boolean;
  sharedWith?: { users?: string[]; teams?: string[] };
  corpus?: (Fields & { type: string; name: string })[];
  /** [potentiel, rang] */
  spyree?: [string, number][];
  amee?: Fields[];
  traits?: Fields[];
  /** [catégorie, nom, précision], prérequis d'abord. */
  skills?: [string, string, string?][];
  spells?: Fields[];
  golems?: Fields[];
  armors?: DemoGear[];
  meleeWeapons?: DemoGear[];
  rangeWeapons?: DemoGear[];
  items?: Fields[];
}

/** Les douze caractéristiques à la même valeur, sauf celles précisées. */
const stats = (all: number, some: Partial<Stats> = {}): Stats => ({
  strength: all,
  agility: all,
  vivacity: all,
  vigour: all,
  thinking: all,
  perception: all,
  concentration: all,
  understanding: all,
  charisma: all,
  empathy: all,
  ego: all,
  will: all,
  ...some,
});

const FULL_NOTES = `# Carnet de Séraphe

Fiche **complète** : toutes les listes sont remplies.

## Ce que l'éditeur sait écrire

- une liste, avec du *penché* et du ~~barré~~
- [x] une case cochée
- [ ] une case à cocher

1. Un
2. Deux

> Une citation, sur sa propre ligne.

| Lieu | Distance | Danger |
|:--|--:|:--:|
| Le port | 3 jours | faible |
| Le col | 9 jours | moyen |

---

Une image :

![Une image de test](/default.png)
`;

export const DEMO_SHEETS: DemoSheet[] = [
  {
    id: 'test-cas-creation-1',
    owner: 'joueuse',
    fields: { name: 'Naïa (test, création 1/3)', tint: 'azur' },
    stats: stats(25),
    notes: '',
  },
  {
    id: 'test-cas-creation-2',
    owner: 'joueuse',
    fields: {
      name: 'Ombeline (test, création 2/3)',
      aspect: 'Pâle (test)',
      become: '5',
      tint: 'corail',
    },
    stats: stats(40, { charisma: 95, will: 90, thinking: 85 }),
    notes:
      'Étape 2 : l’XP est reçue, mais la fiche coûte trop cher pour être validée. Le total des traits innés n’est pas à 0.',
    xp: [{ label: 'Création', live: 700 }],
    traits: [
      { name: 'Oreille absolue', balances: [2], inborn: true },
      { name: 'Distraite', balances: [-1], inborn: true },
    ],
    spyree: [['Vent', 3]],
  },
  {
    id: 'test-cas-creation-3',
    owner: 'joueur',
    fields: {
      name: 'Tesk (test, création 3/3)',
      age: 19,
      become: '10',
      tint: 'jade',
    },
    stats: stats(30),
    notes: 'Étape 3 : tout est réparti et payable, il ne reste qu’à valider.',
    xp: [{ label: 'Création', live: 700 }],
    corpus: [{ type: 'Origine', name: 'Les Quais' }],
    skills: [
      ['Athlétisme', '-'],
      ['Athlétisme', 'Course'],
    ],
  },
  {
    id: 'test-cas-complete',
    owner: 'joueur',
    fields: {
      name: 'Séraphe (test, tout rempli)',
      age: 412,
      aspect: 'Inspirée : la Lune (test)',
      become: '130',
      tint: 'amethyste',
      avatar: '/default.png',
      current_health: 4,
      current_stability: 0,
      current_radiance: 3,
      current_mai: 1,
    },
    stats: stats(60, {
      strength: 100,
      agility: 80,
      vigour: 90,
      concentration: 75,
      charisma: 100,
      will: 50,
    }),
    notes: FULL_NOTES,
    xp: [
      { label: 'Création', live: 700, daysAgo: 400 },
      {
        label: 'Campagne des Marées',
        feel: 1500,
        learn: 900,
        live: 4000,
        daysAgo: 200,
      },
    ],
    validated: true,
    then: [
      {
        do: 'grant',
        grant: { label: 'Session 42', feel: 35, learn: 20, live: 10 },
      },
      { do: 'giftSkill', skill: ['Athlétisme', 'Natation'] },
    ],
    corpus: [
      {
        type: 'Origine',
        name: 'La Haute Mer',
        description: 'Née sur un navire.',
      },
      { type: 'Adaptation', name: 'Apnée', stat: 'agility', bonus: 1 },
      { type: 'Espérance', name: 'Longue vie', stat: 'health', bonus: 2 },
      { type: 'Régime', name: 'Sel' },
      { type: 'Apparence', name: 'Écailles', stat: 'charisma', bonus: 1 },
      { type: 'Stature', name: 'Élancée' },
      { type: 'Membre', name: 'Nageoires', stat: 'agility', bonus: 2 },
      { type: 'Sensibilité', name: 'Marées', stat: 'perception', bonus: 1 },
      { type: 'Immunité', name: 'Noyade' },
      { type: 'Charme', name: 'Voix', stat: 'charisma', bonus: 1 },
    ],
    // Un potentiel par rang, de I à V.
    spyree: [
      ['Flamme', 1],
      ['Vent', 2],
      ['Flot', 3],
      ['Astral', 4],
      ['Golem', 5],
    ],
    amee: [
      { name: 'Lumière : l’Espoir' },
      { name: 'La Rage rêve', description: 'Avec une description.' },
    ],
    traits: [
      { name: 'Montant simple', balances: [2], inborn: true },
      { name: 'Montants multiples', balances: [-1, 2, -3], inborn: true },
      { name: 'Sans montant', balances: [], inborn: true },
      {
        name: 'Avec description',
        balances: [0],
        inborn: true,
        description: 'La description d’un trait inné.',
      },
      { name: 'Trait acquis', inborn: false },
      {
        name: 'Trait acquis décrit',
        inborn: false,
        description: 'La description d’un trait acquis.',
      },
    ],
    // Tous les degrés, une précision, et un art martial à prérequis narratif.
    skills: [
      ['Athlétisme', '-'],
      ['Athlétisme', 'Saut'],
      ['Athlétisme', 'Acrobaties'],
      ['Art', 'Graphisme'],
      ['Art', 'Peinture'],
      ['Art', 'Œuvre [Peinture]', 'les lunes jumelles'],
      ['Focalisation', 'Éléments'],
      ['Focalisation', 'Percevoir'],
      ['Focalisation', 'Accepter'],
      ['Ritualisation', 'Lois'],
      ['Lutte', '-'],
      ['Lutte', 'Poings'],
      ['Lutte – poings', 'Direct'],
      ['Armes blanches', 'Une main'],
      ['Armes blanches', 'Épées', 'rapière'],
      ['Ambidextrie', '-'],
      ['Ambidextrie', 'Arme blanche'],
      ['Ambidextrie', 'Attaque renforcée'],
      ['Ambidextrie', 'Parade renforcée'],
      ['Ambidextrie', 'La mante'],
      ['Ambidextrie', 'Le ciseau'],
      ['Hydre', 'Bicéphale'],
      ['Hydre', 'Tel la mante'],
      ['Hydre', 'Trinité'],
      ['Hydre', 'Masque de l’Hydre'],
      ['Hydre', 'Tricéphale'],
    ],
    spells: [
      {
        name: 'Lueur (test)',
        incantation: 'Que la nuit s’écarte',
        targeting: 'Soi',
        duration: '1 heure',
        effect: 'Une lumière pâle suit le personnage.',
      },
      { name: 'Sortilège sans détail (test)' },
      { name: 'Voile (test)', effect: LONG_TEXT.trim() },
    ],
    golems: [
      {
        name: 'Veilleur (test)',
        kind: 'SOUL',
        artefacts: ['Lanterne', 'Bague', 'Clé', 'Corde', 'Sifflet'],
        symbioses: ['Alliance', 'Lierre', 'Mousse', 'Racines (test)', 'Sel'],
        hearts: ['Pierre', 'Braise (test)', 'Verre', 'Écume', 'Fer'],
      },
      {
        name: 'Murmure (test)',
        kind: 'SPIRIT',
        artefacts: ['Masque'],
        consciences: [
          'Curiosité',
          'Prudence',
          'Une conscience écrite à la main',
        ],
      },
      { name: 'Golem vide (test)', kind: 'SPIRIT' },
    ],
    armors: [
      {
        name: 'Cuirasse entamée',
        protection: 30,
        current_protection: 12,
        index: 3,
        weight: 'HEAVY',
        coverage: 'INTEGRAL',
        bulk: 30,
        solidity: 40,
        prerequisite_stat: 'vigour',
        prerequisite_value: 50,
        properties: ['Impénétrable', 'Pesante', 'Entravante'],
        quality: 40,
      },
      {
        name: 'Manteau du Veilleur',
        protection: 4,
        index: 1,
        weight: 'LIGHT',
        coverage: 'MINIMAL',
        properties: ['Légère', 'Furtive'],
        golem: 0,
      },
      {
        name: 'Plates au coffre (non portées)',
        protection: 40,
        current_protection: 0,
        index: 4,
        weight: 'MEDIUM',
        coverage: 'HIGH',
        bulk: 45,
        solidity: 60,
        equipped: false,
      },
      { name: 'Couverture partielle', weight: 'MEDIUM', coverage: 'PARTIAL' },
    ],
    meleeWeapons: [
      {
        name: 'Rapière d’exception',
        damage: 3,
        extend: 2,
        solidity: 20,
        prerequisite_stat: 'strength',
        prerequisite_value: 30,
        quality: 85,
      },
      {
        name: 'Épée bâtarde',
        damage: 5,
        extend: 1,
        bulk: 10,
        solidity: 40,
        prerequisite_stat: 'strength',
        prerequisite_value: 50,
        prerequisite_value_alt: 30,
        properties: ['Hybride'],
      },
      {
        name: 'Griffe du Murmure',
        damage: 2,
        solidity: 20,
        properties: ['Lutte', 'Coup mortel'],
        golem: 1,
      },
      {
        name: 'Prérequis non atteint',
        damage: 9,
        bulk: 25,
        prerequisite_stat: 'will',
        prerequisite_value: 95,
        equipped: false,
      },
    ],
    rangeWeapons: [
      {
        name: 'Arc de guerre',
        damage: '4',
        penetration_damage: 2,
        velocity: -2,
        rate: '1/3',
        low_range: 40,
        medium_range: 80,
        long_range: 120,
        bulk: 5,
        solidity: 30,
        prerequisite_stat: 'strength',
        prerequisite_value: 40,
        properties: ['Pénétration'],
      },
      {
        name: 'Javelot (portée selon la Force)',
        damage: '3',
        velocity: -3,
        rate: '1/2',
        range_factor: 4,
        solidity: 20,
      },
      {
        name: 'Grenade',
        damage: '2d10',
        rate: '1/3',
        range_factor: 4,
        properties: ['Explosion', 'Brûlure'],
        equipped: false,
      },
    ],
    items: [
      { name: 'Objet simple' },
      { name: 'Objet en nombre', quantity: 250 },
      { name: 'Objet épuisé', quantity: 0 },
      { name: 'Objet décrit', description: 'La description d’un objet.' },
    ],
  },
  {
    id: 'test-cas-rayures',
    owner: 'joueuse',
    fields: {
      name: 'Morrigane (test, éléments rayés)',
      age: 58,
      become: '64',
      tint: 'rouille',
      current_health: 0,
    },
    stats: stats(50),
    notes:
      'Dans chaque liste, un élément rayé par le MJ et un actif. Au journal : XP perdue, remboursement, cadeau, points rayés.',
    xp: [{ label: 'Création', live: 1500, daysAgo: 60 }],
    validated: true,
    then: [
      { do: 'strike', list: 'corpus', name: 'Corne brisée' },
      { do: 'strike', list: 'spyree', name: 'Vent' },
      { do: 'strike', list: 'amee', name: 'Serment rompu' },
      { do: 'strike', list: 'traits', name: 'Trait inné rayé' },
      { do: 'strike', list: 'traits', name: 'Trait acquis rayé' },
      { do: 'strike', list: 'skills', name: 'Course' },
      { do: 'strike', list: 'spells', name: 'Sortilège rayé' },
      { do: 'strike', list: 'golems', name: 'Golem rayé' },
      { do: 'strike', list: 'armors', name: 'Armure rayée' },
      { do: 'strike', list: 'meleeWeapons', name: 'Lame rayée' },
      { do: 'strike', list: 'rangeWeapons', name: 'Arc rayé' },
      { do: 'strike', list: 'items', name: 'Objet rayé' },
      // Rayée, puis rendue par le MJ : elle est de nouveau active.
      { do: 'strike', list: 'skills', name: 'Saut' },
      { do: 'restore', list: 'skills', name: 'Saut' },
      { do: 'remove', list: 'spyree', name: 'Flot', refund: true },
      { do: 'remove', list: 'spyree', name: 'Flamme', refund: false },
      { do: 'giftSkill', skill: ['Athlétisme', 'Grimpe'] },
      { do: 'points', key: 'strength', to: 35, refund: false },
      { do: 'points', key: 'charisma', to: 45, refund: true },
    ],
    corpus: [
      { type: 'Origine', name: 'Les Landes' },
      { type: 'Membre', name: 'Corne brisée', stat: 'strength', bonus: 2 },
    ],
    spyree: [
      ['Astral', 1],
      ['Vent', 2],
      ['Flot', 1],
      ['Flamme', 1],
    ],
    amee: [{ name: 'Serment tenu' }, { name: 'Serment rompu' }],
    traits: [
      { name: 'Trait inné', balances: [0], inborn: true },
      { name: 'Trait inné rayé', balances: [-3], inborn: true },
      { name: 'Trait acquis', inborn: false },
      { name: 'Trait acquis rayé', inborn: false },
    ],
    skills: [
      ['Athlétisme', '-'],
      ['Athlétisme', 'Course'],
      ['Athlétisme', 'Saut'],
    ],
    spells: [{ name: 'Sortilège' }, { name: 'Sortilège rayé' }],
    golems: [
      { name: 'Golem', kind: 'SOUL', hearts: ['Pierre'] },
      { name: 'Golem rayé', kind: 'SPIRIT', consciences: ['Prudence'] },
    ],
    armors: [
      { name: 'Armure', protection: 10, index: 1 },
      { name: 'Armure rayée', protection: 20, bulk: 15 },
    ],
    meleeWeapons: [
      { name: 'Lame', damage: 3 },
      { name: 'Lame rayée', damage: 6 },
    ],
    rangeWeapons: [
      { name: 'Arc', damage: '2' },
      { name: 'Arc rayé', damage: '4' },
    ],
    items: [{ name: 'Objet' }, { name: 'Objet rayé' }],
  },
  {
    id: 'test-cas-reset-partiel',
    owner: 'joueur',
    fields: {
      name: 'Ilian (test, reset partiel)',
      become: '45',
      tint: 'ambre',
    },
    stats: stats(35),
    notes:
      'Validée, puis Le Corps et les compétences martiales rouverts par le MJ : le reste est verrouillé.',
    xp: [{ label: 'Création', live: 900, daysAgo: 90 }],
    validated: true,
    then: [{ do: 'reset', scopes: ['body', 'martial'] }],
    skills: [
      ['Lutte', '-'],
      ['Lutte', 'Esquive'],
    ],
  },
  {
    id: 'test-cas-reset-complet',
    owner: 'joueuse',
    fields: { name: 'Vesper (test, reset complet)', tint: 'argent' },
    stats: stats(30),
    notes: 'Validée, puis entièrement rouverte : toute son XP est revenue.',
    xp: [{ label: 'Création', live: 700, daysAgo: 90 }],
    validated: true,
    then: [
      {
        do: 'reset',
        scopes: [
          'body',
          'spirit',
          'soul',
          'general',
          'spyral',
          'martial',
          'corpus',
          'spyree',
        ],
      },
    ],
    corpus: [{ type: 'Origine', name: 'Le Désert' }],
  },
  {
    id: 'test-cas-ancienne',
    owner: 'joueur',
    fields: {
      name: 'Oswin (test, ancienne fiche)',
      become: '77',
      tint: 'nacre',
    },
    stats: stats(45),
    notes:
      'Fiche d’avant le journal d’XP : « XP reprise » et « Dépenses antérieures », sans détail.',
    legacy: true,
  },
  {
    id: 'test-cas-ecart',
    owner: 'joueuse',
    fields: { name: 'Quill (test, écart d’XP)', become: '20' },
    stats: stats(35),
    notes:
      'La Force a été changée sans payer : la valeur de la fiche et l’XP enregistrée ne concordent plus.',
    xp: [{ label: 'Création', live: 700, daysAgo: 30 }],
    validated: true,
    then: [{ do: 'bypassXp', key: 'strength', to: 60 }],
  },
  {
    id: 'test-cas-zero-xp',
    owner: 'joueur',
    fields: { name: 'Fauch (test, plus d’XP)', become: '15' },
    // 12 × 45 = 1 XP par point, puis 2 au-delà de 25 : 780 en tout.
    stats: stats(45),
    notes: 'Validée, toute l’XP dépensée : aucun achat possible. Listes vides.',
    xp: [{ label: 'Création', live: 780, daysAgo: 10 }],
    validated: true,
  },
  {
    id: 'test-cas-textes-longs',
    owner: 'joueuse',
    fields: {
      name: `Aldébarande-Philomène de la Haute-Tour des Brumes ${LONG_WORD} (test, textes longs)`,
      age: 99999,
      aspect:
        'Un Aspect au nom bien plus long que la case qui doit l’accueillir (test)',
      become: 'indéterminé',
      // Adresse qui ne répond jamais : le portrait se rabat sur l'initiale.
      avatar: 'https://images.test.oniria.invalid/portrait.png',
      tint: 'corail',
    },
    stats: stats(100),
    notes: `# ${LONG_WORD}\n\n${LONG_TEXT}\n\n${LONG_WORD.repeat(5)}`,
    xp: [{ label: `Création ${LONG_TEXT.slice(0, 150)}`, live: 9999 }],
    validated: true,
    corpus: [
      { type: 'Origine', name: LONG_WORD, description: LONG_TEXT.trim() },
    ],
    amee: [{ name: LONG_WORD.repeat(3), description: LONG_TEXT.trim() }],
    traits: [
      {
        name: LONG_TEXT.slice(0, 180),
        balances: [-1, 1, -2, 2, -3, 3, -4, 4, -5, 5],
        inborn: true,
        description: LONG_TEXT.trim(),
      },
      { name: LONG_WORD.repeat(4), inborn: false },
    ],
    spells: [
      {
        name: LONG_WORD.repeat(2),
        incantation: LONG_TEXT.slice(0, 190),
        targeting: LONG_WORD,
        duration: LONG_WORD,
        effect: LONG_TEXT.repeat(3).trim(),
      },
    ],
    golems: [
      {
        name: LONG_WORD.repeat(2),
        kind: 'SOUL',
        artefacts: [LONG_WORD.repeat(2), LONG_TEXT.slice(0, 120)],
      },
    ],
    armors: [{ name: LONG_WORD.repeat(2), protection: 9999, bulk: 100 }],
    meleeWeapons: [
      {
        name: LONG_TEXT.slice(0, 150),
        damage: 9999,
        properties: ['Lutte', 'Coup mortel', 'Hybride', 'Lunette', 'Explosion'],
      },
    ],
    rangeWeapons: [{ name: LONG_WORD.repeat(2), damage: '99d100 + 9999' }],
    items: [
      {
        name: LONG_WORD.repeat(3),
        quantity: 1_000_000,
        description: LONG_TEXT.trim(),
      },
    ],
  },
  {
    id: 'test-cas-zeros',
    owner: 'mj',
    fields: {
      name: 'Spectre (test, tout à zéro)',
      age: 0,
      aspect: null,
      become: null,
    },
    stats: stats(0),
    notes: 'Caractéristiques à 0 : Existences à 0, dégâts négatifs.',
  },
  {
    id: 'test-cas-sans-nom',
    owner: 'joueur',
    fields: { name: null },
    stats: stats(25),
    notes: 'Fiche sans nom, hors de toute table.',
  },
  {
    id: 'test-cas-notes-lien',
    owner: 'joueur',
    fields: { name: 'Perle (test, lien dans les notes)', tint: 'nacre' },
    stats: stats(25),
    notes:
      'Ces notes contiennent un lien vers [Oniria](https://oniria.isilinbn.fr) : elles doivent s’afficher en entier.',
  },
  {
    id: 'test-cas-cachee',
    owner: 'mj',
    fields: { name: 'L’Ombre (test, cachée à tous)', become: '100' },
    stats: stats(70),
    notes: 'Aucun joueur ne la voit, même dans une table.',
    hidden: true,
  },
  {
    id: 'test-cas-partage-joueuse',
    owner: 'mj',
    fields: { name: 'Le Passeur (test, montré à la Joueuse)' },
    stats: stats(40),
    notes: 'Cachée, sauf pour la Joueuse de test.',
    hidden: true,
    sharedWith: { users: ['test-user-joueuse'] },
  },
  {
    id: 'test-cas-partage-table',
    owner: 'mj',
    fields: { name: 'La Marchande (test, montrée à une table)' },
    stats: stats(40),
    notes: 'Cachée, sauf pour les joueurs de la « Petite table (test) ».',
    hidden: true,
    sharedWith: { teams: ['test-table-petite'] },
  },
  {
    id: 'test-cas-cachee-joueur',
    owner: 'joueur',
    fields: { name: 'Taïs (test, cachée aux autres)' },
    stats: stats(30),
    notes: 'Cachée par le MJ : son joueur la voit, pas la Joueuse de test.',
    hidden: true,
  },
];

/** Tables de jeu : la grande a tous les cas, sauf la fiche sans nom. */
export const DEMO_TEAMS: { id: string; name: string; members: string[] }[] = [
  {
    id: 'test-table-grande',
    name: 'Grande table (test)',
    members: DEMO_SHEETS.map((s) => s.id).filter(
      (id) => id !== 'test-cas-sans-nom',
    ),
  },
  {
    // Séraphe est à deux tables : son marque-page propose de choisir.
    id: 'test-table-petite',
    name: 'Petite table (test)',
    members: ['test-cas-complete'],
  },
  { id: 'test-table-vide', name: 'Table vide (test)', members: [] },
  {
    id: 'test-table-nom-long',
    name: `Une table au nom interminable, pour voir où il se coupe ${LONG_WORD} (test)`,
    members: ['test-cas-textes-longs'],
  },
];
