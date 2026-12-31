import { EASE, MEDIA, MOTION, PAPER_GRAIN, RULES } from '@/theme/theme';
import { Box } from '@mui/material';
import type { SxProps, Theme } from '@mui/material/styles';
import type { PropsWithChildren } from 'react';

/** Le bord de la feuille d'où le marque-page dépasse. */
export type LeafSide = 'left' | 'right';

/** Ce qu'un marque-page rentré cache sous la feuille. */
const TUCKED = 7;
/** Au doigt, la cible fait 44 px : elle déborde sur le bord vide de la feuille. */
const REACH = 16;

/** Le côté où la cible rejoint la feuille. */
const inner = (side: LeafSide) => (side === 'right' ? 'left' : 'right');

/** La cible ne bouge pas : seul le papier (`.mark`) glisse au survol. */
export const bookmarkSx = (side: LeafSide = 'right') =>
  ({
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
        inset: 0,
        [inner(side)]: `-${REACH}px`,
      },
    },
  }) satisfies SxProps<Theme>;

/**
 * La colonne de marque-pages : sous le bandeau-titre, puis collée en haut
 * pendant qu'on défile (sous le bandeau des Existences, sur petit écran).
 */
export const bookmarksSx = (side: LeafSide = 'right') =>
  ({
    position: 'sticky',
    top: 20,
    mt: '84px',
    maxHeight: 'calc(100svh - 124px)',
    [MEDIA.smallScreen]: { top: 72 },
    boxSizing: 'content-box',
    display: 'flex',
    flexDirection: 'column',
    gap: 0.5,
    // Trop de marque-pages : la colonne défile.
    overflowY: 'auto',
    scrollbarWidth: 'none',
    [MEDIA.touch]:
      side === 'right'
        ? { pl: `${REACH}px`, ml: `-${REACH}px` }
        : { pr: `${REACH}px`, mr: `-${REACH}px` },
  }) satisfies SxProps<Theme>;

/** Un nom écrit à la main le long du marque-page, lisible depuis la feuille. */
export const bookmarkNameSx = (side: LeafSide = 'right') =>
  ({
    typography: 'hand',
    fontSize: { xs: '1.125rem', sm: '1.25rem' },
    // Assez large pour les jambages, que la coupure rognerait.
    lineHeight: 1.5,
    flexShrink: 0,
    writingMode: 'vertical-rl',
    // À gauche, le nom se lit de bas en haut, comme sur la tranche d'un livre.
    ...(side === 'left' && { transform: 'rotate(180deg)' }),
    maxHeight: '100%',
    py: 1.25,
    overflow: 'hidden',
    textOverflow: 'ellipsis',
    whiteSpace: 'nowrap',
  }) satisfies SxProps<Theme>;

interface Props {
  open?: boolean;
  side?: LeafSide;
  /** Le papier de la feuille qu'il ouvre (celui de la fiche par défaut). */
  paper?: string;
}

/** Un marque-page glissé dans la feuille : ce qui est rentré ne se voit pas. */
export const Mark = ({
  open,
  side = 'right',
  paper = 'background.paper',
  children,
}: PropsWithChildren<Props>) => {
  const right = side === 'right';
  return (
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
          ...(right
            ? { borderLeft: 0, borderRadius: '0 2px 2px 0' }
            : { borderRight: 0, borderRadius: '2px 0 0 2px' }),
          // Centré dans ce qui dépasse.
          [right ? 'pl' : 'pr']: open ? 0 : `${TUCKED}px`,
          // Ouvert : le même papier que la feuille, dont il est la suite. Les
          // autres sont dessous, et le bord de la feuille leur fait de l'ombre.
          bgcolor: open
            ? paper
            : 'color-mix(in srgb, var(--mui-palette-background-paper) 90%, var(--mui-palette-text-primary))',
          backgroundImage: open
            ? PAPER_GRAIN
            : `linear-gradient(to ${side}, rgba(0, 0, 0, 0.2), transparent 12px)`,
          transform: `translateX(${right ? '-' : ''}${TUCKED}px)`,
          transition: `transform ${MOTION.state}ms ${EASE}`,
          '@media (prefers-reduced-motion: reduce)': { transition: 'none' },
        }}
      >
        {children}
      </Box>
    </Box>
  );
};
