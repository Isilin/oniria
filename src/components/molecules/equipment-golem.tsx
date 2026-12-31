import { useSheet } from '@/lib/hooks/use-sheet';
import { Box, MenuItem, Select } from '@mui/material';
import { Struck } from '../atoms/struck';

/**
 * Le golem auquel une arme ou une armure est liée, parmi ceux de la fiche
 * (onglet Schémas).
 */
const EquipmentGolem = ({
  id,
  golemId,
  editable,
  onChange,
}: {
  id: string;
  golemId: string | null;
  editable: boolean;
  onChange: (golemId: string | null) => void;
}) => {
  const { sheet } = useSheet(id);
  // Un golem supprimé ne lie plus rien ; rayé, il reste affiché, barré.
  const current = sheet.golems.find((g) => g.id === golemId);
  const golems = sheet.golems.filter((g) => !g.lostAt || g === current);
  const nameOf = (golem: (typeof golems)[number]) => (
    <Struck struck={!!golem.lostAt}>{golem.name || 'Sans nom'}</Struck>
  );

  if (!editable) return current ? nameOf(current) : '-';
  return (
    <Select
      size="small"
      variant="standard"
      value={current?.id ?? ''}
      displayEmpty
      onChange={(e) => onChange(e.target.value || null)}
      inputProps={{ 'aria-label': 'Golem lié' }}
    >
      <MenuItem value="">
        <Box component="span" sx={{ color: 'text.secondary' }}>
          -
        </Box>
      </MenuItem>
      {golems.length === 0 && (
        <MenuItem value="aucun" disabled>
          Aucun golem : en ajouter un dans l’onglet Schémas.
        </MenuItem>
      )}
      {golems.map((golem) => (
        <MenuItem key={golem.id} value={golem.id}>
          {nameOf(golem)}
        </MenuItem>
      ))}
    </Select>
  );
};

export default EquipmentGolem;
