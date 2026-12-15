# Plan : oniria de Vercel/Next vers forge

But : oniria tourne sur forge (Coolify, VPS Hetzner), sur `https://oniria.isilinbn.fr`, dans une
image Docker. On reprend autant que possible les choix de `../knx` et `../dreadcast_simulator`.

Ce plan part de `develop` (v1.0.0 : Next 16, Prisma 7 avec `@prisma/adapter-pg`, MUI 9, React 19).

| Avant | Après |
|---|---|
| Next.js 16, avec des pages rendues côté serveur | SPA Vite + React Router ; Hono sert l'API et injecte la session et les données dans `index.html` |
| Routes API Next (`src/app/api/**`, 23 fichiers) | les mêmes routes dans Hono, mêmes chemins et mêmes réponses |
| Auth.js (next-auth v5), Google | OAuth Google maison avec Arctic, sur les mêmes tables `users`, `accounts`, `sessions` |
| Prisma 7 + `@prisma/adapter-pg` | **inchangé**. Les migrations sont appliquées au démarrage du conteneur. |
| yarn 4, ESLint, Prettier, Vitest | pnpm 12, Vite+ 1.10 (`vp check`, `vp test`, `vp build`, `vp pack`) |
| Vercel (prod + aperçus) + Neon | prod : image sur forge, base `oniria` dans `forge-pg` ; aperçus : Vercel + Neon, comme knx |

Durée estimée : 20 à 28 h de travail, plus la release v1.0.0 et la bascule (environ 2 h avec
Isilin).

---

## Garanties

**Aucune perte de fonctionnalité, aucun changement d'UI/UX, aucune perte de données.** Seuls
écarts, validés par Isilin le 2026-12-13 :

1. **Reconnexion unique** : le domaine change, les cookies ne suivent pas. Chacun se reconnecte
   une fois avec Google. Les comptes et les fiches sont intacts.
2. **Pas de HTML pré-rendu** : au tout premier affichage, la page reste vide le temps de charger
   le JavaScript (environ 0,1 à 0,3 s). Ensuite, le rendu est identique : les données sont
   injectées dans la page, sans indicateur de chargement supplémentaire.

Tout autre écart découvert en cours de route : on s'arrête et on en parle avec Isilin.

Comment on les tient :
- **Composants** : `src/components/`, `src/lib/` (`rules`, `sheet`, `pdf`, `hooks`) et `src/theme/`
  sont repris tels quels. Seuls changent les imports de Next et de next-auth.
- **Pages** : mêmes URL ; mêmes redirections vers `/` (sans session, ou sans rôle admin pour
  `team` et `whitelist`) ; mêmes 404 ; mêmes erreurs de connexion
  (`/?error=AccessDenied`, expliqué sur l'accueil) ; mêmes titre, description, `lang="fr"` et
  favicon.
- **API** : mêmes chemins, mêmes codes et mêmes corps de réponse. Les helpers de
  `src/lib/server/api.ts` (`handle`, `handleFile`, `requireUser`, `requireAdmin`,
  `requireSheetEditor`, `readJson`) sont portés sur Hono en gardant leur comportement.
- **Polices** : les mêmes (Caveat, Courier Prime, Special Elite), servies par `@fontsource`
  (déjà en dépendance) avec les mêmes variables CSS (`--font-hand`, `--font-type`,
  `--font-stamp`).
- **React Compiler** : conservé, via le plugin Babel dans la configuration Vite.
- **Données** : le dump complet de la prod v1.0.0 (schéma, données et `_prisma_migrations`) est
  restauré tel quel sur forge. Les décomptes de lignes sont comparés table par table. Neon n'est
  supprimé qu'avec l'accord d'Isilin, et un dump final reste dans `backups/` (ignoré par git).

---

## Git : commits et PR

- Branche `feat/forge` partie de `develop`. Au moins un commit par phase, dans le style du dépôt
  (`[Add] …`, `[Fix] …`, `[Update] …`), chacun avec la ligne de co-auteur.
- **PR `feat/forge` → `develop`**, ouverte en brouillon dès le premier commit. Son corps suit
  l'avancement des phases. Elle passe en « prête » à la fin de la phase 5, et Isilin relit puis
  fusionne.
- La release suit le processus existant : `CHANGELOG.md`, PR `develop` → `main`, puis
  `.github/workflows/release.yml`, qui pose le tag. Le déploiement sur forge part de ce tag.
- Jamais de commit pour `backups/`, les dumps ou `.env*`.

## Étapes pour Isilin (guidées pas à pas)

Quand une étape te revient, je m'arrête et je te donne un mini-guide numéroté (commandes,
où cliquer, ce que tu dois voir), puis j'attends ta confirmation. Je ne saisis aucun secret.

| Quand | Étape |
|---|---|
| Phase A | release v1.0.0 sur Vercel, en suivant la checklist de la PR « Release v1.0.0 » |
| Phase 1 | installer Node 26 et activer pnpm (corepack) sur ta machine |
| Phase 5 | GitHub : droits d'écriture GHCR pour Actions, secrets `COOLIFY_*` |
| Phase 6 | base `oniria` dans forge-pg ; app Coolify et ses variables ; Google Cloud Console ; DNS ; redirection Vercel |
| Fin | accord pour supprimer la base Neon de prod |

---

## Phase A — Release v1.0.0 sur Vercel (Isilin, guidée)

Suivre la checklist de la PR « Release v1.0.0 » (`develop` → `main`) :
- sauvegarde Neon ;
- variables `RUN_MIGRATIONS`, `ALLOW_PRODUCTION_BASELINE` et `SEED_CATALOG` ;
- fusion, puis vérification des logs ;
- retrait des variables temporaires ;
- `main` remis dans `develop`.

**Fini quand** : la prod Vercel sert la v1.0.0, le tag `v1.0.0` existe, et la connexion Google
fonctionne.

## Phase 1 — Outillage (2 h)

1. yarn 4 → pnpm 12 : `pnpm import` depuis `yarn.lock`, puis supprimer `.yarn/`, `.yarnrc.yml` et
   `yarn.lock`. Ajouter `pnpm-workspace.yaml` (catalog `vite`/`vite-plus` en 1.10, avec
   `allowBuilds` pour `prisma`, `@prisma/*`, `sharp` et `esbuild`).
2. `vite.config.ts` sur le modèle de `../knx/vite.config.ts` :
   - fmt avec les réglages de `.prettierrc`, pour ne reformater aucun fichier ;
   - lint avec les règles de `eslint.config.mjs` transposées pour Oxlint ;
   - test reprenant `vitest.config.mts` ;
   - `pack`, plus le proxy `/api` ;
   - React Compiler.
3. Supprimer `eslint.config.mjs`, `.prettierrc`, `.prettierignore` et `vitest.config.mts`.
4. tsconfig séparés en app / node / server ; scripts de `package.json` comme ceux de knx, plus les
   scripts `prisma:*` existants.

**Fini quand** : `vp check` et `vp test` passent sur le code actuel (encore Next), sans aucun
reformatage.

## Phase 2 — Prisma 7 hors de Next (2 h)

1. Générateur `prisma-client` avec une sortie dans le dépôt, pour que `vp pack` puisse empaqueter
   le client.
2. Connexion : `DATABASE_URL` sur forge (sans pooler), et `POSTGRES_PRISMA_URL` gardé pour les
   aperçus Vercel. Pareil dans `prisma.config.ts`.
3. `server/db/migrate.ts` : applique `prisma/migrations/*/migration.sql` au démarrage
   (`DB_MIGRATE=1`), en tenant `_prisma_migrations` exactement comme `prisma migrate deploy`
   (checksum, horodatages, verrou). Il refuse une base qui a des tables mais aucun historique,
   comme `assertManaged` dans knx.
4. `prisma/seed.ts` (catalogues) inclus dans l'image comme commande ponctuelle, sur le modèle de
   `admin.js` dans knx.

**Fini quand** : sur un Postgres 18 vide, `migrate.ts` produit le même `_prisma_migrations` que
`prisma migrate deploy` (test Vitest qui compare les deux).

## Phase 3 — API Hono (6 à 8 h)

1. Socle copié de knx : `server/node.ts` (migrations, statiques, SIGTERM), `app.ts` et
   `platform/` (`config`, `health`).
2. Porter `src/lib/server/api.ts` sur Hono, en gardant les mêmes noms et le même comportement.
3. Auth avec Arctic (`server/feature/auth/`) :
   - `GET /api/auth/signin/google` et `/api/auth/callback/google` ;
   - `POST /api/auth/signout` ;
   - `GET /api/auth/session`, au même format que la session Auth.js (`user.role` compris) ;
   - whitelist insensible à la casse ;
   - refus → `/?error=AccessDenied` ;
   - sessions de 30 jours dans `sessions`, cookie `httpOnly`, `secure`, `sameSite=lax`.
4. Les 23 routes de `src/app/api/**` deviennent des routes Hono, mêmes chemins, mêmes handlers :
   - fiches, collections, éléments rayés, points perdus, XP ;
   - PDF ;
   - équipes, whitelist, catalogue, propriétés, préférences ;
   - `test-login`, actif seulement avec `ENABLE_TEST_LOGIN`, sur les aperçus.
5. Pages : pour `/`, `/sheet/:id`, `/team`, `/team/:id` et `/whitelist`, mêmes gardes et mêmes
   requêtes (`src/lib/server/queries.ts`) que les `page.tsx`. Session et données injectées dans
   `index.html` (`<script type="application/json">`). 404 pour une fiche ou une équipe introuvable.
6. PDF : `@react-pdf/renderer` et `sharp` restent hors du bundle (`vp pack`). Les fichiers de
   police `@fontsource` utilisés par `src/lib/pdf/fonts.ts` sont copiés dans l'image.

**Fini quand** : `vp test` couvre l'auth (accepté, refusé, session), les 401/403/404, une route
par fonctionnalité et l'export PDF d'une fiche de test.

## Phase 4 — Front Vite (5 à 7 h)

1. `index.html` (lang, titre, description, favicon), `src/main.tsx` et `src/App.tsx` (React
   Router, mêmes URL). `error.tsx`, `global-error.tsx` et `not-found.tsx` deviennent l'élément
   d'erreur et la route 404, avec le même rendu.
2. `layout.tsx` → composant de mise en page identique (`SvgDefs`, `Header`, la feuille,
   `Footer`), avec `Providers` alimenté par la session injectée.
3. Remplacer les imports Next et next-auth :
   - `next/link` (8) et `next/navigation` (9) → React Router ;
   - `next-auth/react` (10) → `src/lib/auth-client.ts`, avec la même API (`useSession`,
     `signIn`, `signOut`, `SessionProvider`) ;
   - `next/font/google` → `@fontsource` (`src/theme/fonts.ts`) ;
   - `next/dynamic` → `React.lazy`.
4. SWR reçoit les données injectées en valeur initiale, comme aujourd'hui avec les props des
   pages.
5. Supprimer `src/app/`, `next.config.mjs` et les dépendances `next`, `next-auth`,
   `@auth/prisma-adapter`, `@mui/material-nextjs` et `eslint-config-next`.

**Fini quand** : `vp check` et `vp build` passent, et la parité visuelle est vérifiée (voir plus
bas).

**Réalisé** (6e63e45) : chaque page attend ses données comme avec Next (loader de React Router,
données injectées au premier affichage puis `/api/page-data`, mêmes redirections et 404).
Parité vérifiée en local, sur la même base, entre Next (762b273) et Vite : géométrie, polices,
couleurs et textes de chaque élément identiques (accueil, fiche sur ses cinq onglets, `/team`,
`/team/:id`, `/whitelist`, 404, `?error=AccessDenied`, MJ et joueuse, sombre et clair).
Seul écart mesuré : 0,01 px en moyenne par élément (fichiers de police Google contre
@fontsource). Les tsconfig restent un seul fichier (séparation reportée : rien ne change à
l'exécution). Les aperçus Vercel (point 4 de la phase 5) sont faits dès cette phase, Next ne
pouvant plus les servir.

## Phase 5 — Image, CI, aperçus (2 à 3 h)

1. `Dockerfile` sur le modèle de knx. L'image finale contient `dist/`, `dist-server/`,
   `prisma/migrations` et un `node_modules` réduit à `@react-pdf/renderer` et `sharp`.
   Healthcheck sur `/api/health`.
2. `.github/workflows/ci.yml` : `vp check`, `vp test`, `vp build`, `vp pack`, puis l'image testée
   contre un Postgres 18.
3. `.github/workflows/deploy-prod.yml` (sur le modèle de knx, image `ghcr.io/isilin/oniria`),
   déclenché par le tag que pose `release.yml`, ou à la main.
4. Aperçus Vercel : `api/server.ts` plus `vercel.json` (réécritures), comme knx.
   `scripts/vercel-build.mjs` est conservé pour les migrations des aperçus.

**Fini quand** : la CI passe sur la PR, l'image locale répond sur `/api/health`, et un aperçu
Vercel fonctionne avec la connexion de test.

**Réalisé** (841f955, 7549158) : image Debian slim plutôt qu'Alpine (le binaire de `sharp`
installé au build est celui de glibc), 470 Mo. Son `node_modules` (60 Mo) contient aussi les trois
paquets `@fontsource`, dont le PDF lit les polices sur le disque. Le seed est empaqueté
(`node dist-server/seed.js`). `release.yml` appelle `deploy-prod.yml` après chaque release : un tag
posé avec `GITHUB_TOKEN` ne déclencherait aucun workflow. La CI lance `vp check` sans
`--deny-warnings` (49 avertissements existants).

## Phase 6 — Bascule sur forge (environ 1 h 30, avec Isilin)

L'image n'existe sur GHCR qu'après une release : « Deploy prod » ne peut être lancé à la main
qu'une fois le workflow sur `main`. D'où deux releases : la v1.1.0 publie le nouveau code (la prod
Vercel le sert, toujours sur Neon, et l'image part sur GHCR), la v1.1.1 ne fait que rediriger la
prod Vercel vers forge.

**A. Préparer, sans coupure (Isilin, 25 min)**
1. forge-pg : rôle `oniria_app` et base `oniria`, en ICU comme
   les autres bases :
   `CREATE DATABASE oniria OWNER oniria LOCALE_PROVIDER icu ICU_LOCALE 'en-US' LOCALE 'en_US.utf8'
   TEMPLATE template0;` puis `REVOKE CONNECT ON DATABASE oniria FROM PUBLIC;`.
2. DNS : `oniria.isilinbn.fr` vers le VPS, comme `knx.isilinbn.fr`.
3. Google Cloud Console : URI de redirection `https://oniria.isilinbn.fr/api/auth/callback/google`.
4. GitHub : secrets `COOLIFY_URL` et `COOLIFY_TOKEN`. **Pas encore `COOLIFY_APP_UUID`** : sans lui,
   la release pousse l'image sans déployer.

**B. Release v1.1.0**
1. Fusion de la PR #15 dans `develop`.
2. PR de release `develop` → `main` (version, `CHANGELOG.md`), fusionnée par Isilin : tag `v1.1.0`,
   image `ghcr.io/isilin/oniria:v1.1.0` et `:latest`, prod Vercel sur le nouveau code.
3. Vérifier la prod Vercel (connexion, une fiche, export PDF).

**C. Répétition sur forge (Isilin guidée, 30 min)**
1. App Coolify : image `ghcr.io/isilin/oniria:latest`, port 3000, domaine
   `https://oniria.isilinbn.fr`, variables `DATABASE_URL`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`,
   `ONIRIA_ORIGIN=https://oniria.isilinbn.fr`. Pas encore démarrée.
2. Copie de Neon dans `oniria`, depuis le terminal de forge-pg : `pg_dump` (format custom,
   `--no-owner --no-acl`) puis `pg_restore --no-owner --no-acl --role=oniria_app`. Décomptes de lignes
   comparés des deux côtés.
3. Démarrage : les logs disent « Base à jour » (aucune migration depuis la v1.0.0). Connexion,
   fiches, export PDF sur `oniria.isilinbn.fr`.

**D. Bascule (15 min)**
1. App Coolify arrêtée, base `oniria` recréée, copie finale de Neon, décomptes comparés, app
   redémarrée.
2. Release v1.1.1 : `vercel.json` redirige `oniria.isilin-team.vercel.app` vers
   `oniria.isilinbn.fr` (redirection limitée à cet hôte, comme knx : les aperçus restent servis).
3. Décomptes et dernière date de modification des fiches recomparés : si Neon a bougé entre la
   copie et la redirection, on recopie.
4. Secret `COOLIFY_APP_UUID` : les releases suivantes déploient sur forge.

**Fini quand** : un ancien joueur se connecte et retrouve ses fiches, l'export PDF marche,
l'ancienne URL redirige, et la sauvegarde B2 inclut `oniria`. La base Neon n'est supprimée
qu'avec l'accord d'Isilin.

**Réalisé** (2026-12-14 et 15) : v1.1.0 puis v1.1.1, copie finale de Neon après la redirection
(décomptes identiques sur les 31 tables), `oniria` ajoutée à la sauvegarde B2 de forge-pg,
secrets `COOLIFY_*` en place. Deux écarts au déroulé :
- le healthcheck de Coolify remplace celui de l'image et n'appelle que `curl` ou `wget` :
  `wget` ajouté à l'image (#20) ;
- entre l'arrêt de l'app et son redémarrage, environ 5 h 45 au lieu de 5 min (le jeton Coolify
  temporaire avait expiré entre-temps) : l'ancienne adresse redirigeait vers une page 503. Aucune
  donnée perdue, Neon ne recevant plus d'écritures.

Dernier dump de Neon : `/root/oniria-backups/` sur forge (root seulement). La base Neon n'est
supprimée qu'avec l'accord d'Isilin.

---

## Vérification

- Après chaque phase : `vp check` et `vp test` (les tests existants de `src/lib/**` doivent
  rester verts).
- Parité API : sur une base remplie par `prisma/seed-test.ts`, les réponses de l'ancienne app Next
  (lancée depuis `develop`) et de la nouvelle sont comparées route par route (script dans
  `scripts/`, données fictives uniquement).
- Parité visuelle : captures avant/après avec le navigateur intégré, sur l'accueil, une fiche
  (chaque onglet), `/team`, `/team/:id`, `/whitelist`, la page 404 et l'accueil avec
  `?error=AccessDenied`, en clair et en sombre, pour un compte MJ et un compte joueur. Aucune
  différence attendue.
- PDF : export d'une fiche et d'une équipe, comparés à ceux de l'ancienne app
  (`scripts/pdf-samples.mjs`).
- Prod : décomptes de lignes identiques avant et après la restauration, connexion d'un compte
  existant.
