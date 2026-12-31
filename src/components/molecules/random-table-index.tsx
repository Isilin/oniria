import { byCategory, dieLabel, type RandomTable } from '@/lib/random-tables';
import { matchesSearch } from '@/lib/helpers/search';
import { MEDIA, MOTION, RULES } from '@/theme/theme';
import { Box, ButtonBase, TextField, Typography } from '@mui/material';
import { useState } from 'react';

/** Au-delà, chercher va plus vite que parcourir. */
const SEARCH_FROM = 9;

interface Props {
  tables: RandomTable[];
  /** La table ouverte à côté de l'index (page Catalogue). */
  selected?: string | null;
  onOpen: (id: string) => void;
}

/** L'index des tables aléatoires : par catégorie, chacune avec son dé. */
const RandomTableIndex = ({ tables, selected, onOpen }: Props) => {
  const [search, setSearch] = useState('');
  const shown = tables.filter((t) =>
    matchesSearch(`${t.category} ${t.name}`, search),
  );
  const groups = byCategory(shown);

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
      {tables.length >= SEARCH_FROM && (
        <TextField
          size="small"
          variant="standard"
          type="search"
          label="Chercher une table"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      )}
      {shown.length === 0 && (
        <Typography variant="body2" color="textSecondary">
          Aucune table ne correspond à « {search} ».
        </Typography>
      )}
      {groups.map(({ category, tables: group }) => (
        <Box key={category} component="section">
          {/* Une seule liste, sans catégorie : pas de titre à lui donner. */}
          {(category || groups.length > 1) && (
            <Typography
              variant="h5"
              component="h3"
              sx={{ overflowWrap: 'anywhere', borderBottom: RULES.group }}
            >
              {category || 'Sans catégorie'}
            </Typography>
          )}
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {group.map((t) => (
              <Box
                component="li"
                key={t.id}
                sx={{ borderBottom: RULES.hairline }}
              >
                <ButtonBase
                  onClick={() => onOpen(t.id)}
                  aria-current={t.id === selected || undefined}
                  sx={{
                    width: '100%',
                    minHeight: 36,
                    py: 0.5,
                    px: 0.5,
                    display: 'flex',
                    alignItems: 'baseline',
                    justifyContent: 'space-between',
                    gap: 2,
                    textAlign: 'left',
                    transition: `background-color ${MOTION.quick}ms ease-out`,
                    '&:hover': { bgcolor: 'action.hover' },
                    '&[aria-current]': { bgcolor: 'action.selected' },
                    '&:focus-visible': { outlineOffset: -2 },
                    [MEDIA.touch]: { minHeight: 44 },
                  }}
                >
                  <Typography
                    variant="hand"
                    component="span"
                    sx={{ minWidth: 0, overflowWrap: 'anywhere' }}
                  >
                    {t.name}
                  </Typography>
                  <Typography
                    variant="numeral"
                    component="span"
                    color="textSecondary"
                  >
                    {dieLabel(t.die)}
                  </Typography>
                </ButtonBase>
              </Box>
            ))}
          </Box>
        </Box>
      ))}
    </Box>
  );
};

export default RandomTableIndex;
