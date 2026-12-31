import { RULES } from '@/theme/theme';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutlineOutlined';
import RestoreIcon from '@mui/icons-material/SettingsBackupRestore';
import StrikeIcon from '@mui/icons-material/StrikethroughS';
import WarningIcon from '@mui/icons-material/WarningAmber';
import {
  Box,
  Button,
  Checkbox,
  MenuItem,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { ReactNode, useState } from 'react';
import EditableField from '../atoms/editable-field';
import { LostNote, Struck } from '../atoms/struck';
import DeleteConfirmation from '../molecules/_shared/delete-confirmation';
import MoreActions, { MoreAction } from '../molecules/_shared/more-actions';

type Row = { id: string } & Record<string, unknown>;

export interface Column<R extends Row> {
  key: keyof R & string;
  label: string;
  /**
   * Titre qui dépend de la ligne (Cœurs ou Consciences d'un golem) : les
   * lignes de même titre se suivent, sous leur propre en-tête, dans l'ordre
   * de `labels`.
   */
  variants?: { labels: string[]; of: (row: R) => string };
  type?: 'text' | 'number' | 'multiline' | 'boolean' | 'select';
  options?: { value: string; label: string }[];
  /** Pour un `select` : pas de choix vide. */
  required?: boolean;
  /** Pour un `select` : ramène une valeur stockée vers une option. */
  normalize?: (value: unknown) => string | null;
  /** Affichage personnalisé (en lecture seule). */
  render?: (row: R) => ReactNode;
  /** Texte affiché à la place de la valeur brute (ex. chiffres romains). */
  display?: (row: R) => string | undefined;
  tooltip?: string;
  width?: number | string;
  /** Largeur sous laquelle la colonne ne descend pas (défaut pour `name`). */
  minWidth?: number | string;
  align?: 'left' | 'center' | 'right';
  /** Un avertissement sur la valeur (non bloquant), en icône à côté. */
  warning?: (row: R) => string | null;
}

// Un nom écrit à la main se coupe en deux lignes au plus, jamais mot par mot
// (« Bâton du Reflet ») : quand la place manque, le tableau défile.
const NAME_MIN_WIDTH = '9rem';

interface Props<R extends Row> {
  title?: ReactNode;
  rows: R[];
  columns: Column<R>[];
  editable: boolean;
  onAdd?: () => void;
  onUpdate: (id: string, patch: Partial<R>) => void;
  onDelete: (id: string) => void;
  addLabel?: string;
  emptyLabel?: string;
  footer?: ReactNode;
  itemLabel?: (row: R) => string;
  /** Faux : pas de bouton de suppression (ex. élément validé, joueur·euse). */
  deletable?: boolean;
  /** Faux : pas de confirmation (un autre dialogue s'en charge). */
  confirmDelete?: boolean;
  /**
   * MJ : rayer un élément (il reste sur la fiche, barré et sans effet) et le
   * rétablir. Seul le MJ supprime un élément rayé.
   */
  onStrike?: (id: string) => void;
  onRestore?: (id: string) => void;
}

/** Rayé par le MJ (voir src/lib/rules/lost.ts). */
const isStruck = (row: Row) => !!row.lostAt;

const toValue = (type: Column<Row>['type'], raw: string) => {
  if (type === 'number') return raw === '' ? null : Number(raw);
  return raw;
};

function CollectionTable<R extends Row>({
  title,
  rows,
  columns,
  editable,
  onAdd,
  onUpdate,
  onDelete,
  addLabel = 'Ajouter',
  emptyLabel = 'Rien pour le moment.',
  footer,
  itemLabel,
  deletable = true,
  confirmDelete = true,
  onStrike,
  onRestore,
}: Props<R>) {
  const [toDelete, setToDelete] = useState<R | null>(null);
  // Sur téléphone, un tableau de quinze colonnes ne se lit qu'en défilant de
  // côté : chaque ligne devient un bloc sur la feuille, le nom en tête.
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));

  /** Une ligne rayée ne se modifie plus : le MJ la rétablit d'abord. */
  const renderCell = (row: R, column: Column<R>) => {
    const lost = isStruck(row);
    if (lost) return <Struck>{renderValue(row, column, false)}</Struck>;
    const warning = column.warning?.(row);
    if (!warning) return renderValue(row, column, editable);
    return (
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
        {renderValue(row, column, editable)}
        <Tooltip title={warning}>
          <WarningIcon color="warning" fontSize="small" />
        </Tooltip>
      </Box>
    );
  };

  const renderValue = (row: R, column: Column<R>, editable: boolean) => {
    if (column.render) return column.render(row);
    const value = row[column.key] as string | number | boolean | null;

    if (column.type === 'boolean') {
      return (
        <Checkbox
          size="small"
          checked={!!value}
          disabled={!editable}
          onChange={(e) =>
            onUpdate(row.id, { [column.key]: e.target.checked } as Partial<R>)
          }
          slotProps={{
            input: { 'aria-label': column.label },
          }}
        />
      );
    }

    if (column.type === 'select') {
      const selected = column.normalize
        ? column.normalize(value)
        : (value as string);
      const option = column.options?.find((o) => o.value === selected);
      if (!editable) return option?.label ?? '-';
      return (
        <Select
          size="small"
          variant="standard"
          value={option ? selected : ''}
          displayEmpty
          onChange={(e) =>
            onUpdate(row.id, {
              [column.key]: e.target.value || null,
            } as Partial<R>)
          }
          inputProps={{ 'aria-label': column.label }}
        >
          {!column.required && (
            <MenuItem value="">
              <Box component="span" sx={{ color: 'text.secondary' }}>
                -
              </Box>
            </MenuItem>
          )}
          {column.options?.map((o) => (
            <MenuItem key={o.value} value={o.value}>
              {o.label}
            </MenuItem>
          ))}
        </Select>
      );
    }

    return (
      <EditableField
        value={value as string | number | null}
        display={column.display?.(row)}
        type={column.type ?? 'text'}
        editable={editable}
        aria-label={column.label}
        inCell
        minWidth={column.type === 'number' ? 50 : 100}
        onChange={(raw) =>
          onUpdate(row.id, {
            [column.key]: toValue(column.type, raw),
          } as Partial<R>)
        }
      />
    );
  };

  /** Le titre d'une colonne, celui de la ligne quand il en dépend. */
  const columnLabel = (column: Column<R>, row?: R) => {
    const text = (row && column.variants?.of(row)) ?? column.label;
    return column.tooltip ? (
      <Tooltip title={column.tooltip} arrow>
        <span style={{ textDecoration: 'underline dotted' }}>{text}</span>
      </Tooltip>
    ) : (
      text
    );
  };

  // Un groupe par titre variable ; un seul, avec toutes les lignes, sinon.
  const variants = columns.find((c) => c.variants)?.variants;
  const groups = variants
    ? variants.labels
        .map((l) => rows.filter((row) => variants.of(row) === l))
        .filter((group) => group.length > 0)
    : [rows];
  const ordered = groups.flat();

  const label = (row: R) =>
    (itemLabel?.(row) ?? (row.name as string)) || 'cet élément';

  // Rayer et rétablir (MJ), supprimer : rangés dans le menu de la ligne.
  // Un élément rayé garde la trace de ce qui a été perdu : seul le MJ le
  // supprime, et toujours après confirmation.
  const actionsFor = (row: R): MoreAction[] => {
    const remove: MoreAction = {
      label: 'Supprimer',
      icon: <DeleteIcon fontSize="small" />,
      danger: true,
      onClick: () =>
        confirmDelete || isStruck(row) ? setToDelete(row) : onDelete(row.id),
    };
    if (isStruck(row)) {
      return [
        ...(onRestore
          ? [
              {
                label: 'Rétablir',
                icon: <RestoreIcon fontSize="small" />,
                onClick: () => onRestore(row.id),
              },
            ]
          : []),
        ...(onStrike && deletable ? [remove] : []),
      ];
    }
    return [
      ...(onStrike
        ? [
            {
              label: 'Rayer',
              icon: <StrikeIcon fontSize="small" />,
              onClick: () => onStrike(row.id),
            },
          ]
        : []),
      ...(deletable ? [remove] : []),
    ];
  };

  const hasActions = editable && (deletable || !!onStrike);

  const rowActions = (row: R) => {
    if (!editable) return null;
    const actions = actionsFor(row);
    return actions.length ? (
      <MoreActions
        size="small"
        label={`Actions sur « ${label(row)} »`}
        actions={actions}
      />
    ) : null;
  };

  /** Sous le nom d'un élément rayé : ce qu'il a fait perdre. */
  const lostNote = (row: R) =>
    isStruck(row) && (
      <LostNote
        lostAt={row.lostAt as string}
        lostXp={row.lostXp as number | null | undefined}
      />
    );

  // Téléphone : le nom (ou la première colonne) en tête de bloc, les cases à
  // cocher devant lui, la corbeille au bout ; le reste en libellés et valeurs.
  const titleColumn =
    columns.find((c) => c.key === 'name') ??
    columns.find((c) => c.type !== 'boolean') ??
    columns[0];
  const leadColumns = columns.filter(
    (c) => c.type === 'boolean' && c !== titleColumn,
  );
  const fieldColumns = columns.filter(
    (c) => c !== titleColumn && !leadColumns.includes(c),
  );

  const list = (
    <Box
      component="ul"
      sx={{
        listStyle: 'none',
        m: 0,
        p: 0,
        borderTop: RULES.group,
      }}
    >
      {rows.length === 0 && (
        <Box
          component="li"
          sx={{ py: 1, borderBottom: 1, borderColor: 'rule' }}
        >
          <Typography variant="body2" color="textSecondary">
            {emptyLabel}
          </Typography>
        </Box>
      )}
      {ordered.map((row) => (
        <Box
          component="li"
          key={row.id}
          sx={{ py: 1, borderBottom: 1, borderColor: 'rule' }}
        >
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            {leadColumns.map((column) => (
              <Box
                key={column.key}
                sx={{ display: 'flex', alignItems: 'center', ml: -1 }}
              >
                {renderCell(row, column)}
                <Typography
                  variant="overline"
                  color="textSecondary"
                  aria-hidden
                >
                  {column.label}
                </Typography>
              </Box>
            ))}
            <Box sx={{ flex: 1, minWidth: 0 }}>
              {renderCell(row, titleColumn)}
              {lostNote(row)}
            </Box>
            {rowActions(row)}
          </Box>
          {fieldColumns.length > 0 && (
            <Box
              component="dl"
              sx={{
                m: 0,
                mt: 0.5,
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(7.5rem, 1fr))',
                columnGap: 2,
                rowGap: 1,
              }}
            >
              {fieldColumns.map((column) => (
                <Box
                  key={column.key}
                  sx={{
                    minWidth: 0,
                    ...(column.type === 'multiline' && {
                      gridColumn: '1 / -1',
                    }),
                  }}
                >
                  <Typography
                    component="dt"
                    variant="overline"
                    color="textSecondary"
                    sx={{ display: 'block' }}
                  >
                    {columnLabel(column, row)}
                  </Typography>
                  <Box component="dd" sx={{ m: 0 }}>
                    {renderCell(row, column)}
                  </Box>
                </Box>
              ))}
            </Box>
          )}
        </Box>
      ))}
    </Box>
  );

  /** L'en-tête d'un groupe ; ceux d'après le premier sont dans le corps. */
  const headerRow = (group: R[], inBody = false) => (
    <TableRow key={`header-${group[0]?.id}`}>
      {columns.map((column) => (
        <TableCell
          key={column.key}
          variant="head"
          component="th"
          scope="col"
          align={column.align}
          sx={{
            width: column.width,
            minWidth:
              column.minWidth ??
              (column.key === 'name' ? NAME_MIN_WIDTH : undefined),
            ...(inBody && { pt: 3 }),
          }}
        >
          {columnLabel(column, group[0])}
        </TableCell>
      ))}
      {hasActions && <TableCell variant="head" sx={{ width: 40 }} />}
    </TableRow>
  );

  return (
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 1,
        width: '100%',
      }}
    >
      {title &&
        (typeof title === 'string' ? (
          <Typography variant="h5">{title}</Typography>
        ) : (
          title
        ))}
      {phone ? (
        list
      ) : (
        <TableContainer>
          <Table size="small">
            <TableHead>{headerRow(groups[0] ?? [])}</TableHead>
            <TableBody>
              {rows.length === 0 && (
                <TableRow>
                  <TableCell colSpan={columns.length + 1}>
                    <Typography variant="body2" color="textSecondary">
                      {emptyLabel}
                    </Typography>
                  </TableCell>
                </TableRow>
              )}
              {groups.flatMap((group, g) => [
                ...(g > 0 ? [headerRow(group, true)] : []),
                ...group.map((row) => (
                  <TableRow key={row.id} hover>
                    {columns.map((column) => (
                      <TableCell key={column.key} align={column.align}>
                        {renderCell(row, column)}
                        {column === titleColumn && lostNote(row)}
                      </TableCell>
                    ))}
                    {hasActions && (
                      <TableCell padding="none">{rowActions(row)}</TableCell>
                    )}
                  </TableRow>
                )),
              ])}
            </TableBody>
          </Table>
        </TableContainer>
      )}
      {footer}
      {editable && onAdd && (
        <Box>
          <Button size="small" startIcon={<AddIcon />} onClick={onAdd}>
            {addLabel}
          </Button>
        </Box>
      )}
      <DeleteConfirmation
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        onValidated={() => toDelete && onDelete(toDelete.id)}
        message={
          toDelete && isStruck(toDelete)
            ? `Supprimer « ${label(toDelete)} » ? L'élément rayé disparaît de la fiche ; l'XP perdue reste au journal.`
            : `Supprimer « ${toDelete ? label(toDelete) : 'cet élément'} » ?`
        }
      />
    </Box>
  );
}

export default CollectionTable;
