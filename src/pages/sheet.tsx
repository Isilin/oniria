import BackButton from '@/components/atoms/back-button';
import HeaderSlot from '@/components/atoms/header-slot';
import SWRFallback from '@/components/atoms/swr-fallback';
import SheetActions from '@/components/molecules/sheet-actions';
import RandomTablesNav from '@/components/organisms/random-tables-nav';
import Sheet from '@/components/organisms/sheet';
import TeamSheetsNav from '@/components/organisms/team-sheets-nav';
import { useSession } from '@/lib/auth-client';
import type { PageData } from '@/lib/page-data';
import { Suspense } from 'react';
import { useLoaderData, useParams } from 'react-router';

const Page = () => {
  const params = useParams() as { id: string };
  // La fiche arrive avec la page : pas d'attente d'un appel à l'API. Sans
  // session, le serveur redirige ; fiche introuvable : la page 404.
  const { fallback } = useLoaderData<PageData>();
  const { data: session } = useSession();

  return (
    <Suspense>
      {/* Le MJ passe d'une fiche à l'autre sans quitter la page. Les
          marque-pages restent en place (et gardent le focus) ; la fiche,
          elle, repart de zéro : `key` relit une fiche déjà visitée. */}
      {session?.user.role === 'ADMIN' && (
        <SWRFallback fallback={fallback}>
          <TeamSheetsNav id={params.id} />
          <RandomTablesNav />
        </SWRFallback>
      )}
      <SWRFallback key={params.id} fallback={fallback}>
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
