import useAnchor from '@/lib/hooks/use-anchor';
import { useCatalog } from '@/lib/hooks/use-catalog';
import { GOLEM_PART_KINDS } from '@/lib/sheet/fields';
import type { GolemPartKind } from '@/lib/sheet/golems';
import { Box, CircularProgress, Tab, Tabs, Typography } from '@mui/material';
import LoadError from '../atoms/load-error';
import TabContent from '../atoms/tab-content';
import CatalogTable from './catalog-table';
import EquipmentCatalog from './equipment-catalog';
import RandomTablesCatalog from './random-tables-catalog';
import SkillCatalog from './skill-catalog';

const TABS = [
  'Compétences',
  'Schémas',
  'Magie',
  'Équipement',
  'Aspects',
  // Sa place est aussi dans une adresse : RANDOM_TABLES_TAB.
  'Tables aléatoires',
];

/** Types de Corpus, types de potentiel et potentiels de la Spyrée. */
const SchemesCatalog = () => {
  const { catalog } = useCatalog();
  if (!catalog) return null;
  const { corpusTypes, potentialTypes, potentials } = catalog;
  const types = potentialTypes.map((t) => ({
    id: t.id,
    name: t.name,
    category: t.category.name,
  }));
  return (
    <>
      <CatalogTable
        title="Types de Corpus"
        path="corpus-types"
        rows={corpusTypes}
        columns={[{ key: 'name', label: 'Nom' }]}
        newName="Nouveau type"
        addLabel="Ajouter un type de Corpus"
        emptyLabel="Aucun type."
      />
      <CatalogTable
        title="Types de potentiel"
        hint="La catégorie regroupe les types ; une catégorie sans type disparaît."
        path="potential-types"
        rows={types}
        columns={[
          { key: 'category', label: 'Catégorie', minWidth: '8rem' },
          { key: 'name', label: 'Nom' },
        ]}
        newName="Nouveau type"
        defaults={{ category: types.at(-1)?.category ?? 'Divers' }}
        addLabel="Ajouter un type de potentiel"
        emptyLabel="Aucun type."
      />
      <CatalogTable
        title="Potentiels de la Spyrée"
        path="potentials"
        rows={potentials}
        columns={[
          {
            key: 'typeId',
            label: 'Type',
            type: 'select',
            required: true,
            options: types.map((t) => ({ value: t.id, label: t.name })),
          },
          { key: 'name', label: 'Nom' },
          { key: 'description', label: 'Description', type: 'multiline' },
        ]}
        newName="Nouveau potentiel"
        // Un potentiel a toujours un type : il en faut un d'abord.
        defaults={types.length ? { typeId: types[0].id } : null}
        addLabel="Ajouter un potentiel"
        emptyLabel="Aucun potentiel."
      />
    </>
  );
};

const PropertyCatalog = () => {
  const { catalog } = useCatalog();
  return (
    <CatalogTable
      title="Propriétés d'équipement"
      hint="La propriété « Hybride » donne à une arme sa valeur requise à deux mains : la renommer retire cet effet."
      path="properties"
      rows={catalog?.properties ?? []}
      columns={[
        { key: 'name', label: 'Nom' },
        { key: 'description', label: 'Description', type: 'multiline' },
      ]}
      newName="Nouvelle propriété"
      addLabel="Ajouter une propriété"
      emptyLabel="Aucune propriété."
    />
  );
};

const GOLEM_PART_WORDS: Record<
  GolemPartKind,
  { title: string; newName: string; add: string; empty: string }
> = {
  ARTEFACT: {
    title: 'Artefacts de golem',
    newName: 'Nouvel artefact',
    add: 'Ajouter un artefact',
    empty: 'Aucun artefact.',
  },
  SYMBIOSIS: {
    title: 'Symbioses de golem',
    newName: 'Nouvelle symbiose',
    add: 'Ajouter une symbiose',
    empty: 'Aucune symbiose.',
  },
  HEART: {
    title: "Cœurs de golem d'âme",
    newName: 'Nouveau cœur',
    add: 'Ajouter un cœur',
    empty: 'Aucun cœur.',
  },
  CONSCIENCE: {
    title: "Consciences de golem d'esprit",
    newName: 'Nouvelle conscience',
    add: 'Ajouter une conscience',
    empty: 'Aucune conscience.',
  },
};

/** Ce que les golems de la fiche proposent, liste par liste. */
const GolemPartCatalog = () => {
  const { catalog } = useCatalog();
  return (
    <>
      <Typography variant="body2" color="textSecondary">
        Les fiches proposent ces éléments pour leurs golems, où chacun peut
        aussi écrire les siens. Un nouveau nom suit sur les fiches.
      </Typography>
      {GOLEM_PART_KINDS.map((kind) => {
        const words = GOLEM_PART_WORDS[kind];
        return (
          <CatalogTable
            key={kind}
            title={words.title}
            path="golem-parts"
            rows={(catalog?.golemParts ?? []).filter((p) => p.kind === kind)}
            columns={[
              { key: 'name', label: 'Nom' },
              { key: 'description', label: 'Description', type: 'multiline' },
            ]}
            newName={words.newName}
            defaults={{ kind }}
            addLabel={words.add}
            emptyLabel={words.empty}
          />
        );
      })}
    </>
  );
};

const AspectCatalog = () => {
  const { catalog } = useCatalog();
  return (
    <CatalogTable
      title="Aspects"
      hint="Proposés dans le champ « Aspect » de la fiche, où chacun peut toujours écrire autre chose."
      path="aspects"
      rows={catalog?.aspects ?? []}
      columns={[{ key: 'name', label: 'Nom' }]}
      newName="Nouvel aspect"
      addLabel="Ajouter un aspect"
      emptyLabel="Aucun aspect."
    />
  );
};

/**
 * La page Catalogue du MJ : un onglet par partie de la fiche, puis ses tables
 * aléatoires.
 */
const RulesCatalog = () => {
  const anchor = useAnchor();
  const value = anchor >= 0 && anchor < TABS.length ? anchor : 0;
  const { catalog, error, retry } = useCatalog();

  if (!catalog) {
    return error ? (
      <LoadError
        what="Le catalogue n'a pas pu être lu."
        error={error}
        onRetry={retry}
      />
    ) : (
      <CircularProgress />
    );
  }

  const content = [
    <SkillCatalog key="skills" />,
    <SchemesCatalog key="schemes" />,
    <>
      <EquipmentCatalog kinds={['SPELL', 'GOLEM']} />
      <GolemPartCatalog />
    </>,
    <>
      <EquipmentCatalog kinds={['MELEE', 'RANGE', 'ARMOR']} />
      <PropertyCatalog />
    </>,
    <AspectCatalog key="aspects" />,
    <RandomTablesCatalog key="random" />,
  ];

  return (
    <>
      <Tabs
        value={value}
        onChange={(_, next) => {
          window.location.hash = String(next);
        }}
        variant="scrollable"
        scrollButtons="auto"
        sx={{ alignSelf: 'stretch', width: '100%', maxWidth: '100%' }}
      >
        {TABS.map((label, index) => (
          <Tab
            key={label}
            id={`tab${index}`}
            aria-controls={`tabpanel${index}`}
            label={label}
          />
        ))}
      </Tabs>
      {TABS.map((label, index) => (
        <TabContent key={label} index={index} active={value === index}>
          <Box
            sx={{
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              width: '100%',
              minWidth: 0,
              pt: 2,
            }}
          >
            {content[index]}
          </Box>
        </TabContent>
      ))}
    </>
  );
};

export default RulesCatalog;
