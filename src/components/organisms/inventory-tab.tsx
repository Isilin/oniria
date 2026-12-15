import { useCatalog } from '@/lib/hooks/use-catalog';
import { useSheet } from '@/lib/hooks/use-sheet';
import { hasOeuvre, qualityWarning, thrownRange } from '@/lib/rules';
import type { CatalogEquipmentModel } from '@/lib/db/sheet';
import {
  type EquipmentKind,
  itemFromModel,
  KIND_COLLECTION,
} from '@/lib/sheet/equipment-models';
import {
  ARMOR_COVERAGE_OPTIONS,
  ARMOR_WEIGHT_OPTIONS,
  PREREQUISITE_STAT_OPTIONS,
  prerequisiteOf,
} from '@/lib/sheet/display';
import WarningIcon from '@mui/icons-material/WarningAmber';
import {
  Autocomplete,
  Box,
  MenuItem,
  Select,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import EditableField from '../atoms/editable-field';
import SectionCard from '../molecules/section-card';
import PropertyPicker, { type Property } from '../molecules/property-picker';
import SheetField from '../molecules/sheet-field';
import { Column } from './collection-table';
import SheetCollection from './sheet-collection';

type Equipment = {
  id: string;
  prerequisite_stat?: string | null;
  prerequisite_value?: number | null;
  prerequisite_value_alt?: number | null;
  properties?: Property[];
} & Record<string, unknown>;

type EquipmentCollection = 'armors' | 'meleeWeapons' | 'rangeWeapons';

/** Propriétés de l'équipement : un équipement rayé ne se modifie plus. */
const Properties = ({
  id,
  row,
  onChange,
}: {
  id: string;
  row: Equipment;
  onChange: (ids: string[]) => void;
}) => {
  const { canEdit } = useSheet(id);
  return (
    <PropertyPicker
      value={row.properties ?? []}
      editable={canEdit && !row.lostAt}
      onChange={onChange}
    />
  );
};

/**
 * Ajoute une ligne pré-remplie depuis le catalogue du MJ, groupé par
 * catégorie. La ligne reste ensuite modifiable sur la fiche.
 */
const CatalogPicker = ({ id, kind }: { id: string; kind: EquipmentKind }) => {
  const { canEdit, createItem } = useSheet(id);
  const { catalog } = useCatalog();
  const models = (catalog?.equipmentModels ?? []).filter(
    (m) => m.kind === kind,
  );
  if (!canEdit || models.length === 0) return null;
  return (
    <Autocomplete<CatalogEquipmentModel>
      size="small"
      sx={{ minWidth: 260, maxWidth: 360 }}
      options={models}
      groupBy={(m) => m.category}
      getOptionLabel={(m) => m.name}
      value={null}
      blurOnSelect
      onChange={(_, model) => {
        if (model) {
          void createItem(KIND_COLLECTION[kind], itemFromModel(model));
        }
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          variant="standard"
          placeholder="Ajouter depuis le catalogue…"
          slotProps={{
            ...params.slotProps,
            htmlInput: {
              ...params.slotProps.htmlInput,
              'aria-label': 'Ajouter depuis le catalogue',
            },
          }}
        />
      )}
    />
  );
};

const Prerequisite = ({
  id,
  row,
  onChange,
  hybrid = false,
}: {
  id: string;
  row: Equipment;
  onChange: (patch: Partial<Equipment>) => void;
  /** Arme de mêlée : une seconde valeur, à deux mains (« For 50/30 »). */
  hybrid?: boolean;
}) => {
  const { computed, canEdit: canEditSheet } = useSheet(id);
  const canEdit = canEditSheet && !row.lostAt;
  const { stat, text, met, twoHandedOnly } = prerequisiteOf(
    row,
    computed.values,
  );

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.5,
      }}
    >
      {canEdit ? (
        <>
          <Select
            size="small"
            variant="standard"
            value={stat?.key ?? ''}
            displayEmpty
            onChange={(e) =>
              onChange({ prerequisite_stat: e.target.value || null })
            }
            inputProps={{ 'aria-label': 'Caractère requis' }}
          >
            <MenuItem value="">
              <Box component="span" sx={{ color: 'text.secondary' }}>
                -
              </Box>
            </MenuItem>
            {PREREQUISITE_STAT_OPTIONS.map((o) => (
              <MenuItem key={o.value} value={o.value}>
                {o.label}
              </MenuItem>
            ))}
          </Select>
          <EditableField
            value={row.prerequisite_value}
            type="number"
            minWidth={50}
            aria-label="Valeur requise"
            onChange={(raw) =>
              onChange({ prerequisite_value: raw === '' ? null : Number(raw) })
            }
          />
          {hybrid && (
            <Tooltip title="Arme Hybride : valeur requise à deux mains">
              <Box component="span" sx={{ display: 'inline-flex' }}>
                /
                <EditableField
                  value={row.prerequisite_value_alt}
                  type="number"
                  minWidth={40}
                  aria-label="Valeur requise à deux mains"
                  onChange={(raw) =>
                    onChange({
                      prerequisite_value_alt: raw === '' ? null : Number(raw),
                    })
                  }
                />
              </Box>
            </Tooltip>
          )}
        </>
      ) : (
        <Typography variant="body1" component="span">
          {text}
        </Typography>
      )}
      {twoHandedOnly && stat && (
        <Tooltip
          title={`${stat.label} suffisante à deux mains seulement (${computed.values[stat.key]} / ${row.prerequisite_value})`}
        >
          <WarningIcon color="info" fontSize="small" />
        </Tooltip>
      )}
      {!met && stat && (
        <Tooltip
          title={`${stat.label} insuffisante (${computed.values[stat.key]} / ${row.prerequisite_value})`}
        >
          <WarningIcon color="warning" fontSize="small" />
        </Tooltip>
      )}
    </Box>
  );
};

const InventoryTab = ({ id }: { id: string }) => {
  const { sheet, computed, updateItem } = useSheet(id);
  const oeuvre = hasOeuvre(sheet?.skills ?? []);

  const propertiesColumn = (
    collection: EquipmentCollection,
  ): Column<Equipment> => ({
    key: 'properties',
    label: 'Propriétés',
    render: (row) => (
      <Properties
        id={id}
        row={row}
        onChange={(ids) => updateItem(collection, row.id, { properties: ids })}
      />
    ),
  });

  const prerequisiteColumn = (
    collection: EquipmentCollection,
  ): Column<Equipment> => ({
    key: 'prerequisite_stat',
    label: 'Prérequis',
    render: (row) => (
      <Prerequisite
        id={id}
        row={row}
        hybrid={
          collection === 'meleeWeapons' &&
          (row.prerequisite_value_alt != null ||
            !!row.properties?.some((p) => p.name === 'Hybride'))
        }
        onChange={(patch) => updateItem(collection, row.id, patch)}
      />
    ),
  });

  const equipped: Column<Equipment> = {
    key: 'equipped',
    label: 'Porté',
    type: 'boolean',
    width: 60,
    tooltip:
      "L'équipement porté compte dans la protection et l'encombrement de la fiche.",
  };
  const bulk: Column<Equipment> = {
    key: 'bulk',
    label: 'Enc. (%)',
    type: 'number',
    tooltip: 'Encombrement en %',
  };
  const solidity: Column<Equipment> = {
    key: 'solidity',
    label: 'Solidité',
    type: 'number',
  };
  const quality: Column<Equipment> = {
    key: 'quality',
    label: 'Qualité',
    type: 'number',
    warning: (row) => qualityWarning(row.quality as number | null, oeuvre),
  };

  return (
    // Des sections de la feuille, comme l'onglet Caractéristiques : un titre
    // frappé et son filet, pas de cartes.
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        width: '100%',
        pt: 2,
      }}
    >
      {/* Ce que l'équipement porté donne au combat : une ligne tapée. */}
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          columnGap: 4,
          rowGap: 0.5,
        }}
      >
        <SheetField label="Dégâts (Force)" value={computed.damage} />
        <SheetField
          label="Protection"
          value={
            computed.protection.max
              ? `${computed.protection.current}/${computed.protection.max}`
              : '-'
          }
        />
        <SheetField label="Encombrement" value={`${computed.bulk} %`} />
      </Box>
      <SectionCard title="Armes de mêlée">
        <SheetCollection
          id={id}
          collection="meleeWeapons"
          footer={<CatalogPicker id={id} kind="MELEE" />}
          addLabel="Ajouter une arme de mêlée"
          emptyLabel="Aucune arme de mêlée."
          columns={[
            equipped,
            { key: 'name', label: 'Nom' },
            { key: 'damage', label: 'Dégâts', type: 'number' },
            { key: 'extend', label: 'Allonge', type: 'number' },
            bulk,
            solidity,
            prerequisiteColumn('meleeWeapons'),
            propertiesColumn('meleeWeapons'),
            quality,
          ]}
        />
      </SectionCard>
      <SectionCard title="Armes de tir">
        <SheetCollection
          id={id}
          collection="rangeWeapons"
          footer={<CatalogPicker id={id} kind="RANGE" />}
          addLabel="Ajouter une arme de tir"
          emptyLabel="Aucune arme de tir."
          columns={[
            equipped,
            { key: 'name', label: 'Nom' },
            {
              key: 'damage',
              label: 'Dégâts',
              tooltip: 'Un nombre, ou des dés : « 2d10 »',
            },
            {
              key: 'penetration_damage',
              label: 'Pénétration',
              type: 'number',
              tooltip: 'Dégâts de pénétration',
            },
            { key: 'velocity', label: 'Vélocité', type: 'number' },
            {
              key: 'rate',
              label: 'Cadence',
              tooltip:
                'Tirs / rechargement, comme dans les tableaux du MJ : « 1/3 », « 6/9 », « 30 - 1/3/10 »',
            },
            {
              key: 'range_factor',
              label: 'Jet ×',
              type: 'number',
              tooltip: 'Arme de jet : portée = (Force / 5) × ce facteur',
              display: (row) => {
                const range = thrownRange(
                  computed.values,
                  row.range_factor as number | null,
                );
                return range == null
                  ? undefined
                  : // Insécables : la valeur tient sur une ligne.
                    `×${row.range_factor as number}\u00a0(${range}\u00a0m)`;
              },
            },
            {
              key: 'low_range',
              label: 'Courte',
              type: 'number',
              tooltip: 'Portée courte',
            },
            {
              key: 'medium_range',
              label: 'Moyenne',
              type: 'number',
              tooltip: 'Portée moyenne',
            },
            {
              key: 'long_range',
              label: 'Longue',
              type: 'number',
              tooltip: 'Portée longue',
            },
            bulk,
            solidity,
            prerequisiteColumn('rangeWeapons'),
            propertiesColumn('rangeWeapons'),
            quality,
          ]}
        />
      </SectionCard>
      <SectionCard title="Armures">
        <SheetCollection
          id={id}
          collection="armors"
          footer={<CatalogPicker id={id} kind="ARMOR" />}
          addLabel="Ajouter une armure"
          emptyLabel="Aucune armure."
          columns={[
            equipped,
            { key: 'name', label: 'Nom' },
            {
              key: 'current_protection',
              label: 'Protection',
              type: 'number',
              tooltip: 'Protection actuelle (vide = intacte)',
              display: (row) =>
                `${row.current_protection ?? row.protection ?? '-'}`,
            },
            {
              key: 'protection',
              label: 'Max',
              type: 'number',
              tooltip: 'Protection maximale',
            },
            { key: 'index', label: 'Indice', type: 'number' },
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
            bulk,
            solidity,
            prerequisiteColumn('armors'),
            propertiesColumn('armors'),
            quality,
          ]}
        />
      </SectionCard>
      <SectionCard title="Objets">
        <SheetCollection
          id={id}
          collection="items"
          defaults={{ quantity: 1 }}
          addLabel="Ajouter un objet"
          emptyLabel="Besace vide."
          columns={[
            { key: 'name', label: 'Objet' },
            {
              key: 'quantity',
              label: 'Quantité',
              type: 'number',
              width: 100,
            },
            { key: 'description', label: 'Notes' },
          ]}
        />
      </SectionCard>
    </Box>
  );
};

export default InventoryTab;
