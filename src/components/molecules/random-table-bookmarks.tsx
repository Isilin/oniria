import { byCategory, type RandomTable } from '@/lib/random-tables';
import CasinoIcon from '@mui/icons-material/CasinoOutlined';
import { Box, ButtonBase, useMediaQuery } from '@mui/material';
import { useTheme } from '@mui/material/styles';
import { useEffect, useRef } from 'react';
import {
  bookmarkNameSx,
  bookmarkSx,
  bookmarksSx,
  Mark,
} from '../atoms/bookmark';

const WIDTH = { xs: 20, sm: 34 };
/** L'index, collé en haut de la colonne, et le blanc dessous. */
const INDEX_HEIGHT = 48;

interface Props {
  tables: RandomTable[];
  /** La table ouverte, `index`, ou rien. */
  open: string | null;
  /** Id de la feuille que les marque-pages ouvrent. */
  controls: string;
  onToggle: (view: string) => void;
}

/**
 * Les tables aléatoires en marque-pages, sur la tranche gauche : l'index,
 * puis une par table, dans l'ordre de l'index. Sur téléphone, l'index seul.
 */
const RandomTableBookmarks = ({ tables, open, controls, onToggle }: Props) => {
  const theme = useTheme();
  const phone = useMediaQuery(theme.breakpoints.down('sm'));
  const groups = phone ? [] : byCategory(tables);
  // Sur téléphone, l'index tient lieu de toutes les tables.
  const indexOpen = phone ? open !== null : open === 'index';
  const column = useRef<HTMLElement>(null);

  // Une table ouverte depuis l'index ou un lien : son marque-page est amené en
  // vue dans la colonne, sans bouger la page.
  useEffect(() => {
    const nav = column.current;
    const mark = nav?.querySelector(`[data-view="${open}"]`);
    if (!nav || !mark || open === 'index') return;
    const box = nav.getBoundingClientRect();
    const { top, bottom } = mark.getBoundingClientRect();
    if (top < box.top + INDEX_HEIGHT)
      nav.scrollTop += top - box.top - INDEX_HEIGHT;
    else if (bottom > box.bottom) nav.scrollTop += bottom - box.bottom;
  }, [open]);

  return (
    <Box
      component="nav"
      ref={column}
      aria-label="Tables aléatoires"
      sx={{ ...bookmarksSx('left'), width: WIDTH }}
    >
      <ButtonBase
        onClick={() => onToggle(indexOpen && open ? open : 'index')}
        title="Tables aléatoires"
        aria-label="Index des tables aléatoires"
        aria-expanded={indexOpen}
        aria-controls={indexOpen ? controls : undefined}
        data-view="index"
        sx={{
          ...bookmarkSx('left'),
          height: 36,
          mb: 1,
          alignItems: 'stretch',
          // Il reste en vue quand les autres défilent.
          position: 'sticky',
          top: 0,
          zIndex: 1,
        }}
      >
        <Mark side="left" open={indexOpen} paper="raised">
          <CasinoIcon
            sx={{ fontSize: { xs: 15, sm: 18 }, color: 'text.secondary' }}
          />
        </Mark>
      </ButtonBase>
      {groups.map(({ category, tables: group }, i) =>
        group.map((t, j) => {
          const here = t.id === open;
          return (
            <ButtonBase
              key={t.id}
              onClick={() => onToggle(t.id)}
              title={category ? `${category} › ${t.name}` : t.name}
              aria-label={t.name}
              aria-expanded={here}
              aria-controls={here ? controls : undefined}
              data-view={t.id}
              sx={{
                ...bookmarkSx('left'),
                alignItems: 'stretch',
                // Trop de noms pour la hauteur : ils se raccourcissent, puis
                // la colonne défile.
                flexShrink: here ? 0 : 1,
                minHeight: 104,
                maxHeight: '12rem',
                // Un blanc entre deux catégories.
                mt: i > 0 && j === 0 ? 1 : 0,
              }}
            >
              <Mark side="left" open={here} paper="raised">
                <Box
                  component="span"
                  sx={{
                    ...bookmarkNameSx('left'),
                    fontWeight: here ? 700 : 600,
                  }}
                >
                  {t.name}
                </Box>
              </Mark>
            </ButtonBase>
          );
        }),
      )}
    </Box>
  );
};

export default RandomTableBookmarks;
