import { useSession } from '@/lib/auth-client';
import { useSnackbar } from 'notistack';
import { useSWRConfig } from 'swr';
import { request } from '../helpers/swr';
import { useNotifyError } from './use-notify-error';

/**
 * Pseudo de la personne connectée. Le nouveau s'affiche tout de suite ; si
 * le serveur le refuse, le précédent revient.
 */
export const useNickname = () => {
  const { data: session, setName } = useSession();
  const { mutate } = useSWRConfig();
  const { enqueueSnackbar } = useSnackbar();
  const notifyError = useNotifyError();
  const nickname = session?.user.name ?? null;

  const rename = async (name: string) => {
    setName(name);
    try {
      const saved = await request<{ name: string }>('PATCH', '/api/me', {
        name,
      });
      setName(saved.name);
      enqueueSnackbar('Pseudo enregistré.', { variant: 'info' });
      // Le pseudo figure sur les fiches de la liste. Les autres pages se
      // relisent d'elles-mêmes à l'ouverture.
      await mutate('/api/sheets');
    } catch (e) {
      setName(nickname);
      notifyError(e);
    }
  };

  return { nickname, rename };
};
