import { useDownload } from '@/lib/hooks/use-download';
import { useSheet } from '@/lib/hooks/use-sheet';
import DeleteIcon from '@mui/icons-material/DeleteOutlineOutlined';
import PdfIcon from '@mui/icons-material/PictureAsPdfOutlined';
import ShareIcon from '@mui/icons-material/VisibilityOutlined';
import { useNavigate } from 'react-router';
import { useSnackbar } from 'notistack';
import { useState } from 'react';
import { useSWRConfig } from 'swr';
import SheetSharingDialog from '../organisms/sheet-sharing-dialog';
import DeleteConfirmation from './_shared/delete-confirmation';
import MoreActions, { MoreAction } from './_shared/more-actions';

/**
 * Le menu ⋯ de la fiche : l'export PDF pour qui la lit, le partage pour les
 * MJ, la suppression pour qui peut la modifier.
 */
const SheetActions = ({ id }: { id: string }) => {
  const navigate = useNavigate();
  const { mutate } = useSWRConfig();
  const { sheet, canEdit, isAdmin, deleteSheet } = useSheet(id);
  const { enqueueSnackbar } = useSnackbar();
  const { busy, download } = useDownload();
  const [open, setOpen] = useState(false);
  const [sharingOpen, setSharingOpen] = useState(false);

  const name = sheet?.name || 'cette fiche';

  const handleDelete = async () => {
    if (await deleteSheet()) {
      enqueueSnackbar(`${sheet?.name ?? 'Fiche'} supprimée.`, {
        variant: 'info',
      });
      await mutate('/api/sheets');
      // Des points en attente n'ont plus à retenir sur une fiche supprimée.
      void navigate('/', { state: { sheetDeleted: true } });
    }
  };

  const actions: MoreAction[] = [
    {
      label: 'Exporter en PDF',
      icon: <PdfIcon fontSize="small" />,
      onClick: () =>
        download(
          `/api/sheets/${id}/pdf`,
          `${sheet?.name || 'Fiche'}.pdf`,
          'Fiche exportée.',
        ),
    },
    ...(isAdmin
      ? [
          {
            label: 'Partager la fiche…',
            icon: <ShareIcon fontSize="small" />,
            onClick: () => setSharingOpen(true),
          },
        ]
      : []),
    ...(canEdit
      ? [
          {
            label: 'Supprimer la fiche…',
            icon: <DeleteIcon fontSize="small" />,
            danger: true,
            onClick: () => setOpen(true),
          },
        ]
      : []),
  ];

  return (
    <>
      <MoreActions label="Actions sur la fiche" actions={actions} busy={busy} />
      {isAdmin && (
        <SheetSharingDialog
          id={id}
          open={sharingOpen}
          onClose={() => setSharingOpen(false)}
        />
      )}
      {canEdit && (
        <DeleteConfirmation
          open={open}
          onClose={() => setOpen(false)}
          onValidated={handleDelete}
          title={`Supprimer « ${name} » ?`}
          message="La fiche disparaît avec son inventaire, ses notes et tout son historique d'expérience. Cette action est irréversible."
          confirmLabel="Supprimer la fiche"
          waitForResult
        />
      )}
    </>
  );
};

export default SheetActions;
