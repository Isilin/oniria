import {
  ADVANTAGE_COLUMNS,
  ADVANTAGE_ROWS,
  CONFLICT_ACTIONS,
  CONFLICT_INITIATIVE,
  CONFLICT_SKILLS,
} from '@/lib/rules/conflict';
import RulesIcon from '@mui/icons-material/MenuBookOutlined';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Tooltip,
  Typography,
} from '@mui/material';
import { useState } from 'react';

const Entries = ({
  title,
  entries,
}: {
  title: string;
  entries: { label: string; text: string; formula?: string }[];
}) => (
  <Box sx={{ mb: 2 }}>
    <Typography variant="h6" component="h3" gutterBottom>
      {title}
    </Typography>
    {entries.map((e) => (
      <Typography key={e.label} variant="body2" sx={{ mb: 0.5 }}>
        <strong>{e.label}</strong>
        {e.formula && ` (${e.formula})`} : {e.text}
      </Typography>
    ))}
  </Box>
);

/**
 * Aide de jeu, en lecture seule : initiative, manœuvres, effets des
 * compétences martiales et tableau d'avantage du MJ.
 */
const ConflictRulesDialog = () => {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Tooltip title="Règles du conflit">
        <IconButton
          size="small"
          aria-label="Règles du conflit"
          onClick={() => setOpen(true)}
        >
          <RulesIcon fontSize="small" />
        </IconButton>
      </Tooltip>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        maxWidth="md"
        fullWidth
        scroll="paper"
      >
        <DialogTitle>Règles du conflit</DialogTitle>
        <DialogContent dividers>
          <Entries title="Initiative" entries={CONFLICT_INITIATIVE} />
          <Entries title="Manœuvres" entries={CONFLICT_ACTIONS} />
          <Entries title="Compétences martiales" entries={CONFLICT_SKILLS} />
          <Typography variant="h6" component="h3" gutterBottom>
            Avantage
          </Typography>
          <TableContainer>
            <Table size="small" aria-label="Tableau d'avantage">
              <TableHead>
                <TableRow>
                  <TableCell>Situation</TableCell>
                  {ADVANTAGE_COLUMNS.map((c) => (
                    <TableCell key={c}>{c}</TableCell>
                  ))}
                </TableRow>
              </TableHead>
              <TableBody>
                {ADVANTAGE_ROWS.map((row) => (
                  <TableRow key={row.situation}>
                    <TableCell component="th" scope="row">
                      {row.situation}
                    </TableCell>
                    {row.cells.map((cell, i) => (
                      <TableCell key={ADVANTAGE_COLUMNS[i]}>{cell}</TableCell>
                    ))}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </TableContainer>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpen(false)}>Fermer</Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default ConflictRulesDialog;
