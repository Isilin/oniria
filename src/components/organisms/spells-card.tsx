import CatalogPicker from '../molecules/catalog-picker';
import SectionCard from '../molecules/section-card';
import SheetCollection from './sheet-collection';

const SpellsCard = ({ id }: { id: string }) => (
  <SectionCard title="Sortilèges">
    <SheetCollection
      id={id}
      collection="spells"
      footer={<CatalogPicker id={id} kind="SPELL" />}
      addLabel="Ajouter un sortilège"
      emptyLabel="Aucun sortilège."
      columns={[
        { key: 'name', label: 'Nom' },
        { key: 'incantation', label: 'Incantation' },
        { key: 'targeting', label: 'Ciblage' },
        { key: 'duration', label: 'Durée' },
        { key: 'effect', label: 'Effets', type: 'multiline' },
      ]}
    />
  </SectionCard>
);

export default SpellsCard;
