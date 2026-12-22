import { Catalog, CatalogEquipmentModel } from '@/lib/db/sheet';
import type { EquipmentKind } from '@/lib/sheet/equipment-models';
import useSWR from 'swr';
import fetcher, { request } from '../helpers/swr';

export const CATALOG_URL = '/api/catalog';

/** Catalogues de règles, chargés une fois et partagés par toute l'appli. */
export const useCatalog = () => {
  const {
    data: catalog,
    error,
    isLoading,
    mutate,
  } = useSWR<Catalog>(CATALOG_URL, fetcher, { revalidateOnFocus: false });

  /** Une écriture du MJ sur `/api/<path>`, puis relecture du catalogue. */
  const write = async (
    method: 'POST' | 'PATCH' | 'DELETE',
    path: string,
    body?: Record<string, unknown>,
  ) => {
    await request(method, `/api/${path}`, body);
    await mutate();
  };

  const createProperty = async (name: string) => {
    const property = await request<Catalog['properties'][number]>(
      'POST',
      '/api/properties',
      {
        name,
      },
    );
    await mutate();
    return property;
  };

  /** Écritures du MJ sur le catalogue d'équipement, puis relecture. */
  const createModel = async (model: {
    kind: EquipmentKind;
    category: string;
    name: string;
    data?: Record<string, unknown>;
  }) => {
    const created = await request<CatalogEquipmentModel>(
      'POST',
      '/api/equipment-models',
      model,
    );
    await mutate();
    return created;
  };

  const updateModel = async (
    id: string,
    patch: {
      category?: string;
      name?: string;
      data?: Record<string, unknown>;
      properties?: string[];
    },
  ) => {
    const updated = await request<CatalogEquipmentModel>(
      'PATCH',
      `/api/equipment-models/${id}`,
      patch,
    );
    await mutate();
    return updated;
  };

  const deleteModel = async (id: string) => {
    await request('DELETE', `/api/equipment-models/${id}`);
    await mutate();
  };

  return {
    catalog,
    error,
    isLoading,
    /** Relit les catalogues (après une erreur de lecture). */
    retry: () => mutate(),
    write,
    createProperty,
    createModel,
    updateModel,
    deleteModel,
  };
};
