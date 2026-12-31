import {
  dieLabel,
  RANDOM_TABLE_PARAM,
  RANDOM_TABLES_TAB,
  type RandomTable,
} from '@/lib/random-tables';
import { EASE, EASE_LEAVE, MOTION, PAPER_GRAIN, RULES } from '@/theme/theme';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CloseIcon from '@mui/icons-material/Close';
import EditIcon from '@mui/icons-material/Edit';
import { Box, Button, IconButton, Tooltip, Typography } from '@mui/material';
import { type KeyboardEvent, type Ref, useId } from 'react';
import Link from '../atoms/link';
import SectionHeading from '../atoms/section-heading';
import RandomTableIndex from '../molecules/random-table-index';
import RandomTableView from '../molecules/random-table-view';

interface Props {
  id: string;
  ref: Ref<HTMLElement>;
  tables: RandomTable[];
  /** La table ouverte ; sans elle, l'index. */
  table: RandomTable | undefined;
  /** La table d'où l'on vient par un lien. */
  from: RandomTable | undefined;
  /** Vers l'avant (un lien, une table), ou vers l'arrière (le retour). */
  direction: 'next' | 'prev';
  leaving: boolean;
  onOpen: (id: string) => void;
  onBack: () => void;
  onClose: () => void;
  /** La feuille est sortie de l'écran. */
  onLeft: () => void;
}

const catalogHref = (table?: RandomTable) =>
  `/catalogue${table ? `?${RANDOM_TABLE_PARAM}=${table.id}` : ''}#${RANDOM_TABLES_TAB}`;

/**
 * Une feuille volante du MJ, glissée depuis la gauche par-dessus la fiche :
 * l'index de ses tables aléatoires, ou l'une d'elles. La fiche reste
 * utilisable à côté.
 */
const RandomTablesLeaf = ({
  id,
  ref,
  tables,
  table,
  from,
  direction,
  leaving,
  onOpen,
  onBack,
  onClose,
  onLeft,
}: Props) => {
  const titleId = useId();

  return (
    <Box
      component="section"
      id={id}
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      onKeyDown={(e: KeyboardEvent) => {
        if (e.key !== 'Escape') return;
        e.stopPropagation();
        onClose();
      }}
      onAnimationEnd={(e) => {
        if (leaving && e.target === e.currentTarget) onLeft();
      }}
      sx={{
        position: 'sticky',
        top: { xs: 0, sm: 20 },
        width: { xs: '100%', sm: 'min(34rem, 100%)' },
        height: { xs: '100svh', sm: 'calc(100svh - 40px)' },
        display: 'flex',
        bgcolor: 'raised',
        backgroundImage: PAPER_GRAIN,
        border: RULES.ink,
        boxShadow: '0 24px 48px -12px rgba(0, 0, 0, 0.45)',
        '&:focus-visible': { outline: 'none' },
        transformOrigin: '0 50%',
        animation: leaving
          ? `oniria-slip-away ${MOTION.state}ms ${EASE_LEAVE} both`
          : `oniria-slip ${MOTION.slip}ms ${EASE} both`,
        '@media (prefers-reduced-motion: reduce)': {
          animation: leaving
            ? `oniria-fade-away ${MOTION.leave}ms ease-out both`
            : `oniria-fade ${MOTION.state}ms ease-out both`,
        },
      }}
    >
      {/* Le cadre imprimé, comme sur la fiche : un trait fort, un trait fin. */}
      <Box
        sx={{
          flex: 1,
          minWidth: 0,
          m: { xs: 0.5, sm: 1 },
          border: RULES.frame,
          outline: RULES.ink,
          outlineOffset: -6,
          p: '6px',
          display: 'flex',
        }}
      >
        <Box
          // Une autre page : elle arrive du côté où l'on va, remontée en haut.
          key={table?.id ?? 'index'}
          sx={{
            flex: 1,
            minWidth: 0,
            overflowY: 'auto',
            overscrollBehavior: 'contain',
            px: { xs: 1.5, sm: 2.5 },
            pt: 1,
            pb: 3,
            animation: `oniria-page-${direction} ${MOTION.state}ms ${EASE} both`,
            '@media (prefers-reduced-motion: reduce)': {
              animation: `oniria-fade ${MOTION.state}ms ease-out both`,
            },
          }}
        >
          <Box
            sx={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 1,
              minHeight: 40,
              mb: 1,
            }}
          >
            {table ? (
              <Button
                size="small"
                startIcon={<ArrowBackIcon />}
                onClick={onBack}
                sx={{ ml: '-5px', minWidth: 0, textAlign: 'left' }}
              >
                {from ? from.name : 'Toutes les tables'}
              </Button>
            ) : (
              <SectionHeading sx={{ flex: 1 }}>
                <span id={titleId}>Tables aléatoires</span>
              </SectionHeading>
            )}
            <Box sx={{ display: 'flex', flexShrink: 0 }}>
              <Tooltip
                title={
                  table ? 'Modifier dans le catalogue' : 'Gérer les tables'
                }
              >
                <IconButton
                  component={Link}
                  href={catalogHref(table)}
                  aria-label={
                    table ? 'Modifier dans le catalogue' : 'Gérer les tables'
                  }
                  size="small"
                >
                  <EditIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <IconButton
                size="small"
                aria-label="Fermer les tables aléatoires"
                onClick={onClose}
              >
                <CloseIcon fontSize="small" />
              </IconButton>
            </Box>
          </Box>
          {table ? (
            <>
              <Box
                sx={{
                  display: 'flex',
                  alignItems: 'baseline',
                  justifyContent: 'space-between',
                  gap: 2,
                  mb: 1.5,
                }}
              >
                <Typography
                  id={titleId}
                  variant="h2"
                  sx={{
                    fontSize: '2rem',
                    color: 'primary.main',
                    minWidth: 0,
                    overflowWrap: 'anywhere',
                  }}
                >
                  {table.name}
                </Typography>
                <Typography variant="numeral" sx={{ fontSize: '1.375rem' }}>
                  {dieLabel(table.die)}
                </Typography>
              </Box>
              <RandomTableView table={table} tables={tables} onOpen={onOpen} />
            </>
          ) : tables.length > 0 ? (
            <RandomTableIndex tables={tables} onOpen={onOpen} />
          ) : (
            <>
              <Typography variant="body2" color="textSecondary">
                Aucune table pour le moment. Tu les crées dans le catalogue,
                avec leur dé et leurs résultats.
              </Typography>
              <Button component={Link} href={catalogHref()} sx={{ mt: 1 }}>
                Créer une table
              </Button>
            </>
          )}
        </Box>
      </Box>
    </Box>
  );
};

export default RandomTablesLeaf;
