import type { EquipmentKind } from '../../src/lib/sheet/equipment-models';
import type { GolemPartKind } from '../../src/lib/sheet/golems';

/*
 * Ce que le MJ écrit lui-même dans l'app (les catalogues de règles ne le
 * fournissent pas), pour voir ces pages remplies. Textes fictifs, marqués
 * « (test) » : rien ici ne vient des règles d'Oniria.
 */

export const LONG_WORD = 'Anticonstitutionnellementabracadabrantesque';
export const LONG_TEXT =
  'Un texte volontairement long, pour voir comment la page le coupe, le replie ou le laisse déborder. '.repeat(
    6,
  );

export const DEMO_ASPECTS = [
  'Pâle (test)',
  'Inspirée : la Lune (test)',
  'Un Aspect au nom bien plus long que la case qui doit l’accueillir (test)',
];

/** [liste, nom, description] ; sans description, aucune infobulle. */
export const DEMO_GOLEM_PARTS: [GolemPartKind, string, string?][] = [
  ['ARTEFACT', 'Lanterne', 'Texte de test : éclaire ce que le golem regarde.'],
  ['ARTEFACT', 'Masque', LONG_TEXT.trim()],
  ['ARTEFACT', 'Bague'],
  ['SYMBIOSIS', 'Alliance', 'Texte de test : lie le golem à son porteur.'],
  ['SYMBIOSIS', 'Racines (test)'],
  ['HEART', 'Pierre', 'Texte de test : un cœur lent et sûr.'],
  ['HEART', 'Braise (test)'],
  ['CONSCIENCE', 'Curiosité', 'Texte de test : il veut tout voir.'],
  ['CONSCIENCE', 'Prudence'],
];

export const DEMO_MODELS: {
  kind: EquipmentKind;
  category: string;
  name: string;
  data: Record<string, unknown>;
}[] = [
  {
    kind: 'SPELL',
    category: 'Lumière (test)',
    name: 'Lueur (test)',
    data: {
      incantation: 'Que la nuit s’écarte',
      targeting: 'Soi',
      duration: '1 heure',
      effect: 'Une lumière pâle suit le personnage.',
    },
  },
  {
    kind: 'SPELL',
    category: 'Lumière (test)',
    name: 'Sortilège sans détail (test)',
    data: {},
  },
  {
    kind: 'SPELL',
    category: 'Brume (test)',
    name: 'Voile (test)',
    data: { targeting: 'Zone, 10 m', effect: LONG_TEXT.trim() },
  },
  {
    kind: 'GOLEM',
    category: 'Gardiens (test)',
    name: 'Veilleur (test)',
    data: {
      kind: 'SOUL',
      artefacts: ['Lanterne', 'Bague'],
      symbioses: ['Alliance'],
      hearts: ['Pierre'],
    },
  },
  {
    kind: 'GOLEM',
    category: 'Messagers (test)',
    name: 'Murmure (test)',
    data: {
      kind: 'SPIRIT',
      artefacts: ['Masque'],
      consciences: ['Curiosité', 'Prudence'],
    },
  },
];

/** Entrées : [dernière face, effet, id de la table liée]. */
export const DEMO_RANDOM_TABLES: {
  id: string;
  category: string;
  name: string;
  die: number;
  entries: [number, string, string?][];
}[] = [
  {
    id: 'test-alea-vide',
    category: 'Cas limites (test)',
    name: 'Rien d’écrit',
    die: 6,
    entries: [1, 2, 3, 4, 5, 6].map((face) => [face, '']),
  },
  {
    id: 'test-alea-relance',
    category: 'Cas limites (test)',
    name: 'Relancer sur soi-même',
    die: 6,
    entries: [
      [5, 'Il se passe quelque chose.'],
      [6, 'Deux choses à la fois : relancer.', 'test-alea-relance'],
    ],
  },
  {
    id: 'test-alea-boucle-a',
    category: 'Cas limites (test)',
    name: 'Boucle, côté pile',
    die: 4,
    entries: [
      [2, 'Rester de ce côté.'],
      [4, 'Passer de l’autre côté.', 'test-alea-boucle-b'],
    ],
  },
  {
    id: 'test-alea-boucle-b',
    category: 'Cas limites (test)',
    name: 'Boucle, côté face',
    die: 4,
    entries: [
      [2, 'Rester de ce côté.'],
      [4, 'Revenir.', 'test-alea-boucle-a'],
    ],
  },
  {
    id: 'test-alea-liens-seuls',
    category: 'Cas limites (test)',
    name: 'Des liens sans texte',
    die: 8,
    entries: [
      [4, '', 'test-alea-boucle-a'],
      [8, '', 'test-alea-relance'],
    ],
  },
  {
    id: 'test-alea-longue',
    category: 'Une catégorie au nom interminable, pour voir la coupure (test)',
    name: `Une table au nom interminable, avec un mot insécable : ${LONG_WORD}`,
    die: 12,
    entries: [
      [1, LONG_TEXT.trim()],
      [11, LONG_WORD.repeat(4)],
      [12, 'Court.', 'test-alea-longue'],
    ],
  },
  {
    id: 'test-alea-d100',
    category: 'Foule (test)',
    name: 'Cent visages au marché',
    die: 100,
    entries: Array.from({ length: 100 }, (_, i) => [
      i + 1,
      `Visage numéro ${i + 1}`,
    ]),
  },
  {
    id: 'test-alea-d100-plages',
    category: 'Foule (test)',
    name: 'Humeur de la foule',
    die: 100,
    entries: [
      [50, 'Indifférente'],
      [85, 'Curieuse'],
      [99, 'Hostile'],
      [100, 'Elle vous reconnaît.', 'test-alea-d100'],
    ],
  },
  {
    id: 'test-alea-sans-categorie',
    category: '',
    name: 'Table sans catégorie (test)',
    die: 20,
    entries: [
      [1, 'Échec retentissant'],
      [19, 'Rien de spécial'],
      [20, 'Coup de chance'],
    ],
  },
];

/** Comptes sans connexion de test, pour les listes du MJ. */
export const DEMO_USERS = [
  {
    id: 'test-user-sans-pseudo',
    name: null,
    email: 'sans-pseudo@test.oniria.invalid',
  },
  {
    id: 'test-user-pseudo-long',
    name: 'Un pseudo de quarante caractères, pile !',
    email: 'pseudo-long@test.oniria.invalid',
  },
];

export const DEMO_WHITELIST = [
  'mj@test.oniria.invalid',
  'joueuse@test.oniria.invalid',
  'joueur@test.oniria.invalid',
  'invitee@test.oniria.invalid',
  'sans-pseudo@test.oniria.invalid',
  'pseudo-long@test.oniria.invalid',
  'jamais-venue@test.oniria.invalid',
  'une.adresse.vraiment.tres.longue.pour.voir.la.coupure@sous-domaine.test.oniria.invalid',
];
