import useAnchor from '@/lib/hooks/use-anchor';
import { usePageTurn } from '@/lib/hooks/use-page-turn';
import { useSlot } from '@/lib/hooks/use-slot';
import { useTeams } from '@/lib/hooks/use-team';
import { sheetHref, TEAM_PARAM, teamsToBrowse } from '@/lib/sheet/team-nav';
import { Menu, MenuItem } from '@mui/material';
import { useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, useSearchParams } from 'react-router';
import SheetBookmarks from '../molecules/sheet-bookmarks';

/**
 * MJ : les personnages de la table, en marque-pages sur la tranche de la
 * feuille. Un clic tourne la page jusqu'à la fiche voisine, sur le même
 * onglet. Une fiche assise à plusieurs tables laisse choisir laquelle
 * parcourir.
 */
const TeamSheetsNav = ({ id }: { id: string }) => {
  const { teams } = useTeams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const anchor = useAnchor();
  const edge = useSlot('leaf-edge');
  const [menu, setMenu] = useState<HTMLElement | null>(null);
  const { choices, current } = teamsToBrowse(
    teams ?? [],
    id,
    params.get(TEAM_PARAM),
  );
  usePageTurn(id, current?.members.map((m) => m.id) ?? []);
  if (!current || !edge) return null;

  return createPortal(
    <>
      <SheetBookmarks
        id={id}
        team={current}
        tab={anchor}
        onOpenTables={
          choices.length > 1 ? (e) => setMenu(e.currentTarget) : undefined
        }
        tablesOpen={Boolean(menu)}
      />
      <Menu
        anchorEl={menu}
        open={Boolean(menu)}
        onClose={() => setMenu(null)}
        // À gauche, sur la feuille : les noms restent visibles dessous.
        anchorOrigin={{ vertical: 'top', horizontal: 'left' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
        slotProps={{ list: { 'aria-label': 'Table à parcourir' } }}
      >
        {choices.map((t) => (
          <MenuItem
            key={t.id}
            selected={t.id === current.id}
            onClick={() => {
              setMenu(null);
              // La même fiche, le même onglet : seule la table change.
              void navigate(sheetHref(id, t.id, anchor), {
                replace: true,
                preventScrollReset: true,
              });
            }}
          >
            {t.name}
          </MenuItem>
        ))}
      </Menu>
    </>,
    edge,
  );
};

export default TeamSheetsNav;
