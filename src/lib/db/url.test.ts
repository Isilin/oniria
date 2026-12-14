import { describe, expect, it } from 'vite-plus/test';

import { appDatabaseUrl, directDatabaseUrl } from './url';

const vercel = {
  POSTGRES_PRISMA_URL: 'pooled',
  POSTGRES_URL_NON_POOLING: 'direct',
};

describe('URL de connexion', () => {
  it('sur Vercel, garde le pooler pour l’app et la directe pour les migrations', () => {
    expect(appDatabaseUrl(vercel)).toBe('pooled');
    expect(directDatabaseUrl(vercel)).toBe('direct');
  });

  it('sur Vercel, ignore DATABASE_URL', () => {
    const env = { ...vercel, DATABASE_URL: 'other' };
    expect(appDatabaseUrl(env)).toBe('pooled');
    expect(directDatabaseUrl(env)).toBe('direct');
  });

  it('sur forge, utilise DATABASE_URL pour tout', () => {
    const env = { DATABASE_URL: 'forge' };
    expect(appDatabaseUrl(env)).toBe('forge');
    expect(directDatabaseUrl(env)).toBe('forge');
  });
});
