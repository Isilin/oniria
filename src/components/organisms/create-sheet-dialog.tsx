import { useSession } from '@/lib/auth-client';
import { useNotifyError } from '@/lib/hooks/use-notify-error';
import { useSheets } from '@/lib/hooks/use-sheet';
import { STRING_MAX } from '@/lib/sheet/fields';
import Checkbox from '@mui/material/Checkbox';
import FormControlLabel from '@mui/material/FormControlLabel';
import TextField from '@mui/material/TextField';
import Typography from '@mui/material/Typography';
import { useNavigate } from 'react-router';
import { useSnackbar } from 'notistack';
import ActionDialog from '../molecules/_shared/action-dialog';

interface Props {
  open: boolean;
  onClose: () => void;
}

const CreateSheetDialog = ({ open, onClose }: Props) => {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const notifyError = useNotifyError();
  const { createSheet } = useSheets();
  const { data: session } = useSession();
  const isAdmin = session?.user.role === 'ADMIN';

  const create = async (fields?: FormData) => {
    try {
      const sheet = await createSheet(
        fields?.get('name')?.toString() ?? '',
        fields?.get('hidden') === 'on',
      );
      onClose();
      enqueueSnackbar('Nouvelle fiche créée.', { variant: 'info' });
      void navigate(`/sheet/${sheet.id}`);
    } catch (error) {
      notifyError(error);
    }
  };

  return (
    <ActionDialog
      open={open}
      onClose={onClose}
      title="Nouveau personnage"
      confirmLabel="Créer"
      onConfirm={create}
      form
    >
      <TextField
        autoFocus
        required
        margin="dense"
        id="name"
        name="name"
        slotProps={{ htmlInput: { maxLength: STRING_MAX } }}
        label="Nom"
        type="text"
        fullWidth
        variant="standard"
      />
      {/* La fiche d'un MJ est souvent un PNJ : cachée, sauf avis contraire. */}
      {isAdmin && (
        <>
          <FormControlLabel
            sx={{ mt: 1 }}
            control={<Checkbox name="hidden" defaultChecked />}
            label="Cachée aux joueurs"
          />
          <Typography variant="body2" color="textSecondary">
            Tu pourras la partager depuis le menu ⋯ de la fiche.
          </Typography>
        </>
      )}
    </ActionDialog>
  );
};

export default CreateSheetDialog;
