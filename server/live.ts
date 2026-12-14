import prisma from '@/lib/db/prisma';

import type { Deps } from './deps';
import { makeGoogle } from './feature/auth/google';
import { readAuthConfig, readOrigin } from './platform/config';

/** Les vrais services : Google, la base, le front construit. */
export const makeLiveDeps = (indexHtml: string | null): Deps => {
  const auth = readAuthConfig();
  return {
    google: auth ? makeGoogle(auth.googleId, auth.googleSecret) : null,
    origin: readOrigin(),
    checkDatabase: async () => {
      await prisma.$queryRaw`SELECT 1`;
    },
    indexHtml: () => indexHtml,
  };
};
