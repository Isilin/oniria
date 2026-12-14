import NotFound from '@/pages/not-found';
import PageError from '@/pages/page-error';
import {
  isRouteErrorResponse,
  useRevalidator,
  useRouteError,
} from 'react-router';

/**
 * Une page qui n'a pas pu s'afficher : « introuvable » pour un 404 (fiche ou
 * table supprimée, adresse inconnue), sinon l'erreur dans le carnet.
 */
const RouteError = () => {
  const error = useRouteError();
  const { revalidate } = useRevalidator();
  if (isRouteErrorResponse(error) && error.status === 404) return <NotFound />;
  return <PageError error={error} retry={() => void revalidate()} />;
};

export default RouteError;
