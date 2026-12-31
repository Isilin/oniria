import BackButton from '@/components/atoms/back-button';
import HeaderSlot from '@/components/atoms/header-slot';
import SWRFallback from '@/components/atoms/swr-fallback';
import DeleteTeamButton from '@/components/molecules/delete-team-button';
import RandomTablesNav from '@/components/organisms/random-tables-nav';
import TeamCard from '@/components/organisms/team-card';
import type { PageData } from '@/lib/page-data';
import { Suspense } from 'react';
import { useLoaderData, useParams } from 'react-router';

const Page = () => {
  const params = useParams() as { id: string };
  // La table et les fiches à ajouter arrivent avec la page (MJ seulement :
  // le serveur redirige les autres ; table introuvable : la page 404).
  const { fallback } = useLoaderData<PageData>();

  return (
    <Suspense>
      <SWRFallback fallback={fallback}>
        <HeaderSlot side="start">
          <BackButton href="/team" />
        </HeaderSlot>
        <HeaderSlot side="title">Table de jeu</HeaderSlot>
        <HeaderSlot side="end">
          <DeleteTeamButton id={params.id} />
        </HeaderSlot>
        <TeamCard id={params.id} />
        <RandomTablesNav />
      </SWRFallback>
    </Suspense>
  );
};

export default Page;
