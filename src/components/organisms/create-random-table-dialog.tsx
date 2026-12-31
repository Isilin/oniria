import { useNotifyError } from '@/lib/hooks/use-notify-error';
import { useRandomTables } from '@/lib/hooks/use-random-tables';
import { DICE, dieLabel, type RandomTable } from '@/lib/random-tables';
import { STRING_MAX } from '@/lib/sheet/fields';
import {
  Box,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { useId, useState } from 'react';
import ActionDialog from '../molecules/_shared/action-dialog';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (table: RandomTable) => void;
  /** Catégories déjà utilisées, proposées pendant la saisie. */
  categories: string[];
}

/** Une nouvelle table : son nom, où la ranger, et le dé qu'on lancera. */
const CreateRandomTableDialog = ({
  open,
  onClose,
  onCreated,
  categories,
}: Props) => {
  const notifyError = useNotifyError();
  const { createTable } = useRandomTables();
  const [die, setDie] = useState<number>(6);
  const id = useId();

  const create = async (fields?: FormData) => {
    try {
      const table = await createTable({
        name: fields?.get('name')?.toString() ?? '',
        category: fields?.get('category')?.toString() ?? '',
        die,
      });
      onClose();
      onCreated(table);
    } catch (error) {
      notifyError(error);
    }
  };

  return (
    <ActionDialog
      open={open}
      onClose={onClose}
      title="Nouvelle table aléatoire"
      confirmLabel="Créer la table"
      onConfirm={create}
      form
      fullWidth
      maxWidth="xs"
    >
      <TextField
        autoFocus
        required
        margin="dense"
        name="name"
        label="Nom"
        fullWidth
        variant="standard"
        slotProps={{ htmlInput: { maxLength: STRING_MAX } }}
      />
      <TextField
        margin="dense"
        name="category"
        label="Catégorie (facultative)"
        fullWidth
        variant="standard"
        slotProps={{
          htmlInput: { maxLength: STRING_MAX, list: `${id}-categories` },
        }}
      />
      <datalist id={`${id}-categories`}>
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <Box sx={{ mt: 2 }}>
        <Typography
          id={`${id}-die`}
          variant="overline"
          color="textSecondary"
          sx={{ display: 'block', mb: 0.5 }}
        >
          Dé
        </Typography>
        <ToggleButtonGroup
          exclusive
          size="small"
          color="primary"
          value={die}
          onChange={(_, next: number | null) => next && setDie(next)}
          aria-labelledby={`${id}-die`}
          sx={{ flexWrap: 'wrap' }}
        >
          {DICE.map((d) => (
            <ToggleButton key={d} value={d} sx={{ textTransform: 'none' }}>
              {dieLabel(d)}
            </ToggleButton>
          ))}
        </ToggleButtonGroup>
      </Box>
    </ActionDialog>
  );
};

export default CreateRandomTableDialog;
