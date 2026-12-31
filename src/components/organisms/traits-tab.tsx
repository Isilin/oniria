import { useSheet } from '@/lib/hooks/use-sheet';
import { BALANCES_MAX } from '@/lib/sheet/fields';
import { formatBalances, parseBalances } from '@/lib/sheet/display';
import { Alert, Box, Typography } from '@mui/material';
import { useSnackbar } from 'notistack';
import EditableField from '../atoms/editable-field';
import SectionCard from '../molecules/section-card';
import SheetCollection from './sheet-collection';

/** Un ou plusieurs montants, écrits d'un trait de plume : « -1/+2 ». */
const Balances = ({
  balances,
  editable,
  onChange,
}: {
  balances: number[];
  editable: boolean;
  onChange: (balances: number[]) => void;
}) => {
  const { enqueueSnackbar } = useSnackbar();
  return (
    <EditableField
      value={formatBalances(balances)}
      editable={editable}
      minWidth={80}
      aria-label="Balance"
      onChange={(raw) => {
        const next = parseBalances(raw);
        if (!next || next.length > BALANCES_MAX) {
          enqueueSnackbar(
            next
              ? `Balance\u00a0: ${BALANCES_MAX} montants au plus.`
              : 'Balance\u00a0: des nombres entiers séparés par «\u00a0/\u00a0», comme -1/+2.',
            { variant: 'warning' },
          );
          return;
        }
        onChange(next);
      }}
    />
  );
};

const TraitsTab = ({ id }: { id: string }) => {
  const { computed, canEdit, updateItem } = useSheet(id);
  const balance = computed.inbornTraitsBalance;

  return (
    // Deux sections de la feuille, comme l'onglet Caractéristiques : pas de
    // cartes, un titre frappé et son filet.
    <Box
      sx={{
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        width: '100%',
        pt: 2,
      }}
    >
      <SectionCard title="Traits innés">
        <SheetCollection
          id={id}
          collection="traits"
          filter={(t) => t.inborn}
          defaults={{ inborn: true, balances: [0] }}
          addLabel="Ajouter un trait inné"
          emptyLabel="Aucun trait inné."
          columns={[
            { key: 'name', label: 'Trait' },
            {
              key: 'balances',
              label: 'Balance',
              width: 120,
              tooltip:
                'Positif pour un avantage, négatif pour un défaut. Un trait peut avoir plusieurs montants, qui comptent tous : -1/+2. Les traits innés se compensent.',
              render: (row) => (
                <Balances
                  balances={row.balances}
                  editable={canEdit && !row.lostAt}
                  onChange={(balances) =>
                    updateItem('traits', row.id, { balances })
                  }
                />
              ),
            },
            { key: 'description', label: 'Description', type: 'multiline' },
          ]}
          footer={
            <Alert severity={balance === 0 ? 'success' : 'warning'}>
              Équilibre des traits innés :{' '}
              {balance > 0 ? `+${balance}` : balance}
              {balance !== 0 &&
                ' (dans les fiches existantes, les traits innés totalisent 0)'}
            </Alert>
          }
        />
      </SectionCard>
      <SectionCard title="Traits acquis">
        <Typography variant="body2" color="textSecondary" sx={{ mb: 1 }}>
          Séquelles, renommée, faveurs divines, objets marquants… gagnés en
          cours de jeu.
        </Typography>
        <SheetCollection
          id={id}
          collection="traits"
          filter={(t) => !t.inborn}
          defaults={{ inborn: false }}
          addLabel="Ajouter un trait acquis"
          emptyLabel="Aucun trait acquis."
          columns={[
            { key: 'name', label: 'Trait' },
            { key: 'description', label: 'Description', type: 'multiline' },
          ]}
        />
      </SectionCard>
    </Box>
  );
};

export default TraitsTab;
