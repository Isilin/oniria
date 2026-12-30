import type { TeamSummary } from '@/lib/db/sheet';
import { sheetHref } from '@/lib/sheet/team-nav';
import { EASE, MEDIA, MOTION, PAPER_GRAIN, RULES } from '@/theme/theme';
import GroupsIcon from '@mui/icons-material/GroupsOutlined';
import { Box, ButtonBase, Tooltip } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import type { MouseEvent, PropsWithChildren } from 'react';
import Link from '../atoms/link';

/** Ce qu'un marque-page tiré dépasse ; au repos, il est rentré de TUCKED px. */
const WIDTH = { xs: 28, sm: 34 };
const TUCKED = 7;
/** Au doigt, la cible fait 44 px : elle déborde sur le bord vide de la feuille. */
const REACH = 16;

/** La cible ne bouge pas : seul le papier (`.mark`) glisse au survol. */
const target = {
  position: 'relative',
  display: 'flex',
  flexShrink: 0,
  width: '100%',
  textDecoration: 'none',
  '&:focus-visible': { outlineOffset: -3 },
  '&:hover .mark, &:focus-visible .mark, &[aria-current] .mark, &[aria-expanded="true"] .mark':
    { transform: 'none' },
  [MEDIA.touch]: {
    minHeight: 44,
    '&::before': {
      content: '""',
      position: 'absolute',
      inset: `0 0 0 -${REACH}px`,
    },
  },
} satisfies SxProps<Theme>;

/** Un marque-page glissé dans la feuille : ce qui est rentré ne se voit pas. */
const Mark = ({ open, children }: PropsWithChildren<{ open?: boolean }>) => (
  <Box
    component="span"
    sx={{ flex: 1, minWidth: 0, display: 'flex', overflow: 'hidden' }}
  >
    <Box
      component="span"
      className="mark"
      sx={{
        flex: 1,
        minWidth: 0,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        border: RULES.ink,
        borderLeft: 0,
        borderRadius: '0 2px 2px 0',
        // Centré dans ce qui dépasse.
        pl: open ? 0 : `${TUCKED}px`,
        // Ouvert : le même papier que la feuille, dont il est la suite. Les
        // autres sont dessous, et le bord de la feuille leur fait de l'ombre.
        bgcolor: open
          ? 'background.paper'
          : 'color-mix(in srgb, var(--mui-palette-background-paper) 90%, var(--mui-palette-text-primary))',
        backgroundImage: open
          ? PAPER_GRAIN
          : 'linear-gradient(to right, rgba(0, 0, 0, 0.2), transparent 12px)',
        transform: `translateX(-${TUCKED}px)`,
        transition: `transform ${MOTION.state}ms ${EASE}`,
        '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
      }}
    >
      {children}
    </Box>
  </Box>
);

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
  const tableSx = { ...target, height: 36, mb: 1 };
  const tableMark = (
    <Mark>
      <GroupsIcon sx={{ fontSize: 18, color: 'text.secondary' }} />
    </Mark>
  );

  return (
    <Box
      component="nav"
      aria-label={`Fiches de la table ${tableName}`}
      sx={{
        // Sous le bandeau-titre, puis collés en haut pendant qu'on défile
        // (sous le bandeau des Existences, sur petit écran).
        position: 'sticky',
        top: 20,
        mt: '84px',
        maxHeight: 'calc(100svh - 124px)',
        [MEDIA.smallScreen]: { top: 72 },
        boxSizing: 'content-box',
        width: WIDTH,
        display: 'flex',
        flexDirection: 'column',
        gap: 0.5,
        // Une très grande table : les marque-pages défilent.
        overflowY: 'auto',
        scrollbarWidth: 'none',
        [MEDIA.touch]: { pl: `${REACH}px`, ml: `-${REACH}px` },
      }}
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
              ...target,
              // Trop de noms pour la hauteur : les autres se raccourcissent.
              flexShrink: here ? 0 : 1,
              minHeight: 44,
              maxHeight: '15rem',
            }}
          >
            <Mark open={here}>
              <Box
                component="span"
                sx={{
                  typography: 'hand',
                  fontSize: { xs: '1.125rem', sm: '1.25rem' },
                  // Assez large pour les jambages, que la coupure rognerait.
                  lineHeight: 1.5,
                  flexShrink: 0,
                  fontWeight: here ? 700 : 600,
                  writingMode: 'vertical-rl',
                  maxHeight: '100%',
                  py: 1.25,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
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
