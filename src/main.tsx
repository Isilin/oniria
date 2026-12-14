import { bootPageData } from '@/lib/page-data';
import GlobalError from '@/pages/global-error';
import { routes } from '@/routes';
import '@/styles/globals.css';
import '@/theme/fonts.css';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter, RouterProvider } from 'react-router';

const start = async () => {
  const initial = await bootPageData();
  // Redirection en cours : rien à afficher.
  if (!initial) return;
  const root = createRoot(document.getElementById('root')!);

  // La session n'a pas pu être lue (base injoignable) : rien ne peut
  // s'afficher, comme la page d'erreur globale de Next.
  if (initial.error === 'global') {
    root.render(
      <StrictMode>
        <GlobalError
          error={new Error('Session illisible.')}
          retry={() => window.location.reload()}
        />
      </StrictMode>,
    );
    return;
  }

  const router = createBrowserRouter(routes(initial.session));
  root.render(
    <StrictMode>
      <RouterProvider router={router} />
    </StrictMode>,
  );
};

void start();
