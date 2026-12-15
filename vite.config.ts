import path from 'node:path';
import babel from '@rolldown/plugin-babel';
import react, { reactCompilerPreset } from '@vitejs/plugin-react';
import { defineConfig } from 'vite-plus';

// https://viteplus.dev/config/
export default defineConfig({
  // React Compiler : mémorise les composants et leurs éléments, pour qu'un
  // −/+ ne redessine que ce qui change au lieu de toute la fiche.
  plugins: [react(), babel({ presets: [reactCompilerPreset()] })],
  server: {
    port: 3000,
    proxy: {
      // L'API tourne à part en développement : `pnpm dev:api` (port 3001).
      // L'hôte reste localhost:3000, pour le retour de Google.
      '/api': {
        target: process.env.API_PROXY_TARGET ?? 'http://localhost:3001',
      },
    },
  },
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  // Mêmes réglages que l'ancien .prettierrc, pour ne reformater aucun fichier.
  fmt: {
    printWidth: 80,
    singleQuote: true,
    trailingComma: 'all',
    ignorePatterns: [
      'dist/**',
      'dist-server/**',
      'coverage/**',
      'src/generated/**',
      'public/**',
      'pnpm-lock.yaml',
      // Écrits par release-please à chaque version.
      'CHANGELOG.md',
      '.release-please-manifest.json',
      // Écrits à la main, hors formatage (comme avec Prettier).
      'README.md',
      'DESIGN.md',
      'PRODUCT.md',
      'docs/**',
      '.impeccable/**',
    ],
  },
  // Reprise des règles de l'ancien eslint-config-next (sans celles de Next).
  lint: {
    ignorePatterns: [
      'dist/**',
      'dist-server/**',
      'coverage/**',
      'src/generated/**',
      '.impeccable/**',
    ],
    plugins: ['react', 'typescript', 'jsx-a11y', 'import', 'oxc'],
    rules: {
      'react/rules-of-hooks': 'error',
      'react/exhaustive-deps': 'warn',
      'vite-plus/prefer-vite-plus-imports': 'error',
      // Suppose strictNullChecks, désactivé dans ce projet : n'a pas de sens ici.
      'typescript/no-useless-default-assignment': 'off',
    },
    options: {
      typeAware: true,
      typeCheck: true,
    },
    jsPlugins: [
      {
        name: 'vite-plus',
        specifier: 'vite-plus/oxlint-plugin',
      },
    ],
  },
  test: {
    include: ['src/**/*.test.ts', 'server/**/*.test.ts'],
  },
  // `vp pack` : le serveur Node (image Docker) et la fonction Vercel
  // (aperçus), avec leurs dépendances. Restent à part : react-pdf (sa propre
  // copie de React) et sharp (binaire natif).
  pack: {
    entry: {
      node: 'server/node.ts',
      vercel: 'server/vercel.ts',
      seed: 'prisma/seed.ts',
    },
    outDir: 'dist-server',
    platform: 'node',
    format: 'esm',
    target: 'node26',
    sourcemap: true,
    dts: false,
    fixedExtension: false,
    deps: {
      alwaysBundle: [/^(?!@react-pdf\/|sharp$)/],
      neverBundle: [/^@react-pdf\//, 'sharp'],
      onlyBundle: false,
    },
  },
});
