import type { AuthRoutesDeps } from './feature/auth/auth.routes';

/** Services derrière les routes : les vrais en production (live.ts), d'autres en test. */
export interface Deps extends AuthRoutesDeps {
  /** Lève une erreur quand la base est injoignable. */
  readonly checkDatabase: () => Promise<void>;
  /** index.html du front construit ; null s'il n'est pas construit. */
  readonly indexHtml: () => string | null;
}
