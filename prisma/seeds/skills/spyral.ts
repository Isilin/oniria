import type { CategorySeed } from './catalog';

/** Compétences spyrales (document « Compétences spyrales » du MJ). */
export const SPYRAL_SKILLS: CategorySeed[] = [
  {
    type: 'SPYRAL',
    category: 'Focalisation',
    skills: [
      { degree: 'BASE', name: 'Éléments' },
      { degree: 'BASE', name: 'Concepts' },
      { degree: 'BASE', name: 'Lois' },
      {
        degree: 'PRINCIPLE',
        name: 'Percevoir',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Accepter',
        requires: [['Percevoir']],
        description:
          'Le focan s’immunise instinctivement à son propre potentiel. Inconsciemment, il le manipule toujours suffisamment pour ne plus jamais risquer de se blesser avec. C’est pour lui un nouveau sens permanent aussi présent et sûr que les cinq premiers. Il fait désormais part intégrante de lui.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Invoquer',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Suinter',
        requires: [['Invoquer']],
        description:
          'Le focan sait décaler, temporiser l’activation d’un focus. Celui-ci ne prend pas effet à l’instant où il le focalise, mais dans un tour suivant à son choix dans la limite de son impulsion.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Bannir',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Égaliser',
        requires: [['Bannir']],
        description:
          'Le focan a appris comment équilibrer son rapport à la réalité qu’il déforme. Il tord ses matrices pour y propager des échos de ses effets passés, parvenant à stocker les Saï et Ensaï qu’il peut faire pour qu’elles s’y annulent. Il n’en retire par là aucun des avantages habituels. S’il accumule plus d’une Ensaï, chacune après la première lui demande de réussir un jet d’entendement pur, au risque de provoquer une réaction en chaîne. Les Saï peuvent être accumulées sans risque.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Diriger',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Pulser',
        requires: [['Diriger']],
        description:
          'Le focan a acquis assez d’expérience au combat rapproché pour parvenir à y exploiter sa réaction instinctive à une menace directe via son potentiel. Si son impulsion est au moins égale à l’initiative d’un adversaire, il peut au prix d’un point d’équilibre employer un focus de façon strictement défensive.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Modeler',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Structurer',
        requires: [['Modeler']],
        description:
          'Le focan peut désormais créer des compilations d’effets différents, capable d’en ajouter un supplémentaire par tour où il maintient sa focalisation, y compris via différents potentiels, dans la limite de sa conduction et tant que les effets gardent une concordance entre eux. Un échec lors d’un tour de focalisation met fin à la structure dans son ensemble.',
      },
    ],
  },
  {
    type: 'SPYRAL',
    category: 'Incantation',
    skills: [
      { degree: 'BASE', name: 'Éléments' },
      { degree: 'BASE', name: 'Concepts' },
      { degree: 'BASE', name: 'Lois' },
      {
        degree: 'PRINCIPLE',
        name: 'Percevoir',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Enchaîner',
        requires: [['Percevoir']],
        description:
          'Le sorcier devient une véritable batterie à sortilèges. Une fois son premier sortilège lancé, la limite de trois tours d’incantation minimum pour tout nouveau sortilège passe à deux. En cas d’échec au lancement d’un sortilège, il peut dépenser un point d’équilibre pour ne pas perdre toute son incantation.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Invoquer',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Libérer',
        requires: [['Invoquer']],
        description:
          'Le sorcier sait lancer ses sortilèges à l’envers. Au prix de la moitié de son équilibre, il libère son incantation et en déclenche l’effet au premier tour. La vague de magie qu’il déverse laisse son esprit égaré dans son potentiel durant les tours d’incantation normalement nécessaires ensuite, où il ne peut agir et ne perçoit plus qu’à travers le Miroir.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Bannir',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Retenir',
        requires: [['Bannir']],
        description:
          'Le sorcier a appris à garder ses sortilèges sous le coude. Lorsqu’il achève une incantation, il sait en retenir l’activation par devers-lui pour la relâcher quand il le souhaite dans une limite fixée par son impulsion.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Diriger',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Compiler',
        requires: [['Diriger']],
        description:
          'Le sorcier parvient désormais à créer des sortilèges combinant plusieurs effets, y compris par plusieurs de ses potentiels. Chaque effet supplémentaire compris dans le sortilège ajoute un minimum de deux tours/minutes d’incantation supplémentaire, un seul si les différents effets sont en parfaite synergie.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Modeler',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Tisser',
        requires: [['Modeler']],
        description:
          'Le sorcier a appris à contrôler les effets de ses sortilèges une fois lancés, tant qu’il poursuit son incantation. Il ne peut simplement pas en ajouter de nouveaux.',
      },
    ],
  },
  {
    type: 'SPYRAL',
    category: 'Ritualisation',
    skills: [
      { degree: 'BASE', name: 'Éléments' },
      { degree: 'BASE', name: 'Concepts' },
      { degree: 'BASE', name: 'Lois' },
      {
        degree: 'PRINCIPLE',
        name: 'Nécessité',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Sacrifier',
        requires: [['Nécessité']],
        description:
          'Le rituel est une magie du besoin, qui s’affaiblit sans nécessité réelle et concrète. A force, le ritualiste avisé découvre qu’il lui est possible de compenser ce manque de besoin direct et précis par un sacrifice, une oblation aux puissances qu‘il conjure. Quoi qu’il fasse pour marquer ce sacrifice, sa valeur est soit représentée par la valeur qu’il accorde lui à ce qu’il sacrifie, soit celle que le monde y accorde. Il est évident que la seconde sera toujours plus forte que la première dans la plupart des cas... Mais seulement dans la plupart des cas. Pour chaque sacrifice approprié, le ritualiste repousse d’un rang la limite imposée par le maître de jeu aux marges de réussite de tous les principes du rituel.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Destination',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Imprégner',
        requires: [['Destination']],
        description:
          'La plus grande faiblesse du ritualiste réside en son impuissance face à l’inattendu. Sa magie est par essence situationnelle et sans une préparation adéquate et en possession de tous les facteurs liés à l’usage de ce qu’il prépare, il ne peut rien. L’imprégnation a été développée dans l’idée même de compenser cette faille. Grâce à elle, le ritualiste imprègne un objet, un lieu ou un être de l’effet d’un rituel, sans le lui faire subir, mais en le chargeant d’une nouvelle propriété temporaire.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Formulation',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Conditionner',
        requires: [['Formulation']],
        description:
          'Le ritualiste pouvant conditionner son rituel accède à une foule de possibilités, sachant dans sa formulation de ce dernier comment inclure des conditions ou commandes de déclenchement, d’arrêt, de direction ou de modulation définies lors de la ritualisation.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Objet',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Unifier',
        requires: [['Objet']],
        description:
          'Le ritualiste sait désormais s‘entourer efficacement. Il peut s‘adjoindre des officiants qui participeront de façon active au rituel. Pour chaque NmR obtenu par un acolyte, le ritualiste ajoute un point à sa Mr finale.',
      },
      {
        degree: 'PRINCIPLE',
        name: 'Subtilité',
        requires: [['Éléments', 'Concepts', 'Lois']],
      },
      {
        degree: 'MASTERY',
        name: 'Enchanter',
        requires: [['Subtilité']],
        description:
          'Parmi les applications infinies du rituel existe un art prisé et rare, qui est considéré par nombre de ritualistes comme l’apogée de leur discipline: l’enchantement. Bien au-delà des possibilités accordées par l’imprégnation, un rituel d’enchantement infuse un objet de magie. L’enchanteur, à travers sa formulation, va investir un peu de son être, un fragment de sa maï pour fixer dans l’objet choisi un potentiel pouvoir et lui donner une forme. Plus l’enchantement est fort, plus la formulation appropriée, plus le réceptacle choisi avec soin et plus le coût pourra être grand, permettant ainsi d’obtenir un pouvoir plus vaste, plus intense ou plus long. Résumer davantage les mille et une variations et conditions possibles à cet art en quelques lignes serait impossible, aussi il revient au maître de jeu et au joueur de préparer tels rituels avec grand soin.',
      },
    ],
  },
  {
    type: 'SPYRAL',
    category: 'Manifestations',
    skills: [
      { degree: 'BASE', name: 'Éléments' },
      { degree: 'PRINCIPLE', name: 'Chimères', requires: [['Éléments']] },
      {
        degree: 'MASTERY',
        name: 'Chimère portée',
        requires: [['Chimères']],
        description:
          'Chimériser son potentiel consiste à l’extraire de soi vers le monde. Le spyre n’altère plus le réel via sa pensée, il donne à celle-ci une forme matérielle pour ce faire. Porter sa chimère consiste à lui donner une forme d’arme, d’armure ou tout autre objet en rapport avec le potentiel chimérisé. Les caractères et qualité de l’objet ainsi manifesté dépendent évidemment de ceux du spyre, du niveau du potentiel, de la forme de la chimère et de sa nature.',
      },
      {
        degree: 'MASTERY',
        name: 'Chimère incarnée',
        requires: [['Chimères']],
        description:
          'Plutôt que de manifester sa chimère sous une forme que le spyre puisse utiliser, il lui donne cette fois une apparence autonome, celle d’une entité ou d’un être à part entière. De cette façon, la chimère est libre d’agir, d’attaquer ou de défendre comme un familier contrôlé par le spyre, dont les caractères et capacités dépendent évidemment de ceux du spyre, du niveau du potentiel, de la forme de la chimère et de sa nature.',
      },
      { degree: 'BASE', name: 'Concepts' },
      { degree: 'PRINCIPLE', name: 'Pactes', requires: [['Concepts']] },
      {
        degree: 'MASTERY',
        name: "Pacte d'absorption",
        requires: [['Pactes']],
        description:
          'Si l’on considère les spyréales de façon un peu simpliste, ces dernières peuvent être vues comme des potentiels libres et individuels, des esprits primordiaux nés des échos de la magie sur le monde. Les spyres l’ont bien compris, et certains ont développé des moyens d’user de ces dernières pour faire croître leur pouvoir propre. Le pacte d’absorption permet au spyre qui le manifeste par le biais d’un rituel de forcer une spyréale à quitter sa forme matérielle pour se nicher en lui. Il en tire, selon la puissance de la spyréale absorbée de la sorte ainsi que la sienne, tout comme la qualité du pacte établi, un potentiel qu’il ignorait, un accroissement du sien propre ou un gain relatif d’esprit, cette dernière opportunité comportant néanmoins quelques risques.',
      },
      {
        degree: 'MASTERY',
        name: 'Pacte de domination',
        requires: [['Pactes']],
        description:
          'Au lieu de traiter une spyréale qu’il a pactisé comme une batterie à magie, certains spyres choisissent d’en faire des extensions d’eux-mêmes. Ils projettent à travers un rituel approprié une part de leur conscience à travers la créature, la possédant de la sorte et pouvant ainsi en user à leur guise, uniquement limités en cela par l’écart d’esprit et de potentiels existant entre eux et les spyréales qu’ils dominent.',
      },
      { degree: 'BASE', name: 'Lois' },
      { degree: 'PRINCIPLE', name: 'Nexus', requires: [['Lois']] },
      {
        degree: 'MASTERY',
        name: 'Porte du Nexus',
        requires: [['Nexus']],
        description:
          'Si l’affrontement de plusieurs spyres donne une matrice conflictuelle, chacun luttant pour imposer sa version de la réalité dans la zone, dans laquelle les autres vivent généralement des instants difficiles, lorsqu’ils décident d’œuvrer ensemble pour la changer les choses ne se passent généralement pas mieux. Malgré les efforts investis dans une altération commune du réel, chacun voit les choses d’une façon trop intimement personnelle pour ne pas engendrer l’apparition de conflits, et ils finissent tout autant par lutter les uns contre les autres. Pourtant, certains sont parvenus à trouver le moyen pour agir conjointement à une magie commune. Ceci ne peut se faire sans que l’un d’eux soit élu par les autres pour devenir le vecteur de leurs pouvoirs respectifs. Ils forment un Nexus, et celui qu’ils ont élu peut, une fois cette maîtrise acquise, s’abandonner aux esprits qui se tendent vers lui pour rassembler leurs magies en un seul et unique flux. Il perd tout contrôle des effets du pouvoir qu’il canalise, son esprit totalement absorbé par cet effort. Chaque petite fracture d’équilibre reçue par l’un des participants est partagée, et interrompre son action tant qu‘il demeure des participants connectés au Nexus lui infligera une catastrophe. Il ne saurait plus être empêché de poursuivre son œuvre tant qu’il ne parvient pas à cesser de lui-même, son équilibre fut-il rompu. Ceci ne l’empêchant pas de recevoir des dérangements, c’est là une activité particulièrement agressive pour la psyché de n’importe qui.',
      },
      {
        degree: 'MASTERY',
        name: 'Clé du Nexus',
        requires: [['Nexus']],
        description:
          'Grâce à cette maîtrise, le spyre sait et peut se connecter à un Nexus, tant que l’un des autres participants peut et surtout accepte de lui ouvrir ses Portes. Il ne peut néanmoins plus accéder à ses maîtrises spyrales que si le pilier les possède également.',
      },
    ],
  },
  {
    type: 'SPYRAL',
    category: 'Intégrité',
    skills: [
      { degree: 'BASE', name: '-' },
      { degree: 'PRINCIPLE', name: 'Éléments', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Choquer',
        requires: [['Éléments']],
        description:
          'L’intègre est suffisamment assuré de ce qui le constitue pour troubler le plus déterminé des spyres qui tenterait de le contredire là-dessus. Si son intégrité fonctionne, le spyre qui tentait de l’affecter s’inflige une perte d’équilibre s’il ne le faisait pas. Si c’était déjà le cas, on augmente sa gravité d’un cran.',
      },
      { degree: 'PRINCIPLE', name: 'Concepts', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Percer',
        requires: [['Concepts']],
        description:
          'L’intègre ne croit plus en sa seule stabilité, mais en celle de ce qui l’entoure directement. Si son intégrité fonctionne face à un effet de zone ou d’aura qui l’affecte, c’est toute la zone ou l’aura qui saute.',
      },
      { degree: 'PRINCIPLE', name: 'Lois', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Permettre',
        requires: [['Lois']],
        description:
          'À force de s’immuniser aux effets qui le ciblent, le spyre apprend peu à peu à mieux contrôler cette immunité. Il peut désormais vaguement appréhender ce qui l’affecte, choisir de se laisser affecter par certains effets sans y appliquer son intégrité par pur réflexe, qu’importe la situation, ou à quel point il le fait.',
      },
      { degree: 'PRINCIPLE', name: 'Mystères', requires: [['-']] },
      {
        degree: 'MASTERY',
        name: 'Simuler',
        requires: [['Mystères']],
        description:
          'L’intègre connaît et comprend intuitivement les mécanismes de la spyrée aussi bien qu’un spyre, mais de façon si extérieure qu’il ne saurait pour autant développer de potentiel accidentellement. Il devient son propre Miroir, et en cas de réussite critique de son intégrité face à un effet adverse,  sa résistance est à présent si lisse et si naturelle qu’elle inflige aussitôt au spyre la catastrophe ‘Obstination’.�',
      },
    ],
  },
];
