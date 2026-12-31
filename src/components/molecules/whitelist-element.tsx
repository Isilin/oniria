import { useWhitelist } from '@/lib/hooks/use-whitelist';
import EditIcon from '@mui/icons-material/EditOutlined';
import {
  Box,
  Button,
  IconButton,
  Link as MuiLink,
  ListItem,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import type { WhitelistEntry } from '@/lib/db/sheet';
import { FormEvent, useState } from 'react';
import BusyButton from '../atoms/busy-button';
import Link from '../atoms/link';
import WhitelistDeleteButton from './whitelist-delete-button';

/** Qui se cache derrière l'adresse : son pseudo, puis ses fiches. */
const Account = ({ user }: { user: WhitelistEntry['user'] }) => {
  if (!user) {
    return (
      <Typography variant="body2" color="textSecondary">
        Pas encore de compte
      </Typography>
    );
  }
  return (
    <>
      <Typography
        variant="hand"
        component="p"
        sx={{ overflowWrap: 'anywhere' }}
      >
        {user.name || 'Sans pseudo'}
      </Typography>
      <Typography variant="body2" color="textSecondary" component="div">
        {user.sheets.length === 0 ? (
          'Aucune fiche'
        ) : (
          <>
            {user.sheets.length > 1 ? 'Fiches' : 'Fiche'}
            {'\u00a0: '}
            {user.sheets.map((sheet, i) => (
              <span key={sheet.id}>
                {i > 0 && ', '}
                <MuiLink component={Link} href={`/sheet/${sheet.id}`}>
                  {sheet.name || 'Sans nom'}
                </MuiLink>
              </span>
            ))}
          </>
        )}
      </Typography>
    </>
  );
};

/**
 * Une adresse de la whitelist : affichée en entier, en lecture seule, avec
 * le pseudo et les fiches de son compte ;
 * la correction passe par « Modifier », Entrée enregistre, Échap annule.
 */
const WhitelistElement = ({ element }: { element: WhitelistEntry }) => {
  const { updateEmail } = useWhitelist();
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const email = element.email ?? '';

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (draft === null) return;
    if (draft.trim().toLowerCase() === email) {
      setDraft(null);
      return;
    }
    setSaving(true);
    const ok = await updateEmail(element.id, draft);
    setSaving(false);
    if (ok) setDraft(null);
  };

  if (draft !== null) {
    return (
      <ListItem>
        <Box
          component="form"
          onSubmit={save}
          sx={{ display: 'flex', gap: 1, alignItems: 'center', width: '100%' }}
        >
          <TextField
            autoFocus
            label="Adresse"
            type="email"
            slotProps={{ htmlInput: { maxLength: 254 } }}
            size="small"
            fullWidth
            value={draft}
            disabled={saving}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setDraft(null)}
          />
          <Button onClick={() => setDraft(null)} disabled={saving}>
            Annuler
          </Button>
          <BusyButton type="submit" variant="contained" busy={saving}>
            Enregistrer
          </BusyButton>
        </Box>
      </ListItem>
    );
  }

  return (
    <ListItem
      secondaryAction={
        <>
          <Tooltip title="Modifier">
            <IconButton
              aria-label={`Modifier ${email}`}
              onClick={() => setDraft(email)}
            >
              <EditIcon />
            </IconButton>
          </Tooltip>
          <WhitelistDeleteButton element={element} />
        </>
      }
      sx={{ pr: 13 }}
    >
      <Box sx={{ minWidth: 0 }}>
        <Typography sx={{ overflowWrap: 'anywhere' }}>{email}</Typography>
        <Account user={element.user} />
      </Box>
    </ListItem>
  );
};

export default WhitelistElement;
