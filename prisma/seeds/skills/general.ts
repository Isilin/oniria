import type { CategorySeed } from './catalog';

/** Compétences générales (document « Compétences générales » du MJ). */
export const GENERAL_SKILLS: CategorySeed[] = [
  {
    type: 'GENERAL',
    category: 'Art',
    skills: [
      { degree: 'BASE', name: 'Graphisme' },
      { degree: 'PRINCIPLE', name: 'Peinture', requires: [['Graphisme']] },
      {
        degree: 'MASTERY',
        name: 'Œuvre [Peinture]',
        requires: [['Peinture']],
        description:
          'Chaque œuvre dont le personnage acquiert la maîtrise peut désormais voir sa qualité augmenter au-delà de 60, selon les efforts qu’y investit le personnage.',
      },
      { degree: 'PRINCIPLE', name: 'Sculpture', requires: [['Graphisme']] },
      {
        degree: 'MASTERY',
        name: 'Œuvre [Sculpture]',
        requires: [['Sculpture']],
        description:
          'Chaque œuvre dont le personnage acquiert la maîtrise peut désormais voir sa qualité augmenter au-delà de 60, selon les efforts qu’y investit le personnage.',
      },
      { degree: 'BASE', name: 'Musique' },
      { degree: 'PRINCIPLE', name: 'Instrument', requires: [['Musique']] },
      {
        degree: 'MASTERY',
        name: 'Œuvre [Instrument]',
        requires: [['Instrument']],
        description:
          'Chaque œuvre dont le personnage acquiert la maîtrise peut désormais voir sa qualité augmenter au-delà de 60, selon les efforts qu’y investit le personnage.',
      },
      { degree: 'BASE', name: 'Danse' },
      { degree: 'PRINCIPLE', name: 'Registre [Danse]', requires: [['Danse']] },
      {
        degree: 'MASTERY',
        name: 'Œuvre [Danse]',
        requires: [['Registre [Danse]']],
        description:
          'Chaque œuvre dont le personnage acquiert la maîtrise peut désormais voir sa qualité augmenter au-delà de 60, selon les efforts qu’y investit le personnage.',
      },
      { degree: 'BASE', name: 'Théâtre' },
      {
        degree: 'PRINCIPLE',
        name: 'Registre [Théâtre]',
        requires: [['Théâtre']],
      },
      {
        degree: 'MASTERY',
        name: 'Œuvre [Théâtre]',
        requires: [['Registre [Théâtre]']],
        description:
          'Chaque œuvre dont le personnage acquiert la maîtrise peut désormais voir sa qualité augmenter au-delà de 60, selon les efforts qu’y investit le personnage.',
      },
      { degree: 'BASE', name: 'Cirque' },
      { degree: 'PRINCIPLE', name: 'Jonglerie', requires: [['Cirque']] },
      { degree: 'PRINCIPLE', name: 'Mime', requires: [['Cirque']] },
    ],
  },
  {
    type: 'GENERAL',
    category: 'Artisanat',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Bricolage', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Rafistolage',
        requires: [['Bricolage']],
        description:
          'Tant qu’il dispose des éléments nécessaires à la vague compréhension du mécanisme de l’engin, le personnage a toujours droit à un jet pour tenter de le remettre en état de marche. Evidemment, moins il le comprend, plus sa Mr devra être élevée.',
      },
      { degree: 'PRINCIPLE', name: 'Forge', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Œuvre [Forge]',
        requires: [['Forge']],
        description:
          'Chaque œuvre dont le personnage acquiert la maîtrise peut désormais voir sa qualité augmenter au-delà de 60, selon les efforts qu’y investit le personnage.',
      },
      { degree: 'MASTERY', name: 'Alliages', requires: [['Forge']] },
      { degree: 'MASTERY', name: 'Verrerie', requires: [['Forge']] },
      { degree: 'PRINCIPLE', name: 'Maçonnerie', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Œuvre [Maçonnerie]',
        requires: [['Maçonnerie']],
        description:
          'Chaque œuvre dont le personnage acquiert la maîtrise peut désormais voir sa qualité augmenter au-delà de 60, selon les efforts qu’y investit le personnage.',
      },
      { degree: 'MASTERY', name: 'Orfèvrerie', requires: [['Maçonnerie']] },
      { degree: 'PRINCIPLE', name: 'Tannerie', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Œuvre [Tannerie]',
        requires: [['Tannerie']],
        description:
          'Chaque œuvre dont le personnage acquiert la maîtrise peut désormais voir sa qualité augmenter au-delà de 60, selon les efforts qu’y investit le personnage.',
      },
      { degree: 'PRINCIPLE', name: 'Tissage', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Œuvre [Tissage]',
        requires: [['Tissage']],
        description:
          'Chaque œuvre dont le personnage acquiert la maîtrise peut désormais voir sa qualité augmenter au-delà de 60, selon les efforts qu’y investit le personnage.',
      },
      { degree: 'MASTERY', name: 'Pigments', requires: [['Tissage']] },
      { degree: 'PRINCIPLE', name: 'Travail du bois', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Œuvre [Bois]',
        requires: [['Travail du bois']],
        description:
          'Chaque œuvre dont le personnage acquiert la maîtrise peut désormais voir sa qualité augmenter au-delà de 60, selon les efforts qu’y investit le personnage.',
      },
      { degree: 'MASTERY', name: 'Vernis', requires: [['Travail du bois']] },
    ],
  },
  {
    type: 'GENERAL',
    category: 'Assassinat',
    skills: [
      { degree: 'BASE', name: 'Corps à corps' },
      {
        degree: 'PRINCIPLE',
        name: 'Mains nues',
        requires: [['Corps à corps']],
      },
      {
        degree: 'MASTERY',
        name: 'Coup mortel',
        requires: [['Mains nues']],
        description:
          'Comme avec les armes de type poignard ou dague, le personnage sait tuer à mains nues, si tant est qu’il ait une opportunité de le faire. Aussi, tout jet de résistance à ses coups mortels devra, pour être effectif, obtenir au moins un NmR de plus.',
      },
      { degree: 'PRINCIPLE', name: 'Arme', requires: [['Corps à corps']] },
      {
        degree: 'MASTERY',
        name: 'Point faible',
        requires: [['Arme']],
        description:
          'Les protections adverses ne sont plus prises en compte pour résister au jet de coup mortel, tant que l’assassin peut y déterminer une faille.',
      },
      { degree: 'BASE', name: 'Poisons' },
      {
        degree: 'PRINCIPLE',
        name: 'Poisons : Fabrication',
        requires: [['Poisons']],
      },
      {
        degree: 'MASTERY',
        name: 'Poisons : Rares',
        requires: [['Poisons : Fabrication']],
      },
    ],
  },
  {
    type: 'GENERAL',
    category: 'Athlétisme',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Course', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Endurance',
        requires: [['Course']],
        description:
          'Tant qu’il contrôle son rythme de course, le personnage ne s’épuise pas plus vite ainsi qu’en marchant d’un bon pas. Tous les malus reportés aux jets mesurant son effort sont divisés par deux.',
      },
      { degree: 'PRINCIPLE', name: 'Natation', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Apnée',
        requires: [['Natation']],
        description:
          'Tant qu’il contrôle ses réserves d’air, le personnage divise par deux tous les malus reçus aux jets successifs pour ne pas respirer - ou s’évanouir.',
      },
      { degree: 'PRINCIPLE', name: 'Saut', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Acrobaties',
        requires: [['Saut']],
        description:
          'Toutes les manœuvres acrobatiques tentées par le personnage voient leur Mr minimum requise diminuée d’un rang.',
      },
      { degree: 'PRINCIPLE', name: 'Grimpe', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Escalade',
        requires: [['Grimpe']],
        description:
          'Toutes les manœuvres d’escalade entreprises par le personnage voient leur Mr minimum requise diminuée d’un rang.',
      },
    ],
  },
  {
    type: 'GENERAL',
    category: 'Conduite',
    skills: [
      { degree: 'BASE', name: 'Équitation' },
      { degree: 'PRINCIPLE', name: 'Terrestre', requires: [['Équitation']] },
      {
        degree: 'MASTERY',
        name: 'Combat monté',
        requires: [['Terrestre']],
        description:
          'Le personnage peut faire usage de techniques dans le cadre de ces situations.',
      },
      { degree: 'PRINCIPLE', name: 'Aviaire', requires: [['Équitation']] },
      {
        degree: 'MASTERY',
        name: 'Combat aérien',
        requires: [['Aviaire']],
        description:
          'Le personnage peut faire usage de techniques dans le cadre de ces situations.',
      },
      { degree: 'PRINCIPLE', name: 'Aquatique', requires: [['Équitation']] },
      {
        degree: 'MASTERY',
        name: 'Combat sous-marin',
        requires: [['Aquatique']],
        description:
          'Le personnage peut faire usage de techniques dans le cadre de ces situations.',
      },
      {
        degree: 'MASTERY',
        name: 'Tir monté',
        requires: [['Terrestre', 'Aviaire', 'Aquatique']],
        description:
          'Le personnage peut faire usage de techniques dans le cadre de ces situations.',
      },
      { degree: 'BASE', name: 'Navigation' },
      {
        degree: 'PRINCIPLE',
        name: 'Technologie [Navigation]',
        requires: [['Navigation']],
      },
      {
        degree: 'MASTERY',
        name: 'Maritime & fluviale',
        requires: [['Technologie [Navigation]']],
        description:
          'Le personnage ne peut désormais plus s’égarer, en situation neutre, que sur une Ensaï. Tout jet de rencontre malencontreux peut désormais être relancé si le personnage réussit un jet avec une Mr suffisante, à la discrétion du maître de jeu.',
      },
      {
        degree: 'MASTERY',
        name: 'Spatiale',
        requires: [['Technologie [Navigation]']],
        description:
          'Le personnage ne peut désormais plus s’égarer, en situation neutre, que sur une Ensaï. Tout jet de rencontre malencontreux peut désormais être relancé si le personnage réussit un jet avec une Mr suffisante, à la discrétion du maître de jeu.',
      },
      { degree: 'BASE', name: 'Pilotage' },
      {
        degree: 'PRINCIPLE',
        name: 'Technologie [Pilotage]',
        requires: [['Pilotage']],
      },
      {
        degree: 'MASTERY',
        name: 'Aéronavale',
        requires: [['Technologie [Pilotage]']],
        description:
          'En réussissant un jet avec une Mr suffisante, à la discrétion du maître de jeu et selon le type de technologie rencontré, le personnage peut tenter de comprendre intuitivement le fonctionnement grossier de tout appareil ou véhicule du type qu’il maîtrise.',
      },
      {
        degree: 'MASTERY',
        name: 'Astronautique',
        requires: [['Technologie [Pilotage]']],
        description:
          'En réussissant un jet avec une Mr suffisante, à la discrétion du maître de jeu et selon le type de technologie rencontré, le personnage peut tenter de comprendre intuitivement le fonctionnement grossier de tout appareil ou véhicule du type qu’il maîtrise.',
      },
      {
        degree: 'MASTERY',
        name: 'Terrestre [Pilotage]',
        requires: [['Technologie [Pilotage]']],
        description:
          'En réussissant un jet avec une Mr suffisante, à la discrétion du maître de jeu et selon le type de technologie rencontré, le personnage peut tenter de comprendre intuitivement le fonctionnement grossier de tout appareil ou véhicule du type qu’il maîtrise.',
      },
    ],
  },
  {
    type: 'GENERAL',
    category: 'Éloquence',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Tromperie', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Bluff',
        requires: [['Tromperie']],
        description:
          'Les situations où le personnage tente de mentir à un tiers peuvent désormais se résoudre autrement que par un jet. A la place et si il le souhaite, le joueur cache un d10 et annonce un nombre. Le maître du jeu doit déterminer s’il bluffe. S’il n’y parvient pas, le mensonge passe.',
      },
      { degree: 'PRINCIPLE', name: 'Persuasion', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Discours',
        requires: [['Persuasion']],
        description:
          'Toute réussite critique sous ces maîtrises entraîne désormais un gain de renom automatique et immédiat. Entre autres conséquences.',
      },
      { degree: 'PRINCIPLE', name: 'Séduction', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Courtise',
        requires: [['Séduction']],
        description:
          'Toute réussite critique sous ces maîtrises entraîne désormais un gain de renom automatique et immédiat. Entre autres conséquences.',
      },
      { degree: 'PRINCIPLE', name: 'Intimidation', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Coercition',
        requires: [['Intimidation']],
        description:
          'Toute réussite critique sous ces maîtrises entraîne désormais un gain de renom automatique et immédiat. Entre autres conséquences.',
      },
    ],
  },
  {
    type: 'GENERAL',
    category: 'Érudition',
    skills: [
      { degree: 'BASE', name: '-' },
      {
        degree: 'PRINCIPLE',
        name: 'Lois',
        requires: [['-']],
        description:
          'Le personnage est désormais instruit dans les arcanes de ces connaissances respectives, et plus en tant qu’amateur. Libre à lui de compter sur le maître de jeu pour lui fournir les informations qu’il est censé parfaitement connaître.',
      },
      { degree: 'MASTERY', name: 'Âmée', requires: [['Lois']] },
      { degree: 'MASTERY', name: 'Biologie', requires: [['Lois']] },
      { degree: 'MASTERY', name: 'Chimie', requires: [['Lois']] },
      { degree: 'MASTERY', name: 'Corpus', requires: [['Lois']] },
      { degree: 'MASTERY', name: 'Cosmologie', requires: [['Lois']] },
      { degree: 'MASTERY', name: 'Maths', requires: [['Lois']] },
      { degree: 'MASTERY', name: 'Physique', requires: [['Lois']] },
      { degree: 'MASTERY', name: 'Spyrée', requires: [['Lois']] },
      {
        degree: 'PRINCIPLE',
        name: 'Peuple',
        requires: [['-']],
        description:
          'Le personnage est désormais instruit dans les arcanes de ces connaissances respectives, et plus en tant qu’amateur. Libre à lui de compter sur le maître de jeu pour lui fournir les informations qu’il est censé parfaitement connaître.',
      },
      { degree: 'MASTERY', name: 'Culture', requires: [['Peuple']] },
      { degree: 'MASTERY', name: 'Histoire', requires: [['Peuple']] },
      { degree: 'MASTERY', name: 'Technologie', requires: [['Peuple']] },
      {
        degree: 'PRINCIPLE',
        name: 'Monde',
        requires: [['-']],
        description:
          'Le personnage est désormais instruit dans les arcanes de ces connaissances respectives, et plus en tant qu’amateur. Libre à lui de compter sur le maître de jeu pour lui fournir les informations qu’il est censé parfaitement connaître.',
      },
      { degree: 'MASTERY', name: 'Géographie', requires: [['Monde']] },
      { degree: 'MASTERY', name: 'Écosystème', requires: [['Monde']] },
      { degree: 'MASTERY', name: 'Mythes & Légendes', requires: [['Monde']] },
    ],
  },
  {
    type: 'GENERAL',
    category: 'Furtivité',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Mouvement', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Course',
        requires: [['Mouvement']],
        description:
          'Le personnage sait se déplacer rapidement sans voir son jet de discrétion écoper d’un malus.',
      },
      { degree: 'PRINCIPLE', name: 'Bruit', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Leurres',
        requires: [['Bruit']],
        description:
          'Tant qu’il dispose d’un bruit pour couvrir le sien, le personnage peut remplacer ses jets de discrétion par tromperie (Et éviter ainsi les malus d’encombrement liés).',
      },
      { degree: 'PRINCIPLE', name: 'Décor', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Disparition',
        requires: [['Décor']],
        description:
          'Tant qu’il dispose d’un élément du décor apte à le masquer entièrement, ne serait-ce qu’un instant, et sur un jet de discrétion en opposition réussi, le personnage peut forcer quiconque l’observait à le perdre de vue.',
      },
      { degree: 'PRINCIPLE', name: 'Apparence', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Contrefaçon',
        requires: [['Apparence']],
        description:
          'Avec de la préparation, le personnage peut accumuler de la Mr qui lui sera ajoutée lors de ses jets de tromperie/discrétion, une fois en situation. Attitude, voix, matériel, cela peut s’appliquer à peu près à n’importe quoi.',
      },
    ],
  },
  {
    type: 'GENERAL',
    category: 'Larcin',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Escamotage', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Tire-laine',
        requires: [['Escamotage']],
        description:
          'Lorsqu’il cible une victime distraite ou occupée, le personnage ajoute désormais un NmR à ses jets de larcin. Il maîtrise l’art précieux de l’instant opportun.',
      },
      { degree: 'PRINCIPLE', name: 'Crochetage', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Passe-partout',
        requires: [['Crochetage']],
        description:
          'Outils de crochetage ou pièges, selon, le personnage sait désormais les improviser à partir de peu de choses. Il est assez expert dans ces arts pour ne plus avoir besoin d’outils forcément adaptés.',
      },
      { degree: 'PRINCIPLE', name: 'Pièges', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Chausse-trappes',
        requires: [['Pièges']],
        description:
          'Outils de crochetage ou pièges, selon, le personnage sait désormais les improviser à partir de peu de choses. Il est assez expert dans ces arts pour ne plus avoir besoin d’outils forcément adaptés.',
      },
    ],
  },
  {
    type: 'GENERAL',
    category: 'Médecine',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Premiers soins', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Chirurgie',
        requires: [['Premiers soins']],
        description:
          'Dans un cas comme dans l’autre, s’y frotter sans un enseignement solide au préalable finira très mal.',
      },
      { degree: 'PRINCIPLE', name: 'Maladies', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Remèdes',
        requires: [['Maladies']],
        description:
          'Dans un cas comme dans l’autre, s’y frotter sans un enseignement solide au préalable finira très mal.',
      },
    ],
  },
  {
    type: 'GENERAL',
    category: 'Observation',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Recherche', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Intuitions',
        requires: [['Recherche']],
        description:
          'Entre autres effets sympathiques, le personnage diminue d’un NmR la Mr requise pour trouver quelque chose, lors d’une recherche.',
      },
      { degree: 'PRINCIPLE', name: 'Vigilance', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Sixième sens',
        requires: [['Vigilance']],
        description:
          'Entre autres effets sympathiques, le personnage obtient forcément une réussite simple à tout jet pratiqué en secret par le maître de jeu pour définir s’il se sent menacé (Cela ne prend aucunement en compte le fait de définir ladite menace).',
      },
      {
        degree: 'MASTERY',
        name: 'Mysticisme',
        requires: [['Vigilance']],
        description:
          'Le personnage peut, sur un jet réussi, réussir à deviner les altérations subtiles de la réalité, de manière intuitive et selon la Mr obtenue. Il ne pourra néanmoins jamais obtenir davantage ainsi que l\'impression qu\'il se passe "un truc mystique".',
      },
    ],
  },
  {
    type: 'GENERAL',
    category: 'Survie',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Orientation', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Repères',
        requires: [['Orientation']],
        description:
          'S’il est déjà passé une fois par là en pleine possession de ses sens, le personnage saura y retourner.',
      },
      { degree: 'PRINCIPLE', name: 'Subsistance', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Pistage',
        requires: [['Subsistance']],
        description:
          'Sans cette maîtrise, un taureau dans les hautes herbes peut-être, les six loups qui le pistent également, non.',
      },
    ],
  },
];
