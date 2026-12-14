import SWRFallback from '@/components/atoms/swr-fallback';
import AdminPanel from '@/components/organisms/admin-panel';
import ListSheets from '@/components/organisms/list-sheets';
import LoginForm from '@/components/organisms/login-form';
import type { PageData } from '@/lib/page-data';
import { Alert, Typography } from '@mui/material';
import { Suspense } from 'react';
import { useLoaderData, useSearchParams } from 'react-router';

/**
 * Connexion refusée ou échouée : le serveur revient ici avec `?error=…`
 * (server/feature/auth). AccessDenied : l'adresse n'est pas dans la
 * whitelist.
 */
const SIGN_IN_ERRORS: Record<string, string> = {
  AccessDenied:
    "Cette adresse Google n'est pas encore sur la liste du groupe. Demande au MJ de l'ajouter, puis reconnecte-toi.",
};
const SIGN_IN_FAILED =
  "La connexion n'a pas abouti. Réessaie\u00a0; si ça recommence, préviens le MJ.";

const Home = () => {
  const { session, fallback, testLogin } = useLoaderData<PageData>();
  const error = useSearchParams()[0].get('error');
  // La liste des fiches arrive avec la page.
  const sheets = fallback['/api/sheets'] ?? null;
  const signInError =
    !session?.user && typeof error === 'string'
      ? (SIGN_IN_ERRORS[error] ?? SIGN_IN_FAILED)
      : null;

  return (
    <Suspense>
      <Typography
        variant="h1"
        sx={{
          textAlign: 'center',
        }}
      >
        ONIRIA
      </Typography>
      {!session?.user && (
        // Qui arrive ici pour la première fois sait ce qu'il ouvre, et
        // pourquoi Google peut refuser son adresse.
        <Typography
          color="textSecondary"
          sx={{
            maxWidth: '46ch',
            textAlign: 'center',
            textWrap: 'balance',
            mt: -1,
          }}
        >
          {/* Espace insécable : les deux-points ne commencent jamais une ligne. */}
          Les fiches de personnages des Lunes d&apos;Oniria. Connexion réservée
          au groupe{'\u00a0'}: le MJ ajoute ton adresse Google.
        </Typography>
      )}
      {signInError && (
        <Alert severity="warning" role="alert" sx={{ maxWidth: 560 }}>
          {signInError}
        </Alert>
      )}
      {!!session?.user && session?.user.role == 'ADMIN' && <AdminPanel />}
      <LoginForm testLogin={testLogin} />
      {!!session?.user && (
        <SWRFallback fallback={{ '/api/sheets': sheets }}>
          <ListSheets />
        </SWRFallback>
      )}
    </Suspense>
  );
};

export default Home;
