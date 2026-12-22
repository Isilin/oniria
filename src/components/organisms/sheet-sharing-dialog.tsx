import { SheetSharing, useSheetSharing } from '@/lib/hooks/use-sheet-sharing';
import {
  Box,
  Checkbox,
  CircularProgress,
  FormControlLabel,
  FormGroup,
  Radio,
  RadioGroup,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import LoadError from '../atoms/load-error';
import ActionDialog from '../molecules/_shared/action-dialog';

type Audience = 'nobody' | 'some' | 'everyone';

interface Choice {
  audience: Audience;
  userIds: string[];
  teamIds: string[];
}

const choiceOf = ({ hidden, userIds, teamIds }: SheetSharing): Choice => ({
  audience: !hidden
    ? 'everyone'
    : userIds.length + teamIds.length > 0
      ? 'some'
      : 'nobody',
  userIds,
  teamIds,
});

const toggled = (ids: string[], id: string) =>
  ids.includes(id) ? ids.filter((i) => i !== id) : [...ids, id];

/** Une liste à cocher : les joueurs, ou les tables. */
const Options = ({
  title,
  empty,
  options,
  selected,
  onToggle,
}: {
  title: string;
  empty: string;
  options: { id: string; name: string | null }[];
  selected: string[];
  onToggle: (id: string) => void;
}) => (
  <FormGroup role="group" aria-label={title}>
    <Typography variant="subtitle2" color="textSecondary">
      {title}
    </Typography>
    {options.length === 0 && (
      <Typography variant="body2" color="textSecondary">
        {empty}
      </Typography>
    )}
    {options.map(({ id, name }) => (
      <FormControlLabel
        key={id}
        control={
          <Checkbox
            size="small"
            checked={selected.includes(id)}
            onChange={() => onToggle(id)}
          />
        }
        label={name || 'Sans nom'}
      />
    ))}
  </FormGroup>
);

interface Props {
  id: string;
  open: boolean;
  onClose: () => void;
}

/** MJ : cacher la fiche, ou la montrer à tous, à des joueurs, à des tables. */
const SheetSharingDialog = ({ id, open, onClose }: Props) => {
  const { sharing, error, retry, share } = useSheetSharing(id, open);
  // Rien de touché : le partage enregistré, tel qu'il vient d'être lu.
  const [edited, setEdited] = useState<Choice | null>(null);
  const choice = edited ?? (sharing ? choiceOf(sharing) : null);

  const close = () => {
    setEdited(null);
    onClose();
  };

  const submit = async () => {
    if (!choice) return;
    const some = choice.audience === 'some';
    const saved = await share({
      hidden: choice.audience !== 'everyone',
      userIds: some ? choice.userIds : [],
      teamIds: some ? choice.teamIds : [],
    });
    if (saved) close();
  };

  return (
    <ActionDialog
      open={open}
      onClose={close}
      title="Partager la fiche"
      confirmLabel="Enregistrer"
      onConfirm={submit}
      confirmDisabled={
        !choice ||
        (choice.audience === 'some' &&
          choice.userIds.length + choice.teamIds.length === 0)
      }
      maxWidth="sm"
      fullWidth
    >
      {!sharing || !choice ? (
        error ? (
          <LoadError
            what="Le partage n'a pas pu être lu."
            error={error}
            onRetry={retry}
          />
        ) : (
          <CircularProgress />
        )
      ) : (
        <>
          <RadioGroup
            aria-label="Qui voit la fiche"
            value={choice.audience}
            onChange={(e) =>
              setEdited({ ...choice, audience: e.target.value as Audience })
            }
          >
            <FormControlLabel
              value="nobody"
              control={<Radio />}
              label="Cachée : les MJ et son propriétaire seulement"
            />
            <FormControlLabel
              value="everyone"
              control={<Radio />}
              label="Tous les joueurs"
            />
            <FormControlLabel
              value="some"
              control={<Radio />}
              label="Certains joueurs ou certaines tables"
            />
          </RadioGroup>
          {choice.audience === 'some' && (
            <Box
              sx={{ display: 'flex', flexWrap: 'wrap', gap: 3, pl: 2, mt: 1 }}
            >
              <Options
                title="Joueurs"
                empty="Aucun joueur pour l'instant."
                options={sharing.users}
                selected={choice.userIds}
                onToggle={(userId) =>
                  setEdited({
                    ...choice,
                    userIds: toggled(choice.userIds, userId),
                  })
                }
              />
              <Options
                title="Tables"
                empty="Aucune table pour l'instant."
                options={sharing.teams}
                selected={choice.teamIds}
                onToggle={(teamId) =>
                  setEdited({
                    ...choice,
                    teamIds: toggled(choice.teamIds, teamId),
                  })
                }
              />
            </Box>
          )}
          {choice.audience === 'some' && (
            <Typography variant="body2" color="textSecondary" sx={{ mt: 1 }}>
              Une table : tous ceux qui y ont un personnage, même ajouté plus
              tard.
            </Typography>
          )}
        </>
      )}
    </ActionDialog>
  );
};

export default SheetSharingDialog;
