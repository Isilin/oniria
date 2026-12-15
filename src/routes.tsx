import Layout from '@/layout';
import type { Session } from '@/lib/auth-client';
import { pageLoader } from '@/lib/page-data';
import CataloguePage from '@/pages/catalogue';
import Home from '@/pages/home';
import NotFound from '@/pages/not-found';
import RouteError from '@/pages/route-error';
import SheetPage from '@/pages/sheet';
import TeamPage from '@/pages/team';
import TeamsPage from '@/pages/teams';
import WhitelistPage from '@/pages/whitelist';
import type { RouteObject } from 'react-router';

/** Mêmes adresses que les pages de Next (src/app). */
export const routes = (session: Session | null): Array<RouteObject> => [
  {
    element: <Layout session={session} />,
    children: [
      {
        errorElement: <RouteError />,
        children: [
          { path: '/', loader: pageLoader, element: <Home /> },
          { path: '/sheet/:id', loader: pageLoader, element: <SheetPage /> },
          { path: '/team', loader: pageLoader, element: <TeamsPage /> },
          { path: '/team/:id', loader: pageLoader, element: <TeamPage /> },
          {
            path: '/catalogue',
            loader: pageLoader,
            element: <CataloguePage />,
          },
          {
            path: '/whitelist',
            loader: pageLoader,
            element: <WhitelistPage />,
          },
          { path: '*', element: <NotFound /> },
        ],
      },
    ],
  },
];
