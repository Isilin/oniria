import BackButton from '@/components/atoms/back-button';
import HeaderSlot from '@/components/atoms/header-slot';
import SWRFallback from '@/components/atoms/swr-fallback';
import SheetActions from '@/components/molecules/sheet-actions';
import Sheet from '@/components/organisms/sheet';
import type { PageData } from '@/lib/page-data';
import { Suspense } from 'react';
import { useLoaderData, useParams } from 'react-router';

const Page = () => {
  const params = useParams() as { id: string };
  // La fiche arrive avec la page : pas d'attente d'un appel à l'API. Sans
  // session, le serveur redirige ; fiche introuvable : la page 404.
  const { fallback } = useLoaderData<PageData>();

  return (
    <Suspense>
      <SWRFallback fallback={fallback}>
        <HeaderSlot side="start">
          <BackButton href="/" />
        </HeaderSlot>
        <HeaderSlot side="title">Feuille de personnage</HeaderSlot>
        <HeaderSlot side="end">
          <SheetActions id={params.id} />
        </HeaderSlot>
        <Sheet id={params.id} />
      </SWRFallback>
    </Suspense>
  );
};

export default Page;
