import { useCatalog } from '@/lib/hooks/use-catalog';
import { useNotifyError } from '@/lib/hooks/use-notify-error';
import { Typography } from '@mui/material';
import { ReactNode } from 'react';
import SectionCard from '../molecules/section-card';
import CollectionTable, { type Column } from './collection-table';

interface Props<R extends { id: string; name?: string | null }> {
  title: string;
  hint?: ReactNode;
  /** Adresse des écritures : `/api/<path>`, `/api/<path>/<id>`. */
  path: string;
  rows: R[];
  columns: Column<R & Record<string, unknown>>[];
  /** Nom d'un nouvel élément, numéroté (« Nouvel aspect 1 »). */
  newName: string;
  /** Ses autres champs ; `null` : pas d'ajout possible pour l'instant. */
  defaults?: Record<string, unknown> | null;
  addLabel: string;
  emptyLabel: string;
}

/** Le premier nom libre : « Nouvel aspect 1 », puis 2… */
export const freeName = (
  prefix: string,
  rows: { name?: string | null }[],
): string => {
  const taken = new Set(rows.map((r) => r.name));
  let index = 1;
  while (taken.has(`${prefix} ${index}`)) index += 1;
  return `${prefix} ${index}`;
};

/** Une liste simple du catalogue, que le MJ modifie sur place. */
function CatalogTable<R extends { id: string; name?: string | null }>({
  title,
  hint,
  path,
  rows,
  columns,
  newName,
  defaults = {},
  addLabel,
  emptyLabel,
}: Props<R>) {
  const { write } = useCatalog();
  const notifyError = useNotifyError();
  const run = (...args: Parameters<typeof write>) => {
    write(...args).catch(notifyError);
  };

  return (
    <SectionCard title={title}>
      {hint && (
        <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
          {hint}
        </Typography>
      )}
      <CollectionTable
        rows={rows as (R & Record<string, unknown>)[]}
        columns={columns}
        editable
        onAdd={
          defaults
            ? () =>
                run('POST', path, {
                  ...defaults,
                  name: freeName(newName, rows),
                })
            : undefined
        }
        onUpdate={(id, patch) => run('PATCH', `${path}/${id}`, patch)}
        onDelete={(id) => run('DELETE', `${path}/${id}`)}
        addLabel={addLabel}
        emptyLabel={emptyLabel}
      />
    </SectionCard>
  );
}

export default CatalogTable;
