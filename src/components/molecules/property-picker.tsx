import { useSession } from '@/lib/auth-client';
import { useCatalog } from '@/lib/hooks/use-catalog';
import { useNotifyError } from '@/lib/hooks/use-notify-error';
import { Autocomplete, Box, Chip, TextField, Tooltip } from '@mui/material';

export type Property = {
  id: string;
  name: string | null;
  description: string | null;
};

/**
 * Propriétés d'un équipement, choisies dans le catalogue. Les MJ peuvent
 * en créer une nouvelle en tapant son nom. En lecture : des puces, avec la
 * description en infobulle.
 */
const PropertyPicker = ({
  value,
  editable,
  onChange,
}: {
  value: Property[];
  editable: boolean;
  onChange: (ids: string[]) => void;
}) => {
  const { catalog, createProperty } = useCatalog();
  const { data: session } = useSession();
  const notifyError = useNotifyError();
  const isAdmin = session?.user?.role === 'ADMIN';

  if (!editable) {
    return value.length ? (
      <Box
        sx={{
          display: 'flex',
          gap: 0.5,
          flexWrap: 'wrap',
        }}
      >
        {value.map((p) => (
          <Tooltip key={p.id} title={p.description ?? ''}>
            <Chip size="small" label={p.name} />
          </Tooltip>
        ))}
      </Box>
    ) : (
      '-'
    );
  }

  return (
    <Autocomplete<Property | string, true, false, boolean>
      multiple
      size="small"
      freeSolo={isAdmin}
      sx={{ minWidth: 160 }}
      options={catalog?.properties ?? []}
      value={value}
      getOptionLabel={(p) => (typeof p === 'string' ? p : (p.name ?? ''))}
      isOptionEqualToValue={(a, b) =>
        typeof a !== 'string' && typeof b !== 'string' && a.id === b.id
      }
      onChange={async (e, selected) => {
        try {
          const ids = await Promise.all(
            selected.map(async (p) =>
              typeof p === 'string' ? (await createProperty(p)).id : p.id,
            ),
          );
          onChange(ids);
        } catch (error) {
          notifyError(error);
        }
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          variant="standard"
          placeholder={value.length ? '' : '-'}
          slotProps={{
            ...params.slotProps,
            htmlInput: {
              ...params.slotProps.htmlInput,
              'aria-label': 'Propriétés',
            },
          }}
        />
      )}
      noOptionsText={
        isAdmin ? 'Tapez un nom pour créer' : 'Aucune propriété au catalogue'
      }
    />
  );
};

export default PropertyPicker;
