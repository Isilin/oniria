import type { CatalogSkill } from '@/lib/db/sheet';
import { searchWithCategory } from '@/lib/helpers/search';
import { useCatalog } from '@/lib/hooks/use-catalog';
import { useNotifyError } from '@/lib/hooks/use-notify-error';
import { SKILL_COSTS, skillLabel } from '@/lib/rules/xp';
import {
  DEGREE_LABELS,
  SKILL_TYPE_LABELS,
  type SkillDegree,
  type SkillType,
} from '@/lib/sheet/display';
import {
  SKILL_DEGREES,
  SKILL_TYPES,
  STRING_MAX,
  TEXT_MAX,
} from '@/lib/sheet/fields';
import AddIcon from '@mui/icons-material/Add';
import {
  Autocomplete,
  Box,
  Button,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import ActionDialog from '../molecules/_shared/action-dialog';

export interface SkillDraft {
  /** Absent : une nouvelle compétence. */
  id?: string;
  type: SkillType;
  category: string;
  degree: SkillDegree;
  name: string;
  description: string;
  action: string;
  condition: string;
  effect: string;
  requirement: string;
  /** Groupes de prérequis : une compétence de chaque groupe. */
  requires: string[][];
}

interface Props {
  initial: SkillDraft;
  skills: CatalogSkill[];
  onClose: () => void;
}

/** Une compétence du catalogue : tous ses champs, et ses prérequis. */
const SkillDialog = ({ initial, skills, onClose }: Props) => {
  const { write } = useCatalog();
  const notifyError = useNotifyError();
  const [draft, setDraft] = useState(initial);
  const set = (patch: Partial<SkillDraft>) => setDraft({ ...draft, ...patch });

  const byId = new Map(skills.map((s) => [s.id, s]));
  const categories = [
    ...new Set(
      skills.filter((s) => s.type === draft.type).map((s) => s.category),
    ),
  ].sort((a, b) => a.localeCompare(b, 'fr'));
  const used = new Set(draft.requires.flat());
  const setGroup = (index: number, ids: string[]) =>
    set({ requires: draft.requires.map((g, i) => (i === index ? ids : g)) });

  const submit = async () => {
    const { id, ...body } = draft;
    try {
      await write(id ? 'PATCH' : 'POST', id ? `skills/${id}` : 'skills', body);
      onClose();
    } catch (e) {
      notifyError(e);
    }
  };

  const text = (
    key: 'description' | 'condition' | 'effect' | 'requirement' | 'action',
    label: string,
    helperText?: string,
  ) => (
    <TextField
      label={label}
      value={draft[key]}
      onChange={(e) => set({ [key]: e.target.value })}
      multiline={key !== 'action'}
      helperText={helperText}
      fullWidth
      slotProps={{
        htmlInput: { maxLength: key === 'action' ? STRING_MAX : TEXT_MAX },
      }}
    />
  );

  return (
    <ActionDialog
      open
      onClose={onClose}
      title={
        initial.id
          ? `Modifier « ${skillLabel(initial)} »`
          : 'Nouvelle compétence'
      }
      confirmLabel="Enregistrer"
      onConfirm={submit}
      confirmDisabled={!draft.name.trim() || !draft.category.trim()}
      maxWidth="sm"
      fullWidth
    >
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 1 }}>
        <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 2 }}>
          <TextField
            select
            label="Type"
            value={draft.type}
            onChange={(e) => set({ type: e.target.value as SkillType })}
            sx={{ flex: '1 1 10rem' }}
          >
            {SKILL_TYPES.map((t) => (
              <MenuItem key={t} value={t}>
                {SKILL_TYPE_LABELS[t]}
              </MenuItem>
            ))}
          </TextField>
          <TextField
            select
            label="Degré"
            value={draft.degree}
            onChange={(e) => set({ degree: e.target.value as SkillDegree })}
            sx={{ flex: '1 1 10rem' }}
          >
            {SKILL_DEGREES.map((d) => (
              <MenuItem key={d} value={d}>
                {DEGREE_LABELS[d]} ({SKILL_COSTS[d]} XP)
              </MenuItem>
            ))}
          </TextField>
        </Box>
        <Autocomplete
          freeSolo
          options={categories}
          inputValue={draft.category}
          onInputChange={(_, category) => set({ category })}
          renderInput={(params) => (
            <TextField {...params} label="Catégorie" required />
          )}
        />
        <TextField
          label="Nom"
          required
          value={draft.name}
          onChange={(e) => set({ name: e.target.value })}
          helperText="« - » pour la base qui porte le nom de sa catégorie."
          slotProps={{ htmlInput: { maxLength: STRING_MAX } }}
        />
        {text('description', 'Description')}
        {text('action', 'Type de technique', 'Offensive, Parade…')}
        {text('condition', 'Condition')}
        {text('effect', 'Effet')}
        <Box role="group" aria-label="Prérequis">
          <Typography variant="subtitle2" color="textSecondary">
            Prérequis
          </Typography>
          <Typography variant="body2" color="textSecondary">
            Il faut une compétence de chaque ligne ; dans une ligne, l’une ou
            l’autre suffit.
          </Typography>
          {draft.requires.map((ids, index) => (
            <Autocomplete
              // Une ligne n'a pas d'autre identité que sa place.
              // oxlint-disable-next-line react/no-array-index-key
              key={index}
              multiple
              size="small"
              sx={{ mt: 1 }}
              options={skills.filter(
                (s) =>
                  s.id !== initial.id &&
                  (!used.has(s.id) || ids.includes(s.id)),
              )}
              groupBy={(s) => s.category}
              filterOptions={searchWithCategory((s) => s.category)}
              getOptionLabel={skillLabel}
              getOptionKey={(s) => s.id}
              isOptionEqualToValue={(a, b) => a.id === b.id}
              value={ids.flatMap((id) => byId.get(id) ?? [])}
              onChange={(_, chosen) =>
                setGroup(
                  index,
                  chosen.map((s) => s.id),
                )
              }
              renderInput={(params) => (
                <TextField
                  {...params}
                  label={index === 0 ? 'L’une de' : 'Et l’une de'}
                />
              )}
              noOptionsText="Aucune compétence"
            />
          ))}
          <Button
            size="small"
            startIcon={<AddIcon />}
            onClick={() => set({ requires: [...draft.requires, []] })}
          >
            Ajouter un prérequis
          </Button>
        </Box>
        {text(
          'requirement',
          'Prérequis à valider par le MJ',
          '« Mentor »… : seul un MJ pourra alors ajouter la compétence.',
        )}
      </Box>
    </ActionDialog>
  );
};

export default SkillDialog;
