import { useCatalog } from '@/lib/hooks/use-catalog';
import { GOLEM_PARTS_MAX, STRING_MAX } from '@/lib/sheet/fields';
import {
  findPart,
  GOLEM_PART_LABELS,
  type GolemPartKind,
  mergeEntries,
} from '@/lib/sheet/golems';
import {
  Autocomplete,
  Box,
  Chip,
  type ChipProps,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';

/**
 * Une entrée d'un golem : tapée quand elle vient du catalogue (sa
 * description en infobulle), manuscrite quand elle a été écrite sur la fiche.
 */
const PartChip = ({
  name,
  description,
  known,
  ...props
}: ChipProps & {
  name: string;
  description?: string | null;
  known: boolean;
}) => (
  <Tooltip title={description ?? ''}>
    <Chip
      size="small"
      {...props}
      label={
        known ? (
          name
        ) : (
          <Typography variant="hand" component="span" sx={{ fontSize: '1rem' }}>
            {name}
          </Typography>
        )
      }
    />
  </Tooltip>
);

/**
 * Les artefacts, symbioses, cœurs ou consciences d'un golem : cinq au plus,
 * chacun une seule fois, choisis dans le catalogue du MJ ou écrits librement.
 */
const GolemPartsPicker = ({
  kind,
  value,
  editable,
  onChange,
}: {
  kind: GolemPartKind;
  value: string[];
  editable: boolean;
  onChange: (value: string[]) => void;
}) => {
  const { catalog } = useCatalog();
  const [typed, setTyped] = useState('');
  const parts = catalog?.golemParts ?? [];
  const label = GOLEM_PART_LABELS[kind];
  const full = value.length >= GOLEM_PARTS_MAX;

  const chip = (name: string) => {
    const part = findPart(parts, kind, name);
    return { name, known: !!part, description: part?.description };
  };

  if (!editable) {
    return value.length ? (
      <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap' }}>
        {value.map((name) => (
          <PartChip key={name} {...chip(name)} />
        ))}
      </Box>
    ) : (
      '-'
    );
  }

  const change = (entries: string[]) => {
    setTyped('');
    const next = mergeEntries(entries, parts, kind).slice(0, GOLEM_PARTS_MAX);
    if (next.join('\n') !== value.join('\n')) onChange(next);
  };

  return (
    <Autocomplete<string, true, true, true>
      multiple
      freeSolo
      disableClearable
      size="small"
      sx={{
        minWidth: 176,
        // Passe à la ligne plutôt que de couper « Ajouter ».
        '& .MuiAutocomplete-inputRoot .MuiAutocomplete-input': { minWidth: 72 },
      }}
      options={parts.filter((p) => p.kind === kind).map((p) => p.name)}
      filterSelectedOptions
      getOptionDisabled={() => full}
      value={value}
      inputValue={typed}
      onInputChange={(_, text, reason) => {
        if (reason !== 'reset') setTyped(text);
      }}
      onChange={(_, entries) => change(entries)}
      // Un texte tapé puis quitté sans Entrée est gardé, comme partout
      // ailleurs sur la fiche.
      onBlur={() => typed.trim() && change([...value, typed])}
      renderOption={({ key, ...props }, name) => (
        <li key={key} {...props}>
          <Box>
            <Typography variant="body2">{name}</Typography>
            <Typography variant="caption" color="textSecondary">
              {findPart(parts, kind, name)?.description}
            </Typography>
          </Box>
        </li>
      )}
      renderValue={(entries, getItemProps) =>
        entries.map((name, index) => {
          const { key, ...props } = getItemProps({ index });
          return <PartChip key={key} {...chip(name)} {...props} />;
        })
      }
      renderInput={(params) => (
        <TextField
          {...params}
          variant="standard"
          placeholder={full ? '' : value.length ? 'Ajouter' : '-'}
          helperText={`${value.length} sur ${GOLEM_PARTS_MAX}`}
          slotProps={{
            ...params.slotProps,
            htmlInput: {
              ...params.slotProps.htmlInput,
              'aria-label': label,
              maxLength: STRING_MAX,
              // Complet : on retire une entrée avant d'en écrire une autre.
              readOnly: full,
            },
          }}
        />
      )}
    />
  );
};

export default GolemPartsPicker;
