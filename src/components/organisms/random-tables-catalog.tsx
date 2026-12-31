import { useRandomTables } from '@/lib/hooks/use-random-tables';
import { byCategory, RANDOM_TABLE_PARAM } from '@/lib/random-tables';
import AddIcon from '@mui/icons-material/Add';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import { Box, Button, CircularProgress, Typography } from '@mui/material';
import { useState } from 'react';
import { useSearchParams } from 'react-router';
import LoadError from '../atoms/load-error';
import RandomTableIndex from '../molecules/random-table-index';
import SectionCard from '../molecules/section-card';
import CreateRandomTableDialog from './create-random-table-dialog';
import RandomTableEditor from './random-table-editor';

/**
 * Tables aléatoires du catalogue : l'index à gauche, la table ouverte à
 * droite. Sur un écran étroit, l'une ou l'autre.
 */
const RandomTablesCatalog = () => {
  const { tables, error, retry } = useRandomTables();
  const [params] = useSearchParams();
  // La table demandée par l'adresse (« Modifier », depuis une fiche).
  const [selected, setSelected] = useState(params.get(RANDOM_TABLE_PARAM));
  const [creating, setCreating] = useState(false);

  if (!tables) {
    return error ? (
      <LoadError
        what="Les tables aléatoires n'ont pas pu être lues."
        error={error}
        onRetry={retry}
      />
    ) : (
      <CircularProgress />
    );
  }

  const table = tables.find((t) => t.id === selected);

  return (
    <SectionCard title="Tables aléatoires">
      <Typography variant="body2" color="textSecondary" sx={{ mb: 2 }}>
        Rencontres, trouvailles, météo… Tu les ouvres pendant la partie depuis
        le bord gauche d’une fiche ou d’une table de jeu. Les joueurs ne les
        voient jamais.
      </Typography>
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: '17rem minmax(0, 1fr)',
          },
          columnGap: 5,
          alignItems: 'start',
        }}
      >
        <Box
          sx={{
            display: { xs: table ? 'none' : 'flex', md: 'flex' },
            flexDirection: 'column',
            alignItems: 'stretch',
            gap: 1.5,
          }}
        >
          {/* En tête : une longue liste le pousserait hors de l'écran. */}
          <Box>
            <Button
              size="small"
              startIcon={<AddIcon />}
              onClick={() => setCreating(true)}
            >
              Ajouter une table
            </Button>
          </Box>
          {tables.length > 0 && (
            <RandomTableIndex
              tables={tables}
              selected={table?.id}
              onOpen={setSelected}
            />
          )}
        </Box>
        {table ? (
          <Box sx={{ minWidth: 0 }}>
            <Button
              size="small"
              startIcon={<ArrowBackIcon />}
              onClick={() => setSelected(null)}
              sx={{ display: { md: 'none' }, mb: 1 }}
            >
              Toutes les tables
            </Button>
            <RandomTableEditor
              key={table.id}
              table={table}
              tables={tables}
              onDeleted={() => setSelected(null)}
            />
          </Box>
        ) : (
          <Typography
            variant="body2"
            color="textSecondary"
            sx={{
              // Sur téléphone, la liste suffit ; sans elle, on explique.
              display: {
                xs: tables.length > 0 ? 'none' : 'block',
                md: 'block',
              },
              mt: { xs: 1, md: 0 },
            }}
          >
            {tables.length > 0
              ? 'Choisis une table pour la modifier.'
              : 'Aucune table pour le moment. Choisis un dé\u00a0: la table se crée avec une entrée par face, que tu regroupes ensuite en plages.'}
          </Typography>
        )}
      </Box>
      <CreateRandomTableDialog
        open={creating}
        onClose={() => setCreating(false)}
        onCreated={(t) => setSelected(t.id)}
        categories={byCategory(tables)
          .map((g) => g.category)
          .filter(Boolean)}
      />
    </SectionCard>
  );
};

export default RandomTablesCatalog;
