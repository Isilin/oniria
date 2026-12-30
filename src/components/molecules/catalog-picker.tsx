import type { CatalogEquipmentModel } from '@/lib/db/sheet';
import { searchWithCategory } from '@/lib/helpers/search';
import { useCatalog } from '@/lib/hooks/use-catalog';
import { useSheet } from '@/lib/hooks/use-sheet';
import {
  type EquipmentKind,
  itemFromModel,
  KIND_COLLECTION,
} from '@/lib/sheet/equipment-models';
import { Autocomplete, TextField } from '@mui/material';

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
      filterOptions={searchWithCategory((m) => m.category)}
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

export default CatalogPicker;
