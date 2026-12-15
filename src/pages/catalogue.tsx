import BackButton from '@/components/atoms/back-button';
import HeaderSlot from '@/components/atoms/header-slot';
import SWRFallback from '@/components/atoms/swr-fallback';
import EquipmentCatalog from '@/components/organisms/equipment-catalog';
import type { PageData } from '@/lib/page-data';
import Typography from '@mui/material/Typography';
import { Suspense } from 'react';
import { useLoaderData } from 'react-router';

const Page = () => {
  // Le catalogue arrive avec la page (MJ seulement : le serveur redirige).
  const { fallback } = useLoaderData<PageData>();

  return (
    <Suspense>
      <SWRFallback fallback={fallback}>
        <HeaderSlot side="start">
          <BackButton href="/" />
        </HeaderSlot>
        <Typography variant="h3" sx={{ textAlign: 'center' }}>
          Catalogue
        </Typography>
        <EquipmentCatalog />
      </SWRFallback>
    </Suspense>
  );
};

export default Page;
