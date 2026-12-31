import { useCatalog } from '@/lib/hooks/use-catalog';
import { useNotifyError } from '@/lib/hooks/use-notify-error';
import type { CatalogEquipmentModel } from '@/lib/db/sheet';
import {
  ARMOR_COVERAGE_OPTIONS,
  ARMOR_WEIGHT_OPTIONS,
  PREREQUISITE_STAT_OPTIONS,
} from '@/lib/sheet/display';
import {
  type EquipmentKind,
  hasProperties,
  KIND_LABELS,
} from '@/lib/sheet/equipment-models';
import {
  GOLEM_CORE_LABELS,
  GOLEM_KIND_OPTIONS,
  GOLEM_LISTS,
  GOLEM_PART_LABELS,
  golemCore,
  type GolemPartKind,
} from '@/lib/sheet/golems';
import { Typography } from '@mui/material';
import GolemPartsPicker from '../molecules/golem-parts-picker';
import PropertyPicker, { type Property } from '../molecules/property-picker';
import SectionCard from '../molecules/section-card';
import { freeName } from './catalog-table';
import CollectionTable, { type Column } from './collection-table';

/** Un modèle à plat : ses champs (`data`) au niveau du nom. */
type ModelRow = {
  id: string;
  category: string;
  name: string;
  properties: Property[];
} & Record<string, unknown>;

const toRow = (model: CatalogEquipmentModel): ModelRow => ({
  ...(model.data as Record<string, unknown>),
  id: model.id,
  category: model.category,
  name: model.name,
  properties: model.properties,
});

const n = (key: string, label: string, tooltip?: string): Column<ModelRow> => ({
  key,
  label,
  type: 'number',
  tooltip,
});

const PREREQUISITE: Column<ModelRow>[] = [
  {
    key: 'prerequisite_stat',
    label: 'Prérequis',
    type: 'select',
    options: PREREQUISITE_STAT_OPTIONS,
  },
  n('prerequisite_value', 'Valeur'),
];

const COLUMNS: Record<EquipmentKind, Column<ModelRow>[]> = {
  MELEE: [
    n('damage', 'Dégâts'),
    n('extend', 'Allonge'),
    n('bulk', 'Enc. (%)'),
    n('solidity', 'Solidité'),
    ...PREREQUISITE,
    n(
      'prerequisite_value_alt',
      'À deux mains',
      'Arme Hybride : valeur requise à deux mains',
    ),
  ],
  RANGE: [
    {
      key: 'damage',
      label: 'Dégâts',
      tooltip: 'Un nombre, ou des dés : « 2d10 »',
    },
    n('penetration_damage', 'Pénétration'),
    n('velocity', 'Vélocité'),
    {
      key: 'rate',
      label: 'Cadence',
      tooltip: '« 1/3 », « 6/9 », « 30 - 1/3/10 »',
    },
    n('low_range', 'Courte'),
    n('medium_range', 'Moyenne'),
    n('long_range', 'Longue'),
    n(
      'range_factor',
      'Jet ×',
      'Arme de jet : portée = (Force / 5) × ce facteur',
    ),
    n('bulk', 'Enc. (%)'),
    n('solidity', 'Solidité'),
    ...PREREQUISITE,
  ],
  ARMOR: [
    {
      key: 'weight',
      label: 'Poids',
      type: 'select',
      options: ARMOR_WEIGHT_OPTIONS,
    },
    {
      key: 'coverage',
      label: 'Couverture',
      type: 'select',
      options: ARMOR_COVERAGE_OPTIONS,
    },
    n('index', 'Indice'),
    n('protection', 'Protection'),
    n('bulk', 'Enc. (%)'),
    n('solidity', 'Solidité'),
    ...PREREQUISITE,
  ],
  // Les colonnes de la fiche (spells-card.tsx, golems-card.tsx).
  SPELL: [
    { key: 'incantation', label: 'Incantation' },
    { key: 'targeting', label: 'Ciblage' },
    { key: 'duration', label: 'Durée' },
    { key: 'effect', label: 'Effets', type: 'multiline' },
  ],
  // Ses listes d'éléments s'ajoutent dans KindTable.
  GOLEM: [
    {
      key: 'kind',
      label: 'Type',
      type: 'select',
      required: true,
      normalize: (value) => (value as string) ?? 'SOUL',
      options: GOLEM_KIND_OPTIONS,
      minWidth: '9rem',
    },
  ],
};

const KindTable = ({ kind }: { kind: EquipmentKind }) => {
  const { catalog, createModel, updateModel, deleteModel } = useCatalog();
  const notifyError = useNotifyError();
  const models = (catalog?.equipmentModels ?? []).filter(
    (m) => m.kind === kind,
  );
  const rows = models.map(toRow);

  const run = (action: () => Promise<unknown>) => {
    action().catch(notifyError);
  };

  const update = (id: string, patch: Partial<ModelRow>) => {
    const model = models.find((m) => m.id === id);
    if (!model) return;
    const { category, name, ...fields } = patch;
    run(() =>
      updateModel(id, {
        ...(category !== undefined ? { category } : {}),
        ...(name !== undefined ? { name } : {}),
        ...(Object.keys(fields).length
          ? { data: { ...(model.data as object), ...fields } }
          : {}),
      }),
    );
  };

  const add = () =>
    run(() =>
      createModel({
        kind,
        category: models.at(-1)?.category ?? 'Divers',
        name: freeName('Nouveau modèle', models),
      }),
    );

  const properties: Column<ModelRow> = {
    key: 'properties',
    label: 'Propriétés',
    render: (row) => (
      <PropertyPicker
        value={row.properties}
        editable
        onChange={(ids) => run(() => updateModel(row.id, { properties: ids }))}
      />
    ),
  };

  const golemColumn = (
    label: string,
    partOf: (row: ModelRow) => GolemPartKind,
  ): Column<ModelRow> => ({
    key: label,
    label,
    type: 'multiline',
    render: (row) => {
      const part = partOf(row);
      const list = GOLEM_LISTS[part];
      return (
        <GolemPartsPicker
          key={part}
          kind={part}
          value={(row[list] as string[] | undefined) ?? []}
          editable
          onChange={(entries) => update(row.id, { [list]: entries })}
        />
      );
    },
  });
  const golemParts = [
    golemColumn(GOLEM_PART_LABELS.ARTEFACT, () => 'ARTEFACT'),
    golemColumn(GOLEM_PART_LABELS.SYMBIOSIS, () => 'SYMBIOSIS'),
    {
      ...golemColumn(GOLEM_CORE_LABELS[0], (row) =>
        golemCore(row.kind as string),
      ),
      variants: {
        labels: GOLEM_CORE_LABELS,
        of: (row: ModelRow) => GOLEM_PART_LABELS[golemCore(row.kind as string)],
      },
    },
  ];

  return (
    <SectionCard title={KIND_LABELS[kind]}>
      <CollectionTable<ModelRow>
        rows={rows}
        editable
        columns={[
          { key: 'category', label: 'Catégorie', minWidth: '8rem' },
          { key: 'name', label: 'Nom' },
          ...COLUMNS[kind],
          ...(kind === 'GOLEM' ? golemParts : []),
          ...(hasProperties(kind) ? [properties] : []),
        ]}
        onAdd={add}
        onUpdate={update}
        onDelete={(id) => run(() => deleteModel(id))}
        addLabel="Ajouter un modèle"
        emptyLabel="Aucun modèle."
      />
    </SectionCard>
  );
};

/**
 * Modèles d'équipement, de sortilèges ou de golems que la fiche propose
 * (« Ajouter depuis le catalogue »). Modifier un modèle ne touche pas les
 * fiches qui l'ont déjà ajouté.
 */
const EquipmentCatalog = ({ kinds }: { kinds: EquipmentKind[] }) => (
  <>
    <Typography variant="body2" color="textSecondary">
      Les joueurs ajoutent ces modèles à leur fiche, puis les ajustent. Modifier
      un modèle ne change pas les fiches qui l’ont déjà.
    </Typography>
    {kinds.map((kind) => (
      <KindTable key={kind} kind={kind} />
    ))}
  </>
);

export default EquipmentCatalog;
