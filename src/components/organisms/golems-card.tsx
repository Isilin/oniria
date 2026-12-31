import { useSheet } from '@/lib/hooks/use-sheet';
import { GOLEM_PARTS_MAX } from '@/lib/sheet/fields';
import {
  GOLEM_KIND_OPTIONS,
  GOLEM_LISTS,
  GOLEM_PART_LABELS,
  golemCore,
  type GolemPartKind,
} from '@/lib/sheet/golems';
import { Box, Typography } from '@mui/material';
import { Struck } from '../atoms/struck';
import CatalogPicker from '../molecules/catalog-picker';
import GolemPartsPicker from '../molecules/golem-parts-picker';
import SectionCard from '../molecules/section-card';
import SheetCollection from './sheet-collection';

/** L'équipement de la fiche lié à un golem (choisi dans l'inventaire). */
const LinkedEquipment = ({ id, golemId }: { id: string; golemId: string }) => {
  const { sheet } = useSheet(id);
  const linked = [
    ...sheet.meleeWeapons,
    ...sheet.rangeWeapons,
    ...sheet.armors,
  ].filter((e) => e.golemId === golemId);
  if (!linked.length) return '-';
  return linked.map((e) => (
    <Typography key={e.id} variant="body2">
      {e.lostAt ? (
        <Struck>{e.name || 'Sans nom'}</Struck>
      ) : (
        e.name || 'Sans nom'
      )}
    </Typography>
  ));
};

/** Les golems de la fiche, d'âme ou d'esprit. */
const GolemsCard = ({ id }: { id: string }) => {
  const { canEdit, updateItem } = useSheet(id);

  const parts = (
    row: { id: string; lostAt: unknown } & Record<string, unknown>,
    kind: GolemPartKind,
  ) => {
    const list = GOLEM_LISTS[kind];
    return (
      <GolemPartsPicker
        // Changer de type change de liste : le texte en cours ne suit pas.
        key={kind}
        kind={kind}
        value={row[list] as string[]}
        editable={canEdit && !row.lostAt}
        onChange={(entries) =>
          updateItem('golems', row.id, { [list]: entries })
        }
      />
    );
  };

  return (
    <SectionCard title="Golems">
      <SheetCollection
        id={id}
        collection="golems"
        footer={<CatalogPicker id={id} kind="GOLEM" />}
        addLabel="Ajouter un golem"
        emptyLabel="Aucun golem."
        columns={[
          { key: 'name', label: 'Nom' },
          {
            key: 'kind',
            label: 'Type',
            type: 'select',
            required: true,
            options: GOLEM_KIND_OPTIONS,
            minWidth: '9rem',
          },
          {
            key: 'artefacts',
            label: GOLEM_PART_LABELS.ARTEFACT,
            type: 'multiline',
            tooltip: `${GOLEM_PARTS_MAX} au plus.`,
            render: (row) => parts(row, 'ARTEFACT'),
          },
          {
            key: 'symbioses',
            label: GOLEM_PART_LABELS.SYMBIOSIS,
            type: 'multiline',
            tooltip: `${GOLEM_PARTS_MAX} au plus.`,
            render: (row) => parts(row, 'SYMBIOSIS'),
          },
          {
            key: 'hearts',
            label: 'Cœurs / Consciences',
            type: 'multiline',
            tooltip: `Des cœurs pour un golem d'âme, des consciences pour un golem d'esprit. ${GOLEM_PARTS_MAX} au plus.`,
            render: (row) => {
              const kind = golemCore(row.kind);
              return (
                <Box>
                  <Typography variant="caption" color="textSecondary">
                    {GOLEM_PART_LABELS[kind]}
                  </Typography>
                  {parts(row, kind)}
                </Box>
              );
            },
          },
          {
            key: 'sheetId',
            label: 'Équipement lié',
            tooltip:
              "L'arme ou l'armure se lie au golem dans l'onglet Inventaire, colonne Golem.",
            render: (row) => <LinkedEquipment id={id} golemId={row.id} />,
          },
        ]}
      />
    </SectionCard>
  );
};

export default GolemsCard;
