import type { RandomTable } from '@/lib/random-tables';
import useSWR from 'swr';
import fetcher, { request } from '../helpers/swr';
import { useNotifyError } from './use-notify-error';

const URL = '/api/random-tables';

/**
 * Les écritures partent l'une après l'autre : une table s'enregistre avec
 * toutes ses entrées, et deux envois croisés s'effaceraient.
 */
const writes = { last: Promise.resolve() as Promise<unknown>, pending: 0 };

const inTurn = async (send: () => Promise<unknown>) => {
  writes.pending += 1;
  const turn = writes.last.then(send);
  writes.last = turn.catch(() => {});
  try {
    await turn;
  } finally {
    writes.pending -= 1;
  }
};

/** Tables aléatoires : à n'appeler que pour un MJ (403 pour les autres). */
export const useRandomTables = () => {
  const notifyError = useNotifyError();
  const { data: tables, error, mutate } = useSWR<RandomTable[]>(URL, fetcher);

  const createTable = async (
    table: Pick<RandomTable, 'name' | 'category' | 'die'>,
  ) => {
    const created = await request<RandomTable>('POST', URL, table);
    await mutate();
    return created;
  };

  /** Affichée tout de suite, puis enregistrée ; un refus relit le serveur. */
  const updateTable = async (
    id: string,
    patch: Partial<Omit<RandomTable, 'id'>>,
  ) => {
    void mutate(
      (current) => current?.map((t) => (t.id === id ? { ...t, ...patch } : t)),
      { revalidate: false },
    );
    try {
      await inTurn(() => request('PATCH', `${URL}/${id}`, patch));
    } catch (e) {
      notifyError(e);
    }
    // Une relecture pendant une autre écriture ferait revenir l'ancien texte.
    if (writes.pending === 0) await mutate();
  };

  const deleteTable = async (id: string) => {
    await inTurn(() => request('DELETE', `${URL}/${id}`));
    await mutate();
  };

  return {
    tables,
    error,
    retry: () => mutate(),
    createTable,
    updateTable,
    deleteTable,
  };
};
