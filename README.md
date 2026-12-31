# Lunes d'Oniria — fiches de personnages

Application de gestion des fiches de personnages et des tables de jeu pour le
JdR **Oniria**. Elle reprend les règles du tableur de référence
« Lunes d'Oniria - Fiches de personnages » (onglet _Modèle_).

Stack : Node.js 26, React 19 avec React Compiler, Vite (React Router), MUI 9,
SWR ; serveur Hono, Prisma 7 + PostgreSQL, connexion Google (Arctic).

## Fonctionnalités

- **Fiche de personnage** en 6 onglets :
  - _Caractéristiques_ : Visage (nom, âge, Maï, aspect, devenir), Caractères,
    Facultés, Existences (santé, équilibre, éclat), Expériences (éprouver,
    apprendre, vivre ; voir [Expérience](#expérience)).
  - _Compétences_ : Générales / Spyrales / Martiales, en arbre (compétence ›
    base › principe › maîtrise ou technique), avec le type, la condition et
    l'effet de chaque technique.
  - _Schémas_ : Corpus, Spyrée, Âmée, [Golems](#golems), Sortilèges.
  - _Traits_ : innés et acquis. Un trait inné porte un ou plusieurs montants
    (« -1/+2 ») : tous valent, et le total des traits innés doit faire 0.
  - _Inventaire_ : armes de mêlée, armes de tir, armures, objets ; une ligne
    peut être pré-remplie depuis le catalogue du MJ, comme un sortilège ou un
    golem. Une arme ou une armure peut être liée à un golem de la fiche.
  - _Notes_ : éditeur Markdown.
- **Droits** : chacun·e modifie ses fiches, consulte celles des autres en
  lecture seule ; les MJ (rôle `ADMIN`) modifient tout.
- **Fiches cachées** (MJ) : une fiche créée par un MJ est cachée aux joueurs,
  sauf s'il décoche la case. Le menu ⋯ de la fiche (« Partager la fiche… »)
  la montre à tous, à certains joueurs, ou aux joueurs de certaines tables, et
  la cache de nouveau. Pour qui ne la voit pas, elle est introuvable (liste,
  adresse, PDF) : toute lecture passe par
  [`visibility.ts`](src/lib/server/visibility.ts).
- **Tables de jeu** (MJ) : ajout/retrait de personnages, vue d'ensemble
  (santé, équilibre, éclat, Maï, initiative, protection, encombrement, XP
  restante…) et distribution d'XP à plusieurs personnages. Sur la
  tranche d'une fiche, un marque-page par personnage de sa table : un clic
  tourne la page jusqu'à la fiche choisie, sur le même onglet ([`team-sheets-nav.tsx`](src/components/organisms/team-sheets-nav.tsx)).
- **Éléments rayés** (MJ) : un élément de la fiche (trait, aspect, potentiel,
  compétence, équipement, points de caractéristique) peut être rayé au lieu
  d'être supprimé ; voir [Éléments rayés](#éléments-rayés).
- **Pseudo** : le nom du compte Google sert au départ ; chacun peut le remplacer
  sur la page d'accueil (40 caractères au plus). C'est lui qu'on voit sur les
  fiches, les tables, le journal d'XP et les PDF.
- **Whitelist** (MJ) : seules les adresses whitelistées peuvent se connecter.
  Sous chaque adresse, le pseudo du compte et ses fiches.
- **Catalogue** (MJ) : tout ce que la fiche propose, à ajouter, modifier ou
  supprimer (page `/catalogue`) : compétences et leurs prérequis, types de
  Corpus, potentiels de la Spyrée et leurs types, modèles d'armes, d'armures,
  de sortilèges et de golems, artefacts, symbioses, cœurs et consciences de
  golem, propriétés d'équipement, aspects. Les listes de sortilèges, de golems,
  d'éléments de golem et d'aspects sont vides au départ : c'est au MJ de les
  remplir. Ce qu'une fiche utilise encore ne se supprime pas.
- **Tables aléatoires** (MJ) : rencontres, trouvailles, météo… Elles se créent
  dans le catalogue, rangées par catégorie : on choisit un dé (d4 à d100), puis
  on écrit l'effet de chaque face ou plage (1-2, 3-4, 5-9, 10). Une entrée peut
  mener à une autre table. Pendant la partie, des marque-pages sur la tranche
  gauche d'une fiche ou d'une table de jeu glissent l'index ou la table
  par-dessus la page ([`random-tables-nav.tsx`](src/components/organisms/random-tables-nav.tsx)).
  Les joueurs ne les voient jamais : elles ont leur propre route,
  `/api/random-tables`, réservée aux MJ. Une table à laquelle une autre mène
  encore ne se supprime pas.
- **Règles du conflit** : aide de jeu ouverte depuis la carte Combat
  (manœuvres, compétences martiales, tableau d'avantage).
- **Export PDF** : une fiche complète (menu ⋯ de la fiche, pour qui
  peut la lire), ou toutes les fiches d'une table avec sa vue d'ensemble (MJ).
  Composé côté serveur avec `@react-pdf/renderer` (`src/lib/pdf/`, routes
  `/api/sheets/[id]/pdf` et `/api/teams/[id]/pdf`).

## Règles calculées

Toutes les règles sont dans [`src/lib/rules/index.ts`](src/lib/rules/index.ts)
et testées avec des fiches réelles du tableur
([`rules.test.ts`](src/lib/rules/rules.test.ts)).

| Valeur                                    | Formule (comme dans le tableur)                                                          |
| ----------------------------------------- | ---------------------------------------------------------------------------------------- |
| Corps / Esprit / Âme                      | somme des 4 caractères / 5                                                               |
| Coût XP d'un caractère                    | 1 par point jusqu'à 25, 2 jusqu'à 50, 4 jusqu'à 75, 8 au-delà                            |
| Faculté                                   | majeur + min(majeur, mineur)                                                             |
| Malus d'encombrement                      | encombrement déduit du Coup subtil, de l'Esquive, du Jet et de la Discrétion             |
| Marge d'une faculté                       | (majeur − 50) / 5 si majeur > 50, + bonus du Corpus sur le majeur                        |
| Santé max                                 | Vigueur / 10 + bonus de santé du Corpus ; seuil : Vigueur / 5                            |
| Équilibre max                             | Entendement / 10 ; seuil : Entendement / 5                                               |
| Éclat max, Maï                            | Âme / 10 ; seuil d'éclat : Âme / 5                                                       |
| Dégâts                                    | Force / 10 − 5                                                                           |
| Initiative, Impact, Impulsion, Conduction | Vivacité, Raisonnement, Perception, Concentration / 10                                   |
| Initiative d'une arme de mêlée portée     | engagement : initiative + allonge ; mêlée : initiative − allonge                         |
| Portée d'une arme de jet                  | (Force / 5) × facteur                                                                    |
| Protection                                | armures portées : protection actuelle / maximale                                         |
| Encombrement                              | somme des encombrements (%) de l'équipement porté (armures + armes), toujours en positif |

Chaque aspect du Corpus peut porter un bonus sur un caractère ou sur la santé
(colonnes « Bonus » et « + »). Un bonus de +1 en Charisme ajoute 1 à la marge
des facultés dont le Charisme est le majeur ; un bonus de +1 en Santé ajoute 1
à la santé maximale, comme les effets « Cha +1 » ou « Santé +1 » du tableur.

## Expérience

Les règles sont dans [`src/lib/rules/xp.ts`](src/lib/rules/xp.ts) (testées
dans [`xp.test.ts`](src/lib/rules/xp.test.ts)).

**Trois catégories.** Chaque partie de la fiche se paie avec certaines
catégories ; une dépense peut en combiner plusieurs.

| Catégorie | Paie                                                        |
| --------- | ----------------------------------------------------------- |
| Éprouver  | Corps et Âme, compétences martiales et générales, le Corpus |
| Apprendre | Esprit et Âme, compétences spyrales et générales, la Spyrée |
| Vivre     | tout                                                        |

**Coûts.**

| Élément         | Coût                                                                   |
| --------------- | ---------------------------------------------------------------------- |
| Caractéristique | par point : 1 XP jusqu'à 25, 2 jusqu'à 50, 4 jusqu'à 75, 8 jusqu'à 100 |
| Compétence      | base ou principe 10, maîtrise 30, technique 10, enchaînement 20        |
| Corpus          | 5 XP le 1er aspect, 10 le 2e, 15 le 3e…                                |
| Spyrée          | passage au rang I : 10, II : 30, III : 70, IV : 150, V : 310           |

**Déroulement.**

1. Une nouvelle fiche est _en création_ : tout s'y modifie librement. Le MJ
   attribue l'XP de création (raccourci « Création : 700 Vivre »), depuis la
   fiche ou pour toute une table. Le coût de la fiche est calculé en continu ;
   on peut dépasser, mais pas valider tant qu'il manque de l'XP.
2. Le joueur ou le MJ **valide** : le coût est payé et la fiche est figée. La
   fenêtre propose une répartition qui garde Vivre pour la fin, modifiable pour
   chaque partie de la fiche que plusieurs catégories peuvent payer.
3. Ensuite, chaque amélioration est un **achat** : une fenêtre propose une
   répartition entre les catégories autorisées, que le joueur peut changer.
   La dépense est définitive.
4. Le MJ distribue l'XP de chaque session (fiche ou table), et peut :
   - **offrir** un achat (aucune XP dépensée) ;
   - **baisser ou retirer** un élément validé, en remboursant l'XP (dans les
     catégories qui l'avaient payée, la dernière dépense en premier) ;
   - **rayer** un élément : il reste sur la fiche, barré, et son XP est
     perdue (voir [Éléments rayés](#éléments-rayés)) ;
   - accorder un **reset**, complet ou d'une partie de la fiche (Corps,
     Esprit, Âme, compétences générales / spyrales / martiales, Corpus,
     Spyrée) : l'XP payée est rendue, la partie redevient libre jusqu'à la
     prochaine validation, et ce qui avait été offert le reste ;
   - retirer de l'XP (montant négatif) ou supprimer une attribution erronée.

**Caractères, point par point.** Comme dans un jeu vidéo, on ne saisit pas la
valeur d'un caractère : « + » lui ajoute un point (Maj+clic : 5, maintenir :
répète) et devient « − n + » tant que des points sont en attente. Le reste de
la fiche se met à jour en aperçu (Corps / Esprit / Âme, facultés et marges,
dégâts, initiative…, maximums et seuils des existences, Maï, prérequis
d'équipement, barres d'XP) : une valeur qui change est en vert si elle monte,
en orange si elle baisse, l'ancienne en infobulle. Une barre en bas de l'écran
résume les points et leur coût, avec **Valider** et **Annuler** :

- dans une partie débloquée (création, reset), Valider enregistre sans rien
  payer et « − » descend jusqu'à 0 ;
- dans une partie validée, Valider est un achat groupé : la fenêtre propose
  une répartition pour chaque partie (Corps, Esprit, Âme), modifiable, et
  n'est possible qu'avec l'XP correspondante. Le MJ peut l'offrir, et lui seul
  peut descendre sous la valeur actuelle : en remboursant, ou en rayant les
  points. Le journal garde une écriture par caractère.

Tant que des points sont en attente, la fiche ne peut pas être validée, et
quitter la page demande confirmation.

Tout est consigné dans l'**historique** de la fiche (attributions, achats,
remboursements, XP perdue, éléments offerts). La fiche signale quand le compte
n'est pas bon, c'est-à-dire quand la valeur des parties validées diffère de
l'XP enregistrée pour elles (par exemple une fiche reprise de l'ancienne
version, dont les dépenses ne sont pas détaillées) ; un reset complet
recalcule tout.

### Golems

Un golem est **d'âme** (artefacts, symbioses, cœurs) ou **d'esprit**
(artefacts, symbioses, consciences) : cinq de chaque au plus, chacun une seule
fois. Changer de type garde les cœurs ou les consciences déjà écrits ; ils
reviennent avec leur type.

Chaque élément se choisit dans le catalogue du MJ, qui donne sa description en
infobulle, ou s'écrit librement sur la fiche sans entrer dans le catalogue. La
fiche garde le **nom** : renommer un élément du catalogue le renomme aussi sur
les fiches, et un élément encore utilisé ne se supprime pas.

Une arme ou une armure se lie à un golem depuis l'inventaire (un seul par
équipement, plusieurs équipements par golem). Supprimer le golem garde
l'équipement et retire le lien.

### Éléments rayés

Le MJ peut **rayer** un élément au lieu de le supprimer (menu ⋮ de la ligne) :
traits, aspects du Corpus, potentiels de la Spyrée, compétences, Âmée,
sortilèges, golems, équipement et objets. L'élément reste sur la fiche, barré
d'un trait rouge, et :

- il n'a plus **aucun effet** : bonus du Corpus, balance des traits innés,
  prérequis d'une compétence, protection et encombrement de l'équipement ;
- dans une partie validée, l'XP payée pour lui est **perdue** : une écriture
  « XP perdue » au journal, « N XP perdus » en rouge sous son nom, et
  une part « Perdue » hachurée de rouge dans la barre d'XP ;
- il ne compte plus dans la valeur de la fiche, ni dans le rang du Corpus :
  avec trois aspects dont un rayé, le suivant coûte 15 XP ;
- il ne se modifie plus, et seul le MJ peut le supprimer (rien n'est rendu).

Une compétence dont d'autres compétences dépendent ne se raye pas ; une
compétence ou un potentiel rayé ne se rachète pas : le MJ le **rétablit**,
offert ou payé avec l'XP du personnage (dialogue d'achat). Une compétence ne
revient que si l'un de ses prérequis est actif.

**Points de caractéristique.** Quand le MJ baisse un caractère validé sans
rembourser, les points sont rayés : Force 40 → 35, et « 5 » reste barré devant
la valeur, même si des points sont rachetés ensuite. Un clic du MJ sur la
rature les rétablit (offerts ou rachetés) et l'efface.

Les fiches existantes avant ce système sont reprises telles quelles et
considérées comme validées : l'XP gagnée et l'XP restante saisies à la main
sont conservées (« XP reprise » et « Dépenses antérieures »).

## Développement

Prérequis : Node.js 26, PostgreSQL, pnpm (version fixée par `packageManager`
dans `package.json` ; `npm install --global corepack` puis `corepack enable`).
L'outillage (formatage, lint, types, tests) est [Vite+](https://viteplus.dev) :
`vp`, configuré dans `vite.config.ts`.

```bash
pnpm install
pnpm prisma:generate   # client Prisma dans src/generated/prisma (ignoré par git)
```

Créer un fichier `.env` :

```bash
POSTGRES_PRISMA_URL=postgresql://user:password@localhost:5432/oniria
POSTGRES_URL_NON_POOLING=postgresql://user:password@localhost:5432/oniria
# ou, à la place des deux : DATABASE_URL=postgresql://… (src/lib/db/url.ts)
AUTH_GOOGLE_ID=...
AUTH_GOOGLE_SECRET=...
```

```bash
pnpm prisma:push   # crée / met à jour les tables
pnpm prisma:seed   # remplit les catalogues de règles
pnpm dev:api       # l'API (Hono), port 3001
pnpm dev           # le front (Vite), http://localhost:3000, /api vers l'API
pnpm test          # tests des règles et de la validation
pnpm check         # formatage, lint et types
node scripts/pdf-samples.mjs   # PDF d'exemple dans .pdf-samples/
```

L'export PDF se relit sur des fiches fictives (`src/lib/pdf/fixtures.ts`) :
`node scripts/pdf-samples.mjs` les compose, avec la table de test, dans
`.pdf-samples/` (ignoré par git). Les composants du PDF n'ont ni état ni
hook et commencent par `'use no memo';` : react-pdf a sa propre copie de
React (paquet externe, `deps.neverBundle` de `vite.config.ts`), où les mémos du React
Compiler planteraient. Les polices viennent des paquets `@fontsource`,
lues sur le disque et embarquées avec la fonction
(`includeFiles` dans `vercel.json`). Le portrait et les images des notes sont
lus par le serveur : `src/lib/pdf/safe-fetch.ts` refuse toute adresse
interne.

Pour devenir MJ : ajouter son email dans la table `Whitelist`, se connecter une
première fois, puis passer `role` à `ADMIN` dans la table `users`
(`pnpm prisma:studio`).

Le React Compiler (`reactCompilerPreset` dans `vite.config.ts`) mémorise les
composants : un −/+ ne redessine que ce qui change. Il lit dès le rendu les
valeurs qu'un gestionnaire d'événement utilise. Comme `strictNullChecks` est
désactivé, TypeScript ne signale pas une valeur qui peut être nulle : dans un
gestionnaire, la tester avant de lire ses champs (`if (!value) return;` avant
`value.id`), sinon la page plante au rendu.

## Production (forge)

- **Adresse** : `https://oniria.isilinbn.fr`, une image Docker
  ([`Dockerfile`](Dockerfile)) sur forge (Coolify, VPS Hetzner), base `oniria`
  (rôle `oniria_app`) dans le Postgres partagé `forge-pg`, sauvegardée chaque nuit
  vers B2. L'ancienne adresse `oniria.isilin-team.vercel.app` redirige vers
  celle-ci (`redirects` dans `vercel.json`).
- **Image** : construite par GitHub Actions, jamais sur le serveur ; au démarrage
  elle applique les migrations en attente (`DB_MIGRATE=1`), puis remplit
  les catalogues qui ne l'ont jamais été (`DB_SEED=1`, table `catalog_seeds`).
  Ensuite, seul le MJ les modifie : voir
  [Catalogues de règles](#catalogues-de-règles).
- **Variables Coolify** : `DATABASE_URL`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`
  (client OAuth « prod »), `ONIRIA_ORIGIN=https://oniria.isilinbn.fr`.
- **Branches** : gitflow. Les PR visent `develop` et y sont fusionnées en squash ;
  `main` ne reçoit que les versions publiées, et seul le workflow de release y
  écrit. Aucune PR ne ramène `main` dans `develop`. Correctif urgent : une PR
  `fix:` vers `develop`, puis la PR de release.
- **Titres de PR** : le titre devient le message du commit, il donne la version
  et la ligne du CHANGELOG. C'est un commit conventionnel en anglais
  (`feat: …`, `fix: …`, `perf: …`, `feat!: …` pour un changement cassant),
  vérifié par `pr-title.yml`. `chore:`, `ci:`, `docs:`, `test:`, `refactor:` et
  `build:` n'apparaissent pas dans le CHANGELOG.
- **Versions** : release-please tient une PR de release ouverte sur `develop`
  (`release-please.yml`, `release-please-config.json`,
  `.release-please-manifest.json`). La fusionner pose le tag `vX.Y.Z` et la
  release GitHub, avance `main` sur ce commit, puis `deploy-prod.yml` pousse
  `ghcr.io/isilin/oniria` et redéploie sur Coolify. Release-please ne tourne que
  si la variable de dépôt `RELEASES_ENABLED` vaut `true`. « Deploy prod » se lance
  aussi à la main avec un tag (retour arrière) ou une branche. Les migrations ne
  vont qu'en avant : elles doivent rester compatibles avec la version précédente.
  Secrets : `COOLIFY_URL`, `COOLIFY_TOKEN`, `COOLIFY_APP_UUID`.
- **CI** : [`ci.yml`](.github/workflows/ci.yml) lance `vp check`, `vp test`,
  `vp build` et `vp pack`, puis teste l'image sans base et contre un Postgres 18.
- **Dépendances** : Dependabot ([`dependabot.yml`](.github/dependabot.yml)) ouvre
  ses PR vers `develop` chaque lundi, regroupées ; elles ne déclenchent pas de
  release à elles seules.

## Aperçus (Vercel)

Chaque branche a un aperçu Vercel, sur sa base Neon. La commande de build est définie dans [`vercel.json`](vercel.json)
([`scripts/vercel-build.mjs`](scripts/vercel-build.mjs)). Par défaut, **un
build ne modifie jamais la base de données**.

À la suppression d'une branche, `neon-cleanup.yml` supprime sa base (secret
`NEON_API_KEY`, variable `NEON_PROJECT_ID`) et `preview-cleanup.yml` ses
aperçus (secret `VERCEL_TOKEN`, variables `VERCEL_PROJECT_ID` et
`VERCEL_TEAM_ID`). D'une branche vivante, seul le dernier aperçu est gardé.

Les fonctions tournent à Francfort (`"regions": ["fra1"]` dans
`vercel.json`), dans la même région que la base Neon (`eu-central-1`) :
chaque requête SQL est un aller-retour entre les deux, ils doivent rester
côte à côte. Si la base change de région, changer `regions` en même temps.

Variables d'environnement (à définir par environnement dans Vercel) :

| Variable                   | Effet                                                                                     |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| `POSTGRES_PRISMA_URL`      | Connexion de l'application (pooler).                                                      |
| `POSTGRES_URL_NON_POOLING` | Connexion directe, utilisée par les migrations.                                           |
| `RUN_MIGRATIONS=true`      | Applique les migrations Prisma pendant le build (`prisma migrate deploy`).                |
| `SEED_CATALOG=true`        | Refait les catalogues de règles depuis le code, par-dessus les changements du MJ.         |
| `ENABLE_TEST_LOGIN=true`   | Aperçu uniquement : connexion avec des comptes fictifs et données de test (ignoré en production). |

### Migrations

Le schéma évolue par migrations Prisma (`prisma/migrations`), qui transforment
les données existantes au lieu de les écraser. `0_baseline` correspond au
schéma déjà en place sur une base existante (celui de la production, branche
main, créé par Prisma 5 ; copié dans
`prisma/baseline/schema.prisma`).

Avec `RUN_MIGRATIONS=true`, le build :

1. décrit la base dans les logs (nombre de lignes par table, aucun contenu) ;
2. sur une base existante pas encore suivie, pose la baseline **seulement si
   la base correspond exactement au schéma de référence** et **jamais en
   production** ; sinon il s'arrête sans rien modifier et affiche l'écart ;
3. applique les migrations (`prisma migrate deploy`).

En production, la baseline n'est posée que si, en plus,
`ALLOW_PRODUCTION_BASELINE=true` est défini (pour le premier déploiement
seulement ; à retirer ensuite). On peut aussi la poser à la main :

```bash
pnpm exec prisma migrate resolve --applied 0_baseline
```

En développement : `pnpm prisma:migrate` crée une nouvelle migration.

Hors de la CLI Prisma (image Docker, à venir), `server/db/migrate.ts` applique
ces mêmes migrations en tenant `_prisma_migrations` exactement comme
`prisma migrate deploy` (même verrou, mêmes lignes) ; il refuse une base qui a
des tables sans historique, ou une migration en échec. Un test le compare à
`prisma migrate deploy` sur une base vide (PGlite, ou le Postgres de
`TEST_DATABASE_URL`).

### Connexion et données de test

Sur un aperçu avec `ENABLE_TEST_LOGIN=true`, la page d'accueil propose de se
connecter en « MJ de test », « Joueuse de test » ou « Joueur de test », sans
Google. À la première connexion, des personnages fictifs (Lyse et Corwin,
validés avec de l'XP à dépenser ; un PNJ resté en création) et une « Table de
test » sont créés.

Le build d'un aperçu ajoute en plus un exemple de chaque cas de figure
([`prisma/demo`](prisma/demo)) : fiches en création, rouvertes, d'avant le
journal d'XP, avec écart, éléments rayés, textes très longs, fiches cachées ou
partagées, tables de jeu, tables d'aléatoire, catalogue et whitelist. Le nom
de chaque fiche dit le cas qu'elle montre. Ce qui existe déjà n'est jamais
modifié ; ce qui a été supprimé revient au build suivant. En local, après
`pnpm prisma:seed` :

```bash
pnpm prisma:seed-test
```

Rien de tout cela ne peut arriver en production : le dossier n'est pas dans
l'image Docker, et le script refuse toute base qui n'est ni locale, ni chez
Neon ([`guard.ts`](prisma/demo/guard.ts)). Un nouveau cas à montrer s'ajoute
dans `prisma/demo/sheets.ts` ou `catalog.ts`.

### Serveur Hono

`server/` contient le serveur : l'API sous `/api`, la connexion Google
(Arctic, sur les tables et le cookie d'Auth.js) et les pages (index.html avec
la session et les données de la page, `server/feature/pages`). Le front
(`src/main.tsx`, React Router) lit ces données ; à chaque navigation, il les
redemande à `/api/page-data`, avec les mêmes redirections.

```bash
pnpm build && pnpm build:server   # dist/ (front) et dist-server/ (serveur)
pnpm start                        # PORT (3000), DATABASE_URL, AUTH_GOOGLE_ID/SECRET
```

Sur Vercel, l'API est une seule fonction (`api/server.js`, qui charge
`dist-server/vercel.js`) : `vercel.json` y réécrit `/api/*` et sert
`index.html` tel quel pour les pages, qui demandent alors leurs données à
`/api/page-data`.

Variables propres au serveur : `ONIRIA_ORIGIN` (origine publique, pour
l'URL de retour de Google ; sinon celle de la requête), `DB_MIGRATE=1`
(applique les migrations au démarrage), `STATIC_ROOT` (front construit,
`./dist`).

## Catalogues de règles

Les catalogues viennent des documents du MJ. Leur contenu de départ est défini
dans [`prisma/seeds`](prisma/seeds) :

- les types de Corpus et les potentiels de la Spyrée (catégorie › type ›
  potentiel) ;
- les compétences générales, spyrales et martiales, les techniques et
  enchaînements, les arts martiaux (Hydre, Angle, Seule Vraie Voie, Carcan),
  écrits en données dans [`prisma/seeds/skills`](prisma/seeds/skills) ;
- les propriétés d'équipement et le catalogue d'armes et d'armures
  ([`prisma/seeds/equipment`](prisma/seeds/equipment), recopiés des tableaux
  « Générique »).

**Le MJ a le dernier mot.** En production, chaque catalogue n'est rempli
qu'une fois, au premier démarrage ; le MJ le modifie ensuite dans la page
Catalogue. Corriger `prisma/seeds` ne change donc plus la production : la
correction se fait dans la page Catalogue, ou par une migration SQL écrite
exprès.

En développement, pour remplir ou refaire les catalogues depuis le code :

```bash
pnpm prisma:seed
```

Cette commande ne touche pas aux fiches, mais elle revient sur les changements
du MJ : les compétences reprennent le texte, le type et les prérequis du code,
et ce qu'il a supprimé ou renommé réapparaît. Elle existe aussi dans l'image
(`node dist-server/seed.js`), à éviter en production.

**Garde-fous de la page Catalogue** (`src/lib/server/rules-catalog.ts`) :

- une compétence, un potentiel, un type de Corpus ou une propriété encore sur
  une fiche ne se supprime pas ; un renommage, lui, suit sur les fiches ;
- une compétence demandée par une autre ne se supprime pas ;
- le type et le degré d'une compétence déjà acquise ne changent pas : ils
  fixent l'XP payée ;
- des prérequis en boucle sont refusés.

Deux noms ont un effet dans le code : une compétence qui commence par
« Œuvre », et la propriété « Hybride ».

Les choix faits là où les documents du MJ se contredisent ou restent muets
sont listés dans [`docs/questions-mj.md`](docs/questions-mj.md).

**Prérequis des compétences.** Une compétence a des groupes de prérequis :
il faut avoir acquis au moins une compétence de chaque groupe. Un seul groupe
donne un « ou » (Tir monté : Terrestre, Aviaire ou Aquatique) ; un groupe par
prérequis donne un « et » (un enchaînement demande chacune de ses
techniques). Une compétence dont le prérequis est écrit (« Mentor », « être
un peu mort au moins une fois ») ne s'ajoute que par le MJ. On ne peut ni
retirer ni rayer une compétence dont une autre dépend.
