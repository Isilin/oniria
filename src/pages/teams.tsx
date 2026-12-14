import BackButton from '@/components/atoms/back-button';
import HeaderSlot from '@/components/atoms/header-slot';
import SWRFallback from '@/components/atoms/swr-fallback';
import TeamsList from '@/components/organisms/teams-list';
import type { PageData } from '@/lib/page-data';
import Typography from '@mui/material/Typography';
import { Suspense } from 'react';
import { useLoaderData } from 'react-router';

const Page = () => {
  // Les tables arrivent avec la page (MJ seulement : le serveur redirige).
  const { fallback } = useLoaderData<PageData>();

  return (
    <Suspense>
      <SWRFallback fallback={fallback}>
        <HeaderSlot side="start">
          <BackButton href="/" />
        </HeaderSlot>
        <Typography
          variant="h3"
          sx={{
            textAlign: 'center',
          }}
        >
          Tables de jeu
        </Typography>
        <TeamsList />
      </SWRFallback>
    </Suspense>
  );
};

export default Page;
