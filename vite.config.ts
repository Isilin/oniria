import path from 'node:path';
import { defineConfig } from 'vite-plus';

// https://viteplus.dev/config/
export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(import.meta.dirname, 'src') },
  },
  // Mêmes réglages que l'ancien .prettierrc, pour ne reformater aucun fichier.
  fmt: {
    printWidth: 80,
    singleQuote: true,
    trailingComma: 'all',
    ignorePatterns: [
      '.next/**',
      'coverage/**',
      'src/generated/**',
      'public/**',
      'pnpm-lock.yaml',
      // Écrits à la main, hors formatage (comme avec Prettier).
      'CHANGELOG.md',
      'README.md',
      'DESIGN.md',
      'PRODUCT.md',
      'docs/**',
      '.impeccable/**',
    ],
  },
  // Transposition de eslint-config-next (core-web-vitals + typescript).
  lint: {
    ignorePatterns: [
      '.next/**',
      'coverage/**',
      'src/generated/**',
      'next-env.d.ts',
      '.impeccable/**',
    ],
    plugins: ['react', 'nextjs', 'typescript', 'jsx-a11y', 'import', 'oxc'],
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
});
