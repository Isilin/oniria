import type { CategorySeed } from './catalog';

/** Compétences martiales : bases et principes (document « Compétences martiales » du MJ). */
export const MARTIAL_SKILLS: CategorySeed[] = [
  {
    type: 'MARTIAL',
    category: 'Lutte',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Poings', requires: [['-']] },
      { degree: 'PRINCIPLE', name: 'Pieds', requires: [['-']] },
      { degree: 'PRINCIPLE', name: 'Esquive', requires: [['-']] },
      { degree: 'PRINCIPLE', name: 'Parade', requires: [['-']] },
      { degree: 'PRINCIPLE', name: 'Prise', requires: [['-']] },
    ],
  },
  {
    type: 'MARTIAL',
    category: 'Armes blanches',
    skills: [
      { degree: 'BASE', name: 'Une main' },
      { degree: 'PRINCIPLE', name: 'Dagues', requires: [['Une main']] },
      { degree: 'PRINCIPLE', name: 'Épées', requires: [['Une main']] },
      { degree: 'PRINCIPLE', name: 'Haches', requires: [['Une main']] },
      { degree: 'PRINCIPLE', name: 'Masses', requires: [['Une main']] },
      { degree: 'PRINCIPLE', name: 'Articulées', requires: [['Une main']] },
      { degree: 'PRINCIPLE', name: 'Hast', requires: [['Une main']] },
      { degree: 'PRINCIPLE', name: 'Boucliers', requires: [['Une main']] },
      { degree: 'BASE', name: 'Deux mains' },
      {
        degree: 'PRINCIPLE',
        name: 'Épées [Deux mains]',
        requires: [['Deux mains']],
      },
      {
        degree: 'PRINCIPLE',
        name: 'Haches [Deux mains]',
        requires: [['Deux mains']],
      },
      {
        degree: 'PRINCIPLE',
        name: 'Masses [Deux mains]',
        requires: [['Deux mains']],
      },
      {
        degree: 'PRINCIPLE',
        name: 'Articulées [Deux mains]',
        requires: [['Deux mains']],
      },
      {
        degree: 'PRINCIPLE',
        name: 'Hast [Deux mains]',
        requires: [['Deux mains']],
      },
    ],
  },
  {
    type: 'MARTIAL',
    category: 'Ambidextrie',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Lutte', requires: [['-']] },
      { degree: 'PRINCIPLE', name: 'Arme blanche', requires: [['-']] },
      { degree: 'PRINCIPLE', name: 'Arme à projectiles', requires: [['-']] },
    ],
  },
  {
    type: 'MARTIAL',
    category: 'Jet',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Arme', requires: [['-']] },
    ],
  },
  {
    type: 'MARTIAL',
    category: 'Armes à projectiles',
    skills: [
      { degree: 'BASE', name: 'À cordes' },
      { degree: 'PRINCIPLE', name: 'Arc', requires: [['À cordes']] },
      { degree: 'PRINCIPLE', name: 'Arbalète', requires: [['À cordes']] },
      { degree: 'BASE', name: 'Armes à feu diverses' },
      {
        degree: 'PRINCIPLE',
        name: 'De poing',
        requires: [['Armes à feu diverses']],
      },
      {
        degree: 'PRINCIPLE',
        name: "D'épaule",
        requires: [['Armes à feu diverses']],
      },
      {
        degree: 'PRINCIPLE',
        name: 'Automatiques',
        requires: [['Armes à feu diverses']],
      },
      {
        degree: 'PRINCIPLE',
        name: 'Lourdes',
        requires: [['Armes à feu diverses']],
      },
      { degree: 'BASE', name: 'Armes à énergie diverses' },
      {
        degree: 'PRINCIPLE',
        name: 'De poing [énergie]',
        requires: [['Armes à énergie diverses']],
      },
      {
        degree: 'PRINCIPLE',
        name: "D'épaule [énergie]",
        requires: [['Armes à énergie diverses']],
      },
      {
        degree: 'PRINCIPLE',
        name: 'Automatiques [énergie]',
        requires: [['Armes à énergie diverses']],
      },
      {
        degree: 'PRINCIPLE',
        name: 'Lourdes [énergie]',
        requires: [['Armes à énergie diverses']],
      },
    ],
  },
];
