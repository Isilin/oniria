import BackButton from '@/components/atoms/back-button';
import HeaderSlot from '@/components/atoms/header-slot';
import SWRFallback from '@/components/atoms/swr-fallback';
import WhitelistAddButton from '@/components/molecules/whitelist-add-button';
import WhitelistList from '@/components/organisms/whitelist-list';
import type { PageData } from '@/lib/page-data';
import Typography from '@mui/material/Typography';
import { Suspense } from 'react';
import { useLoaderData } from 'react-router';

const Page = () => {
  // La whitelist arrive avec la page (MJ seulement : le serveur redirige).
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
          Whitelist
        </Typography>
        <WhitelistList />
        <WhitelistAddButton />
      </SWRFallback>
    </Suspense>
  );
};

export default Page;
