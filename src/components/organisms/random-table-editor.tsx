import { useNotifyError } from '@/lib/hooks/use-notify-error';
import { useRandomTables } from '@/lib/hooks/use-random-tables';
import {
  byCategory,
  DICE,
  dieLabel,
  lostByResize,
  type RandomEntry,
  type RandomTable,
  rangeLabel,
  resize,
  setLast,
  withFirst,
} from '@/lib/random-tables';
import DeleteIcon from '@mui/icons-material/DeleteOutlineOutlined';
import { Box, MenuItem, Select, Typography } from '@mui/material';
import { ReactNode, useState } from 'react';
import EditableField from '../atoms/editable-field';
import DeleteConfirmation from '../molecules/_shared/delete-confirmation';
import MoreActions from '../molecules/_shared/more-actions';
import CollectionTable, { type Column } from './collection-table';

type Row = RandomEntry & { id: string; first: number } & Record<
    string,
    unknown
  >;

interface Props {
  table: RandomTable;
  tables: RandomTable[];
  onDeleted: () => void;
}

/** Un champ imprimé de l'en-tête : son libellé, puis sa valeur. */
const Field = ({ label, children }: { label: string; children: ReactNode }) => (
  <Box sx={{ minWidth: 0 }}>
    <Typography
      variant="overline"
      color="textSecondary"
      sx={{ display: 'block' }}
    >
      {label}
    </Typography>
    {children}
  </Box>
);

/** Une table aléatoire du catalogue : son dé, ses plages, leurs effets. */
const RandomTableEditor = ({ table, tables, onDeleted }: Props) => {
  const { updateTable, deleteTable } = useRandomTables();
  const notifyError = useNotifyError();
  const [deleting, setDeleting] = useState(false);
  /** Un dé plus petit qui effacerait des entrées écrites : on demande. */
  const [smaller, setSmaller] = useState<number | null>(null);

  const { entries } = table;
  const rows: Row[] = withFirst(entries).map((e) => ({
    ...e,
    // Une plage qui s'étend garde sa première face, donc sa ligne.
    id: String(e.first),
  }));

  const save = (patch: Partial<RandomTable>) =>
    void updateTable(table.id, patch);

  const indexOf = (id: string) => rows.findIndex((r) => r.id === id);

  const changeLast = (id: string, raw: string) => {
    try {
      save({
        entries: setLast(entries, indexOf(id), Number(raw || Number.NaN)),
      });
    } catch (e) {
      notifyError(e);
    }
  };

  const changeEntry = (id: string, patch: Partial<RandomEntry>) => {
    const index = indexOf(id);
    save({
      entries: entries.map((e, i) => (i === index ? { ...e, ...patch } : e)),
    });
  };

  const changeDie = (die: number) =>
    save({ die, entries: resize(entries, die) });

  const lost = smaller === null ? [] : lostByResize(entries, smaller);

  const targets = byCategory(tables).flatMap((group) =>
    group.tables.map((t) => ({
      value: t.id,
      label:
        t.id === table.id
          ? `${t.name} (cette table)`
          : [group.category, t.name].filter(Boolean).join(' › '),
    })),
  );

  const columns: Column<Row>[] = [
    {
      key: 'last',
      label: dieLabel(table.die),
      width: '7rem',
      render: (row) => (
        <Box
          sx={{ display: 'flex', alignItems: 'baseline', whiteSpace: 'nowrap' }}
        >
          {row.first !== row.last && (
            <Typography variant="numeral" component="span">
              {row.first}–
            </Typography>
          )}
          {row.first === table.die ? (
            // La dernière face, seule : rien à étendre.
            <Typography variant="numeral" component="span">
              {row.last}
            </Typography>
          ) : (
            <EditableField
              value={row.last}
              type="number"
              aria-label={`la fin de la plage ${rangeLabel(row.first, row.last)}`}
              onChange={(raw) => changeLast(row.id, raw)}
            />
          )}
        </Box>
      ),
    },
    {
      key: 'text',
      label: 'Effet',
      type: 'multiline',
      minWidth: '14rem',
      render: (row) => (
        <EditableField
          value={row.text}
          type="multiline"
          placeholder="Écrire l’effet"
          fullWidth
          aria-label={`l’effet de ${rangeLabel(row.first, row.last)}`}
          onChange={(text) => changeEntry(row.id, { text })}
        />
      ),
    },
    {
      key: 'targetId',
      label: 'Mène à',
      type: 'select',
      options: targets,
      width: '14rem',
    },
  ];

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1 }}>
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexWrap: 'wrap',
            columnGap: 4,
            rowGap: 1,
          }}
        >
          <Field label="Nom">
            <EditableField
              value={table.name}
              aria-label="le nom de la table"
              onChange={(name) => name.trim() && save({ name: name.trim() })}
            />
          </Field>
          <Field label="Catégorie">
            <EditableField
              value={table.category}
              placeholder="Sans catégorie"
              aria-label="la catégorie de la table"
              suggestions={byCategory(tables)
                .map((g) => g.category)
                .filter(Boolean)}
              onChange={(category) => save({ category: category.trim() })}
            />
          </Field>
          <Field label="Dé">
            <Select
              variant="standard"
              size="small"
              value={table.die}
              inputProps={{ 'aria-label': 'Dé' }}
              onChange={(e) => {
                const die = Number(e.target.value);
                if (lostByResize(entries, die).length) setSmaller(die);
                else changeDie(die);
              }}
            >
              {DICE.map((d) => (
                <MenuItem key={d} value={d}>
                  {dieLabel(d)}
                </MenuItem>
              ))}
            </Select>
          </Field>
        </Box>
        <MoreActions
          label={`Actions sur « ${table.name} »`}
          actions={[
            {
              label: 'Supprimer la table',
              icon: <DeleteIcon fontSize="small" />,
              danger: true,
              onClick: () => setDeleting(true),
            },
          ]}
        />
      </Box>
      <Typography variant="body2" color="textSecondary">
        Pour une plage, change le nombre de sa première ligne pour celui où elle
        finit{'\u00a0'}: 4 sur la ligne 1 donne 1–4, et les lignes 2 à 4 s’y
        fondent.
      </Typography>
      <CollectionTable<Row>
        rows={rows}
        columns={columns}
        editable
        deletable={false}
        onUpdate={(id, { targetId }) => changeEntry(id, { targetId })}
        onDelete={() => {}}
      />
      <DeleteConfirmation
        open={deleting}
        onClose={() => setDeleting(false)}
        message={`Supprimer « ${table.name} » et ses entrées\u00a0? Cette action est irréversible.`}
        confirmLabel="Supprimer la table"
        waitForResult
        onValidated={async () => {
          try {
            await deleteTable(table.id);
            onDeleted();
          } catch (e) {
            notifyError(e);
          }
        }}
      />
      <DeleteConfirmation
        open={smaller !== null}
        onClose={() => setSmaller(null)}
        title={smaller === null ? '' : `Passer au ${dieLabel(smaller)}`}
        message={
          lost.length === 1
            ? `L'entrée ${rangeLabel(lost[0].first, lost[0].last)} est écrite et n'aura plus de face\u00a0: elle sera effacée.`
            : `${lost.length} entrées écrites n'auront plus de face\u00a0: elles seront effacées.`
        }
        confirmLabel="Changer de dé"
        onValidated={() => {
          if (smaller !== null) changeDie(smaller);
        }}
      />
    </Box>
  );
};

export default RandomTableEditor;
