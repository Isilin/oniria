/**
 * Aide de jeu : les mécanismes du conflit, d'après le document « Des
 * mécanismes du conflit » du MJ. Texte de référence, sans calcul : ce que
 * la fiche calcule est dans index.ts (initiative, facultés, encombrement).
 */

export const CONFLICT_INITIATIVE = [
  {
    label: 'Engagement',
    text: 'Toute situation de départ ou de reprise où les protagonistes tentent de prendre les devants : initiative (Vivacité / 10) plus l’allonge de l’arme.',
  },
  {
    label: 'Mêlée',
    text: 'Dès que les protagonistes sont engagés au corps à corps : initiative (Vivacité / 10) moins l’allonge de l’arme.',
  },
];

export const CONFLICT_ACTIONS = [
  {
    label: 'Coup brutal',
    formula: 'Force / Agilité',
    text: 'Toutes les attaques qui visent seulement à briser, broyer, tuer ou faire mal.',
  },
  {
    label: 'Coup subtil',
    formula: 'Vivacité / Agilité, malus d’encombrement',
    text: 'Les attaques qui cherchent autre chose que blesser, ou un point bien précis. Au corps-à-corps, tout tir se résout par un coup subtil.',
  },
  {
    label: 'Parade',
    formula: 'Agilité / Force',
    text: 'Les défenses qui comptent sur un rapport de forces.',
  },
  {
    label: 'Esquive',
    formula: 'Agilité / Vivacité, malus d’encombrement',
    text: 'Les défenses qui évitent le coup sans rapport de forces.',
  },
  {
    label: 'Jet',
    formula: 'Agilité / Perception, malus d’encombrement',
    text: 'Lancer un objet à la main vers l’adversaire ou le décor.',
  },
  {
    label: 'Tir',
    formula: 'Perception / Concentration',
    text: 'Envoyer des projectiles avec un outil : arc, arbalète, arme à feu, artillerie.',
  },
];

export const CONFLICT_SKILLS = [
  {
    label: 'Bases',
    text: 'Plus d’échec grave (Mr naturelle de 1 sur un jet raté) et relance des critiques (Mr naturelle de 10 sur une réussite).',
  },
  {
    label: 'Principes',
    text: 'Prise de risque ou de prudence sur le potentiel de réussite, à raison de 5 % pour 1 point de marge de réussite.',
  },
  {
    label: 'Techniques',
    text: 'Passives : toujours appliquées. Actives : déclarées avant leur utilisation, elles ne se combinent pas.',
  },
  {
    label: 'Enchaînements',
    text: 'Une série de techniques réussies l’une après l’autre, qui ouvre sur un final avantageux.',
  },
];

/** Colonnes du tableau d'avantage : attaque / défense. */
export const ADVANTAGE_COLUMNS = [
  'Coup brutal / Parade',
  'Coup brutal / Esquive',
  'Coup subtil / Parade',
  'Coup subtil / Esquive',
];

const same = (text: string) => [text, text, text, text];

/** Tableau d'avantage : ce que donne chaque écart, selon l'échange. */
export const ADVANTAGE_ROWS: { situation: string; cells: string[] }[] = [
  { situation: 'Avantage nul', cells: same('Statu quo') },
  { situation: 'Avantage 5, attaquant', cells: same('Maintien d’initiative') },
  { situation: 'Avantage 5, défenseur', cells: same('Reprise d’initiative') },
  {
    situation: 'Avantage 10, attaquant',
    cells: same('Défense adverse ignorée et maintien d’initiative'),
  },
  {
    situation: 'Avantage 10, défenseur',
    cells: [
      'Coup adverse ignoré et dégâts sur équipements',
      'Coup adverse ignoré',
      'Coup adverse ignoré et dégâts sur équipements',
      'Coup adverse ignoré',
    ],
  },
  { situation: 'Avantage 20, attaquant', cells: same('Coup critique') },
  { situation: 'Avantage 20, défenseur', cells: same('Contre-attaque') },
];
