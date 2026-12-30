import { useNickname } from '@/lib/hooks/use-nickname';
import { NICKNAME_MAX } from '@/lib/nickname';
import { Box, Typography } from '@mui/material';
import EditableField from '../atoms/editable-field';

/** Le pseudo de la personne connectée, à corriger sur place. */
const NicknameField = () => {
  const { nickname, rename } = useNickname();

  return (
    <Box sx={{ textAlign: 'center', maxWidth: '100%' }}>
      <Typography variant="overline" component="p" color="textSecondary">
        Ton pseudo
      </Typography>
      <EditableField
        value={nickname}
        placeholder="Sans nom"
        aria-label="ton pseudo"
        maxLength={NICKNAME_MAX}
        // Un pseudo fait d'espaces ne remplace pas le précédent.
        onChange={(name) => name.trim() && void rename(name)}
      />
    </Box>
  );
};

export default NicknameField;
