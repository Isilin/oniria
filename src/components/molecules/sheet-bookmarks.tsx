import type { TeamSummary } from '@/lib/db/sheet';
import { sheetHref } from '@/lib/sheet/team-nav';
import GroupsIcon from '@mui/icons-material/GroupsOutlined';
import { Box, ButtonBase, Tooltip } from '@mui/material';
import type { MouseEvent } from 'react';
import {
  bookmarkNameSx,
  bookmarkSx,
  bookmarksSx,
  Mark,
} from '../atoms/bookmark';
import Link from '../atoms/link';

const WIDTH = { xs: 28, sm: 34 };

interface Props {
  /** La fiche ouverte. */
  id: string;
  team: TeamSummary;
  /** L'onglet ouvert, gardé d'une fiche à l'autre. */
  tab: number;
  /** Plusieurs tables : le premier marque-page ouvre leur menu. */
  onOpenTables?: (e: MouseEvent<HTMLElement>) => void;
  tablesOpen: boolean;
}

/**
 * Les fiches de la table en marque-pages, sur la tranche de la feuille :
 * celui de la fiche ouverte est tiré, dans le même papier qu'elle, les autres
 * dépassent à peine. Le premier mène à la table.
 */
const SheetBookmarks = ({ id, team, tab, onOpenTables, tablesOpen }: Props) => {
  const tableName = team.name || 'Table';
  const tableSx = { ...bookmarkSx(), height: 36, mb: 1 };
  const tableMark = (
    <Mark>
      <GroupsIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
    </Mark>
  );

  return (
    <Box
      component="nav"
      aria-label={`Fiches de la table ${tableName}`}
      sx={{ ...bookmarksSx(), width: WIDTH }}
    >
      <Tooltip
        title={onOpenTables ? `${tableName} : changer de table` : tableName}
        placement="left"
      >
        {onOpenTables ? (
          <ButtonBase
            onClick={onOpenTables}
            aria-label={`Table ${tableName} : changer de table`}
            aria-haspopup="menu"
            aria-expanded={tablesOpen}
            sx={{ ...tableSx, alignItems: 'stretch' }}
          >
            {tableMark}
          </ButtonBase>
        ) : (
          <Box
            component={Link}
            href={`/team/${team.id}`}
            aria-label={`Table ${tableName}`}
            sx={tableSx}
          >
            {tableMark}
          </Box>
        )}
      </Tooltip>
      {team.members.map((member) => {
        const here = member.id === id;
        const name = member.name || 'Sans nom';
        return (
          <Box
            key={member.id}
            component={Link}
            href={sheetHref(member.id, team.id, tab)}
            aria-current={here ? 'page' : undefined}
            title={name}
            // La page tourne (theme.ts), et on reste au même endroit.
            viewTransition
            preventScrollReset
            sx={{
              ...bookmarkSx(),
              // Trop de noms pour la hauteur : les autres se raccourcissent.
              flexShrink: here ? 0 : 1,
              minHeight: 44,
              maxHeight: '15rem',
            }}
          >
            <Mark open={here}>
              <Box
                component="span"
                sx={{ ...bookmarkNameSx(), fontWeight: here ? 700 : 600 }}
              >
                {name}
              </Box>
            </Mark>
          </Box>
        );
      })}
    </Box>
  );
};

export default SheetBookmarks;
