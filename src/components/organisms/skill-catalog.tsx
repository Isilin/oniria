import type { CatalogSkill } from '@/lib/db/sheet';
import { useCatalog } from '@/lib/hooks/use-catalog';
import { useNotifyError } from '@/lib/hooks/use-notify-error';
import { describeGroups, requirementGroups } from '@/lib/rules/skills';
import { skillLabel } from '@/lib/rules/xp';
import {
  DEGREE_COLORS,
  DEGREE_LABELS,
  SKILL_TYPE_LABELS,
  type SkillType,
} from '@/lib/sheet/display';
import { SKILL_DEGREES, SKILL_TYPES } from '@/lib/sheet/fields';
import AddIcon from '@mui/icons-material/Add';
import DeleteIcon from '@mui/icons-material/DeleteOutlineOutlined';
import EditIcon from '@mui/icons-material/Edit';
import {
  Box,
  Button,
  Chip,
  MenuItem,
  TextField,
  Typography,
} from '@mui/material';
import { useState } from 'react';
import DeleteConfirmation from '../molecules/_shared/delete-confirmation';
import MoreActions from '../molecules/_shared/more-actions';
import SectionCard from '../molecules/section-card';
import SkillDialog, { type SkillDraft } from './skill-dialog';

/** Sans accents ni majuscules : « epee » trouve « Épées ». */
const fold = (text: string) =>
  text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

const draftOf = (skill: CatalogSkill): SkillDraft => ({
  id: skill.id,
  type: skill.type,
  category: skill.category,
  degree: skill.degree,
  name: skill.name,
  description: skill.description ?? '',
  action: skill.action ?? '',
  condition: skill.condition ?? '',
  effect: skill.effect ?? '',
  requirement: skill.requirement ?? '',
  requires: requirementGroups(skill.requires),
});

/**
 * Compétences du catalogue : un type à la fois, rangées par catégorie puis
 * par degré. Trop de champs pour un tableau : chacune s'ouvre en dialogue.
 */
const SkillCatalog = () => {
  const { catalog, write } = useCatalog();
  const notifyError = useNotifyError();
  const [type, setType] = useState<SkillType>('GENERAL');
  const [search, setSearch] = useState('');
  const [draft, setDraft] = useState<SkillDraft | null>(null);
  const [toDelete, setToDelete] = useState<CatalogSkill | null>(null);

  const skills = catalog?.skills ?? [];
  const names = new Map(skills.map((s) => [s.id, skillLabel(s)]));
  const wanted = fold(search.trim());
  const shown = skills
    .filter(
      (s) =>
        s.type === type &&
        (!wanted || fold(`${s.category} ${s.name}`).includes(wanted)),
    )
    .sort(
      (a, b) =>
        a.category.localeCompare(b.category, 'fr') ||
        SKILL_DEGREES.indexOf(a.degree) - SKILL_DEGREES.indexOf(b.degree) ||
        a.name.localeCompare(b.name, 'fr'),
    );
  const categories = [...new Set(shown.map((s) => s.category))];

  const add = (category = '') =>
    setDraft({
      type,
      category,
      degree: 'BASE',
      name: '',
      description: '',
      action: '',
      condition: '',
      effect: '',
      requirement: '',
      requires: [],
    });

  return (
    <SectionCard title="Compétences">
      <Box
        sx={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'flex-end',
          gap: 2,
          mb: 2,
        }}
      >
        <TextField
          select
          size="small"
          label="Type"
          value={type}
          onChange={(e) => setType(e.target.value as SkillType)}
          sx={{ minWidth: 160 }}
        >
          {SKILL_TYPES.map((t) => (
            <MenuItem key={t} value={t}>
              {SKILL_TYPE_LABELS[t]}
            </MenuItem>
          ))}
        </TextField>
        <TextField
          size="small"
          type="search"
          label="Chercher"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button startIcon={<AddIcon />} onClick={() => add()}>
          Ajouter une compétence
        </Button>
      </Box>
      {shown.length === 0 && (
        <Typography variant="body2" color="textSecondary">
          Aucune compétence.
        </Typography>
      )}
      {categories.map((category) => (
        <Box key={category} sx={{ mb: 2 }}>
          <Typography variant="h5">{category}</Typography>
          <Box component="ul" sx={{ listStyle: 'none', m: 0, p: 0 }}>
            {shown
              .filter((s) => s.category === category)
              .map((skill) => {
                const needs = [
                  describeGroups(requirementGroups(skill.requires), (id) =>
                    names.get(id),
                  ),
                  skill.requirement && `MJ : ${skill.requirement}`,
                ].filter(Boolean);
                return (
                  <Box
                    component="li"
                    key={skill.id}
                    sx={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 1,
                      py: 0.5,
                      borderBottom: 1,
                      borderColor: 'rule',
                    }}
                  >
                    <Chip
                      size="small"
                      variant="outlined"
                      color={DEGREE_COLORS[skill.degree]}
                      label={DEGREE_LABELS[skill.degree]}
                    />
                    <Box sx={{ flex: 1, minWidth: 0 }}>
                      <Typography component="span">
                        {skillLabel(skill)}
                      </Typography>
                      {needs.length > 0 && (
                        <Typography
                          variant="caption"
                          color="textSecondary"
                          sx={{ display: 'block' }}
                        >
                          Nécessite : {needs.join(' · ')}
                        </Typography>
                      )}
                    </Box>
                    <MoreActions
                      size="small"
                      label={`Actions sur « ${skillLabel(skill)} »`}
                      actions={[
                        {
                          label: 'Modifier',
                          icon: <EditIcon fontSize="small" />,
                          onClick: () => setDraft(draftOf(skill)),
                        },
                        {
                          label: 'Supprimer',
                          icon: <DeleteIcon fontSize="small" />,
                          danger: true,
                          onClick: () => setToDelete(skill),
                        },
                      ]}
                    />
                  </Box>
                );
              })}
          </Box>
          <Button
            size="small"
            startIcon={<AddIcon />}
            onClick={() => add(category)}
          >
            Ajouter à « {category} »
          </Button>
        </Box>
      ))}
      {draft && (
        <SkillDialog
          key={draft.id ?? 'new'}
          initial={draft}
          skills={skills}
          onClose={() => setDraft(null)}
        />
      )}
      <DeleteConfirmation
        open={!!toDelete}
        onClose={() => setToDelete(null)}
        title={toDelete ? `Supprimer « ${skillLabel(toDelete)} » ?` : undefined}
        message="Elle disparaît du catalogue. Une compétence acquise par une fiche, ou demandée par une autre, ne se supprime pas."
        onValidated={() =>
          toDelete &&
          write('DELETE', `skills/${toDelete.id}`).catch(notifyError)
        }
      />
    </SectionCard>
  );
};

export default SkillCatalog;
