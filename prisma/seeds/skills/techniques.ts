import type { CategorySeed, SkillSeed } from './catalog';

/*
 * Techniques et enchaînements martiaux, arts martiaux : document
 * « Techniques génériques » du MJ (et l'image des techniques de néant).
 *
 * Une technique dépend du principe de son arme (une main ou deux mains
 * quand les deux existent) ; un enchaînement, de chacune de ses techniques.
 * Les choix provisoires faits là où le document est ambigu sont listés dans
 * docs/questions-mj.md.
 */

/** Une technique (ou un enchaînement) : nom, type, condition, effet. */
const t = (
  name: string,
  action: string,
  condition: string,
  effect: string,
  requires?: string[][],
): SkillSeed => ({
  degree: action === 'Enchaînement' ? 'SEQUENCE' : 'TECHNIQUE',
  name,
  action,
  condition,
  effect,
  ...(requires ? { requires } : {}),
});

/** Toutes les techniques d'une catégorie, chacune dans son groupe. */
const all = (category: string, names: string[]) =>
  names.map((name) => [`${category} › ${name}`]);

/** Les techniques d'une catégorie sans prérequis propre reçoivent celui-ci. */
const section = (
  category: string,
  requires: string[][],
  skills: SkillSeed[],
): CategorySeed => ({
  type: 'MARTIAL',
  category,
  skills: skills.map((s) => (s.requires ? s : { ...s, requires })),
});

const BLANCHES = 'Armes blanches';
const PROJ = 'Armes à projectiles';
const ONE_OR_TWO = (weapon: string) => [
  [`${BLANCHES} › ${weapon}`, `${BLANCHES} › ${weapon} [Deux mains]`],
];

const TWO_HANDED = ['Le faucheur en son champ', 'Manteau', 'Qui sème récolte'];
const TWO_WEAPONS = [
  'Attaque renforcée',
  'Parade renforcée',
  'La mante',
  'Le ciseau',
];
const SHIELDS = ['La Tortue', 'Bascule', 'Le Rempart', 'Manteau'];

export const MARTIAL_TECHNIQUES: CategorySeed[] = [
  section(
    'Génériques à une main',
    [[`${BLANCHES} › Une main`]],
    [
      t(
        'Feinte',
        'Offensive subtile',
        'Prendre un risque',
        'Même risque pour l’adversaire',
      ),
    ],
  ),
  section(
    'Génériques à deux mains',
    [[`${BLANCHES} › Deux mains`]],
    [
      t(
        'Le faucheur en son champ',
        'Offensive brutale',
        'Avantage',
        'Un adversaire supplémentaire touché par marge de réussite au coup',
      ),
      // Aussi technique de bouclier chez le MJ : une seule entrée.
      t(
        'Manteau',
        'Parade',
        'Cible d’attaques multiples',
        'Une parade supplémentaire accordée par marge de réussite à la parade',
        [[`${BLANCHES} › Deux mains`, `${BLANCHES} › Boucliers`]],
      ),
      t(
        'Qui sème récolte',
        'Enchaînement',
        'Manteau – Faucheur, coup porté',
        'Mise à terre',
        [['Manteau'], ['Le faucheur en son champ']],
      ),
    ],
  ),
  section(
    'Génériques à deux armes',
    [['Ambidextrie › Arme blanche']],
    [
      t(
        'Attaque renforcée',
        'Offensive',
        'Adversaire unique',
        'Dégâts de marge doublés',
      ),
      t(
        'Parade renforcée',
        'Parade',
        'Aucune reprise d’initiative',
        'Jet adverse privé d’une marge',
      ),
      t(
        'La mante',
        'Offensive subtile ou parade',
        'Malus au jet de -20%',
        'Applicable à deux adversaires différents',
      ),
      t(
        'Le ciseau',
        'Enchaînement',
        'Att. renforcée - Att. renforcée',
        'Dégâts de marge du second coup au moins égaux à ceux infligés au premier',
        [['Attaque renforcée']],
      ),
    ],
  ),
  section(
    'Lutte – poings',
    [['Lutte › Poings']],
    [
      t('Direct', 'Offensive', 'Esquive adverse', 'Marge supérieure accordée'),
      t('Crochet', 'Offensive', 'Avantage', 'Débordement'),
      t(
        'Uppercut',
        'Offensive',
        'Réussite critique ou double avantage',
        'Choc',
      ),
      t(
        'Série de coups',
        'Offensive',
        'Risque minimum de 20%',
        'Dégâts de marge doublés',
      ),
      t(
        'Pluie de coups',
        'Enchaînement',
        'Direct/Crochet – Uppercut – Série de coups',
        'Dégâts de marge triplés',
        [['Direct', 'Crochet'], ['Uppercut'], ['Série de coups']],
      ),
    ],
  ),
  section(
    'Lutte – pieds',
    [['Lutte › Pieds']],
    [
      t('Pointe', 'Offensive', 'Parade adverse', 'Marge supérieure accordée'),
      t('Fauche', 'Offensive', 'Statu quo', 'Conserve l’initiative'),
      t(
        'Balayage',
        'Offensive',
        'Réussite critique ou double avantage',
        'Mise à terre',
      ),
      t(
        'Coup de pied rotatif',
        'Offensive',
        'Avantage',
        'Un adversaire supplémentaire touché par marge de réussite au coup',
      ),
      t(
        'Furie seule',
        'Enchaînement',
        'Volte – Volte – Coup de pied rotatif',
        'Toutes les cibles potentielles de l’attaque sont concernées par elle, chacune exécutant son jet de défense si elle le peut. Une défense réussie avec double avantage de la part de l’une des cibles met fin à la furie seule',
        [['Lutte – défensives › Volte'], ['Coup de pied rotatif']],
      ),
    ],
  ),
  section(
    'Lutte – défensives',
    [['Lutte › Parade']],
    [
      t('Interruption', 'Parade', 'Statu quo', 'Dégâts de parade non infligés'),
      t(
        'Interception',
        'Parade',
        'Réussite critique ou double avantage',
        'Prise',
      ),
      t(
        'Encaissement',
        'Parade',
        'Réussite automatique du coup adversaire sans prise en compte de son risque',
        'Reprise d’initiative',
      ),
      t('Opportunisme', 'Esquive', 'Avantage', 'Débordement', [
        ['Lutte › Esquive'],
      ]),
      t(
        'Entrechat',
        'Esquive',
        'Aucune reprise d’initiative',
        'Jet adverse privé d’une marge',
        [['Lutte › Esquive']],
      ),
      t(
        'Volte',
        'Esquive',
        'Cible d’attaques multiples',
        'Une esquive supplémentaire accordée par marge de réussite à l’esquive',
        [['Lutte › Esquive']],
      ),
      t(
        'La vive-grâce',
        'Enchaînement',
        'Entrechat – Interruption - Opportunisme',
        'Reprise d’initiative et double débordement',
        [['Entrechat'], ['Interruption'], ['Opportunisme']],
      ),
    ],
  ),
  section(
    'Lutte – prises',
    [['Lutte › Prise']],
    [
      t('Etranglement', 'Prise', 'Avantage sur trois tours', 'Inconscience'),
      t('Clé', 'Prise', 'Réussite critique ou double avantage', 'Paralysie'),
      t(
        'Mise à mal',
        'Prise',
        'Maîtrise d’assassinat : coup mortel',
        'Coup mortel',
        [['Lutte › Prise'], ['Assassinat › Coup mortel']],
      ),
      t(
        'Etau de supplice',
        'Enchaînement',
        'Interception - Clé',
        'Paralysie sur avantage simple',
        [['Lutte – défensives › Interception'], ['Clé']],
      ),
    ],
  ),
  section(
    'Dagues',
    [[`${BLANCHES} › Dagues`]],
    [
      t(
        'Feinte d’Eijile',
        'Offensive',
        'Aucune défense adverse',
        'Pénétration 1 et zone de critique +1 par niveau d’avantage',
      ),
      t(
        'Perce-organes',
        'Offensive brutale',
        '-',
        'Zone de critique +1 par niveau d’avantage',
      ),
      t(
        'Coup du veilleur',
        'Offensive subtile',
        '-',
        'Pénétration 1 par niveau d’avantage',
      ),
    ],
  ),
  section('Épées', ONE_OR_TWO('Épées'), [
    t('Noces du fer', 'Offensive', '-', 'Pénétration 1 par niveau d’avantage'),
    t(
      'Déjà-vu',
      'Offensive',
      'Défensive ou technique adverse identique au tour précédent',
      'Marge supérieure accordée',
    ),
    t(
      'Jalousie',
      'Offensive',
      'Réussite critique ou double avantage',
      'En cas de parade adverse, désarmement',
    ),
    t('Contre-tranche', 'Offensive', 'Avantage', 'Débordement'),
    t(
      'Veste',
      'Parade',
      'Avantage',
      'La parade s’applique à un second adversaire',
    ),
  ]),
  section('Haches', ONE_OR_TWO('Haches'), [
    t('Demi-lune', 'Offensive', 'Esquive adverse', 'Marge supérieure accordée'),
    t(
      'Pleine lune',
      'Offensive',
      'Parade adverse',
      'Marge supérieure accordée',
    ),
    t(
      'Châtiment',
      'Offensive brutale',
      'Blessure infligée',
      'Hémorragie 1 pour (niveau d’avantage) tours - cumulable',
    ),
  ]),
  section('Masses', ONE_OR_TWO('Masses'), [
    t('Martel', 'Offensive', '-', 'Dégâts doublés pour l’équipement'),
    t(
      'Casse-crâne',
      'Offensive',
      'Réussite critique ou double avantage',
      'Choc',
    ),
    t('Sans Garde', 'Offensive', '-', 'Dégâts doublés sur armure naturelle'),
    t('Enclume', 'Parade', '-', 'Dégâts doublés pour l’équipement'),
  ]),
  section('Articulées', ONE_OR_TWO('Articulées'), [
    t('Lacet', 'Offensive', 'Avantage', 'Prise'),
    t('Engrenage', 'Offensive', 'En prise', 'Débordement'),
    t(
      'Lacérer',
      'Offensive',
      'En prise - consomme la prise',
      'Dégâts de marge doublés',
    ),
    t(
      'Mainmise',
      'Passive',
      'Réussite critique ou double avantage en prise',
      'Paralysie',
    ),
  ]),
  section('Hast', ONE_OR_TWO('Hast'), [
    t('Loi d’empale', 'Offensive', '-', 'Pénétration 1 par niveau d’avantage'),
    t(
      'Marche d’Imvar',
      'Offensive',
      'Réussite critique ou double avantage',
      'Mise à terre',
    ),
    t(
      'Averse de coups',
      'Offensive',
      'Risque minimum de 20%',
      'Dégâts de marge doublés',
    ),
    t(
      'Contre-charge',
      'Parade',
      'Offensive brutale adverse',
      'Marge supérieure accordée',
    ),
  ]),
  section(
    'Boucliers',
    [[`${BLANCHES} › Boucliers`]],
    [
      t(
        'La Tortue',
        'Parade au bouclier',
        'Cible de tirs adverses',
        'Parade applicable aux tirs',
      ),
      t('Bascule', 'Parade', 'Avantage', 'Débordement'),
      t(
        'Le Rempart',
        'Parade',
        '-',
        'Aucun débordement adverse applicable à ce tour',
      ),
    ],
  ),
  section(
    'Génériques d’armes à projectiles',
    [
      [
        `${PROJ} › À cordes`,
        `${PROJ} › Armes à feu diverses`,
        `${PROJ} › Armes à énergie diverses`,
      ],
    ],
    [
      t(
        'Position de tir',
        'Passive',
        'Pas de déplacement à ce tour',
        'Malus d’encombrement non-applicable au tir',
      ),
      t('Ajuster', 'Passive', 'Un tour de visée', 'Risque de tir allié décru'),
      t('Localisation', 'Tir ciblé', 'Réussite critique', 'Effet optimal'),
    ],
  ),
  section(
    'Arcs & arbalètes',
    [[`${PROJ} › Arc`, `${PROJ} › Arbalète`]],
    [
      // Aussi technique d'arbalète chez le MJ : une seule entrée.
      t(
        'Tir en cloche',
        'Passive',
        '-',
        'Pas de malus de dégâts en longue portée',
      ),
      t('Tir éprouvant', 'Tir', 'Solidité de l’arme -3', 'Dégâts +1'),
      t('Seconde encoche', 'Passive', 'Vivacité 50', 'Cadence +1'),
    ],
  ),
  section(
    'Arbalètes',
    [[`${PROJ} › Arbalète`]],
    [
      t(
        'Angles de frappe',
        'Courte portée',
        '-',
        'Dégâts doublés pour l’équipement',
      ),
      t(
        'Recharge éprouvante',
        'Rechargement',
        'Solidité de l’arme -3',
        'Cadence +1',
      ),
    ],
  ),
  section(
    'Armes de poing',
    [[`${PROJ} › De poing`, `${PROJ} › De poing [énergie]`]],
    [
      t(
        'Double tir',
        'Tir ambidextre',
        'Malus au jet de -20%',
        'Applicable à deux adversaires différents',
      ),
      t(
        'Tir concentré',
        'Tir ambidextre',
        'Adversaire unique',
        'Dégâts de marge doublés',
      ),
      t('Pistolero', 'Rechargement', '-', 'Cadence +1'),
    ],
  ),
  section(
    'Armes d’épaule',
    [[`${PROJ} › D'épaule`, `${PROJ} › D'épaule [énergie]`]],
    [
      t(
        'Science de la baïonnette',
        'Passive',
        '-',
        'L’arme est considérée comme de type hast au corps-à-corps',
      ),
      t('Science du headshot', 'Passive', '-', 'Zone de critique +1'),
    ],
  ),
  section(
    'Armes automatiques',
    [[`${PROJ} › Automatiques`, `${PROJ} › Automatiques [énergie]`]],
    [
      t(
        'Salve concentrée',
        'Salve',
        'Adversaire unique',
        'Salve applicable à l’adversaire',
      ),
      t(
        'Tir de barrage',
        'Salve',
        'Consomme également l’action réflexe du tour',
        'Un adversaire supplémentaire touché par marge de réussite au tir, dans les limites de la capacité de munitions',
      ),
    ],
  ),
];

/* -------------------------------------------------------------------------- */
/*                                Arts martiaux                               */
/* -------------------------------------------------------------------------- */

/** Un palier d'art martial : base, principe ou maîtrise. */
const tier = (
  degree: SkillSeed['degree'],
  name: string,
  access: string[],
  requires: string[][],
  requirement?: string,
): SkillSeed => ({
  degree,
  name,
  description: `Accès aux techniques : ${access.join(', ')}.`,
  requires,
  ...(requirement ? { requirement } : {}),
});

const HYDRA_1 = ['Tel la mante', 'Trinité', 'Masque de l’Hydre'];
const HYDRA_2 = ['Tel la trinité', 'Hydre', 'Courroux de l’Hydre'];
const HYDRA_3 = ['Tel l’hydre', 'Résilience de l’hydre', 'Gueules de l’hydre'];

const ANGLE_1 = ['Fonction simple', 'Fonction en escalier', 'Droite'];
const ANGLE_2 = ['Bissectrice', 'Hypoténuse', 'Angle prime'];
const ANGLE_3 = ['Trame', 'Moisson', 'Triangle'];

const WAY_1 = ['Mort aux grands', 'Dompter Scolerve', 'Roi de la butte'];
const WAY_2 = ['Insaisissable', 'Vraie volte', 'Dîme'];
const WAY_3 = ['Barrière incolore', 'Tel Fauchair', 'Prince du Glas'];

const YOKE_1 = ['Posture lourde', 'Goût du risque', 'Charge'];
const YOKE_2 = ['Marche forcée', 'Taquet', 'Blasé'];
const YOKE_3 = ['Dernier recours', 'Obstiné', 'Pour la Cause'];

export const MARTIAL_ARTS: CategorySeed[] = [
  {
    type: 'MARTIAL',
    category: 'Hydre',
    skills: [
      tier('BASE', 'Bicéphale', HYDRA_1, [
        ...all('Génériques à deux armes', TWO_WEAPONS),
        ['Athlétisme › -'],
      ]),
      t(
        'Tel la mante',
        'Passive',
        '-',
        'La mante est considérée comme passive',
        [['Bicéphale']],
      ),
      t(
        'Trinité',
        'Offensive subtile ou parade',
        'Malus au jet de 40%',
        'Applicable à trois adversaires différents',
        [['Bicéphale']],
      ),
      t(
        'Masque de l’Hydre',
        'Parade',
        'Avantage sur adversaire unique',
        'Aucun dégât de parade infligé, mais coup simple supplémentaire accordé',
        [['Bicéphale']],
      ),
      tier(
        'PRINCIPLE',
        'Tricéphale',
        HYDRA_2,
        [...HYDRA_1.map((n) => [n]), ['Athlétisme › Saut']],
        'Mentor',
      ),
      t(
        'Tel la trinité',
        'Passive',
        '-',
        'La trinité est considérée comme passive',
        [['Tricéphale']],
      ),
      t(
        'Hydre',
        'Offensive subtile ou parade',
        'Malus au jet de 60%',
        'Applicable à quatre adversaires différents',
        [['Tricéphale']],
      ),
      t(
        'Courroux de l’Hydre',
        'Offensive brutale',
        'Adversaire unique',
        'Dégâts de marge triplés',
        [['Tricéphale']],
      ),
      tier(
        'MASTERY',
        'Tétracéphale',
        HYDRA_3,
        [...HYDRA_2.map((n) => [n]), ['Athlétisme › Acrobaties']],
        'Mentor',
      ),
      t('Tel l’hydre', 'Passive', '-', 'L’hydre est considérée comme passive', [
        ['Tétracéphale'],
      ]),
      t(
        'Résilience de l’hydre',
        'Passive',
        'Coup reçu',
        'L’initiative reste au statu quo pour le tour suivant',
        [['Tétracéphale']],
      ),
      t(
        'Gueules de l’hydre',
        'Enchaînement',
        'Masque de l’hydre – Courroux de l’hydre',
        'Dégâts de marge quadruplés sur le Courroux',
        [['Tétracéphale'], ['Masque de l’Hydre'], ['Courroux de l’Hydre']],
      ),
    ],
  },
  {
    type: 'MARTIAL',
    category: 'Angle',
    skills: [
      tier('BASE', 'Fonctions', ANGLE_1, [
        ...all('Génériques à deux mains', TWO_HANDED),
        ['Érudition › -'],
      ]),
      t(
        'Fonction simple',
        'Offensive',
        '-',
        'Toutes les cibles à portée de l’attaque sont concernées par elle, chacune exécutant son jet de défense si elle le peut et souhaite s’y opposer. Une défense réussie avec double avantage de la part de l’une des cibles met fin à la fonction',
        [['Fonctions']],
      ),
      t(
        'Fonction en escalier',
        'Parade',
        '-',
        'La parade est effective pour toute action hostile envisagée contre le personnage à ce tour. Un coup porté met fin à la fonction',
        [['Fonctions']],
      ),
      t('Droite', 'Offensive', 'Avantage', 'Débordement', [['Fonctions']]),
      tier(
        'PRINCIPLE',
        'Figures',
        ANGLE_2,
        [...ANGLE_1.map((n) => [n]), ['Érudition › Lois']],
        'Mentor',
      ),
      t(
        'Bissectrice',
        'Parade',
        'Cible d’attaques multiples - Echec adverse',
        'Une parade supplémentaire accordée par marge de réussite à la parade, chaque adversaire échouant son action privant le suivant d’une marge',
        [['Figures']],
      ),
      t(
        'Hypoténuse',
        'Offensive brutale',
        'Avantage - une ou plusieurs esquives adverses',
        'Un adversaire supplémentaire touché par marge de réussite au coup, chaque adversaire l’esquivant augmentant le coup d’une marge pour le suivant, non-cumulable',
        [['Figures']],
      ),
      t(
        'Angle prime',
        'Offensive',
        'Droite exécutée au tour précédent',
        'Débordement et dégâts de marge doublés',
        [['Figures']],
      ),
      tier(
        'MASTERY',
        'Angles',
        ANGLE_3,
        [...ANGLE_2.map((n) => [n]), ['Érudition › Maths']],
        'Mentor',
      ),
      t(
        'Trame',
        'Passive',
        '-',
        'Les fonctions simples et en escalier ne sont plus interruptibles',
        [['Angles']],
      ),
      t(
        'Moisson',
        'Passive',
        'Réussite critique',
        'Le personnage ajoute son impact à ses dégâts',
        [['Angles']],
      ),
      t(
        'Triangle',
        'Offensive',
        'Angle prime exécuté au tour précédent',
        'Double débordement et dégâts de marge doublés',
        [['Angles']],
      ),
    ],
  },
  {
    type: 'MARTIAL',
    category: 'Seule Vraie Voie',
    skills: [
      tier(
        'BASE',
        'L’Avantage',
        WAY_1,
        [],
        'Trois bases martiales différentes et au moins un principe pour chacune',
      ),
      t(
        'Mort aux grands',
        'Offensive',
        'Adversaire d’une taille au moins double',
        'Chaque coup porté compte comme un jet d’escalade réussi avec une marge',
        [['L’Avantage']],
      ),
      t(
        'Dompter Scolerve',
        'Offensive',
        'Réussite critique ou double avantage, armure adverse naturelle',
        'Protection adverse ignorée',
        [['L’Avantage']],
      ),
      t(
        'Roi de la butte',
        'Tir - Salve',
        'Surplomb par rapport à l’adversaire',
        'Tout tir porté impose un jet d’agilité adverse pour ne pas tomber',
        [['L’Avantage']],
      ),
      tier(
        'PRINCIPLE',
        'L’Imprévu',
        WAY_2,
        WAY_1.map((n) => [n]),
        'Toutes les techniques d’armes des trois bases d’armes choisies ; Mentor',
      ),
      t(
        'Insaisissable',
        'Esquive',
        'Adversaire d’une taille au moins double',
        'Jet adverse privé d’une marge',
        [['L’Imprévu']],
      ),
      t(
        'Vraie volte',
        'Esquive',
        'Aucune reprise d’initiative, aucune action multiple à ce tour',
        'Applicable à toute offensive adverse dans le tour',
        [['L’Imprévu']],
      ),
      t(
        'Dîme',
        'Enchaînement',
        'Insaisissable - Dompter Scolerve',
        'Le coup final inflige hémorragie 1 par niveau d’avantage',
        [['L’Imprévu'], ['Insaisissable'], ['Dompter Scolerve']],
      ),
      tier(
        'MASTERY',
        'La Suprématie',
        WAY_3,
        WAY_2.map((n) => [n]),
        'Naguère’s blues ; Mentor',
      ),
      t(
        'Barrière incolore',
        'Parade',
        'Dépense d’un point de Maï',
        'Une parade supplémentaire accordée par marge de réussite à la parade, efficace contre les laâmes',
        [['La Suprématie']],
      ),
      t(
        'Tel Fauchair',
        'Offensive',
        'Blessure auto-infligée d’un point de vie',
        'Coup simple supplémentaire accordé',
        [['La Suprématie']],
      ),
      t(
        'Prince du Glas',
        'Passive',
        'Blessure infligée à l’adversaire',
        'Coup simple supplémentaire non-cumulatif accordé',
        [['La Suprématie']],
      ),
    ],
  },
  {
    type: 'MARTIAL',
    category: 'Carcan',
    skills: [
      tier(
        'BASE',
        'Première ligne',
        YOKE_1,
        [['Artisanat › -']],
        'Avoir porté une armure intégrale jusqu’à ce qu’elle soit définitivement brisée',
      ),
      t(
        'Posture lourde',
        'Passive',
        'Port d’armure intégrale',
        'Le coup brutal utilise Force/Vigueur et la parade Vigueur/Force',
        [['Première ligne']],
      ),
      t(
        'Goût du risque',
        'Passive',
        'Port d’armure intégrale',
        'Lorsque sa protection d’armure tombe à la moitié de son total, le personnage gagne +1 à l’initiative, et +2 lorsque qu’elle tombe à 0',
        [['Première ligne']],
      ),
      t(
        'Charge',
        'Offensive brutale',
        'Engagement avec un tour d’élan',
        'Pour chaque 10% d’encombrement du personnage, il ajoute +1 aux dégâts de marge du coup',
        [['Première ligne']],
      ),
      tier(
        'PRINCIPLE',
        'Défenseur',
        YOKE_2,
        [
          ['Première ligne'],
          ['Artisanat › Bricolage'],
          ...SHIELDS.filter((n) => n !== 'Manteau').map((n) => [
            `Boucliers › ${n}`,
          ]),
          ['Génériques à deux mains › Manteau'],
        ],
        'Mentor',
      ),
      t(
        'Marche forcée',
        'Parade au bouclier',
        'Offensive adverse réussie ou échouée',
        'Parade ou coup brutal sans dégâts de force/marge',
        [['Défenseur']],
      ),
      t(
        'Taquet',
        'Parade passive au bouclier',
        'Réussite critique ou double avantage',
        'À moins de dépenser un point d’équilibre, l’adversaire doit répliquer au tour suivant',
        [['Défenseur']],
      ),
      t(
        'Blasé',
        'Parade au bouclier',
        'Offensive ou technique adverse identique au tour précédent',
        'Marge supérieure accordée',
        [['Défenseur']],
      ),
      tier(
        'MASTERY',
        'Égide',
        YOKE_3,
        [['Défenseur'], ['Artisanat › Rafistolage']],
        'Être un peu mort au moins une fois ; Mentor',
      ),
      t(
        'Dernier recours',
        'Parade passive',
        'Consomme l’action réflexe',
        'Consomme la moitié de la solidité de l’armure pour remonter de moitié sa protection',
        [['Égide']],
      ),
      t(
        'Obstiné',
        'Passive',
        'Port d’armure intégrale',
        'Choc/mise à terre impossible sans critique naturel',
        [['Égide']],
      ),
      t(
        'Pour la Cause',
        'Passive',
        'Consomme l’action réflexe',
        'Le personnage peut recevoir un, et un seul coup à la place d’un allié proche ayant échoué une action défensive à ce tour',
        [['Égide']],
      ),
    ],
  },
  {
    // Image fournie par le MJ, sans art martial de rattachement.
    type: 'MARTIAL',
    category: 'Néant',
    skills: [
      {
        ...t(
          'La Main Noire',
          'Passive',
          'Don de santé pour activer',
          'Main de néant préhensile et mobile, qui croît à chaque activation',
        ),
        requirement: 'Art martial à préciser par le MJ',
      },
      {
        ...t(
          'Faille',
          'Coup brutal ou subtil',
          'Échec naturel ou avantage adverse en défense',
          'Le mouvement ouvre une faille de néant derrière lui',
        ),
        requirement: 'Art martial à préciser par le MJ',
      },
      {
        ...t(
          'Le Baiser du Chaos',
          'Parade',
          'Coup offert à l’adversaire',
          'Coup de néant miroir',
        ),
        requirement: 'Art martial à préciser par le MJ',
      },
    ],
  },
];
