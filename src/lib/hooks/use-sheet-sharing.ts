import { useSnackbar } from 'notistack';
import useSWR, { useSWRConfig } from 'swr';
import { SheetSharing } from '../db/sheet';
import fetcher, { request } from '../helpers/swr';
import { useNotifyError } from './use-notify-error';

export type { SheetSharing };

/**
 * MJ : qui voit une fiche. `enabled` évite la lecture quand elle ne sert pas
 * (un joueur n'y a pas droit, une fiche visible de tous n'a rien à dire).
 */
export const useSheetSharing = (id: string, enabled: boolean) => {
  const url = `/api/sheets/${id}/sharing`;
  const { mutate: mutateKey } = useSWRConfig();
  const { enqueueSnackbar } = useSnackbar();
  const notifyError = useNotifyError();
  const {
    data: sharing,
    error,
    mutate,
  } = useSWR<SheetSharing>(enabled ? url : null, fetcher);

  const share = async (
    next: Pick<SheetSharing, 'hidden' | 'userIds' | 'teamIds'>,
  ) => {
    try {
      const saved = await request<SheetSharing>('PUT', url, next);
      // Par la clé : la lecture peut être désactivée ici et active ailleurs.
      await mutateKey(url, saved, { revalidate: false });
      // La fiche et la liste disent aussi si elle est cachée.
      await Promise.all([
        mutateKey(`/api/sheets/${id}`),
        mutateKey('/api/sheets'),
      ]);
      enqueueSnackbar('Partage enregistré.', { variant: 'success' });
      return true;
    } catch (e) {
      notifyError(e);
      return false;
    }
  };

  return { sharing, error, retry: () => mutate(), share };
};
