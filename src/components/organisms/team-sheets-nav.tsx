import useAnchor from '@/lib/hooks/use-anchor';
import { useTeams } from '@/lib/hooks/use-team';
import { sheetHref, TEAM_PARAM, teamsToBrowse } from '@/lib/sheet/team-nav';
import { MEDIA, RULES } from '@/theme/theme';
import { Box, Link as MuiLink, MenuItem, Select } from '@mui/material';
import { useNavigate, useSearchParams } from 'react-router';
import Link from '../atoms/link';

/**
 * MJ : les personnages de la table, en une ligne au-dessus de la fiche. Un
 * clic ouvre la fiche voisine sur le même onglet. Une fiche assise à
 * plusieurs tables laisse choisir laquelle parcourir.
 */
const TeamSheetsNav = ({ id }: { id: string }) => {
  const { teams } = useTeams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const anchor = useAnchor();
  const { choices, current } = teamsToBrowse(
    teams ?? [],
    id,
    params.get(TEAM_PARAM),
  );
  if (!current) return null;

  return (
    <Box
      component="nav"
      aria-label={`Fiches de la table ${current.name ?? ''}`}
      sx={{
        width: '100%',
        display: 'flex',
        flexWrap: 'wrap',
        alignItems: 'baseline',
        columnGap: 2.5,
        rowGap: 0.5,
      }}
    >
      {choices.length > 1 ? (
        <Select
          variant="standard"
          value={current.id}
          onChange={(e) =>
            // La même fiche, le même onglet : seule la table change.
            void navigate(sheetHref(id, e.target.value, anchor), {
              replace: true,
              preventScrollReset: true,
            })
          }
          inputProps={{ 'aria-label': 'Table à parcourir' }}
          // Tapé, comme la table sur la plaque : les noms écrits à la main
          // qui suivent sont ceux des personnages.
          sx={{
            maxWidth: '16rem',
            '& .MuiSelect-select': {
              typography: 'body2',
              color: 'text.secondary',
            },
          }}
        >
          {choices.map((t) => (
            <MenuItem key={t.id} value={t.id}>
              {t.name}
            </MenuItem>
          ))}
        </Select>
      ) : (
        <MuiLink
          component={Link}
          href={`/team/${current.id}`}
          variant="body2"
          color="textSecondary"
          sx={{ overflowWrap: 'anywhere' }}
        >
          {current.name}
        </MuiLink>
      )}
      {current.members.map((member) => {
        const here = member.id === id;
        return (
          <MuiLink
            key={member.id}
            component={Link}
            href={sheetHref(member.id, current.id, anchor)}
            variant="hand"
            underline="none"
            aria-current={here ? 'page' : undefined}
            sx={{
              display: 'inline-flex',
              alignItems: 'center',
              py: 0.5,
              overflowWrap: 'anywhere',
              borderBottom: '2px solid transparent',
              // Comme l'onglet ouvert : un trait d'encre bleue dessous.
              ...(here && { borderBottomColor: 'primary.main' }),
              '&:hover': { borderBottom: here ? undefined : RULES.ink },
              [MEDIA.touch]: { minHeight: 44 },
            }}
          >
            {member.name || 'Sans nom'}
          </MuiLink>
        );
      })}
    </Box>
  );
};

export default TeamSheetsNav;
