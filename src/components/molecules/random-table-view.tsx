import { type RandomTable, rangeLabel, withFirst } from '@/lib/random-tables';
import { MEDIA, RULES } from '@/theme/theme';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import { Box, Button, Typography } from '@mui/material';

interface Props {
  table: RandomTable;
  tables: RandomTable[];
  onOpen: (id: string) => void;
}

/** Une table à lire pendant la partie : le jet, puis ce qu'il donne. */
const RandomTableView = ({ table, tables, onOpen }: Props) => {
  const names = new Map(tables.map((t) => [t.id, t.name]));
  return (
    <Box
      component="table"
      aria-label={table.name}
      sx={{ width: '100%', borderCollapse: 'collapse', borderTop: RULES.group }}
    >
      <tbody>
        {withFirst(table.entries).map(({ first, last, text, targetId }) => {
          const target = targetId ? names.get(targetId) : undefined;
          return (
            <Box
              component="tr"
              key={first}
              sx={{
                borderBottom: RULES.hairline,
                '&:hover': { bgcolor: 'action.hover' },
              }}
            >
              <Typography
                component="th"
                scope="row"
                variant="numeral"
                sx={{
                  width: '4.5rem',
                  py: 1,
                  pr: 1.5,
                  textAlign: 'right',
                  verticalAlign: 'top',
                  whiteSpace: 'nowrap',
                  // Sur la ligne d'écriture de l'effet, plus grand.
                  lineHeight: '1.5rem',
                }}
              >
                {rangeLabel(first, last)}
              </Typography>
              <Box component="td" sx={{ py: 1, verticalAlign: 'top' }}>
                {(text || !target) && (
                  <Typography
                    variant="hand"
                    component="div"
                    sx={{
                      lineHeight: '1.5rem',
                      whiteSpace: 'pre-line',
                      overflowWrap: 'anywhere',
                      ...(!text && { color: 'text.secondary' }),
                    }}
                  >
                    {text || '-'}
                  </Typography>
                )}
                {target && (
                  <Button
                    size="small"
                    endIcon={<ArrowForwardIcon />}
                    onClick={() => onOpen(targetId)}
                    sx={{
                      ml: '-5px',
                      py: 0.25,
                      textAlign: 'left',
                      overflowWrap: 'anywhere',
                      [MEDIA.touch]: { minHeight: 44 },
                    }}
                  >
                    {targetId === table.id
                      ? 'Relancer sur cette table'
                      : target}
                  </Button>
                )}
              </Box>
            </Box>
          );
        })}
      </tbody>
    </Box>
  );
};

export default RandomTableView;
